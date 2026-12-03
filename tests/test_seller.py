"""Do'kon portali: yuklash, tahlil, bazaga qo'shish, komissiya so'rovi, chat va qayta ishga tushganda tiklanish."""
import io

import pytest
from fastapi.testclient import TestClient

from backend.app import consumer, demo, seller
from backend.app.main import app
from demodata.generate import build

client = TestClient(app)
CSV = ("nom,tur,soni,narx,foiz\n"
       "Sut,oziq-ovqat,40,6100,11\n"
       "Telefon,elektronika,5,3300000,11\n"
       "Olxo'ri murabbo,,12,15000,11\n"        # katalogda yo'q: yangi tovar
       "Sut,oziq-ovqat,3,6000,11\n"            # takroriy
       ",oziq,1,1000,11\n"                     # nom yo'q
       "Non,oziq,10,abc,11\n")                 # narx noto'g'ri


@pytest.fixture(autouse=True)
def isolated(monkeypatch, tmp_path):
    """Global demo bazasini buzmaslik uchun: alohida nusxa, alohida saqlash papkasi, bo'sh holat."""
    monkeypatch.setattr(demo, "_D", build())
    monkeypatch.setattr(seller, "DATA_DIR", tmp_path)
    for name in ("UPLOADS", "SELLERS", "CHATS"):
        monkeypatch.setattr(seller, name, {})
    monkeypatch.setattr(seller, "COMMITS", [])
    monkeypatch.setenv("INSPECTOR_AUTH_DISABLED", "1")
    consumer._index_for.cache_clear()
    yield
    consumer._index_for.cache_clear()


def up(text=CSV, name="Mening do'konim", filename="narx.csv"):
    return client.post("/seller/upload", files={"file": (filename, io.BytesIO(text.encode()), "text/csv")},
                       data={"store_name": name, "lang": "uz"})


def test_upload_analyses_rows_without_writing():
    stores_before = len(demo.D()["stores"])
    r = up()
    assert r.status_code == 200
    d = r.json()
    assert d["rows_total"] == 6 and d["rows_ok"] == 3 and d["rows_failed"] == 3 and d["commission_pct"] == 11.0
    by = {}
    for x in d["rows"]:
        if x["name"]:
            by.setdefault(x["name"], x)                              # takroriy qator birinchisini bosib ketmasin
    assert by["Sut"]["status"] == "matched" and by["Sut"]["match"]["product_id"] and by["Sut"]["market"]["stores"] >= 3
    assert by["Telefon"]["status"] == "matched" and by["Telefon"]["category"] == "electronics"
    assert by["Olxo'ri murabbo"]["status"] == "new" and by["Olxo'ri murabbo"]["category"] == "food"
    assert [x["error"] for x in d["rows"] if x["status"] == "invalid"].count("Takroriy tovar") == 1
    assert d["ai"]["text"] and d["synthetic"] is True
    assert len(demo.D()["stores"]) == stores_before            # yuklash bazaga yozmaydi


def test_upload_rejects_bad_input():
    assert client.post("/seller/upload", files={"file": ("a.txt", b"x", "text/plain")}, data={"store_name": "Do'kon"}).status_code == 400
    assert up(name="x").status_code == 422
    r = up("nom,soni\nSut,3\n")
    assert r.status_code == 400 and r.json()["detail"]["columns"] == ["price"]
    assert up("nom,narx\n").status_code == 400


def test_commit_makes_store_visible_in_xaridor_and_inspector():
    uid = up().json()["upload_id"]
    r = client.post("/seller/commit", json={"upload_id": uid})
    assert r.status_code == 200
    d = r.json()
    assert d["store_id"] == "s16" and d["offers_added"] == 3 and d["products_added"] == 1
    assert client.post("/seller/commit", json={"upload_id": uid}).status_code == 409
    assert any(s["id"] == "s16" and s["name"] == "Mening do'konim" for s in demo.D()["stores"])
    pid = next(k.split("|")[0] for k in demo.D()["offers"] if k.endswith("|s16") and k.startswith("p"))
    offers = client.get(f"/consumer/products/{pid}/offers").json()["offers"]
    assert any(o["store"]["id"] == "s16" for o in offers)                  # vitrinada ko'rinadi
    found = client.get("/consumer/search", params={"q": "olxo'ri"}).json()
    assert found["total"] >= 1                                              # yangi tovar ham qidiruvda
    assert [s["store_id"] for s in client.get("/seller/stores").json()] == ["s16"]


def test_commission_request_becomes_notice_with_48h_and_chat_works():
    uid = up().json()["upload_id"]
    sid = client.post("/seller/commit", json={"upload_id": uid}).json()["store_id"]
    assert client.post("/seller/commission-request", json={"store_id": sid, "new_pct": 10, "reason": "Logistika qimmatlashdi"}).status_code == 400
    assert client.post("/seller/commission-request", json={"store_id": sid, "new_pct": 13.5, "reason": "xx"}).status_code == 422
    r = client.post("/seller/commission-request", json={"store_id": sid, "new_pct": 13.5, "reason": "Logistika qimmatlashdi"})
    assert r.status_code == 200 and r.json()["status"] == "PENDING"
    notice = next(n for n in client.get("/demo/notices").json() if n["id"] == r.json()["notice_id"])
    assert notice["kind"] == "COMMISSION" and notice["store_name"] == "Mening do'konim" and notice["new"] == 13.5
    chat = client.get(f"/seller/chat/{sid}").json()["messages"]
    assert chat and chat[0]["from"] == "seller"
    m = client.post(f"/seller/chat/{sid}", json={"from": "inspector", "text": "Hujjatlarni yuboring"})
    assert m.status_code == 200 and client.get(f"/seller/chat/{sid}").json()["messages"][-1]["from"] == "inspector"
    assert client.post(f"/seller/chat/{sid}", json={"from": "seller", "text": ""}).status_code == 422
    assert client.get("/seller/chat/s99").status_code == 404


def test_state_survives_restart(monkeypatch):
    """Server qayta ishga tushsa (yangi xotiradagi baza) do'kon, takliflar, so'rov va chat diskdan tiklanadi."""
    uid = up().json()["upload_id"]
    sid = client.post("/seller/commit", json={"upload_id": uid}).json()["store_id"]
    client.post("/seller/commission-request", json={"store_id": sid, "new_pct": 13.5, "reason": "Logistika qimmatlashdi"})
    client.post(f"/seller/chat/{sid}", json={"from": "inspector", "text": "Qabul qilindi"})
    products_after = len(demo.D()["products"])
    # «qayta ishga tushish»: yangi bazadan qayta boshlash, xotiradagi holat bo'sh
    monkeypatch.setattr(demo, "_D", build())
    for name in ("SELLERS", "CHATS"):
        monkeypatch.setattr(seller, name, {})
    monkeypatch.setattr(seller, "COMMITS", [])
    consumer._index_for.cache_clear()
    assert all(s["id"] != sid for s in demo.D()["stores"])
    assert seller.restore() == 1
    assert any(s["id"] == sid for s in demo.D()["stores"]) and len(demo.D()["products"]) == products_after
    assert [s["store_id"] for s in client.get("/seller/stores").json()] == [sid]
    assert len(client.get(f"/seller/chat/{sid}").json()["messages"]) == 2
    assert any(n.get("seller_request") for n in demo.D()["notices"])
    assert seller.restore() == 0                                              # ikkinchi marta qo'shmaydi
    assert client.get("/consumer/search", params={"q": "olxo'ri"}).json()["total"] >= 1


def test_template_and_excel():
    t = client.get("/seller/template.csv")
    assert t.status_code == 200 and t.text.startswith("nom,tur,soni,narx,foiz")
    from openpyxl import Workbook
    wb = Workbook()
    ws = wb.active
    ws.append(["Nom", "Narx", "Soni", "Foiz"])
    ws.append(["Sut", 6100, 40, 11])
    buf = io.BytesIO()
    wb.save(buf)
    r = client.post("/seller/upload", files={"file": ("n.xlsx", buf.getvalue(), "application/octet-stream")},
                    data={"store_name": "Excel do'kon"})
    assert r.status_code == 200 and r.json()["rows_ok"] == 1 and r.json()["rows"][0]["status"] == "matched"
