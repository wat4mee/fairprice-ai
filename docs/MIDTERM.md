# Oraliq nazorat: 3-dek 09:00–11:00, stol oldida 3 daqiqa

Mezonlar: ayon muammo 20, AI texnik asoslash 25, ish jarayoni 25, ishlaydigan MVP 20, jamoa va mentor maslahati 10.
Raqamlar: git (2-dek 10:00 dan beri `main`: 109 commit, 29 PR, 3 kishi; ertalab qayta sanang), `/stats` va `/metrics` (Mac, 2-dek 20:18; ertalabki dump kelgach yangilanadi). Demo raqamlar "namoyish ma'lumoti".

## Nutq (≈ 3 daqiqa)

**0:00–0:25 · Muammo (20 ball)**
"Biz FairPrice. Muammo: narx oshgach, shikoyat kelgach tekshiramiz, zarar bo'lib bo'lgan. Xaridor qaysi do'kon arzonligini bilmaydi, Qo'mita esa narx va komissiya o'zgarishini oldindan ko'rmaydi. 11.11 da Uzum'da 500 mingdan ortiq tovar chegirmada edi, qo'lda tekshirib bo'lmaydi."

**0:25–1:05 · Yechim va mentor maslahati (10 ball)**
"Mentor maslahatiga ko'ra, loyihani soxta chegirma topuvchidan milliy narx monitoringiga kengaytirdik (Vengriya Árfigyelő misoli). Ikki ekran: Xaridor, ya'ni bir tovar narxi bir necha do'konda, birlik narxi, aqlli savat; va Qo'mita, ya'ni xabarnomalar, taymer, buzilish dalili. Mentorning to'rt maslahati `MENTOR_NOTES.md` da, har biriga issue (#19–#22) va 'nima qildik' bor. 48 soat va komissiya xabarnomasi hozirgi norma emas, bu bizning taklif; PKM № 75 haqiqiy norma."

**1:05–1:50 · AI va texnika (25 ball)**
"Tovarni boshqa do'konlardagi o'sha tovar bilan moslashtirish (nom, brend, hajm), bozor medianasi va MAD bilan anomaliya, kartelni 24 soatda 3+ do'konning sinxron oshirishidan topish, inspektorga tavsiya. Qatlamlar: qoida arifmetikasi, bozor, sotuvchi (qoidaga asoslangan statistika), vaqt (ishga tushirilgan, tarix yig'ilmoqda). Natija: FAKT, SIGNAL yoki 'ma'lumot yetarli emas'. Aniqlikni o'lchaymiz: real Uzum'dan AI belgilagan 100 kartochkadan 59 tasi baholandi, precision 92,5%. Inson tekshiruvi hali kam, buni yashirmaymiz."

**1:50–2:30 · Ish jarayoni (25 ball)**
"2-dekabr 10:00 dan beri `main` da 109 commit, 29 PR. Har ish alohida branch va PR, merge faqat kapitan ruxsati bilan. Har soatda real Uzum narxlari yig'iladi (hozir 2 557 tovar, 8 103 snapshot), server Azure'da, Telegram-bot ishlaydi. Rollar: Muhammadshahzod backend va deploy, Umarxo'ja ML, men dizayn, pitch va ma'lumot."

**2:30–3:00 · MVP (20 ball)**
"Ishlaydigan MVP: [telefonda yoki ekranda ko'rsating] `/consumer/`: shakar, olti do'kon, eng arzoni; `/regulator/`: xabarnoma, taymer, kartel, tasdiqlash yoki rad etish. Sahnadagi ma'lumot namoyish uchun yaratilgan, do'konlar to'qima. Real Uzum bazasi va paneli ham ishlaydi."

## Ehtiyot (aytma)
- "5 soniyada" iborasi. 92,5% ni demo ma'lumotga bog'lama. C qatlam "AI/Isolation Forest" emas. D qatlam "tarix yig'ilmoqda".
- Real brend nomi bilan to'qima buzilish ko'rsatma. Serverda `/panel/`, `/stats`, `/metrics` yopiq (`DEMO_ONLY`), real qismni faqat Mac'dan ko'rsat.

## Stol oldidan oldin (08:30)
1. Mac zaryadda, collector va API ishlayapti (`localhost:8000/stats`).
2. Telefon: `/consumer/` va `/regulator/` ochiq. Mac: `localhost:8000/panel/` ochiq.
3. 07:00 dump kelgan bo'lsa, `/stats` va `/metrics` ni qayta o'qib, nutqdagi raqamlarni almashtir.
