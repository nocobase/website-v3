---
title: "Data demo"
description: "Coba NocoCRM dengan data tim penjualan fiktif yang ditambahkan saat pertama kali dijalankan, lalu masuk sebagai tenaga penjualan demo."
---

Data demo mengisi NocoCRM dengan aktivitas tim penjualan fiktif, sehingga Anda dapat mencoba setiap halaman sebelum memasukkan data Anda sendiri: prospek, peluang, perusahaan, kontak, tugas, persetujuan, percakapan email dan WhatsApp, serta saran dari para agen.

## Menambahkan data demo

Data demo ditambahkan melalui mekanisme data sampel NocoBase, hanya sekali per sistem:

- **Saat pertama kali dijalankan**: jalankan dengan `APP_SAMPLE_DATA=true`, atau atur `app.sampleData: true` di `config.yml`.

  ```bash
  APP_SAMPLE_DATA=true pnpm dev
  ```

  Menjalankan aplikasi berikutnya tidak akan menambahkannya lagi.
- **Nanti, saat pengembangan**: pada sistem yang sudah berjalan, jalankan `pnpm nocobase db sample`.

Bahasa data demo mengikuti bahasa bawaan sistem: sistem dengan bahasa bawaan Mandarin (Sederhana atau Tradisional) mendapatkan data Mandarin Sederhana, sedangkan sistem lainnya mendapatkan data bahasa Inggris. Secara bawaan sistem menggunakan bahasa Inggris; untuk menambahkan data Mandarin Sederhana, atur terlebih dahulu `i18n.defaultLocale: zh-CN` di `config.yml`, atau tambahkan `APP_DEFAULT_LOCALE=zh-CN` sebelum perintah menjalankan aplikasi.

Dataset ini mencakup:

- sekitar 30 perusahaan, lebih dari 60 peluang, dan lebih dari 40 prospek (beberapa di antaranya berada di pool prospek), beserta kontak, tugas, persetujuan, linimasa, dan komentarnya;
- sekitar 100 percakapan email di kotak surat demo, yang tidak pernah mengirim email ke luar lingkungan demo;
- dua nomor WhatsApp demo dan hampir 60 percakapan;
- riwayat eksekusi agen selama satu bulan, serta saran yang menunggu di **To decide**;
- sekumpulan field kustom pada perusahaan dan kontak yang sudah terisi tetapi dalam keadaan nonaktif, sehingga langsung terlihat setelah Anda mengaktifkannya;
- empat percakapan selesai bersama Sales Expert.

Menambahkan data demo juga mengatur mata uang, zona waktu, bahasa kerja AI, dan panduan bisnis, tetapi hanya untuk pengaturan yang masih menggunakan nilai bawaan. Tindakan ini juga mengaktifkan **Stalled leads return to the lead pool**.

## Akun demo

Nama pengguna akun administrator adalah `nocobase` dengan kata sandi `admin123`. Jika dipasang menggunakan Docker, nama administratornya adalah `admin`, dengan kata sandi yang ditampilkan pemasang di akhir proses. Di dalam data demo, akun ini juga merupakan manajer penjualan.

Data demo juga membuat empat akun tenaga penjualan. Kata sandi setiap akun adalah nama penggunanya diikuti `123`.

| Bahasa | Manajer penjualan | Tenaga penjualan |
| --- | --- | --- |
| Inggris | `daniel`, `emily` | `sophie`, `oliver` |
| Mandarin | `liming`, `zhaomin` | `wangxiaofang`, `chenxiaohao` |

Setiap akun memiliki kotak surat demo (`<username>@demo.example`). Masuklah sebagai tenaga penjualan untuk melihat apa saja yang dapat dilakukan oleh peran tersebut.

## Menggunakannya untuk kebutuhan nyata

Data demo tidak dapat dihapus. Untuk penggunaan nyata, jalankan NocoCRM pada basis data baru tanpa `APP_SAMPLE_DATA`; lihat [Mulai](get-started.md#install).

[Demo online](https://solutions.nocobase.com/crm/) menggunakan data demo yang sama, dibuat oleh plugin Demo Mode NocoBase dan direset secara otomatis setiap hari.
