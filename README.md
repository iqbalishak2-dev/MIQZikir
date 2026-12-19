# Zikirku

Kaunter zikir harian (PWA) — https://iqbalishak2-dev.github.io/MIQZikir/

## Ciri
- Kaunter zikir dengan target harian, kelebihan dan sumber hadis
- Set amalan: Pagi & petang, Selepas solat, Sebelum tidur
- Doa pilihan mengikut kategori, halaman Hajat & Syukur
- Al-Quran (teks Simple & Uthmani, terjemahan Melayu, mod muka surat 604) — lihat `quran/SUMBER.md`
- Sejarah bulanan, peringatan, backup/pulih fail JSON
- Boleh guna offline (service worker)

## Data & sync
- Data disimpan dalam peranti (localStorage).
- Pilihan: log masuk (emel + kata laluan) untuk sync antara fon dan tablet melalui Firebase (Firestore, dokumen `users/{uid}`).
- Gabungan data dua peranti: kiraan ikut perubahan terbaru (termasuk batal dan set semula); rekod bacaan Quran dan set selesai dicantum; tetapan ikut salinan terbaru.
- Jika kiraan zikir yang sama ditambah di dua peranti ketika offline, hanya kiraan yang terakhir diubah disimpan (tidak dijumlahkan).

## Fail
- `index.html` — keseluruhan app (HTML, CSS, JS)
- `sw.js` — cache offline (naikkan nombor `CACHE` setiap kali kemas kini)
- `quran/` — data surah, `index.json`, `nav.json`
- `assets/` — ikon, gambar, font Noto Naskh Arabic (OFL)
