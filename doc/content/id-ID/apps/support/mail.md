---
title: "Email"
description: "Hubungkan kotak surat dukungan Anda ke NocoSupport menggunakan Gmail, Microsoft 365, atau IMAP/SMTP: email pelanggan menjadi tiket, balasan masuk kembali ke tiket aslinya, dan email yang tidak dapat dipastikan sistem dapat diubah menjadi tiket atau diabaikan secara manual."
---

Setelah kotak surat dukungan Anda (misalnya `support@example.com`) terhubung ke NocoSupport, email dari pelanggan akan menjadi tiket, balasan pelanggan masuk kembali ke tiket aslinya, dan balasan yang ditulis anggota tim pada tiket dikirim melalui kotak surat ini.

<span id="connect-a-support-mailbox"></span>
## Menghubungkan kotak surat dukungan

Pada kelompok **Ticket channels** di **System settings › Connections**, buka **Email** dan tambahkan kotak surat dukungan Anda:

- **Gmail** atau **Microsoft 365**: lakukan otorisasi mengikuti panduan di halaman tersebut.
- **IMAP/SMTP**: isi server dan port IMAP serta SMTP, apakah menggunakan TLS sepenuhnya, serta nama pengguna dan kata sandi. Untuk **Sent copies**, pilih apakah server email atau NocoSupport yang menyimpannya: balasan pelanggan dicocokkan ke tiket berdasarkan email terkirim, jadi jika server tidak menyimpan email yang dikirim lewat SMTP, pilih NocoSupport.

Sistem memeriksa email baru setiap 15 detik. Setiap kotak surat dukungan juga dapat mengatur:

| Pengaturan | Deskripsi |
| --- | --- |
| **Sender display name** | Nama pengirim yang dilihat pelanggan pada email yang mereka terima |
| Nilai bawaan untuk tiket baru | Layanan, prioritas, dan tag bawaan untuk tiket baru |
| **Ignored senders** | Email dari alamat atau domain ini tidak membuat tiket |
| **Send an acknowledgement for new tickets** | Mengirim konfirmasi penerimaan otomatis saat tiket baru dibuat; lihat [Konfirmasi penerimaan](settings.md#acknowledgements) |

**Mail activity** menampilkan daftar email yang diterima dan dikirim oleh kotak surat ini, serta bagaimana masing-masing ditangani.

## Bagaimana email menjadi tiket

- **Email baru**: jika pengirimnya adalah kontak dari perusahaan yang aktif, email tersebut menjadi tiket baru untuk kontak itu.
- **Balasan**: jika email membalas email dari sebuah tiket, atau subjeknya memuat nomor tiket, email tersebut masuk ke linimasa tiket itu. Tiket yang sudah terselesaikan dan menerima balasan dalam masa pembukaan kembali akan terbuka kembali.
- **Cc**: penerima Cc pada email dicatat dan dipertahankan saat Anda membalas.

Email dari pengirim otomatis seperti `noreply` dan `mailer-daemon`, atau email yang subjeknya menandakan balasan otomatis atau pantulan (bounce), disaring secara otomatis dan tidak membuat tiket.

<span id="waiting-mail"></span>
## Email menunggu

Email yang tidak dapat dipastikan penanganannya oleh sistem akan masuk ke **Support › Channels › Mail** di bilah sisi agar diputuskan oleh anggota tim. Penyebab umumnya antara lain:

- Pengirim tidak dikenal: alamat email tidak dimiliki kontak mana pun.
- Kontak sudah tidak bekerja lagi, atau perusahaannya tidak aktif.
- Email yang dibalas tidak ada di sistem, misalnya pelanggan membalas email yang dikirim dari kotak surat pribadi seseorang, atau nomor tiket pada subjek tidak ditemukan.
- Nomor tiket pada subjek dan rantai balasan email merujuk ke tiket yang berbeda.
- Tiket asli sudah melewati masa pembukaan kembali.

Pilih sebuah email untuk:

- **Create ticket**: pilih **Add to ticket** (menambahkan ke tiket yang sudah ada) atau **Create a new ticket**. Pilih perusahaan dan kontaknya; jika pengirim belum menjadi kontak, Anda dapat membuat **New contact**, atau menambahkan alamat ini ke kontak yang sudah ada.
- **Ignore mail**: pilih cakupan **Ignore**: hanya email ini, semua email dari alamat ini, atau semua email dari domain ini. Email yang diabaikan berpindah ke "Ignored", dan Anda dapat memprosesnya kembali kapan saja.

Email yang mengalami galat saat diproses akan dicoba ulang secara otomatis setiap kali sistem memeriksa email baru, dan Anda juga dapat mengklik **Retry**.

![Daftar email menunggu, masing-masing menampilkan alasan mengapa email belum menjadi tiket](https://static-docs.nocobase.com/v3/apps/support/pending-mail.webp)

## Balasan

Saat anggota tim membalas sebuah tiket, email dikirim dari kotak surat dukungan ini ke utas email asli, dan pelanggan cukup membalasnya. Balasan yang gagal dikirim akan ditandai pada tiket dan dapat dicoba ulang, serta pengirim balasan menerima notifikasi (**Reply not delivered**).

Setelah kotak surat dukungan dinonaktifkan, tiketnya tidak lagi dapat dibalas lewat email, dan kotak balasan akan menampilkan keterangan tersebut.
