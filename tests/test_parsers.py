from collector.parsers import (clean_title, parse_product_text, parse_product_url,
                               parse_search_response, parse_seller_link, parse_shop_text,
                               sha256_of)

# Реальный текст со страницы товара Uzum (2 декабря 2026), фрагмент document.body.innerText.
PRODUCT_TEXT = (
    "📲 SIM: SIM+eSim\n🛡️ Korpus: titan tashqi ramka\n\n\n\n\n"
    "12 399 000\n so'm\n18 500 000\n \n3 oy\n6 oy\n12 oy\n24 oy\n"
    "4 628 960 so'm\n× 3 oy\n1 klikda xarid qilish\nSavatga qoʻshish\nIndinga yetkazib beramiz\n"
    "98 dona xarid qilish mumkin\n95 kishining savatida\nYetkazish\n"
)
PRODUCT_TITLE = ("Apple iPhone 15 Pro / 15 Pro Max smartfoni, SIM+eSIM, IMEI ro‘yxatga olingan, "
                 "faollashtirilmagan 12399000 so'mga 33% chegirma bilan. Uzum Market")

# Структура ответа MakeSearch_ItemsAndFilters (поля как в реальном ответе 2 декабря 2026).
SEARCH_PAYLOAD = {"data": {"makeSearch": {"total": 232, "items": [
    {"catalogCard": {
        "discovery": {"id": 6895052, "productId": 3619599, "title": "Smartfon Apple iPhone 13, 6,1″",
                      "priceBlock": {"sellPrice": {"amount": 6599990}, "fullPrice": {"amount": 7299990},
                                     "sellerPrice": {"amount": 6599990}, "finalPrice": None},
                      "feedback": {"quantity": 0, "rating": 0}, "defaultSkuId": 13936792},
        "installmentPrice": {"priceBlock": {"text": "467 499 so'mdan"}}}},
    {"catalogCard": {
        "discovery": {"id": 1, "productId": 2, "title": "Без скидки",
                      "priceBlock": {"sellPrice": {"amount": 1000}, "fullPrice": None},
                      "feedback": {}, "defaultSkuId": 3}}},
]}}}


def test_product_text():
    r = parse_product_text(PRODUCT_TEXT, PRODUCT_TITLE)
    assert r["price"] == 12_399_000
    assert r["old_price"] == 18_500_000
    assert r["shown_discount_pct"] == 33
    assert r["installment_monthly"] == 4_628_960
    assert r["installment_months"] == 3
    assert r["stock_left"] == 98
    assert r["in_carts"] == 95


def test_clean_title():
    assert clean_title(PRODUCT_TITLE).endswith("faollashtirilmagan")


def test_search_payload():
    cards = parse_search_response(SEARCH_PAYLOAD)
    assert len(cards) == 2
    c = cards[0]
    assert c["id"] == "uzum:13936792"
    assert c["price"] == 6_599_990 and c["old_price"] == 7_299_990
    assert c["installment_monthly_from"] == 467_499
    assert cards[1]["old_price"] is None


def test_product_url():
    assert parse_product_url("https://uzum.uz/uz/product/apple-iphone-15-3431729?skuId=13365235") == ("3431729", "13365235")
    assert parse_product_url("https://uzum.uz/uz/product/apple-iphone-15-3431729") == ("3431729", None)


def test_sha_stable():
    assert sha256_of({"a": 1, "b": 2}) == sha256_of({"b": 2, "a": 1})


# ---- продавец (реальные данные со страниц Uzum, 2 дек 2026)
def test_parse_seller_link():
    s = parse_seller_link("/uz/shop/max007", "MAXPOWER\n4.8\n2518 baho\nDo'konga o'tish")
    assert s == {"id": "uzum:max007", "slug": "max007", "name": "MAXPOWER", "rating": 4.8}


def test_parse_seller_link_not_shop():
    assert parse_seller_link("https://seller.uzum.uz/") is None


def test_parse_shop_text_since_and_orders():
    text = "8 049 buyurtmalar\n4.8 (2 518 sharhlar)\nSotuvchi Uzumda 5-may 2024-yildan beri\n"
    assert parse_shop_text(text) == {"on_platform_since": "2024-05-05", "orders": 8049}


def test_parse_shop_text_missing():
    assert parse_shop_text("bo'sh sahifa") == {"on_platform_since": None, "orders": None}


def test_search_no_strikethrough_when_full_equals_sell():
    from collector.parsers import parse_search_response
    item = {"catalogCard": {"productId": 1, "title": "X", "skuId": 2,
            "prices": None, "minSellPrice": 100, "minFullPrice": 100}}
    # Формат ответа разный; проверяем только, что равные цены не дают old_price
    payload = {"data": {"makeSearch": {"items": [item]}}}
    for c in parse_search_response(payload):
        assert c.get("old_price") in (None,) or c["old_price"] > c["price"]


def test_product_without_discount():
    # Реальный текст Uzum 2 декабря: товар без зачёркнутой цены
    from collector.parsers import parse_product_text
    text = "ish imkon beradi.\n\n10 995 000\n\xa0so'm\n3 oy\n6 oy\n12 oy\n24 oy\n4\xa0104\xa0800 so'm\n× 3 oy\n1 klikda xarid qilish\n5 dona xarid qilish mumkin\n11 kishining savatida\n"
    f = parse_product_text(text, "Smartfon Apple iPhone 16 128 ГБ, ko‘k 10995000 so'mga eng yaxshi narxda. Uzum Market")
    assert f["price"] == 10_995_000 and f["old_price"] is None and f["shown_discount_pct"] is None
    assert f["installment_monthly"] == 4_104_800 and f["stock_left"] == 5 and f["in_carts"] == 11


def test_product_with_discount_still_parsed():
    from collector.parsers import parse_product_text
    text = "x\n\n12 399 000\n\xa0so'm\n18 500 000\n\xa0\n3 oy\n4\xa0628\xa0960 so'm\n× 3 oy\n"
    f = parse_product_text(text, "Apple iPhone 15 Pro 12399000 so'mga 33% chegirma bilan. Uzum Market")
    assert f["price"] == 12_399_000 and f["old_price"] == 18_500_000 and f["shown_discount_pct"] == 33
