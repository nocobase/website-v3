---
title: Membuat aplikasi
metaDescription: "Minta agen membuat aplikasi NocoBase dengan SQLite di direktori kosong, masuk ke aplikasi, kenali AGENTS.md, aturan, skills, dan App foundation bawaannya, lalu buat commit Git pertama."
---

Halaman ini membuat aplikasi ITAM `itam-lite`. Setiap halaman berikutnya akan terus mengembangkan aplikasi di atas proyek ini.

## 1. Pasang skill untuk membuat aplikasi

```bash
npx skills@latest add nocobase/skills-v3 --skill nocobase-create-app -g
```

Pilih alat coding yang Anda gunakan saat diminta. Skill ini hanya berfungsi untuk membuat aplikasi; setelah aplikasi terbentuk, development skills yang disertakan di dalam aplikasi akan mengambil alih.

## 2. Minta agen membuat aplikasi

Buat direktori kosong `itam-lite` lalu mulai sesi agen coding di dalamnya:

```prompt
Buat aplikasi NocoBase 3 di direktori saat ini menggunakan SQLite sebagai basis data. Setelah berjalan, beri tahu saya URL dan akun untuk masuk.
```

Agen akan memeriksa versi Node.js dan pnpm, membuat proyek, memasang dependensi, menghasilkan konfigurasi, lalu menjalankan aplikasi dan memberikan URL (misalnya `http://127.0.0.1:13000/main/`) beserta akunnya. Untuk membuat aplikasi secara manual, atau jika Anda menemui kendala, lihat [Membuat aplikasi](../getting-started/develop-your-first-app.md#create-and-start-the-application) di dokumentasi Core.

Masuk dengan `nocobase` / `admin123` dan Anda akan melihat halaman beranda.

![Halaman beranda setelah masuk](https://static-docs.nocobase.com/20261030-itam-lite-create-app-home.webp)

## 3. Empat hal dalam proyek

| Lokasi | Fungsinya | Dikelola oleh |
| --- | --- | --- |
| `AGENTS.md` | Aturan dan indeks yang dibaca agen sebelum memulai pekerjaan apa pun: di mana kode diletakkan dan kapabilitas mana yang langsung digunakan dari plugin | Manusia dan agen; jaga agar tetap ringkas |
| `.agents/rules/` | Konvensi khusus aplikasi ini, seperti aturan bisnis dan penamaan | Manusia dan agen; di-commit bersama kode |
| `.agents/skills/` | Development skills yang disinkronkan dari dependensi, sesuai dengan versi yang terpasang | Disinkronkan otomatis; jangan diedit secara manual |
| App foundation | Halaman **System settings › App foundation**, yang mencantumkan kapabilitas Core yang digunakan aplikasi | NocoBase |

Buka **App foundation** sekarang dan Anda akan melihat berbagai kapabilitas seperti pemodelan data, pengguna dan organisasi, izin, notifikasi, serta alur kerja dan persetujuan. Ketika Anda membangun daftar perangkat, permintaan perangkat dan persetujuan, serta peran dan izin pada langkah berikutnya, agen langsung memakainya tanpa menulis ulang dari nol.

![App foundation](https://static-docs.nocobase.com/20261030-itam-lite-create-app-foundation.webp)

## 4. Commit pertama

```prompt
Inisialisasi repositori Git dan buat commit pertama.
```

`config.yml` (yang menyimpan rahasia), basis data SQLite, `node_modules/`, dan `.agents/skills/` sudah dikecualikan oleh `.gitignore`. Mulai dari sini, agen melakukan commit setelah setiap langkah.

**Selesai jika**: Anda melihat halaman beranda setelah masuk sebagai administrator, dan `git log` menampilkan commit pertama.
