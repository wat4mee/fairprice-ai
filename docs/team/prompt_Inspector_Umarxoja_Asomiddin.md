# Inspektor platformasi — Umarxo'ja + Asomiddin uchun prompt

> Shu matnni to'liq nusxalab Claude Code / Antigravity ga birinchi xabar qilib bering. Ikkovingiz bir xil promptdan boshlaysiz, rollar pastda ajratilgan.

---

## Kontekst

Sen FairPrice AI jamoasi (JSON) uchun ishlaysan. Hakaton: «AI Competition & Consumer Protection Challenge 2026», trek AI-12 «Soxta chegirmalarni aniqlash». Mijoz — Raqobat qo'mitasi inspektori.

Avval o'qi: `CLAUDE.md`, `docs/synthetic-data-spec.md` (**asosiy hujjat**), `docs/api-contract.md`, `ml/analyze.py`.

Loyihada **ikki platforma** bor, ikkalasi bitta sintetik bazadan va bitta AI natijasidan (`findings` jadvali) oziqlanadi:
1. Iste'molchi platformasi (10–15 do'konda narx, qayerda arzon/sifatli/aksiya) — buni Muhammadshahzod va Temurbek qiladi. Unga **tegma**.
2. **Inspektor platformasi — bu sizning vazifangiz.** Inspektorga ko'rsatadi: qayerda narx haddan baland, qayerda soxta aksiya, qayerda do'konning komissiya stavkasi baland, hammasi grafiklar bilan.

Baza SINTETIK (uydirma do'konlar, uydirma narxlar). Har ekranning tepasida doim «DEMO MA'LUMOT — sintetik» belgisi tursin. Haqiqiy raqam o'ylab topma: faqat bazadan yoki `backend/mocks/synthetic/` dan ol.

## Maqsad

Inspektor 30 soniyada javob olsin: «Qaysi do'kon, qaysi tovar, nima buzilgan, qanday dalil bor, men nima qilay?». Professional ko'rinish: toza dizayn, tez ishlaydi, mobilda ham sinmaydi.

## Sahifalar (MVP)

1. **Umumiy ko'rinish (Overview).** KPI kartalar: tekshirilgan takliflar, topilgan holatlar (FACT / SIGNAL), eng ko'p buzgan do'konlar, «Halol chegirmalar indeksi». Filtr: kategoriya (oziq-ovqat / texnika / dori-darmon), do'kon turi, shahar, sana.
2. **Narx anomaliyalari.** «Qayerda narx o'ta baland»: kategoriya bo'yicha narx taqsimoti (box-plot yoki scatter), medianadan oshgan takliflar jadvali, `price / median` nisbati bo'yicha saralash.
3. **Soxta aksiyalar.** Ro'yxat + holat sahifasi: 60 kunlik narx grafigi, ustiga «ko'rsatilgan eski narx» chizig'i va «30 kunlik minimum» chizig'i, aksiya boshlangan joy belgilangan. Sabablar (`reasons`) va dalil.
4. **Komissiyalar.** Do'kon × kategoriya issiqlik xaritasi (heatmap): `commission_pct`, me'yor va farq (`delta`). Me'yordan yuqori kataklar ajralib tursin.
5. **Do'kon profili.** Holatlar soni va dinamikasi, aksiyalar ulushi, komissiyalar, eng yomon 10 taklif.
6. **Holat (case) sahifasi.** Hamma dalil, «Tasdiqlash» / «Rad etish» tugmalari (`POST /findings/{id}/review`), PDF-protokolni yuklab olish (PDF'ni Muhammadshahzod tayyorlaydi — hozircha tugma 501 bo'lishi mumkin, yuklanmay tursa chiroyli xabar ko'rsat).
7. **AI sifati.** `GET /ai/metrics`: har detektor (A–F) uchun precision / recall / F1, ablation jadvali («qaysi qatlamni olib tashlasak natija qanchaga tushadi»). Jyuri «AI qayerda?» deb so'raganda aynan shu sahifa ko'rsatiladi.

## Texnik talablar

- React + Vite + TypeScript, grafiklar uchun Recharts yoki ECharts (bittasini tanla), so'rovlar uchun TanStack Query. Papka: `frontend/inspector/`.
- Kontrakt birinchi. API yo'llari `docs/synthetic-data-spec.md` §4 da. Bazaviy manzil `VITE_API_URL`. Backend tayyor bo'lguncha `backend/mocks/synthetic/*.json` bilan ishla, `VITE_USE_MOCKS=1`.
- Format kerak bo'lib qolsa (maydon yetishmasa) — to'xta, o'zingcha o'ylab topma. Avval `docs/synthetic-data-spec.md` ni yangilash taklifini yoz.
- Foydalanuvchiga ko'rinadigan matn — o'zbekcha (lotin). Kod izohlari — ruscha. Raqamlar `12 399 000 so'm` ko'rinishida.
- Yuklanish, bo'sh holat va xato holatlarini har sahifada qil. Klaviatura va kontrast (WCAG AA).
- `.env`, kalit va tokenlarni commit qilma. Pushdan oldin `pytest -q` (backend tegsang) va `npm run build` o'tsin.

## Rollar

### Asomiddin — frontend (`frontend/inspector/`)
Hamma sahifa va grafiklar, filtrlar, dizayn tizimi (ranglar: FACT — qizil, SIGNAL — sariq, NORMAL — yashil, INSUFFICIENT_DATA — kulrang), demo rejimi (sahnada Asomiddin boshqaradi, shuning uchun «demo tour» tugmasi: 3 ta tayyor holatga bir bosishda o'tish). Temurbek Figma'da dizayn beradi — dizaynga mos bo'l, kelishmovchilik bo'lsa Temurbek bilan hal qil.

### Umarxo'ja — AI va inspektor API (`ml/`, `backend/app/inspector.py`, `tests/`)
0. **Boshlang'ich nuqta TAYYOR** (bu 1-bosqichdan oldin o'qi):
   - `from data_gen.generate import build; db = build(42)` — butun baza Python'da (Postgres kerak emas).
   - `ml/synth_adapter.py` — bazani `ml/analyze.py` snapshot'lariga aylantiradi va A/B/E/F qoidalarini yurgizadi. Iste'molchi API hozir shundan «soxta aksiya» belgisini oladi.
   - `python -m ml.eval_synth` — `ground_truth` bilan precision/recall. Bazaviy natija (seed 42): FAKE_DISCOUNT 1.0/1.0, PCT_MISMATCH 1.0/1.0, INSTALLMENT_MARKUP 1.0/1.0, FAKE_SCARCITY precision 0.65 (17 ta «qiyin» halol misol xato topiladi) / recall 1.0, **PRICE_GOUGING — detektor yo'q (recall 0)**.
   - Eslatma: sintetik buzilishlar qoidalarga mos yozilgan, shuning uchun bu raqamlar **optimistik**. Qiyinroq holatlar (aralash buzilishlar, shovqin) qo'shish va PRICE_GOUGING, D (ruptures), komissiya detektorlarini yozish — sening ishing.
   - Format: `flags`/`reasons` shakli (`layer, code, severity, text, evidence`) o'zgarmasin — iste'molchi sayti shunga tayanadi.
1. `ml/analyze.py` ni yangi bazaga moslashtir: bitta taklif uchun 60 kunlik `price_history` bo'yicha A (30 kunlik qoida, % mos kelmasligi), B (kategoriya mediana/MAD), D (`ruptures` bilan narx sakrashi), E (to'lov × oy), F (qotib qolgan «N dona qoldi»). Yangi qoida — yangi test.
2. **Komissiya tahlili:** `commission_rates` ni `category_norms` bilan solishtir.
3. Hammasini `findings` jadvaliga yoz (`type`, `severity`, `score`, `evidence_json`, `rule_ref`). Faqat FACT'ni ishonchli joyga qo'y: **precision muhimroq**, halol do'konni ayblama.
4. **Baholash:** `ground_truth` bilan solishtirib har tur uchun precision / recall / F1 hisobla, ablation qil (qatlamni birin-ketin o'chirib). Natija `GET /ai/metrics` orqali beriladi. `ground_truth` ni detektor kirishiga **berma** — faqat baholash uchun.
5. Inspektor endpointlari (`docs/synthetic-data-spec.md` §4): overview, price-anomalies, fake-promos, commissions, stores/{id}, findings, review. Avval mock JSON'ni `backend/mocks/synthetic/` ga qo'y — Asomiddin darhol ishlay boshlasin.
6. LLM (Gemini) faqat faktlar asosida qisqa o'zbekcha xulosa yozadi, hech narsa o'ylab topmaydi; shablon zaxira bo'ladi.

Ikkovingiz o'rtasidagi shartnoma: JSON shakli. Birinchi 30 daqiqada mock fayllar shakli bo'yicha kelishib oling, keyin parallel ishlang.

## Bosqichlar

| Bosqich | Nima | Tayyor bo'lish belgisi |
| --- | --- | --- |
| 1 (hozir) | Mock JSON shakllari + loyiha skeleti, Overview sahifasi mock bilan | `npm run dev` da KPI va 1 ta grafik ko'rinadi |
| 2 | Soxta aksiyalar + Narx anomaliyalari sahifalari; Umarxo'ja A/B/E/F ni yangi bazada yurgizadi | Ro'yxat va narx grafigi haqiqiy `findings` dan |
| 3 | Komissiyalar + Do'kon profili + Holat sahifasi + review | Tasdiqlash/rad etish ishlaydi |
| 4 | AI sifati sahifasi (`/ai/metrics`), D qatlami (ruptures) | Precision/recall jadvali ko'rinadi |
| 5 | Sayqal: yuklanish/xato holatlari, mobil, demo tour, tezlik | Kamida 3 marta boshidan oxirigacha sinab chiqilgan |

Muhim sanalar: 3 dek 12:00 — yangi funksiya yo'q, faqat xato tuzatish; 14:00 — kod muzlatiladi. Uchta bosqichni yarim qoldirgandan ko'ra bittasini to'liq tugatgan afzal.

## Har bosqich oxirida

Kichik commit (kamida soatiga bir), 5 qatorda: nima qilindi, qanday ishga tushiriladi, nima qoldi. PR'ni Muhammadshahzod ochadi.
