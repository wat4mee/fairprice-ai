# Vazifa 7 — Do'kon prays-listini import qilish (tekshiruv rejimi)

**Branch:** `ag/demo-import` · **Kim yuboradi:** Muhammadshahzod · **Vaqt:** ~1.5 soat · **Muddat:** 3-dek 10:00 gacha

Nega kerak: pitchda «haqiqiy ishga tushirishda kompaniyalar ma'lumotni Qo'mita so'rovi bilan o'zlari import qiladi» deymiz. Shu interfeys mavjudligini ko'rsatamiz.

## Prompt

Sen Python dasturchisan. Avval `AGENTS.md`, `docs/antigravity/README.md` (umumiy qoidalar), `docs/api-contract.md` («Demo-platforma»), `backend/app/demo.py`, `ml/notices.py` ni o'qi.

Yoz (faqat shu fayllar):
- `backend/app/demo_import.py` — `router = APIRouter(prefix="/demo")` va `POST /demo/import/validate`. Kirish: JSON `{"store_id": "...", "rows": [{"product_id": "...", "price": 12345, "date": "2026-12-02"}]}` yoki `text/csv` (sarlavha: `store_id,product_id,price,date`). Chiqish: `{rows_total, rows_valid, errors: [{row, message}], increases: [{product_id, old, new, pct, notice: NO_NOTICE|OK|TOO_LATE}]}`. Qoidalar: noma'lum do'kon/tovar — xato (400 emas, `errors` ichida), narx musbat butun son, sana ISO. Oshishni joriy narxga (`D()["offers"]`) nisbatan `ml.notices.detect_increases`/`check_notice` bilan baholash (xabarnomalar — `D()["notices"]`). Ma'lumotni O'ZGARTIRMA (faqat tekshiruv, saqlamaydi), 1000 qatordan ortiq bo'lsa 413.
- `tests/test_demo_import.py` — to'g'ri CSV va JSON, xato qatorlar, oshish topilishi, xabarnoma bilan va xabarnomasiz holat, 1000+ qator.

`demo.py` va `main.py` ga tegma (`demo_import.py` avtomatik ulanadi). Raqam o'ylab topma; javobda `"source": "demo"`.

Qabul mezoni: `pytest -q` o'tadi; `curl -X POST .../demo/import/validate` namunasi README bo'limida (5 qator) berilgan.
