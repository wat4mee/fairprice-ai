#!/usr/bin/env bash
# FairPrice AI — всё на своём Mac одной командой: Postgres + API + сборщик + HTTPS-туннель Cloudflare.
#   bash deploy/run_local.sh        # запустить всё и показать https-адрес для фронтенда
#   bash deploy/run_local.sh stop   # остановить API, сборщик и туннель
# Нужно: brew install postgresql@16 cloudflared; venv в .venv с requirements.txt; playwright install chromium.
set -euo pipefail
cd "$(dirname "$0")/.."
mkdir -p logs
export PATH="/opt/homebrew/opt/postgresql@16/bin:/usr/local/opt/postgresql@16/bin:$PATH"

if [ "${1:-}" = "stop" ]; then
  for n in api collector tunnel; do
    [ -f "logs/$n.pid" ] && kill "$(cat logs/$n.pid)" 2>/dev/null || true
    rm -f "logs/$n.pid"
  done
  echo "To'xtatildi."; exit 0
fi

[ -d .venv ] || { echo "Avval: python3.12 -m venv .venv && source .venv/bin/activate && pip install -r requirements.txt"; exit 1; }
source .venv/bin/activate
command -v cloudflared >/dev/null || { echo "Avval: brew install cloudflared"; exit 1; }

echo "==> 1/4 Postgres"
brew services start postgresql@16 >/dev/null 2>&1 || true
for i in $(seq 1 20); do pg_isready -q && break; sleep 1; done
pg_isready -q || { echo "Postgres ishga tushmadi"; exit 1; }
psql -d postgres -tAc "SELECT 1 FROM pg_roles WHERE rolname='fairprice'" | grep -q 1 \
  || psql -d postgres -c "CREATE ROLE fairprice LOGIN PASSWORD 'fairprice'"
psql -d postgres -tAc "SELECT 1 FROM pg_database WHERE datname='fairprice'" | grep -q 1 \
  || createdb -O fairprice fairprice
psql -d fairprice -tAc "SELECT to_regclass('public.products')" | grep -q products \
  || PGPASSWORD=fairprice psql -h localhost -U fairprice -d fairprice -f db/schema.sql
export DATABASE_URL="postgresql://fairprice:fairprice@localhost:5432/fairprice"

echo "==> 2/4 API (:8000)"
[ -f logs/api.pid ] && kill "$(cat logs/api.pid)" 2>/dev/null || true
nohup uvicorn backend.app.main:app --host 127.0.0.1 --port 8000 > logs/api.log 2>&1 &
echo $! > logs/api.pid

echo "==> 3/4 Yig'ish (collector) (har 90 daqiqada)"
if [ ! -f logs/collector.pid ] || ! kill -0 "$(cat logs/collector.pid)" 2>/dev/null; then
  nohup python -m collector.run --every 90 --loads 3 > logs/collector.log 2>&1 &
  echo $! > logs/collector.pid
fi

echo "==> 4/4 HTTPS-tunnel"
[ -f logs/tunnel.pid ] && kill "$(cat logs/tunnel.pid)" 2>/dev/null || true
: > logs/tunnel.log
nohup cloudflared tunnel --url http://127.0.0.1:8000 > logs/tunnel.log 2>&1 &
echo $! > logs/tunnel.pid
URL=""
for i in $(seq 1 30); do
  URL="$(grep -o 'https://[a-z0-9-]*\.trycloudflare\.com' logs/tunnel.log | head -1 || true)"
  [ -n "$URL" ] && break; sleep 1
done
[ -n "$URL" ] || { echo "Tunnel manzili chiqmadi: cat logs/tunnel.log"; exit 1; }
sleep 2
echo
echo "Tekshiruv: $(curl -s "$URL/health" || echo 'javob yoq')"
echo "FRONTEND UCHUN (VITE_API_URL): $URL"
echo "Mac uxlamasin: caffeinate -dimsu &   (qopqoq yopilmasin)"
echo "Jurnallar: tail -f logs/collector.log"
