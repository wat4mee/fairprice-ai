# Oraliq nazorat — 3-dekabr, 09:00–11:00 (stol oldida 3 daqiqa)

Mezonlar: muammo ravshanligi **20** · AI texnik asosi **25** · ish jarayoni **25** · ishlaydigan MVP **20** · jamoa va mentor maslahati **10**.
Barcha raqamlar `python -m demodata.generate` va jonli serverdan olingan, hammasi **sintetik / namoyish ma'lumoti**.

## Kirish (sahnadan oldin tekshir)
| Nima | Manzil | Eslatma |
|---|---|---|
| Xaridor | https://fairprice.indiasouthcentral.cloudapp.azure.com/app/ | ochiq, tilni UZ qilib qo'y |
| Qo'mita | https://fairprice.indiasouthcentral.cloudapp.azure.com/regulator/ | hozir loginsiz ochiq (demo). Hakaton tugagach himoyani qaytarish kerak |
| Salomatlik | `/health` | 420 tovar · 15 do'kon · 2 224 taklif · 204 buzilish |

Demo tovari: **Shokolad, 90 g** (`/app/product/p0027`): bitta tovarda haqiqiy aksiya, soxta aksiya va yuqori narx bor.

## 3 daqiqalik ssenariy (mentor maslahati: bolniy nuqtadan boshlash)
Hikoya: **aldandi → isbotlandi → oldindan to'xtatildi**. Bitta og'riq (chegirmaga ishonib bo'lmaydi) uch kishiga tegadi.

**0:00–0:50 Xaridor aldanadi.** «11.11 da Uzum'da 500 mingdan ortiq tovar chegirmada edi. Qaysi biri haqiqiy?» Demo: Xaridor, Shokolad 90 g (`/app/product/p0027`): bir do'konda «−22%», lekin narx avval oshirilgan: «Shubhali chegirma: avval narx oshirilgan», 30 kunlik grafik, «Narx nega oshdi?».

**0:50–1:50 Inspektor dalilsiz qoladi.** «Qo'mita minglab holatni qo'lda tekshira olmaydi.» Demo: `/regulator/` → Holatlar: «Oshirilgan narxdan chegirma», dalillar (30 kunlik minimum, ko'rsatilgan eski narx), Tasdiqlash / Rad etish, PDF bayonnoma. Keyin AI sifati tabi (204 buzilish: 110 fakt, 94 signal; 10 ta boshqa bazada tekshiruv).

**1:50–2:40 Oldindan to'xtatish.** «Yaxshisi, buzilish bo'lmasin.» Demo: `/app/seller` → Excel yuklash → tahlil → «Chegirma tekshiruvi» («bunday eski narx soxta bo'ladi, qonuniy narx 14 900») → komissiya so'rovi → inspektorda 48 soatlik xabarnoma va AI javob loyihasi. Ko'rgazma kabineti: `/app/store-dashboard` (sintetik «Anor Market»).

**2:40–3:00 Xulosa.** «Uch ekran, bitta baza. Aldanishdan oldin to'xtatamiz.» Taqdimot dekidagi 7 slayd shu tartibda.

## AI haqida 30 soniyalik javob (jyuri uchun eng muhim)
1. **FACT (qoida):** soxta chegirma, 48 soatlik xabarnoma, komissiya. Yetarli ma'lumot bo'lmasa tizim aybdor demaydi (fail-closed).
2. **SIGNAL (statistika):** yuqori narx (medianadan +25…50%), narx anomaliyasi (MAD), sinxron kartel sakrashi (3+ do'kon 24 soatda), narx sakrashi (`ruptures`). Faqat signal, qarorni inspektor qabul qiladi.
3. **Gemini (so'zlab berish, hisoblash emas):** 612 ta tushuntirish (485 ta Gemini, 127 ta shablon). Har matndagi raqam tekshiruvdan o'tadi, o'tmasa shablon. «Narx nega oshdi?» omillari (2 086 ta taklif) Python'da hisoblanadi, Gemini faqat matn yozadi.
4. **Tovarlarni moslashtirish:** TF-IDF F1 **93,8%**, Gemini embedding F1 86,2%. Tezroq va aniqroq TF-IDF'ni tanladik.

## Raqamlar (hammasi sintetik)
- 420 tovar × 15 do'kon, 4 marketplace, 2 224 taklif, 31 kunlik tarix, `SEED = 42`.
- 204 buzilish: 110 FACT + 94 SIGNAL. Turlari: NO_NOTICE_INCREASE 69, PRICE_GOUGING 26, FAKE_DISCOUNT 25, FAKE_SCARCITY 22, PRICE_ANOMALY 20, INSTALLMENT_MARKUP 18, NOTICE_TOO_LATE 15, SYNC_INCREASE 8, NO_NOTICE_COMMISSION 1.
- Halol takliflar indeksi: **92,5%** (2 057 / 2 224). 52 xabarnoma.
- Testlar: 145 pytest + 9 vitest. 2-dekabr 10:00 dan beri 195 commit, 50 PR, repo birinchi commiti 10:00:12 (qoidaga mos).

## Halol cheklov (so'ramasa ham ayt, so'rasa shunday javob ber)
- «Nega ma'lumot sintetik?» → real ma'lumotda sinash keyingi bosqich. Pilotda do'konlar prays-listni Qo'mita so'rovi bilan o'zlari topshiradi, tekshiruvi tayyor: `POST /demo/import/validate`.
- «AI sifati tabida 100% nima?» → buzilishlarni generator atayin joylagan, shuning uchun bu qoidalar to'g'ri ishlashining tekshiruvi, haqiqiy bozordagi aniqlik emas. Mazmunli raqam: moslashtirish F1 93,8%.
- «Yordamchi Gemini'dami?» → serverda Gemini kaliti yo'q, shuning uchun yordamchi hozir **oddiy rejimda** (niyat aniqlash + faqat bizning API ma'lumotimiz); Gemini tushuntirishlari esa oldindan yaratilgan keshdan beriladi, har bir raqami tekshirilgan. Yordamchi javobi har doim tovar kartasiga havola beradi.
- «Halol sotuvchini ayblamaysizmi?» → yuqori narx, anomaliya va kartel faqat SIGNAL; «Tasdiqlash / Rad etish» ni inspektor bosadi.
- «48 soat amaldagi normami?» → yo'q, bu mentor maslahatidan chiqqan **bizning taklif**. Amaldagi norma: VMQ № 75 (30 kunlik minimum).
- «farq.uz va Árfigyelő'dan farqi?» → ular narxni xaridorga ko'rsatadi; biz 30 kunlik normani, 48 soatlik xabarnomani, komissiyani tekshiramiz va regulatorga dalilli PDF beramiz.

## Jamoa va mentor (10 ball)
Mentor maslahatlari `docs/MENTOR_NOTES.md` da, hammasi ishga aylangan: ko'p do'konli monitoring → Xaridor + Qo'mita; 48 soat → xabarnomalar lentasi va taymer; komissiya xabarnomasi → `COMMISSION` turi; AI tavsiyasi → tasdiqlash/rad etish. **Mentor ismini Temurbek to'ldirsin** (hozir bo'sh). 2-sessiya (11:00) maslahatlarini ham yoz.
Rollar: Muhammadshahzod backend va server · Umarxo'ja ML va inspektor kabineti · Asomiddin frontend · Temurbek dizayn, AI kesh va pitch.

## Sahnadan oldin 5 daqiqalik tekshiruv
- [ ] `/health` 420 / 15 / 2224 / 204 chiqadi
- [ ] Qo'mita ochiq, «Holatlar» tanlangan; `/app/seller` bir marta ochilgan (sovuq start ~7 s)
- [ ] Xaridor'da `/app/product/p0027` ochiq, til UZ
- [ ] Internet zaxirasi: telefon hotspot; skrinlar papkasi (`docs/pdf/screens/`)
- [ ] Zaxira video **hali yo'q**: ekran yozuvi kerak bo'lsa 09:00 gacha 2 daqiqalik yozib qo'y
