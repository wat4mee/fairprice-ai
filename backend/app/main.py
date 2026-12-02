"""FairPrice AI — API (FastAPI). Демо-платформа на синтетических данных. Контракт: docs/api-contract.md.

Данные — только синтетика (demodata/generate.py: 420 товаров × 15 вымышленных магазинов), база данных не нужна.
Две платформы на одном адресе: Xaridor (/consumer/) и Qo'mita (/regulator/); API — /demo/*.
"""
from __future__ import annotations

import importlib
from datetime import datetime, timezone
from pathlib import Path

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import FileResponse, RedirectResponse
from fastapi.staticfiles import StaticFiles

from backend.app.consumer import router as _consumer_router
from backend.app.demo import router as _demo_router

app = FastAPI(title="FairPrice AI", version="0.2.0")
app.add_middleware(CORSMiddleware, allow_origins=["*"], allow_methods=["*"], allow_headers=["*"])
app.include_router(_demo_router)
app.include_router(_consumer_router)  # /consumer/* — sintetik baza API; mount'dan OLDIN, statik sahifa uni yopib qo'ymasin

for _mod in ("demo_protocol", "demo_import"):  # демо-роутеры в отдельных файлах: есть файл — подключаем
    try:
        app.include_router(importlib.import_module(f"backend.app.{_mod}").router)
    except ModuleNotFoundError as _e:
        if _e.name != f"backend.app.{_mod}":
            raise

# Страницы платформ: frontend/consumer, frontend/regulator; главная — frontend/home.html
_FRONTEND = Path(__file__).resolve().parents[2] / "frontend"
for _name in ("consumer", "regulator"):
    if (_FRONTEND / _name).is_dir():
        app.mount(f"/{_name}", StaticFiles(directory=_FRONTEND / _name, html=True), name=_name)


@app.get("/", include_in_schema=False)
def _root():
    home = _FRONTEND / "home.html"
    return FileResponse(home) if home.exists() else RedirectResponse("/consumer/")


@app.get("/health")
def health() -> dict:
    return {"ok": True, "source": "demo", "time": datetime.now(timezone.utc).isoformat().replace("+00:00", "Z")}
