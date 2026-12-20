'use strict';

/**
 * TezTaksi — Asosiy boshqaruv moduli
 * Forma validatsiyasi, OSRM/Haversine narx kalkulyatori, SMS-tasdiqlash,
 * jonli harakatlanuvchi xarita kuzatuvi, chat, tahlil grafiklari va LocalStorage
 */
(() => {
  const D = window.TAXI_DATA;
  const MapMod = window.TaxiMap;
  const ReceiptMod = window.TaxiReceipt;

  const state = {
    selectedTariff: 'ekonom',
    paymentMethod: 'naqd',
    appliedPromo: null,
    pickupCoord: null,
    stopCoord: null,
    dropoffCoord: null,
    hasStop: false,
    mapPickTarget: 'A',
    lastRouteInfo: null,
    pendingDraft: null,
    expectedOtp: null,
    activeOrderId: null,
    simTimer: null,
    routeReqSeq: 0,
  };

  const $ = (id) => document.getElementById(id);
  const fmtMoney = (n) => `${Number(n || 0).toLocaleString('uz-UZ')} so‘m`;
  const esc = (s) => String(s ?? '')
    .replaceAll('&', '&amp;').replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;').replaceAll('"', '&quot;');

  function nowStamp() {
    const d = new Date();
    const p = (x) => String(x).padStart(2, '0');
    return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())} ${p(d.getHours())}:${p(d.getMinutes())}`;
  }

  function currentDemandMultiplier() {
    const h = new Date().getHours();
    if ((h >= 8 && h <= 9) || (h >= 17 && h <= 19)) {
      return { mult: 1.15, label: 'Tig‘iz vaqt · ×1.15' };
    }
    return { mult: 1.0, label: 'Odatiy talab · ×1.0' };
  }

  function showToast(msg, type = 'info') {
    const box = $('toastBox');
    box.textContent = msg;
    box.className = `toast ${type}`;
    clearTimeout(showToast._t);
    showToast._t = setTimeout(() => box.classList.add('hidden'), 4200);
  }

  // ================= STORAGE =================
  function loadOrders() {
    try {
      const raw = localStorage.getItem(D.STORAGE_KEY);
      if (raw) return JSON.parse(raw);
    } catch (_) {}
    const seed = [
      {
        id: 1,
        orderCode: 'ORD-2026-1042',
        confirmCode: 'CF-482190',
        customerName: 'Madina Rustamova',
        customerPhone: '+998 90 211 34 56',
        pickup: 'Andijon davlat universiteti',
        stop: '',
        dropoff: 'Temiryo‘l vokzali',
        tariffId: 'ekonom',
        tariffName: 'Ekonom',
        driver: D.DRIVERS[2],
        distanceKm: 3.4,
        minutes: 10,
        baseTrip: 15000,
        extrasTotal: 0,
        extrasLabels: [],
        discount: 0,
        promoCode: null,
        finalPrice: 15000,
        payment: 'naqd',
        passengers: 1,
        scheduleText: 'Hozir (eng yaqin mashina)',
        comment: 'Asosiy kirish eshigi oldida',
        status: 'yakunlangan',
        rating: 5,
        ratingTags: ['Toza salon', 'Tez yetib keldi'],
        createdAt: '2026-12-20 09:15',
        chat: [
          { from: 'driver', text: 'Assalomu alaykum! Asosiy kirish oldida kutib turibman.' },
        ],
        history: [
          { text: 'Buyurtma SMS kod bilan tasdiqlandi (CF-482190)', time: '2026-12-20 09:15' },
          { text: 'Haydovchi yo‘lga chiqdi', time: '2026-12-20 09:17' },
          { text: 'Safar muvaffaqiyatli yakunlandi', time: '2026-12-20 09:28' },
        ],
      },
      {
        id: 2,
        orderCode: 'ORD-2026-1048',
        confirmCode: 'CF-619304',
        customerName: 'Azizbek Iskandarov',
        customerPhone: '+998 91 408 77 21',
        pickup: 'Markaziy bozor (Eski shahar)',
        stop: 'O‘zbegim savdo markazi',
        dropoff: 'Andijon xalqaro aeroporti',
        tariffId: 'komfort',
        tariffName: 'Komfort',
        driver: D.DRIVERS[4],
        distanceKm: 9.2,
        minutes: 21,
        baseTrip: 39000,
        extrasTotal: 4000,
        extrasLabels: ['Katta yukxona'],
        discount: 6500,
        promoCode: 'TALABA15',
        finalPrice: 36500,
        payment: 'karta',
        passengers: 2,
        scheduleText: 'Hozir (eng yaqin mashina)',
        comment: '2 ta chamadon bor',
        status: 'tasdiqlangan',
        rating: 0,
        ratingTags: [],
        createdAt: '2026-12-20 14:40',
        chat: [
          { from: 'driver', text: 'Assalomu alaykum! 4 daqiqada yetib boraman.' },
        ],
        history: [
          { text: 'Buyurtma SMS kod bilan tasdiqlandi (CF-619304)', time: '2026-12-20 14:40' },
        ],
      },
      {
        id: 3,
        orderCode: 'ORD-2026-1055',
        confirmCode: 'CF-738412',
        customerName: 'Dilnoza Qodirova',
        customerPhone: '+998 93 550 99 88',
        pickup: 'Klub dahasi (3-mikrorayon)',
        stop: '',
        dropoff: 'Bobur nomidagi madaniyat bog‘i',
        tariffId: 'miniven',
        tariffName: 'Miniven',
        driver: D.DRIVERS[8],
        distanceKm: 6.4,
        minutes: 15,
        baseTrip: 37500,
        extrasTotal: 2000,
        extrasLabels: ['Konditsioner'],
        discount: 4000,
        promoCode: 'TAXI10',
        finalPrice: 35500,
        payment: 'onlayn',
        passengers: 5,
        scheduleText: 'Hozir (eng yaqin mashina)',
        comment: 'Oilaviy safar',
        status: 'yakunlangan',
        rating: 5,
        ratingTags: ['Xushmuomala haydovchi'],
        createdAt: '2026-12-20 17:10',
        chat: [],
        history: [
          { text: 'Buyurtma SMS kod bilan tasdiqlandi (CF-738412)', time: '2026-12-20 17:10' },
          { text: 'Safar muvaffaqiyatli yakunlandi', time: '2026-12-20 17:32' },
        ],
      },
    ];
    saveOrders(seed);
    return seed;
  }

  function saveOrders(list) {
    localStorage.setItem(D.STORAGE_KEY, JSON.stringify(list));
  }

  // ================= COORDS, ROUTING & PRICING =================
  function findLocationCoord(text) {
    const q = String(text || '').trim().toLowerCase();
    if (!q) return null;
    const exact = D.LOCATIONS.find((l) => l.name.toLowerCase() === q);
    if (exact) return { lat: exact.lat, lng: exact.lng };
    const partial = D.LOCATIONS.find((l) => l.name.toLowerCase().includes(q) || q.includes(l.name.toLowerCase()));
    return partial ? { lat: partial.lat, lng: partial.lng } : null;
  }

  function findNearestLandmark(lat, lng) {
    let best = null;
    let minD = 0.65;
    for (const loc of D.LOCATIONS) {
      const dist = MapMod.haversineRoadKm({ lat, lng }, loc);
      if (dist < minD) {
        minD = dist;
        best = loc;
      }
    }
    return best;
  }

  function getSelectedExtras() {
    const checked = Array.from(document.querySelectorAll('#extrasGrid input[type="checkbox"]:checked'));
    let total = 0;
    const labels = [];
    checked.forEach((b) => {
      total += Number(b.dataset.price || 0);
      labels.push(b.dataset.label);
    });
    return { total, labels };
  }

  function estimateDistanceLocal(pickup, stop, dropoff) {
    const cA = state.pickupCoord || findLocationCoord(pickup);
    const cS = state.hasStop && stop ? (state.stopCoord || findLocationCoord(stop)) : null;
    const cB = state.dropoffCoord || findLocationCoord(dropoff);
    const pts = [cA, cS, cB].filter(Boolean);
    if (pts.length >= 2) {
      let dist = 0;
      for (let i = 0; i < pts.length - 1; i++) dist += MapMod.haversineRoadKm(pts[i], pts[i + 1]);
      dist = Math.round(dist * 10) / 10;
      return { distanceKm: dist, minutes: Math.max(5, Math.round((dist / 25) * 60) + 3), isRealRoad: false };
    }
    let hash = 0;
    for (const ch of `${pickup}|${stop}|${dropoff}`.toLowerCase()) {
      hash = (hash * 31 + ch.charCodeAt(0)) % 78;
    }
    const dist = Math.round((2.4 + hash / 10 + (stop ? 1.4 : 0)) * 10) / 10;
    return { distanceKm: dist, minutes: Math.max(5, Math.round((dist / 25) * 60) + 3), isRealRoad: false };
  }

  function computeQuote(tariffId) {
    const pickup = $('pickupAddress').value.trim();
    const stop = state.hasStop ? $('stopAddress').value.trim() : '';
    const dropoff = $('dropoffAddress').value.trim();
    if (!pickup || !dropoff || pickup.toLowerCase() === dropoff.toLowerCase()) return null;

    const route = state.lastRouteInfo || estimateDistanceLocal(pickup, stop, dropoff);
    const demand = currentDemandMultiplier();
    const tariff = D.TARIFFS.find((t) => t.id === tariffId) || D.TARIFFS[1];
    const stopFee = stop ? 3000 : 0;
    const rawTrip = (tariff.base + route.distanceKm * tariff.perKm + route.minutes * tariff.perMin + stopFee) * demand.mult;
    const baseTrip = Math.round(rawTrip / 500) * 500;
    const extras = getSelectedExtras();
    const gross = baseTrip + extras.total;

    let discount = 0;
    if (state.appliedPromo && D.PROMOS[state.appliedPromo]) {
      const pr = D.PROMOS[state.appliedPromo];
      discount = pr.type === 'percent'
        ? Math.round(((gross * pr.value) / 100) / 500) * 500
        : Math.min(pr.value, Math.max(0, gross - 5000));
    }
    const finalPrice = Math.max(5000, gross - discount);
    const driver = D.DRIVERS.find((dr) => dr.tariff === tariff.id && dr.available) || D.DRIVERS[0];

    return {
      distanceKm: route.distanceKm,
      minutes: route.minutes,
      isRealRoad: Boolean(route.isRealRoad),
      demandMult: demand.mult,
      tariff,
      baseTrip,
      stopFee,
      extrasTotal: extras.total,
      extrasLabels: extras.labels,
      discount,
      finalPrice,
      driver,
    };
  }

  let routeDebounce = null;
  function scheduleRouteRefresh() {
    clearTimeout(routeDebounce);
    state.lastRouteInfo = null;
    updatePricingUI();
    routeDebounce = setTimeout(async () => {
      const seq = ++state.routeReqSeq;
      const cA = state.pickupCoord || findLocationCoord($('pickupAddress').value);
      const cS = state.hasStop && $('stopAddress').value.trim()
        ? (state.stopCoord || findLocationCoord($('stopAddress').value))
        : null;
      const cB = state.dropoffCoord || findLocationCoord($('dropoffAddress').value);
      const res = await MapMod.updateRoute(cA, cS, cB, 'mapFallback');
      if (seq !== state.routeReqSeq) return;
      state.lastRouteInfo = res;
      $('routeSourceTag').textContent = res
        ? (res.isRealRoad ? '✓ Haqiqiy yo‘l marshruti (OSRM)' : '≈ Hisoblangan shahar marshruti')
        : '';
      updatePricingUI();
    }, 260);
  }

  // ================= UI RENDERING =================
  function setStepper(n) {
    [$('step1'), $('step2'), $('step3')].forEach((node, idx) => {
      node.classList.remove('active', 'done');
      if (idx + 1 < n) node.classList.add('done');
      else if (idx + 1 === n) node.classList.add('active');
    });
  }

  function updateMapModeBadge() {
    const names = { A: 'Nuqta A', S: 'Oraliq (+)', B: 'Nuqta B' };
    $('mapModeBadge').textContent = `Tanlash: ${names[state.mapPickTarget]}`;
    $('btnPickMapA').classList.toggle('picking', state.mapPickTarget === 'A');
    $('btnPickMapB').classList.toggle('picking', state.mapPickTarget === 'B');
    if ($('btnPickMapStop')) $('btnPickMapStop').classList.toggle('picking', state.mapPickTarget === 'S');
  }

  function renderSavedPlacesAndLocations() {
    $('locationList').innerHTML = D.LOCATIONS.map((l) => `<option value="${esc(l.name)}"></option>`).join('');

    $('savedPlacesBar').innerHTML = D.SAVED_PLACES_DEFAULT.map((sp) => `
      <button type="button" class="saved-pill" data-saved-id="${sp.id}" title="Tezkor tanlash: ${esc(sp.address)}">
        <span>${sp.icon}</span><span>${esc(sp.label)}</span>
      </button>
    `).join('');

    document.querySelectorAll('.saved-pill').forEach((btn) => {
      btn.addEventListener('click', () => {
        const sp = D.SAVED_PLACES_DEFAULT.find((x) => x.id === btn.dataset.savedId);
        if (!sp) return;
        if (!$('pickupAddress').value.trim()) {
          $('pickupAddress').value = sp.address;
          state.pickupCoord = { lat: sp.lat, lng: sp.lng };
          state.mapPickTarget = 'B';
        } else {
          $('dropoffAddress').value = sp.address;
          state.dropoffCoord = { lat: sp.lat, lng: sp.lng };
          state.mapPickTarget = 'A';
        }
        updateMapModeBadge();
        scheduleRouteRefresh();
      });
    });

    const chips = $('quickChips');
    chips.innerHTML = '<span class="chips-label">Ommabop:</span>';
    D.LOCATIONS.slice(0, 6).forEach((loc) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'chip';
      btn.textContent = loc.name;
      btn.addEventListener('click', () => {
        if (!$('pickupAddress').value.trim()) {
          $('pickupAddress').value = loc.name;
          state.pickupCoord = { lat: loc.lat, lng: loc.lng };
          state.mapPickTarget = 'B';
        } else {
          $('dropoffAddress').value = loc.name;
          state.dropoffCoord = { lat: loc.lat, lng: loc.lng };
          state.mapPickTarget = 'A';
        }
        updateMapModeBadge();
        scheduleRouteRefresh();
      });
      chips.appendChild(btn);
    });
  }

  function renderTariffSelector() {
    $('tariffSelector').innerHTML = D.TARIFFS.map((t) => {
      const q = computeQuote(t.id);
      const priceStr = q ? fmtMoney(q.finalPrice) : `${fmtMoney(t.base)} dan`;
      const sel = state.selectedTariff === t.id ? 'selected' : '';
      return `
        <button type="button" class="tariff-opt ${sel}" data-tariff="${t.id}">
          <div class="tariff-top">
            <div class="tariff-left">
              ${D.carSvg(t.color)}
              <div>
                <div class="tariff-name">${esc(t.name)}</div>
                <span class="tariff-badge">${esc(t.badge)}</span>
              </div>
            </div>
            <span class="tariff-price">${priceStr}</span>
          </div>
          <div class="tariff-meta">${t.capacity} o‘rin · ~${t.eta} daq · ${esc(t.cars)}</div>
        </button>
      `;
    }).join('');

    document.querySelectorAll('.tariff-opt').forEach((btn) => {
      btn.addEventListener('click', () => {
        state.selectedTariff = btn.dataset.tariff;
        updatePricingUI();
      });
    });
  }

  function updatePricingUI() {
    renderTariffSelector();
    const q = computeQuote(state.selectedTariff);
    const curT = D.TARIFFS.find((t) => t.id === state.selectedTariff) || D.TARIFFS[1];
    $('estEtaPill').textContent = `~${curT.eta} daqiqada keladi`;

    if (!q) {
      $('estimateEmpty').classList.remove('hidden');
      $('estimateDetails').classList.add('hidden');
      return;
    }

    $('estimateEmpty').classList.add('hidden');
    $('estimateDetails').classList.remove('hidden');
    $('estDist').textContent = `${q.distanceKm} km`;
    $('estTime').textContent = `~${q.minutes} daq`;
    $('estTotal').textContent = fmtMoney(q.finalPrice);

    let bd = `<div class="bd-row"><span>Asosiy safar (${esc(q.tariff.name)}${q.stopFee ? ' + oraliq' : ''})</span><span>${fmtMoney(q.baseTrip)}</span></div>`;
    if (q.extrasTotal > 0) {
      bd += `<div class="bd-row"><span>Qo‘shimcha: ${esc(q.extrasLabels.join(', '))}</span><span>+${fmtMoney(q.extrasTotal)}</span></div>`;
    }
    if (q.discount > 0) {
      bd += `<div class="bd-row discount"><span>Promo-kod (${esc(state.appliedPromo)})</span><span>-${fmtMoney(q.discount)}</span></div>`;
    }
    $('priceBreakdown').innerHTML = bd;

    const d = q.driver;
    const initials = d.name.split(' ').map((w) => w[0]).join('').slice(0, 2);
    $('driverPreview').innerHTML = `
      <div class="driver-avatar">${esc(initials)}</div>
      <div>
        <div><strong>${esc(d.name)}</strong> · ★ ${d.rating} <span class="muted">(${d.trips} safar)</span></div>
        <div class="muted" style="margin-top:4px">${esc(d.color)} ${esc(d.car)} · ${D.uzPlateHtml(d)}</div>
      </div>
    `;
  }

  function renderHeroAndTables() {
    const orders = loadOrders();
    const activeOrders = orders.filter((o) => o.status !== 'bekor_qilingan');
    const totalKm = Math.round(activeOrders.reduce((s, o) => s + Number(o.distanceKm || 0), 0) * 10) / 10;
    const totalSaved = activeOrders.reduce((s, o) => s + Number(o.discount || 0), 0);

    $('kpiTotal').textContent = orders.length;
    $('kpiConfirmed').textContent = activeOrders.length;
    $('kpiTotalKm').textContent = `${totalKm} km`;
    $('kpiSaved').textContent = fmtMoney(totalSaved);
    $('navOrderCount').textContent = orders.length;

    // Orders table
    const q = $('orderSearch').value.trim().toLowerCase();
    const st = $('statusFilter').value;
    const tf = $('tariffFilter').value;
    const filtered = orders.filter((o) => {
      if (st && o.status !== st) return false;
      if (tf && o.tariffId !== tf) return false;
      if (!q) return true;
      return `${o.orderCode} ${o.confirmCode} ${o.customerName} ${o.customerPhone} ${o.pickup} ${o.stop || ''} ${o.dropoff}`.toLowerCase().includes(q);
    });

    const tbody = $('ordersTableBody');
    if (!filtered.length) {
      tbody.innerHTML = '<tr><td colspan="7" class="muted">Buyurtmalar topilmadi.</td></tr>';
    } else {
      tbody.innerHTML = filtered.map((o) => `
        <tr>
          <td><strong>${esc(o.orderCode)}</strong><div class="muted">${esc(o.confirmCode)}</div></td>
          <td><div>${esc(o.customerName)}</div><div class="muted">${esc(o.customerPhone)}</div></td>
          <td>
            <div>${esc(o.pickup)}${o.stop ? ` → ${esc(o.stop)}` : ''}</div>
            <div class="muted">→ ${esc(o.dropoff)} (${o.distanceKm} km)</div>
          </td>
          <td>
            <div><strong>${esc(o.tariffName)}</strong> · ${esc(o.driver.name)}</div>
            <div style="margin-top:3px">${D.uzPlateHtml(o.driver)}</div>
          </td>
          <td><strong>${fmtMoney(o.finalPrice)}</strong>${o.discount ? `<div class="muted" style="color:var(--success)">-${fmtMoney(o.discount)}</div>` : ''}</td>
          <td><span class="badge badge-${o.status}">${esc(D.STATUS_LABELS[o.status] || o.status)}</span></td>
          <td>
            <div class="tbl-btns">
              <button type="button" class="btn btn-outline btn-sm" onclick="window.__viewReceipt(${o.id})">Chek</button>
              <button type="button" class="btn btn-soft btn-sm" onclick="window.__repeatOrder(${o.id})">Qayta</button>
            </div>
          </td>
        </tr>
      `).join('');
    }

    renderAnalytics(orders);
  }

  function renderAnalytics(orders) {
    const valid = orders.filter((o) => o.status !== 'bekor_qilingan');
    const maxT = Math.max(1, ...D.TARIFFS.map((t) => valid.filter((o) => o.tariffId === t.id).length));
    $('chartTariffBars').innerHTML = D.TARIFFS.map((t) => {
      const cnt = valid.filter((o) => o.tariffId === t.id).length;
      const pct = Math.round((cnt / maxT) * 100);
      return `
        <div class="bar-row">
          <div class="bar-top"><span>${esc(t.name)}</span><span>${cnt} ta buyurtma</span></div>
          <div class="bar-track"><div class="bar-fill" style="width:${pct}%;background:${t.color}"></div></div>
        </div>
      `;
    }).join('');

    const pays = [
      { id: 'naqd', label: 'Naqd pul', color: '#e08a0b' },
      { id: 'karta', label: 'Uzcard / Humo karta', color: '#2563eb' },
      { id: 'onlayn', label: 'Click / Payme', color: '#167c49' },
    ];
    const maxP = Math.max(1, ...pays.map((p) => valid.filter((o) => o.payment === p.id).length));
    $('chartPaymentBars').innerHTML = pays.map((p) => {
      const cnt = valid.filter((o) => o.payment === p.id).length;
      const pct = Math.round((cnt / maxP) * 100);
      return `
        <div class="bar-row">
          <div class="bar-top"><span>${esc(p.label)}</span><span>${cnt} ta</span></div>
          <div class="bar-track"><div class="bar-fill" style="width:${pct}%;background:${p.color}"></div></div>
        </div>
      `;
    }).join('');

    const totalSum = valid.reduce((s, o) => s + o.finalPrice, 0);
    const avgPrice = valid.length ? Math.round(totalSum / valid.length) : 0;
    const rated = valid.filter((o) => o.rating > 0);
    const avgRating = rated.length ? (rated.reduce((s, o) => s + o.rating, 0) / rated.length).toFixed(1) : '5.0';
    const promoUsed = valid.filter((o) => o.discount > 0).length;

    $('analyticsSummary').innerHTML = `
      <div class="stat-tile"><span>Umumiy aylanma</span><strong class="accent">${fmtMoney(totalSum)}</strong></div>
      <div class="stat-tile"><span>O‘rtacha safar narxi</span><strong>${fmtMoney(avgPrice)}</strong></div>
      <div class="stat-tile"><span>O‘rtacha baho</span><strong class="success">★ ${avgRating}</strong></div>
      <div class="stat-tile"><span>Promo-kod qo‘llangan</span><strong>${promoUsed} ta safar</strong></div>
    `;
  }

  function renderTariffsAndFleet() {
    $('tariffsDetailGrid').innerHTML = D.TARIFFS.map((t) => `
      <div class="tariff-detail-card">
        ${D.carSvg(t.color)}
        <h3>${esc(t.name)}</h3>
        <p class="muted" style="margin-bottom:10px">${esc(t.desc)}</p>
        <div class="r-row"><span>Boshlang‘ich</span><strong>${fmtMoney(t.base)}</strong></div>
        <div class="r-row"><span>1 km</span><strong>${fmtMoney(t.perKm)}</strong></div>
        <div class="r-row"><span>1 daqiqa</span><strong>${fmtMoney(t.perMin)}</strong></div>
        <div class="r-row"><span>Sig‘im</span><strong>${t.capacity} kishi</strong></div>
      </div>
    `).join('');

    const fVal = $('fleetTariffFilter').value;
    const list = D.DRIVERS.filter((d) => !fVal || d.tariff === fVal);
    $('fleetGrid').innerHTML = list.map((d) => {
      const t = D.TARIFFS.find((x) => x.id === d.tariff) || D.TARIFFS[0];
      const initials = d.name.split(' ').map((w) => w[0]).join('').slice(0, 2);
      return `
        <div class="fleet-card">
          <div class="fleet-top">
            <div class="driver-avatar" style="background:${t.color}">${esc(initials)}</div>
            <div>
              <strong>${esc(d.name)}</strong>
              <div class="muted">★ ${d.rating} · ${d.trips} safar · tajriba ${esc(d.exp)}</div>
            </div>
          </div>
          <div>${esc(d.color)} <strong>${esc(d.car)}</strong></div>
          <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap">
            ${D.uzPlateHtml(d)}
            <span class="badge badge-tasdiqlangan">${esc(t.name)} · Bo‘sh</span>
          </div>
        </div>
      `;
    }).join('');
  }

  // ================= VALIDATION & STEP 2 SMS CONFIRMATION =================
  function formatUzPhone(val) {
    let digits = String(val || '').replace(/\D/g, '');
    if (digits.startsWith('998')) digits = digits.slice(3);
    digits = digits.slice(0, 9);
    if (!digits.length) return '';
    let out = '+998';
    if (digits.length > 0) out += ' ' + digits.slice(0, 2);
    if (digits.length > 2) out += ' ' + digits.slice(2, 5);
    if (digits.length > 5) out += ' ' + digits.slice(5, 7);
    if (digits.length > 7) out += ' ' + digits.slice(7, 9);
    return out;
  }

  function clearErrors() {
    ['errName', 'errPhone', 'errPickup', 'errDropoff', 'errPassengers', 'errSchedule'].forEach((id) => {
      $(id).textContent = '';
    });
    document.querySelectorAll('.invalid').forEach((n) => n.classList.remove('invalid'));
  }

  function setErr(inputId, errId, msg) {
    $(inputId).classList.add('invalid');
    $(errId).textContent = msg;
  }

  function sendSimulatedOtp(phone) {
    state.expectedOtp = String(Math.floor(1000 + Math.random() * 9000));
    $('otpInput').value = '';
    $('otpStatus').textContent = '';
    $('otpStatus').className = 'otp-status';
    $('otpSentHint').textContent = `${phone} raqamiga 4 xonali SMS kod yuborildi`;
    $('smsBodyText').innerHTML = `TezTaksi tasdiqlash kodingiz: <strong>${state.expectedOtp}</strong>`;
    $('smsPopup').classList.remove('hidden');
  }

  function handleFormSubmit(e) {
    e.preventDefault();
    clearErrors();

    const name = $('customerName').value.trim();
    const phone = $('customerPhone').value.trim();
    const pickup = $('pickupAddress').value.trim();
    const stop = state.hasStop ? $('stopAddress').value.trim() : '';
    const dropoff = $('dropoffAddress').value.trim();
    const passengers = Number($('passengersCount').value);
    const schedMode = $('scheduleMode').value;
    const schedTime = $('scheduleTime').value;
    const tariff = D.TARIFFS.find((t) => t.id === state.selectedTariff) || D.TARIFFS[1];

    let ok = true;
    if (name.length < 2) { setErr('customerName', 'errName', 'Mijoz ismini to‘liq kiriting.'); ok = false; }
    if (!/^\+998 \d{2} \d{3} \d{2} \d{2}$/.test(phone)) { setErr('customerPhone', 'errPhone', 'Telefon raqami +998 XX XXX XX XX shaklida bo‘lishi kerak.'); ok = false; }
    if (pickup.length < 2) { setErr('pickupAddress', 'errPickup', 'Olib ketish manzilini kiriting.'); ok = false; }
    if (dropoff.length < 2) { setErr('dropoffAddress', 'errDropoff', 'Borish manzilini kiriting.'); ok = false; }
    else if (pickup.toLowerCase() === dropoff.toLowerCase()) { setErr('dropoffAddress', 'errDropoff', 'Olib ketish va borish manzillari bir xil bo‘lmasligi kerak.'); ok = false; }
    if (passengers > tariff.capacity) { setErr('passengersCount', 'errPassengers', `${tariff.name} tarifi ko‘pi bilan ${tariff.capacity} kishiga mo‘ljallangan.`); ok = false; }
    if (schedMode === 'later') {
      if (!schedTime) { setErr('scheduleTime', 'errSchedule', 'Bron sana va vaqtini tanlang.'); ok = false; }
      else if (new Date(schedTime) < new Date(Date.now() - 60000)) { setErr('scheduleTime', 'errSchedule', 'O‘tgan vaqtni tanlab bo‘lmaydi.'); ok = false; }
    }

    if (!ok) {
      showToast('Iltimos, xato to‘ldirilgan maydonlarni tekshiring.', 'error');
      return;
    }

    const q = computeQuote(state.selectedTariff);
    state.pendingDraft = {
      customerName: name,
      customerPhone: phone,
      pickup,
      stop,
      dropoff,
      tariffId: tariff.id,
      tariffName: tariff.name,
      driver: q.driver,
      distanceKm: q.distanceKm,
      minutes: q.minutes,
      baseTrip: q.baseTrip,
      extrasTotal: q.extrasTotal,
      extrasLabels: q.extrasLabels,
      discount: q.discount,
      promoCode: state.appliedPromo,
      finalPrice: q.finalPrice,
      payment: state.paymentMethod,
      passengers,
      scheduleText: schedMode === 'later' ? schedTime.replace('T', ' ') : 'Hozir (eng yaqin mashina)',
      comment: $('orderComment').value.trim(),
    };

    openConfirmModal(state.pendingDraft);
  }

  function openConfirmModal(draft) {
    setStepper(2);
    $('modalSummary').innerHTML = `
      <div class="r-row"><span>Mijoz</span><strong>${esc(draft.customerName)} (${esc(draft.customerPhone)})</strong></div>
      <div class="r-row"><span>Qayerdan (A)</span><strong>${esc(draft.pickup)}</strong></div>
      ${draft.stop ? `<div class="r-row"><span>Oraliq manzil</span><strong>${esc(draft.stop)}</strong></div>` : ''}
      <div class="r-row"><span>Qayerga (B)</span><strong>${esc(draft.dropoff)}</strong></div>
      <div class="r-row"><span>Masofa / Vaqt</span><strong>${draft.distanceKm} km · ~${draft.minutes} daqiqa</strong></div>
      <div class="r-row"><span>Tarif / Yo‘lovchi</span><strong>${esc(draft.tariffName)} · ${draft.passengers} nafar</strong></div>
      <div class="r-row"><span>Chaqirish vaqti</span><strong>${esc(draft.scheduleText)}</strong></div>
      <div class="r-row"><span>To‘lov usuli</span><strong>${esc(D.PAY_LABELS[draft.payment])}</strong></div>
      ${draft.extrasLabels.length ? `<div class="r-row"><span>Qo‘shimcha</span><strong>${esc(draft.extrasLabels.join(', '))}</strong></div>` : ''}
      ${draft.discount > 0 ? `<div class="r-row"><span>Chegirma (${esc(draft.promoCode)})</span><strong style="color:var(--success)">-${fmtMoney(draft.discount)}</strong></div>` : ''}
      <div class="r-row"><span>Yakuniy to‘lov</span><strong class="price-highlight" style="font-size:16px">${fmtMoney(draft.finalPrice)}</strong></div>
    `;

    const d = draft.driver;
    const initials = d.name.split(' ').map((w) => w[0]).join('').slice(0, 2);
    $('modalDriverCard').innerHTML = `
      <div class="driver-avatar">${esc(initials)}</div>
      <div>
        <div><strong>Haydovchi:</strong> ${esc(d.name)} · ★ ${d.rating}</div>
        <div class="muted" style="margin-top:3px">${esc(d.color)} ${esc(d.car)} · ${D.uzPlateHtml(d)}</div>
      </div>
    `;

    $('confirmConsent').checked = true;
    $('confirmModal').classList.remove('hidden');
    sendSimulatedOtp(draft.customerPhone);
  }

  function closeModal() {
    $('confirmModal').classList.add('hidden');
    $('smsPopup').classList.add('hidden');
    if (!state.activeOrderId) setStepper(1);
  }

  function finalizeOrder() {
    const entered = $('otpInput').value.trim();
    if (entered !== state.expectedOtp) {
      $('otpStatus').textContent = '✗ Kod noto‘g‘ri';
      $('otpStatus').className = 'otp-status err';
      showToast('SMS tasdiqlash kodini to‘g‘ri kiriting (yuqoridagi xabarda ko‘rsatilgan).', 'error');
      return;
    }
    if (!$('confirmConsent').checked) {
      showToast('Davom etish uchun rozilik belgisini qo‘ying.', 'error');
      return;
    }
    const draft = state.pendingDraft;
    if (!draft) return;

    const orders = loadOrders();
    const nextId = orders.reduce((m, o) => Math.max(m, o.id), 0) + 1;
    const orderCode = `ORD-2026-${Math.floor(1000 + Math.random() * 9000)}`;
    const confirmCode = `CF-${Math.floor(100000 + Math.random() * 900000)}`;
    const createdAt = nowStamp();

    const order = {
      id: nextId,
      orderCode,
      confirmCode,
      ...draft,
      status: 'tasdiqlangan',
      rating: 0,
      ratingTags: [],
      createdAt,
      chat: [
        { from: 'driver', text: `Assalomu alaykum, ${draft.customerName}! Buyurtmani qabul qildim, yo‘lga chiqyapman.` },
      ],
      history: [
        { text: `SMS kod (${state.expectedOtp}) tasdiqlandi · Kod: ${confirmCode}`, time: createdAt },
        { text: `Haydovchi biriktirildi: ${draft.driver.name} (${draft.driver.region} ${draft.driver.plate})`, time: createdAt },
      ],
    };

    orders.unshift(order);
    saveOrders(orders);
    state.pendingDraft = null;
    $('confirmModal').classList.add('hidden');
    $('smsPopup').classList.add('hidden');

    renderReceipt(order);
    renderHeroAndTables();
    showToast(`Buyurtma muvaffaqiyatli tasdiqlandi! Kod: ${confirmCode}`, 'success');
  }

  // ================= STEP 3: RECEIPT, LIVE MAP TRACKER & CHAT =================
  function renderReceipt(order) {
    clearInterval(state.simTimer);
    state.activeOrderId = order.id;
    setStepper(3);

    const card = $('receiptCard');
    card.classList.remove('hidden');

    const badge = $('rcStatusBadge');
    badge.className = `badge badge-${order.status}`;
    badge.textContent = D.STATUS_LABELS[order.status] || order.status;
    $('rcTitle').textContent = order.status === 'bekor_qilingan' ? 'Buyurtma bekor qilingan' : 'Tasdiqlangan elektron chek';
    $('rcOrderCode').textContent = order.orderCode;
    $('rcConfirmCode').textContent = order.confirmCode;

    const etaTexts = {
      tasdiqlangan: `Haydovchi ~${(D.TARIFFS.find((t) => t.id === order.tariffId) || { eta: 4 }).eta} daqiqada yetib keladi`,
      yolda: 'Haydovchi siz tomonga harakatlanmoqda…',
      yetib_keldi: 'Haydovchi manzilda sizni kutmoqda!',
      safarda: `Safar davom etmoqda (~${order.minutes} daq)`,
      yakunlangan: 'Safar yakunlandi. Rahmat!',
      bekor_qilingan: 'Buyurtma bekor qilingan',
    };
    $('rcEtaLive').textContent = etaTexts[order.status] || '';

    ReceiptMod.drawQR($('rcQrCanvas'), `${order.orderCode}|${order.confirmCode}|${order.finalPrice}`);

    const stages = ['tasdiqlangan', 'yolda', 'yetib_keldi', 'safarda', 'yakunlangan'];
    const curIdx = stages.indexOf(order.status);
    document.querySelectorAll('#tripTracker .track-step').forEach((node, idx) => {
      node.classList.remove('done', 'current');
      if (order.status === 'bekor_qilingan') return;
      if (idx < curIdx || order.status === 'yakunlangan') node.classList.add('done');
      else if (idx === curIdx) node.classList.add('current');
    });

    $('rcDetails').innerHTML = `
      <div class="r-row"><span>Mijoz</span><strong>${esc(order.customerName)} (${esc(order.customerPhone)})</strong></div>
      <div class="r-row"><span>Yo‘nalish</span><strong>${esc(order.pickup)}${order.stop ? ` → ${esc(order.stop)}` : ''} → ${esc(order.dropoff)}</strong></div>
      <div class="r-row"><span>Masofa / Vaqt</span><strong>${order.distanceKm} km · ~${order.minutes} daq</strong></div>
      <div class="r-row"><span>Tarif / To‘lov</span><strong>${esc(order.tariffName)} · ${esc(D.PAY_LABELS[order.payment])}</strong></div>
      <div class="r-row"><span>Haydovchi</span><strong>${esc(order.driver.name)} · ${D.uzPlateHtml(order.driver)}</strong></div>
      <div class="r-row"><span>Jami to‘lov</span><strong class="price-highlight">${fmtMoney(order.finalPrice)}</strong></div>
      ${order.comment ? `<div class="r-row"><span>Izoh</span><strong>${esc(order.comment)}</strong></div>` : ''}
    `;

    // Chat
    $('chatDriverTitle').textContent = `💬 ${order.driver.name} (${order.driver.car})`;
    renderChatMessages(order);

    // Rating
    if (order.status === 'yakunlangan') {
      $('ratingBox').classList.remove('hidden');
      renderRatingUI(order);
    } else {
      $('ratingBox').classList.add('hidden');
    }

    // Actions
    const actions = $('rcActions');
    actions.innerHTML = '';
    if (['tasdiqlangan', 'yolda', 'yetib_keldi', 'safarda'].includes(order.status)) {
      const bSim = document.createElement('button');
      bSim.type = 'button';
      bSim.className = 'btn btn-primary btn-sm';
      bSim.textContent = '▶ Jonli kuzatuv (xaritada)';
      bSim.addEventListener('click', () => startLiveSimulation(order.id));
      actions.appendChild(bSim);

      const bChat = document.createElement('button');
      bChat.type = 'button';
      bChat.className = 'btn btn-soft btn-sm';
      bChat.textContent = '💬 Haydovchiga yozish';
      bChat.addEventListener('click', () => $('driverChatBox').classList.toggle('hidden'));
      actions.appendChild(bChat);

      const bCancel = document.createElement('button');
      bCancel.type = 'button';
      bCancel.className = 'btn btn-danger btn-sm';
      bCancel.textContent = 'Bekor qilish';
      bCancel.addEventListener('click', () => updateStatus(order.id, 'bekor_qilingan', 'Buyurtma mijoz tomonidan bekor qilindi.'));
      actions.appendChild(bCancel);
    }

    const bPng = document.createElement('button');
    bPng.type = 'button';
    bPng.className = 'btn btn-outline btn-sm';
    bPng.textContent = '⬇ Chek (PNG)';
    bPng.addEventListener('click', () => {
      ReceiptMod.downloadReceiptPng(order);
      showToast('Elektron chek PNG rasm ko‘rinishida yuklab olindi.', 'success');
    });
    actions.appendChild(bPng);

    const bPrint = document.createElement('button');
    bPrint.type = 'button';
    bPrint.className = 'btn btn-outline btn-sm';
    bPrint.textContent = '🖨 Chop etish';
    bPrint.addEventListener('click', () => window.print());
    actions.appendChild(bPrint);

    const bNew = document.createElement('button');
    bNew.type = 'button';
    bNew.className = 'btn btn-outline btn-sm';
    bNew.textContent = '+ Yangi buyurtma';
    bNew.addEventListener('click', resetBooking);
    actions.appendChild(bNew);

    $('rcTimeline').innerHTML = (order.history || []).map((h) => `
      <div class="tl-item"><strong>${esc(h.text)}</strong><small>${esc(h.time)}</small></div>
    `).join('');

    card.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  }

  function renderChatMessages(order) {
    const msgs = order.chat || [];
    $('chatMessages').innerHTML = msgs.map((m) => `
      <div class="chat-msg ${m.from === 'me' ? 'me' : 'driver'}">${esc(m.text)}</div>
    `).join('');
    $('chatMessages').scrollTop = $('chatMessages').scrollHeight;
  }

  function sendChatMessage(text) {
    const msg = text.trim();
    if (!msg || !state.activeOrderId) return;
    const orders = loadOrders();
    const order = orders.find((o) => o.id === state.activeOrderId);
    if (!order) return;
    order.chat = order.chat || [];
    order.chat.push({ from: 'me', text: msg });
    saveOrders(orders);
    renderChatMessages(order);
    $('chatInput').value = '';

    setTimeout(() => {
      const fresh = loadOrders();
      const target = fresh.find((o) => o.id === order.id);
      if (!target) return;
      const reply = D.DRIVER_AUTO_REPLIES[Math.floor(Math.random() * D.DRIVER_AUTO_REPLIES.length)];
      target.chat.push({ from: 'driver', text: reply });
      saveOrders(fresh);
      if (state.activeOrderId === order.id) renderChatMessages(target);
    }, 900);
  }

  function renderRatingUI(order) {
    document.querySelectorAll('#starContainer button').forEach((b) => {
      b.classList.toggle('lit', Number(b.dataset.star) <= (order.rating || 0));
    });
    const tags = order.ratingTags || [];
    $('ratingTags').innerHTML = D.RATING_TAGS.map((tg) => `
      <button type="button" class="rtag ${tags.includes(tg) ? 'active' : ''}" data-rtag="${esc(tg)}">${esc(tg)}</button>
    `).join('');
    document.querySelectorAll('#ratingTags .rtag').forEach((btn) => {
      btn.addEventListener('click', () => {
        const orders = loadOrders();
        const cur = orders.find((o) => o.id === order.id);
        if (!cur) return;
        cur.ratingTags = cur.ratingTags || [];
        const tg = btn.dataset.rtag;
        if (cur.ratingTags.includes(tg)) cur.ratingTags = cur.ratingTags.filter((x) => x !== tg);
        else cur.ratingTags.push(tg);
        saveOrders(orders);
        renderRatingUI(cur);
      });
    });
    $('ratingFeedback').textContent = order.rating
      ? `Rahmat! Siz ${order.rating} / 5 ball qo‘ydingiz.`
      : 'Yulduzchalardan birini bosib baholang';
  }

  function updateStatus(orderId, status, note) {
    const orders = loadOrders();
    const order = orders.find((o) => o.id === orderId);
    if (!order) return;
    order.status = status;
    order.history.push({ text: note, time: nowStamp() });
    saveOrders(orders);
    renderReceipt(order);
    renderHeroAndTables();
  }

  function startLiveSimulation(orderId) {
    clearInterval(state.simTimer);
    const orders = loadOrders();
    const order = orders.find((o) => o.id === orderId);
    if (!order) return;

    const cA = findLocationCoord(order.pickup) || state.pickupCoord;
    const cS = order.stop ? (findLocationCoord(order.stop) || state.stopCoord) : null;
    const cB = findLocationCoord(order.dropoff) || state.dropoffCoord;

    let step = 0;
    const totalTicks = 20;
    showToast('Jonli kuzatuv boshlandi — xaritada taksi harakatini kuzating!', 'info');
    updateStatus(orderId, 'yolda', 'Haydovchi siz tomonga yo‘lga chiqdi.');

    state.simTimer = setInterval(() => {
      step++;
      const fresh = loadOrders().find((o) => o.id === orderId);
      if (!fresh || fresh.status === 'bekor_qilingan') {
        clearInterval(state.simTimer);
        MapMod.clearCar();
        return;
      }
      MapMod.setCarProgress(step / totalTicks, 'mapFallback', cA, cS, cB);

      if (step === 6) {
        updateStatus(orderId, 'yetib_keldi', 'Haydovchi olib ketish manziliga yetib keldi.');
      } else if (step === 10) {
        updateStatus(orderId, 'safarda', 'Safar boshlandi — manzil tomon harakatlanilmoqda.');
      } else if (step >= totalTicks) {
        clearInterval(state.simTimer);
        updateStatus(orderId, 'yakunlangan', 'Safar muvaffaqiyatli yakunlandi!');
        showToast('Manzilga yetib keldingiz! Safarni baholashingiz mumkin.', 'success');
      }
    }, 550);
  }

  function resetBooking() {
    clearInterval(state.simTimer);
    MapMod.clearCar();
    state.activeOrderId = null;
    state.appliedPromo = null;
    state.pickupCoord = null;
    state.stopCoord = null;
    state.dropoffCoord = null;
    state.hasStop = false;
    state.lastRouteInfo = null;
    $('orderForm').reset();
    $('stopFieldWrap').classList.add('hidden');
    $('btnAddStop').classList.remove('hidden');
    $('scheduleDateTimeWrap').classList.add('hidden');
    $('cardNote').classList.add('hidden');
    $('promoMsg').textContent = '';
    $('routeSourceTag').textContent = '';
    $('receiptCard').classList.add('hidden');
    $('driverChatBox').classList.add('hidden');
    clearErrors();
    setStepper(1);
    scheduleRouteRefresh();
  }

  function demoFill() {
    $('customerName').value = 'Mo‘minjonova Robiya';
    $('customerPhone').value = '+998 90 540 12 34';
    $('pickupAddress').value = 'Andijon davlat universiteti';
    $('dropoffAddress').value = 'Bobur nomidagi madaniyat bog‘i';
    state.pickupCoord = { lat: 40.7689, lng: 72.3597 };
    state.dropoffCoord = { lat: 40.7521, lng: 72.3885 };
    state.selectedTariff = 'komfort';
    $('promoInput').value = 'TALABA15';
    state.appliedPromo = 'TALABA15';
    $('promoMsg').className = 'promo-msg ok';
    $('promoMsg').textContent = '✓ Talabalar uchun 15% chegirma qo‘llandi!';
    $('orderComment').value = 'Asosiy bino kirish eshigi oldida kutaman';
    clearErrors();
    scheduleRouteRefresh();
    showToast('Namuna ma’lumotlar to‘ldirildi — «Tasdiqlash bosqichiga o‘tish» tugmasini bosing!', 'success');
  }

  function switchTab(tab) {
    document.querySelectorAll('.nav-btn').forEach((b) => b.classList.toggle('active', b.dataset.tab === tab));
    document.querySelectorAll('.tab-panel').forEach((p) => p.classList.toggle('active', p.id === `tab-${tab}`));
    if (tab === 'booking') MapMod.refreshSize();
  }

  function detectGPS() {
    if (!navigator.geolocation) {
      showToast('Brauzeringiz GPS joylashuvni qo‘llab-quvvatlamaydi.', 'error');
      return;
    }
    const btn = $('btnGeo');
    btn.textContent = '⏳ Aniqlanmoqda...';
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const lat = Number(pos.coords.latitude.toFixed(5));
        const lng = Number(pos.coords.longitude.toFixed(5));
        state.pickupCoord = { lat, lng };
        const near = findNearestLandmark(lat, lng);
        $('pickupAddress').value = near ? `${near.name} (GPS)` : `Joriy joylashuv (${lat}, ${lng})`;
        btn.textContent = '📍 Aniqlandi';
        state.mapPickTarget = 'B';
        updateMapModeBadge();
        scheduleRouteRefresh();
        showToast('Joriy joylashuvingiz muvaffaqiyatli aniqlandi!', 'success');
      },
      () => {
        btn.textContent = '📍 Joylashuvim';
        showToast('GPS ruxsati berilmadi. Xaritadan yoki ro‘yxatdan tanlang.', 'error');
      },
      { timeout: 8000 }
    );
  }

  // ================= INIT =================
  function init() {
    const savedTheme = localStorage.getItem(D.THEME_KEY) || 'light';
    document.documentElement.setAttribute('data-theme', savedTheme);
    $('btnTheme').textContent = savedTheme === 'dark' ? '☀️' : '🌙';
    $('demandPill').textContent = currentDemandMultiplier().label;

    renderSavedPlacesAndLocations();
    renderTariffsAndFleet();
    renderHeroAndTables();
    updateMapModeBadge();

    MapMod.init('mapContainer', 'mapFallback', (lat, lng) => {
      const near = findNearestLandmark(lat, lng);
      const label = near ? `${near.name} yaqini` : `Xarita nuqtasi (${lat}, ${lng})`;
      if (state.mapPickTarget === 'A') {
        state.pickupCoord = { lat, lng };
        $('pickupAddress').value = label;
        state.mapPickTarget = state.hasStop ? 'S' : 'B';
      } else if (state.mapPickTarget === 'S') {
        state.stopCoord = { lat, lng };
        $('stopAddress').value = label;
        state.mapPickTarget = 'B';
      } else {
        state.dropoffCoord = { lat, lng };
        $('dropoffAddress').value = label;
        state.mapPickTarget = 'A';
      }
      updateMapModeBadge();
      scheduleRouteRefresh();
    });

    updatePricingUI();

    // Events
    document.querySelectorAll('.nav-btn').forEach((b) => b.addEventListener('click', () => switchTab(b.dataset.tab)));
    $('brandHome').addEventListener('click', (e) => { e.preventDefault(); switchTab('booking'); });
    $('btnTheme').addEventListener('click', () => {
      const next = document.documentElement.getAttribute('data-theme') === 'dark' ? 'light' : 'dark';
      document.documentElement.setAttribute('data-theme', next);
      localStorage.setItem(D.THEME_KEY, next);
      $('btnTheme').textContent = next === 'dark' ? '☀️' : '🌙';
    });

    $('btnDemoFill').addEventListener('click', demoFill);
    $('btnGeo').addEventListener('click', detectGPS);
    $('btnResetForm').addEventListener('click', resetBooking);
    $('orderForm').addEventListener('submit', handleFormSubmit);

    $('customerPhone').addEventListener('input', (e) => {
      e.target.value = formatUzPhone(e.target.value);
    });

    ['pickupAddress', 'stopAddress', 'dropoffAddress'].forEach((id) => {
      $(id).addEventListener('input', () => {
        if (id === 'pickupAddress') state.pickupCoord = null;
        else if (id === 'stopAddress') state.stopCoord = null;
        else state.dropoffCoord = null;
        scheduleRouteRefresh();
      });
    });

    $('btnAddStop').addEventListener('click', () => {
      state.hasStop = true;
      $('stopFieldWrap').classList.remove('hidden');
      $('btnAddStop').classList.add('hidden');
      state.mapPickTarget = 'S';
      updateMapModeBadge();
    });
    $('btnRemoveStop').addEventListener('click', () => {
      state.hasStop = false;
      state.stopCoord = null;
      $('stopAddress').value = '';
      $('stopFieldWrap').classList.add('hidden');
      $('btnAddStop').classList.remove('hidden');
      state.mapPickTarget = 'B';
      updateMapModeBadge();
      scheduleRouteRefresh();
    });

    $('btnPickMapA').addEventListener('click', () => { state.mapPickTarget = 'A'; updateMapModeBadge(); showToast('Xaritadan A nuqtani bosing.', 'info'); });
    $('btnPickMapStop').addEventListener('click', () => { state.mapPickTarget = 'S'; updateMapModeBadge(); showToast('Xaritadan oraliq nuqtani bosing.', 'info'); });
    $('btnPickMapB').addEventListener('click', () => { state.mapPickTarget = 'B'; updateMapModeBadge(); showToast('Xaritadan B nuqtani bosing.', 'info'); });

    $('btnSwap').addEventListener('click', () => {
      const tmp = $('pickupAddress').value;
      $('pickupAddress').value = $('dropoffAddress').value;
      $('dropoffAddress').value = tmp;
      const tc = state.pickupCoord;
      state.pickupCoord = state.dropoffCoord;
      state.dropoffCoord = tc;
      scheduleRouteRefresh();
    });

    $('scheduleMode').addEventListener('change', (e) => {
      $('scheduleDateTimeWrap').classList.toggle('hidden', e.target.value !== 'later');
    });

    document.querySelectorAll('#extrasGrid input[type="checkbox"]').forEach((b) => {
      b.addEventListener('change', updatePricingUI);
    });

    document.querySelectorAll('#paymentPills .pay-pill').forEach((btn) => {
      btn.addEventListener('click', () => {
        document.querySelectorAll('#paymentPills .pay-pill').forEach((b) => b.classList.remove('active'));
        btn.classList.add('active');
        state.paymentMethod = btn.dataset.pay;
        $('cardNote').classList.toggle('hidden', state.paymentMethod !== 'karta');
      });
    });

    const applyPromoCode = (raw) => {
      const code = String(raw || '').trim().toUpperCase();
      $('promoInput').value = code;
      const msg = $('promoMsg');
      if (!code) { state.appliedPromo = null; msg.textContent = ''; updatePricingUI(); return; }
      if (D.PROMOS[code]) {
        state.appliedPromo = code;
        msg.className = 'promo-msg ok';
        msg.textContent = `✓ ${D.PROMOS[code].label} qo‘llandi!`;
      } else {
        state.appliedPromo = null;
        msg.className = 'promo-msg err';
        msg.textContent = 'Promo-kod topilmadi (TAXI10, TALABA15, SALOM5000).';
      }
      updatePricingUI();
    };
    $('btnApplyPromo').addEventListener('click', () => applyPromoCode($('promoInput').value));
    document.querySelectorAll('.promo-tag').forEach((b) => b.addEventListener('click', () => applyPromoCode(b.dataset.code)));

    // Modal & OTP
    $('btnCloseModal').addEventListener('click', closeModal);
    $('btnEditOrder').addEventListener('click', closeModal);
    $('btnFinalConfirm').addEventListener('click', finalizeOrder);
    $('btnResendOtp').addEventListener('click', () => {
      if (state.pendingDraft) sendSimulatedOtp(state.pendingDraft.customerPhone);
    });
    $('btnCloseSms').addEventListener('click', () => $('smsPopup').classList.add('hidden'));
    $('btnAutofillSms').addEventListener('click', () => {
      $('otpInput').value = state.expectedOtp || '';
      $('otpStatus').textContent = '✓ Kod kiritildi';
      $('otpStatus').className = 'otp-status ok';
      $('smsPopup').classList.add('hidden');
    });
    $('otpInput').addEventListener('input', (e) => {
      e.target.value = e.target.value.replace(/\D/g, '').slice(0, 4);
      if (e.target.value === state.expectedOtp) {
        $('otpStatus').textContent = '✓ Tasdiqlandi';
        $('otpStatus').className = 'otp-status ok';
      } else {
        $('otpStatus').textContent = '';
      }
    });

    // Chat
    $('btnToggleChatClose').addEventListener('click', () => $('driverChatBox').classList.add('hidden'));
    $('btnSendChat').addEventListener('click', () => sendChatMessage($('chatInput').value));
    $('chatInput').addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); sendChatMessage($('chatInput').value); } });
    document.querySelectorAll('.chat-qbtn').forEach((b) => b.addEventListener('click', () => sendChatMessage(b.dataset.msg)));

    // Rating stars
    document.querySelectorAll('#starContainer button').forEach((btn) => {
      btn.addEventListener('click', () => {
        const val = Number(btn.dataset.star);
        const orders = loadOrders();
        const cur = orders.find((o) => o.id === state.activeOrderId);
        if (!cur) return;
        cur.rating = val;
        saveOrders(orders);
        renderRatingUI(cur);
        renderHeroAndTables();
        showToast(`Bahoyingiz (${val}★) saqlandi!`, 'success');
      });
    });

    // Filters & Exports
    $('orderSearch').addEventListener('input', renderHeroAndTables);
    $('statusFilter').addEventListener('change', renderHeroAndTables);
    $('tariffFilter').addEventListener('change', renderHeroAndTables);
    $('fleetTariffFilter').addEventListener('change', renderTariffsAndFleet);
    $('btnExportCsv').addEventListener('click', () => { ReceiptMod.exportCSV(loadOrders()); showToast('CSV hisobot yuklab olindi.', 'success'); });
    $('btnExportJson').addEventListener('click', () => { ReceiptMod.exportJSON(loadOrders()); showToast('JSON fayl yuklab olindi.', 'success'); });

    // Global table handlers
    window.__viewReceipt = (id) => {
      const order = loadOrders().find((o) => o.id === id);
      if (!order) return;
      switchTab('booking');
      renderReceipt(order);
    };
    window.__repeatOrder = (id) => {
      const o = loadOrders().find((x) => x.id === id);
      if (!o) return;
      switchTab('booking');
      $('customerName').value = o.customerName;
      $('customerPhone').value = o.customerPhone;
      $('pickupAddress').value = o.pickup;
      $('dropoffAddress').value = o.dropoff;
      if (o.stop) {
        state.hasStop = true;
        $('stopFieldWrap').classList.remove('hidden');
        $('btnAddStop').classList.add('hidden');
        $('stopAddress').value = o.stop;
      }
      state.selectedTariff = o.tariffId;
      $('orderComment').value = o.comment || '';
      scheduleRouteRefresh();
      showToast('Oldingi buyurtma formaga nusxalandi!', 'info');
    };
  }

  document.addEventListener('DOMContentLoaded', init);
})();
