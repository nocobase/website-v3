---
title: "Layanan dan SLA"
description: "Di katalog layanan NocoSupport, atur jam kerja serta target respons pertama, respons berikutnya, dan penyelesaian untuk setiap prioritas, lalu pelajari cara penghitungan tenggat tiket dan pengingatnya."
---

Tenggat tiket di NocoSupport mengikuti layanan yang dibeli pelanggan. Katalog layanan mencatat jam kerja dan target masing-masing layanan, sedangkan layanan yang dibeli suatu perusahaan beserta masa berlakunya dicatat pada [perusahaan](customers.md#services-a-company-buys). Tenggat setiap tiket dihitung dari pengaturan ini.

## Katalog layanan

Kelola layanan di **System settings › Service catalog**. Setiap layanan memiliki pengaturan berikut:

| Pengaturan | Keterangan |
| --- | --- |
| **Name**, **Description** | Nama dan deskripsi layanan. Pelanggan melihat layanan mereka sendiri di beranda portal pelanggan |
| **Enabled** | Layanan yang dinonaktifkan tidak dapat lagi diberikan kepada perusahaan |
| **Default** | Jika pelanggan tidak memiliki layanan aktif, tiket akan mengikuti layanan default. Harus ada tepat satu layanan default |
| **Working hours** | **24×7**, atau hari kerja kustom, jam mulai dan selesai, serta zona waktu. Target hanya menghitung jam kerja |
| **Targets** | Setiap prioritas memiliki tiga target: **First response**, **Next response**, dan **Resolution**, dalam menit, jam, atau hari. Kosongkan jika tidak ingin melacaknya |
| **At risk** | Saat sisa waktu turun di bawah nilai ini, tiket ditandai berisiko (At risk) |

Instalasi baru belum memiliki layanan, dan layanan pertama yang Anda buat otomatis menjadi layanan default. Buat layanan sesuai paket yang Anda jual, misalnya:

| Layanan | Jam kerja | Target untuk tiket mendesak (respons pertama / respons berikutnya / penyelesaian) |
| --- | --- | --- |
| **Standard support** (default) | Senin sampai Jumat, 09.00–18.00 | 1 jam / 2 jam / 1 hari kerja |
| **Premium support** | 24×7 | 30 menit / 1 jam / 4 jam |

Perubahan pada target hanya berlaku untuk tiket yang dibuat setelahnya; perubahan pada **At risk** langsung berlaku bagi semua tiket yang belum selesai.

![Katalog layanan yang menampilkan tiga layanan beserta jam kerja dan jumlah perusahaan yang menggunakannya](https://static-docs.nocobase.com/v3/apps/support/services.webp)

## Tiga target SLA

- **First response**: dihitung sejak tiket dibuat hingga balasan pertama tim Anda kepada pelanggan.
- **Next response**: dihitung sejak setiap balasan pelanggan hingga balasan tim Anda berikutnya.
- **Resolution**: dihitung sejak tiket dibuat hingga tiket diselesaikan atau ditutup.

Kedua target respons tetap berjalan saat tiket dijeda (menunggu pelanggan atau ditunda), dan berhenti saat tiket selesai. Target penyelesaian hanya dihitung saat tiket belum selesai, dan membeku saat tiket dijeda atau selesai. Waktu penyelesaian pada laporan juga tidak memasukkan waktu tunggu pelanggan.

## Lokasi tampilan SLA

- **Daftar tiket**: setiap baris menampilkan sisa waktu untuk target yang paling cepat jatuh tempo, atau berapa lama target telah terlewat, hanya dalam satuan waktu terbesar. **Breached** dan **At risk** di bawah **All tickets › SLA risk** pada bilah sisi mencantumkan tiket yang berisiko.
- **Halaman tiket**: bagian SLA di panel kanan menampilkan status setiap target—**On track**, **At risk**, **Breached**, atau **Not tracked**—serta apakah target terpenuhi atau terlewat.
- **Daftar pelanggan**: jumlah tiket terbuka untuk setiap perusahaan atau kontak diberi warna sesuai tingkat paling kritis.
- **Insights**: laporan mencakup tingkat pemenuhan SLA dan daftar tiket yang melewati SLA; lihat [Insights](insights.md).

## Pengingat

Saat tiket berisiko atau melewati tenggat, sistem memberi tahu penanggung jawabnya (**SLA due soon**, **SLA overdue**). Tiket yang melewati tenggat juga dapat dikirim ke grup chat tim Anda; lihat [Ticket push](ticket-push.md).

Tiket yang menunggu pelanggan terlalu lama memiliki pengingat tersendiri: saat tiket berada di status Waiting on customer melebihi jumlah hari yang ditentukan, penanggung jawabnya akan diingatkan, dan beberapa hari kemudian tiket ditutup otomatis; lihat [Aturan tiket](ticket-rules.md).
