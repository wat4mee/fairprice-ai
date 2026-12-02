# Vazifa 8 — tovar rasmlari (Antigravity)

**Kim yuboradi:** Temurbek (rasmlar bilan avval ham u shug'ullangan: PR #16, `frontend/consumer/img/SOURCES.md`).
**Fayllar (faqat shu):** `frontend/consumer/img/*.jpg`, `frontend/consumer/img/SOURCES.md`. Kodga tegma.
**Vaqt:** ~1,5–2 soat (80 rasm, avto-qidiruv bilan).

## Prompt (Antigravity'ga to'liq nusxalang)

Avval `AGENTS.md`, `docs/antigravity/README.md` (umumiy qoidalar) va `frontend/consumer/img/SOURCES.md` ni o'qi.

**Kontekst.** FairPrice demo-platformasida 420 ta sintetik tovar bor, ular 88 ta "asosiy tovar"dan hosil bo'lgan (masalan «Sut «Mehr», 1 l» va «Sut «Navro'z», 1 l» — ikkalasi uchun bitta «Sut» rasmi). Sayt rasmni avtomatik topadi: `frontend/consumer/img/<kalit>.jpg` fayli bor bo'lsa ko'rsatadi, yo'q bo'lsa kulrang zaxira rasm chiqadi. Kodni o'zgartirish **shart emas**.

**Vazifa.** Quyidagi jadvalda holati `KERAK` bo'lgan har bir tovar uchun bitta rasm top va aynan shu fayl nomi bilan saqla (80 ta; `bor` degani allaqachon bor, tegma).

**Rasm talablari:**
1. Litsenziya: erkin foydalanish (Pexels, Unsplash, Pixabay, Wikimedia Commons CC0/CC-BY/CC-BY-SA). Boshqa manbadan olma.
2. **Brendsiz:** logotip, yozuv, narx, qadoqdagi reklama, odam yuzi ko'rinmasin. Tibbiy buyumlarda (dori) qadoqdagi nomi o'qilmaydigan umumiy ko'rinish yoki neytral rasm (tabletka, vitamin, bint); aniq dori nomini ko'rsatma.
3. Kvadrat 600×600, JPG, markazdan kesilgan, har biri ≤ 120 KB.
4. Fon sodda, tovar markazda. Bir xil uslub (yorug', toza).
5. Mos rasm topolmasang — o'sha tovarni **o'tkazib yubor** (zaxira rasm qoladi), o'ylab topma va boshqa tovarning rasmini qo'yma.

**Hujjat.** Har bir yangi rasm uchun `SOURCES.md` ga qator qo'sh: fayl nomi, muallif, manba URL, litsenziya. Jadvalning boshidagi 10 ta eski yozuvga tegma.

**Tekshiruv.** Oxirida: `ls frontend/consumer/img/*.jpg | wc -l`; har fayl 600×600 ekanini tekshir; `pytest -q` o'tsin (kodga tegmaganing uchun o'zgarmasligi kerak).

**Qoidalar.** Branch: `ag/product-images`. Commit kichik (har 10–15 rasmdan keyin). PR'ni ochma — Muhammadshahzod ochadi. Tugagach 5 qatorda: nechta rasm qo'yildi, qaysilari o'tkazib yuborildi (sababi bilan), eng katta fayl hajmi.

## Tovarlar (kalit = fayl nomi)

| № | Kalit (fayl nomi) | Tovar | Kategoriya | Holat |
| --- | --- | --- | --- | --- |
| 1 | `guruch.jpg` | Guruch | food / Don mahsulotlari | bor |
| 2 | `un.jpg` | Un | food / Don mahsulotlari | bor |
| 3 | `makaron.jpg` | Makaron | food / Don mahsulotlari | bor |
| 4 | `grechka.jpg` | Grechka | food / Don mahsulotlari | KERAK |
| 5 | `kungaboqar-yogi.jpg` | Kungaboqar yog'i | food / Yog' va moylar | bor (`yog.jpg`) |
| 6 | `zaytun-yogi.jpg` | Zaytun yog'i | food / Yog' va moylar | KERAK |
| 7 | `sariyog.jpg` | Sariyog' | food / Yog' va moylar | KERAK |
| 8 | `sut.jpg` | Sut | food / Sut mahsulotlari | bor |
| 9 | `qatiq.jpg` | Qatiq | food / Sut mahsulotlari | KERAK |
| 10 | `smetana.jpg` | Smetana | food / Sut mahsulotlari | KERAK |
| 11 | `tvorog.jpg` | Tvorog | food / Sut mahsulotlari | KERAK |
| 12 | `pishloq.jpg` | Pishloq | food / Sut mahsulotlari | KERAK |
| 13 | `tovuq-goshti.jpg` | Tovuq go'shti | food / Go'sht mahsulotlari | KERAK |
| 14 | `mol-goshti.jpg` | Mol go'shti | food / Go'sht mahsulotlari | KERAK |
| 15 | `kolbasa.jpg` | Kolbasa | food / Go'sht mahsulotlari | KERAK |
| 16 | `sosiska.jpg` | Sosiska | food / Go'sht mahsulotlari | KERAK |
| 17 | `pechenye.jpg` | Pechenye | food / Qandolat mahsulotlari | KERAK |
| 18 | `shokolad.jpg` | Shokolad | food / Qandolat mahsulotlari | KERAK |
| 19 | `konfet.jpg` | Konfet | food / Qandolat mahsulotlari | KERAK |
| 20 | `vafli.jpg` | Vafli | food / Qandolat mahsulotlari | KERAK |
| 21 | `qora-choy.jpg` | Qora choy | food / Ichimliklar | bor (`choy.jpg`) |
| 22 | `qahva.jpg` | Qahva | food / Ichimliklar | KERAK |
| 23 | `sharbat.jpg` | Sharbat | food / Ichimliklar | KERAK |
| 24 | `mineral-suv.jpg` | Mineral suv | food / Ichimliklar | KERAK |
| 25 | `gazli-ichimlik.jpg` | Gazli ichimlik | food / Ichimliklar | KERAK |
| 26 | `yongoq.jpg` | Yong'oq | food / Quruq mevalar | KERAK |
| 27 | `mayiz.jpg` | Mayiz | food / Quruq mevalar | KERAK |
| 28 | `asal.jpg` | Asal | food / Quruq mevalar | KERAK |
| 29 | `shakar.jpg` | Shakar | food / Shakar, tuz va tuxum | bor |
| 30 | `tuz.jpg` | Tuz | food / Shakar, tuz va tuxum | KERAK |
| 31 | `tuxum.jpg` | Tuxum | food / Shakar, tuz va tuxum | bor |
| 32 | `smartfon.jpg` | Smartfon | electronics / Telefonlar | KERAK |
| 33 | `smartfon-pro.jpg` | Smartfon Pro | electronics / Telefonlar | KERAK |
| 34 | `noutbuk.jpg` | Noutbuk | electronics / Kompyuterlar | KERAK |
| 35 | `planshet.jpg` | Planshet | electronics / Kompyuterlar | KERAK |
| 36 | `monitor.jpg` | Monitor | electronics / Kompyuterlar | KERAK |
| 37 | `printer.jpg` | Printer | electronics / Kompyuterlar | KERAK |
| 38 | `wi-fi-router.jpg` | Wi-Fi router | electronics / Kompyuterlar | KERAK |
| 39 | `televizor.jpg` | Televizor | electronics / Televizor va audio | KERAK |
| 40 | `soundbar.jpg` | Soundbar | electronics / Televizor va audio | KERAK |
| 41 | `simsiz-quloqchin.jpg` | Simsiz quloqchin | electronics / Televizor va audio | KERAK |
| 42 | `bluetooth-kolonka.jpg` | Bluetooth kolonka | electronics / Televizor va audio | KERAK |
| 43 | `smart-soat.jpg` | Smart-soat | electronics / Aksessuarlar | KERAK |
| 44 | `powerbank.jpg` | Powerbank | electronics / Aksessuarlar | KERAK |
| 45 | `muzlatkich.jpg` | Muzlatkich | electronics / Maishiy texnika | KERAK |
| 46 | `kir-yuvish-mashinasi.jpg` | Kir yuvish mashinasi | electronics / Maishiy texnika | KERAK |
| 47 | `konditsioner.jpg` | Konditsioner | electronics / Maishiy texnika | KERAK |
| 48 | `changyutgich.jpg` | Changyutgich | electronics / Maishiy texnika | KERAK |
| 49 | `mikrotolqinli-pech.jpg` | Mikroto'lqinli pech | electronics / Maishiy texnika | KERAK |
| 50 | `gaz-plita.jpg` | Gaz plita | electronics / Maishiy texnika | KERAK |
| 51 | `isitgich.jpg` | Isitgich | electronics / Maishiy texnika | KERAK |
| 52 | `havo-tozalagich.jpg` | Havo tozalagich | electronics / Maishiy texnika | KERAK |
| 53 | `blender.jpg` | Blender | electronics / Kichik maishiy texnika | KERAK |
| 54 | `elektr-choynak.jpg` | Elektr choynak | electronics / Kichik maishiy texnika | KERAK |
| 55 | `dazmol.jpg` | Dazmol | electronics / Kichik maishiy texnika | KERAK |
| 56 | `fen.jpg` | Fen | electronics / Kichik maishiy texnika | KERAK |
| 57 | `multivarka.jpg` | Multivarka | electronics / Kichik maishiy texnika | KERAK |
| 58 | `qahva-mashinasi.jpg` | Qahva mashinasi | electronics / Kichik maishiy texnika | KERAK |
| 59 | `gosht-maydalagich.jpg` | Go'sht maydalagich | electronics / Kichik maishiy texnika | KERAK |
| 60 | `mikser.jpg` | Mikser | electronics / Kichik maishiy texnika | KERAK |
| 61 | `toster.jpg` | Toster | electronics / Kichik maishiy texnika | KERAK |
| 62 | `yogurt-tayyorlagich.jpg` | Yogurt tayyorlagich | electronics / Kichik maishiy texnika | KERAK |
| 63 | `paratsetamol-500-mg.jpg` | Paratsetamol 500 mg | medicine / Og'riq va isitma | KERAK |
| 64 | `ibuprofen-200-mg.jpg` | Ibuprofen 200 mg | medicine / Og'riq va isitma | KERAK |
| 65 | `diklofenak-gel.jpg` | Diklofenak gel | medicine / Og'riq va isitma | KERAK |
| 66 | `drotaverin-40-mg.jpg` | Drotaverin 40 mg | medicine / Og'riq va isitma | KERAK |
| 67 | `loratadin-10-mg.jpg` | Loratadin 10 mg | medicine / Allergiya | KERAK |
| 68 | `setirizin-10-mg.jpg` | Setirizin 10 mg | medicine / Allergiya | KERAK |
| 69 | `omeprazol-20-mg.jpg` | Omeprazol 20 mg | medicine / Oshqozon-ichak | KERAK |
| 70 | `aktivlangan-komir.jpg` | Aktivlangan ko'mir | medicine / Oshqozon-ichak | KERAK |
| 71 | `probiotik.jpg` | Probiotik | medicine / Oshqozon-ichak | KERAK |
| 72 | `regidratatsiya-kukuni.jpg` | Regidratatsiya kukuni | medicine / Oshqozon-ichak | KERAK |
| 73 | `vitamin-c.jpg` | Vitamin C | medicine / Vitaminlar | KERAK |
| 74 | `vitamin-d3.jpg` | Vitamin D3 | medicine / Vitaminlar | KERAK |
| 75 | `magniy-b6.jpg` | Magniy B6 | medicine / Vitaminlar | KERAK |
| 76 | `multivitamin.jpg` | Multivitamin | medicine / Vitaminlar | KERAK |
| 77 | `kaltsiy.jpg` | Kaltsiy | medicine / Vitaminlar | KERAK |
| 78 | `omega-3.jpg` | Omega-3 | medicine / Vitaminlar | KERAK |
| 79 | `tomoq-pastilkalari.jpg` | Tomoq pastilkalari | medicine / Shamollash | KERAK |
| 80 | `burun-spreyi-dengiz-suvi.jpg` | Burun spreyi (dengiz suvi) | medicine / Shamollash | KERAK |
| 81 | `yotal-siropi-osimlik.jpg` | Yo'tal siropi (o'simlik) | medicine / Shamollash | KERAK |
| 82 | `antiseptik-eritma.jpg` | Antiseptik eritma | medicine / Tashqi vositalar | KERAK |
| 83 | `quyoshdan-himoya-kremi.jpg` | Quyoshdan himoya kremi | medicine / Tashqi vositalar | KERAK |
| 84 | `plaster.jpg` | Plaster | medicine / Tibbiy buyumlar | KERAK |
| 85 | `steril-bint.jpg` | Steril bint | medicine / Tibbiy buyumlar | KERAK |
| 86 | `elektron-termometr.jpg` | Elektron termometr | medicine / Tibbiy buyumlar | KERAK |
| 87 | `tibbiy-niqob.jpg` | Tibbiy niqob | medicine / Tibbiy buyumlar | KERAK |
| 88 | `qon-bosimi-olchagich.jpg` | Qon bosimi o'lchagich | medicine / Tibbiy buyumlar | KERAK |

Eslatma: `kartoshka.jpg` va `non.jpg` eski fayllar, yangi katalogda bunday tovar yo'q — ularga tegma.
