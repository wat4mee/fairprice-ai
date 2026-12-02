import json

from collector.taqqoz import parse_offers, slug_candidates


def _page(objs):
    # Next.js: компактный JSON, упакованный строкой в self.__next_f.push([1,"..."])
    flight = json.dumps(json.dumps({"x": objs}, separators=(",", ":")))
    return f"<script>self.__next_f.push([1,{flight}])</script>"


def test_parse_offers_dedup():
    o = {"price": "8491000", "website": {"id": 0, "name": "OpenShop", "logo": "l"}, "link_to_product": "https://a/1",
         "has_delivery": False, "storage_gb": 128, "stock": "in_stock"}
    offers = parse_offers(_page([o, o]))
    assert offers == [{"store": "OpenShop", "price": 8491000, "url": "https://a/1", "storage_gb": 128, "stock": "in_stock"}]


def test_slugs():
    assert slug_candidates({"brand": "apple", "model": "16promax", "memory": 256}) == ["apple-iphone-16-pro-max"]
    assert slug_candidates({"brand": "samsung", "model": "s25ultra", "memory": 256}) == ["samsung-galaxy-s25-ultra"]
    assert "redmi-note-14-pro" in slug_candidates({"brand": "xiaomi", "model": "redminote14pro", "memory": 256})
    assert "honor-x8e" in slug_candidates({"brand": "honor", "model": "x8e", "memory": 256})
