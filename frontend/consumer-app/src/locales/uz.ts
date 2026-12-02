// O'zbekcha (lotin) — asosiy til; boshqa tillar shu kalitlar bo'yicha tekshiriladi (TypeScript)
export const uz = {
  'app.title': 'FairPrice — narxlarni solishtiring',
  'demo.banner': "DEMO MA'LUMOT — sintetik",
  'currency': "so'm",
  'nav.compare': 'Taqqoslash',
  'nav.demo': 'Demo: shokolad →',

  'home.title': 'Qayerda arzon? Chegirma haqiqiymi?',
  'home.sub': "Tovar nomini yozing — do'konlarda narxni yonma-yon ko'ring.",
  'home.placeholder': 'Masalan: sut, shokolad, smartfon',
  'home.search': 'Qidirish',
  'home.tour.title': "🍫 Demo: «Yashil Vodiy» shokoladi",
  'home.tour.sub': 'Eng arzon, haqiqiy aksiya, soxta aksiya va qimmat taklif — bir joyda',
  'home.categories': 'Kategoriyalar',
  'home.deals': 'Bugungi haqiqiy aksiyalar',
  'cat.stats': '{n} tovar · {m} taklif',

  'search.placeholder': 'Tovar nomi',
  'search.all': 'Hammasi',
  'search.results': '{n} ta tovar',
  'search.from': '{pack} uchun eng arzon',
  'search.stores': "{n} ta do'konda · eng arzon: {store}",
  'search.saving': 'Tejash {pct}%',
  'search.real': 'Haqiqiy aksiya bor',

  'product.back': '← Bosh sahifa',
  'product.quality': 'sifat: {q}/100',
  'product.pack': 'Qadoq',
  'product.cheapest': 'Eng arzon taklif',
  'product.compare': "⚖️ Taqqoslashga qo'shish",
  'product.stores': "Do'konlar ({n})",
  'product.history': 'Narx tarixi (30 kun)',
  'product.history.hint': "Do'konni tanlang — grafik o'zgaradi.",

  'badge.cheapest': '💰 Eng arzon',
  'badge.best_quality': '⭐ Eng sifatli',
  'badge.best_value': '👍 Narxiga yaxshi',
  'tag.pricey': 'Bozordan qimmat',
  'tag.discount': 'Chegirma −{pct}%',

  'verdict.real': 'Haqiqiy chegirma: tekshirildi',
  'verdict.suspicious': "Chegirmani o'zingiz tekshirib ko'ring",
  'verdict.fake': 'Shubhali chegirma: avval narx oshirilgan',
  'deal.checked': '−{pct}% tekshirildi',

  'flag.FAKE_DISCOUNT': 'Chizilgan narx chegirmadan oldingi 30 kundagi eng past narxdan ({min}) baland.',
  'flag.NO_NOTICE_INCREASE': 'Narx {pct}% oshgan ({old} → {new}), mos xabarnoma topilmadi.',
  'flag.NOTICE_TOO_LATE': 'Narx {pct}% oshgan, xabarnoma {lead} soat oldin berilgan (taklif etilgan mezon: 48 soat).',
  'flag.SYNC_INCREASE': "{n} ta do'kon 24 soat ichida narxni {pmin}–{pmax}% oshirgan.",
  'flag.PRICE_ANOMALY': "Narx boshqa do'konlar medianasidan ({median}) {dev}% farq qiladi.",
  'flag.PRICE_GOUGING': "Narx boshqa do'konlar medianasidan ({median}) {dev}% baland va hammadan qimmat.",

  'chart.min30': '30 kunlik minimum',
  'chart.promo': 'Aksiya',
  'chart.price': 'Narx',
  'chart.old': 'Chizilgan narx',
  'chart.date': 'Sana: {d}',
  'chart.legend': "Ko'k — haqiqiy narx. Qizil punktir — do'kon ko'rsatgan eski narx. Sariq zona — aksiya davri.",

  'compare.title': 'Taqqoslash',
  'compare.hint': '2–3 ta tovarni tanlang.',
  'compare.stores': "{store} · {n} do'kon",

  'state.loading': 'Yuklanmoqda…',
  'state.empty': "Hech narsa topilmadi. Boshqa so'z bilan urinib ko'ring.",
  'state.notfound': 'Tovar topilmadi.',
  'state.error': 'Xatolik: {e}. Server ishlayaptimi?',
  'state.retry': 'Qayta urinish',
  'page.notfound': 'Sahifa topilmadi.',
  'page.home': 'Bosh sahifa',
} as const

export type Key = keyof typeof uz
