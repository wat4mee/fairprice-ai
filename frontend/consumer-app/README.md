# Iste'molchi sayti (FairPrice)

React + Vite + TypeScript + Recharts. Ma'lumot — sintetik (`/consumer/*` API).

```bash
cp .env.example .env.local   # VITE_API_URL, VITE_USE_MOCKS=0|1
npm install
npm run dev                  # http://localhost:5173
npm run build
```

- `VITE_USE_MOCKS=1` — `backend/mocks/synthetic/consumer_*.json` bilan (tovar sahifasi faqat p0035).
- Demo: bosh sahifadagi sariq karta → p0035 (8 do'kon, 2 soxta aksiya, grafik).
