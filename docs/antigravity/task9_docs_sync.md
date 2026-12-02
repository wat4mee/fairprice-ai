# Vazifa 9 — hujjatlarni yangi holatga moslash (Antigravity)

**Kim yuboradi:** Muhammadshahzod.
**Fayllar (faqat shu):** `CLAUDE.md`, `AGENTS.md`, `docs/STATUS.md`, `docs/api-contract.md`, `docs/PLAN_DEMO.md`. Kodga, testlarga va `pitch/` ga tegma.
**Vaqt:** ~1 soat.

## Prompt (Antigravity'ga to'liq nusxalang)

Avval `AGENTS.md`, `docs/antigravity/README.md`, `README.md` (u allaqachon yangi) va `demodata/generate.py` ni o'qi.

**Kontekst.** Loyiha o'zgardi: `main` da endi **faqat sintetik demo** bor (`/demo/*`, `/consumer/`, `/regulator/`). Haqiqiy Uzum qismi (Playwright kollektori, PostgreSQL, Telegram-bot, `/check`, `/cases`, `/panel/`, `/sellers`, `/metrics`, qo'lda belgilash, `ml/build_cases.py`, `ml/match.py`, `ml/sellers.py`, `ml/ablation.py`) **o'chirilgan** (git tarixida qoladi). Baza: 420 tovar × 15 uydirma do'kon, 31 kun, `ground_truth` bilan. Yangi buzilish turi: `PRICE_GOUGING` (SIGNAL, «yuqori narx»: boshqa do'konlar medianasidan +25…50% baland va hammadan qimmat; ≥+50% bo'lsa `PRICE_ANOMALY`).

**Vazifa:** hujjatlarni haqiqatga moslash. Faqat o'chirilgan narsa haqidagi gaplarni va eskirgan raqamlarni tuzat; yangi g'oya o'ylab topma.

1. `docs/api-contract.md`: real endpointlar bo'limlarini (`/check`, `/cases*`, `/stats`, `/sellers`, real PDF, `/index`) olib tashla; «Демо-платформа» bo'limida `PRICE_GOUGING` allaqachon qo'shilgan (badge, SIGNAL turlari, qoida) — faqat matn `ml/notices.py::detect_overpriced` bilan mosligini tekshir. Mavjud maydonlarga tegma.
2. `CLAUDE.md`: «Идея 2.0», «Что видно на карточке Uzum», «Механизм детекции», «Архитектура», «Кто что делает», «Контрольные точки», «Правила работы с кодом» bo'limlarini hozirgi holatga keltir (demo-platforma, `demodata/`, `/demo/*`; Playwright, PostgreSQL, bot, `docs/uzum-data-notes.md` haqidagi gaplarni «olib tashlangan, git tarixida» deb belgila yoki o'chir). Jamoa rollari va hakaton jadvali (sanalar, baholash mezonlari) o'zgarmasin. «Не выдумывать цифры» qoidasini saqla.
3. `AGENTS.md`: bir-ikki qatorni yangila (real qism yo'q, `demodata/` bor).
4. `docs/STATUS.md`: «Nima tayyor», «Infratuzilma», «Qolgan ishlar» bo'limlari: kollektor/bot/Mac bilan bog'liq qatorlarni olib tashla, yangi bazani (420×15, ground_truth) va `PRICE_GOUGING` ni qo'sh. Raqamlarni `python -m demodata.generate` chiqishidan ol (o'zing ishga tushir), qo'lda o'ylab topma.
5. `docs/PLAN_DEMO.md`: eskirgan bo'limga bir qator izoh: «Bajarildi, qarang `docs/STATUS.md`» (agar to'liq mos kelsa), qolganini o'zgartirma.

**Muhim:** aniqlik (precision/recall) haqida yozganda aniq yoz: «sintetik bazada ataylab joylangan nuqsonlar bo'yicha»; «real aniqlik» deb yozma — real ma'lumot olib tashlangan.

**Tekshiruv:** `grep -rn "collector\|psycopg\|playwright\|/panel\|/check" CLAUDE.md AGENTS.md docs/STATUS.md docs/api-contract.md` — qolgan qatorlar faqat «o'chirilgan» ma'nosida bo'lsin. `pytest -q` o'zgarmasin.

**Qoidalar.** Branch: `ag/docs-sync`. PR'ni ochma — Muhammadshahzod ochadi. Tugagach 5 qatorda: nima o'zgardi, nima ataylab qoldirildi.
