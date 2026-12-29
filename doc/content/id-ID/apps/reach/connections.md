---
title: Ringkasan sumber data
description: Ketahui sumber data yang dapat dihubungkan NocoReach, biaya dan batasannya, serta periksa sinkronisasinya di Kesehatan data.
---

Analisis NocoReach bertumpu pada data yang Anda hubungkan. Sumber data dihubungkan per proyek, dan data yang tersinkron disimpan di database Anda sendiri, sehingga makin lama berjalan, makin banyak riwayat yang dapat dibandingkan. Menu sumber data yang belum terhubung tidak ditampilkan.

![Halaman Sumber data, mencantumkan sumber data yang terhubung dan tersedia menurut kategori](https://static-docs.nocobase.com/v3/apps/reach/en/connections.webp)

## Sekilas sumber data

| Sumber data | Yang disediakan | Yang diperlukan |
| --- | --- | --- |
| [Google (GA4, Search Console)](google.md) | Trafik, peristiwa, dan performa pencarian | Otorisasi dari akun Google |
| [Konten situs web](other-sources.md#website-content) | Daftar halaman dan audit situs | Alamat situs web Anda |
| [DataForSEO](dataforseo.md) | Kata kunci, pesaing, pencarian AI, dan backlink, ditambah Reddit, YouTube, dan Google Trends | Akun API, dibayar sesuai pemakaian |
| [Repositori GitHub](other-sources.md#github-and-packages) | Bintang, issue, rilis, trafik, dan diskusi | Alamat repositori publik; token hanya-baca untuk trafik dan diskusi |
| [npm, PyPI, Docker Hub](other-sources.md#github-and-packages) | Unduhan | Nama paket |
| [Forum, Hacker News](other-sources.md#community-platforms) | Topik, kiriman, dan komentar | Alamat forum, atau nama produk Anda |
| [X, Discord, Slack](other-sources.md#community-platforms) | Penyebutan, pesan, dan pertanyaan | Token Anda sendiri |
| [Bilibili, Xiaohongshu](other-sources.md#your-own-collector) | Video dan catatan | Pengumpul yang Anda deploy sendiri |
| Pesaing | Halaman baru dan versi baru | Alamat situs web dan repositori pesaing |

Kode sumber situs web dan CMS blog, yang dipakai untuk menerbitkan perubahan dari agen, juga dihubungkan di halaman ini; lihat [Tujuan penerbitan](publishing-targets.md).

Jika tidak ingin menghubungkannya satu per satu, NocoReach dapat mencarinya di situs web Anda, atau Anda dapat menyerahkan pekerjaan ini ke agen di komputer Anda; lihat [Mulai](get-started.md#connect-your-first-data-source).

<span id="costs-and-quotas"></span>
## Biaya dan kuota

Sebagian besar sumber data gratis. Yang berikut ini dikenai biaya sesuai pemakaian, dan Anda membayar langsung ke pihak ketiga:

- **DataForSEO**: dikenai biaya per pencarian. Anda dapat menetapkan anggaran bulanan, dan pencarian berhenti saat anggaran habis;
- **X API**: dikenai biaya menurut jumlah kiriman yang dibaca, sekitar $0,005 per kiriman. Anda dapat menetapkan batas bulanan;
- **Model AI**: dikenai biaya per token; lihat [Penggunaan](agents.md#usage).

Biaya bulan ini ditampilkan di panel setiap sumber data.

<span id="data-health"></span>
## Kesehatan data

**Kesehatan data** mencantumkan seberapa sering setiap sumber data diperbarui, statusnya, sinkronisasi terakhir yang berhasil, tanggal data terakhirnya, dan sinkronisasi berikutnya.

![Halaman Kesehatan data, dengan status dan sinkronisasi terakhir setiap sumber data](https://static-docs.nocobase.com/v3/apps/reach/en/data-health.webp)

Sinkronisasi yang gagal dicoba lagi secara otomatis. Jika sebuah sumber data gagal lebih dari sehari, datanya mungkin tidak ada dalam peluang dan perubahan yang dipantau. Ikuti petunjuk yang ditampilkan, seperti mengotorisasi lagi atau mengganti token, lalu coba lagi.
