# Vazifa 6 — Xaridor va Qo'mita sahifalarini sayqallash

**Branch:** `ag/demo-polish` · **Kim yuboradi:** Muhammadshahzod · **Vaqt:** ~2 soat · **Muddat:** 3-dek 09:00 gacha

## Prompt

Sen frontend dasturchisan (vanilla HTML/CSS/JS, build kerak emas). Avval `AGENTS.md`, `docs/antigravity/README.md` (umumiy qoidalar), `docs/api-contract.md` («Demo-platforma»), `frontend/consumer/index.html`, `frontend/regulator/index.html`, `docs/design/README.md` ni o'qi.

Faqat shu ikki faylda ishla. API formatini O'ZGARTIRMA (faqat `/demo/*` mavjud maydonlari). Qil:
1. **Mobil (375–430 px) va planshet:** ikkala sahifa gorizontal skrollsiz, kartochkalar va jadvallar sig'sin, savat paneli mobil'da pastga tushsin. Proyektor uchun 1920×1080 da ham chiroyli (kattaroq shrift `?demo=1` parametri bilan: asosiy matn 18px).
2. **Holatlar:** yuklanmoqda (skeleton yoki «Yuklanmoqda…»), API xatosi (o'zbekcha xabar va «Qayta urinish» tugmasi), bo'sh natija. Hozir API yiqilsa sahifa jim qoladi.
3. **Qulaylik:** tugmalar `<button>`, klaviatura bilan fokus ko'rinsin, modal `Esc` bilan yopilsin, ranglar kontrasti yetarli (rang bilan birga matn belgi ham bor).
4. **Qo'mita:** xabarnoma taymeri (`hours_left`) «31 soat qoldi» ko'rinishida va 12 soatdan kam bo'lsa qizg'ish; ro'yxatda holat bo'yicha tartib (Shubhali, Tekshiruvda, Tasdiqlangan). Chop etish (`window.print()`) uchun toza A4 ko'rinish.
5. **Xaridor:** tovar modalida «narx tarixi» grafigiga oxirgi kunda sana va qiymat ko'rsatadigan oddiy tooltip (hover/tap), do'kon rangi legendada.
6. Matnlar: o'zbek (lotin) tilida, imlo xatosi yo'q; pastdagi «Namoyish ma'lumotlari» qatorini OLIB TASHLAMA.

Raqam o'ylab topma. Rasmlar `frontend/consumer/img/<id>.jpg` (hali yo'q bo'lishi mumkin, `onerror` mantig'i qolsin).

Qabul mezoni: `pytest -q` o'tadi; Chrome DevTools'da 375 px, 768 px, 1920 px da tekshirilgan; API o'chiq bo'lganda sahifa tushunarli xato ko'rsatadi (tekshirish: `/demo` ni vaqtincha noto'g'ri URL bilan chaqir).
