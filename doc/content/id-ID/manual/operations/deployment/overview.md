---
title: Ringkasan deployment produksi
metaDescription: "Deploy aplikasi NocoBase 3 secara mandiri di server Anda sendiri: bandingkan Docker dan PM2 (app-installer), siapkan konfigurasi dan penyimpanan produksi, pahami perbedaan deployment pertama dan pembaruan rilis, serta terapkan prinsip verifikasi dan rollback."
---

Setelah aplikasi Anda dibangun dan diuji secara lokal, Anda dapat men-deploy aplikasi tersebut secara mandiri di server Anda sendiri. Aplikasi NocoBase 3 yang telah dibangun bersifat mandiri—tidak bergantung pada mesin pengembangan Anda dan melayani seluruh trafik harian secara langsung dari infrastruktur Anda.

## Memilih metode deployment

NocoBase 3 menyediakan dua metode deployment resmi untuk server tunggal—**Docker** dan **PM2 (`app-installer`)**. Keduanya dapat dijalankan **secara otomatis oleh agen coding lokal** maupun **secara manual melalui perintah**:

| Metode | Cara kerja | Paling cocok untuk | Panduan |
| --- | --- | --- | --- |
| **Docker** | Membangun image produksi dan menjalankannya dengan Docker Compose dengan mount konfigurasi dan penyimpanan persisten | Tim yang sudah menggunakan container, image registry, dan isolasi lingkungan yang ketat | [Deploy dengan Docker](docker.md) |
| **PM2 (`app-installer`)** | Mengemas arsip deployment (atau menginstal aplikasi npm yang sudah dipublikasikan) di Linux; `app-installer` mengelola rilis, backup, dan PM2 | Tim yang menjalankan proses Node.js langsung di server Linux tanpa container | [Deploy dengan PM2 (app-installer)](pm2.md) |

Metode mana pun yang Anda pilih, selalu tempatkan domain, HTTPS, dan reverse proxy di depan setiap deployment publik (lihat [Konfigurasi reverse proxy dan HTTPS](reverse-proxy.md)). Untuk penskalaan horizontal di beberapa server atau Kubernetes, lanjutkan ke [Deployment klaster](../cluster/overview.md).

## Sebelum melakukan deployment

Pastikan empat hal mendasar berikut sebelum masuk ke produksi:

- **Kode sumber dapat dibangun dan lolos pengujian**: Seluruh pengujian lulus, `pnpm-lock.yaml` sudah di-commit, dan target build (seperti `linux-x64` atau `linux-arm64`) sesuai dengan arsitektur server Anda. Untuk PostgreSQL, MySQL, atau basis data non-SQLite lainnya, instal driver yang sesuai pada `dependencies` produksi sebelum membangun aplikasi.
- **Rencana server dan titik masuk**: Tentukan direktori deployment, port layanan, path mount (default `/main`), serta public origin (`app.publicOrigin`). Siapkan domain, sertifikat TLS, dan reverse proxy sebelum membuka akses publik.
- **Konfigurasi dan kunci produksi terpisah**: Inisialisasi `config.yml` tersendiri di server, lindungi `secrets.keys` yang dihasilkan, dan jangan pernah meng-commit berkas yang berisi secret ke Git (lihat [Konfigurasi aplikasi](../configuration.md)).
- **Penyimpanan persisten dan backup**: Pastikan lokasi basis data dan berkas unggahan (atau object storage) sudah jelas, beserta prosedur backup dan pemulihannya.

> [!IMPORTANT]
> **Artefak build tidak membawa data atau secret pengembangan**: Baik image Docker maupun arsip `dist.tar.gz` tidak menyertakan basis data pengembangan lokal, berkas unggahan, atau kunci pengembangan Anda. Pada basis data baru, migrasi dan seed wajib akan dijalankan otomatis, sedangkan contoh data bisnis, akun uji, atau peran kustom yang dibuat secara manual saat pengembangan tidak akan ikut disalin.

## Deployment pertama vs. menerbitkan rilis baru

Saat merilis pembaruan fitur berikutnya, bangun ulang dan perbarui aplikasi dengan metode deployment yang sama tanpa menginisialisasi ulang konfigurasi maupun basis data:

| Aspek | Deployment pertama | Menerbitkan rilis baru |
| --- | --- | --- |
| **Direktori & konfigurasi** | Siapkan direktori bersih; inisialisasi `config.yml` dan admin awal | Gunakan kembali direktori, `config.yml`, dan `secrets.keys` yang sudah ada; jangan pernah menjalankan `config init` lagi |
| **Basis data & berkas** | Jalankan migrasi dan seed wajib pada basis data baru; pastikan penyimpanan dapat ditulis | Lakukan backup basis data, konfigurasi, dan berkas unggahan terlebih dahulu; pratinjau lalu terapkan migrasi baru |
| **Alur kerja Docker** | Bangun & transfer image → mount `config.yml` dan `storage/` → jalankan Compose | Bangun tag baru → lakukan backup → perbarui tag image di Compose lalu buat ulang container |
| **Alur kerja PM2** | Bangun arsip `--tar` (atau gunakan `--app`) → `app-installer install` → `pm2 startup` | Bangun & unggah arsip baru → jalankan `app-installer upgrade` untuk pratinjau, backup, dan pergantian rilis |

Saat meningkatkan versi framework NocoBase atau dependensi plugin resmi, selesaikan peningkatan dependensi dan pengujian kompatibilitas di kode sumber terlebih dahulu (lihat [Upgrade dan pemeliharaan](../upgrade.md)), lalu lakukan deployment menggunakan alur rilis di atas.

## Prinsip verifikasi dan rollback

- **Jangan hanya mengandalkan health check**: Respons `/main/api/healthz` dengan `ok: true` hanya memastikan proses berjalan. Setelah setiap deployment awal atau pembaruan rilis, verifikasi melalui URL publik yang sebenarnya: **login dan muat ulang sesi, baca/tulis data bisnis utama, izin pengguna biasa, unggah/unduh berkas, serta persistensi data setelah restart atau pembuatan ulang container**.
- **Rollback kode tidak mengembalikan data**: Kembali ke image atau rilis sebelumnya hanya memulihkan kode aplikasi—langkah ini **tidak membatalkan migrasi basis data yang sudah diterapkan maupun mempertahankan penulisan data setelah backup**. Simpan image/arsip sebelumnya, konfigurasi yang sesuai, serta backup basis data dan berkas pada titik waktu yang sama sebelum setiap rilis.

## Dokumentasi terkait

- Deployment berbasis container: [Deploy dengan Docker](docker.md)
- Deployment proses Node.js di Linux: [Deploy dengan PM2 (app-installer)](pm2.md)
- Pengaturan domain, HTTPS, dan proxy WebSocket: [Konfigurasi reverse proxy dan HTTPS](reverse-proxy.md)
- Lapisan konfigurasi, penyimpanan runtime, dan master key: [Konfigurasi aplikasi](../configuration.md)
- Upgrade framework dan penskalaan: [Upgrade dan pemeliharaan](../upgrade.md) dan [Deployment klaster](../cluster/overview.md)
