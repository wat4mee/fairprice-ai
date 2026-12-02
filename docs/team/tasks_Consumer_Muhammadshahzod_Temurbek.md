# Iste'molchi platformasi — Muhammadshahzod + Temurbek vazifalari

Oddiy tilda: **iste'molchi** telefonda yoki saytda tovar nomini yozadi va 10–15 do'konda narxlarni yonma-yon ko'radi: qayerda arzon, qayerda sifatliroq, qayerda aksiya (va u haqiqiymi yoki soxtami). Inspektor platformasi (Umarxo'ja + Asomiddin) esa shu bazadan qoidabuzarlarni qidiradi. Ikkovi **bitta baza** va **bitta AI natijasi** (`findings`) bilan ishlaydi.

Hamma narsa uchun asos: `docs/synthetic-data-spec.md`.

## Tartib: avval baza, keyin hammasi

Hamma narsa bazaga bog'liq, shuning uchun Muhammadshahzod birinchi bo'lib uni yaratadi. Qolganlar ungacha mock JSON bilan ishlaydi.

### 1-bosqich — Baza generatori (Muhammadshahzod), ~1,5–2 soat

Nima: kichik Python dastur, tugmani bossang bir xil «soxta bozor»ni yaratadi.
1. `data_gen/catalog.py` — 420+ tovar nomi: oziq-ovqat (guruch, yog', un, sut...), texnika (telefon, televizor, muzlatkich...), dori-darmon (og'riq qoldiruvchi, vitamin... — faqat umumiy nom, tibbiy da'vosiz).
2. `data_gen/stores.py` — 15 ta uydirma do'kon (4 marketplace, 4 texnika, 4 supermarket, 3 dorixona) va komissiya stavkalari.
3. `data_gen/generate.py --seed 42` — har tovarni 3–10 do'konga qo'yadi, 60 kunlik narx tarixini yasaydi, ~12% ga ataylab qoidabuzarlik joylaydi (soxta aksiya, baland narx, yuqori komissiya, rassrochka ustamasi, soxta tanqislik) va **javoblar varag'ini** (`ground_truth`) alohida yozadi.
4. `data_gen/load.py` — hammasini Postgres'ga yuklaydi (`db/schema.sql` ga yangi jadvallar qo'shiladi) va har jadvaldan 20 ta namunani `backend/mocks/synthetic/` ga yozadi.
5. Test: `tests/test_data_gen.py` — bir xil seed ikki marta bir xil natija beradi; 400+ tovar; har qoidabuzarlik turi bor.

Tayyor belgisi: `python -m data_gen.generate --seed 42` ishlaydi, jadvalda 420+ tovar va ~2000 taklif bor, mock fayllar repoda. Tugashi bilan hammaga xabar: «baza tayyor, mock fayllarni oling».

### 2-bosqich — Iste'molchi API (Muhammadshahzod), ~1,5 soat

Nima: sayt uchun «server javoblari».
- `GET /consumer/search?q=` — tovar qidirish
- `GET /consumer/products/{id}/offers` — tovar 3–10 do'konda, narx bo'yicha tartiblangan; har birida sifat bahosi, aksiya va «soxta aksiya» belgisi (AI natijasidan)
- `GET /consumer/deals` — faqat haqiqiy aksiyalar
- `GET /consumer/products/{id}/history` — 60 kunlik narx grafigi uchun

Avval `backend/mocks/synthetic/consumer_*.json` ni qo'y, Temurbek darhol ishlasin; keyin bazaga ulanadi.

### 3-bosqich — Iste'molchi sayti (Temurbek), ~3–4 soat

Temurbek dizayner va pitch odami; kodni AI vositasi (Antigravity yoki Claude Code) bilan yozadi, Muhammadshahzod nazorat qiladi. Papka: `frontend/consumer/`.

Ekranlar:
1. **Bosh sahifa:** qidiruv qatori, 3 kategoriya (oziq-ovqat / texnika / dori-darmon), «Bugungi haqiqiy aksiyalar».
2. **Tovar sahifasi:** tepada eng arzon narx; pastda do'konlar jadvali (narx, sifat bahosi, aksiya, shahar). «Eng arzon», «Eng sifatli», «Eng yaxshi nisbat» belgilari. Soxta aksiyada qizil belgi: «Bu chegirma shubhali: avval narx oshirilgan». 60 kunlik narx grafigi.
3. **Taqqoslash:** 2–3 tovarni yonma-yon.
4. Ustida doim: «DEMO MA'LUMOT — sintetik».

Avval Figma: 1–2 soatda 3 ekran maketi, keyin kod. Uslub inspektor panelidan boshqacha bo'lishi mumkin (iste'molchiga yengil va do'stona, inspektorga jiddiy), lekin FACT/SIGNAL ranglari bir xil bo'lsin.

### 4-bosqich — Birlashtirish va pitch (ikkovi), ~2 soat

- Ikkala platformani bitta serverga: iste'molchi — `/`, inspektor — `/inspector`. Docker, keyin Azure.
- Demo hikoyasi: iste'molchi sahifasida soxta aksiya topiladi → inspektor panelida shu holat → PDF-protokol → AI sifati sahifasi (precision/recall).
- Pitch (Temurbek): 5 daqiqa — muammo, ikki platforma bir AI, natija. Raqamlar faqat `/ai/metrics` dagi haqiqiylari, «sintetik baza» deb ochiq ayt.

## Jyuri savollariga javob (hammaga)

- «Ma'lumot haqiqiymi?» → Yo'q, sintetik, buni ochiq aytamiz. Qoidabuzarliklarni biz ataylab joylaganmiz, javoblarni AI'ga bermaymiz, shuning uchun precision/recall halol o'lchanadi. Haqiqiy Uzum'da ham ishlashini `collector/` va iPhone 15 Pro holati ko'rsatadi.
- «Nega ikki platforma?» → Soxta aksiyani ikki tomondan to'sadi: iste'molchi aldanmaydi, inspektor do'konni tekshiradi. Hammasi bitta AI'dan.
- «AI qayerda?» → `ml/` va `GET /ai/metrics` sahifasi, ablation bilan.

## Xavflar (halol)

- Bir kundan oz vaqt qoldi, ikkita platforma katta ish. Kechiksa: iste'molchi tomonini 3 ekranda to'xtatamiz, inspektor + AI sifatini to'liq qilamiz (AI sifati — 30 ball).
- Yangi bazaga o'tish eski Uzum kodini buzmasin: `collector/` va uning testlariga tegilmaydi.
