# Temurbek uchun vazifalar (AI limiti tugagan — hammasini qo'lda qilamiz)

Tartib muhimlik bo'yicha. Har birini bajargach, jamoa chatiga "tayyor" deb yoz.

## 0. Hozir (eng birinchi, ~10 daqiqa): bazani serverga uzatish
Serverda baza bo'sh, tarix faqat sening Mac'ingda.

```bash
# Variant A: baza Docker ichida (docker-compose.yml dagi db)
cd ~/<fairprice-ai papkasi>
docker compose exec -T db pg_dump -Fc -U fairprice fairprice > ~/Desktop/fairprice.dump

# Variant B: baza to'g'ridan-to'g'ri Mac'da (DATABASE_URL standarti)
pg_dump -Fc "postgresql://fairprice:fairprice@localhost:5432/fairprice" -f ~/Desktop/fairprice.dump
```
Tekshiruv: `ls -lh ~/Desktop/fairprice.dump` (bir necha MB bo'lishi kerak, 0 bayt emas).
Keyin faylni Muhammadshahzodga yubor (AirDrop yoki Telegram). Server yangilashni u o'zi qiladi.

## 1. Mac'ni va yig'uvchini tirik saqlash (butun tun)
Uzum Azure serverimizni bloklagan (Cloudflare 403) — yig'ish faqat uy IP'laridan ishlaydi.
- Mac uxlamasin: `caffeinate -dimsu &` ishlab tursin, zaryadka ulangan bo'lsin.
- Yig'uvchi har soat ishlashda davom etsin; yig'uvchi oynasini yopma.
- Internet uzilsa yoki xato ko'rsang, darhol chatga yoz (telefon hotspot zaxirada).
- Botni (@fairprice_ai_bot) hozircha o'chirma, uni serverga ko'chirish haqida alohida kelishamiz.

## 2. Qo'lda belgilash: kamida 100, maqsad 150 ta kartochka
Hozirgi 91%/91% aniqlik AI belgilagan 100 ta kartochka bo'yicha. U **tasdiqlangan emas**, pitchda shunday deb aytma.
- Manzil: `/panel/label.html` (baza ko'chirilgach: `https://fairprice.indiasouthcentral.cloudapp.azure.com/panel/label.html`).
- Tugmalar: `1` soxta, `2` halol, `3` bilmayman. Status qaror bergach ko'rinadi, shuning uchun ko'r-ko'rona belgilanadi.
- Ismingni kiritib belgila (ikki kishi bo'lsa yaxshi: Asomiddin bilan bo'l).
- Tugagach `/metrics` dagi precision/recall ni Muhammadshahzodga ayt: slaydni birga yangilaymiz.

## 3. MENTOR_NOTES (10 ball)
- Har bir mentor maslahati: `docs/MENTOR_NOTES.md` ga bitta qator + GitHub issue.
- Mentor sessiya №2: 3-dek 11:00–13:00. Maslahatlarni darhol yoz, keyin eslay olmaysan.

## 4. Pitch va zaxira video
- Pitch: `pitch/index.html`. Qoidalar: "5 soniyada" iborasini olib tashla; C va D qatlamlar haqida faqat haqiqatni ayt (tayyor bo'lmagan bo'lsa "rejada"/"qisman"); "95 kishining savatida" faqat "vaqt bo'yicha kuzatuvda" deb.
- Slayddagi raqamlar faqat bazadan yoki `/metrics` dan. O'ylab topma.
- Zaxira video (71 s) hozir sening Desktop'ingda, repoda yo'q. Nusxasini Drive/Telegram'ga qo'y, Asomiddinga ham ber.
- Pitch mashqi: 5+3 daqiqa (yarim final), 7+5 (final). Kamida 3 marta soat bilan.

## 5. Baza ko'chgandan keyin: QR yangilash
```bash
python3 pitch/make_qr.py https://fairprice.indiasouthcentral.cloudapp.azure.com/
```
Yangi QR'ni slaydga qo'y, telefon bilan skanerlab tekshir.

## Muddatlar
| Qachon | Nima |
|---|---|
| 2-dek kechgacha | dump yuborildi; 50+ ta belgilandi |
| 3-dek 09:00–11:00 | oraliq nazorat: 3 daqiqa stol oldida |
| 3-dek 12:00 | yangi funksiya yo'q; slaydlar raqamlari yakunlanadi |
| 3-dek 14:00 | kod-freeze, taqdimotni yuklash |
| 3-dek 15:00 | yarim final (5+3) |
| 4-dek 09:00 | final (7+5) |

Kamida 5 soat uxla (2→3-dek kechasi).
