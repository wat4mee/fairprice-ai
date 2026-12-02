from datetime import datetime, timedelta

from ml.analyze import analyze

T0 = datetime(2026, 12, 2, 11, 0)


def snap(h, price, old=None, **kw):
    return {"ts": T0 + timedelta(hours=h), "price": price, "old_price": old, **kw}


def test_real_iphone_case_installment_markup():
    # Реальная карточка Uzum 2 декабря: 12 399 000, зачёркнуто 18 500 000, рассрочка 4 628 960 × 3.
    r = analyze([snap(0, 12_399_000, 18_500_000, installment_monthly=4_628_960, installment_months=3,
                      stock_left=98, in_carts=95)], shown_discount_pct=33)
    assert r["status"] == "FACT"
    codes = [x["code"] for x in r["reasons"]]
    assert "INSTALLMENT_MARKUP" in codes
    e = next(x for x in r["reasons"] if x["code"] == "INSTALLMENT_MARKUP")
    assert e["evidence"]["overpay"] == 4_628_960 * 3 - 12_399_000


def test_pct_mismatch_and_no_discount():
    r = analyze([snap(0, 900, 1000)], shown_discount_pct=50)
    assert "PCT_MISMATCH" in [x["code"] for x in r["reasons"]]
    r = analyze([snap(0, 1000, 1000)])
    assert "NO_REAL_DISCOUNT" in [x["code"] for x in r["reasons"]]


def test_discount_started_above_pre_min():
    snaps = [snap(0, 4_000_000), snap(2, 4_000_000), snap(4, 3_990_000, 6_500_000)]
    r = analyze(snaps)
    assert r["status"] == "FACT"
    assert r["reasons"][0]["code"] == "OLD_ABOVE_PRE_DISCOUNT_MIN"


def test_old_lower_price_outside_30_days_is_not_a_violation():
    # 40 дней назад было дешевле, но правило смотрит только последние 30 дней до скидки
    snaps = [snap(-40 * 24, 3_000_000), snap(-20 * 24, 4_000_000), snap(0, 4_000_000), snap(2, 3_900_000, 4_000_000)]
    r = analyze(snaps)
    assert "OLD_ABOVE_PRE_DISCOUNT_MIN" not in [x["code"] for x in r["reasons"]]
    # а внутри 30 дней — нарушение
    snaps = [snap(-10 * 24, 3_000_000), snap(-5 * 24, 4_000_000), snap(0, 4_000_000), snap(2, 3_900_000, 4_000_000)]
    assert "OLD_ABOVE_PRE_DISCOUNT_MIN" in [x["code"] for x in analyze(snaps)["reasons"]]


def test_market_signal():
    r = analyze([snap(0, 3_990_000, 6_500_000)], market_prices=[3_900_000, 4_100_000, 4_200_000])
    assert r["status"] == "SIGNAL"
    assert r["reasons"][0]["code"] == "OLD_ABOVE_MARKET_MAX"
    assert r["market"]["max"] == 4_200_000


def test_frozen_counters():
    snaps = [snap(h * 3, 100, 150, stock_left=98, in_carts=95) for h in range(10)]  # 27 часов
    r = analyze(snaps, market_prices=[100, 110])
    codes = [x["code"] for x in r["reasons"]]
    assert "STOCK_FROZEN" in codes and "CARTS_FROZEN" in codes
    # часы считаются по снимкам со счётчиком, а не по всей истории товара
    long = [snap(-24 * 50, 100, 150)] + snaps
    frozen = next(x for x in analyze(long, market_prices=[100, 110])["reasons"] if x["code"] == "STOCK_FROZEN")
    assert frozen["evidence"]["hours"] == 27


def test_insufficient_and_normal():
    assert analyze([snap(0, 100, 150)])["status"] == "INSUFFICIENT_DATA"
    assert analyze([snap(0, 100)])["status"] == "NORMAL"
    assert analyze([snap(0, 100, 120)], market_prices=[110, 130])["status"] == "NORMAL"
