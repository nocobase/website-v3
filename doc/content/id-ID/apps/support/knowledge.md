---
title: "Basis pengetahuan"
description: "Basis pengetahuan NocoSupport: Help center untuk pelanggan, dokumen produk eksternal yang dibaca otomatis, dan artikel internal yang hanya dilihat tim Anda, serta cara agen menggunakan dan mengutipnya."
---

Basis pengetahuan digunakan bersama oleh tim Anda dan agen: staf dukungan mencari jawaban di dalamnya, agen mengutipnya dalam draf balasan dan balasan otomatis, serta pelanggan dapat mencari solusi sendiri di Help center. Buka **Knowledge** di sidebar. Halaman ini memiliki tiga tab di bagian atas: **Help center**, **External documents**, dan **Internal**.

![Tab Help center pada basis pengetahuan yang menampilkan artikel yang baru diperbarui dan artikel yang belum diperiksa akhir-akhir ini](https://static-docs.nocobase.com/v3/apps/support/knowledge.webp)

| Tab | Isi | Siapa yang dapat melihatnya | Cara agen menggunakannya |
| --- | --- | --- | --- |
| **Help center** | Artikel untuk pelanggan | Saat Help center terbuka, siapa saja tanpa perlu masuk | Dikutip dalam [draf balasan](summary-and-drafts.md#draft-a-reply) dan [balasan otomatis](auto-reply.md), lengkap dengan tautan ke artikelnya |
| **External documents** | Halaman yang dibaca dari situs dokumentasi produk Anda | Hanya agen; tidak muncul di Help center | Dikutip dalam draf balasan dan balasan otomatis, lengkap dengan tautan ke halaman aslinya |
| **Internal** | Artikel yang hanya dapat dilihat tim Anda, seperti prosedur internal dan langkah pemecahan masalah | Hanya tim Anda | Draf balasan dapat merujuknya tetapi tidak pernah menuliskan isinya secara langsung kepada pelanggan; balasan otomatis tidak membacanya |

Artikel **Help center** dan **Internal** ditulis dalam format Markdown dan disusun dalam folder, dan setiap kali disimpan akan membuat versi baru. Secara default, staf dukungan dapat membaca artikel dan menyarankan perubahan, sedangkan supervisor dapat mengedit dan mengelola basis pengetahuan.

<span id="help-center"></span>
## Help center

Help center adalah situs web publik di `<alamat aplikasi>/help` yang dapat diakses tanpa masuk. Pelanggan dapat mencari artikel, menelusuri folder di sisi kiri, dan berpindah dari satu artikel ke artikel berikutnya.

Konten Help center berasal dari artikel di ruang **Help center**. Pada menu tindakan di samping judul tab **Help center** di basis pengetahuan, Anda dapat menonaktifkan **Open the help center**; secara default opsi ini aktif. Ketika dinonaktifkan, Help center tidak lagi dapat diakses secara publik dan balasan otomatis berhenti membacanya.

Saat sebuah balasan atau balasan otomatis mengutip artikel bantuan, balasan tersebut diakhiri dengan "Reference:" diikuti tautan artikelnya. Tautan ini menggunakan [alamat publik](deploy-from-source.md#configure-before-going-live) `app.publicOrigin`, jadi pastikan Anda mengaturnya sebelum digunakan di produksi.

![Halaman publik Help center dengan daftar folder artikel di sisi kiri dan kotak pencarian di tengah](https://static-docs.nocobase.com/v3/apps/support/help-center.webp)

<span id="external-documents"></span>
## External documents

Jika Anda sudah memiliki situs web dokumentasi produk, Anda tidak perlu menyalinnya ke dalam basis pengetahuan. Tambahkan situs tersebut sebagai sumber di **External documents**, dan sistem akan membacanya secara berkala.

1. Klik **Add source** lalu pilih jenisnya: **Sitemap** (alamat sitemap, atau alamat situs web yang file `robots.txt`-nya mencantumkan sitemap) atau **Single page**.
2. Atur **Path prefix** (hanya membaca halaman di bawah folder tersebut) dan **Exclude paths** jika diperlukan.
3. Pilih frekuensi sinkronisasi: **Daily**, **Weekly**, atau **Manual only**.

Setiap sumber membaca maksimal 500 halaman dan mematuhi `robots.txt` situs tersebut. Saat sinkronisasi berjalan, progresnya ditampilkan dan Anda dapat menekan **Stop sync**; Anda juga dapat menekan **Sync now** kapan saja. Klik jumlah halaman untuk melihat setiap halaman yang terbaca beserta teksnya.

Konten yang dibaca disimpan secara terpisah. Konten tersebut tidak berubah menjadi artikel Help center atau artikel internal, dan hanya digunakan oleh agen. Saat agen mengutipnya, tautan akan mengarah ke halaman asli. Jika sinkronisasi gagal, sistem mengirimkan notifikasi kepada orang yang terakhir menyimpan sumber tersebut (**Document sync failed**). Ketika Anda menghapus suatu sumber, agen langsung berhenti menggunakan kontennya.

Menambah, mengubah, dan menyinkronkan sumber memerlukan izin untuk mengedit basis pengetahuan, yang secara default dimiliki oleh supervisor.

## Internal

Artikel di tab **Internal** hanya diperuntukkan bagi tim Anda. Gunakan bagian ini untuk hal-hal yang tidak boleh disampaikan langsung kepada pelanggan: prosedur internal, langkah pemecahan masalah, solusi sementara untuk masalah yang sudah diketahui, alur kerja sama dengan tim engineering, dan sebagainya. Cara kerjanya sama seperti Help center: disusun dalam folder, ditulis dalam Markdown, dan setiap penyimpanan membuat versi baru.

Artikel internal tidak pernah muncul di Help center. Saat agen [membuat draf balasan](summary-and-drafts.md#rules-for-writing-to-customers), agen dapat menjadikannya referensi, tetapi tidak pernah menuliskan teksnya kepada pelanggan. Balasan otomatis dan pencarian dari sisi pelanggan tidak membaca artikel internal.

Ketika sebuah artikel internal sudah layak dipublikasikan, olah kembali isinya ke dalam Help center. Saran untuk [celah pengetahuan](knowledge-gaps.md) juga dapat merekomendasikan langkah ini, atau menyarankan pembuatan artikel internal baru.

## Terus kembangkan basis pengetahuan

- **[Knowledge gaps](knowledge-gaps.md)**: pertanyaan yang tidak dapat dijawab agen saat membuat draf balasan dicatat sebagai celah pengetahuan, dan agen dapat menyarankan artikel mana yang perlu dilengkapi serta isi yang dapat ditulis.
- **[Insights](insights.md)**: ringkasan mingguan merangkum tema pertanyaan yang paling sering diajukan pelanggan pada minggu tersebut.
