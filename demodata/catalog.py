"""Каталог для синтетической базы: вымышленные бренды, общие названия, без реальных компаний.

Все цены — выдуманные (сум). Лекарства — только общие названия, без медицинских утверждений.
"""
from __future__ import annotations

import random

CATEGORIES = ("food", "electronics", "medicine")
QUOTA = {"food": 150, "electronics": 150, "medicine": 120}  # итого 420


def r100(x: float) -> int:
    """Округление цены до 100 сум (минимум 100)."""
    return max(100, int(round(x / 100.0)) * 100)


# (подкатегория, название, единица, базовая цена варианта ×1, [(вариант, множитель), ...])
FOOD = [
    ("Don mahsulotlari", "Guruch", "kg", 18000, [("1 kg", 1), ("5 kg", 4.6), ("10 kg", 9.0)]),
    ("Don mahsulotlari", "Un", "kg", 15000, [("2 kg", 1), ("5 kg", 2.3), ("10 kg", 4.4)]),
    ("Don mahsulotlari", "Makaron", "dona", 7000, [("400 g", 1), ("800 g", 1.9)]),
    ("Don mahsulotlari", "Grechka", "kg", 16000, [("800 g", 1), ("1 kg", 1.2)]),
    ("Yog' va moylar", "Kungaboqar yog'i", "l", 22000, [("1 l", 1), ("2 l", 1.9), ("5 l", 4.6)]),
    ("Yog' va moylar", "Zaytun yog'i", "l", 85000, [("500 ml", 1), ("1 l", 1.9)]),
    ("Yog' va moylar", "Sariyog'", "dona", 28000, [("200 g", 1), ("500 g", 2.3)]),
    ("Sut mahsulotlari", "Sut", "l", 11000, [("1 l", 1), ("0,5 l", 0.55)]),
    ("Sut mahsulotlari", "Qatiq", "dona", 9000, [("500 g", 1), ("1 kg", 1.9)]),
    ("Sut mahsulotlari", "Smetana", "dona", 9500, [("200 g", 1), ("400 g", 1.9)]),
    ("Sut mahsulotlari", "Tvorog", "dona", 12000, [("200 g", 1), ("400 g", 1.9)]),
    ("Sut mahsulotlari", "Pishloq", "dona", 38000, [("200 g", 1), ("500 g", 2.4)]),
    ("Go'sht mahsulotlari", "Tovuq go'shti", "kg", 38000, [("1 kg", 1), ("2 kg", 1.95)]),
    ("Go'sht mahsulotlari", "Mol go'shti", "kg", 95000, [("1 kg", 1), ("2 kg", 1.95)]),
    ("Go'sht mahsulotlari", "Kolbasa", "dona", 32000, [("300 g", 1), ("500 g", 1.6)]),
    ("Go'sht mahsulotlari", "Sosiska", "dona", 30000, [("400 g", 1), ("800 g", 1.9)]),
    ("Qandolat mahsulotlari", "Pechenye", "dona", 8000, [("200 g", 1), ("400 g", 1.9)]),
    ("Qandolat mahsulotlari", "Shokolad", "dona", 16000, [("90 g", 1), ("200 g", 2.1)]),
    ("Qandolat mahsulotlari", "Konfet", "dona", 45000, [("500 g", 1), ("1 kg", 1.9)]),
    ("Qandolat mahsulotlari", "Vafli", "dona", 9000, [("200 g", 1), ("400 g", 1.9)]),
    ("Ichimliklar", "Qora choy", "dona", 14000, [("100 g", 1), ("200 g", 1.9)]),
    ("Ichimliklar", "Qahva", "dona", 52000, [("100 g", 1), ("250 g", 2.3)]),
    ("Ichimliklar", "Sharbat", "l", 14000, [("1 l", 1), ("2 l", 1.8)]),
    ("Ichimliklar", "Mineral suv", "l", 4500, [("1,5 l", 1), ("5 l", 2.8)]),
    ("Ichimliklar", "Gazli ichimlik", "l", 8500, [("1 l", 1), ("1,5 l", 1.4)]),
    ("Quruq mevalar", "Yong'oq", "dona", 45000, [("200 g", 1), ("500 g", 2.3)]),
    ("Quruq mevalar", "Mayiz", "dona", 24000, [("200 g", 1), ("500 g", 2.3)]),
    ("Quruq mevalar", "Asal", "dona", 70000, [("500 g", 1), ("1 kg", 1.9)]),
    ("Shakar, tuz va tuxum", "Shakar", "kg", 13000, [("1 kg", 1), ("5 kg", 4.7)]),
    ("Shakar, tuz va tuxum", "Tuz", "kg", 3000, [("1 kg", 1), ("5 kg", 4.5)]),
    ("Shakar, tuz va tuxum", "Tuxum", "dona", 18000, [("10 dona", 1), ("30 dona", 2.8)]),
]

ELECTRONICS = [
    ("Telefonlar", "Smartfon", "dona", 3200000, [("128 GB", 1), ("256 GB", 1.22), ("512 GB", 1.55)]),
    ("Telefonlar", "Smartfon Pro", "dona", 8500000, [("256 GB", 1), ("512 GB", 1.25)]),
    ("Kompyuterlar", "Noutbuk", "dona", 6800000, [("8/256 GB", 1), ("16/512 GB", 1.35)]),
    ("Kompyuterlar", "Planshet", "dona", 2400000, [("64 GB", 1), ("128 GB", 1.2)]),
    ("Kompyuterlar", "Monitor", "dona", 1700000, [("24″", 1), ("27″", 1.35)]),
    ("Kompyuterlar", "Printer", "dona", 1500000, [("Oq-qora", 1), ("Rangli", 1.4)]),
    ("Kompyuterlar", "Wi-Fi router", "dona", 450000, [("AC1200", 1), ("AX3000", 2.2)]),
    ("Televizor va audio", "Televizor", "dona", 3300000, [("43″", 1), ("55″", 1.7), ("65″", 2.5)]),
    ("Televizor va audio", "Soundbar", "dona", 1200000, [("2.1", 1), ("5.1", 2.0)]),
    ("Televizor va audio", "Simsiz quloqchin", "dona", 380000, [("Standart", 1), ("Pro", 1.8)]),
    ("Televizor va audio", "Bluetooth kolonka", "dona", 320000, [("10 W", 1), ("30 W", 2.1)]),
    ("Aksessuarlar", "Smart-soat", "dona", 1100000, [("42 mm", 1), ("46 mm", 1.15)]),
    ("Aksessuarlar", "Powerbank", "dona", 220000, [("10000 mAh", 1), ("20000 mAh", 1.7)]),
    ("Maishiy texnika", "Muzlatkich", "dona", 5200000, [("250 l", 1), ("350 l", 1.45)]),
    ("Maishiy texnika", "Kir yuvish mashinasi", "dona", 4100000, [("6 kg", 1), ("8 kg", 1.25)]),
    ("Maishiy texnika", "Konditsioner", "dona", 4600000, [("9000 BTU", 1), ("12000 BTU", 1.25), ("18000 BTU", 1.8)]),
    ("Maishiy texnika", "Changyutgich", "dona", 900000, [("1800 W", 1), ("Robot", 3.2)]),
    ("Maishiy texnika", "Mikroto'lqinli pech", "dona", 1100000, [("20 l", 1), ("25 l", 1.25)]),
    ("Maishiy texnika", "Gaz plita", "dona", 2200000, [("4 konforka", 1), ("5 konforka", 1.3)]),
    ("Maishiy texnika", "Isitgich", "dona", 420000, [("1500 W", 1), ("2000 W", 1.25)]),
    ("Maishiy texnika", "Havo tozalagich", "dona", 1400000, [("30 m²", 1), ("60 m²", 1.7)]),
    ("Kichik maishiy texnika", "Blender", "dona", 360000, [("600 W", 1), ("1000 W", 1.6)]),
    ("Kichik maishiy texnika", "Elektr choynak", "dona", 210000, [("1,7 l", 1), ("2 l", 1.2)]),
    ("Kichik maishiy texnika", "Dazmol", "dona", 330000, [("2200 W", 1), ("2800 W", 1.3)]),
    ("Kichik maishiy texnika", "Fen", "dona", 240000, [("1600 W", 1), ("2200 W", 1.4)]),
    ("Kichik maishiy texnika", "Multivarka", "dona", 900000, [("5 l", 1), ("6 l", 1.15)]),
    ("Kichik maishiy texnika", "Qahva mashinasi", "dona", 1300000, [("Kapsulali", 1), ("Avtomat", 3.8)]),
    ("Kichik maishiy texnika", "Go'sht maydalagich", "dona", 750000, [("1500 W", 1), ("2000 W", 1.3)]),
    ("Kichik maishiy texnika", "Mikser", "dona", 280000, [("300 W", 1), ("500 W", 1.4)]),
    ("Kichik maishiy texnika", "Toster", "dona", 260000, [("2 dona", 1), ("4 dona", 1.5)]),
    ("Kichik maishiy texnika", "Yogurt tayyorlagich", "dona", 310000, [("Standart", 1), ("Katta", 1.4)]),
]

MEDICINE = [
    ("Og'riq va isitma", "Paratsetamol 500 mg", "qadoq", 6000, [("10 tabl.", 1), ("20 tabl.", 1.8)]),
    ("Og'riq va isitma","Ibuprofen 200 mg", "qadoq", 9000, [("10 tabl.", 1), ("20 tabl.", 1.8)]),
    ("Og'riq va isitma","Diklofenak gel", "qadoq", 18000, [("30 g", 1), ("50 g", 1.5)]),
    ("Og'riq va isitma","Drotaverin 40 mg", "qadoq", 8000, [("20 tabl.", 1), ("40 tabl.", 1.8)]),
    ("Allergiya", "Loratadin 10 mg", "qadoq", 12000, [("10 tabl.", 1), ("30 tabl.", 2.6)]),
    ("Allergiya", "Setirizin 10 mg", "qadoq", 14000, [("10 tabl.", 1), ("20 tabl.", 1.8)]),
    ("Oshqozon-ichak", "Omeprazol 20 mg", "qadoq", 17000, [("14 kaps.", 1), ("28 kaps.", 1.8)]),
    ("Oshqozon-ichak", "Aktivlangan ko'mir", "qadoq", 3000, [("10 tabl.", 1), ("50 tabl.", 3.5)]),
    ("Oshqozon-ichak", "Probiotik", "qadoq", 65000, [("10 kaps.", 1), ("30 kaps.", 2.6)]),
    ("Oshqozon-ichak", "Regidratatsiya kukuni", "qadoq", 28000, [("10 paket", 1), ("20 paket", 1.9)]),
    ("Vitaminlar", "Vitamin C", "qadoq", 24000, [("30 tabl.", 1), ("90 tabl.", 2.5)]),
    ("Vitaminlar", "Vitamin D3", "qadoq", 58000, [("60 kaps.", 1), ("120 kaps.", 1.8)]),
    ("Vitaminlar", "Magniy B6", "qadoq", 42000, [("30 tabl.", 1), ("60 tabl.", 1.8)]),
    ("Vitaminlar", "Multivitamin", "qadoq", 78000, [("30 tabl.", 1), ("90 tabl.", 2.6)]),
    ("Vitaminlar", "Kaltsiy", "qadoq", 46000, [("60 tabl.", 1), ("120 tabl.", 1.8)]),
    ("Vitaminlar", "Omega-3", "qadoq", 98000, [("30 kaps.", 1), ("90 kaps.", 2.5)]),
    ("Shamollash", "Tomoq pastilkalari", "qadoq", 16000, [("12 dona", 1), ("24 dona", 1.8)]),
    ("Shamollash", "Burun spreyi (dengiz suvi)", "qadoq", 32000, [("30 ml", 1), ("50 ml", 1.5)]),
    ("Shamollash", "Yo'tal siropi (o'simlik)", "qadoq", 22000, [("100 ml", 1), ("200 ml", 1.7)]),
    ("Tashqi vositalar", "Antiseptik eritma", "qadoq", 12000, [("100 ml", 1), ("500 ml", 3.8)]),
    ("Tashqi vositalar", "Quyoshdan himoya kremi", "qadoq", 65000, [("50 ml", 1), ("100 ml", 1.7)]),
    ("Tibbiy buyumlar", "Plaster", "qadoq", 5000, [("10 dona", 1), ("100 dona", 7)]),
    ("Tibbiy buyumlar", "Steril bint", "qadoq", 4500, [("5 m", 1), ("10 m", 1.8)]),
    ("Tibbiy buyumlar", "Elektron termometr", "dona", 55000, [("Standart", 1), ("Infraqizil", 3.4)]),
    ("Tibbiy buyumlar", "Tibbiy niqob", "qadoq", 18000, [("50 dona", 1), ("100 dona", 1.8)]),
    ("Tibbiy buyumlar", "Qon bosimi o'lchagich", "dona", 380000, [("Yelka", 1), ("Bilak", 0.85)]),
]

BASES = {"food": FOOD, "electronics": ELECTRONICS, "medicine": MEDICINE}

# Вымышленные бренды: (название, ценовой коэффициент, базовое качество 0–100)
BRANDS = {
    "food": [("Oltin Don", 1.00, 72), ("Chorsu", 0.92, 63), ("Navro'z", 1.08, 80),
             ("Yashil Vodiy", 0.86, 57), ("Samarqand Fresh", 1.04, 75), ("Mehr", 0.95, 66)],
    "electronics": [("Zenix", 1.00, 74), ("Novatek", 0.90, 62), ("Arctel", 1.15, 82),
                    ("Kvadro", 0.82, 55), ("Sirius", 1.08, 78), ("Tekton", 0.95, 68)],
    "medicine": [("FarmaVita", 1.00, 76), ("Salomat", 0.88, 64), ("Shifokor", 1.10, 82),
                 ("MedLine", 0.94, 70), ("Dori-Plus", 0.82, 58)],
}

# Нормы по категории (синтетические): средняя наценка и «нормальная» комиссия маркетплейса, %
CATEGORY_NORMS = {
    "food": {"median_margin_pct": 14.0, "commission_norm_pct": 8.0},
    "electronics": {"median_margin_pct": 18.0, "commission_norm_pct": 11.0},
    "medicine": {"median_margin_pct": 22.0, "commission_norm_pct": 6.0},
}


def build_products(rng: random.Random) -> list[dict]:
    out: list[dict] = []
    n = 0
    for cat in CATEGORIES:
        combos = []
        for sub, name, unit, price, variants in BASES[cat]:
            for brand in rng.sample(BRANDS[cat], 3):
                for label, mult in variants:
                    combos.append((sub, name, unit, price, label, mult, brand))
        if len(combos) < QUOTA[cat]:
            raise RuntimeError(f"{cat}: комбинаций {len(combos)} < квоты {QUOTA[cat]}")
        rng.shuffle(combos)
        for sub, name, unit, price, label, mult, (brand, tier, q) in combos[:QUOTA[cat]]:
            n += 1
            out.append({
                "id": f"p{n:04d}", "category": cat, "subcategory": sub, "brand": brand, "base": name,
                "title": f"{name} «{brand}», {label}", "unit": unit,
                "quality_score": int(max(0, min(100, round(q + rng.gauss(0, 6))))),
                "ref_price": r100(price * mult * tier * rng.uniform(0.96, 1.04)),
                "is_synthetic": True,
            })
    return out
