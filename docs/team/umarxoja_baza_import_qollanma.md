# Umarxo'ja: bazani ikkinchi platformaga import qilish (noldan)

## 1. Savolga javob (yordamchingga ko'rsat)

Yordamching so'radi: **«Qaysi bazani, qayerga va nima uchun import qilamiz? Namoyish uchun ma'lumot qo'shamizmi yoki ishchi ma'lumotni ko'chiramizmi?»**

**O'zbekcha:**
- **Qaysi baza:** FairPrice demo bazasi (`demodata/generate.py`): 420 tovar, 15 uydirma do'kon, 2 219 taklif, 30 kunlik narx tarixi, 204 ta ataylab joylangan qoidabuzarlik va javoblar varag'i. **Hammasi sintetik.**
- **Qayerga:** sening ikkinchi platformangning **o'z lokal/test bazasiga**. Ishchi bazaga va Azure serverga **emas**.
- **Nima uchun:** namoyish uchun ma'lumot qo'shish. Ishchi (real) ma'lumot ko'chirilmaydi, hech narsa ustiga yozilmaydi.

**По-русски (для ассистента):**
- **Какую базу:** демо-базу FairPrice (`demodata/generate.py`): 420 товаров, 15 вымышленных магазинов, 2 219 предложений, 30 дней истории цен, 204 намеренно заложенных нарушения и «лист ответов». **Все данные синтетические.**
- **Куда:** в **отдельную локальную/тестовую базу** второй платформы. НЕ в рабочую базу и НЕ на сервер Azure.
- **Зачем:** добавить данные для показа (демо). Перенос рабочих данных не нужен, ничего не перезаписываем. Дамп на рабочем сервере не восстанавливаем.

## 2. Nima beriladi

Papka/arxiv `export` (`export.zip`, 2,4 MB). Ichida:

| Fayl | Nima |
| --- | --- |
| `stores.csv` | 15 do'kon (uz/ru/en shahar, reyting, marketplace belgisi) |
| `products.csv` | 420 tovar: `family_id` (bir xil tovar), kategoriya, uz/ru/en nom va qadoq, brend, sifat |
| `offers.csv` | 2 219 taklif: joriy narx, eski narx, reyting, qoldiq, «savatda», rassrochka |
| `price_history.csv` | 135 359 qator: har taklif × 61 nuqta (30 kun, 12 soatlik qadam) |
| `stock_history.csv` | qoldiq va «savatda» tarixi (72 soat, 4 soatlik qadam) |
| `violations.csv` | 204 buzilish: tur, FACT/SIGNAL, do'kon, tovar, dalil (`evidence_json`), tavsiya |
| `notices.csv`, `commission_history.csv` | xabarnomalar va komissiya tarixi |
| `ground_truth.csv` | javoblar varag'i: **faqat sifatni o'lchash uchun**, detektorga kirish sifatida berma |
| `schema.sql`, `import.sh` | PostgreSQL uchun jadvallar va import skripti |
| `fairprice.sqlite` | tayyor SQLite fayl (10 MB), hech narsa o'rnatmasdan ochiladi |

Hamma narsa **sintetik**: platformada ham «DEMO MA'LUMOT — sintetik» yozuvi tursin.

## 3. Eng oson yo'l: SQLite (2 daqiqa)

Postgres kerak emas. `fairprice.sqlite` ni ochsang bo'ldi:

```bash
sqlite3 export/fairprice.sqlite "select kind, count(*) from violations group by kind order by 2 desc;"
```

Python/pandas:

```python
import sqlite3, pandas as pd
con = sqlite3.connect("export/fairprice.sqlite")
offers = pd.read_sql("select * from offers", con)
viol = pd.read_sql("select * from violations", con)
```

Platformang SQLite ishlatsa — shu faylni o'z loyihangga ko'chir va tamom.

## 4. PostgreSQL ga import (agar platformang Postgres ishlatsa)

**Faqat o'z kompyuteringdagi TEST bazaga.** Skript nomi `_test` bilan tugamagan bazaga yozishni rad etadi.

1. Test baza (Docker):
   ```bash
   docker run --name fairprice-test-db -e POSTGRES_PASSWORD=test -e POSTGRES_DB=fairprice_test -p 55432:5432 -d postgres:16
   ```
2. Import:
   ```bash
   cd export
   DATABASE_URL=postgresql://postgres:test@localhost:55432/fairprice_test bash import.sh
   ```
   Oxirida jadvallar soni chiqadi: `products 420`, `offers 2219`, `price_history 135359`, `violations 204`.
3. Tekshir:
   ```sql
   SELECT kind, severity, count(*) FROM fairprice.violations GROUP BY 1,2 ORDER BY 3 DESC;
   ```
4. Tugagach test bazani o'chirish: `docker rm -f fairprice-test-db` (faqat o'z test konteyneringni).

Jadvallar alohida `fairprice` sxemasida, shuning uchun platformangning o'z jadvallari bilan aralashmaydi. `schema.sql` faqat `fairprice` sxemasini o'chirib qayta yaratadi.

> Eslatma: Postgres importi (`schema.sql` + `\copy`) bu yerda sinalmagan (Postgres yo'q edi). CSV tuzilishi, SQLite va `import.sh` xavfsizlik to'sig'i sinalgan. Xato chiqsa shu xabarni yuboring.

## 5. O'z jadvallaringga moslash (mapping)

Platformangning o'z sxemasi bo'lsa, `INSERT ... SELECT` bilan ko'chir. Misol:

```sql
INSERT INTO my_platform.violations (code, level, store, product, text_uz, evidence)
SELECT kind, severity, store_id, product_id, summary_uz, evidence_json FROM fairprice.violations;
```

Asosiy bog'lanishlar: `offers.product_id → products.id`, `offers.store_id → stores.id`, `price_history.offer_id → offers.offer_id`, `violations.(store_id, product_id)` → taklif (`offer_id = product_id|store_id`).

## 6. Narx tarixi haqida

`price_history.ts` — 12 soatlik qadam, 61 nuqta (30 kun). Oxirgi nuqta = `offers.price`. Aksiya bor takliflarda `old_price` faqat joriy snapshotda (tarixda yo'q). Bu o'zgarmaydi: tarix barqaror.

## 7. Qilma

- Azure serverga, ishchi bazaga import qilma, dump tiklama.
- `ground_truth.csv` ni detektor kirishiga berma.
- Real raqam o'ylab topma: faqat shu bazadan.
- Natijani «real aniqlik» deb ko'rsatma: bu sintetik baza, qoidabuzarliklar ataylab joylangan.

## 8. Qaytarish va hisobot

Hammasi qaytariladi: SQLite faylni o'chirsang yoki `DROP SCHEMA fairprice CASCADE` (faqat test bazada). Tugagach 5 qatorda yoz: qaysi usul (SQLite/Postgres), qancha qator yuklandi, qaysi jadvalga moslading, muammo bo'ldimi.
