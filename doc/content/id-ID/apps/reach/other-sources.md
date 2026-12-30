---
title: Hubungkan sumber data lain
description: Hubungkan konten situs web, repositori GitHub, paket, forum, dan platform sosial, serta baca Bilibili dan Xiaohongshu dengan pengumpul Anda sendiri.
---

Selain Google dan DataForSEO, sumber data lain juga dihubungkan di **Pengaturan › Sumber data**. Panel masing-masing memeriksa isian Anda terlebih dahulu dan menampilkan contoh data yang dibaca, sehingga Anda dapat memastikannya benar sebelum menghubungkan.

<span id="website-content"></span>
## Konten situs web

Masukkan alamat situs web Anda, dan NocoReach membaca peta situsnya, mencantumkan setiap halaman, serta mengenali blog dan dokumentasi. Anda dapat memasukkan hingga 5 alamat, seperti situs utama dan situs dokumentasi. Halaman dibaca ulang seminggu sekali dan dipakai untuk [Halaman](pages-and-audit.md), audit situs, dan menentukan apakah suatu subjek sudah dibahas.

<span id="github-and-packages"></span>
## GitHub dan paket

**Repositori GitHub**: masukkan alamat repositori publik untuk membaca bintang, fork, issue, dan rilisnya. Untuk melihat kunjungan, clone, dan Discussions, berikan juga token fine-grained hanya-baca khusus untuk repositori itu; panel menunjukkan cara membuatnya. GitHub hanya menyimpan data trafik 14 hari, jadi hubungkan sejak awal.

**Paket**: masukkan nama atau alamat paket di npm, PyPI, atau Docker Hub, hingga 10 per proyek. PyPI menyediakan 180 hari terakhir; Docker Hub hanya memiliki total kumulatif, jadi kenaikan harian dihitung sejak Anda menghubungkannya.

<span id="community-platforms"></span>
## Platform komunitas

| Platform | Cara menghubungkan | Catatan |
| --- | --- | --- |
| Forum | Masukkan alamat forum Discourse | Hanya membaca kategori publik dan tidak menyimpan nama pengguna |
| Hacker News | Masukkan hingga 5 nama produk atau domain | Tidak perlu akun; melengkapi riwayat hampir setahun setelah terhubung |
| Reddit | Masukkan hingga 5 nama produk | Dicari seminggu sekali melalui DataForSEO |
| YouTube | Masukkan hingga 5 istilah pencarian | Dibaca melalui DataForSEO |
| Google Trends | Masukkan nama produk Anda; pesaing diambil dari halaman **Pesaing** | Dicari seminggu sekali melalui DataForSEO |
| X | Masukkan Bearer Token dari konsol developer X | Dikenai biaya per kiriman; batas bulanan dapat ditetapkan |
| Discord | Buat bot, aktifkan Message Content Intent, dan undang ke server | Hanya memerlukan izin View Channels dan Read Message History |
| Slack | Buat aplikasi internal dan masukkan Bot User OAuth Token-nya, yang diawali `xoxb-` | Scope: `channels:read`, `channels:history`, dan `channels:join` |

Untuk Discord dan Slack, pilih hingga 10 saluran masing-masing. Saluran dibaca sekali sehari, dan pembacaan pertama mencakup 14 hari terakhir. Pesan disimpan 30 hari, tanpa penulisnya.

Jika nama produk Anda adalah kata umum, hasilnya akan memuat konten yang tidak terkait. Gunakan domain Anda atau tambahkan kata penjelas agar hasilnya lebih tepat.

<span id="your-own-collector"></span>
## Pengumpul Anda sendiri

Bilibili dan Xiaohongshu tidak memiliki API terbuka untuk membaca, jadi Anda perlu menjalankan pengumpul di komputer atau server yang Anda kelola. Pengumpul hanya membaca konten publik dan tidak pernah memposting atau berkomentar.

1. Letakkan direktori `collectors/` dari repositori NocoReach di komputer tersebut dan jalankan seperti dijelaskan untuk [Bilibili](https://github.com/nocobase/NocoReach/blob/main/docs/BILIBILI-COLLECTOR.md) atau [Xiaohongshu](https://github.com/nocobase/NocoReach/blob/main/docs/XIAOHONGSHU-COLLECTOR.md).
2. Pastikan server NocoReach dapat menjangkau pengumpul. Gunakan HTTPS untuk akses jarak jauh.
3. Buka platform tersebut di **Sumber data**, masukkan alamat dan token akses pengumpul, lalu istilah pencariannya.

Bilibili dibaca otomatis setiap hari. Xiaohongshu memerlukan browser yang sudah masuk, dan hanya dibaca saat Anda mengeklik **Baca sekarang**. Sebelum memakainya, pastikan hal ini mematuhi aturan platform dan ketentuan di tempat Anda.
