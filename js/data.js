'use strict';

/**
 * TezTaksi — Ma'lumotlar moduli
 * Tariflar, shahar manzillari, haydovchilar, promo-kodlar va holatlar lug'ati
 */
window.TAXI_DATA = {
  STORAGE_KEY: 'teztaksi_pro_orders_v3',
  SAVED_PLACES_KEY: 'teztaksi_pro_places_v3',
  THEME_KEY: 'teztaksi_pro_theme_v3',

  CITY_CENTER: [40.7755, 72.3500],

  TARIFFS: [
    {
      id: 'start',
      name: 'Start',
      badge: 'Eng arzon',
      base: 5000,
      perKm: 1500,
      perMin: 200,
      capacity: 4,
      eta: 3,
      cars: 'Matiz, Spark, Damas',
      desc: 'Qisqa masofalar uchun eng tejamkor va tez keladigan tarif.',
      color: '#64748b',
    },
    {
      id: 'ekonom',
      name: 'Ekonom',
      badge: 'Ommabop',
      base: 6500,
      perKm: 1800,
      perMin: 250,
      capacity: 4,
      eta: 4,
      cars: 'Cobalt, Nexia 3, Onix',
      desc: 'Kundalik shahar ichidagi qulay va hamyonbop safarlar.',
      color: '#e08a0b',
    },
    {
      id: 'komfort',
      name: 'Komfort',
      badge: 'Qulay',
      base: 9500,
      perKm: 2400,
      perMin: 350,
      capacity: 4,
      eta: 5,
      cars: 'Gentra, Tracker, Monza',
      desc: 'Keng salon, konditsioner va yuqori reytingli haydovchilar.',
      color: '#2563eb',
    },
    {
      id: 'biznes',
      name: 'Biznes',
      badge: 'Premium',
      base: 15000,
      perKm: 3600,
      perMin: 500,
      capacity: 4,
      eta: 6,
      cars: 'Malibu 2, BYD Song, Kia K5',
      desc: 'Rasmiy uchrashuvlar va maksimal qulaylik uchun biznes-klass.',
      color: '#0f172a',
    },
    {
      id: 'miniven',
      name: 'Miniven',
      badge: '6 o‘rin',
      base: 12500,
      perKm: 3000,
      perMin: 400,
      capacity: 6,
      eta: 7,
      cars: 'Orlando, Kia Carnival, Chery Tiggo 8',
      desc: 'Oila, do‘stlar va katta yuklar bilan qulay sayohat uchun.',
      color: '#15803d',
    },
  ],

  LOCATIONS: [
    { name: 'Andijon davlat universiteti', district: 'Markaz', lat: 40.7689, lng: 72.3597 },
    { name: 'Markaziy bozor (Eski shahar)', district: 'Eski shahar', lat: 40.7824, lng: 72.3442 },
    { name: 'Temiryo‘l vokzali', district: 'Vokzal', lat: 40.7932, lng: 72.3618 },
    { name: 'Bobur nomidagi madaniyat bog‘i', district: 'Bog‘ishamol', lat: 40.7521, lng: 72.3885 },
    { name: 'Andijon xalqaro aeroporti', district: 'Aeroport', lat: 40.7277, lng: 72.2940 },
    { name: 'Yangi bozor savdo majmuasi', district: 'Yangi shahar', lat: 40.7745, lng: 72.3321 },
    { name: 'Viloyat ko‘p tarmoqli shifoxonasi', district: 'Markaz', lat: 40.7798, lng: 72.3529 },
    { name: 'O‘zbegim savdo markazi', district: 'Markaz', lat: 40.7763, lng: 72.3489 },
    { name: 'Andijon IT Park', district: 'Markaz', lat: 40.7712, lng: 72.3556 },
    { name: 'Klub dahasi (3-mikrorayon)', district: 'Yangi shahar', lat: 40.7628, lng: 72.3264 },
    { name: 'Alisher Navoiy bog‘i', district: 'Markaz', lat: 40.7840, lng: 72.3515 },
    { name: 'Andijon tibbiyot instituti', district: 'Markaz', lat: 40.7785, lng: 72.3588 },
  ],

  SAVED_PLACES_DEFAULT: [
    { id: 'home', icon: '🏠', label: 'Uy', address: 'Klub dahasi (3-mikrorayon)', lat: 40.7628, lng: 72.3264 },
    { id: 'uni', icon: '🎓', label: 'Universitet', address: 'Andijon davlat universiteti', lat: 40.7689, lng: 72.3597 },
    { id: 'mall', icon: '🛍️', label: 'Savdo markazi', address: 'O‘zbegim savdo markazi', lat: 40.7763, lng: 72.3489 },
  ],

  DRIVERS: [
    { id: 1, name: 'Boburjon Ergashev', phone: '+998 90 310 14 22', car: 'Chevrolet Spark', color: 'Oq', region: '60', plate: 'A 218 GA', tariff: 'start', rating: 4.8, trips: 1240, exp: '4 yil', available: true },
    { id: 2, name: 'Sherzod Qosimov', phone: '+998 91 612 88 09', car: 'Chevrolet Matiz', color: 'Kumush', region: '60', plate: 'D 509 BA', tariff: 'start', rating: 4.7, trips: 890, exp: '3 yil', available: true },
    { id: 3, name: 'Alisher Karimov', phone: '+998 90 124 56 78', car: 'Chevrolet Cobalt', color: 'Oq', region: '60', plate: 'A 412 KA', tariff: 'ekonom', rating: 4.9, trips: 2150, exp: '6 yil', available: true },
    { id: 4, name: 'Sardorbek Tursunov', phone: '+998 91 455 23 10', car: 'Chevrolet Onix', color: 'Kulrang', region: '60', plate: 'B 738 DA', tariff: 'ekonom', rating: 4.9, trips: 1680, exp: '5 yil', available: true },
    { id: 5, name: 'Dilshod Mahmudov', phone: '+998 93 218 90 45', car: 'Chevrolet Gentra', color: 'Qora', region: '60', plate: 'C 505 MA', tariff: 'komfort', rating: 5.0, trips: 2940, exp: '7 yil', available: true },
    { id: 6, name: 'Bekzod Rahimov', phone: '+998 90 540 11 22', car: 'Chevrolet Tracker', color: 'Oq', region: '60', plate: 'E 819 FA', tariff: 'komfort', rating: 5.0, trips: 1870, exp: '5 yil', available: true },
    { id: 7, name: 'Jasur Abdullayev', phone: '+998 97 711 22 33', car: 'Chevrolet Malibu 2', color: 'Qora', region: '60', plate: 'H 077 AA', tariff: 'biznes', rating: 5.0, trips: 3420, exp: '9 yil', available: true },
    { id: 8, name: 'Ulug‘bek Sobirov', phone: '+998 94 330 88 99', car: 'BYD Song Plus', color: 'To‘q ko‘k', region: '60', plate: 'K 901 BA', tariff: 'biznes', rating: 4.9, trips: 1520, exp: '6 yil', available: true },
    { id: 9, name: 'Otabek Xolmatov', phone: '+998 99 600 77 44', car: 'Chevrolet Orlando', color: 'Oq', region: '60', plate: 'M 324 EA', tariff: 'miniven', rating: 4.9, trips: 2010, exp: '8 yil', available: true },
    { id: 10, name: 'Farruxjon Ismoilov', phone: '+998 91 670 44 11', car: 'Kia Carnival', color: 'Ko‘k', region: '60', plate: 'N 615 CA', tariff: 'miniven', rating: 5.0, trips: 1790, exp: '7 yil', available: true },
  ],

  PROMOS: {
    TAXI10: { type: 'percent', value: 10, label: '10% chegirma' },
    TALABA15: { type: 'percent', value: 15, label: 'Talabalar uchun 15% chegirma' },
    ANDIJON20: { type: 'percent', value: 20, label: 'Maxsus 20% chegirma' },
    SALOM5000: { type: 'fixed', value: 5000, label: '5 000 so‘m chegirma' },
  },

  STATUS_LABELS: {
    tasdiqlangan: 'Tasdiqlangan',
    yolda: 'Haydovchi yo‘lda',
    yetib_keldi: 'Manzilga yetib keldi',
    safarda: 'Safar davom etmoqda',
    yakunlangan: 'Yakunlangan',
    bekor_qilingan: 'Bekor qilingan',
  },

  PAY_LABELS: {
    naqd: 'Naqd pul',
    karta: 'Uzcard / Humo',
    onlayn: 'Click / Payme',
  },

  RATING_TAGS: [
    'Toza salon',
    'Xushmuomala haydovchi',
    'Tez yetib keldi',
    'Xavfsiz haydash',
    'Qulay musiqa',
  ],

  DRIVER_AUTO_REPLIES: [
    'Yaxshi, tushundim! Hozir yetib boraman.',
    'Xavotir olmang, asosiy kirish oldida kutib turaman.',
    'Rahmat, yo‘ldaman — 2–3 daqiqada manzilda bo‘laman.',
    'Albatta, yukxonani bo‘shatib qo‘yaman.',
  ],

  carSvg(color) {
    return `<svg viewBox="0 0 64 28" width="44" height="20" fill="none" aria-hidden="true">
      <path d="M9 18L14 9C15.4 6.6 18 5 20.8 5H39.5C42.5 5 45.2 6.6 46.8 9L52.5 14.5C55.6 15 58 17.2 58 20V22H6V20C6 18.8 7.3 18 9 18Z" fill="${color}" fill-opacity="0.18" stroke="${color}" stroke-width="2" stroke-linejoin="round"/>
      <path d="M18 13L21 8H38L43 13H18Z" fill="${color}" fill-opacity="0.3"/>
      <circle cx="17" cy="22" r="4.2" fill="#181a17" stroke="#fff" stroke-width="1.6"/>
      <circle cx="47" cy="22" r="4.2" fill="#181a17" stroke="#fff" stroke-width="1.6"/>
    </svg>`;
  },

  uzPlateHtml(driver) {
    return `<span class="uz-plate"><span class="uz-reg">${driver.region}</span><span class="uz-num">${driver.plate}</span><span class="uz-flag">UZ</span></span>`;
  },
};
