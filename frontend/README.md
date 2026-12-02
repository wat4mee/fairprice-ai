# Frontend — панель инспектора (Asomiddin)

Стек: React + Vite + Tailwind + Recharts. Задачи и экран — `docs/team/prompt_Asomiddin_frontend.md`.

Пока backend не готов, работаем на моках:

- `backend/mocks/check_example.json` — ответ `POST /check` (реальная карточка Uzum)
- `backend/mocks/cases_example.json` — `GET /cases`
- `backend/mocks/history_example.json` — история цен для графика

Или запустить API в режиме моков: `MOCK_MODE=1 uvicorn backend.app.main:app --reload` → `http://localhost:8000/docs`.
