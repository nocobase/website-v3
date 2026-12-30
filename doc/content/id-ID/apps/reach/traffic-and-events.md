---
title: Trafik dan peristiwa
description: Bedakan pengunjung nyata dari bot, lihat dari mana kunjungan berasal dan di mana mereka mendarat, kelompokkan peristiwa GA4 ke dalam tingkat, serta baca corong konversi dan atribusi peristiwa.
---

Halaman Trafik dan Peristiwa mengolah data GA4 untuk menjawab dua pertanyaan: dari mana pengunjung nyata berasal dan apa yang mereka lihat, serta tindakan berharga apa yang mereka lakukan. Kedua halaman memerlukan [koneksi Google](google.md) terlebih dahulu.

## Trafik mana yang dihitung

Kunjungan situs web sering memuat bot dan sesi yang tidak wajar. NocoReach mengenalinya dari sumber, lama kunjungan, perangkat, dan ciri lainnya. Ganti tampilan di bagian atas halaman:

- **Real visitors** (pengunjung nyata): tanpa bot dan sesi tidak wajar yang dikenali; gunakan untuk menilai kondisi bisnis;
- **Bots & anomalies** (bot dan anomali): hanya bagian yang dikeluarkan, untuk melihat asalnya;
- **All traffic** (semua trafik): angka asli GA4, untuk dicocokkan dengan GA4.

Pengenalan ini merupakan perkiraan dan tidak mungkin tepat untuk setiap sesi. GA4 masih memproses dua hari terakhir, jadi angkanya dapat berubah.

## Sumber dan halaman landing

**Trafik** merinci kunjungan menurut kanal, sumber, negara/wilayah, dan perangkat, serta mencantumkan halaman pertama yang didatangi pengunjung. Setiap angka dibandingkan dengan periode sebelumnya yang sama panjang, dan Anda dapat mengubah rentang waktu di bagian atas.

Kunjungan dari asisten AI seperti ChatGPT dan Perplexity memiliki analisis tersendiri di [Pencarian AI](ai-search.md#ai-traffic).

## Tingkat peristiwa

GA4 mencatat banyak peristiwa, dan sebagian besar tidak banyak menggambarkan minat. NocoReach mengelompokkannya ke dalam empat tingkat berdasarkan nama, dan mencantumkan masalah secara terpisah:

| Tingkat | Artinya | Contoh |
| --- | --- | --- |
| **L1 Deep attention** (perhatian mendalam) | Membaca atau menonton konten dengan saksama | Menyelesaikan artikel, mencari di situs |
| **L2 Active evaluation** (evaluasi aktif) | Menilai apakah produk cocok | Melihat harga, membuka demo |
| **L3 Hands-on adoption** (mulai memakai) | Mulai menggunakan produk | Menyalin perintah instalasi, mengunduh |
| **L4 Commercial conversion** (konversi komersial) | Meninggalkan kontak atau mendaftar | Mengirim formulir, memulai uji coba |
| **Friction & errors** (hambatan dan kesalahan) | Mengalami masalah | Kesalahan, halaman tidak ditemukan |

Jika pengelompokan otomatis tidak sesuai dengan bisnis Anda, klik **Configure events** untuk mengubah nama tampilan peristiwa, tingkatnya, dan langkah corong. **GA4 setup** menunjukkan hal yang perlu diperhatikan di GA4, misalnya peristiwa otomatis yang keliru ditandai sebagai peristiwa utama.

## Corong konversi

Corong menunjukkan berapa banyak sesi yang mencapai setiap tingkat secara berurutan dan berapa persentasenya. Setiap sesi dihitung satu kali. Ada dua cara menghitung:

- **Tier coverage** (per tingkat): sesi dihitung untuk suatu tingkat jika ada peristiwa tingkat itu di dalamnya;
- **Sequential** (berurutan): sesi hanya dihitung jika menyelesaikan langkah corong secara berurutan.

## Atribusi peristiwa

Klik sebuah peristiwa untuk melihat kunjungan mana yang menghasilkannya:

- **Channels** dan **Sources & AI**: dari mana pengunjung berasal;
- **Landing pages**: halaman tempat mereka masuk ke situs web;
- **Pages**: halaman tempat peristiwa terjadi;
- **Parameters**: rincian menurut parameter peristiwa, misalnya file mana yang diunduh. Anda perlu membuat dimensi kustom untuk parameter itu di GA4 terlebih dahulu.
