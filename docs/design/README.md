# FairPrice AI — dizayn tizimi (Temurbek)

Uslub: rasmiy, toza, davlat vositasi. Gradient va soya yoʻq. Rang faqat maʼno uchun (status).

## Ranglar

| Token | HEX | Qayerda |
|---|---|---|
| `--navy` | `#0B2545` | header, sarlavha, asosiy tugma |
| `--blue` | `#2563EB` | havola, tanlangan qator, narx grafigi |
| `--bg` / `--card` | `#F6F7F9` / `#FFFFFF` | fon / karta |
| `--border` | `#E4E7EC` | chiziqlar |

| Status | Asosiy | Badge fon | Badge matn | Ikonka (Tabler) |
|---|---|---|---|---|
| FAKT | `#D92D20` | `#FEF3F2` | `#912018` | `alert-octagon` |
| SIGNAL | `#F79009` | `#FFFAEB` | `#93370D` | `alert-triangle` |
| NORMAL | `#12B76A` | `#ECFDF3` | `#05603A` | `circle-check` |
| MAʼLUMOT YETARLI EMAS | `#667085` | `#F2F4F7` | `#344054` | `help-circle` |

Shrift: **Inter** (oʻ, gʻ, ʼ ni toʻgʻri koʻrsatadi), xesh va ID — **JetBrains Mono**. Raqamlar `tabular-nums`. Narx: `12 399 000 soʻm`.
Proyektor (1920×1080): matn ≥ 16px, kontrast yuqori.

## Inspektor ekrani

```
HEADER: FairPrice AI · FAIR TECH moduli · [Linkni tekshirish]
KPI x4: Tekshirildi · FAKT · SIGNAL · Kuzatuv soati
FILTR: Kategoriya · Status · Sotuvchi
JADVAL (60%): Tovar | Sotuvchi | Narx | Eski narx | % | Status | Qamrov     YON PANEL (40%):
                                                                           nom + status, "Kuzatildi: N kun / 30",
                                                                           narx grafigi (eski narx — qizil uzuq chiziq),
                                                                           narxlar, sabablar (A–F), bozor min/median/max,
                                                                           sotuvchi, [Tasdiqlash] [Rad etish] [PDF]
```
Tartib: avval FAKT, keyin SIGNAL. Bozor raqamlari yoʻq boʻlsa — “maʼlumot yoʻq”, oʻylab topilmaydi.

## Telegram-bot xabarlari (parse_mode=HTML)

**/start**
```
👋 FairPrice AI — chegirma haqiqiymi yoki yoʻqligini tekshiradi.
Uzum'dagi tovar havolasini yuboring — 5 soniyada javob beraman.
```

**Kutish:** `🔎 Tekshirilmoqda… odatda 5 soniya.`

**Natija** (sabablar — maksimum 3 ta, FAKT birinchi):
```
🔴 <b>FAKT</b> — qoidabuzarlik raqamlar bilan isbotlandi

📦 Apple iPhone 15 Pro
💰 <b>12 399 000 soʻm</b>  <s>18 500 000 soʻm</s>  (−33%)

<b>Sabablar:</b>
1. 💳 Muddatli toʻlov: 4 628 960 × 3 = 13 886 880 soʻm — narxdan 12% qimmat
2. 🧮 …

📊 Kuzatildi: 0 kun / 30
<i>Bu yakuniy hukm emas: qarorni Qoʻmita inspektori qabul qiladi.</i>
```
Status sarlavhalari: `🔴 FAKT — qoidabuzarlik raqamlar bilan isbotlandi` · `🟠 SIGNAL — shubhali chegirma, tekshirish kerak` ·
`⚪️ MAʼLUMOT YETARLI EMAS — hozircha aniq xulosa berib boʻlmaydi` (+ `👀 Tovar kuzatuvga qoʻyildi`) · `🟢 NORMAL — qoidabuzarlik belgisi topilmadi`.
Qatlam ikonkalari: A 🧮 · B 🏪 · C 👤 · D 📈 · E 💳 · F 🛒.

**Tugmalar (inline):** `📄 Bayonnoma (PDF)` (url) · `📨 Shikoyat yuborish` (faqat FAKT/SIGNAL, callback `complain:<case_id>`) · `🔗 Tovarni ochish`.

**Xatolar:**
- havola emas → “Bu havola emas. Uzum'dagi tovar sahifasi havolasini yuboring.”
- boshqa doʻkon → “Hozircha faqat Uzum Market tovarlarini tekshiramiz.”
- topilmadi → “Tovar topilmadi yoki sotuvdan olingan. Havolani tekshirib, qayta yuboring.”
- timeout → “Doʻkon sayti javob bermayapti. Bir daqiqadan keyin qayta urinib koʻring.”

## Pitch

`pitch/index.html` — ← → / boʻsh joy, F — toʻliq ekran. Yarim final: 9 slayd. Final: `index.html?final=1` (+ masshtab, jamoa).
