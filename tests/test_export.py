"""Eksport: CSV + SQLite + import.sh to'g'ri, ma'lumot bazaga mos, xavfsizlik to'sig'i ishlaydi."""
import csv
import os
import sqlite3
import subprocess

import pytest

from demodata import export
from demodata.generate import build


@pytest.fixture(scope="module")
def exported(tmp_path_factory):
    out = tmp_path_factory.mktemp("export")
    d = build()
    data = export.rows(d)
    counts = export.write_csv(data, out)
    (out / "schema.sql").write_text(export.SCHEMA_SQL, encoding="utf-8")
    (out / "import.sh").write_text(export.IMPORT_SH, encoding="utf-8")
    export.write_sqlite(data, out / "fairprice.sqlite")
    return d, out, counts


def test_row_counts_match_the_database(exported):
    d, out, counts = exported
    assert counts["products"] == 420 and counts["stores"] == 15 and counts["offers"] == len(d["offers"])
    assert counts["price_history"] == len(d["offers"]) * 61
    assert counts["stock_history"] == len(d["offers"]) * 19
    assert counts["violations"] == len(d["violations"]) and counts["notices"] == len(d["notices"])
    for t, cols in export.TABLES.items():
        with (out / f"{t}.csv").open(encoding="utf-8") as f:
            rows = list(csv.reader(f))
        assert rows[0] == cols and len(rows) - 1 == counts[t]
        assert all(len(r) == len(cols) for r in rows)


def test_sqlite_is_importable_and_consistent(exported):
    d, out, _ = exported
    con = sqlite3.connect(out / "fairprice.sqlite")
    one = lambda q: con.execute(q).fetchone()[0]          # noqa: E731
    assert one("select count(*) from offers") == len(d["offers"])
    assert one("select count(distinct family_id) from products") == 250
    # narx tarixining oxirgi nuqtasi = joriy narx
    bad = one("""select count(*) from offers o join price_history h on h.offer_id = o.offer_id
                 where h.ts = (select max(ts) from price_history where offer_id = o.offer_id) and h.price <> o.price""")
    assert bad == 0
    # rassrochka va tanqislik ma'lumoti saqlangan
    assert one("select count(*) from offers where installment_months is not null") == 48
    assert one("select count(*) from violations where kind = 'FAKE_SCARCITY'") == 22
    assert one("select count(*) from products where name_ru <> name_uz and name_en <> name_uz") > 300   # tarjimalar bor


def test_schema_marks_data_synthetic(exported):
    _, out, _ = exported
    assert "SINTETIK" in (out / "schema.sql").read_text(encoding="utf-8")


def test_import_script_refuses_a_non_test_database(exported):
    _, out, _ = exported
    for url in ("postgresql://u:p@db.example.com:5432/fairprice", "postgresql://u:p@localhost/prod?sslmode=require"):
        r = subprocess.run(["bash", str(out / "import.sh")], env={**os.environ, "DATABASE_URL": url},
                           capture_output=True, text=True)
        assert r.returncode == 1 and "_test" in r.stderr
    r = subprocess.run(["bash", str(out / "import.sh")], env={k: v for k, v in os.environ.items() if k != "DATABASE_URL"},
                       capture_output=True, text=True)
    assert r.returncode != 0 and "DATABASE_URL" in r.stderr
