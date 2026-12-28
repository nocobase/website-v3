---
title: Kapan perlu menulis plugin
metaDescription: "Tentukan kapan fitur NocoBase 3 perlu diekstrak menjadi plugin untuk penggunaan ulang lintas aplikasi atau modularitas satu aplikasi, serta pahami pengembangan plugin lokal di dalam workspace aplikasi."
---

Di NocoBase 3, plugin mengemas sebuah fitur sebagai modul independen yang dapat diadopsi oleh aplikasi sesuai kebutuhan. Ada dua alasan utama untuk menulis plugin: **penggunaan ulang kode** lintas aplikasi dan **pengorganisasian kode secara modular** dalam satu aplikasi. Salah satunya saja sudah cukup untuk membenarkan pembuatan plugin.

## 1. Penggunaan ulang kode

Ketika beberapa aplikasi berbagi kapabilitas yang sama, ekstrak bagian bersama tersebut ke dalam plugin alih-alih menyalin kode di berbagai repositori.

Sebagai contoh, jika beberapa aplikasi bisnis terintegrasi dengan penyedia SMS yang sama, enkapsulasi pengiriman pesan, konfigurasi penyedia, dan penanganan galat di dalam satu plugin. Setiap aplikasi menentukan kapan notifikasi dipicu (pesanan, persetujuan, peringatan) sambil berbagi satu implementasi yang terpelihara.

Perbaikan bug dan penyempurnaan tetap terpusat di dalam plugin, dan setiap aplikasi melakukan pembaruan sesuai jadwal masing-masing. Plugin mengekspos kontrak publik yang stabil; setiap aplikasi memiliki pengaturan logika bisnis dan konfigurasinya sendiri.

Sebelum membangun plugin baru, periksa apakah plugin bawaan atau komunitas yang sudah ada telah mencakup kapabilitas tersebut (lihat [Build dan publikasi](../delivery/build-and-publish.md)).

## 2. Pengorganisasian kode secara modular

Bahkan pada satu aplikasi saja, plugin membantu menjaga domain yang terus berkembang tetap terpisah dengan rapi. Mengelompokkan halaman, rute, layanan, dan migrasi basis data terkait dalam satu paket memperjelas batas modul serta mempermudah kepemilikan dan pembaruan.

Sebagai contoh, aplikasi dengan modul pesanan, inventaris, dan pelaporan dapat mengatur setiap domain di bawah `packages/`:

```text
my-app/
├── client/                        # Komposisi UI dan entrypoint aplikasi
├── server/                        # Komposisi server dan entrypoint aplikasi
├── packages/
│   ├── app-plugin-orders/         # Modul pesanan
│   ├── app-plugin-inventory/      # Modul inventaris
│   └── app-plugin-reports/        # Modul laporan
├── package.json
└── pnpm-workspace.yaml
```

Setiap plugin mengelola implementasi, entrypoint publik, konfigurasi, dan pengujiannya sendiri, sementara aplikasi menentukan plugin mana yang didaftarkan dan bagaimana semuanya disusun. Ketika plugin saling berkolaborasi (misalnya, laporan membaca data pesanan), komunikasikan melalui ServiceToken yang diekspor atau endpoint HTTP yang terdokumentasi, bukan dengan mengimpor berkas kode sumber privat.

## Mengembangkan plugin di dalam aplikasi

Mulailah dengan membuat dan memasang sebuah aplikasi (lihat [Membuat dan menjalankan aplikasi](../../../manual/start/create-and-start.md)). Aplikasi mendukung pnpm workspace secara bawaan: plugin lokal berada di bawah `packages/`, tertaut melalui `workspace:*`, serta dikembangkan, diuji, dan di-build bersama aplikasi—tanpa memerlukan checkout repositori framework NocoBase.

**Plugin lokal dapat melayani aplikasi saat ini saja tanpa perlu dipublikasikan ke npm.** Publikasikan hanya ketika beberapa repositori memerlukan manajemen versi dan distribusi secara independen. Cakupan plugin menyesuaikan fiturnya: plugin bisa saja hanya menyediakan satu perintah CLI atau komponen yang dapat digunakan ulang, atau menggabungkan halaman client, API server, job, dan migrasi basis data.

## Memilih struktur yang tepat

Plugin adalah salah satu alat pengorganisasian di antara beberapa pilihan lainnya. Halaman dan alur kerja sederhana yang spesifik pada satu aplikasi sebaiknya ditempatkan langsung di dalam aplikasi; fungsi bantu murni atau tipe bersama cocok sebagai modul biasa atau paket utilitas bersama. Pilih plugin ketika Anda menginginkan kapabilitas mandiri yang bersifat opsional (opt-in) dengan batas runtime yang jelas atau untuk penggunaan ulang lintas aplikasi.

- Selanjutnya, ikuti [Menulis plugin pertama Anda](first-plugin.md) untuk membuat kerangka (scaffold) plugin dan mempelajari rute API, halaman, menu, pengujian, serta pendaftaran di aplikasi secara menyeluruh.
- Setelah menjalankan plugin pertama Anda, tinjau [Struktur plugin](plugin-structure.md) untuk tata letak direktori lengkap, pemetaan kapabilitas, aturan dependensi, dan batas build.
- Ketika Anda siap berbagi dan mengelola versi lintas aplikasi, baca [Build dan publikasi](../delivery/build-and-publish.md).
