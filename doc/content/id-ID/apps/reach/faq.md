---
title: Pertanyaan umum (FAQ)
description: Jawaban atas pertanyaan umum tentang AI, data, biaya, penerbitan, dan deployment NocoReach.
---

## Apakah AI akan mengubah situs web atau menerbitkan artikel dengan sendirinya?

Tidak. Perubahan situs web dan artikel harus ditinjau oleh penanggung jawab tugas atau administrator, dan hanya diterbitkan setelah disetujui. Balasan komunitas dan email pembangunan tautan hanyalah draf, yang Anda kirim sendiri. Lihat [Eksekusi dan tinjauan](execution-and-review.md).

## Model AI apa yang dapat saya gunakan?

Model apa pun yang ditambahkan administrator di layanan model. Analisis harian, penyuntingan dan saran, serta panel percakapan masing-masing dapat memakai model yang berbeda. Tugas dikerjakan oleh Claude Code atau Codex di komputer Anda. Lihat [Pengelolaan agen](agents.md).

## Apa yang berfungsi tanpa model AI?

Koneksi data, halaman data, audit situs, situasi terkini, dan hasil semuanya berfungsi, dan Anda dapat membuat serta menyelesaikan tugas secara manual. Analisis harian, penyusunan dan penulisan ulang dengan AI, serta percakapan cloud memerlukan layanan model. Agar agen mengerjakan tugas, Anda hanya memerlukan [lingkungan eksekusi](agents.md#runtimes).

## Berapa biaya NocoReach?

NocoReach open source dan gratis. Yang Anda bayar adalah layanan pihak ketiga pilihan Anda: model AI, akun Claude Code atau Codex, serta secara opsional DataForSEO dan X API. Untuk dua yang terakhir, Anda dapat menetapkan batas bulanan. Lihat [Biaya dan kuota](connections.md#costs-and-quotas).

## Dapatkah digunakan tanpa DataForSEO?

Ya. Trafik, peristiwa, performa pencarian, audit situs, GitHub, unduhan, forum, dan Hacker News tidak bergantung padanya. Kata kunci, backlink, pertanyaan dan penyebutan merek di pencarian AI, Google Trends, Reddit, dan YouTube memerlukannya.

## Di mana data saya disimpan?

Di database dan server yang Anda deploy sendiri. Saat analisis dan tugas berjalan, konten yang terkait dikirim ke penyedia model atau agen pilihan Anda. Kredensial sumber data disimpan dalam bentuk terenkripsi.

## Mengapa hari ini tidak ada peluang baru?

Perubahan datanya mungkin belum cukup untuk menjadi peluang, atau ada masalah pada data atau analisis. Periksa secara berurutan:

1. apakah analisis harian hari ini berhasil, di **Pengaturan › Proses otomatis**;
2. apakah sumber data tersinkron, di [Kesehatan data](connections.md#data-health);
3. apakah masih ada perubahan yang dilacak, di **Peluang › Dipantau**;
4. apakah terlalu banyak [aturan analisis](daily-analysis.md#adjust-the-rules) dinonaktifkan, atau sumber data yang diperlukannya tidak ada.

## Mengapa tugas saya belum dimulai?

Tugas baru dimulai setelah Anda mengeklik **Mulai** di halamannya. Jika sudah dikonfirmasi tetapi masih dalam antrean, biasanya tidak ada lingkungan eksekusi yang online: pastikan komputernya menyala dan online, dan Runner berjalan.

## Mengapa beberapa menu tidak ada?

Halaman data baru muncul setelah sumber datanya terhubung. Jika sudah terhubung tetapi Anda tetap tidak melihatnya, minta administrator memeriksa [peran](members-and-keys.md#roles-and-what-they-can-do) Anda.

## Mengapa angkanya berbeda dari Google?

Ada tiga penyebab umum. Halaman Trafik secara default tidak menyertakan bot yang dikenali, jadi beralihlah ke **All traffic** sebelum membandingkan. Data Search Console terlambat 2–3 hari dan tidak memuat kueri yang sangat jarang dicari. Atau rentang waktu atau properti di kedua sisi berbeda.

## Mengapa otorisasi Google kedaluwarsa setiap beberapa hari?

Aplikasi di Google Cloud masih dalam pengujian, dan dalam status itu otorisasi kedaluwarsa setiap 7 hari. Di “Audiens”, publikasikan aplikasi ke produksi, lalu otorisasi lagi.

## Dapatkah saya mengelola beberapa situs web?

Ya. [Tambahkan proyek](projects-network-schedules.md#several-projects) untuk setiap situs web; data, peluang, dan tugasnya terpisah.

## Dalam bahasa apa AI menulis?

Analisis, peluang, dokumen tugas, dan memori proyek menggunakan **Bahasa konten AI** proyek, yang dapat Anda ubah di pengetahuan proyek. Artikel menggunakan bahasa yang dipilih dalam tugas. Setiap orang memilih bahasa antarmukanya sendiri di menu akun, dan keduanya tidak saling memengaruhi.

## Apakah repositori kode selain GitHub didukung?

Saat ini, perubahan situs web hanya dapat diajukan sebagai PR GitHub. Dengan host kode lain, Anda dapat menerbitkan artikel melalui [API artikel](publishing-targets.md#blog-cms), atau meminta agen membuat dokumen dan mengubah situs web sendiri.

## Mengapa kunci yang tersimpan tidak berfungsi lagi?

NocoReach mengenkripsi kredensial tersimpan dengan kunci enkripsi (`secrets.keys`) di `config.yml`. Jika `config.yml` hilang atau dibuat ulang, kredensial itu tidak dapat dibaca. Pulihkan `config.yml` dari cadangan; jika tidak ada, masukkan lagi kunci model dan hubungkan ulang setiap sumber data.

## Bagaimana jika saya lupa kata sandi administrator?

Administrator lain dapat mengatur ulangnya di **Pengaturan › Anggota & peran**. Jika Anda menginstal dengan Docker, kata sandi yang pertama kali dibuat disimpan di `~/.nocoreach/.env`.

## Bagaimana cara menghapus data dan memulai dari awal?

Jika menjalankan dari kode sumber, hentikan NocoReach, hapus direktori `storage/`, dan pertahankan `config.yml`; start berikutnya membuat database kosong. Dengan Docker, hapus menggunakan `--uninstall --purge` lalu instal lagi. Kedua cara ini menghapus semua data, jadi buat cadangan terlebih dahulu. Jika Anda memakai PostgreSQL atau MySQL sendiri, kosongkan juga database itu.
