# Vazifa 5 — Demo buzilish uchun PDF-bayonnoma

**Branch:** `ag/demo-pdf` · **Kim yuboradi:** Muhammadshahzod · **Vaqt:** ~1.5 soat · **Muddat:** 3-dek 09:00 gacha

## Prompt

Sen Python dasturchisan. Avval `AGENTS.md`, `docs/antigravity/README.md` (umumiy qoidalar), `docs/api-contract.md` (bo'lim «Demo-platforma»), `backend/app/demo.py`, `backend/app/protocol.py`, `backend/app/templates/protocol.html` ni o'qi.

Yoz (faqat shu fayllar):
- `backend/app/templates/demo_protocol.html` — Jinja2, A4, o'zbekcha (lotin). Maydonlar: buzilish raqami (`v_N`), sana (demo «hozir» vaqti, `/demo/meta` → `now`), turi (o'zbekcha nom: Soxta chegirma, Xabarnomasiz oshirish, Xabar kech, Komissiya xabarnomasiz, Kartel signali, Anomaliya), daraja (FACT/SIGNAL), do'kon, tovar, xulosa (`summary_uz`), dalil jadvali (`evidence`: faqat tushunarli maydonlar, kalit nomlari o'zbekcha), tizim tavsiyasi (`recommendation.text`), 30 kunlik narx grafigi (SVG, o'zing chiz; faqat shu do'kon va tovar bo'lsa), inspektor imzosi uchun joy, pastda ALBATTA: «Namoyish ma'lumoti: sintetik, to'qima do'konlar. Bu hujjat yuridik kuchga ega emas. 48 soat qoidasi — taklif, amaldagi norma emas».
- `backend/app/demo_protocol.py` — `router = APIRouter(prefix="/demo")` va `GET /demo/violations/{vid}/protocol.pdf` (PDF `application/pdf`; yo'q `vid` — 404). Ma'lumotni `backend.app.demo.D()` va mavjud funksiyalardan ol (`_offer_view` va hokazo), `demo.py` ni O'ZGARTIRMA. PDF uchun `weasyprint` (allaqachon `backend/app/protocol.py` da ishlatiladi), shuning uchun shu uslubda.
- `tests/test_demo_protocol.py` — barcha 10 buzilish uchun PDF `%PDF` bilan boshlanishini, narxsiz (`product_id=None`, komissiya) buzilishda yiqilmasligini tekshir. weasyprint yo'q muhitda o'tkazib yubor (`pytest.importorskip`).

`backend/app/main.py` ga tegma: `demo_protocol.py` mavjud bo'lsa, u avtomatik ulanadi. Raqam o'ylab topma, faqat `/demo/*` ma'lumoti.

Qabul mezoni: `pytest -q` o'tadi; `GET /demo/violations/v_2/protocol.pdf` ochilsa, hamma maydon joyida, grafik ko'rinadi, pastda «Namoyish ma'lumoti» yozuvi bor.
