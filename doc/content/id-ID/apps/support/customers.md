---
title: "Perusahaan dan kontak"
description: "Kelola perusahaan pelanggan, kontak, dan layanan yang dibeli masing-masing perusahaan di NocoSupport, serta cara mencocokkan kontak dengan pengguna di channel chat."
---

NocoSupport ditujukan bagi perusahaan yang melayani pelanggan bisnis: setiap tiket dimiliki oleh sebuah perusahaan dan salah satu kontaknya, dan target tenggat tiket mengikuti layanan yang dibeli perusahaan tersebut. Buka **Customers** di bilah sisi; tab di bagian atas halaman beralih antara **Companies** dan **Contacts**.

## Perusahaan

Data perusahaan mencatat informasi dasar pelanggan: nama lengkap, nama singkat, tipe (langsung, mitra, distributor, atau lainnya), industri, negara atau wilayah, kota dan alamat, situs web, LinkedIn, pendapatan tahunan, jumlah karyawan, deskripsi, penanggung jawab, dan logo.

- **Status**: **Active** atau **Inactive**. Email dari perusahaan yang tidak aktif tidak otomatis menjadi tiket; email tersebut diserahkan kepada staf dukungan untuk ditangani, dan kontaknya tidak dapat masuk ke portal pelanggan.
- **Share tickets**: jika diaktifkan, kontak perusahaan dapat melihat tiket yang dikirim oleh rekan kerja mereka di [portal pelanggan](customer-portal.md), selain tiket milik mereka sendiri.

Setiap baris pada daftar perusahaan menampilkan jumlah tiket terbuka milik perusahaan tersebut, diberi warna sesuai tingkat paling kritis: merah jika ada yang melewati SLA, kuning tua jika ada yang berisiko. Arahkan kursor untuk melihat rincian jumlah tiket yang melewati SLA, berisiko, dan mendesak. Daftar ini juga menampilkan layanan aktif perusahaan, lengkap dengan catatan jika layanan hampir kedaluwarsa atau telah kedaluwarsa.

Halaman detail perusahaan memiliki tab **Contacts**, **Services**, **Tickets**, **Tasks**, dan **Attachments**.

![Halaman perusahaan yang menampilkan daftar tiket perusahaan dan detailnya](https://static-docs.nocobase.com/v3/apps/support/company.webp)

<span id="contacts"></span>
## Kontak

Kontak adalah orang-orang di suatu perusahaan yang menghubungi Anda untuk meminta bantuan: nama, perusahaan, telepon, email, jabatan, penanggung jawab, dan status kepegawaiannya. Setiap perusahaan dapat menetapkan satu kontak sebagai **Primary contact**, yang ditandai ikon bintang di sebelah namanya.

Pada daftar kontak maupun daftar kontak di halaman perusahaan, klik nomor telepon atau alamat email untuk langsung menyalinnya.

Bagian **Channels** pada detail kontak mencantumkan identitas kontak di setiap platform chat. Saat seseorang berbicara di sebuah grup untuk pertama kalinya, sistem mencari kontak dengan nama yang sama di perusahaan tersebut, dan membuat kontak baru jika tidak ditemukan. Jika hasil pencocokan salah, Anda dapat memilih **Let go** untuk melepaskannya, lalu **Match** untuk mencocokkannya dengan kontak yang tepat.

Agar kontak dapat masuk ke [portal pelanggan](customer-portal.md), aktifkan **Portal sign-in** untuk kontak tersebut.

<span id="services-a-company-buys"></span>
## Layanan yang dibeli perusahaan

Di tab **Services** pada detail perusahaan, catat layanan yang dibeli perusahaan: pilih layanan dari [katalog layanan](services-and-sla.md), lalu isi **Start date** dan **End date**.

Status layanan berubah otomatis mengikuti tanggalnya: **Not started**, **Active**, **Expiring soon** (kedaluwarsa dalam 30 hari), dan **Expired**. Dua layanan tidak dapat tumpang tindih pada periode yang sama.

Tiket baru menggunakan layanan aktif perusahaan untuk menentukan SLA-nya; jika tidak ada layanan aktif, tiket menggunakan layanan default. Staf dukungan juga dapat memilih layanan lain untuk tiket tertentu.

Secara default, staf dukungan dapat melihat layanan perusahaan, sementara supervisor dapat menambahkan, mengubah, dan menghapusnya.

## Menghapus data

Supervisor dapat menghapus perusahaan dan kontak; staf dukungan hanya dapat membuat dan menyuntingnya. Untuk perusahaan yang tidak lagi bekerja sama dengan Anda, ubah statusnya menjadi **Inactive** alih-alih menghapusnya agar seluruh tiket dan pesannya tetap tersimpan.
