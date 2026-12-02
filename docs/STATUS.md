# FairPrice AI — holat va top-1 rejasi (2-dekabr kechqurun)

## 1. Nima qildik (hammasi `main`da)

| Qism | Holat | Qayerda |
|---|---|---|
| Narx yigʻuvchi | Uzum (har soat) + Asaxiy + taqqoz.uz rasmiy narxlari | `collector/` |
| Aniqlash | A qoida, B bozor (moslashtirish), E muddatli toʻlov, F tanqislik; C va D tarixni kutmoqda | `ml/` |
| API | `/check`, `/cases`, `/stats`, `/metrics`, `/label`, PDF | `backend/app/` |
| Ochiq sayt | havola tekshirish, rasmiy doʻkonlar narxi, jonli statistika | `/` → `frontend/landing.html` |
| Inspektor paneli | navbat, narx zinapoyasi, Tasdiqlash/Rad etish, PDF | `/panel/` |
| Belgilash | koʻr-koʻrona baholash, AI belgilarini inson tekshirishi | `/panel/label.html?from=claude` |
| Telegram-bot | status, sabablar, narxlar, “Shikoyat yuborish” | @fairprice_ai_bot |
| PDF-bayonnoma | A4, SHA-256, qonun bandi, imzo joyi | `backend/app/templates/protocol.html` |
| Pitch | 10/12 slayd, real raqamlar, QR | `pitch/index.html` |
| Zaxira video | 71 s demo | `pitch/record_demo.py` (fayl Temurbek Desktop'ida) |

Real raqamlar (2-dek): ~1 900 tovar, ~2 900 snapshot, 84% kartochkada chizilgan narx, **57 SIGNAL**,
aniqlik **precision 91% / recall 91%** (100 ta kartochka AI yordamida, statusni koʻrmasdan belgilangan).
Hozir hammasi Temurbek Mac'ida ishlayapti (Cloudflare tunnel) — doimiy server hali yoʻq.

## 2. Top-1 uchun nima qilish kerak

| # | Ish | Kim | Nega |
|---|---|---|---|
| 1 | Azure'ga doimiy deploy + domen — **server ishga tushdi 2 dek 13:36** (db, api, collector, caddy; `/health` ok). Qoldi: DNS nomi + HTTPS tekshiruvi, Temurbek bazasini koʻchirish (`pg_dump`), botni bitta joyga olish, kollektor jurnali | Muhammadshahzod | Mac oʻchsa demo toʻxtaydi, QR oʻzgaradi |
| 2 | D qatlam (narxni koʻtar-tushir) va A qatlam FAKT'i real tarixda; ablyatsiya jadvali | Umarxoʻja | FAKT hozir 0; “Texnika va AI” = 30 ball |
| 3 | C qatlam: sotuvchi tahlili, `/sellers/{id}` | Codex | “AI qayerda?” savoliga kuchli javob |
| 4 | “Halol chegirmalar indeksi” `/index` | Codex | Innovatsiya, rahbariyat uchun bitta raqam |
| 5 | Demo 3 marta mashq, proyektor/telefonda sayqallash | Asomiddin | Sahnada xato boʻlmasin |
| 6 | 20+ kartochkani oʻzi belgilash, MENTOR_NOTES, pitch mashqi | Temurbek | Inson tekshiruvi + 10 ball + taqdimot |
| 7 | Finaldan oldin raqamlarni va QR'ni yangilash | Temurbek + Claude | Tun boʻyi yigʻilgan tarix |

Demo kuni: telefon hotspot zaxirada, zaxira video tayyor, havolalar oldindan ochiq tablarda.
Hakam savollariga javoblar: `docs/TOP1.md`.

## 3. Qoidalar (hamma uchun)
- API formatini buzma — faqat yangi maydon/endpoint. DB oʻzgarishi faqat additive.
- Raqam oʻylab topma: slaydga faqat bazadan yoki `/metrics` dan olingan raqam.
- `.env`, tokenlarni hech qachon commit qilma. Har ish — alohida branch + PR, `pytest -q` oʻtsin.
- Izohlar ruscha, foydalanuvchi matni oʻzbekcha (lotin).

## 4. Yakuniy holat (2-dek, kechqurun)

**Ishlaydi:** doimiy sayt https://fairprice.indiasouthcentral.cloudapp.azure.com/ (`/`, `/panel/`, `/panel/label.html`),
Telegram-bot, PDF, indeks (`/index`), sotuvchi sahifasi (`/sellers/{id}`), D qatlam (48 soat tarixdan keyin), ablyatsiya skripti.
Testlar: 90 ta, hammasi oʻtadi. Pitch QR — Azure domeniga.

**Muhim cheklov:** Uzum Azure serverni bloklagan. Shuning uchun:
- narx yigʻish faqat Temurbek Mac'idan ketadi (collector + caffeinate) — Mac'ni oʻchirmang;
- serverda `/check` Uzum'ni ochа olmasa, bazadagi oxirgi tahlilni koʻrsatadi (sariq ogohlantirish bilan);
  bazada yoʻq tovar uchun — 503 “Uzum hozir bu serverdan ochilmayapti”.
- Demoda jonli tekshiruv uchun bazadagi tovarlardan foydalaning (saytdagi “Misol” havolalari bazada bor).

**Finaldan oldin (4-dek ertalab):**
1. Temurbek: yangi dump → Shaxzod: `pg_restore` + `python -m ml.build_cases` (server bazasi yangilanadi).
2. Shaxzod: `git pull && docker compose up -d --build` (oxirgi kod: cache fallback, indeks).
3. Pitch'dagi “Real natijalar” raqamlarini yangilash (Claude).
4. Inson belgilari (`/panel/label.html?from=claude`) → `python -m ml.ablation` → `docs/metrics.md`.
5. MENTOR_NOTES, pitch mashqi, zaxira video (`pitch/record_demo.py`).
