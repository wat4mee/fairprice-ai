"""Генерация официального текста обращения в Комитет по конкуренции (Raqobat qo'mitasi).

Чистая функция без БД и сети: использует только данные из ответа API (/check или /cases/{id}).
Пользовательский текст — на узбекском языке (латиница), объём 150–250 слов.
"""
from __future__ import annotations

from typing import Any

ACTIONABLE_STATUSES = {"FACT", "SIGNAL"}
STATUS_LABEL_UZ = {
    "FACT": "FAKT",
    "SIGNAL": "SIGNAL",
}
STATUS_INTRO_UZ = {
    "FACT": "qoidabuzarlik belgilari raqamlar asosida qayd etildi",
    "SIGNAL": "qo'shimcha tekshiruv talab qiluvchi shubhali belgilar qayd etildi",
}


def _fmt_num(value: float | int | None) -> str:
    """Форматирует денежную сумму с пробелами между разрядами: 12399000 -> '12 399 000'."""
    if value is None:
        return "—"
    return f"{int(round(value)):,}".replace(",", " ")


def _fmt_pct(value: float | int) -> str:
    """Форматирует процент без лишнего '.0' для целых чисел."""
    if isinstance(value, int) or float(value).is_integer():
        return str(int(value))
    return f"{float(value):.1f}"


def _fmt_reason(reason: dict[str, Any]) -> str:
    """Форматирует одну причину на основе её кода и evidence без выдумывания данных."""
    severity = "FAKT" if reason.get("severity") == "FACT" else "SIGNAL"
    code = reason.get("code") or ""
    ev = reason.get("evidence") or {}
    text = (reason.get("text") or "").strip()

    if code == "INSTALLMENT_MARKUP" and {"monthly", "months", "total", "price", "overpay", "overpay_pct"} <= ev.keys():
        detail = (
            f"Muddatli to'lov bo'yicha ustama: {_fmt_num(ev['monthly'])} × {ev['months']} oy = "
            f"{_fmt_num(ev['total'])} so'm, bu joriy narxdan ({_fmt_num(ev['price'])} so'm) "
            f"{_fmt_num(ev['overpay'])} so'mga ({_fmt_pct(ev['overpay_pct'])}%) qimmat."
        )
    elif code == "NO_REAL_DISCOUNT" and {"price", "old_price"} <= ev.keys():
        detail = (
            f"Joriy narx ({_fmt_num(ev['price'])} so'm) chizilgan «eski» narxdan "
            f"({_fmt_num(ev['old_price'])} so'm) past emas — amalda chegirma mavjud emas."
        )
    elif code == "PCT_MISMATCH" and {"shown_pct", "calculated_pct"} <= ev.keys():
        detail = (
            f"Ko'rsatilgan chegirma {_fmt_pct(ev['shown_pct'])}%, amaldagi hisob bo'yicha esa "
            f"{_fmt_pct(ev['calculated_pct'])}% ni tashkil etadi."
        )
    elif code == "OLD_ABOVE_PRE_DISCOUNT_MIN" and {"pre_discount_min", "claimed_old_price"} <= ev.keys():
        meta_parts: list[str] = []
        if ev.get("pre_discount_min_at"):
            meta_parts.append(str(ev["pre_discount_min_at"]))
        if ev.get("pre_discount_min_snapshot_id") is not None:
            meta_parts.append(f"ID: {ev['pre_discount_min_snapshot_id']}")
        elif ev.get("pre_discount_min_snapshot_ref"):
            meta_parts.append(f"havola: {ev['pre_discount_min_snapshot_ref']}")
        meta = f" ({', '.join(meta_parts)})" if meta_parts else ""
        detail = (
            f"Chegirmadan oldin{meta} tovar taklifi {_fmt_num(ev['pre_discount_min'])} so'm narxda qayd etilgan, "
            f"biroq «eski» narx {_fmt_num(ev['claimed_old_price'])} so'm deb ko'rsatilgan."
        )
    elif code == "OLD_ABOVE_MARKET_MAX" and {"old_price", "market_max"} <= ev.keys():
        matches = ev.get("matches")
        scope = f"{matches} ta o'xshash taklif bo'yicha " if matches else ""
        detail = (
            f"«Eski» narx ({_fmt_num(ev['old_price'])} so'm) {scope}bozordagi eng yuqori narxdan "
            f"({_fmt_num(ev['market_max'])} so'm) yuqori."
        )
    elif code == "OLD_ABOVE_MARKET_MEDIAN" and {"old_price", "market_median"} <= ev.keys():
        matches = ev.get("matches")
        scope = f"{matches} ta o'xshash taklif bo'yicha " if matches else ""
        detail = (
            f"«Eski» narx ({_fmt_num(ev['old_price'])} so'm) {scope}bozor medianasidan "
            f"({_fmt_num(ev['market_median'])} so'm) sezilarli yuqori."
        )
    elif code == "SELLER_ALWAYS_DISCOUNT" and "discounted_share" in ev:
        share = _fmt_pct(round(float(ev["discounted_share"]) * 100, 1))
        products = ev.get("products")
        prefix = f"Sotuvchi katalogidagi {products} ta tovarning " if products else "Sotuvchi katalogining "
        detail = f"{prefix}{share}% qismi doimiy chegirmada ko'rsatilgan."
    elif code == "SELLER_SAME_MARKUP" and "same_ratio_share" in ev:
        share = _fmt_pct(round(float(ev["same_ratio_share"]) * 100, 1))
        products = ev.get("products")
        prefix = f"Sotuvchi katalogidagi {products} ta tovarning " if products else "Sotuvchi tovarlarining "
        detail = f"{prefix}{share}% qismida «eski» narx bir xil koeffitsient bilan qo'yilgan."
    elif code == "STOCK_FROZEN" and {"value", "hours"} <= ev.keys():
        detail = (
            f"«{ev['value']} dona xarid qilish mumkin» ko'rsatkichi "
            f"{ev['hours']} soat davomida o'zgarmagan."
        )
    elif code == "CARTS_FROZEN" and {"value", "hours"} <= ev.keys():
        detail = (
            f"«{ev['value']} kishining savatida» ko'rsatkichi "
            f"{ev['hours']} soat davomida o'zgarmagan."
        )
    else:
        # Запасной формат для новых/будущих кодов (например, слой D): текст + числа из evidence.
        if text:
            detail = text if text.endswith(".") else f"{text}."
        else:
            ev_parts = [f"{k}: {_fmt_num(v) if isinstance(v, int) else v}" for k, v in ev.items()]
            detail = f"{code} ({', '.join(ev_parts)})." if ev_parts else f"{code}."

    return f"[{severity}] {detail}"


def _is_informational(reason: dict[str, Any]) -> bool:
    """Информационные пункты (например, E/INFO) не являются доказательством нарушения."""
    ev = reason.get("evidence") or {}
    return reason.get("severity") == "INFO" or ev.get("affects_status") is False


def _has_installment_reason(reasons: list[dict[str, Any]]) -> bool:
    """Проверяет, есть ли среди значимых (не INFO) причин нарушение по рассрочке (слой E)."""
    return any(
        (r.get("layer") == "E" or r.get("code") == "INSTALLMENT_MARKUP") and not _is_informational(r)
        for r in reasons
    )


def build_complaint_text(case: dict[str, Any]) -> str | None:
    """Строит официальный текст обращения в Raqobat qo'mitasi на узбекском языке (150–250 слов).

    Возвращает None, если статус кейса NORMAL / INSUFFICIENT_DATA или остались только INFO-пункты.
    """
    status = case.get("status")
    if status not in ACTIONABLE_STATUSES:
        return None

    product = case.get("product") or {}
    seller = case.get("seller")
    prices = case.get("prices") or {}
    coverage = case.get("coverage") or {}
    raw_reasons = [r for r in (case.get("reasons") or []) if not _is_informational(r)]
    if not raw_reasons:
        return None

    # Сортируем причины: сначала FACT, затем SIGNAL (стабильная сортировка сохраняет исходный порядок).
    reasons = sorted(raw_reasons, key=lambda r: 0 if r.get("severity") == "FACT" else 1)

    # Формируем блок данных о товаре и цене строго из входных полей.
    info_lines: list[str] = []
    if product.get("title"):
        info_lines.append(f"- Tovar: {product['title']}")
    if product.get("url"):
        info_lines.append(f"- Havola: {product['url']}")
    if isinstance(seller, dict) and seller.get("name"):
        since = seller.get("on_platform_since")
        seller_line = f"- Sotuvchi: {seller['name']}"
        if since:
            seller_line += f" (platformada {since} dan beri)"
        info_lines.append(seller_line)

    price_parts: list[str] = []
    if prices.get("current") is not None:
        price_parts.append(f"joriy narx — {_fmt_num(prices['current'])} so'm")
    if prices.get("old") is not None:
        price_parts.append(f"chizilgan «eski» narx — {_fmt_num(prices['old'])} so'm")
    if prices.get("shown_discount_pct") is not None:
        price_parts.append(f"ko'rsatilgan chegirma — {_fmt_pct(prices['shown_discount_pct'])}%")
    if price_parts:
        info_lines.append(f"- Narxlar: {'; '.join(price_parts)}.")

    days_obs = coverage.get("days_observed")
    days_req = coverage.get("days_required")
    snaps = coverage.get("snapshots")
    cov_text = f"Kuzatuv qamrovi: {days_obs} kun / {days_req} kun"
    if snaps is not None:
        cov_text += f" ({snaps} ta surat)"
    cov_text += "."

    # Правовое основание: VMQ № 75 всегда, PQ-294 — при выявлении нарушения по рассрочке.
    legal = (
        "Huquqiy asos: O'zbekiston Respublikasi Vazirlar Mahkamasining 75-son qarori (VMQ № 75) "
        "bilan tasdiqlangan Chakana savdo qoidalariga muvofiq, chegirmadan oldingi narx oxirgi "
        "30 kundagi eng past narxga mos bo'lishi va narxni sun'iy oshirish taqiqlanadi."
    )
    if _has_installment_reason(reasons):
        legal += (
            " Prezidentning PQ-294 qarori (PQ-294) talabiga ko'ra, muddatli to'lovdagi "
            "ustama va yakuniy qiymat aniq ko'rsatilishi shart."
        )

    case_id = case.get("case_id")
    case_meta = f"keys: {case_id}; holat: {STATUS_LABEL_UZ[status]}" if case_id else f"holat: {STATUS_LABEL_UZ[status]}"

    header_sections = [
        "O'zbekiston Respublikasi Raqobatni rivojlantirish va iste'molchilar huquqlarini himoya qilish qo'mitasiga",
        "RASMIY MUROJAAT\n(elektron tijoratdagi narx va chegirma buzilishi yuzasidan)",
        (
            f"Hurmatli Qo'mita vakillari, FairPrice AI monitoring tizimi orqali elektron tijorat "
            f"maydonchasidagi tovar taklifi va narx ko'rsatkichlari tekshirilganda {STATUS_INTRO_UZ[status]} ({case_meta})."
        ),
        "Tovar ma'lumotlari:\n" + "\n".join(info_lines),
    ]
    footer_sections = [
        cov_text,
        legal,
        (
            "Yuqoridagi dalillardan kelib chiqib, mazkur holat bo'yicha belgilangan tartibda "
            "tekshiruv o'tkazishingizni, qoidabuzarlik tasdiqlansa qonunchilikka muvofiq "
            "choralar ko'rishingizni va natijasi haqida xabardor qilishingizni so'rayman."
        ),
    ]

    # Подбираем причины в порядке приоритета (сначала FACT), удерживая общий объём <= 250 слов.
    base_words = len("\n\n".join(header_sections + footer_sections).split()) + 5
    reason_lines: list[str] = []
    used_words = base_words
    for idx, reason in enumerate(reasons, start=1):
        line = f"{idx}. {_fmt_reason(reason)}"
        line_words = len(line.split())
        remaining = len(reasons) - idx
        reserve = 8 if remaining > 0 else 0
        if reason_lines and used_words + line_words + reserve > 248:
            reason_lines.append(
                f"Shuningdek, qo'shimcha {len(reasons) - idx + 1} ta holat qayd etilgan."
            )
            break
        reason_lines.append(line)
        used_words += line_words

    sections = list(header_sections)
    if reason_lines:
        sections.append("Aniqlangan buzilishlar (qayd etilgan faktlar):\n" + "\n".join(reason_lines))
    sections.extend(footer_sections)

    return "\n\n".join(sections)
