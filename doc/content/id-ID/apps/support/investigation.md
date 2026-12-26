---
title: "Investigasi tiket"
description: "Investigasi tiket NocoSupport menelusuri bahan terkait sebelum staf dukungan membuka tiket, lalu menulis catatan internal lengkap dengan sumbernya: kesimpulan, langkah yang dilakukan, informasi terkait, dan langkah berikutnya. Untuk bug, agen juga mencari di repositori GitHub yang Anda izinkan."
---

Ketika tiket baru masuk dan proses pemilahan serta pencarian masalah serupa selesai, agen akan **menginvestigasi tiket**: menelusuri berbagai bahan yang relevan dan menuliskan catatan internal. Saat staf dukungan membuka tiket, hasil investigasi sering kali sudah siap.

## Bahan yang ditelusuri

| Bahan | Deskripsi |
| --- | --- |
| Tiket ini | Judul, isi, dan pesan lanjutan dari pelanggan |
| Tiket lain milik perusahaan yang sama | Tiket lain dari perusahaan tersebut dalam 7 hari terakhir |
| Tiket serupa | Tiket yang dikelompokkan oleh [Find the same problem](triage-and-grouping.md#find-the-same-problem), beserta tugas yang tertaut padanya |
| Basis pengetahuan | Artikel basis pengetahuan dan dokumen eksternal |
| Tugas tertaut dan isu eksternal | Tugas yang ditautkan ke tiket ini, serta item GitHub, Linear, Jira, dan NocoBase Studio yang diikutinya |
| GitHub | Jika agen menilai masalah tersebut sebagai bug: issue dan pull request, rilis, serta kode di repositori yang boleh dibaca |

Untuk bahan yang tidak sempat ditelusuri, catatan akan menjelaskan alasannya, misalnya karena GitHub belum terhubung.

## Catatan investigasi

Hasil investigasi berupa **catatan internal** pada linimasa tiket yang tidak dapat dilihat oleh pelanggan. Catatan ini terdiri dari empat bagian:

- **Conclusion and status**: kemungkinan akar masalah dan statusnya.
- **What has been done**: bahan apa saja yang telah ditelusuri.
- **Related information**: tiket, artikel, issue, rilis, dan kode yang ditemukan, masing-masing disertai tautan sumber agar dapat Anda periksa langsung. Kesimpulan yang ditarik semata-mata dari kode ditandai secara terpisah dan tidak dianggap sebagai fakta yang sudah terkonfirmasi.
- **Suggested next steps**: langkah yang disarankan bagi staf dukungan, serta hal-hal yang sebaiknya tidak dilakukan.

Investigasi hanya menuliskan catatan: proses ini tidak mengubah tiket maupun membalas pelanggan. Untuk menjalankan investigasi ulang, klik ikon **Investigation** di sebelah judul ringkasan.

![Catatan investigasi yang ditulis agen pada linimasa tiket, menampilkan kesimpulan dan status serta penelusuran yang telah dilakukan](https://static-docs.nocobase.com/v3/apps/support/tickets.webp)

<span id="github"></span>
## GitHub

Agar investigasi dapat membaca GitHub, siapkan dua hal berikut:

1. Hubungkan GitHub di **System settings › Connections**; lihat [Mengikuti isu eksternal](tasks-and-approvals.md#connect-a-platform).
2. Di bawah **Agent reading** pada koneksi GitHub, tentukan **Repositories the agent may read**, maksimal 10 repositori. Token memerlukan akses baca-saja untuk Issues dan Pull requests; untuk membaca kode dan rilis, token juga memerlukan akses baca-saja untuk Contents.

Agen hanya membaca repositori yang dipilih tersebut dan hanya mengirimkan kata kunci pencarian yang ditentukan model dari tiket. Agen tidak pernah mengirimkan isi tiket ke GitHub, dan tidak pernah menulis apa pun ke GitHub. [Asisten tiket](ticket-assistant.md) juga membaca GitHub melalui koneksi yang sama.

## Sakelar dan biaya

Investigasi tiket memiliki sakelar tersendiri di [halaman Agent](agents.md#capabilities). Kapabilitas ini memanggil model satu kali untuk setiap tiket baru, serta membaca basis pengetahuan dan GitHub beberapa kali selama penelusuran, sehingga menjadi salah satu pengguna kapasitas model yang paling intensif di antara kapabilitas agen lainnya. Penggunaan model dicatat di **System settings › AI › Usage**.
