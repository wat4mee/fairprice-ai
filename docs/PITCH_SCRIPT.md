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
| 0:45–1:45 | **Qo'mita** `/regulator/` | Xabarnomalar lentasi va taymer (komissiya 11→14%, 47 soat qoldi). Buzilish: Demo Hyper shakar narxini xabarsiz +10% oshirgan, dalil kartochkasi. AI tavsiya: "sababini so'rash". **Jonli lahza (20 soniya):** sahifa pastidagi "Do'kon portali: xabarnoma yuborish (namuna)" formasi orqali xabarnoma yuboring (Turi: Narx oshirish, 48 soat), u lentada taymer bilan paydo bo'lishini ko'rsating, AI tavsiyani o'qing, keyin **Tasdiqlash** yoki **Rad etish** bosing. Demoni oldindan bir marta sinab ko'ring (forma serverga yozadi). |
| 1:45–2:15 | **Kartel** | Shakar: 3 ta do'kon 24 soatda 7,4–10,0% oshirgan. "Bu SIGNAL, ayblov emas." |
| 2:15–2:35 | **Komissiya so'rovi** | Demo Marketplace 11→14% xabarnomasi, komissiya tarixi. "Marketplace ham oldindan xabar beradi: bizning taklif." |
| 2:35–2:55 | **Real Uzum** (Mac, `localhost:8000/panel/`) | "Real ma'lumot bilan ham ishlaydi": 2 557 tovar, 78 SIGNAL, bitta SIGNAL kartochkasini oching. Faqat Mac'da, serverda bu sahifalar yopiq. **Botni va real PDF'ni ko'rsatma** (bot yangi havolada "tekshirib bo'lmadi" beradi, real PDF-havola o'lik tunnelga ketgan). PDF-bayonnomani `/regulator/` dagi demo buzilishdan oching (`/demo/violations/{id}/protocol.pdf`, ishlaydi). |
| 2:55–3:00 | **Yo'l xaritasi** | Slayd 9'ga o'tish. |

Final (7+5): demo 4 daqiqagacha (real panel + demo PDF 1 daqiqa ko'proq; bot faqat tilga olinadi), slayd 10 "Nega biz" va 11 "Jamoa" qo'shiladi. Demoni sahnada kim boshqarishini kapitan hal qiladi.

## Demo qoidalari
- Brauzerda tablar oldindan ochiq: `/consumer/`, `/regulator/` (server) va `localhost:8000/panel/` (Mac). Internet: telefon hotspot.
- Zaxira: `FairPrice_demo.webm` (Downloads) va skrinshotlar.
- Real Uzumga yangi havola qo'ymang va botga yangi havola tashlama: serverdan Uzum ochilmaydi (Cloudflare), bot "hozir tekshirib bo'lmadi" deydi. Botning real PDF-havolasi ham ishlamaydi (o'lik tunnel).

## Hakamlar savollari (20–30 soniyalik javoblar)

1. **Nega ma'lumot sintetik?**
   "Sintetik ma'lumot faqat sahnada, chunki real do'konlar bizga narx tarixini bermaydi va haqiqiy do'konni to'qima ayb bilan ko'rsatib bo'lmaydi. Lekin real qism ham bor: Uzum'dan har soatda narx yig'amiz, hozir 2 557 tovar, 8 103 snapshot, 78 SIGNAL. Haqiqiy loyihada kompaniyalar ma'lumotni Qo'mita so'rovi bilan o'zlari yuklaydi."
2. **48 soat qoidasi bormi?**
   "Yo'q, hozirgi norma emas, bu bizning taklif, mentor maslahatidan chiqqan. Haqiqiy norma PKM № 75: chegirmagacha narx 30 kunlik minimum, uni tizim hozir tekshiradi. 48 soatni Qo'mitaga taklif sifatida ko'rsatyapmiz: do'kon narxni oshirishdan oldin xabar bersa, nazorat oldindan bo'ladi. Qoida o'zgarmasa ham platforma ishlayveradi."
3. **Huquqiy asos nima?**
   "Faqat ochiq narxlar, shaxsiy ma'lumot yo'q. 30 kunlik minimum PKM № 75 ga asoslangan; 48 soat va komissiya xabarnomasi uchun yangi norma kerak, shuning uchun taklif. Uzum bloklasa, real yig'ish to'xtaydi, buni yashirmaymiz: haqiqiy yechim pilotda kompaniyalar ma'lumotni Qo'mita so'rovi bilan o'zlari yuklashi, tayyor import tekshiruvi bor. [Diqqat: 'bloklansak ham ishlaymiz' dema; robots.txt ga rioya qilishni kapitan tasdiqlamaguncha aytma.]"
4. **AI qayerda?**
   "Qoidalar bor, chunki norma (PKM № 75) aniq qoida. AI qismi boshqa joyda: tovarni boshqa do'konlardagi o'sha tovar bilan moslashtirish (nom, brend, hajm), bozor medianasi va MAD bilan anomaliya, kartelni 24 soatda 3+ do'konning sinxron oshirishidan topish va inspektorga tavsiya. Sotuvchi qatlami hozircha statistika, uni AI deb aytmaymiz. Precision 92,5%."
5. **Nega 30 kunsiz ishlaydi?**
   "30 kunlik minimum tarix talab qiladi, shuning uchun FAKT tarix bilan ochiladi. Hozircha FAKT nol, buni yashirmaymiz. 30 kunsiz ham ishlaydigan qism bor: bir tovar narxi bir necha do'konda, bozor medianasidan farq, arifmetika. Shuning uchun hozir SIGNAL beramiz, ayblov emas. Har soatda narx yig'ilyapti (8 103 snapshot), tarix to'lgan sari signal FAKT'ga aylanadi."
6. **Halol sotuvchini ayblab qo'ymaysizlarmi?**
   "Tizim hech kimni ayblamaydi, dalil va tavsiya beradi. Qaror inspektorniki: Tasdiqlash yoki Rad etish tugmasi bor. Dalil yetmasa tizim 'ma'lumot yetarli emas' deydi, kartel esa SIGNAL, ayblov emas. Xatoni o'lchaymiz: 59 ta baholangan real kartochkadan 3 tasi noto'g'ri, precision 92,5%."
7. **Real ma'lumot bilan ishlaydimi?**
   "Ha: 2 557 real Uzum tovari, 8 103 snapshot, 78 SIGNAL, hozircha FAKT 0, chunki tarix kam. Precision 92,5%: AI belgilagan 100 kartochkadan 59 tasi bo'yicha, inson tekshiruvi hali kam. Buni sahnada Mac'dagi panelda ko'rsata olamiz."
8. **Árfigyelő / farq.uz dan farqingiz?**
   "Árfigyelő va farq.uz narxlarni solishtiradi, Árfigyelő'ni regulatorning o'zi (Vengriya Raqobat organi) yuritadi. Biz ular ustiga qo'shamiz: do'kon narx yoki komissiyani oshirishdan oldin Qo'mitaga xabar beradi (bizning taklif), tizim soxta chegirmani norma bo'yicha tekshiradi, kartel signalini topadi va inspektorga AI tavsiya beradi. Ya'ni narxni ko'rsatish emas, oldindan nazorat. [Diqqat: 'Árfigyelő'da Qo'mita tomoni yo'q' dema.]"
9. **Precision 92,5% qayerdan?**
   "100 ta real kartochkani AI belgiladi, tizim statusini ko'rmasdan va tizimdan qattiqroq qoida bilan, shuning uchun u tizimdan mustaqil. 59 tasi baholandi: TP 37, FP 3, FN 9, TN 10, precision 92,5%. Inson tekshiruvi hali kam, jamoa 2 ta belgilagan, buni yashirmaymiz. Inson tekshiruvi uchun alohida sahifa (`/panel/label.html`) bor."
10. **Kartel signali xato bo'lishi mumkinmi?**
   "Ha, shuning uchun bu SIGNAL, ayblov emas. Umumiy sabab, masalan xom ashyo narxi, bo'lishi mumkin. Inspektor do'konlardan sababini so'raydi va qaror qiladi, tizim hech kimni jazolamaydi. Biz 24 soatda 3+ do'kon bir vaqtda oshirgan holatni topamiz va dalilni inspektorga ko'rsatamiz."
11. **D qatlam ishlaydimi?**
    "Ishga tushirilgan, tarix yig'ilmoqda. Real tarixda hali natija bermaydi: kamida 48 soatlik tarix kerak."
12. **Qanday kengaytirasiz?**
    "Yangi do'kon yoki marketplace: ma'lumot manbasi qo'shiladi, aniqlash va API o'zgarmaydi. Keyingi qadam: yangi do'konlar, oziq-ovqat, import; Qo'mita so'rovi bilan platformalar o'zlari yuklaydi."

## Ta'sir manbasi (dolzarblik uchun, tashqi baho)
Árfigyelő (Vengriya, GVH yuritadi): Macronome Institute bahosiga ko'ra, 2023-yil 1-iyuldan 2024-fevralgacha oziq-ovqat inflyatsiyasi 1,11 punktga pasaygan; 2023-dekabr – 2024-fevral uch oyida oilalar 19,4 mlrd HUF tejagan. Manba: GVH press-relizi, 2024-yil 4-sentabr (gvh.hu, "Hungarian families saved nearly HUF 20 billion in three months thanks to the online Price Monitor"). Aytganda: "tashqi baho", bizning natijamiz emas.

## Pilot rejasi (12-savol va yakun uchun)
1) 2 ta marketplace bilan Qo'mita so'rovi orqali ma'lumot import (import tekshiruvi tayyor). 2) 30 kun ma'lumot yig'ish. 3) FAKT dalili tarix bilan ochiladi, inspektor kabineti va PDF-bayonnoma ishga tushadi.

## Rollar (savol-javob va sahna)
- AI, aniqlash qatlamlari, precision: **Umarxo'ja**.
- Server, ma'lumot manbasi, bloklash, deploy: **Muhammadshahzod**.
- Hikoya, demo ssenariysi, mentor maslahati, taqdimot: **Temurbek**.
- Sahnada demoni kim boshqarishini kapitan hal qiladi (taklif: Temurbek gapiradi, boshqa kishi ekranni boshqaradi).

## Texnik ehtiyot
- Mac'dagi ishlab turgan API (`localhost:8000`, 15:02 dan beri) ni qayta ishga tushirma va bu papkada `git pull` / branch almashtirma: kapitanning keyingi commit'ida real Uzum qismi olib tashlangan bo'lishi mumkin (e15f9d7), shunda `/panel/` yo'qolishi mumkin.
- Zaxira: Mac'da `/consumer/` va `/regulator/` ni mahalliy ham oching, internet uzilsa skrinshot va video bor.
