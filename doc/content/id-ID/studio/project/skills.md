---
title: Skills
metaDescription: "Kelola alur kerja eksekusi, skill umum tim, dan skill yang dikelola plugin—mencakup pembuatan, pengelolaan versi, serta pemasangan skill ke proyek atau dimensi kualitas."
---

Skills menyimpan konvensi desain, standar pengkodean, alur kerja multi-langkah, dan daftar periksa kualitas tim Anda sebagai aset yang dapat digunakan kembali, sehingga Agen mengikuti praktik yang konsisten di setiap eksekusi tanpa perlu prompt berulang.

![Skill umum di pustaka skill](https://static-docs.nocobase.com/studio-en-skills-20261126-bbe0105444.webp)

## Jenis skill

Di bawah **Agent Management › Skills**, skill dikelompokkan menjadi tiga kategori berdasarkan tujuan dan model pemeliharaannya:

| Kategori | Tujuan | Pemeliharaan dan ketersediaan edisi |
| --- | --- | --- |
| Alur kerja | Menentukan seluruh siklus hidup langkah demi langkah, mulai dari pengembangan dan tinjauan hingga pengiriman | Alur kerja bawaan **Standard** dan **Lightweight** bersifat hanya-baca; edisi Professional dan Enterprise mendukung pembuatan alur kerja kustom |
| Skill umum | Memandu tahap tertentu (seperti desain, implementasi, tinjauan, atau gaya komentar) dan dimuat pada setiap eksekusi | Tim dapat membuat, mengimpor, mengelola versi, dan mengekspornya; skill umum bawaan yang telah diedit tetap mempertahankan versi kustom tim Anda |
| Dikelola plugin | Skill khusus yang dibundel bersama plugin, seperti dimensi dan prosedur pengujian kualitas bawaan | Bersifat hanya-baca; diperbarui secara otomatis mengikuti plugin |

Skill bawaan mengikuti dua aturan perlindungan bergantung pada sumbernya:

- **Alur kerja bawaan dan skill yang dikelola plugin**: Selalu bersifat hanya-baca untuk melindungi alur kerja pengiriman inti dan mesin pengujian kualitas. Untuk menyesuaikan langkah atau pemeriksaan, buat alur kerja kustom atau skill umum baru, lalu pasang di pengaturan proyek atau kualitas Anda.
- **Skill umum bawaan**: Dapat diedit agar selaras dengan konvensi tim Anda. Setelah dimodifikasi, versi kustom Anda akan dipertahankan dan tidak akan ditimpa saat Studio diperbarui di masa mendatang.

## Membuat dan mengimpor skill

1. Buka **Agent Management › Skills** lalu klik **New skill**.
2. Masukkan `name`, `description`, dan isi instruksi skill, lalu lampirkan berkas referensi atau skrip yang diperlukan (disusun mengelilingi `SKILL.md` dan berkas pendukungnya).
3. Sebagai alternatif, Anda juga dapat mengimpor paket ZIP dalam format Agent Skills.

Saat Agen menanyakan atau memperbarui skill tim atas nama seorang anggota, Agen sepenuhnya mematuhi izin skill anggota tersebut. Skill yang bersifat hanya-baca tidak dapat diedit melalui UI maupun oleh Agen.

## Publikasi versi

Setelah mengedit skill tim, klik **Save new version** untuk memublikasikannya. Anda dapat membuka riwayat versi kapan saja untuk memeriksa revisi sebelumnya atau mengekspor arsip ZIP sebagai cadangan maupun migrasi lintas instans.

Untuk mengembalikan skill umum bawaan yang sudah diedit ke pembaruan sistem otomatis:

1. Buka detail skill dan tinjau perbedaan (diff) antara versi tim Anda dan versi bawaan terbaru.
2. Ekspor cadangan ZIP terlebih dahulu jika Anda ingin menyimpan perubahan kustom tersebut.
3. Klik **Sync to latest built-in**. Begitu isinya kembali sama dengan versi bawaan, pembaruan Studio di masa mendatang akan memperbaruinya secara otomatis lagi.

## Memasang skill

Pasang skill pada cakupan tempat skill tersebut perlu berlaku:

- **Proyek yang sudah ada**: Atur alur kerja default proyek dan skill tetap di [Alur kerja](workflows.md).
- **Semua proyek (global)**: Untuk standar yang wajib diikuti setiap proyek, aktifkan pemasangan global di detail skill umum tersebut.
- **Default untuk proyek baru**: Di detail alur kerja, klik **Set as default for new projects** (hanya satu alur kerja default yang dapat aktif pada satu waktu). Di detail skill umum, aktifkan **Auto-attach to new projects** untuk masing-masing skill.
- **Dimensi kualitas**: Pada Enterprise Edition, tautkan skill kustom ke masing-masing dimensi kualitas di [Pengaturan kualitas](../quality/settings.md). Setiap eksekusi pengujian mengunci versi skill yang aktif saat pengujian dimulai, sehingga perubahan setelahnya hanya berlaku pada eksekusi berikutnya.
