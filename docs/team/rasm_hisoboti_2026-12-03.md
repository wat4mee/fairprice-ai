# Yetishmayotgan tovar rasmlari: urinish natijasi

2026-12-03, Toshkent vaqti. Branch: `cx/images`, asos: `origin/main` (`7a74fcf`).

**0 ta rasm yaratildi, 101 tasi qoldi.** Gemini birinchi rasm so‘roviga `HTTP 429` qaytardi (05:44). Limitni chetlab o‘tmaslik haqidagi topshiriqqa muvofiq generatsiya to‘xtatildi. Boshqa kalit yoki model bilan limitni aylanib o‘tishga urinish qilinmadi. Javob kodining o‘zi cheklovning kunlik yoki daqiqalik ekanini aniqlamaydi.

Model `ListModels` orqali mavjudligi tekshirilgan `gemini-3.1-flash-image` edi. So‘rov kvadrat, oq fonli, brendsiz va yozuvsiz mahsulot fotosi uchun yuborildi. Tayyor rasm olinmagani sababli JPEG fayl qo‘shilmadi va `SOURCES.md` ga yaratilmagan rasmlar manbasi yozilmadi. Qo‘shilgan rasmlarning umumiy hajmi: **0 bayt**.

## API va fayllar tekshiruvi

Mahalliy FastAPI `TestClient` orqali `/consumer/search?category=...&limit=100` har bir kategoriya uchun tekshirildi; barcha javoblar `HTTP 200`.

| Kategoriya | Jami mahsulot | `placeholder.svg` qolgan |
| --- | ---: | ---: |
| Oziq-ovqat | 64 | 33 |
| Elektronika | 63 | 35 |
| Tibbiy mahsulotlar | 55 | 33 |
| **Jami** | **182** | **101** |

Qolgan fayllarning to‘liq ro‘yxati: [rasm_royxati.md](rasm_royxati.md). Mavjud rasm papkasidagi barcha fayllarning SHA-256 xeshlari o‘zgarmagan.

## Testlar va davom ettirish

`pytest -q`: **147 passed**, tashqi kutubxonadan 1 ta deprecation ogohlantirishi. Birinchi tekshiruvda lokal inspector build’i yo‘qligi uchun 3 ta test yiqilgan; mavjud koddan e’tiborga olinmaydigan `dist/` build’i yaratilgach barcha testlar o‘tdi. Ilova kodi o‘zgartirilmadi.

Kalitlar faqat git e’tiborga olmaydigan `.env` dan o‘qildi; hisobotga yoki loglarga yozilmadi. Serverga ulanish, deploy, `main` ga push va PR ochish bajarilmadi.

Davom ettirish uchun Gemini loyihasida rasm generatsiyasi limiti mavjud bo‘lishi kerak. Keyingi urinish shu ro‘yxatdagi hali mavjud bo‘lmagan fayllardan boshlanadi.
