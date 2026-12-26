---
title: "Company signals"
description: "Agen Company signals memeriksa web setiap hari untuk mencari berita tentang perusahaan pelanggan Anda, mencatatnya di halaman perusahaan, dan memberi tahu tenaga penjualan terkait."
---

Agen Company signals memantau perusahaan pelanggan Anda di web, mencatat perubahan yang perlu diperhatikan tenaga penjualan di halaman perusahaan, dan memberi tahu pihak-pihak terkait. Agen ini tidak pernah mencari informasi pribadi individu.

## Sinyal perusahaan

Agen Company signals menemukan sinyal perusahaan berupa **Funding**, **Hiring**, **Executives**, **Major news**, dan **Risk** dalam 30 hari terakhir, masing-masing lengkap dengan halaman web yang dibaca sebagai sumbernya. Berita rutin tidak dianggap sebagai sinyal.

Kartu **Signals** di bagian detail perusahaan menampilkan sinyal terbaru, sementara **All signals** membuka daftar lengkapnya. Pilih **Dismiss** untuk sinyal yang tidak relevan agar tidak muncul lagi.

![Halaman perusahaan dengan ringkasan, linimasa, dan detailnya, termasuk kartu Signals](https://static-docs.nocobase.com/v3/apps/crm/company-detail.webp)

Sinyal baru akan ditulis ke linimasa perusahaan dan diberitahukan kepada penanggung jawab perusahaan serta penanggung jawab peluang terbukanya. Sinyal tidak pernah mengubah field perusahaan. Jika **The daily check** aktif untuk [Opportunity follow-up](opportunity-follow-up.md), sinyal baru selain perekrutan (hiring) akan membuat pemeriksaan berikutnya menindaklanjuti peluang terbuka perusahaan tersebut.

## Kapan agen memeriksa

- **The daily check**: setelah diaktifkan administrator, setiap hari pukul 08.00 agen memeriksa perusahaan yang memiliki peluang terbuka serta perusahaan yang ditandai **Watch**, masing-masing paling banyak seminggu sekali dan maksimal 100 perusahaan per hari. Sakelarnya berada di [Mengelola agen](agents.md#automatic-triggers).
- **Watch**: klik **Watch** di bawah nama perusahaan untuk menambahkan perusahaan tersebut ke pemeriksaan harian.
- **Check now**: klik tombol ini di bawah nama perusahaan untuk langsung mencari informasi perusahaan di web saat itu juga.

Hanya pengguna yang memiliki izin akses untuk mengedit perusahaan yang dapat memantaunya (**Watch**) atau memeriksanya langsung (**Check now**).

## Model yang dibutuhkan

Agen Company signals melakukan pencarian web menggunakan modelnya sendiri, yang dipilih di bagian **Settings** pada halamannya; lihat [Model, skill, dan instruksi](agents.md#models-skills-and-instructions). Untuk daftar model yang mendukung pencarian web, lihat [Pencarian web](agents.md#web-search).

Kriteria hal yang dianggap sebagai sinyal tertulis di dalam [skill](agents.md#skills) `company-signals`.
