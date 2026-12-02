"""PDF-протокол кейса: Jinja2-шаблон -> HTML -> WeasyPrint -> PDF.

render_protocol(case, history, sha256) -> bytes
  case    — ответ POST /check / GET /cases/{id} (docs/api-contract.md)
  history — снимки [{"ts", "price", "old_price"}], по времени
  sha256  — хеш сырого снимка (snapshots.sha256)
"""
from __future__ import annotations

from datetime import datetime, timezone
from pathlib import Path

from jinja2 import Environment, FileSystemLoader, select_autoescape

TEMPLATES = Path(__file__).parent / "templates"
_env = Environment(loader=FileSystemLoader(TEMPLATES), autoescape=select_autoescape(["html"]))

# Размеры SVG-графика (в единицах viewBox)
W, H, PAD_L, PAD_R, PAD_T, PAD_B = 500, 130, 72, 10, 10, 22


def _fmt_ts(ts) -> str:
    if isinstance(ts, datetime):
        return ts.strftime("%m-%d %H:%M")
    return str(ts).replace("T", " ")[5:16]


def build_chart(history: list[dict], old_price: int | None) -> dict | None:
    """Готовит координаты для SVG. Одна точка — горизонтальная линия, без деления на ноль."""
    pts = [h for h in history if h.get("price") is not None]
    if not pts:
        return None
    prices = [int(h["price"]) for h in pts]
    hi = max(prices + ([int(old_price)] if old_price else [])) * 1.04
    lo = min(prices) * 0.94
    span = (hi - lo) or 1

    def y(v: float) -> float:
        return round(PAD_T + (H - PAD_T - PAD_B) * (hi - v) / span, 1)

    n = len(prices)
    xs = [PAD_L + (W - PAD_L - PAD_R) * (i / (n - 1) if n > 1 else 0) for i in range(n)]
    if n == 1:  # одна точка: тянем линию на всю ширину
        xs, prices = [PAD_L, W - PAD_R], prices * 2
    return {
        "w": W, "h": H, "pad_l": PAD_L, "pad_r": PAD_R, "pad_b": PAD_B,
        "points": " ".join(f"{x:.1f},{y(p)}" for x, p in zip(xs, prices)),
        "y_last": y(prices[-1]), "last": prices[-1],
        "y_old": y(old_price) if old_price else None,
        "t_first": _fmt_ts(pts[0]["ts"]), "t_last": _fmt_ts(pts[-1]["ts"]),
        "min": min(prices), "max": max(prices), "n": len(pts),
        "snapshot_ts": str(pts[-1]["ts"]).replace("T", " ")[:16],
    }


SEVERITY_ORDER = {"FACT": 0, "SIGNAL": 1, "INFO": 2}


def _is_info_reason(reason: dict) -> bool:
    ev = reason.get("evidence") or {}
    return reason.get("severity") == "INFO" or ev.get("affects_status") is False


def render_html(case: dict, history: list[dict], sha256: str) -> str:
    reasons = sorted(
        case.get("reasons") or [],
        key=lambda r: SEVERITY_ORDER.get(r.get("severity"), 99),
    )
    actionable_reasons = [r for r in reasons if not _is_info_reason(r)]
    info_reasons = [r for r in reasons if _is_info_reason(r)]
    installment_reason = next((r for r in reasons if r.get("code") == "INSTALLMENT_MARKUP"), None)
    installment = installment_reason["evidence"] if installment_reason else None
    installment_is_info = _is_info_reason(installment_reason) if installment_reason else False
    has_actionable_installment = bool(installment_reason) and not installment_is_info
    return _env.get_template("protocol.html").render(
        case=case,
        reasons=reasons,
        actionable_reasons=actionable_reasons,
        info_reasons=info_reasons,
        installment=installment,
        installment_is_info=installment_is_info,
        has_actionable_installment=has_actionable_installment,
        chart=build_chart(history, (case.get("prices") or {}).get("old")),
        sha256=sha256,
        generated_at=datetime.now(timezone.utc).strftime("%Y-%m-%d %H:%M"),
        is_sample="MOCK" in str(case.get("_note", "")),
    )


def render_protocol(case: dict, history: list[dict], sha256: str) -> bytes:
    from weasyprint import HTML  # тяжёлый импорт; нужен pango в системе (см. Dockerfile)

    return HTML(string=render_html(case, history, sha256), base_url=str(TEMPLATES)).write_pdf()
