---
title: Hubungkan Google
description: Buat klien OAuth Google dan otorisasi, pilih properti GA4 dan situs Search Console, lalu sinkronkan data sebelumnya dan aktifkan pembaruan harian.
---

Satu otorisasi Google mencakup GA4 dan Search Console, serta menyediakan data untuk trafik, peristiwa, performa pencarian, dan hasil. NocoReach hanya membaca data dan tidak pernah mengubah pengaturan Google Anda.

![Panel Google, dengan akun yang diotorisasi dan sumber daya yang dipilih](https://static-docs.nocobase.com/v3/apps/reach/en/google.webp)

## Otorisasi

NocoReach menggunakan klien OAuth Google milik Anda sendiri, yang disiapkan administrator satu kali:

1. Buat atau pilih proyek di [Google Cloud](https://console.cloud.google.com/).
2. Aktifkan **Google Analytics Admin API**, **Google Analytics Data API**, dan **Google Search Console API**.
3. Buat klien OAuth bertipe “Aplikasi web”, dan tambahkan alamat callback yang ditampilkan NocoReach ke “URI pengalihan yang diotorisasi”.
4. Di “Audiens”, publikasikan aplikasi ke produksi. Selama masih dalam pengujian, otorisasi kedaluwarsa setiap 7 hari.
5. Buka Google di **Pengaturan › Sumber data**, masukkan ID klien dan rahasia klien, lalu simpan.

Kemudian klik **Otorisasi akun Google**, masuk dengan akun yang dapat mengakses GA4 dan Search Console, dan centang kedua izin di halaman tersebut. Rahasia klien dan otorisasi disimpan dalam bentuk terenkripsi.

## Pilih GA4 dan Search Console

Pilih properti GA4 dan situs Search Console milik situs web proyek ini. Jika yang Anda perlukan tidak ada dalam daftar, periksa akses akun yang diotorisasi di Google.

Untuk Search Console, pilih properti domain bila memungkinkan. Properti ini mencakup seluruh domain, dengan semua subdomain dan protokolnya.

Jika Anda beralih ke properti lain, data sebelumnya tetap disimpan tetapi tidak lagi ditampilkan, dan muncul kembali saat Anda beralih kembali. Karena itu, tugas yang hasilnya sedang dilacak mungkin menampilkan data belum cukup.

## Sinkronisasi

Untuk sinkronisasi pertama, pilih **56 hari terakhir**, agar 28 hari terakhir dapat dibandingkan dengan 28 hari sebelumnya, lalu klik **Sinkronkan sekarang**. Riwayat halaman yang lebih lama terus dibaca di latar belakang. Kemudian pilih **Aktifkan pembaruan harian**, dan NocoReach menyinkronkan setiap hari serta membaca ulang 7 hari terakhir untuk mengambil data yang terlambat diperbarui Google.

Data Search Console biasanya terlambat 2–3 hari, dan dua hari terakhir di GA4 masih dapat berubah.

Jika Google menolak akses atau otorisasi kedaluwarsa, otorisasi lagi di panel yang sama; data yang sudah tersinkron tidak terpengaruh. Jika server memerlukan proxy untuk menjangkau Google, lihat [Proksi dan akses keluar](projects-network-schedules.md#proxy-and-outbound-access).
