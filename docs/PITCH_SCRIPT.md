# Pitch matni va hakamlar savollari

Raqamlar — `python -m demodata.generate` chiqishidan (sintetik, uydirma doʻkonlar, `SEED = 42`): **420 tovar × 15 uydirma doʻkon** (4 marketplace), **2 224 taklif**, **31 kunlik tarix** (12 soatlik qadam), **52 xabarnoma**, **204 buzilish** (110 FAKT, 94 SIGNAL: xabarnomasiz oshirish 69, soxta chegirma 25, kech xabarnoma 15, komissiya xabarnomasiz 1, yuqori narx `PRICE_GOUGING` 26, narx anomaliyasi 20, muddatli to'lov ustamasi 18, sun'iy tanqislik 22, kartel signali 8), Halol takliflar indeksi — **92,5%**.
Slaydlar: ← → yoki bosish, **F** — toʻliq ekran. Final: `index.html?final=1`.

## Yarim final — 5 daqiqa

| # | Slayd | Vaqt | Nima deyiladi |
|---|---|---|---|
| 1 | Hook | 0:00–0:20 | “Bitta shakar, olti doʻkon, olti xil narx. Xaridor qaysi biri arzonligini bilmaydi, Qoʻmita esa narx oshishini **oldindan** koʻrmaydi.” |
| 2 | Muammo | 0:20–0:45 | “11.11 kuni Uzum'da 500 mingdan ortiq tovar chegirmada edi — bir yil oldingidan 3 baravar koʻp. Hozir buzilish faqat narx oshgach va shikoyat kelgach tekshiriladi; marketplace komissiyasi oshishini esa hech kim koʻrmaydi.” |
| 3 | Norma va taklif | 0:45–1:10 | “Amaldagi norma bor: VMQ № 75 — chegirmagacha narx oxirgi 30 kundagi eng past narx boʻlishi shart. Biz bunga ikki taklif qoʻshyapmiz: narx oshishidan **48 soat oldin xabarnoma** va **komissiya xabarnomasi**. Bu hozirgi qonun emas — mentor maslahatidan chiqqan taklif.” |
| 4 | Yechim | 1:10–1:30 | “FairPrice AI — bitta maʼlumot ustida ikki platforma. Xaridor ekranida doʻkonlar narxi, 30 kunlik tarix, halol/soxta chegirma belgisi va aqlli savat. Qoʻmita ekranida xabarnomalar lentasi, taymer, kartel va anomaliya signallari, PDF-bayonnoma.” |
| 5 | Demo 1: Xaridor | 1:30–2:15 | Serverdagi `/consumer/` sahifasini ochamiz: eng arzon doʻkon, soxta chegirma (`FAKT`) belgisi, 30 kunlik narx grafigi va aqlli savat. → **QR'ni koʻrsating:** “Telefoningiz bilan skanerlang — `/consumer/` da oʻzingiz sinab koʻring.” |
| 6 | Demo 2: Qoʻmita | 2:15–3:05 | Serverdagi `/regulator/` sahifasini ochamiz: xabarnomalar lentasi va 48 soat taymeri, komissiya soʻrovi, kartel signali, AI tavsiyasi, inspektorning «Tasdiqlash / Rad etish» qarori va tayyor PDF-bayonnoma. |
| 7 | Qanday ishlaydi | 3:05–3:40 | “Tizim bir nechta qatlamda ishlaydi: 30 kunlik qoida arifmetikasi (A), bozor medianasi va MAD boʻyicha anomaliya hamda yuqori narx (B / `PRICE_GOUGING`), sotuvchi statistikasi (C), narx sakrashi (D), 48 soat xabarnoma qoidasi (N) va 24 soat ichida 3+ doʻkon kartel signali (K). Dalil yetmasa — tizim ayblamaydi.” |
| 8 | Sintetik baza natijalari | 3:40–4:15 | “Namoyish maʼlumoti ochiq: **420 tovar × 15 uydirma doʻkon**, **2 224 taklif**, **31 kunlik tarix**. Jami **204 ta buzilish** topildi: xabarnomasiz oshirish 69, soxta chegirma 25, yuqori narx (`PRICE_GOUGING`) 26, narx anomaliyasi 20, muddatli to'lov ustamasi 18, sun'iy tanqislik 22, kech xabarnoma 15, kartel signali 8, komissiya xabarnomasiz 1; Halol takliflar indeksi **92,5%**. Sintetik bazada ataylab joylangan buzilishlarning hammasi topildi, halol takliflar ayblanmadi.” |
| 9 | Yoʻl xaritasi | 4:15–4:45 | “Haqiqiy ishga tushirishda maʼlumotni doʻkonlar va platformalar Qoʻmita soʻrovi bilan oʻzlari yuklaydi — `/demo/import/validate` koʻrinishidagi tekshiruv interfeysi tayyor. Aniqlash mexanizmi va API oʻzgarmaydi.” |
| — | Yakun | 4:45–5:00 | “Narx oshgach emas, oshishidan oldin: 48 soat va komissiya xabarnomasi. Bu bizning taklif. Platforma esa tayyor — `/consumer/` va `/regulator/` hozir ishlayapti.” |

**Final (7 daqiqa):** yuqoridagilar + “Nega aynan biz” (Árfigyelő va farq.uz bilan taqqoslash) + “Jamoa” slaydlari + jonli demo uzaytiriladi (`/consumer/` → `/regulator/` → yangi xabarnoma yuborish → PDF-bayonnoma).

## Demo qoidalari
- Jonli namoyish faqat serverdagi `/consumer/` va `/regulator/` sahifalarida oʻtkaziladi (manzil oʻzgarmagan; barcha maʼlumot sintetik, uydirma doʻkonlar).
- Proyektor uchun URL oxiriga `?demo=1` qoʻshiladi (18px shrift).
- Internet zaxirasi: telefon hotspot.

## Hakamlar savollari — 20–30 soniyalik halol javoblar

1. **“Nega maʼlumot sintetik? Real doʻkonlarda tekshirmadingizmi?”**
   “Real maʼlumotda sinab koʻrish — keyingi bosqich, hozir sintetik; sababi: ochiq va qonuniy maʼlumot manbai. Sintetik bazada 420 tovar, 15 uydirma doʻkon va 31 kunlik tarix bor — barcha 7 turdagi buzilish va 48 soatlik xabarnoma jarayonini toʻliq koʻrsatish imkonini beradi.”
2. **“Sintetik bazada hammasi topildi deyapsiz — bu raqamlar optimistik emasmi?”**
   “Ha, bu raqamlar optimistik, chunki sintetik bazadagi nuqsonlar aynan qoidalarga mos yozilgan va `tests/test_demo.py::test_detection_matches_ground_truth_exactly` testi bilan tekshiriladi. Real maʼlumotda sinab koʻrish — keyingi bosqich, hozir sintetik; sababi: ochiq va qonuniy maʼlumot manbai.”
3. **“AI va matematika qayerda? Bu shunchaki `if` emasmi?”**
   “Qoida qatlamida (VMQ № 75 va 48 soat) aniq arifmetika ishlatiladi — yuridik dalil tushunarli boʻlishi shart. Signal qatlamlarida esa statistik va ML usullar bor: bozor medianasi va MAD orqali anomaliya va `PRICE_GOUGING` aniqlash, 24 soatlik oynada sinxron kartel signallari, vaqt qatorida narx sakrashini `ruptures` bilan topish hamda inspektorga tushuntirilgan tavsiya berish.”
4. **“Halol sotuvchini ayblab qoʻysangiz-chi?”**
   “Tizim hech kimni ayblamaydi — u inspektorga dalil koʻrsatadi. `FACT` faqat aniq raqamli dalil bilan chiqadi, kartel va `PRICE_GOUGING` esa faqat `SIGNAL` sifatida belgilangan. Yakuniy qarorni `/regulator/` ekranida inspektor «Tasdiqlash / Rad etish» tugmasi bilan qabul qiladi.”
5. **“48 soat va komissiya xabarnomasi amaldagi qonunda bormi?”**
   “Yoʻq, buni ochiq aytamiz: VMQ № 75 (30 kunlik eng past narx) — amaldagi norma. 48 soatlik narx xabarnomasi va marketplace komissiyasi nazorati esa Qoʻmitaga bizning taklifimiz, buni har bir sahifa va PDF-bayonnomada alohida belgilaganmiz.”
6. **“Real ishga tushirishda maʼlumotni qanday olasiz, qonuniymi?”**
   “Real bosqichda saytlarni noqonuniy qirqish emas, balki Qoʻmita soʻrovi asosida doʻkon va platformalarning oʻzidan rasmiy prays-list importi orqali olinadi. Buning uchun `POST /demo/import/validate` (JSON/CSV) tekshiruv interfeysi allaqachon ishlaydi.”
7. **“`PRICE_GOUGING` va `PRICE_ANOMALY` ning farqi nima?”**
   “Ikkalasi ham kamida 4 ta doʻkon narxi boʻlganda hisoblanadigan `SIGNAL`. Agar narx bozor medianasidan +25…50% baland va boshqa hammadan sezilarli qimmat boʻlsa — `PRICE_GOUGING` (yuqori narx, demo bazada 26 ta). Medianadan +50% va undan yuqori keskin ogʻish boʻlsa — `PRICE_ANOMALY` (20 ta).”
8. **“Bu narx agregatorlaridan (farq.uz, Árfigyelő) nimasi bilan farq qiladi?”**
   “Agregator xaridorga eng arzon narxni koʻrsatadi. Biz bitta baza ustida ham xaridorga halol narxni koʻrsatamiz, ham Qoʻmita inspektoriga qonun boʻyicha buzilish dalili, 48 soatlik xabarnoma nazorati, kartel signali va tayyor PDF-bayonnoma beramiz.”
9. **“Qanday kengaytirasiz?”**
   “Yangi doʻkon yoki tarmoq ulanishi uchun faqat standart import formatida (JSON/CSV) prays-list yuborish yetarli — aniqlash algoritmlari, `/consumer/` va `/regulator/` interfeyslari hamda API oʻzgarmaydi.”
10. **“Kartel signali (`SYNC_INCREASE`) qanday ishlaydi?”**
    “Bir xil tovar narxi 24 soat ichida 3 va undan ortiq doʻkonda kamida 5% ga sinxron oshsa, tizim `SIGNAL` beradi (demo bazada 8 ta holat). Bu ayblov emas — inspektorga kelishuv ehtimolini tekshirish uchun ishora.”
11. **“PDF-bayonnoma nimaga kerak?”**
    “`/regulator/` ekranidan bir bosishda har bir buzilish uchun A4 PDF-bayonnoma (`/demo/violations/{id}/protocol.pdf`) yaratiladi: dalillar jadvali, tizim tavsiyasi, 30 kunlik narx grafigi, inspektor imzosi joyi va namoyish maʼlumoti haqida ochiq izoh bilan.”
12. **“Halol takliflar indeksi (92,5%) qanday hisoblanadi?”**
    “Oddiy va shaffof formula: `100 × (buzilishsiz takliflar) / (barcha takliflar)`. Sintetik bazada 2 224 ta taklif boʻyicha 92,5% chiqadi — bu rahbariyatga bozor holatini dinamikada kuzatish koʻrsatkichi boʻlib xizmat qiladi.”
