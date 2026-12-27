---
title: "Aturan tiket"
description: "Mengatur kapan tiket yang menunggu pelanggan ditutup secara otomatis, dan berapa lama tiket yang sudah selesai dapat dibuka kembali."
---

Ada dua hal yang terjadi secara otomatis pada tiket: tiket yang terlalu lama menunggu pelanggan akan ditutup, dan tiket yang sudah selesai akan terbuka kembali jika pelanggan membalas cukup cepat. Atur jumlah hari untuk keduanya di **System settings › Ticket rules**. Secara bawaan, hanya supervisor yang dapat membukanya.

![Halaman Ticket rules dengan pengaturan menunggu pelanggan dan pembukaan kembali tiket](https://static-docs.nocobase.com/v3/apps/support/ticket-rules.webp)

## Menunggu pelanggan

Ketika tiket berada dalam status Waiting on customer, NocoSupport terlebih dahulu mengingatkan penanggung jawabnya, lalu menutupnya:

| Pengaturan | Fungsinya | Rentang | Bawaan |
| --- | --- | --- | --- |
| **Enabled** | Mengaktifkan atau menonaktifkan pengingat dan penutupan secara bersamaan | | Aktif |
| **Remind the owner after** | Memberi notifikasi kepada penanggung jawab tiket (**Customer has not replied**) | 1 hingga 60 hari | 3 hari |
| **Close after** | Menutup tiket; jumlah harinya harus lebih banyak dari pengingat | 2 hingga 90 hari | 7 hari |

Hari yang dimaksud adalah hari kalender, dihitung sejak tiket mulai menunggu pelanggan. Setiap perubahan status akan mengatur ulang hitungan.

## Membuka kembali tiket

**Days after a ticket ends that it can be reopened** bernilai 1 hingga 90 hari, dengan bawaan 7 hari. Dalam jangka waktu ini, balasan pelanggan pada tiket yang sudah selesai akan membukanya kembali.

Setelah melewati jangka waktu tersebut, pesan baru tidak lagi membuka kembali tiket. Misalnya, email akan masuk ke [email menunggu](mail.md#waiting-mail), tempat staf dukungan dapat menambahkannya ke tiket awal atau membuat tiket baru.

## Kapan perubahan mulai berlaku

Perubahan hanya berlaku untuk tiket yang dibuat setelah Anda menyimpannya. Tiket yang sudah ada tetap menggunakan angka yang berlaku saat tiket tersebut dibuat.
