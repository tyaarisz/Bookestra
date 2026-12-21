# MyBookestra

Komuniti dan kedai buku eksklusif untuk penulis, pembaca dan penerbit Malaysia (oleh Bookestra).

- **Bahagian depan:** Vite + React (folder `src/`)
- **Database, log masuk, storan:** Supabase (projek "Bookestra", Singapura)
- **Hos:** Netlify (tetapan dalam `netlify.toml`)

## Jalankan di komputer (pilihan)
1. Pasang Node.js 20 atau lebih baharu.
2. Dalam folder ini: `npm install` kemudian `npm run dev`.
3. Buka alamat yang dipaparkan (biasanya http://localhost:5173).

## Struktur
- `src/pages/` — setiap halaman (Suapan, Post, Profil, Notifikasi, Teroka, Kedai, Buku, Mohon jual, Admin, Karya (Rak & Tulis), Cerita, Baca, Studio, Editor bab, Daftar/Log masuk…)
- `src/components/` — komponen dikongsi (kad post, ikon, navigasi)
- `src/lib/` — sambungan Supabase, log masuk, fungsi bantu
- `src/styles.css` — semua gaya dan warna jenama

Kunci dalam `src/lib/supabase.js` ialah kunci *publishable* (selamat untuk laman awam).
Jangan sekali-kali letak kunci `secret` / `service_role` dalam kod ini.
