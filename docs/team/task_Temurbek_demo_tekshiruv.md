# Temurbek uchun vazifa: demo'ni sinash va sahnaga tayyorlash

**Muddat:** 3 dekabr, 12:00 gacha (12:00 dan keyin yangi funksiya yo'q, 14:00 da kod muzlaydi).
**Sening roling:** kod yozmaysan. Sen jyuri bo'lib sayt va slaydlarni tekshirasan, xatolarni topasan, demo'ni 3 marta mashq qilasan.

---

## 0. Avval tushun: biz nimani qildik?

FairPrice — narx monitoringi platformasi. **Ikki yuzi bor:**

- **Xaridor** (oddiy odam uchun): tovar nomini yozadi, 15 do'konda narxni yonma-yon ko'radi va chegirma **haqiqiymi yoki soxtami** bilib oladi.
- **Qo'mita** (inspektor uchun): do'konlarning qoidabuzarliklarini ko'radi (soxta chegirma, xabarsiz narx oshirish, kartel, yuqori narx) va PDF-bayonnoma oladi.

**Muhim:** hamma ma'lumot **sintetik** (uydirma do'konlar va narxlar). 420 tovar, 15 do'kon, 2 219 taklif. Qoidabuzarliklarni biz ataylab joylaganmiz, shuning uchun tizim ularni topishini tekshira olamiz. Haqiqiy Uzum ma'lumoti endi yo'q. Buni jyuriga **ochiq aytamiz**.

## 1. Kerakli narsalar

- Noutbuk (Chrome) va telefon (ikkalasida ham sinaysan).
- Havolalar:
  - Bosh sahifa: https://fairprice.indiasouthcentral.cloudapp.azure.com/
  - **Xaridor:** https://fairprice.indiasouthcentral.cloudapp.azure.com/app/
  - **Qo'mita:** https://fairprice.indiasouthcentral.cloudapp.azure.com/regulator/
- Yangi o'zgarishlar (Shaxzod merge qiladi, shundan keyin saytga chiqadi): PR #40 (rasmlar), #41 (pitch raqamlari), #42 (hujjatlar).

## 2. Bosqich: Xaridor sahifasini tekshir (15 daqiqa)

Har bandni bajar va yonida belgi qo'y (✓ ishladi / ✗ xato).

1. Xaridor sahifasini och. Tepada sariq chiziq «DEMO MA'LUMOT — sintetik» turadi.
2. O'ng tepada **UZ / RU / EN** tugmalari bor. Har birini bos: butun sahifa tili o'zgaradi (tovar nomlari ham).
3. Qidiruv qatoriga **sut** yoz → Enter. Keyin **молоко** yoz, keyin **milk** yoz. Uchalasida ham «Sut/Молоко/Milk» tovarlari chiqishi kerak.
4. Natijada bitta kartada bir nechta qadoq ko'rinadi (masalan «0,5 l» va «1 l»). Bu — bir xil tovar bitta kartaga birlashgani.
5. Kartani bos. Tovar sahifasida **qadoq tanlovi** (tugmalar) bor. Qadoqni almashtir: narxlar o'zgaradi.
6. Yuqori o'ngdagi **«Demo: shokolad →»** havolasini bos (yoki bosh sahifadagi ko'k chiziqli blok). Bu bizning asosiy demo tovar. Kutiladi:
   - 5 ta do'kon ro'yxati;
   - **yashil** belgi: «Haqiqiy chegirma: tekshirildi» (KatalogPlus);
   - **qizil** belgi: «Shubhali chegirma: avval narx oshirilgan» (SavdoNet), tagida tushuntirish matni;
   - **sariq** belgi: «Bozordan qimmat» (RizqMarket).
7. Pastga tush: **narx grafigi**. Do'kon qatorini bos — grafik o'zgaradi. Yashil chiziq — «30 kunlik minimum».
8. «Taqqoslashga qo'shish» → 2–3 tovarni tanlab ko'r.
9. Telefonda ham 1–8 ni takrorla. Matn sig'adimi? Tugmalar bosiladimi?
10. Rasmlar: bir necha tovarni och. Rasm bor tovarlar chiroyli, rasmi yo'qlarida kulrang chiziqli blok chiqadi (bu normal).

## 3. Bosqich: Qo'mita sahifasini tekshir (10 daqiqa)

1. Qo'mita sahifasini och. Tepada raqamlar chiqadi: xabarnomalar, buzilishlar (FACT), signallar, «Halol takliflar indeksi» (~94%).
2. **Buzilishlar** ro'yxatidan birini bos. Dalil chiqadi. **«PDF bayonnoma»** tugmasini bos: PDF ochilishi kerak.
3. «Tasdiqlash» va «Rad etish» tugmalarini bos: holat o'zgaradi.
4. «Analitika» sahifasiga o't: grafiklar chiqadimi?
5. Qaysi buzilish turlari bor? (Soxta chegirma, Xabarnomasiz oshirish, Xabar kech, Kartel signali, Yuqori narx, Anomaliya, Komissiya xabarnomasiz).

## 4. Bosqich: Pitch slaydlarini tekshir (10 daqiqa)

PR #41 saytga chiqqach `pitch/index.html` ni och (yoki Shaxzoddan so'ra). Tekshiruv:

- **8-slayd** raqamlari: 420 tovar, 15 do'kon, 2 219 taklif, **164 buzilish**, indeks **94,1%**. Qo'mita sahifasidagi «indeks» bilan **bir xil** bo'lsin.
- Hech joyda **«aniqlik 9x%»**, **«real aniqlik»**, **«2 242 tovar»**, **«/panel»**, **«Mac»** yozilmagan bo'lsin. Bor bo'lsa — xato, menga yoz.
- Slaydlar ekranga sig'adimi (matn qirqilmasin)?

## 5. Bosqich: Hikoyani mashq qil (3 marta)

Jyuriga 5 daqiqa. Tartib:

1. **Muammo (30 s):** «1 iyundan chegirmadagi 'eski narx' oxirgi 30 kundagi eng past narx bo'lishi shart. Qo'lda tekshirib bo'lmaydi.»
2. **Xaridor (1,5 daq):** «sut» qidir → «Demo: shokolad» → qizil do'konni ko'rsat: «Bu do'kon avval narxni oshirgan, keyin 'chegirma' qilgan. Tizim 30 kunlik tarixdan buni topdi.» Yashil (haqiqiy) bilan solishtir. Sariq (qimmat)ni ko'rsat.
3. **Qo'mita (1,5 daq):** o'sha buzilishni och → dalil → **PDF-bayonnoma**. «Inspektor bu hujjatni oladi.»
4. **Kartel (30 s):** «Bir nechta do'kon bir kunda narxni oshirsa — kartel signali. Bu ayblov emas, tekshirish uchun ishora.»
5. **Raqamlar (30 s):** 8-slayd. **Halol ayt:** «Bu sintetik baza, qoidabuzarliklarni biz ataylab joylaganmiz va hammasi topildi. Real ma'lumotda sinash — keyingi bosqich.»
6. **Yakun (20 s).**

Mashq qoidasi: **soat bilan** (telefon taymeri). 5 daqiqadan oshmasin. Keyin PITCH_SCRIPT dagi **12 ta savol-javob**dan 3 tasini tasodifiy tanlab, javob ber.

## 6. Xato topsang — qanday yozish kerak

Telegramda Shaxzodga (yoki GitHub Issue) 4 qatorda:

```
Qayerda: Xaridor / tovar sahifasi / telefon
Nima qildim: «Demo: shokolad» ni bosdim, keyin 90 g ni tanladim
Nima kutdim: narxlar o'zgarishi
Nima chiqdi: oq ekran (ekran rasmi ilova)
```

Ekran rasmi albatta. Shoshilinch (sayt umuman ochilmaydi) bo'lsa — darhol qo'ng'iroq qil.

## 7. Nima qilmaslik kerak

- Kod yozma, `main` ga to'g'ridan-to'g'ri push qilma.
- Yangi funksiya so'rama: 12:00 dan keyin faqat xato tuzatiladi.
- Real raqam o'ylab topma. Faqat saytda ko'ringan raqamni ayt.

## 8. Zaxira reja (muhim)

Sahnada internet yoki sayt uzilishi mumkin. Shuning uchun:

- Demo'ning **2 daqiqalik ekran videosi**ni yozib ol (telefon yoki noutbukda): Xaridor → shokolad → Qo'mita → PDF. Telefonga va flesh-xotiraga saqla.
- Eng muhim 5 ta ekranning **skrinshotini** ol.

## 9. Tayyor belgisi va hisobot

Hammasi bajarilgach Shaxzodga 5 qatorda yoz:

1. Xaridor sahifasi: nechta band ✓ / nechta ✗ (ro'yxati bilan).
2. Qo'mita sahifasi: ✓ / ✗.
3. Pitch raqamlari saytdagi bilan mos keladimi?
4. Mashq: 3 marta, eng yaxshi vaqt (masalan 4:40).
5. Zaxira video tayyormi?

**Savol bo'lsa 30 daqiqadan ortiq o'ylanib o'tirma — Shaxzodga yoz.**
