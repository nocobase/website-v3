---
title: Halaman dan audit situs
description: Lihat data trafik dan pencarian setiap halaman di satu tempat, temukan masalah teknis di situs web Anda, dan periksa performa satu halaman.
---

Halaman-halaman ini menjawab dua pertanyaan: halaman mana yang mendatangkan kunjungan, dan mana yang memiliki masalah untuk diperbaiki. Centang halaman atau masalah untuk langsung menyerahkannya ke agen.

## Daftar halaman

**Halaman** menggabungkan data GA4 dan Search Console menurut alamat dan membandingkannya dengan periode sebelumnya, sehingga halaman yang kehilangan kunjungan mudah ditemukan. Cari menurut alamat, atau filter menurut situs atau direktori.

![Daftar halaman, dengan kunjungan, klik pencarian, dan perubahan setiap halaman](https://static-docs.nocobase.com/v3/apps/reach/en/pages.webp)

Klik sebuah halaman untuk melihat tren, sumber, kueri yang menghasilkan klik, dan tugas yang pernah mengubahnya.

## Masalah audit

**Audit situs** memeriksa halaman yang tercantum di [Konten situs web](other-sources.md#website-content) dan membagi masalah menjadi kritis, peringatan, dan pemberitahuan. Yang diperiksa:

- halaman yang tidak dapat dibuka atau dialihkan ke domain lain;
- judul, deskripsi, atau judul utama yang tidak ada, ganda, atau panjangnya tidak sesuai;
- halaman yang keliru disetel noindex, atau yang canonical-nya mengarah ke halaman lain;
- isi yang terlalu pendek, gambar tanpa teks alternatif, dan halaman yang tidak ditautkan halaman lain.

![Halaman Audit situs, mencantumkan masalah menurut tingkat keparahan dan jumlah halaman yang terdampak](https://static-docs.nocobase.com/v3/apps/reach/en/site-audit.webp)

Audit menggunakan halaman yang sudah dibaca, jadi tidak ada biaya. Halaman dibaca ulang setiap minggu, dan Anda dapat mengeklik **Baca semua halaman lagi** kapan saja.

Centang masalah dan klik **Serahkan ke agen**, lalu semuanya menjadi satu tugas tempat agen mengubah kode sumber situs web dan membuka PR. Setelah perbaikan tayang, pembacaan berikutnya memeriksa apakah masalahnya sudah hilang.

## Pemeriksaan performa

Tab **Performa** menjalankan Lighthouse pada satu halaman dan memberi skor terpisah untuk ponsel dan komputer pada performa, aksesibilitas, praktik terbaik, dan SEO, beserta hal yang dapat diperbaiki. Skor 90 ke atas berarti baik, 50–89 perlu diperbaiki, dan di bawah 50 buruk.

![Halaman Pemeriksaan performa, dengan skor Lighthouse setiap halaman](https://static-docs.nocobase.com/v3/apps/reach/en/performance.webp)

Pemeriksaan berjalan melalui [DataForSEO](dataforseo.md) dan dikenai biaya per pemeriksaan. Centang hasil untuk menyerahkan perbaikannya ke agen.
