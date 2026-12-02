"""Ручная разметка кейсов и метрики качества (precision / recall) для слайда.

Разметчик видит карточку «вслепую» (без статуса системы) и решает: soxta (фейковая скидка),
halol (честная) или skip (нельзя понять). Положительный класс системы — FACT или SIGNAL.
Эндпоинты: GET /label/next, POST /label, GET /metrics.
"""
from __future__ import annotations

from fastapi import APIRouter, HTTPException
from pydantic import BaseModel

router = APIRouter()
POSITIVE = ("FACT", "SIGNAL")
DECISIONS = ("soxta", "halol", "skip")

SCHEMA = """
CREATE TABLE IF NOT EXISTS labels (
    case_id    TEXT NOT NULL REFERENCES cases(id),
    labeler    TEXT NOT NULL DEFAULT 'team',
    decision   TEXT NOT NULL,                 -- soxta | halol | skip
    comment    TEXT,
    ts         TIMESTAMPTZ NOT NULL DEFAULT now(),
    PRIMARY KEY (case_id, labeler)
);
"""


class LabelIn(BaseModel):
    case_id: str
    decision: str
    labeler: str = "team"
    comment: str | None = None


def _conn():
    from collector.store import connect
    conn = connect()
    conn.execute(SCHEMA)
    return conn


@router.get("/label/next")
def label_next(labeler: str = "team") -> dict:
    """Следующая неразмеченная карточка Uzum со скидкой. Половина — из SIGNAL/FACT, половина — остальные,
    чтобы считать и precision, и recall."""
    conn = _conn()
    done = conn.execute(
        """SELECT count(*) FILTER (WHERE c.status IN ('FACT','SIGNAL')) AS pos, count(*) AS n
             FROM labels l JOIN cases c ON c.id = l.case_id WHERE l.labeler = %s""", (labeler,)).fetchone()
    want_pos = done["pos"] * 2 <= done["n"]
    row = None
    for pos in (want_pos, not want_pos):
        row = conn.execute(
            f"""SELECT c.id FROM cases c JOIN products p ON p.id = c.product_id
                 WHERE p.store = 'uzum' AND c.status {'IN' if pos else 'NOT IN'} ('FACT','SIGNAL')
                   AND (c.result_json->'prices'->>'old')::bigint > (c.result_json->'prices'->>'current')::bigint
                   AND NOT EXISTS (SELECT 1 FROM labels l WHERE l.case_id = c.id AND l.labeler = %s)
                 ORDER BY random() LIMIT 1""", (labeler,)).fetchone()
        if row:
            break
    conn.close()
    if not row:
        raise HTTPException(404, "Belgilanmagan kartochka qolmadi")
    from backend.app.main import get_case
    case = get_case(row["id"])
    return {"case": case, "progress": {"labeled": done["n"]}}


@router.post("/label")
def label_save(body: LabelIn) -> dict:
    if body.decision not in DECISIONS:
        raise HTTPException(400, "decision: soxta | halol | skip")
    conn = _conn()
    st = conn.execute("SELECT status FROM cases WHERE id = %s", (body.case_id,)).fetchone()
    if not st:
        conn.close()
        raise HTTPException(404, "Case not found")
    conn.execute(
        """INSERT INTO labels (case_id, labeler, decision, comment) VALUES (%s, %s, %s, %s)
           ON CONFLICT (case_id, labeler) DO UPDATE SET decision = EXCLUDED.decision, comment = EXCLUDED.comment, ts = now()""",
        (body.case_id, body.labeler, body.decision, body.comment))
    conn.close()
    return {"ok": True, "system_status": st["status"]}


def compute_metrics(pairs: list[tuple[str, str]]) -> dict:
    """pairs: (статус системы, решение человека). skip не учитывается."""
    tp = fp = fn = tn = 0
    for status, decision in pairs:
        if decision == "skip":
            continue
        pred, truth = status in POSITIVE, decision == "soxta"
        tp += pred and truth
        fp += pred and not truth
        fn += (not pred) and truth
        tn += (not pred) and not truth
    n = tp + fp + fn + tn
    prec = tp / (tp + fp) if tp + fp else None
    rec = tp / (tp + fn) if tp + fn else None
    return {"labeled": n, "tp": tp, "fp": fp, "fn": fn, "tn": tn,
            "precision": round(prec, 3) if prec is not None else None,
            "recall": round(rec, 3) if rec is not None else None,
            "accuracy": round((tp + tn) / n, 3) if n else None}


@router.get("/metrics")
def metrics() -> dict:
    conn = _conn()
    rows = conn.execute("SELECT c.status, l.decision FROM labels l JOIN cases c ON c.id = l.case_id").fetchall()
    skipped = sum(1 for r in rows if r["decision"] == "skip")
    conn.close()
    return {**compute_metrics([(r["status"], r["decision"]) for r in rows]), "skipped": skipped}
