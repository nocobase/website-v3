---
title: "Tugas dan isu eksternal"
description: "Serahkan pekerjaan terkait tiket yang memerlukan bantuan rekan kerja ke dalam tugas, dan hubungkan tugas untuk memantau isu di GitHub, Linear, Jira, dan NocoBase Studio."
---

Sebuah tiket sering kali membutuhkan pekerjaan dari pihak lain yang tidak langsung menanganinya, misalnya meminta tim rekayasa memverifikasi bug. Catat pekerjaan tersebut sebagai **tugas** dan tautkan ke tiket. Untuk keputusan yang memerlukan supervisor, seperti pengembalian dana, gunakan [persetujuan](approvals.md).

## Tugas

Nomor tugas diawali dengan `T-`. Setiap tugas memiliki judul, deskripsi, penanggung jawab, tenggat waktu, dan tiket terkait, dengan status **Not done** atau **Done**. Anda dapat memberi komentar pada tugas dan menyebut rekan kerja dengan `@mention`.

- **Membuat tugas**: buat tugas di bagian **Tasks** pada panel kanan tiket agar otomatis tertaut ke tiket tersebut. Anda juga dapat membuatnya melalui **Tasks** di bilah sisi lalu menautkan tiket kepadanya. Satu tugas dapat ditautkan ke beberapa tiket sekaligus.
- **Menautkan tugas yang ada**: pilih **Link existing task** di bagian **Tasks** pada tiket.
- **Memantau isu eksternal**: pilih **From an integration** untuk menautkan atau membuat item di GitHub, Linear, Jira, atau NocoBase Studio; lihat [Memantau isu eksternal](#follow-external-issues) di bawah.

Menu **Tasks** di bilah sisi memiliki tiga tampilan: **My tasks**, **Not done**, dan **Done**. Anda akan menerima notifikasi saat sebuah tugas ditugaskan kepada Anda atau saat seseorang menyebut Anda dengan `@mention` pada suatu tugas.

Saat sebuah tugas selesai, satu baris catatan ditambahkan ke linimasa setiap tiket terkait, dan penanggung jawab tiket akan menerima notifikasi (**Task on your ticket completed**). Di daftar tiket, tiket yang memiliki tugas terkait yang belum selesai akan diberi penanda, dan langkah berikutnya pada [ringkasan tiket](summary-and-drafts.md#ticket-summary) juga mengingatkan Anda untuk menindaklanjutinya.

Secara default, staf dukungan dapat membuat tugas dan mengerjakan tugas yang menjadi tanggung jawabnya atau yang dibuatnya; supervisor dapat mengerjakan dan menghapus semua tugas.

![Daftar tugas yang menampilkan tugas saya beserta tenggat waktu dan tiket terkait](https://static-docs.nocobase.com/v3/apps/support/tasks.webp)

<span id="follow-external-issues"></span>
## Memantau isu eksternal

Bug yang dilaporkan pelanggan sering kali harus diperbaiki oleh tim rekayasa di GitHub, Linear, Jira, atau NocoBase Studio. Sebuah tugas dapat **memantau** item pada platform-platform tersebut: ketika item ditutup di platform eksternal, tugas otomatis ditandai selesai dan penanggung jawab tiket diberi tahu agar dapat segera membalas pelanggan.

<span id="connect-a-platform"></span>
### Menghubungkan platform

Hubungkan platform melalui grup **Tasks** di **System settings › Connections**:

| Platform | Yang dapat dipantau | Yang perlu diisi |
| --- | --- | --- |
| **GitHub** | Issue dan pull request | Token akses |
| **Linear** | Issue | Kunci API |
| **Jira** | Work item | Alamat situs, email akun, dan token API |
| **NocoBase Studio** | Issue | Alamat server (beserta path aplikasi) dan kunci API |

GitHub, Linear, dan Jira dapat dilengkapi webhook agar perubahan di platform langsung tersinkronisasi. Anda juga bisa tidak menggunakan webhook: sistem akan membaca secara berkala, paling sering setiap lima menit untuk setiap item. NocoBase Studio hanya menggunakan pembacaan berkala.

Koneksi GitHub juga dapat mengatur **Repositories the agent may read**, yang digunakan oleh [investigasi tiket](investigation.md) untuk menelusuri issue, pull request, rilis, dan kode; lihat [Investigasi tiket](investigation.md#github).

### Membuat atau menautkan item

Di bagian **Tasks** pada panel kanan tiket, pilih **From an integration**:

- **Menautkan item yang ada**: tempel tautan issue atau pull request. Di GitHub, opsinya bernama **Link an issue or pull request**.
- **New issue**: pilih platform serta repositori, tim, atau proyeknya, isi judul dan deskripsi, serta secara opsional pilih penerima tugas di platform dan lampirkan berkas (GitHub tidak mendukung lampiran). Anda memilih repositori atau proyek setiap kali membuat item; tidak ada nilai default.

Sistem akan membuat tugas yang memantau item tersebut dan menautkannya ke tiket saat ini. Satu item eksternal hanya dapat dipantau oleh satu tugas; jika beberapa tiket melaporkan bug yang sama, tautkan satu tugas tersebut ke semua tiket terkait. [Asisten tiket](ticket-assistant.md) juga dapat membantu menyusun draf issue untuk Anda periksa sebelum mengklik buat.

### Hal yang dikendalikan platform

- **Dikendalikan platform**: judul, deskripsi, dan status tugas. Ketika item ditutup di platform, tugas otomatis selesai; jika dibuka kembali, tugas pun ikut terbuka kembali. Kolom-kolom ini tidak dapat diubah di NocoSupport.
- **Tetap di NocoSupport**: penanggung jawab tugas, tenggat waktu, dan tiket terkait.

Tugas eksternal tidak memiliki halaman tersendiri; membukanya akan menampilkan dialog berisi detail konten dan tautan menuju platform terkait. Diskusi berlangsung di platform tersebut. Komentar baru di platform akan dicatat sebagai catatan internal pada tiket terkait yang belum selesai.

Ketika tugas selesai, satu baris catatan ditambahkan ke linimasa setiap tiket terkait dan penanggung jawab tiket diberi tahu, sama seperti tugas biasa.

### Jika sinkronisasi bermasalah

- **Item tidak lagi dapat dibaca** (dihapus, atau token kehilangan izin akses): baris tugas menampilkan peringatan, dan penanggung jawab tugas diberi tahu satu kali (**Task lost its issue**). Sistem tetap mencoba membacanya kembali.
- **Koneksi mengalami kegagalan** (token kedaluwarsa, mencapai batas laju/rate limit, atau platform tidak dapat dijangkau): pesan galat ditampilkan di halaman koneksi, tugas tetap berada pada kondisi terakhir, dan sinkronisasi berlanjut otomatis setelah koneksi pulih.

Memutuskan koneksi akan menghapus token dan rahasia webhook. Tugas yang sebelumnya memantau item tetap menyimpan konten terakhir yang dibaca, dan sinkronisasi akan dilanjutkan jika Anda menyambungkan kembali koneksi yang sama.

<span id="what-is-sent-out"></span>
### Data yang dikirim keluar

Hanya data yang Anda pilih untuk dikirim yang akan diteruskan keluar: membuat issue hanya mengirim judul, deskripsi tugas, dan berkas yang Anda lampirkan. Konten tiket tidak dikirim ke platform-platform ini, dan NocoSupport tidak menulis komentar di sana. Saat investigasi tiket membaca GitHub, sistem hanya mengirim kata kunci pencarian yang dipilih model dari tiket, dan hanya ke repositori yang Anda izinkan untuk dibaca.

## Saat tiket menunggu penyelesaian tugas

NocoSupport tidak memiliki status terpisah untuk "menunggu tim internal": tiket tetap berstatus Open, sementara penanda di daftar tiket dan langkah berikutnya pada ringkasan mengingatkan Anda hal yang sedang ditunggu. Catatan di linimasa dan notifikasi akan memberi tahu Anda kapan tiket dapat dilanjutkan.
