---
title: "Inbox"
description: "Baca dan tangani notifikasi yang dikirimkan NocoSupport kepada Anda, lihat kejadian apa saja yang memicu notifikasi, dan pilih saluran tempat Anda menerimanya."
---

Perubahan yang memerlukan perhatian Anda, seperti tiket yang ditugaskan kepada Anda atau SLA yang hampir terlewati, akan masuk ke **Inbox**.

![Inbox dengan daftar notifikasi di sisi kiri dan detail tiket terkait notifikasi tersebut di sisi kanan](https://static-docs.nocobase.com/v3/apps/support/inbox.webp)

## Membaca dan menangani notifikasi

Tombol **Inbox** di kanan atas menampilkan jumlah notifikasi yang belum dibaca; klik untuk melihat ringkasannya secara cepat. Pada halaman penuh, Anda dapat beralih antara **Unread** dan **All**, memfilter berdasarkan jenis, atau mengklik **Mark all as read**.

Pilih sebuah notifikasi untuk melihat detailnya di sebelah daftar: untuk tiket, ditampilkan status, prioritas, perusahaan, penanggung jawab, SLA, dan aktivitas terbarunya. Klik **Open ticket** untuk langsung menuju tiket tersebut. Anda dapat menandai notifikasi sebagai belum dibaca kembali atau menghapusnya. Tombol J dan K digunakan untuk berpindah antar-notifikasi dalam daftar, dan Enter untuk membuka notifikasi.

## Kejadian yang memicu notifikasi

| Jenis | Anda akan diberi tahu ketika |
| --- | --- |
| Tiket | sebuah tiket ditugaskan kepada Anda; pelanggan menulis pesan pada tiket yang menjadi tanggung jawab atau Anda ikuti; pelanggan tidak membalas selama beberapa hari; target SLA segera jatuh tempo atau sudah terlewati; tugas pada tiket Anda selesai; balasan Anda gagal terkirim |
| Tugas | sebuah tugas ditugaskan kepada Anda; seseorang menyebut (@mention) Anda di dalam tugas; sebuah tugas tidak lagi dapat membaca isu eksternal yang ditautkan |
| Persetujuan | sebuah persetujuan menunggu keputusan Anda; persetujuan yang Anda ajukan disetujui, ditolak, atau dikembalikan |
| Agen | agen tidak dapat bekerja; agen meneruskan tiket ke tim Anda |
| Saluran dan dokumen | grup chat menunggu untuk ditautkan; sinkronisasi dokumen eksternal gagal |

Kecuali untuk pesan baru dari pelanggan, notifikasi tiket hanya dikirimkan kepada penanggung jawab tiket. Karena itu, segera tugaskan atau ambil tiket yang belum memiliki penanggung jawab.

<span id="choose-the-channels-you-receive-on"></span>
## Memilih saluran penerima notifikasi

Notifikasi selalu masuk ke **Inbox**. Setelah administrator menyiapkan saluran lain, seperti email, setiap anggota tim dapat memilih di **Personal settings › Notifications** saluran mana yang ingin digunakan untuk setiap jenis notifikasi.

Pengaturan saluran, templat notifikasi, dan log pengiriman berada di **System settings › Notifications**.

## Mengirim ke grup tim Anda

Tiket baru, tiket yang melewati SLA, dan tiket yang belum diambil juga dapat dikirimkan ke grup tim Anda di Slack, Discord, atau Lark / Feishu agar seluruh tim langsung mengetahuinya; lihat [Ticket push](ticket-push.md).
