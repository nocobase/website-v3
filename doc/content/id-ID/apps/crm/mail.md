---
title: "Email"
description: "Hubungkan kotak surat Anda ke NocoCRM, lihat korespondensi email dengan setiap pelanggan pada rekaman mereka, dan kirim email, termasuk email yang didrafkan AI."
---

Setiap anggota menghubungkan kotak suratnya sendiri. Setelah terhubung, NocoCRM menampilkan email yang Anda tukar dengan pelanggan pada rekaman prospek, kontak, perusahaan, atau peluang mereka, dan para agen membaca email ini saat melakukan tindak lanjut.

## Menghubungkan kotak surat Anda

Sebelum pengguna dapat menghubungkan kotak surat, administrator harus memilih **Add Provider** pada tab **Providers** di **System settings › Mailboxes**, lalu memasukkan server IMAP/SMTP penyedia email atau mengonfigurasi login dengan akun Google atau Microsoft. Untuk login dengan akun Google atau Microsoft, diperlukan klien OAuth yang terdaftar terlebih dahulu di Google atau Microsoft dengan URL pengalihan (redirect URL) berupa alamat aplikasi diikuti `/mail/oauth/callback`, misalnya `https://crm.example.com/main/mail/oauth/callback`.

Untuk menghubungkan kotak surat:

1. Buka **Communication › Mailboxes** dan pilih **Mail settings** di sisi kiri.
2. Pilih **Connect account**, tentukan tanggal awal impor pesan, lalu pilih **Account type**.
3. Masuk menggunakan akun Google atau Microsoft Anda; untuk IMAP/SMTP, masukkan alamat email dan kata sandi Anda. Banyak penyedia email mengharuskan penggunaan sandi aplikasi (app password) di sini.
4. Setelah terhubung, pilih folder yang ingin disinkronkan.

Kredensial Anda hanya disimpan di server. Kotak surat disinkronkan setiap menit.

## Halaman kotak surat

**Communication › Mailboxes** adalah kotak surat lengkap yang menyediakan folder, pencarian, draf, tanda tangan, templat, dan label. Angka di sampingnya pada menu menunjukkan jumlah email yang belum dibaca.

![Halaman kotak surat yang menampilkan kotak masuk dari akun yang terhubung](https://static-docs.nocobase.com/v3/apps/crm/mail.webp)

## Email pada rekaman

Tab **Mail** pada prospek, kontak, perusahaan, atau peluang mencantumkan email yang Anda tukar dengan orang-orang terkait:

- prospek atau kontak: email dengan alamat email rekaman tersebut;
- perusahaan: email dengan kontaknya, serta email dengan alamat di domain situs web perusahaan tersebut (kecuali domain layanan email publik);
- peluang: email dengan kontaknya; jika peluang belum memiliki kontak, email dengan kontak perusahaannya.

![Tab Mail pada sebuah peluang yang menampilkan email yang bertukar dengan kontaknya](https://static-docs.nocobase.com/v3/apps/crm/deal-mail.webp)

Di bawah email Anda sendiri, tab ini juga menampilkan email terkait rekaman yang tersimpan di kotak surat rekan kerja dalam bentuk ringkasan saja: hanya pemilik kotak surat tersebut yang dapat membukanya. Korespondensi juga muncul di linimasa rekaman, dan setiap pertukaran email dihitung sebagai kontak dengan pelanggan.

Buka sebuah pesan untuk membaca seluruh percakapan dan membalasnya; percakapan tersebut kemudian ditandai telah dibaca. Anda juga dapat menandainya belum dibaca, memberi bintang, atau menghapusnya. **Write email** memulai pesan baru kepada orang-orang pada rekaman tersebut. Email yang Anda kirim dari suatu rekaman akan dicatat padanya sebagai tugas email yang telah selesai.

## Mengirim email yang didrafkan AI

Ketika [Lead follow-up](lead-follow-up.md) atau [Opportunity follow-up](opportunity-follow-up.md) menyarankan pengiriman email, kartunya menampilkan draf lengkap dengan **From**, **To**, **Cc**, **Subject**, dan **Message**. Edit draf tersebut langsung di kartu atau di editor email, lalu kirimkan dari kotak surat Anda. Jika Anda belum menghubungkan kotak surat, salin saja drafnya.

[Sales Expert](assistant.md) juga dapat menyertakan email di dalam rencana yang memerlukan konfirmasi Anda. Tidak ada email yang pernah terkirim sebelum ada orang yang benar-benar mengirimnya.

## Email mana yang dibaca agen

Tindak lanjut membaca email milik penanggung jawab rekaman serta email rekan kerja yang korespondensinya dengan pelanggan tertaut ke rekaman tersebut: sepuluh pesan terbaru bersama orang-orang pada rekaman dalam 180 hari terakhir, tanpa draf maupun teks kutipan balasan. Balasan pelanggan masuk ke rekaman dalam satu atau dua menit dan langsung memicu tindak lanjut.
