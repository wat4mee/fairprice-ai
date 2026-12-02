# Deploy (Azure VM, Ubuntu 24.04)

1. Portalda VM yarating (Standard_B2s, ochiq portlar: 22, 80, 443). Keyin **Networking → Add inbound port rule** bilan **8000** portni oching.
2. SSH: `ssh -i fairprice-vm_key.pem azureuser@<IP>`
3. Skriptni oling va ishga tushiring:
   ```bash
   curl -fsSL https://raw.githubusercontent.com/wat4mee/fairprice-ai/main/deploy/setup_server.sh -o setup_server.sh
   bash setup_server.sh
   ```
4. `nano ~/fairprice-ai/.env` — `BOT_TOKEN`, `GEMINI_API_KEY` ni yozing, so'ng `sudo docker compose --profile bot up -d`.
5. Tekshiruv: `http://<IP>:8000/health` va `http://<IP>:8000/docs`.

Yangilash: `cd ~/fairprice-ai && git pull && sudo docker compose up -d --build db api collector`.
Baza tashqaridan yopiq (faqat 127.0.0.1). `.env` va `.pem` ni hech qachon commit qilmang.

## HTTPS (kerak: Netlify/https sahifa API'ga murojaat qilishi uchun)

1. Azure'da **fairprice-ip** (Public IP) → **Configuration → DNS name label** ga `fairprice` yozing → Save. Domen: `fairprice.indiasouthcentral.cloudapp.azure.com`.
2. Serverda: `cd ~/fairprice-ai && git pull && sed -i "s/^DOMAIN=.*/DOMAIN=fairprice.indiasouthcentral.cloudapp.azure.com/" .env && sudo docker compose --profile https up -d caddy` (agar `.env` da DOMAIN qatori yo'q bo'lsa, `echo DOMAIN=... >> .env`).
3. Tekshiruv: `https://fairprice.indiasouthcentral.cloudapp.azure.com/health`. CORS API'da allow_origins=["*"] — Netlify domeni ishlaydi.

## Uzum Azure serverdan ochilmaydi (tekshirildi 2-dek)

- `uzum.uz` va `graphql.uzum.uz` Azure datacenter IP'sidan **403 (Cloudflare "Sorry, you have been blocked")** qaytaradi; curl ham, headless Playwright ham.
- Shuning uchun serverdagi collector 0 snapshot yig'adi (`cards=0`), `/check` esa 503 qaytaradi ("Uzum hozir bu serverdan ochilmayapti").
- `xvfb` + `COLLECTOR_HEADLESS=0` bunga yordam bermaydi: blok IP bo'yicha, brauzer rejimi sabab emas. Bot-himoyani aylanib o'tishga urinmaymiz.
- Qaror: Uzum narxlarini uy IP'dagi Mac (Temurbek) yig'adi, server API/panel/PDF/HTTPS uchun. Serverdagi collector to'xtatilgan: `sudo docker compose stop collector`.
- Bazani Mac'dan ko'chirish: `pg_dump -Fc` → `scp` → serverda `pg_restore -c --if-exists --no-owner -U fairprice -d fairprice`, so'ng `python -m ml.build_cases`.

## Режим «только демо» (DEMO_ONLY=1)
В `.env` на сервере: `DEMO_ONLY=1`. Тогда наружу доступны только `/`, `/demo/*`, `/consumer/`, `/regulator/`, `/health`;
реальная часть (`/uzum`, `/panel`, `/check`, `/cases`, `/stats`, `/metrics`, `/label`, `/index`, `/sellers`, `/docs`) отвечает 404.
Данные и сборщик не удаляются: чтобы вернуть реальную часть, уберите переменную и перезапустите api.
