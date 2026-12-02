# Pitch matni, demo ssenariysi va hakamlar savollari

Slaydlar: `pitch/index.html` (← → yoki bosish, **F** to'liq ekran, final: `index.html?final=1`, 2 ta qo'shimcha slayd).

**Raqam qoidasi.** Real raqamlar faqat `/stats` va `/metrics` dan. Hozirgi qiymatlar (2-dek 20:18, Temurbek Mac bazasi, `localhost:8000`):
2 557 tovar, 8 103 snapshot, 78 SIGNAL, FAKT 0; precision 92,5% (59 ta baholangan: TP 37, FP 3, FN 9, TN 10), recall 80%.
Serverdagi raqamlar (2 242 / 4 706 / 74) eskirgan: yangi dump serverga yuklanguncha farq qiladi. Serverda `DEMO_ONLY=1`, shuning uchun `/stats`, `/metrics`, `/panel/` tashqaridan ochilmaydi (404). Real qismni faqat **Mac'dan** (`localhost:8000`) ko'rsatamiz, hakamga "ochiq sahifa" deb aytmaymiz.
Demo raqamlar har doim "namoyish ma'lumoti" deb aytiladi.

## ALBATTA ayt
1. "Sahnadagi ma'lumot **namoyish uchun yaratilgan**, do'konlar to'qima."
2. "**48 soat qoidasi va komissiya xabarnomasi bizning taklif**, hozirgi norma emas. PKM № 75 (30 kunlik minimum) esa haqiqiy norma."

## Aytma
- "5 soniyada" iborasi.
- 92,5% aniqlikni demo ma'lumotga bog'lama. U 100 ta AI belgilagan **real** Uzum kartochkasidan baholangan 59 tasi bo'yicha, inson tekshiruvi hali kam (jamoa: 2 ta).
- C qatlamni "AI / Isolation Forest" dema: u qoidaga asoslangan statistika.
- D qatlam real tarixda hali natija bermaydi. De: "ishga tushirilgan, tarix yig'ilmoqda".
- Real brend (Korzinka, Makro, Uzum) nomi bilan to'qima buzilish ko'rsatma. Demo do'konlar: Demo Bozor, Demo Hyper va h.k.
- "`/stats` va `/metrics` ochiq" dema (serverda yopiq).

## Yarim final: 5 daqiqa (3 daqiqa demo ichida)

| Slayd | Vaqt | Nima deyiladi |
|---|---|---|
| 1 Hook | 0:00–0:25 | "Bitta shakar, olti do'kon, olti xil narx: 12 600 dan 14 300 gacha (namoyish ma'lumoti). Xaridor qaysi biri arzonligini bilmaydi. Qo'mita esa narx oshishini oldindan ko'rmaydi." |
| 2 Muammo | 0:25–0:45 | "11.11 da Uzum'da 500 mingdan ortiq tovar chegirmada edi. Biz narx oshgach, shikoyat kelgach tekshiramiz, zarar bo'lib bo'lgan. Komissiya oshsa, buni hech kim ko'rmaydi." |
| 3 Norma va taklif | 0:45–1:10 | "Norma bor: PKM № 75, chegirmagacha narx = 30 kunlik minimum. Bizning taklif: do'kon narxni oshirishdan 48 soat oldin, marketplace komissiyani oshirishdan oldin Qo'mitaga xabar beradi. Bu hozirgi norma emas, taklif." |
| 4 Ikki platforma | 1:10–1:25 | "Vengriyadagi Árfigyelő'ga o'xshash milliy narx monitoringi, lekin AI va oldindan nazorat bilan. Ikki ekran, bitta ma'lumot." |
| 5–6 **DEMO** | 1:25–4:25 | Pastdagi 3 daqiqalik ssenariy. Slaydlar 5 va 6 demo paytida zaxira. |
| 7 Qanday ishlaydi | 4:25–4:40 | "Qatlamlar: qoida arifmetikasi, bozor medianasi, sotuvchi statistikasi, vaqt (tarix yig'ilmoqda), xabarnoma, kartel. Dalil yetmasa ayblamaymiz." |
| 9 Yo'l xaritasi | 4:40–5:00 | "Yangi do'konlar, oziq-ovqat, import. Haqiqiy loyihada ma'lumotni platformalar Qo'mita so'rovi bilan o'zlari yuklaydi. Keyingi qadam: xaridor uchun to'liq narx taqqoslash platformasi va Qo'mita moduli (48 soat va komissiya xabarnomasi bizning taklif)." |

Slayd 8 ("Real ham ishlaydi") demo ichida, 2:35-qadamda aytiladi (20 soniya).

## 3 daqiqalik demo ssenariysi (soat bilan)

| Vaqt | Ekran | Nima qilinadi / aytiladi |
|---|---|---|
| 0:00–0:45 | **Xaridor** `/consumer/` | Shakar: olti do'kon, eng arzoni (Demo Bozor 12 600). Birlik narxi (so'm/kg). Kungaboqar yog'ida **soxta chegirma** belgisi: "chizilgan narx 30 kunlik minimumdan baland, PKM № 75". Aqlli savat: yog + un + shakar, jami qaysi do'konda arzon (Demo Online 95 600, Demo Market 98 800). |
| 0:45–1:45 | **Qo'mita** `/regulator/` | Xabarnomalar lentasi va taymer (komissiya 11→14%, 47 soat qoldi). Buzilish: Demo Hyper shakar narxini xabarsiz +10% oshirgan, dalil kartochkasi. AI tavsiya: "sababini so'rash". **Tasdiqlash** yoki **Rad etish** tugmasini bosing. |
| 1:45–2:15 | **Kartel** | Shakar: 3 ta do'kon 24 soatda 7,4–10,0% oshirgan. "Bu SIGNAL, ayblov emas." |
| 2:15–2:35 | **Komissiya so'rovi** | Demo Marketplace 11→14% xabarnomasi, komissiya tarixi. "Marketplace ham oldindan xabar beradi: bizning taklif." |
| 2:35–2:55 | **Real Uzum** (Mac, `localhost:8000/panel/`) | "Real ma'lumot bilan ham ishlaydi": 2 557 tovar, iPhone SIGNAL, PDF-bayonnoma, bot. Faqat Mac'da; serverda bu sahifalar yopiq. |
| 2:55–3:00 | **Yo'l xaritasi** | Slayd 9'ga o'tish. |

Final (7+5): demo 4 daqiqagacha (real panel + PDF + bot 1 daqiqa ko'proq), slayd 10 "Nega biz" va 11 "Jamoa" qo'shiladi. Demoni sahnada kim boshqarishini kapitan hal qiladi.

## Demo qoidalari
- Brauzerda tablar oldindan ochiq: `/consumer/`, `/regulator/` (server) va `localhost:8000/panel/` (Mac). Internet: telefon hotspot.
- Zaxira: `FairPrice_demo.webm` (Downloads) va skrinshotlar.
- Real Uzumga yangi havola qo'ymang: serverdan Uzum ochilmaydi (Cloudflare). Faqat bazada bor "Misol"lar.

## Hakamlar savollari (20–30 soniyalik javoblar)

1. **Nega ma'lumot sintetik?**
   "Real do'konlar va marketplace'lar bizga narx tarixini bermaydi, haqiqiy do'konni to'qima ayb bilan ko'rsatish esa mumkin emas. Shuning uchun sahnada to'qima 'Demo' do'konlar. Real Uzum kodi va bazasi ham ishlaydi, haqiqiy loyihada kompaniyalar ma'lumotni Qo'mita so'rovi bilan o'zlari import qiladi."
2. **48 soat qoidasi bormi?**
   "Yo'q, hozirgi norma emas. Bu bizning taklif, mentor maslahatidan chiqqan. Haqiqiy norma PKM № 75 (30 kunlik minimum). Platforma taklif qoida o'zgarganda ham, o'zgarmaganda ham ishlaydi."
3. **Huquqiy asos nima?**
   "30 kunlik minimum PKM № 75 ga asoslangan. 48 soat va komissiya xabarnomasi uchun yangi norma kerak, shuning uchun taklif sifatida aytyapmiz. Ma'lumot olish: faqat ochiq narxlar, shaxsiy ma'lumot yo'q, pilotda Qo'mita so'rovi bilan."
4. **AI qayerda?**
   "Tovarni boshqa do'konlardagi o'sha tovar bilan moslashtirish (nom, brend, hajm), bozor medianasi va MAD bilan anomaliya, kartelni sinxron sakrashdan topish, inspektorga tavsiya yozish. Tavsiya qoidalar asosida, qarorni emas, maslahatni beradi. C qatlam (sotuvchi) hozircha qoidaga asoslangan statistika."
5. **Nega 30 kunsiz ishlaydi?**
   "Bozor solishtirish va arifmetika birinchi kundan ishlaydi: bir tovar narxi bir necha do'konda, birlik narxi, medianadan farq. Faqat FAKT dalili (30 kunlik minimum) tarix bilan ochiladi."
6. **Halol sotuvchini ayblab qo'ymaysizlarmi?**
   "Tizim ayblamaydi, dalil va tavsiya beradi. Qaror inspektorniki: Tasdiqlash yoki Rad etish. Dalil yetmasa 'ma'lumot yetarli emas', kartel esa SIGNAL, ayblov emas."
7. **Real ma'lumot bilan ishlaydimi?**
   "Ha: 2 557 real Uzum tovari, 8 103 snapshot, 78 SIGNAL, hozircha FAKT 0, chunki tarix kam. Precision 92,5%: AI belgilagan 100 kartochkadan 59 tasi bo'yicha, inson tekshiruvi hali kam. Buni sahnada Mac'dagi panelda ko'rsata olamiz."
8. **Árfigyelő / farq.uz dan farqingiz?**
   "Árfigyelő va farq.uz narxlarni solishtiradi. Biz qo'shimcha: oldindan xabarnoma va taymer (taklif), soxta chegirmani norma bo'yicha tekshirish, kartel signali, komissiya nazorati, AI tavsiya va inspektor qarori."
9. **Precision 92,5% qayerdan?**
   "Real Uzum kartochkalari, demo emas. 100 ta AI belgilagan, tizim statusini ko'rmasdan; baholangani 59 ta (TP 37, FP 3, FN 9, TN 10). Inson tekshiruvi uchun `/panel/label.html` bor, hali 2 ta."
10. **Kartel signali xato bo'lishi mumkinmi?**
    "Ha, shuning uchun SIGNAL. Umumiy sabab (masalan, xom ashyo) bo'lishi mumkin: inspektor sababni so'raydi, ayblov emas."
11. **D qatlam ishlaydimi?**
    "Ishga tushirilgan, tarix yig'ilmoqda. Real tarixda hali natija bermaydi: kamida 48 soatlik tarix kerak."
12. **Qanday kengaytirasiz?**
    "Yangi do'kon yoki marketplace: ma'lumot manbasi qo'shiladi, aniqlash va API o'zgarmaydi. Keyingi qadam: yangi do'konlar, oziq-ovqat, import; Qo'mita so'rovi bilan platformalar o'zlari yuklaydi."
