---
title: "Portal pelanggan"
description: "Portal pelanggan NocoSupport: tempat pelanggan mengirim, memantau, dan menandai tiket selesai secara online, serta cara memberikan akses masuk kepada kontak, mengatur ulang kata sandi, dan menonaktifkan akses."
---

**Customer portal** adalah situs web untuk pelanggan Anda: kontak mereka dapat masuk untuk mengirim tiket, melihat progres, membalas tim Anda, dan mengonfirmasi ketika masalah telah teratasi. Portal ini adalah aplikasi yang sama dengan yang digunakan tim Anda, pada alamat `<alamat aplikasi>/portal`, misalnya `https://support.example.com/main/portal`.

## Yang dapat dilakukan pelanggan

- **Mengirim tiket**: mengisi **Subject** dan **How can we help?**, memilih **Impact** (hanya saya, beberapa rekan kerja, bisnis kami terhenti, atau tidak yakin), serta melampirkan berkas jika diperlukan. Dampak yang dipilih menentukan prioritas awal tiket; lihat [Prioritas](tickets.md#priority).
- **Melihat tiket**: **Mine** menampilkan tiket yang mereka kirim sendiri; jika perusahaan mereka mengaktifkan **Share tickets**, tersedia juga **My company's**. Pelanggan dapat memfilter berdasarkan status dan pengirim, serta mengurutkan menurut aktivitas terbaru atau waktu pengiriman terbaru.
- **Menindaklanjuti**: tiket dengan balasan baru ditandai **New reply**, dan halaman beranda menampilkan jumlah tiket yang sedang menunggu balasan pelanggan. Saat pelanggan membalas tiket, pesannya langsung tampil di linimasa tiket.
- **Mengonfirmasi penyelesaian**: jika masalah sudah selesai, pelanggan dapat mengklik **Mark as resolved**. Setelah tiket berstatus Resolved, balasan dalam masa pembukaan kembali akan membuka ulang tiket; tiket berstatus Closed tidak dapat dibalas lagi.
- **Akun dan kata sandi**: mengubah kata sandi mereka sendiri.

Halaman beranda juga menampilkan **Support services** milik perusahaan beserta masa berlakunya.

Pelanggan melihat status yang lebih sederhana dibandingkan tim Anda: **In progress**, **Waiting for you**, **Resolved**, dan **Closed**; lihat [Status](tickets.md#statuses). Catatan internal, penanggung jawab, dan SLA tidak ditampilkan kepada pelanggan.

![Portal pelanggan tempat pelanggan melihat daftar tiket, layanan yang mereka beli, dan jumlah tiket](https://static-docs.nocobase.com/v3/apps/support/portal.webp)

## Memberikan akses masuk kepada kontak

Portal pelanggan tidak memiliki pendaftaran mandiri. Tim Anda yang membukakan akun untuk setiap kontak:

1. Aktifkan **Portal sign-in** pada kontak. Kontak harus memiliki alamat email dan masih aktif bekerja, serta perusahaannya harus berstatus Active.
2. Alamat email kontak menjadi nama pengguna untuk masuk. Sistem akan membuat **Initial password** yang hanya ditampilkan satu kali; sampaikan kepada pelanggan melalui saluran yang aman.
3. Setelah masuk, pelanggan dapat mengubah kata sandinya di **Account and password**.

Jika pelanggan lupa kata sandi, mereka dapat memulihkannya dari halaman masuk (memerlukan layanan email), atau tim Anda dapat mengklik **Reset password** pada data kontak. Jika pelanggan tidak lagi memerlukan akses, nonaktifkan **Portal sign-in**. Akun portal tidak dapat dihapus; Anda hanya dapat menonaktifkan aksesnya.

Akun anggota tim yang membuka `/portal` akan melihat pesan "This page is for customers", dan akun pelanggan juga tidak dapat membuka halaman internal tim Anda.

## Mengaktifkan dan menonaktifkan portal

Pada kartu **Customer portal** di **System settings › Connections**, opsi **Turn on the support portal** mengendalikan seluruh portal dan aktif secara default. Anda juga dapat mengatur pemetaan [Priority by impact](tickets.md#priority) di bawah **Manage** pada kartu tersebut.

## Help center

**Help center**, yang tidak memerlukan masuk akun, tersedia di `<alamat aplikasi>/help`. Pelanggan dapat mencari dan membaca artikel bantuan yang Anda terbitkan; lihat [Help center](knowledge.md#help-center). Pelanggan yang tidak ingin membuat akun juga dapat mengirim pertanyaan melalui [formulir web](web-form.md).
