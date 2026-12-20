'use strict';

/**
 * TezTaksi — Interaktiv xarita moduli
 * Leaflet.js + OpenStreetMap + OSRM haqiqiy yo'l marshruti + jonli harakatlanuvchi taksi + oflayn SVG zaxira
 */
window.TaxiMap = (() => {
  let map = null;
  let markerA = null;
  let markerStop = null;
  let markerB = null;
  let carMarker = null;
  let routeLayer = null;
  let currentPath = [];
  let clickCallback = null;
  let offlineMode = false;

  function haversineRoadKm(c1, c2) {
    const R = 6371;
    const toRad = (deg) => (deg * Math.PI) / 180;
    const dLat = toRad(c2.lat - c1.lat);
    const dLng = toRad(c2.lng - c1.lng);
    const a =
      Math.sin(dLat / 2) ** 2 +
      Math.cos(toRad(c1.lat)) * Math.cos(toRad(c2.lat)) * Math.sin(dLng / 2) ** 2;
    return Math.max(1.0, Math.round(2 * R * Math.asin(Math.sqrt(a)) * 1.28 * 10) / 10);
  }

  function makePinIcon(label, bg) {
    return L.divIcon({
      className: 'taxi-map-pin',
      html: `<div style="width:28px;height:28px;border-radius:50%;background:${bg};color:#fff;font-weight:800;font-size:13px;display:grid;place-items:center;border:2.5px solid #fff;box-shadow:0 4px 12px rgba(0,0,0,0.35)">${label}</div>`,
      iconSize: [28, 28],
      iconAnchor: [14, 14],
    });
  }

  function makeCarIcon() {
    return L.divIcon({
      className: 'taxi-car-pin',
      html: `<div style="width:32px;height:32px;border-radius:50%;background:#181a17;color:#fbbf24;font-size:16px;display:grid;place-items:center;border:2.5px solid #fbbf24;box-shadow:0 4px 14px rgba(0,0,0,0.45)">🚕</div>`,
      iconSize: [32, 32],
      iconAnchor: [16, 16],
    });
  }

  function init(containerId, fallbackId, onMapClick) {
    clickCallback = onMapClick;
    const mapEl = document.getElementById(containerId);
    const fbEl = document.getElementById(fallbackId);

    if (typeof L === 'undefined') {
      offlineMode = true;
      mapEl.classList.add('hidden');
      fbEl.classList.remove('hidden');
      renderOfflineSvg(fbEl, null, null, null, 0);
      return;
    }

    map = L.map(containerId, { zoomControl: true }).setView(window.TAXI_DATA.CITY_CENTER, 13);
    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      attribution: '&copy; OpenStreetMap',
      maxZoom: 18,
    }).addTo(map);

    // Nearby free taxis
    const freeCars = [
      [40.772, 72.354, 'Cobalt · Ekonom'],
      [40.781, 72.341, 'Gentra · Komfort'],
      [40.766, 72.362, 'Spark · Start'],
      [40.785, 72.356, 'Malibu 2 · Biznes'],
      [40.775, 72.337, 'Orlando · Miniven'],
    ];
    freeCars.forEach(([lat, lng, title]) => {
      L.circleMarker([lat, lng], {
        radius: 5.5,
        color: '#181a17',
        fillColor: '#fbbf24',
        fillOpacity: 0.95,
        weight: 1.5,
      }).bindTooltip(`Bo‘sh taksi: ${title}`).addTo(map);
    });

    map.on('click', (e) => {
      if (clickCallback) {
        clickCallback(Number(e.latlng.lat.toFixed(5)), Number(e.latlng.lng.toFixed(5)));
      }
    });
  }

  async function fetchOSRMRoute(points) {
    if (offlineMode || points.length < 2) return null;
    const coords = points.map((p) => `${p.lng},${p.lat}`).join(';');
    const url = `https://router.project-osrm.org/route/v1/driving/${coords}?overview=full&geometries=geojson`;
    const ctrl = new AbortController();
    const t = setTimeout(() => ctrl.abort(), 3200);
    try {
      const res = await fetch(url, { signal: ctrl.signal });
      clearTimeout(t);
      if (!res.ok) return null;
      const data = await res.json();
      if (!data.routes || !data.routes.length) return null;
      const r = data.routes[0];
      return {
        distanceKm: Math.max(1.0, Math.round((r.distance / 1000) * 10) / 10),
        minutes: Math.max(4, Math.round(r.duration / 60) + 2),
        path: r.geometry.coordinates.map(([lng, lat]) => [lat, lng]),
        isRealRoad: true,
      };
    } catch (_) {
      clearTimeout(t);
      return null;
    }
  }

  function buildInterpolatedPath(points) {
    const out = [];
    for (let i = 0; i < points.length - 1; i++) {
      const a = points[i], b = points[i + 1];
      const steps = 16;
      for (let s = 0; s <= steps; s++) {
        const t = s / steps;
        out.push([a.lat + (b.lat - a.lat) * t, a.lng + (b.lng - a.lng) * t]);
      }
    }
    return out;
  }

  async function updateRoute(cA, cStop, cB, fallbackId) {
    const pts = [cA, cStop, cB].filter(Boolean);

    if (offlineMode || !map) {
      const fbEl = document.getElementById(fallbackId);
      if (fbEl) renderOfflineSvg(fbEl, cA, cStop, cB, 0);
      if (pts.length >= 2) {
        let dist = 0;
        for (let i = 0; i < pts.length - 1; i++) dist += haversineRoadKm(pts[i], pts[i + 1]);
        dist = Math.round(dist * 10) / 10;
        currentPath = buildInterpolatedPath(pts);
        return { distanceKm: dist, minutes: Math.max(5, Math.round((dist / 25) * 60) + 3), isRealRoad: false };
      }
      return null;
    }

    if (markerA) { map.removeLayer(markerA); markerA = null; }
    if (markerStop) { map.removeLayer(markerStop); markerStop = null; }
    if (markerB) { map.removeLayer(markerB); markerB = null; }
    if (routeLayer) { map.removeLayer(routeLayer); routeLayer = null; }

    if (cA) markerA = L.marker([cA.lat, cA.lng], { icon: makePinIcon('A', '#e08a0b') }).bindTooltip('Olib ketish (A)').addTo(map);
    if (cStop) markerStop = L.marker([cStop.lat, cStop.lng], { icon: makePinIcon('+', '#2563eb') }).bindTooltip('Oraliq manzil').addTo(map);
    if (cB) markerB = L.marker([cB.lat, cB.lng], { icon: makePinIcon('B', '#15803d') }).bindTooltip('Borish manzili (B)').addTo(map);

    if (pts.length < 2) {
      currentPath = [];
      if (pts.length === 1) map.setView([pts[0].lat, pts[0].lng], 14);
      return null;
    }

    const osrm = await fetchOSRMRoute(pts);
    if (osrm) {
      currentPath = osrm.path;
      routeLayer = L.polyline(osrm.path, { color: '#e08a0b', weight: 5, opacity: 0.9 }).addTo(map);
      map.fitBounds(routeLayer.getBounds(), { padding: [38, 38] });
      return osrm;
    }

    // Fallback straight-dashed path
    let dist = 0;
    for (let i = 0; i < pts.length - 1; i++) dist += haversineRoadKm(pts[i], pts[i + 1]);
    dist = Math.round(dist * 10) / 10;
    currentPath = buildInterpolatedPath(pts);
    routeLayer = L.polyline(currentPath, { color: '#e08a0b', weight: 4, dashArray: '8, 7' }).addTo(map);
    map.fitBounds(routeLayer.getBounds(), { padding: [38, 38] });
    return { distanceKm: dist, minutes: Math.max(5, Math.round((dist / 25) * 60) + 3), isRealRoad: false };
  }

  function setCarProgress(progress01, fallbackId, cA, cStop, cB) {
    const p = Math.max(0, Math.min(1, progress01));
    if (offlineMode || !map) {
      const fbEl = document.getElementById(fallbackId);
      if (fbEl) renderOfflineSvg(fbEl, cA, cStop, cB, p);
      return;
    }
    if (!currentPath.length) return;
    const idx = Math.min(currentPath.length - 1, Math.floor(p * (currentPath.length - 1)));
    const pos = currentPath[idx];
    if (!carMarker) {
      carMarker = L.marker(pos, { icon: makeCarIcon(), zIndexOffset: 500 }).addTo(map);
    } else {
      carMarker.setLatLng(pos);
    }
  }

  function clearCar() {
    if (map && carMarker) {
      map.removeLayer(carMarker);
      carMarker = null;
    }
  }

  function refreshSize() {
    if (map) setTimeout(() => map.invalidateSize(), 120);
  }

  function renderOfflineSvg(box, cA, cStop, cB, carProgress) {
    const x1 = 78, y1 = 175;
    const xm = 205, ym = 122;
    const x2 = 342, y2 = 68;
    const carX = x1 + (x2 - x1) * carProgress;
    const carY = y1 + (y2 - y1) * carProgress;
    box.innerHTML = `
      <svg viewBox="0 0 420 245" width="100%" height="100%">
        <rect width="420" height="245" fill="#eef1e9"/>
        <path d="M0 55 H420 M0 120 H420 M0 185 H420 M70 0 V245 M175 0 V245 M285 0 V245 M375 0 V245" stroke="#ffffff" stroke-width="6"/>
        <path d="M18 225 Q185 130 405 30" stroke="#d5dccb" stroke-width="11" fill="none"/>
        ${cA && cB ? `<path d="M${x1} ${y1} ${cStop ? `L${xm} ${ym}` : ''} L${x2} ${y2}" stroke="#e08a0b" stroke-width="4.5" stroke-dasharray="8 5" fill="none"/>` : ''}
        ${cA ? `<circle cx="${x1}" cy="${y1}" r="12" fill="#e08a0b" stroke="#fff" stroke-width="2"/><text x="${x1}" y="${y1 + 4}" text-anchor="middle" fill="#fff" font-size="11" font-weight="bold">A</text>` : ''}
        ${cStop ? `<circle cx="${xm}" cy="${ym}" r="10" fill="#2563eb" stroke="#fff" stroke-width="2"/><text x="${xm}" y="${ym + 4}" text-anchor="middle" fill="#fff" font-size="11" font-weight="bold">+</text>` : ''}
        ${cB ? `<circle cx="${x2}" cy="${y2}" r="12" fill="#15803d" stroke="#fff" stroke-width="2"/><text x="${x2}" y="${y2 + 4}" text-anchor="middle" fill="#fff" font-size="11" font-weight="bold">B</text>` : ''}
        ${carProgress > 0 && cA && cB ? `<circle cx="${carX}" cy="${carY}" r="11" fill="#181a17" stroke="#fbbf24" stroke-width="2"/><text x="${carX}" y="${carY + 4}" text-anchor="middle" font-size="11">🚕</text>` : ''}
        <text x="12" y="232" fill="#64748b" font-size="10.5">Shahar sxematik xaritasi (oflayn rejim)</text>
      </svg>
    `;
  }

  return { init, updateRoute, setCarProgress, clearCar, refreshSize, haversineRoadKm };
})();
