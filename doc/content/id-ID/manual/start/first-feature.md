---
title: Bangun fitur bisnis pertama Anda
metaDescription: "Deskripsikan modul Pesanan Penjualan dalam bahasa sehari-hari kepada agen coding Anda, lalu verifikasi UI, skema basis data, izin peran, dan notifikasi pada aplikasi yang berjalan."
---

Setelah aplikasi Anda berjalan, buka agen coding di direktori proyek lalu deskripsikan fitur pertama Anda dalam bahasa bisnis sehari-hari. Panduan berikut menggunakan **Pesanan Penjualan** untuk menunjukkan alur lengkap dari permintaan hingga verifikasi.

## Meminta dan membangun fitur

### Deskripsikan aturan bisnis dan tinjau rencananya

Fokus pada **siapa yang memakai fitur ini, data apa yang dicatat, serta izin atau notifikasi apa yang berlaku**. Anda tidak perlu menyebutkan nama tabel basis data, path API, atau plugin bawaan. Minta agen menyusun rencana terlebih dahulu:

```prompt
Bangun fitur Pesanan Penjualan:
- Setiap pesanan mencatat nomor pesanan, pelanggan, nilai pesanan, persentase diskon, status (Draf, Dalam persetujuan, Disetujui, Dikirim, Selesai), tenaga penjualan, cabang, dan tanggal pesanan.
- Sediakan tab status, pencarian berdasarkan nomor pesanan atau pelanggan, serta filter berdasarkan cabang.
- Tenaga penjualan dapat membuat pesanan dan hanya bisa melihat atau menyunting pesanannya sendiri; manajer penjualan dapat melihat semua pesanan dan menyetujuinya (tandai tindakan persetujuan sebagai sensitif).
- Ketika keputusan persetujuan dibuat, kirim notifikasi dalam aplikasi ke tenaga penjualan terkait.

Bagikan rencana desainnya terlebih dahulu dan tunggu konfirmasi saya sebelum menulis kode.
```

### Biarkan agen coding mengimplementasikannya

Periksa kolom yang diusulkan, cakupan peran, dan pengaman tindakan sensitif, lalu berikan konfirmasi. Agen akan membaca `AGENTS.md` dan Skills proyek untuk menghasilkan migrasi, API, halaman UI, aturan izin, integrasi notifikasi, dan pengujian—secara otomatis memanfaatkan kerangka aplikasi, autentikasi, otorisasi, dan kotak masuk bawaan NocoBase.

## Verifikasi di aplikasi yang berjalan

Selalu lakukan verifikasi langsung di peramban, jangan hanya mengandalkan ringkasan dari agen:

### Periksa halaman bisnis dan skema basis data

1. Muat ulang aplikasi lalu buka **Orders** dari menu kiri. Pastikan tabel, tab status, pencarian, filter cabang, dan alur **New order** berfungsi dengan baik.

![Halaman Orders yang terpasang di menu utama lengkap dengan tab status, pencarian, filter cabang, dan tombol New order](https://static-docs.nocobase.com/v3/manual/start/first-feature-orders-v2.webp)

2. Buka **System settings › Database**, pilih tabel `orders`, lalu pastikan kunci utama, keunikan nomor pesanan, nilai bawaan (`draft`, `0`), dan tipe kolomnya sesuai dengan rencana.

![Memeriksa definisi logis tabel orders, kunci utama, indeks unik, dan nilai bawaan di penjelajah Database](https://static-docs.nocobase.com/v3/manual/start/first-feature-db-v2.webp)

### Periksa peran dan cakupan data tingkat baris

Buka **System settings › Roles & permissions** lalu pilih peran tenaga penjualan (`sales_rep`):

- Di tab **Page access**, pastikan **Orders** diizinkan dan pengaturan admin tetap nonaktif.
- Di tab **Business operations**, pastikan **Orders › View** dibatasi ke **Records I Own**, **Edit** mengikuti **Same as view**, dan **Approve** ditandai **Sensitive** serta tidak dicentang.

![Memverifikasi operasi Orders dan cakupan Records I Own untuk peran sales_rep pada tab Business operations](https://static-docs.nocobase.com/v3/manual/start/first-feature-roles-v2.webp)

Masuk menggunakan akun tenaga penjualan sungguhan untuk memastikan **System settings** tersembunyi, hanya pesanan miliknya sendiri yang tampil, serta ia tidak dapat menyetujui maupun membuka pesanan milik orang lain.

### Pastikan notifikasi bawaan berjalan

Buka **System settings › Notifications › Notification templates** untuk memastikan templat pemberitahuan baru sudah terdaftar secara otomatis. Picu keputusan persetujuan, lalu masuk sebagai tenaga penjualan dan periksa **Inbox** di bilah atas untuk memastikan pesan masuk lengkap dengan tautan yang berfungsi.

## Langkah berikutnya

- Pelajari cara beriterasi dengan prototipe HTML, umpan balik konkret, dan tinjauan lintas model: [Pengembangan berkelanjutan dan kolaborasi](../agent/workflow.md)
- Lihat cara memverifikasi pemanfaatan fitur bawaan dan menyesuaikan halaman standar secara lokal: [Menggunakan ulang dan menyesuaikan kapabilitas bawaan](../agent/built-in-capabilities.md)
- Siapkan templat prompt yang dapat dipakai ulang: [Prompt umum](../agent/prompts.md)
