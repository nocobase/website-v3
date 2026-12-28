---
title: Rilis & upgrade
metaDescription: "Siklus rilis produk menyeluruh di NocoBase Multi-tenant Platform: unggah versi secara manual atau melalui CI, kelola katalog portal dan paket bundel, uji sebelum rilis, jalankan upgrade batch bertahap, pemulihan otomatis, rollback 30 hari, dan upgrade privat."
minimumEdition: enterprise
---

Manajer produk dan rilis menjalankan satu siklus pengiriman yang utuh di Multi-tenant Platform: **unggah versi aplikasi tenant → kurasi katalog portal dan bundelnya → verifikasi pada tenant uji → rilis ke tenant produksi → upgrade tenant yang ada secara aman dalam batch**.

## Mengunggah dan mengelola versi

Bangun arsip aplikasi tenant di repositorinya sendiri dengan menargetkan OS, arsitektur CPU, dan versi Node.js milik node tujuan (lihat [Mengembangkan aplikasi tenant](tenant-app.md#build-and-pre-release-checks), dan naikkan nomor versi pada setiap perubahan), lalu publikasikan di menu **Apps & versions**:

- **Unggah manual**: Klik **Upload version package**, pilih `dist.tar.gz`, lalu tambahkan catatan rilis—platform membaca nama aplikasi, versi, dan daftar portal yang dideklarasikan secara otomatis.
- **Push otomatis melalui CI**: Buat kunci khusus unggah di **System settings › API keys** (cakupannya dapat dibatasi untuk aplikasi tertentu atau semua aplikasi beserta tanggal kedaluwarsa), klik **Integration guide** untuk menyalin perintah push sesuai URL platform Anda ke pipeline CI, lalu publikasikan build secara otomatis—mengunggah ulang versi yang persis sama tidak akan membuat duplikat.

![Halaman Apps & versions yang memilih aplikasi di bagian atas, memfilter versi All/Testing/Released/Disabled di sisi kiri, serta menampilkan daftar tenant yang memenuhi syarat, portal, changelog, dan kontrol upgrade batch di sisi kanan](https://static-docs.nocobase.com/v3/manual/platform/multi-tenant-versions.webp)

- **Gerbang pengaman Testing → Released**: Versi yang baru diunggah selalu berstatus **Testing**—hanya dapat digunakan untuk menyediakan atau meng-upgrade **tenant uji** dan tidak pernah menyentuh pelanggan produksi. Setelah terverifikasi, klik **Release to production tenants** (Anda juga dapat memakai AI bawaan untuk menyusun catatan rilis bagi pelanggan) agar statusnya berubah menjadi **Released**.
- **Pemeliharaan katalog aplikasi**: Ubah nama tampilan publik, ikon, dan kategori industri aplikasi, atau nonaktifkan aplikasi yang sudah tidak dipakai tanpa mengganggu tenant yang sedang berjalan.

## Katalog portal dan bundel umum

Portal yang dideklarasikan di dalam paket versi yang diunggah akan otomatis mengisi **Portal catalog** dan dikelompokkan menurut aplikasi:

![Portal catalog yang dikelompokkan per aplikasi dengan informasi versi pertama kali portal muncul, jumlah tenant aktif, filter portal eksternal, dan tab Common combinations](https://static-docs.nocobase.com/v3/manual/platform/multi-tenant-portals.webp)

- **Metadata yang tampil ke pelanggan**: Sesuaikan nama tampilan, ikon, dan deskripsi setiap portal, serta pantau versi mana yang pertama kali memperkenalkannya dan berapa banyak tenant yang sedang menggunakannya (admin tenant juga dapat mengganti nama portal secara lokal untuk tim mereka sendiri).
- **Common combinations (bundel komersial)**: Buka tab **Common combinations** untuk menyimpan bundel portal yang sering dijual, batas bawaan pengguna internal/eksternal, dan ketentuan lisensi bawaan (seperti *Starter*, *Growth*, dan *Enterprise*). Tim operasional dapat menerapkan bundel saat menyediakan tenant baru atau melakukan upsell pelanggan; mengubah atau menonaktifkan bundel tidak pernah memengaruhi tenant yang sudah ada.

## Upgrade tenant

Merilis versi baru **tidak pernah** memaksa upgrade otomatis pada pelanggan yang sudah ada—penanggung jawab rilis meluncurkan upgrade sesuai jadwal mereka sendiri (tenant produksi hanya dapat di-upgrade ke versi berstatus Released):

- **Upgrade batch dan rencana bertahap**: Buka **Apps & versions**, pilih versi target, lalu buka tab **Tenants**—pelanggan dikelompokkan otomatis ke dalam **Upgradable, Cannot upgrade yet (beserta alasan pasti dan tautan perbaikannya), In use, dan Private**. Pilih tenant, klik **Upgrade selected tenants**, tinjau **pemeriksaan pra-upgrade** (termasuk penilaian dampak upgrade oleh AI, peringatan portal yang hilang, dan konfirmasi backup eksternal) beserta pemberitahuan pembaruan, lalu mulai peluncuran secara berurutan. Untuk peluncuran multi-gelombang, aktifkan **Staged upgrade plan** (bawaannya menjalankan tenant uji terlebih dahulu, dilanjutkan kelompok canary dari tenant produksi, dan sisanya terakhir—dapat disesuaikan per tenant; konfirmasi untuk menjalankan batch 1, lalu lanjutkan batch berikutnya secara manual atau tutup rencana kapan saja).
- **Upgrade satu tenant**: Jalankan alur upgrade aman yang sama dari tab **Overview** atau **Instance & version** milik tenant tertentu. Menutup panel progres tidak pernah menghentikan eksekusi di latar belakang; seluruh riwayat tersimpan di **Upgrade records**.

![Layar progres upgrade batch tenant yang menampilkan tenant yang berhasil, gagal lalu dipulihkan, sedang berjalan, dan dalam antrean beserta durasi serta tombol AI Diagnose, Retry, dan Rollback](https://static-docs.nocobase.com/v3/manual/platform/multi-tenant-upgrade.webp)

### Backup otomatis, pemulihan, dan rollback 30 hari

- **Tiga langkah per tenant**: Tenant yang di-hosting di platform dengan basis data yang didukung platform (SQLite, PostgreSQL, KingbaseES, atau MySQL pada node lokal maupun jarak jauh) menjalankan **backup otomatis basis data dan berkas → deploy versi baru dan jalankan migrasi → pemeriksaan kesehatan** secara berurutan. Hanya satu tenant tersebut yang berhenti sejenak; seluruh pelanggan lain tetap aktif. (Untuk basis data eksternal lainnya seperti SQL Server, Oracle, Dameng, atau OceanBase, pastikan Anda [mencatat backup eksternal](backups-and-alerts.md#record-external-backups) sebelum melakukan upgrade.)
- **Pemulihan otomatis saat gagal + diagnosis AI**: Jika upgrade atau pemeriksaan kesehatan gagal pada tenant yang di-hosting dengan basis data yang didukung platform, platform akan otomatis memulihkannya dari backup pra-upgrade. Klik **Diagnose** untuk melihat ringkasan AI atas log kegagalan, perbaiki akar masalahnya, lalu klik **Retry** (atau **Retry restore** jika langkah pemulihan ikut gagal).
- **Rollback pasca-upgrade selama 30 hari**: Jika kendala baru muncul setelah upgrade berhasil, mulai **Rollback** dari **Upgrade records** dalam waktu 30 hari (platform akan mencadangkan kondisi saat ini terlebih dahulu dan meminta konfirmasi bahwa data yang ditulis setelah upgrade akan ditimpa).

## Upgrade deployment privat

Platform tidak melakukan upgrade jarak jauh pada deployment privat. Unduh paket upgrade yang sesuai dari tab **Private** atau tab **Delivery & versions** milik tenant, serahkan kepada pelanggan untuk diterapkan setelah melakukan backup, lalu klik **Record delivery** di platform setelah selesai.

## Langkah selanjutnya

- Buka tenant pelanggan, sesuaikan lisensi secara daring, dan kelola siklus hidupnya: [Manajemen tenant](tenants.md)
- Tinjau aturan pengemasan dan disiplin migrasi aplikasi tenant sebelum membangun: [Mengembangkan aplikasi tenant](tenant-app.md)
- Siapkan pencadangan sebelum upgrade dan peringatan kegagalan upgrade: [Cadangan & peringatan](backups-and-alerts.md)
