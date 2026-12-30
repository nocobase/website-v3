---
title: Proyek, jaringan, dan proses otomatis
description: Kelola situs web yang berbeda dalam proyek terpisah, atur proksi untuk menjangkau layanan eksternal, dan ubah waktu proses otomatis seperti analisis harian.
---

<span id="several-projects"></span>
## Beberapa proyek

Satu proyek mewakili satu situs web atau produk. Masing-masing memiliki sumber data, aturan, peluang, tugas, dan pengetahuan proyeknya sendiri, yang tidak dibagi dengan proyek lain. Klik nama proyek di bagian atas halaman untuk berpindah proyek, atau pilih **Tambah proyek**.

Anggota hanya melihat proyek yang diikutinya. Panduan kerja, skill, layanan model, dan lingkungan eksekusi dipakai bersama oleh semua proyek.

<span id="proxy-and-outbound-access"></span>
## Proksi dan akses keluar

Jika server tidak dapat menjangkau layanan seperti Google atau X secara langsung, klik **Atur proksi** di **Pengaturan › Jaringan**. HTTP, HTTPS, dan SOCKS5 didukung, dengan nama pengguna dan kata sandi opsional. Proksi berlaku untuk semua proyek.

![Halaman Jaringan, dengan pengaturan proksi dan apakah setiap sumber data dapat dijangkau](https://static-docs.nocobase.com/v3/apps/reach/en/network.webp)

Kemudian pilih untuk setiap sumber data apakah akan **Gunakan proksi**, dan klik **Periksa akses** untuk melihat apakah layanannya dapat dijangkau.

Koneksi berikut tidak menggunakan proksi ini:

- model AI: atur jaringan di lingkungan deployment;
- agen di lingkungan eksekusi: memakai jaringan komputer itu sendiri;
- pengumpul Bilibili dan Xiaohongshu: memakai jaringan komputer tempatnya berjalan.

Jika proksi memakai sertifikat yang ditandatangani sendiri, atur variabel lingkungan `NODE_EXTRA_CA_CERTS` ke file sertifikat di server.

<span id="automatic-run-times"></span>
## Waktu proses otomatis

**Pengaturan › Proses otomatis** mencantumkan waktu, eksekusi berikutnya, dan hasil terakhir setiap proses otomatis, seperti analisis harian.

![Halaman Proses otomatis, dengan waktu, eksekusi berikutnya, dan status analisis harian](https://static-docs.nocobase.com/v3/apps/reach/en/schedules.webp)

Dari menu setiap proses, Anda dapat memilih **Ubah waktu**, **Jalankan sekarang**, atau **Jeda**, dan melihat riwayatnya. Jadwalkan analisis harian setelah data tersinkron: sebagian besar sumber data memulai sinkronisasi hari itu setelah pukul 00:00 UTC.

Server harus tetap berjalan agar proses otomatis terjadi tepat waktu.
