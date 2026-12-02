# Vazifa 10 — pitch'dagi raqamlarni yangi bazaga moslash (Antigravity)

**Kim yuboradi:** Temurbek.
**Fayllar (faqat shu):** `pitch/index.html`, `docs/PITCH_SCRIPT.md`, `pitch/qr.svg` (faqat manzil o'zgarsa). Kodga va testlarga tegma.
**Vaqt:** ~45 daqiqa.

## Prompt (Antigravity'ga to'liq nusxalang)

Avval `AGENTS.md`, `docs/antigravity/README.md`, `pitch/index.html`, `docs/PITCH_SCRIPT.md` va `README.md` ni o'qi.

**Kontekst.** Pitch'dagi slayd 8 va nutq matni **haqiqiy Uzum ma'lumotiga** tayangan edi (2 5xx tovar, snapshot soni, SIGNAL soni, «precision 92,5%», Mac'dagi `/panel/` ni ko'rsatish). Bu qism **o'chirilgan**. Endi demo faqat sintetik: **420 tovar × 15 uydirma do'kon**, 31 kunlik tarix, ataylab joylangan buzilishlar va javoblar varag'i (`ground_truth`).

**Vazifa:** shu ikki fayldan real Uzum raqamlari va `/panel/`, «Mac'dan ko'rsatamiz» haqidagi gaplarni olib tashla va o'rniga **aniq, tekshirilgan** sintetik raqamlarni qo'y. Raqamlarni `python -m demodata.generate` chiqishidan ol (o'zing ishga tushir; `pip install -r requirements.txt` kerak bo'lishi mumkin). O'ylab topma.

Slayd 8 uchun mazmun (raqamlar generatordan):
- Baza: nechta tovar, do'kon, taklif, tarix kunlari — **«sintetik, uydirma do'konlar»** deb ochiq yoz.
- Topilgan buzilish turlari va soni: soxta chegirma, xabarnomasiz oshirish, kech xabarnoma, kartel signali, narx anomaliyasi, yuqori narx (`PRICE_GOUGING`), komissiya xabarnomasiz.
- «Halol takliflar indeksi» (`index.score`).
- Bitta jumla: «Sintetik bazada ataylab joylangan buzilishlarning hammasi topildi, halol takliflar ayblanmadi» (testlar tasdiqlaydi: `tests/test_demo.py::test_detection_matches_ground_truth_exactly`).
- **Taqiqlangan ibora:** «aniqlik 9x%», «real aniqlik», «haqiqiy savdo ma'lumoti». Bu raqamlar optimistik: nuqsonlar qoidalarga mos yozilgan. Savol-javobda (`PITCH_SCRIPT.md`) buni halol ayt: «Real ma'lumotda sinab ko'rish — keyingi bosqich, hozir sintetik; sababi: ochiq va qonuniy ma'lumot manbai».

`PITCH_SCRIPT.md`da: sahna ssenariysidan «Mac'da /panel/» qadamini olib tashla; demo `/consumer/` va `/regulator/` da (serverdagi manzil o'zgarmagan); «12 ta savol» bo'limidagi real ma'lumotga oid javoblarni yuqoridagi halol variantga almashtir.

**Tekshiruv:** `grep -nE "2 ?5[0-9]{2}|92[,.]5|/panel|Mac" pitch/index.html docs/PITCH_SCRIPT.md` — bo'sh bo'lsin. Sahifani brauzerda ochib, 8-slayd sig'ishini tekshir (matn qirqilmasin).

**Qoidalar.** Branch: `ag/pitch-synth-numbers`. PR'ni ochma — Muhammadshahzod ochadi. Tugagach 5 qatorda: qaysi raqamlar qayerdan olindi (buyruq chiqishi), nima o'chirildi.
