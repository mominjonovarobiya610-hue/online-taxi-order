# TezTaksi — Online taksi buyurtma berish sahifasi (forma + tasdiqlash)

**Muallif:** Mo‘minjonova Robiya (302-guruh, Andijon davlat universiteti)

## Asosiy imkoniyatlar

- **To‘liq buyurtma formasi va jonli validatsiya:** Mijoz ismi, avtomatik formatlanuvchi `+998 XX XXX XX XX` telefon raqami, A/B manzillar, ixtiyoriy **oraliq manzil (+)**, saqlangan manzillar (*Uy, Universitet, Savdo markazi*), 5 ta tarif (*Start, Ekonom, Komfort, Biznes, Miniven*), oldindan bron qilish va qo‘shimcha qulayliklar.
- **Interaktiv xarita va haqiqiy yo‘l marshruti:** Leaflet.js + OpenStreetMap + OSRM real yo‘l chizig‘i va masofa hisobi, `navigator.geolocation` orqali GPS joylashuv, oflayn holatda avtomatik SVG xarita zaxirasi.
- **Ikki bosqichli tasdiqlash + SMS kod (OTP):** Tasdiqlash oynasida to‘liq narx, biriktirilgan haydovchi va O‘zbekiston davlat raqami (`60 A 412 KA`) ko‘rsatiladi; 4 xonali SMS tasdiqlash kodi kiritilgach buyurtma rasmiylashtiriladi.
- **Elektron chek va jonli kuzatuv:** Noyob `ORD-2026-XXXX` / `CF-XXXXXX` kodlari, Canvas QR-kod, **xaritada harakatlanuvchi taksi simulyatsiyasi**, haydovchi bilan tezkor chat, 5 yulduzli baholash va teglar, **chekni PNG rasm qilib yuklab olish** hamda chop etish (`@media print`).
- **Tarix, Statistika va Eksport:** `LocalStorage` orqali saqlash, qidiruv/filtrlash, 1 bosishda qayta buyurtma berish, tarif/to‘lov bo‘yicha vizual grafiklar, **CSV / JSON eksport** va Kunduzgi/Tungi rejim.

## Fayllar tuzilishi

```text
Robiya_Online_Taksi/
├── index.html       # Asosiy semantik HTML5 sahifa
├── css/
│   └── style.css    # Moslashuvchan CSS3 dizayn (Light/Dark, Print)
├── js/
│   ├── data.js      # Tariflar, manzillar, haydovchilar, promo-kodlar
│   ├── map.js       # Leaflet + OSRM marshrut + harakatlanuvchi taksi
│   ├── receipt.js   # QR-kod, PNG chek yuklash va CSV/JSON eksport
│   └── app.js       # Forma, SMS tasdiqlash, chat, tarix va statistika
└── README.md
```

## Ishga tushirish

1. `index.html` faylini brauzerda oching — barcha funksiyalar darhol ishlaydi.
2. **GitHub Pages** uchun fayllarni repozitoriyga yuklab, `Settings → Pages → Branch: main / (root)` ni yoqing.
