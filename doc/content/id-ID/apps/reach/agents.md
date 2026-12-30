---
title: Pengelolaan agen
description: Lihat model atau agen mana yang mengerjakan setiap jenis pekerjaan, hubungkan Claude Code atau Codex di komputer Anda, siapkan layanan model, dan periksa penggunaan.
---

NocoReach menggunakan dua jenis AI. Model cloud menangani analisis harian, saran penyuntingan, dan percakapan; agen lokal menulis artikel, mengubah situs web, dan membuka PR. **Tim AI › Agen** menunjukkan siapa yang mengerjakan setiap jenis pekerjaan, apakah dapat digunakan sekarang, dan apa yang harus dilakukan jika ada masalah.

![Halaman Agen, dengan model untuk setiap jenis pekerjaan dan status agen lokal](https://static-docs.nocobase.com/v3/apps/reach/en/agents.webp)

| Pekerjaan | Dikerjakan oleh | Yang dilakukan |
| --- | --- | --- |
| **Analisis harian** | Model cloud | Menemukan peluang setiap hari dan merapikan pengetahuan proyek setiap minggu |
| **Penyuntingan dan saran** | Model cloud, secara default sama dengan analisis harian | Menulis ulang teks terpilih, menyusun tugas baru, serta menyarankan kata kunci dan pesaing |
| **Panel percakapan** | Model cloud, secara default sama dengan analisis harian | Menjawab pertanyaan |
| **Tugas** | Agen lokal | Menulis artikel, membuat draf balasan komunitas, mengubah situs web, dan membuka PR |

<span id="local-agents"></span>
## Agen lokal

Agen lokal menggunakan Claude Code atau Codex di komputer atau server Anda, dan pemakaiannya dihitung pada akun yang masuk di sana. Aktifkan agen lokal dan jadikan default proyek, maka agen itu mengerjakan setiap tugas yang tidak memiliki pilihan agen lain. Anda juga dapat mengubah agen di **Properti** tugas.

Anda dapat mengaktifkan beberapa agen, misalnya satu yang menulis konten dengan Claude Code dan satu yang mengubah situs web dengan Codex.

Jika tugas gagal, alasannya ditampilkan di sini, seperti alat yang belum masuk, kuota habis, model tidak tersedia, atau alat yang tidak ada; lihat [Coba lagi setelah gagal](execution-and-review.md#retry-after-a-failure).

<span id="runtimes"></span>
## Lingkungan eksekusi

Lingkungan eksekusi adalah komputer atau server yang sudah terpasang Runner. Runner menerima tugas dari NocoReach dan memanggil Claude Code atau Codex di mesin tersebut.

1. Instal Claude Code atau Codex di komputer dan masuk. Untuk mengubah situs web Anda, masuk juga ke akun GitHub yang dapat menulis ke repositori.
2. Di halaman **Agen**, klik **Tambah lingkungan eksekusi**, salin perintah yang ditampilkan, dan jalankan di komputer tersebut.
3. Setelah halaman menampilkan **Daring**, lingkungan siap digunakan.

Komputer harus tetap menyala dan online. Selama komputer offline, tugas menunggu dalam antrean.

Lingkungan eksekusi dapat dibagikan ke tim atau hanya untuk pemiliknya. Jika dibagikan, tugas anggota lain juga memakai akun yang masuk di komputer itu. Untuk pengaturan lainnya, lihat [Runtime](../../manual/foundation/runtimes.md).

<span id="model-services"></span>
## Layanan model

Di tab **Layanan model**, tambahkan penyedia, masukkan kunci API, dan aktifkan model yang Anda inginkan setelah pengujian berhasil. Untuk penyedia yang didukung, lihat [Konfigurasi model AI](../../manual/foundation/models.md).

Analisis harian, penyuntingan dan saran, serta panel percakapan masing-masing dapat menggunakan model yang berbeda. Analisis harian mengolah banyak konten setiap hari, sedangkan penyuntingan dan saran sering dipanggil, jadi pilih masing-masing menurut kualitas dan harga.

<span id="usage"></span>
## Penggunaan

Tab **Penggunaan** menampilkan jumlah panggilan, token, dan biaya menurut model dan agen. Isi harga satuan setiap model agar biayanya dapat diperkirakan.

Ini hanya mencakup penggunaan AI. Untuk biaya pencarian data, lihat [Sumber data](connections.md#costs-and-quotas). Untuk informasi selengkapnya, lihat [Penggunaan](../../manual/foundation/usage.md).
