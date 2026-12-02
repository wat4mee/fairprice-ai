# A, B, E, F qatlamlari: ablyatsiya

Bir xil qo'lda belgilangan kartochkalarda hamma qatlamni birga, keyin har birini navbat bilan olib tashlab tekshiramiz.
Har kartochkaga bitta odam tasdiqlagan qaror olinadi; `skip` va faqat AI qo'ygan belgi kiritilmaydi.
`soxta` ijobiy belgi, `FACT` yoki `SIGNAL` ijobiy bashorat; `INFO` ijobiy bashorat emas.
C va D bu jadvalga kirmaydi. E axborot sifatida ishlaydi; indekslar hisoblanadigan bo'lsa, E ni olib tashlash ularni o'zgartirmaydi.
`/metrics` bilan umumiy ko'rsatkich va belgilash hajmini tekshiramiz; u qatlamlar bo'yicha xom natija bermaydi.

| Variant | N | TP | FP | FN | TN | Precision | Recall |
| --- | --- | --- | --- | --- | --- | --- | --- |
| A+B+E+F | — | — | — | — | — | — | — |
| A siz | — | — | — | — | — | — | — |
| B siz | — | — | — | — | — | — | — |
| E siz | — | — | — | — | — | — | — |
| F siz | — | — | — | — | — | — | — |

**Holat:** qo'lda tasdiqlangan eksport olinmagan; kataklardagi chiziq «o'lchanmagan» degani.
2026-12-02 kuni `/metrics?labeler=team` 2 ta qo‘lda belgilangan kartochkani ko‘rsatdi.
Bu agregat qatlamlar hissasini hisoblash uchun yetarli emas; demo yoki AI belgilari bilan to‘ldirmaymiz.
`docs/STATUS.md` dagi 91% / 91% AI belgilagan 100 ta kartochka bo'yicha dastlabki natija, mustaqil odam bahosi emas.
Hisoblash uchun maxfiy ma'lumotsiz JSON: har qatorga `case_id`, `decision` va o'sha tekshiruvning
`reasons` ro'yxati (har sababga `layer`, `severity`). Bu faylni gitga qo'shmang.

```bash
python -m ml.ablation /path/to/human-reviewed.json
```

Jadvalga eksport vaqti, commit, odam tasdiqlagan kartochkalar soni va ziddiyatli belgilarni hal qilish usulini qo'shing.
Maxraj nol bo'lsa, qiymat `null`; o'lcham kichik bo'lsa, raqamni umumlashtirmang.
