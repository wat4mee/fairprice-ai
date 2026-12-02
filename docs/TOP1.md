# Top-1 uchun qolgan ishlar (2–3-dekabr)

Hozir tayyor: sayt (`/`), inspektor paneli (`/panel/`), belgilash (`/panel/label.html`), Telegram-bot,
PDF-bayonnoma, pitch (`pitch/index.html`, QR bilan), har soatlik yigʻuvchi (Uzum + Asaxiy + taqqoz.uz).

## 1. Aniqlik raqami — eng muhim (Texnika va AI = 30 ball)
- `/panel/label.html` da **kamida 100 ta** kartochka belgilang (2 kishi, har biri oʻz ismi bilan).
  Klavishlar: `1` soxta · `2` halol · `3` bilmayman. Tizim statusi qaror bergandan keyin koʻrinadi.
- Natija: `/metrics` → precision / recall. Panel KPI kartasida oʻzi chiqadi.
- Raqamni pitch'ning “Real natijalar” slaydiga qoʻyish (Temurbek yoki Claude).

## 2. MENTOR_NOTES (10 ball)
- Har bir mentor maslahati → `docs/MENTOR_NOTES.md` ga qator + GitHub issue + “nima qildik”.

## 3. Demo ishonchliligi
- Mac uxlamasin (caffeinate ishlayapti), internet — telefon hotspot zaxirada.
- 2 daqiqalik zaxira video: sayt → havola tekshirish → narx zinapoyasi → panel → PDF → bot.
- Tunnel manzili oʻzgarsa: `python3 pitch/make_qr.py https://<yangi>.trycloudflare.com/`.

## 4. Demo ssenariysi (2 daqiqa)
1. QR slayd → hakam telefonda saytni ochadi, istalgan Uzum havolasini qoʻyadi.
2. Biz panelda iPhone 15 SIGNAL holatini ochamiz: “eski” narx 15 mln, rasmiy doʻkonlar 8,5–10,6 mln.
3. “PDF bayonnoma” → xeshli hujjat. 4. Botga havola → status + narxlar + “Shikoyat yuborish”.

## 5. Hakam savollariga tayyor javoblar
- **“FAKT yoʻq-ku?”** — FAKT 30 kunlik dalil talab qiladi; biz bugundan kuzatyapmiz, shuning uchun halol SIGNAL.
  Tizim dalilsiz ayblamaydi — bu precision'ni himoya qiladi.
- **“Aniqlik qancha?”** — `/metrics` dagi raqam (qoʻlda belgilangan N ta kartochka boʻyicha).
- **“Maʼlumot qonuniymi?”** — faqat ochiq narxlar, robots.txt ga rioya, shaxsiy maʼlumot yoʻq.
