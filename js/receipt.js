'use strict';

/**
 * TezTaksi — Elektron chek, QR-kod, PNG yuklash va CSV/JSON eksport moduli
 */
window.TaxiReceipt = (() => {
  function drawQR(canvas, payload) {
    const ctx = canvas.getContext('2d');
    const size = canvas.width;
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, size, size);

    const cells = 17;
    const cell = Math.floor((size - 8) / cells);
    const offset = Math.floor((size - cells * cell) / 2);

    let seed = 2166136261;
    for (let i = 0; i < payload.length; i++) {
      seed ^= payload.charCodeAt(i);
      seed = Math.imul(seed, 16777619);
    }
    const nextBit = () => {
      seed = (seed * 1664525 + 1013904223) >>> 0;
      return (seed >>> 24) & 1;
    };

    const drawFinder = (gx, gy) => {
      for (let r = 0; r < 5; r++) {
        for (let c = 0; c < 5; c++) {
          const dark = r === 0 || r === 4 || c === 0 || c === 4 || (r === 2 && c === 2);
          ctx.fillStyle = dark ? '#181a17' : '#ffffff';
          ctx.fillRect(offset + (gx + c) * cell, offset + (gy + r) * cell, cell, cell);
        }
      }
    };

    for (let r = 0; r < cells; r++) {
      for (let c = 0; c < cells; c++) {
        const skip =
          (r < 6 && c < 6) ||
          (r < 6 && c >= cells - 6) ||
          (r >= cells - 6 && c < 6);
        if (skip) continue;
        if (nextBit()) {
          ctx.fillStyle = '#181a17';
          ctx.fillRect(offset + c * cell, offset + r * cell, cell, cell);
        }
      }
    }
    drawFinder(0, 0);
    drawFinder(cells - 5, 0);
    drawFinder(0, cells - 5);
  }

  function downloadReceiptPng(order) {
    const canvas = document.createElement('canvas');
    canvas.width = 760;
    canvas.height = 960;
    const ctx = canvas.getContext('2d');

    // Background
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    // Header band
    ctx.fillStyle = '#181a17';
    ctx.fillRect(0, 0, canvas.width, 138);
    ctx.fillStyle = '#fbbf24';
    ctx.font = 'bold 34px Segoe UI, Arial, sans-serif';
    ctx.fillText('TezTaksi', 44, 66);
    ctx.fillStyle = '#d4d6ce';
    ctx.font = '18px Segoe UI, Arial, sans-serif';
    ctx.fillText('Elektron taksi buyurtma cheki', 44, 102);

    ctx.fillStyle = '#ffffff';
    ctx.textAlign = 'right';
    ctx.font = 'bold 22px Consolas, monospace';
    ctx.fillText(order.orderCode, 716, 66);
    ctx.fillStyle = '#fbbf24';
    ctx.font = 'bold 20px Consolas, monospace';
    ctx.fillText(`Tasdiqlash: ${order.confirmCode}`, 716, 102);
    ctx.textAlign = 'left';

    // Rows
    const rows = [
      ['Sana va vaqt', order.createdAt],
      ['Mijoz', `${order.customerName} (${order.customerPhone})`],
      ['Qayerdan (A)', order.pickup],
      ...(order.stop ? [['Oraliq manzil', order.stop]] : []),
      ['Qayerga (B)', order.dropoff],
      ['Masofa / Vaqt', `${order.distanceKm} km · ~${order.minutes} daqiqa`],
      ['Tarif / Yo‘lovchi', `${order.tariffName} · ${order.passengers} nafar`],
      ['To‘lov usuli', window.TAXI_DATA.PAY_LABELS[order.payment] || order.payment],
      ['Haydovchi', `${order.driver.name} (★ ${order.driver.rating})`],
      ['Avtomobil', `${order.driver.color} ${order.driver.car} · ${order.driver.region} ${order.driver.plate}`],
      ...(order.extrasLabels && order.extrasLabels.length ? [['Qo‘shimcha', order.extrasLabels.join(', ')]] : []),
      ...(order.discount > 0 ? [[`Chegirma (${order.promoCode})`, `-${order.discount.toLocaleString('uz-UZ')} so‘m`]] : []),
    ];

    let y = 190;
    rows.forEach(([k, v]) => {
      ctx.fillStyle = '#64748b';
      ctx.font = '18px Segoe UI, Arial, sans-serif';
      ctx.fillText(k, 44, y);
      ctx.fillStyle = '#181a17';
      ctx.font = 'bold 18px Segoe UI, Arial, sans-serif';
      ctx.textAlign = 'right';
      const val = String(v).length > 38 ? String(v).slice(0, 36) + '…' : String(v);
      ctx.fillText(val, 716, y);
      ctx.textAlign = 'left';
      ctx.strokeStyle = '#e5e7eb';
      ctx.beginPath();
      ctx.moveTo(44, y + 16);
      ctx.lineTo(716, y + 16);
      ctx.stroke();
      y += 46;
    });

    // Total box
    y += 14;
    ctx.fillStyle = '#fff4df';
    ctx.fillRect(44, y, 672, 76);
    ctx.strokeStyle = '#e08a0b';
    ctx.lineWidth = 2;
    ctx.strokeRect(44, y, 672, 76);
    ctx.fillStyle = '#181a17';
    ctx.font = 'bold 22px Segoe UI, Arial, sans-serif';
    ctx.fillText('JAMI TO‘LOV:', 68, y + 46);
    ctx.fillStyle = '#b96d04';
    ctx.textAlign = 'right';
    ctx.font = 'bold 28px Segoe UI, Arial, sans-serif';
    ctx.fillText(`${Number(order.finalPrice).toLocaleString('uz-UZ')} so‘m`, 692, y + 48);
    ctx.textAlign = 'left';

    // QR Code at bottom
    const qrCanvas = document.createElement('canvas');
    qrCanvas.width = 110;
    qrCanvas.height = 110;
    drawQR(qrCanvas, `${order.orderCode}|${order.confirmCode}|${order.finalPrice}`);
    ctx.drawImage(qrCanvas, 44, 815);

    ctx.fillStyle = '#475569';
    ctx.font = '16px Segoe UI, Arial, sans-serif';
    ctx.fillText('Xizmatimizdan foydalanganingiz uchun rahmat!', 174, 856);
    ctx.fillStyle = '#64748b';
    ctx.font = '14px Segoe UI, Arial, sans-serif';
    ctx.fillText('TezTaksi · Mo‘minjonova Robiya (302-guruh)', 174, 886);

    const a = document.createElement('a');
    a.href = canvas.toDataURL('image/png');
    a.download = `chek_${order.orderCode}.png`;
    a.click();
  }

  function exportCSV(orders) {
    const D = window.TAXI_DATA;
    const header = [
      'Buyurtma kodi', 'Tasdiqlash kodi', 'Mijoz', 'Telefon',
      'Qayerdan', 'Oraliq manzil', 'Qayerga', 'Masofa (km)',
      'Tarif', 'Haydovchi', 'Avtomobil', 'Chegirma', 'Jami narx (so‘m)',
      'To‘lov', 'Holat', 'Baho', 'Yaratilgan vaqt',
    ];
    const rows = [header];
    orders.forEach((o) => {
      rows.push([
        o.orderCode,
        o.confirmCode,
        o.customerName,
        o.customerPhone,
        o.pickup,
        o.stop || '-',
        o.dropoff,
        o.distanceKm,
        o.tariffName,
        o.driver.name,
        `${o.driver.car} (${o.driver.region} ${o.driver.plate})`,
        o.discount || 0,
        o.finalPrice,
        D.PAY_LABELS[o.payment] || o.payment,
        D.STATUS_LABELS[o.status] || o.status,
        o.rating || '-',
        o.createdAt,
      ]);
    });
    const csv = '\ufeff' + rows.map((r) => r.map((v) => `"${String(v).replaceAll('"', '""')}"`).join(',')).join('\n');
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8' }));
    a.download = 'teztaksi_buyurtmalar.csv';
    a.click();
  }

  function exportJSON(orders) {
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([JSON.stringify(orders, null, 2)], { type: 'application/json' }));
    a.download = 'teztaksi_buyurtmalar.json';
    a.click();
  }

  return { drawQR, downloadReceiptPng, exportCSV, exportJSON };
})();
