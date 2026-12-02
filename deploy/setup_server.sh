#!/usr/bin/env bash
# FairPrice AI — o'rnatish Ubuntu 24.04 serverda (Azure VM).
# Ishga tushirish (azureuser sifatida):  bash setup_server.sh
# Qayta ishga tushirsa ham xavfsiz: yangilaydi va qayta yig'adi.
set -euo pipefail

REPO="${REPO:-https://github.com/wat4mee/fairprice-ai.git}"
BRANCH="${BRANCH:-main}"
DIR="$HOME/fairprice-ai"

echo "==> 1/5 Paketlar va Docker"
sudo apt-get update -y
sudo apt-get install -y git curl ca-certificates openssl
if ! command -v docker >/dev/null 2>&1; then
  curl -fsSL https://get.docker.com | sudo sh
  sudo usermod -aG docker "$USER"
fi
# docker guruhi hozirgi sessiyada hali yo'q bo'lishi mumkin — sudo bilan ishlatamiz
DOCKER="sudo docker"

echo "==> 2/5 Kod ($BRANCH)"
if [ ! -d "$DIR/.git" ]; then git clone "$REPO" "$DIR"; fi
cd "$DIR"
git fetch origin
git checkout "$BRANCH"
git pull --ff-only origin "$BRANCH"

echo "==> 3/5 .env"
if [ ! -f .env ]; then
  cp .env.example .env
  PASS="$(openssl rand -hex 16)"
  IP="$(curl -s https://ifconfig.me || true)"
  sed -i "s/^POSTGRES_PASSWORD=.*/POSTGRES_PASSWORD=$PASS/" .env
  [ -n "$IP" ] && sed -i "s#^PUBLIC_URL=.*#PUBLIC_URL=http://$IP:8000#" .env
  echo "   .env yaratildi. BOT_TOKEN va GEMINI_API_KEY ni qo'lda yozing: nano $DIR/.env"
else
  echo "   .env mavjud, o'zgartirilmadi"
fi

echo "==> 4/5 Yig'ish va ishga tushirish (baza, API, kollektor)"
$DOCKER compose up -d --build db api collector
# HTTPS: DOMAIN=fairprice.indiasouthcentral.cloudapp.azure.com bash setup_server.sh
if [ -n "${DOMAIN:-}" ]; then
  sed -i "s/^DOMAIN=.*/DOMAIN=$DOMAIN/" .env
  sed -i "s#^PUBLIC_URL=.*#PUBLIC_URL=https://$DOMAIN#" .env
  $DOCKER compose --profile https up -d caddy
fi

echo "==> 5/5 Tekshiruv"
sleep 10
$DOCKER compose ps
curl -s http://localhost:8000/health || echo "API hali ishga tushmadi: sudo docker compose logs api"
echo
echo "Tayyor. Foydali buyruqlar (papka: $DIR):"
echo "  sudo docker compose logs -f collector    # yig'ish jurnali"
echo "  sudo docker compose --profile bot up -d  # Telegram-botni yoqish (.env da BOT_TOKEN kerak)"
echo "  sudo docker compose exec db psql -U fairprice -c 'select count(*) from snapshots;'"
