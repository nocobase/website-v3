---
title: Data demo
description: Tambahkan data dua produk fiktif saat pertama kali dijalankan untuk mencoba NocoReach, dan masuk dengan akun demo yang memiliki peran berbeda.
---

Data demo mengisi NocoReach dengan pekerjaan pertumbuhan dua produk fiktif, sehingga Anda dapat mencoba semua halaman, termasuk wawasan, peluang, tugas, kata kunci, dan diskusi komunitas, sebelum menghubungkan data Anda sendiri.

## Tambahkan data demo

Data demo ditambahkan satu kali per sistem:

- **Saat pertama kali dijalankan**: tambahkan `--sample-data` saat menginstal dengan Docker, atau atur `APP_SAMPLE_DATA=true` saat menjalankan dari kode sumber.

  ```bash
  APP_SAMPLE_DATA=true pnpm dev
  ```

- **Kemudian, saat pengembangan**: pada sistem yang sudah berjalan, jalankan `pnpm nocobase db sample`.

Data demo mengikuti bahasa default sistem dan tidak berubah setelahnya. Data tersedia dalam bahasa Inggris dan Tionghoa Sederhana: sistem dengan bahasa default Tionghoa Sederhana mendapat data berbahasa Tionghoa, dan yang lain mendapat data berbahasa Inggris. Bahasa default adalah Inggris kecuali Anda mengubahnya.

## Isinya

Ada dua proyek: **Acme**, perangkat lunak manajemen proyek, dan **Acme CRM**, perangkat lunak manajemen pelanggan. Isinya meliputi:

- data trafik situs web dan pencarian selama 16 bulan;
- kata kunci, pencarian AI, pesaing, GitHub, unduhan, dan diskusi komunitas;
- temuan analisis harian, serta peluang dan tugas dalam berbagai status;
- artikel dan perubahan halaman yang menunggu ditinjau, serta hasil perubahan yang sudah tayang;
- memori proyek, basis pengetahuan, dan notifikasi kotak masuk.

Proyek demo tidak pernah menghubungi layanan eksternal, dan analisis harian melewatinya. Anda dapat melihat dan meninjau tugasnya, tetapi agar agen benar-benar mengerjakannya, hubungkan [lingkungan eksekusi](agents.md#runtimes) Anda sendiri.

## Akun demo

Selain administrator, data demo membuat lima anggota. Kata sandi masing-masing adalah nama pengguna diikuti `123`, misalnya `grace123`.

| Data bahasa Inggris | Data bahasa Tionghoa | Pekerjaan |
| --- | --- | --- |
| `grace` | `xulan` | Kepala pertumbuhan |
| `ethan` | `linyao` | Editor konten |
| `sophie` | `zhouning` | Anggota |
| `henry` | `hechuan` | Komunitas dan relasi developer |
| `chloe` | `chencheng` | Hanya melihat |

Masuklah sebagai orang yang berbeda untuk membandingkan apa yang dapat dilihat dan dilakukan setiap peran.

## Gunakan untuk pekerjaan nyata

Data demo tidak dapat dihapus, dan kata sandi akun demo diketahui umum. Untuk penggunaan nyata, jalankan NocoReach dengan database baru tanpa data demo; lihat [Mulai](get-started.md#install).
