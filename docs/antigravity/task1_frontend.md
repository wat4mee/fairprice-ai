# Vazifa 1 — Inspektor paneli (frontend/)

**Branch:** `ag/frontend` · **Kim:** Asomiddin

## Prompt (nusxalab Antigravity'ga bering)

Sen React dasturchisan. Loyiha: FairPrice AI — marketplace'larda soxta chegirma, muddatli to'lovdagi yashirin ustama va soxta tanqislikni topadigan tizim; foydalanuvchi — Raqobat qo'mitasi inspektori. Avval `CLAUDE.md`, `docs/api-contract.md` va `backend/mocks/*.json` ni o'qi.

`frontend/` papkasida React + Vite + Tailwind + Recharts ilova yarat. Hozircha backend tayyor emas — ilova mock'lar bilan ishlasin, lekin `VITE_API_URL` o'zgaruvchisi berilsa, haqiqiy API'ga o'tsin (`GET /cases`, `GET /cases/{id}`, `POST /check`, `POST /cases/{id}/review`, `GET /stats`; yo'q bo'lsa — mock'ga qaytsin va tepada «DEMO (mock)» yorlig'ini ko'rsatsin).

Ekranlar:
1. **Kesh navbati** — jadval: holat (🔴 FAKT, ⚠️ SIGNAL, ⚪️ MA'LUMOT YETARLI EMAS, ✅ NORMAL), tovar nomi, do'kon, joriy narx, eski narx, ko'rsatilgan %, kuzatuv qamrovi («kuzatildi: N kun / 30»). FAKT yuqorida. Holat/kategoriya bo'yicha filtr.
2. **Kesh sahifasi** — tovar nomi va havola, narx bloki, sabablar ro'yxati (qatlam A–F, kod, matn, evidence), narx grafigi (Recharts; `history` dan; yagona nuqta bo'lsa nuqta sifatida ko'rsat), bozor (min/median/max), qamrov, `summary_uz`. Tugmalar: **Tasdiqlash**, **Rad etish** (+ izoh) → `POST /cases/{id}/review`; **PDF protokol** → `protocol_url`.
3. **KPI paneli** — `GET /stats`: tovarlar, snapshotlar, keyslar, FAKT, SIGNAL. Kartochka «Halol chegirmalar indeksi» — hozircha «tez orada» holatida, raqam o'ylab topma.
4. **Tekshirish** — havola kiritish maydoni → `POST /check` → natija (2-ekran ko'rinishida).
5. **Demo rejim** — URL `?demo=1` bo'lsa faqat mock'lar, katta shrift, sahnada o'qish uchun qulay.

Dizayn: toza, oq/to'q ko'k, katta o'qiladigan shriftlar, holat ranglari bilan. Matnlar o'zbekcha (lotin). Raqamlar «12 399 000 so'm» ko'rinishida.

Qabul mezoni: `npm run build` xatosiz; `npm run dev` da barcha 5 ekran mock bilan ishlaydi; mock'dagi haqiqiy iPhone 15 Pro keysi (FAKT, muddatli to'lov 12% qimmat) to'g'ri ko'rinadi.

## Tekshirish (siz)
`MOCK_MODE=1 uvicorn backend.app.main:app --reload` + `cd frontend && npm i && npm run dev`.
