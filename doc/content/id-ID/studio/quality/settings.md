---
title: Pengaturan kualitas
metaDescription: "Konfigurasikan pemicu pengujian otomatis dan penanggung jawabnya, bahasa skenario inti, dimensi kualitas yang aktif, serta standar dimensi kustom untuk sebuah proyek."
---

Manajer proyek menggunakan **Quality › Settings** untuk mengatur kapan pengujian berjalan otomatis, dimensi mana yang dijalankan, bahasa apa yang digunakan untuk skenario inti baru, serta standar dimensi kustom mana yang berlaku pada proyek.

![Memilih penanggung jawab setelah mengaktifkan pengujian harian otomatis](https://static-docs.nocobase.com/studio-en-quality-20261126-038f8c97d6.webp)

<span id="settings-by-test-type"></span>

## Pemicu pengujian otomatis

Buka tab **Quality › Settings** di proyek untuk mengonfigurasi aturan pemicu dan dimensi default bagi tiap jenis pengujian (lihat [Empat jenis pengujian](overview.md#test-types) untuk detail cakupannya):

| Jenis pengujian | Opsi yang dapat dikonfigurasi |
| --- | --- |
| Daily | Sakelar aktif/nonaktif, waktu eksekusi harian, jumlah minimum tugas selesai untuk memicu, dimensi yang disertakan |
| Release | Sakelar pemicu otomatis, jumlah tugas baru yang menunggu rilis untuk memicu, dimensi yang disertakan |
| Project | Frekuensi jadwal (Off / Weekly / Monthly), hari dalam minggu atau tanggal dalam bulan, waktu eksekusi, dimensi yang disertakan |
| Custom | Dimensi yang dipilih secara default (tetap dapat diubah saat menjalankan secara manual) |

Pengujian otomatis nonaktif secara default pada proyek baru. Saat Anda mengaktifkan pemicu otomatis, pilih **Owner** pada baris yang sama lalu simpan. Secara default, kolom ini diisi pemimpin proyek, atau Anda dapat menunjuk anggota mana pun yang memiliki akses proyek serta izin membuat tugas dan menjalankan pengujian kualitas. Pengujian Custom selalu menjadi tanggung jawab anggota yang menjalankannya.

Jika akun penanggung jawab yang dikonfigurasi dinonaktifkan atau kehilangan akses proyek, eksekusi otomatis untuk jenis pengujian tersebut akan dijeda dan ringkasan Quality menampilkan peringatan lengkap dengan penjelasannya serta tombol **Change owner**.

<span id="scenario-language"></span>

## Bahasa skenario

Konfigurasikan **Scenario language** di bawah **Quality › Settings** untuk menentukan bahasa yang dipakai saat membuat deskripsi skenario inti baru. Biarkan kosong untuk mengikuti bahasa default instans Studio Anda.

Untuk lokasi penyimpanan skenario inti dan cara pembaruannya, lihat [Memelihara skenario inti](overview.md#maintain-core-scenarios).

## Mengelola dimensi

Kriteria default untuk keenam dimensi bawaan dijelaskan di [Enam dimensi](overview.md#six-dimensions). Di **Quality › Settings**, sesuaikan dimensi dengan kebutuhan proyek Anda:

- **Mengaktifkan dan mengonfigurasi dimensi bawaan**: Dimensi Fungsional selalu aktif. Untuk lima dimensi lainnya (Izin, Keamanan, Performa, Kualitas kode, dan Pengalaman pengguna), pilih jenis pengujian mana saja yang menyertakannya serta periksa atau ganti [Skill](../project/skills.md) yang terikat padanya.
- **Menambahkan dimensi kustom**: Klik untuk menambahkan dimensi baru, masukkan nama, pilih skill dari pustaka Anda, dan tentukan jenis pengujian yang berlaku—cocok untuk audit khusus proyek seperti daftar periksa kepatuhan atau standar industri.

<span id="customize-dimension-standards"></span>

## Menyesuaikan standar dimensi

Skill bawaan yang disediakan plugin Quality bersifat baca-saja. Untuk mengubah ambang kelulusan atau daftar periksa audit pada suatu dimensi:

1. Buat skill standar berisi aturan tim Anda di bawah **Agent management › Skills** (lihat [Skills](../project/skills.md) untuk cara penulisan dan pengelolaan versi).
2. Buka **Quality › Settings** di proyek, tautkan skill kustom Anda ke dimensi tujuan, lalu simpan.

Sebagai contoh, anggaran performa default dimensi Performa tersimpan di berkas `budgets.json` milik skill-nya (dengan latensi P95 API default ≤ 500 ms). Gandakan skill tersebut, ubah ambangnya menjadi 800 ms, lalu tautkan ke dimensi Performa proyek Anda—semua pengujian berikutnya akan dievaluasi terhadap batas 800 ms.

Penggantian skill suatu dimensi hanya berlaku untuk pengujian yang baru dijalankan. Pengujian yang sudah dibuat tetap terkunci pada versi skill yang aktif saat dibuat, dan hasil historis tidak pernah ditulis ulang. Lihat [Enam dimensi](overview.md#six-dimensions) untuk standar bawaan.
