---
title: "Ticket push"
description: "Dorong tiket baru, tiket yang melewati SLA, dan tiket yang belum ditangani di NocoSupport ke channel dan grup tim Anda di Slack, Discord, atau Lark / Feishu."
---

**Ticket push** memublikasikan tiket yang memerlukan perhatian tim Anda ke channel chat internal Anda sendiri, seperti grup piket (on-call). Berbeda dengan saluran [platform chat](chat-platforms.md), pesan yang didorong ditujukan untuk dilihat tim Anda, bukan untuk pelanggan.

## Peristiwa yang didorong

| Peristiwa | Kapan didorong |
| --- | --- |
| **New ticket** | Saat sebuah tiket dibuat |
| **SLA breached** | Saat tiket yang belum selesai melampaui salah satu targetnya |
| **Unassigned** | Saat tiket yang belum selesai masih belum memiliki penanggung jawab setelah sejumlah menit sejak dibuat; antara 5 hingga 1.440 menit, bawaan 60 menit |

Pesan yang didorong memuat judul tiket, informasi utamanya, serta tombol untuk membuka tiket tersebut.

![Aturan Ticket push yang mendorong peristiwa SLA breached, tiket baru, dan belum ditugaskan ke sebuah channel Slack](https://static-docs.nocobase.com/v3/apps/support/ticket-push.webp)

## Menyiapkan bot

Notifikasi dorong dikirim oleh bot; bot Discord, Lark / Feishu, dan Slack didukung. Hubungkan bot pada kelompok **Ticket push** di **System settings › Connections**, lalu aktifkan fitur **Notifications** pada halaman koneksinya (aktif secara bawaan). Bot yang sama dapat berfungsi sekaligus sebagai [saluran tiket](chat-platforms.md) dan untuk pengiriman dorong.

Bot harus terlebih dahulu diundang ke channel atau grup tujuan, serta memiliki izin untuk mengirim pesan.

## Mengatur aturan dorong

Tambahkan aturan di **System settings › Ticket push**:

1. Pilih **Event**; untuk **Unassigned**, isi juga jumlah menitnya.
2. Pilih bot, serta channel (Discord, Slack) atau grup (Lark / Feishu) tempat bot mengirim pesan.
3. Simpan.

Setiap aturan dapat diaktifkan atau dinonaktifkan secara terpisah, dan Anda dapat mengirim pesan uji coba untuk memastikan pesannya masuk. Hanya boleh ada satu aturan untuk peristiwa dan channel yang sama. Jika koneksi bot dihapus, semua aturannya ikut terhapus.

Secara bawaan, hanya supervisor yang dapat mengelola **Ticket push**.
