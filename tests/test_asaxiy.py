from collector.asaxiy import parse_search_html

HTML = '''<a href="/uz/product/smartfon-apple-iphone-15-128gb"><img></a>
<span class="product__item__info-title product-name-id-52330">
    Apple iPhone 15 128GB Qora Smartfoni (1 SIM+1 ESIM). Yangi.    </span>
<span class="product__item-old--price">10 199 000 so'm</span>
<span class="product__item-price product-main-price-id-52330">8 619 000 so'm</span>
<div class="installment__price">991 200 so'm x 12 oy</div>'''


def test_parse_asaxiy_card():
    [c] = parse_search_html(HTML)
    assert c["id"] == "asaxiy:52330" and c["store"] == "asaxiy"
    assert c["price"] == 8_619_000 and c["old_price"] == 10_199_000
    assert c["installment_monthly"] == 991_200 and c["installment_months"] == 12
    assert c["url"].endswith("/uz/product/smartfon-apple-iphone-15-128gb")
