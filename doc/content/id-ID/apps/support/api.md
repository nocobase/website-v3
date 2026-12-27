---
title: "Akses API"
description: "Memungkinkan sistem milik pelanggan sendiri membuat tiket melalui API NocoSupport, mengirim pesan atas nama pelanggan, membaca balasan serta lampiran dari tim dukungan Anda, dan menerima pembaruan melalui webhook. Setiap akses milik satu perusahaan."
---

Sebagian pelanggan ingin mengirim tiket langsung dari sistem mereka sendiri, misalnya dengan menambahkan menu "hubungi dukungan vendor" di ERP atau portal internal mereka. **API access** menyediakan serangkaian endpoint bagi pelanggan tersebut: membuat tiket, mengirim pesan atas nama salah satu kontak pelanggan, serta membaca balasan dan lampiran.

## Membuat akses

Pada kelompok **Ticket channels** di **System settings › Connections**, buka **API access**, klik untuk menambahkan akses baru, isi nama sistem tujuan, lalu pilih perusahaan pemiliknya. Setelah disimpan, kunci API hanya ditampilkan **satu kali ini saja**; berikan kepada pengembang sistem tersebut untuk disimpan secara aman. Setelah itu, daftar hanya menampilkan beberapa karakter awal kunci dan waktu terakhir digunakan.

Setiap akses dimiliki oleh satu perusahaan dan hanya dapat mengakses tiket yang dibuat perusahaan itu melalui API. Akses ini tidak dapat menjangkau tiket dari portal, email, atau yang dimasukkan staf, maupun fitur staf mana pun. Jika status perusahaan diubah menjadi tidak aktif, semua aksesnya berhenti berfungsi.

![Halaman API access yang menampilkan daftar akses dari dua sistem pelanggan serta pemetaan prioritas untuk setiap tingkat dampak](https://static-docs.nocobase.com/v3/apps/support/api-access.webp)

## Endpoint

Kirim kunci API pada header permintaan `x-api-key`. Setiap permintaan tulis juga menyertakan `Idempotency-Key`; permintaan ulang dengan kunci yang sama dalam 24 jam akan mengembalikan hasil permintaan pertama, sehingga tidak ada tiket duplikat yang dibuat.

| Endpoint | Fungsi |
| --- | --- |
| `POST /api/integration/tickets` | Membuat tiket untuk sebuah kontak, secara opsional disertai nomor sistem eksternal `externalId` dan tingkat dampak `impact` |
| `GET /api/integration/tickets` | Mendaftar tiket, secara opsional disaring menurut waktu pembaruan atau `externalId` |
| `GET /api/integration/tickets/:id` | Membaca sebuah tiket |
| `GET /api/integration/tickets/:id/messages` | Membaca pesan pada tiket |
| `POST /api/integration/tickets/:id/messages` | Mengirim pesan atas nama kontak tiket |
| `POST /api/integration/files` | Mengunggah lampiran untuk dirujuk saat membuat tiket atau mengirim pesan |
| `GET /api/integration/files/:id` | Mengunduh lampiran dari tiket atau pesan |

Endpoint hanya mengembalikan data yang boleh dilihat pelanggan: status tiket (sedang diproses, menunggu tanggapan Anda, terselesaikan, ditutup), pesan pelanggan, dan balasan tim Anda. Catatan internal, penanggung jawab, SLA, dan tugas tidak pernah dikembalikan. Pesan yang dikirim melalui API bekerja sama seperti pesan pelanggan di portal: mengembalikan tiket yang sedang menunggu pelanggan ke status diproses, dan membuka kembali tiket terselesaikan yang masih dalam masa pembukaan kembali.

Referensi bidang lengkap tersedia di dokumen API aplikasi: `<application address>/api/swagger/docs`.

## Batas laju permintaan

Secara bawaan, setiap akses dapat melakukan maksimal 300 permintaan baca, 60 permintaan tulis, dan 30 unggahan per menit. Jika melampaui batas, permintaan akan menerima respons 429 dengan header `Retry-After`, dan sistem tujuan cukup menunggu lalu mencoba kembali. Kolom **Last refused** pada halaman **API access** menampilkan permintaan yang terkena batas laju. Batas ini dapat disesuaikan melalui variabel lingkungan server.

## Webhook

Sistem tujuan dapat berlangganan perubahan alih-alih melakukan polling. Atur webhook melalui menu tindakan pada akses terkait: alamat penerima, daftar peristiwa yang dikirim, dan sakelar pengaktifannya. Signing secret hanya ditampilkan satu kali saat pertama kali disimpan.

| Peristiwa | Kapan dikirim |
| --- | --- |
| `ticket.created` | Perusahaan membuat tiket melalui API |
| `ticket.statusChanged` | Status yang dilihat pelanggan berubah |
| `message.created` | Pelanggan mengirim pesan, atau tim Anda membalas |
| `ping` | Anda mengklik uji coba di pengaturan |

Notifikasi hanya membawa nomor tiket dan nomor pesan, bukan isinya; sistem tujuan membacanya melalui endpoint saat notifikasi diterima. Setiap notifikasi ditandatangani menggunakan signing secret, dan sistem tujuan wajib memverifikasi tanda tangan serta stempel waktunya. Notifikasi yang gagal dikirim akan dicoba ulang delapan kali dalam rentang 1 menit hingga 12 jam, dan setelah itu Anda dapat mengirim ulang secara manual dari pengaturan. Alamat penerima harus berupa alamat `https` publik.
