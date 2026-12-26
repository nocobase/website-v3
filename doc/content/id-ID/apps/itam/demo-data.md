---
title: "Data demo"
description: "Coba NocoITAM dengan data perusahaan fiktif yang ditambahkan saat pertama kali dijalankan, dan masuk menggunakan akun demo untuk melihat setiap peran."
---

Data demo mengisi NocoITAM dengan aset TI milik sebuah perusahaan fiktif, sehingga Anda dapat mencoba setiap halaman sebelum memasukkan data Anda sendiri.

## Menambahkan data demo

Data demo ditambahkan melalui mekanisme data sampel NocoBase, sekali untuk setiap sistem:

- **Saat pertama kali dijalankan**: jalankan dengan `APP_SAMPLE_DATA=true`, atau atur `app.sampleData: true` di `config.yml`.

  ```bash
  APP_SAMPLE_DATA=true pnpm dev
  ```

  Eksekusi berikutnya tidak akan menambahkannya lagi.
- **Belakangan, di lingkungan pengembangan**: pada sistem yang sudah pernah dijalankan, jalankan `pnpm nocobase db sample`.

Bahasa data demo mengikuti bahasa bawaan sistem: sistem dengan bahasa bawaan Mandarin (Sederhana atau Tradisional) mendapatkan data berbahasa Mandarin Sederhana, sedangkan sistem lainnya mendapatkan data berbahasa Inggris. Sistem secara bawaan menggunakan bahasa Inggris; untuk menambahkan data berbahasa Mandarin Sederhana, atur terlebih dahulu `i18n.defaultLocale: zh-CN` di `config.yml`, atau tambahkan `APP_DEFAULT_LOCALE=zh-CN` sebelum perintah menjalankan aplikasi.

Dataset ini mencakup:

- perusahaan beranggotakan sekitar empat puluh orang, dengan kantor di Shanghai dan Tokyo;
- perangkat, aksesori, bahan habis pakai, komponen, dan lisensi software (lisensi permanen dan langganan), dengan riwayat pemakaian, perbaikan, dan stock opname selama beberapa tahun;
- pesanan pembelian (PO) dalam setiap status, perbaikan dengan beragam hasil akhir (sebagian dilengkapi penawaran vendor dan saran Asset Steward untuk memperbaiki atau mengganti), tugas stock opname, serta penghapusan yang dimusnahkan, didonasikan, dijual, atau ditolak;
- satu karyawan yang keluar dan dua karyawan baru yang belum mulai bekerja;
- platform demo Intune dan Jamf, agar Anda dapat mencoba **MDM review** tanpa menghubungkan platform nyata;
- saran dari **Approval assistant** dan **MDM difference follow-up**, perangkat yang dipilih Asset Steward untuk karyawan baru, serta beberapa contoh percakapan dengan Asset Steward.

Data ini sengaja memuat beberapa masalah, seperti peminjaman yang terlambat dikembalikan, lisensi software yang kelebihan alokasi, selisih stock opname, dan komputer yang masih dipegang setelah penggunanya keluar. Semua tanggal bersifat relatif terhadap hari saat data ditambahkan. Saran AI di dalam data demo telah ditulis sebelumnya, sehingga tidak ada model yang dipanggil saat data ditambahkan. Harga dikonversi ke pengaturan **Currency**; contoh percakapan hanya ditambahkan jika mata uang tersebut sesuai dengan bahasa data demo (yuan untuk bahasa Mandarin, dolar AS untuk bahasa Inggris).

Saat data demo ditambahkan, jika zona waktu bisnis masih berada pada nilai awalnya, nilainya akan diatur ke zona waktu data demo: Shanghai untuk bahasa Mandarin, US Eastern untuk bahasa Inggris.

## Akun demo

Nama pengguna akun administrator adalah `nocobase` dengan kata sandi `admin123`. Jika diinstal menggunakan Docker, akun administratornya adalah `admin`, dengan kata sandi yang ditampilkan installer di akhir proses. Pada data demo, akun ini juga merupakan **IT Asset Manager** yang menjadi penanggung jawab sebagian pembelian, perbaikan, penghapusan, dan stock opname, sehingga **Workbench**-nya juga berisi pekerjaan.

Data demo juga membuat akun TI berikut. Kata sandi setiap akun adalah nama penggunanya diikuti `123`.

| Bahasa | IT Asset Manager | IT Support | Karyawan yang keluar (masuk dinonaktifkan) |
| --- | --- | --- | --- |
| Mandarin | `sunqiang` (孙强), `wujing` (吴静) | `zhouyu` (周宇) | `chenjie` (陈杰) |
| Inggris | `daniel` (Daniel Brooks), `emily` (Emily Carter) | `ryanm` (Ryan Mitchell) | `markt` (Mark Taylor) |

Masuk menggunakan akun **IT Support** untuk melihat apa yang boleh dan tidak boleh dilakukan peran tersebut. Karyawan lainnya hanya tercatat sebagai orang di daftar aset, tanpa akun.

## Menggunakan untuk kebutuhan nyata

Data demo tidak dapat dihapus. Untuk penggunaan nyata, jalankan NocoITAM pada basis data baru tanpa `APP_SAMPLE_DATA`; lihat [Memulai](get-started.md#install).

[Demo online](https://solutions.nocobase.com/itam/) menggunakan data demo yang sama, dibuat oleh plugin Demo Mode milik NocoBase. Anda langsung masuk ke akun demo, dan datanya direset otomatis setiap hari. Di demo online Anda tidak dapat memulai percakapan baru dengan Asset Steward, tetapi Anda dapat membaca contoh percakapannya.
