"""Вымышленные магазины. Совпадения с реальными названиями случайны.

`risk` и `price_level` — внутренние параметры генератора; в выходные данные НЕ попадают
(иначе модель «видела» бы ответ).
"""
from __future__ import annotations

CATS = ("food", "electronics", "medicine")

STORES = [
    # Маркетплейсы: продают всё, берут комиссию
    {"id": "s01", "name": "Bozor24", "type": "marketplace", "city": "Toshkent", "opened_at": "2019-03-12",
     "rating": 4.5, "price_level": 1.00, "risk": 1.0, "sells": CATS},
    {"id": "s02", "name": "SavdoNet", "type": "marketplace", "city": "Toshkent", "opened_at": "2020-07-01",
     "rating": 4.3, "price_level": 0.97, "risk": 1.6, "sells": CATS},
    {"id": "s03", "name": "KatalogPlus", "type": "marketplace", "city": "Samarqand", "opened_at": "2021-02-18",
     "rating": 4.1, "price_level": 0.99, "risk": 2.4, "sells": CATS},
    {"id": "s04", "name": "MahallaMarket", "type": "marketplace", "city": "Andijon", "opened_at": "2023-10-05",
     "rating": 3.9, "price_level": 0.95, "risk": 2.0, "sells": CATS},
    # Сети техники
    {"id": "s05", "name": "TexnoMir", "type": "electronics", "city": "Toshkent", "opened_at": "2016-05-20",
     "rating": 4.6, "price_level": 1.04, "risk": 0.8, "sells": ("electronics",)},
    {"id": "s06", "name": "ElektroSaroy", "type": "electronics", "city": "Buxoro", "opened_at": "2018-09-09",
     "rating": 4.4, "price_level": 1.02, "risk": 1.0, "sells": ("electronics",)},
    {"id": "s07", "name": "DigitalUy", "type": "electronics", "city": "Toshkent", "opened_at": "2022-01-15",
     "rating": 4.2, "price_level": 0.98, "risk": 1.7, "sells": ("electronics",)},
    {"id": "s08", "name": "MaishiyPlus", "type": "electronics", "city": "Namangan", "opened_at": "2017-11-30",
     "rating": 4.0, "price_level": 1.01, "risk": 1.1, "sells": ("electronics",)},
    # Супермаркеты
    {"id": "s09", "name": "OziqPlus", "type": "supermarket", "city": "Toshkent", "opened_at": "2015-04-02",
     "rating": 4.5, "price_level": 1.03, "risk": 0.7, "sells": ("food",)},
    {"id": "s10", "name": "YashilSavat", "type": "supermarket", "city": "Samarqand", "opened_at": "2019-08-21",
     "rating": 4.3, "price_level": 1.00, "risk": 0.9, "sells": ("food",)},
    {"id": "s11", "name": "RizqMarket", "type": "supermarket", "city": "Andijon", "opened_at": "2020-12-10",
     "rating": 4.1, "price_level": 0.96, "risk": 1.4, "sells": ("food",)},
    {"id": "s12", "name": "ShahrimMarket", "type": "supermarket", "city": "Buxoro", "opened_at": "2024-03-03",
     "rating": 3.8, "price_level": 0.94, "risk": 2.3, "sells": ("food",)},
    # Аптечные сети
    {"id": "s13", "name": "SogLomApteka", "type": "pharmacy", "city": "Toshkent", "opened_at": "2014-06-18",
     "rating": 4.7, "price_level": 1.05, "risk": 0.5, "sells": ("medicine",)},
    {"id": "s14", "name": "Shifo24", "type": "pharmacy", "city": "Toshkent", "opened_at": "2021-05-27",
     "rating": 4.4, "price_level": 1.00, "risk": 1.0, "sells": ("medicine",)},
    {"id": "s15", "name": "DoriMarkaz", "type": "pharmacy", "city": "Namangan", "opened_at": "2018-02-14",
     "rating": 4.1, "price_level": 0.97, "risk": 1.8, "sells": ("medicine",)},
]

PUBLIC_FIELDS = ("id", "name", "type", "city", "opened_at", "rating")
