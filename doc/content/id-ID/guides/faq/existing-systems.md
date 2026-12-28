---
title: "Bagaimana cara mengintegrasikan sistem Java, Spring Boot, atau sistem bisnis lain yang sudah ada?"
deprecated: true
---

Pertahankan sistem yang sudah ada dan buat aplikasi Core memanggil API-nya untuk menambahkan halaman bisnis atau fitur baru. Misalnya, Spring Boot dapat tetap mengelola layanan kualitas dan peralatan, sementara aplikasi NocoBase menampilkan data, mengirimkan operasi, dan menggabungkan interaksi pengguna. Lihat [Layanan sisi server](../../core/developing-apps/server-business-services.md) untuk mengetahui tempat mengimplementasikan integrasi.

Utamakan penggunaan API milik layanan asli untuk operasi tulis yang dikelolanya guna menjaga validasi, transaksi, dan proses bisnisnya. Tetapkan pemetaan akun, izin, percobaan ulang, serta penanganan pengiriman ganda lintas sistem. Transaksi basis data NocoBase lokal tidak dapat secara otomatis mencakup panggilan ke layanan jarak jauh.

Untuk akses langsung ke basis data yang sudah ada, gunakan koneksi dengan `schemaManagement: 'external'` agar sistem asli tetap memegang kendali atas skema. `external` tidak berarti hanya-baca: kredensial basis data dan izin aplikasi tetap menentukan hak aksesnya. Lihat [Hubungkan basis data yang sudah ada](../../core/developing-apps/existing-databases.md).

Platform identitas yang sudah ada dapat diintegrasikan melalui mekanisme ekstensi [autentikasi](../../core/using-plugins/authentication/sign-in.md) dengan mengimplementasikan login dan pemetaan akun sesuai protokolnya. Identitas bersama tidak otomatis menyinkronkan izin bisnis; tentukan batas otorisasi di kedua sisi.
