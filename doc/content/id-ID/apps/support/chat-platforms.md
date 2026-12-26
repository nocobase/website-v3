---
title: "Platform chat"
description: "Hubungkan Slack, Discord, Microsoft Teams, Lark / Feishu, WhatsApp, dan WeChat customer service ke NocoSupport: pelanggan bertanya di grup dan percakapan yang biasa mereka gunakan, anggota tim membalas melalui tiket, dan setiap platform memiliki batas balasannya sendiri."
---

Banyak pelanggan bisnis terbiasa menghubungi Anda melalui grup chat bersama. Setelah platform chat terhubung, pelanggan tetap dapat bertanya di grup atau percakapan seperti biasa, pesan mereka menjadi tiket, anggota tim membalas melalui tiket, dan balasan dikirim kembali ke grup atau percakapan aslinya.

## Menghubungkan platform

Pada kelompok **Ticket channels** di **System settings › Connections**, pilih platform, ikuti langkah di halaman tersebut untuk membuat aplikasi atau bot di platform terkait, lalu masukkan kredensialnya dan simpan. Setiap platform memerlukan kredensial yang berbeda:

| Platform | Yang perlu diisi |
| --- | --- |
| **Slack** | Bot token dan app-level token |
| **Discord** | Bot token, serta role ID milik staf Anda |
| **Microsoft Teams** | App ID, tenant, dan client secret |
| **Lark / Feishu** | App ID dan App Secret, serta edisinya (Feishu atau Lark) |
| **WhatsApp** | Phone number ID, access token, App Secret, serta WhatsApp Business account ID yang digunakan untuk membaca templat pesan |
| **WeChat customer service** (melalui WeCom) | Corp ID, secret aplikasi, callback token, dan sebagainya |

Kredensial disimpan secara terenkripsi menggunakan [kunci enkripsi](deploy-from-source.md#configure-before-going-live). Halaman koneksi menampilkan status koneksi (belum terhubung, sedang menghubungkan, terhubung, atau koneksi gagal) serta eksekusi terbaru. Untuk platform yang memerlukan alamat callback, halaman tersebut menyediakan alamat yang perlu dimasukkan di sisi platform.

Setelah terhubung, platform akan muncul di bawah **Support › Channels** pada bilah sisi. Grup atau pelanggan baru harus [ditautkan ke perusahaan](channels.md#bind-groups-and-chats) terlebih dahulu sebelum pesannya dapat menjadi tiket.

## Cara pelanggan bertanya

| Platform | Cara memulai tiket |
| --- | --- |
| **Slack**, **Discord** | Melakukan @mention ke bot di channel yang ditautkan ke perusahaan |
| **Microsoft Teams** | Melakukan @mention ke bot di channel yang ditautkan ke perusahaan; hanya channel yang didukung |
| **Lark / Feishu** | Di grup topik, setiap topik baru menjadi tiket; di grup chat, lakukan @mention ke bot |
| **WhatsApp** | Pelanggan mengirim pesan langsung ke nomor Anda; pesan lanjutan meneruskan tiket yang sama |
| **WeChat customer service** | Pelanggan mengirim pesan melalui WeChat customer service |

Saat seseorang berbicara di grup, sistem mencari kontak dengan nama tersebut di perusahaan terkait, lalu membuat kontak baru jika belum ditemukan. Tiket dicatat atas nama orang yang benar-benar bertanya.

![Daftar grup Lark / Feishu yang menampilkan perusahaan tertaut pada setiap grup beserta tiketnya, dengan satu grup menunggu untuk ditautkan](https://static-docs.nocobase.com/v3/apps/support/channels-feishu.webp)

## Batas balasan

Beberapa platform membatasi kapan bisnis dapat membalas. Kotak balasan menunjukkan apakah Anda masih dapat membalas dan berapa pesan yang masih bisa dikirim, serta menjelaskan alasannya jika balasan tidak dapat dikirim.

<span id="whatsapp"></span>
### WhatsApp

Anda dapat membalas secara bebas dalam 24 jam sejak pesan terakhir pelanggan. Setelah 24 jam, tombol **Reply** di kotak balasan berganti menjadi **Send a template**, dan Anda hanya dapat mengirim templat pesan kategori `UTILITY` yang telah disetujui di dasbor Meta. Templat disinkronkan setiap jam, dan Anda juga dapat mengklik **Sync now** di pengaturan WhatsApp. Meta mengenakan biaya berdasarkan kategori templat.

Satu aplikasi Meta hanya memiliki satu alamat callback, jadi jangan gunakan satu aplikasi yang sama bersama sistem lain (seperti NocoCRM).

<span id="wechat-customer-service"></span>
### WeChat customer service

Anda tidak dapat membalas setelah 48 jam sejak pesan terakhir pelanggan, dan Anda hanya dapat mengirim maksimal 5 balasan sebelum pelanggan mengirim pesan lagi.

<span id="lark--feishu"></span>
### Lark / Feishu

Hanya balasan Lark / Feishu yang dapat menyertakan lampiran. Jika balasan pada platform lain memiliki lampiran yang tidak dapat dikirim, sebuah catatan akan ditambahkan di bawah balasan tersebut.

## Konfirmasi penerimaan

Pengaturan setiap platform chat memiliki **Preset replies**: pesan tetap yang dikirim bot kepada pelanggan pada waktu tertentu. Masing-masing tersedia dalam 12 bahasa dan dikirim dalam bahasa pelanggan, atau dalam bahasa Inggris apabila bahasanya tidak dapat dipastikan:

| Pesan | Kapan dikirim |
| --- | --- |
| **New ticket confirmation** | Saat **Send the new ticket confirmation** aktif, dikirim ketika tiket baru dibuat, dengan `{{number}}` digantikan oleh nomor tiket |
| **Not yet recognised** | Dikirim kepada seseorang yang menulis untuk pertama kali dan belum ditautkan ke perusahaan mana pun |
| **Attachments not sent** | Ditambahkan di bawah balasan apabila lampirannya tidak dapat dikirim |

## Memutuskan koneksi

Memutuskan koneksi akan menghapus kredensial yang tersimpan; data pelanggan dan tiket yang sudah ada tetap dipertahankan. Selama terputus, pesan pelanggan tidak diterima dan balasan tiket tidak dapat dikirim, dan Anda perlu memasukkan kembali kredensial untuk menghubungkannya lagi.

Jika sebuah grup telah dibubarkan, pilih **Remove** dari daftar grup di bilah sisi: pesan yang menunggu dan balasan yang belum terkirim akan dibuang, sedangkan tiket beserta linimasanya tetap tersimpan.
