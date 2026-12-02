# Top-1 uchun qolgan ishlar (2–3-dekabr)

Sahnada `/consumer/` va `/regulator/` faqat sintetik maʼlumot bilan ko‘rsatiladi; eski jonli Uzum ssenariysi faqat zaxira. Taklif etilgan 48 soatlik mezonni amaldagi norma deb aytmaymiz.

Hozir tayyor: sayt (`/`), inspektor paneli (`/panel/`), belgilash (`/panel/label.html`), Telegram-bot,
PDF-bayonnoma, pitch (`pitch/index.html`, QR bilan), har soatlik yigʻuvchi (Uzum + Asaxiy + taqqoz.uz).

## 1. Aniqlik raqami — eng muhim (Texnika va AI = 30 ball)
- `/panel/label.html` da **kamida 100 ta** kartochka belgilang (2 kishi, har biri oʻz ismi bilan).
  Klavishlar: `1` soxta · `2` halol · `3` bilmayman. Tizim statusi qaror bergandan keyin koʻrinadi.
- Natija: `/metrics` → precision / recall. Panel KPI kartasida oʻzi chiqadi.
- Pitchga aniqlik raqamini faqat mustaqil, qo‘lda belgilangan namuna tasdiqlansa qo‘yamiz. Sintetik demo aniqlik isboti emas.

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
- **Qayerda AI?** Tizim turli do‘konlardagi o‘xshash tovarlarni moslashtiradi, MAD bilan noodatiy narxlarni, PELT bilan vaqt bo‘yicha keskin o‘zgarishlarni ajratadi; faktni tekshirishda ishonchli sotuvchi, SKU, shartlar va sana maydonlaridan foydalanadi.
- **Nega 30 kunsiz ishlaydi?** Bozor narxlarini solishtirish, birlik narxi va savat hisoblari birinchi kundan ishlaydi; chegirma bo‘yicha FACT esa faqat taqqoslanadigan, tarixga tayangan dalil borida chiqadi.
- **Halol sotuvchi ayblanib qolmaydimi?** Dalil yetmasa xulosa chiqarmaymiz; SIGNAL, jumladan sinxron oshish, tekshirishga sabab, isbot emas. FACT dalil bilan chiqadi, yakuniy qarorni inspektor qabul qiladi.
- **48 soat qoidasi amaldami?** Yo‘q, narx va komissiya oshishi haqida oldindan xabar berish bizning taklifimiz; sahnada uni sintetik ssenariyda ko‘rsatamiz.
