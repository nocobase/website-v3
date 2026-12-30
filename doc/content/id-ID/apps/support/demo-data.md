---
title: "Data demo"
description: "Coba NocoSupport dengan data tim dukungan dari vendor perangkat lunak fiktif yang ditambahkan saat pertama kali dijalankan, dan gunakan akun demo untuk melihat sistem dari sudut pandang staf dukungan, supervisor, dan pelanggan."
---

Data demo mengisi NocoSupport dengan tim dukungan dari sebuah vendor perangkat lunak fiktif, sehingga Anda dapat mencoba setiap halaman dan setiap kapabilitas Agen sebelum menghubungkan saluran dan pelanggan Anda sendiri.

## Menambahkan data demo

Data demo ditambahkan melalui mekanisme data sampel NocoBase, sekali untuk setiap sistem:

- **Tambahkan saat pertama kali dijalankan**: jalankan dengan `APP_SAMPLE_DATA=true`, atau atur `app.sampleData: true` di `config.yml`.

  ```bash
  APP_SAMPLE_DATA=true pnpm dev
  ```

  Saat dijalankan kembali di lain waktu, data tidak akan ditambahkan lagi.
- **Tambahkan nanti saat pengembangan**: untuk sistem yang sudah pernah dijalankan, jalankan `pnpm nocobase db sample`.

Bahasa data demo mengikuti bahasa bawaan sistem: data berbahasa Mandarin Sederhana jika bahasa bawaannya Mandarin, dan data berbahasa Inggris untuk selain itu. Secara bawaan sistem menggunakan bahasa Inggris; untuk menambahkan data berbahasa Mandarin Sederhana, atur terlebih dahulu `i18n.defaultLocale: zh-CN` di `config.yml`, atau tambahkan `APP_DEFAULT_LOCALE=zh-CN` sebelum perintah menjalankan aplikasi. Saat data ditambahkan, bahasa kerja Agen juga diatur ke bahasa data demo.

## Isi dataset

Ceritanya berpusat pada **Perchwood** (栖木 pada data berbahasa Mandarin Sederhana), sebuah vendor perangkat lunak fiktif yang tim dukungannya melayani pelanggan bisnis pengguna **Perchwood ERP**:

- **15 perusahaan pelanggan** dan 42 kontak dari berbagai industri, termasuk mitra dan distributor. Layanan yang mereka beli mencakup semua kondisi: aktif, segera kedaluwarsa, sudah kedaluwarsa, belum dimulai, dan tanpa layanan sama sekali. Sebagian besar perusahaan memiliki logo yang dibuat khusus untuk demo ini.
- **99 tiket**, sebagian besar berasal dari portal pelanggan dan sisanya dari email, Lark / Feishu, Slack, Discord, Teams, layanan pelanggan WeChat, WhatsApp, API, dan formulir web, dalam setiap status. Sepuluh tiket lainnya berbahasa Jepang, Korea, Spanyol, Jerman, Rusia, dan Inggris.
- Sebuah **lonjakan** yang disengaja: jumlah tiket salah satu perusahaan selama tujuh hari terakhir mencapai enam kali lipat dari jumlah biasanya. Selain itu ada **gangguan yang sama** yang dilaporkan oleh tiga perusahaan, untuk mencoba fitur menemukan masalah yang sama dan Top issues.
- **Tugas** yang terhubung ke item di GitHub, Linear, Jira, dan NocoBase Studio, serta **persetujuan** dalam setiap status.
- Artikel bantuan di **basis pengetahuan**, beberapa di antaranya menjawab pertanyaan dari sejumlah tiket secara tepat; ditambah celah pengetahuan dan satu minggu **wawasan mingguan**.
- Hasil dari setiap kapabilitas Agen: pemilahan, grup tiket serupa, catatan investigasi, ringkasan, dan sebagainya merupakan rekaman dari eksekusi model yang sesungguhnya, sehingga menambahkannya tidak memanggil model apa pun. Balasan otomatis diatur ke **On trial**.
- Rekaman evaluasi, serta satu aturan Ticket push yang mendorong tiket ke Slack.

### Koneksi demo

Data demo membuat satu **koneksi demo** masing-masing untuk email, Lark / Feishu, Slack, Discord, Teams, WhatsApp, dan layanan pelanggan WeChat, serta untuk GitHub, Linear, Jira, dan NocoBase Studio (hanya jika sistem belum memiliki koneksi jenis tersebut). Semua koneksi ini hanya merespons secara lokal dan tidak pernah menghubungi platform aslinya. Kotak surat dukungan yang digunakan adalah `support@perchwood.demo.example`, dan halaman pengaturannya menyatakan bahwa itu adalah kotak surat demo yang tidak mengirim maupun menerima email.

## Akun demo

Akun administrator memiliki nama pengguna `nocobase` dan kata sandi `admin123`. Jika dipasang dengan Docker, administratornya adalah `admin`, dengan kata sandi yang ditampilkan installer di akhir proses. Dalam data demo, akun ini juga merupakan supervisor dengan beberapa tiket dan tugas yang ditugaskan kepadanya.

Data demo juga membuat akun untuk tim dukungan:

| Bahasa | Supervisor | Staf dukungan |
| --- | --- | --- |
| Mandarin | `shenjiayi` (沈嘉怡) | `limingxuan` (李明轩), `wangsiqi` (王思琪) |
| Inggris | `sarahmitchell` | `danielbrooks`, `oliviagrant` |

Kontak pelanggan juga memiliki akun [portal pelanggan](customer-portal.md), dengan alamat email seperti `<name>@<company>.demo.example` yang dapat Anda lihat pada detail kontak. Kata sandi untuk setiap akun demo adalah bagian alamat email sebelum tanda `@` diikuti `123`, misalnya `sarahmitchell123` atau `shenjiayi123`.

Masuklah menggunakan akun staf dukungan untuk melihat hal yang dapat dan tidak dapat dilakukan peran tersebut, lalu buka `/portal` dengan akun pelanggan untuk melihat portal dari sudut pandang pelanggan.

## Menggunakan untuk kebutuhan nyata

Data demo tidak dapat dihapus. Untuk penggunaan nyata, jalankan NocoSupport pada basis data baru tanpa `APP_SAMPLE_DATA`; lihat [Mulai](get-started.md#install).

[Demo online](https://solutions.nocobase.com/support/) menggunakan data demo yang sama, dibuat oleh plugin mode demo NocoBase. Situs tersebut otomatis memasukkan Anda dengan akun demo saat dibuka, Anda dapat berganti akun di bilah atas, serta datanya bersifat baca-saja dan diatur ulang secara otomatis setiap hari. Pada demo online, Agen menggunakan model simulasi, sehingga tidak pernah benar-benar memanggil model atau mengirim email.
