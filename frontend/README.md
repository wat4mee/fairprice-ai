# Inspektor paneli

Bitta fayl (`index.html`), yig'ish (npm) kerak emas. API uni o'zi beradi:

- API ishlab tursa: `http://127.0.0.1:8000/panel/` (yoki tunnel/deploy manzili + `/panel/`)
- Boshqa API: `index.html?api=https://...`
- Sahna uchun katta shrift: `?demo=1`
- API ishlamasa — ichki demo-keys (iPhone 15 Pro) va tepada «DEMO (mock)».

Ekranlar: KPI (`/stats`), holatlar navbati (`/cases`, FAKT birinchi, filtrlar), holat sahifasi
(`/cases/{id}`: narx grafigi, sabablar A–F, bozor, sotuvchi, Tasdiqlash/Rad etish → `/cases/{id}/review`, PDF),
«Linkni tekshirish» (`POST /check`, 30–60 soniya). Ranglar — `docs/design/README.md`.
