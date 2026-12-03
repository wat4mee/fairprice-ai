# Huquqiy asoslar: qo‘lda tekshirish uchun hisobot

Tekshirildi: 2026-12-03. Sintetik demo; yuridik maslahat emas. Detektor natijasi huquqiy aybdorlik haqidagi qaror emas.

## Hujjatlar

1. **“Raqobat toʻgʻrisida”** — Oʻzbekiston Respublikasining 2023-yil 3-iyuldagi **O‘RQ-850-son Qonuni**. [Rasmiy hujjat](https://lex.uz/docs/-6518381). Joriy matn 2026-12-03 kuni tekshirildi.
2. **“Isteʼmolchilarning huquqlarini himoya qilish toʻgʻrisida”** — 1996-yil 26-apreldagi **221-I-son Qonun**. Aynan so‘ralgan [23.01.2025 tahriri](https://lex.uz/docs/-4704?ONDATE=23.01.2025) ishlatildi; uni keyingi tahrir bilan aralashtirmadik.
3. **“Oʻzbekiston Respublikasida chakana savdo qoidalarini hamda Oʻzbekiston Respublikasida umumiy ovqatlanish mahsulotlarini (xizmatlarini) ishlab chiqarish va sotish qoidalarini tasdiqlash toʻgʻrisida”** — Vazirlar Mahkamasining 2003-yil 13-fevraldagi **75-son qarori**, 1-ilova. [Rasmiy hujjat](https://lex.uz/docs/-243235). Joriy matn 2026-12-03 kuni tekshirildi.

## Har bir modda/bandning aniq joyi

| Tizim turi | Aniq joy (havola bevosita xatboshiga olib boradi) | Chegara va qo‘llanishi |
| --- | --- | --- |
| FAKE_DISCOUNT | [VMQ75, 1-ilova, 187²²-band, ikkinchi xatboshi — ikkinchi jumla](https://lex.uz/docs/-243235#-7808407) | Chegirma oldidagi narx oxirgi 30 kunning eng past narxi. **Qishloq xo‘jaligi mahsulotlari mustasno.** Bir xil tovar/shart va dalillar tekshiriladi. |
| PRICE_GOUGING, PRICE_ANOMALY | [O‘RQ-850, 11-modda, birinchi qism](https://lex.uz/docs/-6518381#-6519613) | Ustun mavqe hamda narx/xarajat yoki sifat hisobiga foyda mezonlari talab etiladi. Medianadan farqning o‘zi yetarli emas. Anomaliya past narx bo‘lishi ham mumkin; 11-modda past narx uchun bevosita asos emas. |
| SYNC_INCREASE | [O‘RQ-850, 19-modda, ikkinchi qism, ikkinchi xatboshi](https://lex.uz/docs/-6518381#-6519706) | Kelishuv/muvofiqlashtirilgan harakatlar tekshiriladi. Sinxron o‘sishning o‘zi kartel isboti emas. Iqtibos — ro‘yxatdagi aynan narxga oid xatboshi. |
| INSTALLMENT_MARKUP | [221-I, 6-modda, ikkinchi qism, beshinchi xatboshi](https://lex.uz/docs/-4704?ONDATE=23.01.2025#-5962216) | Narx va sotib olish shartlari ochiqlanishi tekshiriladi. Ustamaning o‘zi avtomatik noqonuniy deb baholanmaydi. Iqtibos — narx va shartlarga oid qisqa xatboshi. |
| FAKE_SCARCITY | [221-I, 6-modda, birinchi qism — birinchi jumla](https://lex.uz/docs/-4704?ONDATE=23.01.2025#-5962152) | Axborot to‘g‘riligi tekshiriladi. O‘zgarmagan qoldiq hisoblagichi yolg‘onni o‘zi isbotlamaydi. |

Iqtiboslar `backend/data/legal/legal_basis.json` ichida asl yozuvda saqlangan. ÖZ rejimi ham asl iqtibos, akt nomi va modda yozuvini o‘zgartirmaydi. Ta’riflarning ru/en matnlari tushuntiruvchi tarjimalar, hujjatdan rasmiy iqtibos emas.

## Takliflar va cheklovlar

- `NO_NOTICE_INCREASE`, `NOTICE_TOO_LATE`: **48 soat — mentor maslahati asosidagi loyiha taklifi**.
- `NO_NOTICE_COMMISSION`: **komissiya xabarnomasi — loyiha taklifi**.
- Uchalasida `status=proposal`, `article/quote_uz/act_no/date=null`. Lex.uz bosh sahifasi faqat umumiy ma’lumot havolasi; bu taklifga qonuniy asos sifatida ko‘rsatilmaydi.
- Detektorlar, avvalgi `severity`, narx chegaralari va ground truth o‘zgarmadi. Qishloq xo‘jaligi istisnosini mahsulot kesimida avtomatik huquqiy tasniflash bu o‘zgarishga kirmaydi; UI/PDF inspektorga tekshirish zarurligini ochiq ko‘rsatadi.
- Mavjud `/demo/violations` va `/demo/cartels` javoblari faqat `legal` maydoni bilan kengaydi. CaseDossier bloki Qaror oldida. PDF shu reyestrdan foydalanadi.

## Tekshiruv va topshirish

- `pytest -q`: **209 passed** (25 ta yangi huquqiy asos testi); bitta mavjud Starlette/AnyIO eskirish ogohlantirishi.
- Inspektor `vitest run`: **34 passed** (8 ta yangi huquqiy asos UI testi).
- Inspektor va xaridor `npm run build`: **o‘tdi**.
- Uchta haqiqiy PDF (FAKT / SIGNAL / taklif), jami olti A4 sahifa ko‘zdan kechirildi: matn kesilmagan, bo‘lim sarlavhalari yolg‘iz qolmagan.
- Har bir reyestr iqtibosi va anchor manbadagi matnga alohida solishtirildi.
- Branch: `cx/legal-basis`. PR ochilmaydi, main’ga merge va deploy qilinmaydi. Kalitlar o‘qilmadi va o‘zgartirishlarga kiritilmadi.
