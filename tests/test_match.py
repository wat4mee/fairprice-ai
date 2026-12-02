from ml.match import attrs, storage_gb


def test_iphone_attrs():
    assert attrs("Smartfon Apple iPhone 16 Pro Max 256 GB, Titanium") == {"brand": "apple", "model": "16promax", "memory": 256}
    assert attrs("Apple iPhone 15 smartfoni, 128 GB, 6,1″ OLED")["model"] == "15"


def test_samsung_and_min_storage():
    a = attrs("Samsung Galaxy A17 4G, 50MP kamera, 8/256GB gacha")
    assert a["brand"] == "samsung" and a["model"] == "a17" and a["memory"] == 256
    assert storage_gb("iPhone 16 128 GB, 256 GB, 512 GB, 1 TB") == 128


def test_rejects_accessories_used_and_no_memory():
    assert attrs("Honor X7D smartfoni uchun silikon g‘iloflar") is None
    assert attrs("IPhone 13 smartfoni B/A (128gb,256gb)") is None
    assert attrs("Smartfon Samsung Galaxy S25 Ultra") is None
