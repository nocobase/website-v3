---
title: "NocoBase 2 dan NocoBase 3"
deprecated: true
---

## Produk dan pendekatan pengembangan

NocoBase 2 utamanya mengelola halaman no-code, definisi koleksi, izin, dan alur kerja melalui konfigurasi platform. Aplikasi NocoBase 3 Core memelihara halaman, API, logika bisnis, dan migrasi basis data sebagai kode sumber aplikasi. Core menyediakan runtime, pustaka fondasi, dan plugin sebagai paket npm, sementara Skills memandu agen dalam menggunakannya.

Agen maupun manusia dapat memelihara kode aplikasi. Perubahan kode melewati branch, peninjauan, pengujian, dan deployment. Data administrasi sehari-hari, seperti pengguna dan penetapan peran, tetap dapat disimpan di basis data dan dikelola melalui halaman yang dihubungkan oleh aplikasi; perubahan semacam ini tidak selalu memerlukan penyuntingan kode. Lihat [Apa yang disediakan Core](core-capabilities.md) untuk batas antara kapabilitas fondasi dan pengembangan bisnis.

## AI Portal dan aplikasi Core

[AI Portal](https://nocode.docs.nocobase.com/ai-builder/ai-portal/) membangun antarmuka kustom di atas data, autentikasi, izin, dan API yang disediakan oleh platform no-code. Proyek Portal sendiri utamanya berupa kode klien. Agen pendampingnya juga dapat menggunakan alat platform untuk membuat koleksi dan mengonfigurasi izin.

Aplikasi V3 Core memelihara klien, API server, layanan bisnis, dan migrasi basis datanya di dalam repositorinya sendiri sambil menggunakan ulang kapabilitas Core. Perbedaannya terletak pada struktur aplikasi dan cara backend dipelihara, bukan sekadar apakah AI yang menulis kode. V3 tidak membawa serta antarmuka pembuatan halaman dan pemodelan data no-code milik V2. Lihat [Tabel dan inisialisasi data](../../core/developing-apps/data-models-and-migrations.md) untuk perubahan skema.

## Pemetaan fitur

| NocoBase 2 | NocoBase 3 | Catatan |
| --- | --- | --- |
| Pengguna, peran, dan izin | Plugin autentikasi, pengguna, dan otorisasi, ditambah tiga plugin untuk cakupan data bawaan, aturan berbagi, dan aturan pembatasan | Templat bawaan mendaftarkan plugin terkait; hubungkan halaman administrasi sesuai kebutuhan serta definisikan operasi bisnis dan cakupan data |
| Sumber data dan koleksi | Pustaka fondasi basis data dan migrasi; basis data eksternal dihubungkan sebagai koneksi kedua | Mendukung SQLite, PostgreSQL, MySQL, SQL Server, dan Oracle; Dameng, KingbaseES, dan OceanBase tersedia di edisi komersial |
| Manajer file | Plugin file dan pustaka fondasi penyimpanan | Penyimpanan lokal, penyimpanan kompatibel S3, dan Alibaba Cloud OSS |
| Alur kerja | Siklus hidup rekaman (pustaka fondasi) dan plugin tugas terjadwal | Struktur proses ditulis dalam kode, tanpa desainer drag-and-drop |
| Persetujuan | Plugin persetujuan <span class="tag pro">Komersial</span> | Multi-level, semua-harus-menyetujui, salah-satu-dapat-menyetujui, tambah penyetuju, alihkan, dan kembalikan |
| Notifikasi dan pesan dalam aplikasi | Plugin notifikasi, pesan dalam aplikasi, dan kanal notifikasi | Pesan dalam aplikasi; email (SMTP, Resend); bot grup Feishu dan DingTalk |
| Manajemen email | Plugin email | Hubungkan kotak surat pribadi, lalu kirim, terima, dan sinkronkan email |
| Karyawan AI dan basis pengetahuan AI | Plugin Agents dan plugin basis pengetahuan | Dependensi disertakan dalam templat bawaan; daftarkan plugin, hubungkan antarmuka, dan konfigurasikan model atau sumber pengetahuan saat dibutuhkan |
| Lokalisasi dan tema | Plugin lokalisasi; tema berada di dalam templat | |
| Kunci API | Plugin kunci API | Aktif pada templat bawaan |
| Cetak templat | Paket skill cetak templat | Hanya berupa panduan untuk agen. Agen mengimplementasikannya di dalam aplikasi |
| Grafik, impor dan ekspor, serta blok lainnya | Diimplementasikan di aplikasi oleh agen | Pustaka UI menyediakan komponen seperti tabel data dan dasbor |
| Log audit | Belum tersedia | Item audit di **App foundation** menunjukkan bahwa belum ada penyedia yang terdeteksi |
| LDAP, SAML, DingTalk, WeCom, Feishu, Slack, dan metode login lainnya | Plugin autentikasi | Perluas Better Auth untuk penyedia dan protokol tertentu, disertai konfigurasi atau pengembangan serta verifikasi pemetaan akun dan callback; tidak semua metode langsung siap pakai |

Lihat [Kelola plugin](../../core/developing-apps/manage-plugins.md) untuk memeriksa, mendaftarkan, memperbarui, atau menghapus plugin yang digunakan oleh aplikasi.

## Apakah NocoBase 2 akan terus menerima pembaruan?

Ya. NocoBase 2 dan NocoBase 3 dipelihara secara paralel. Hadirnya V3 tidak mengharuskan Anda memindahkan aplikasi V2 yang sudah ada. Lihat [informasi mitra resmi](https://www.nocobase.com/partner/) untuk kebijakan ini dan [linimasa rilis NocoBase 2](https://nocode.nocobase.com/en/blog/timeline) untuk fitur, peningkatan, dan perbaikan. Karena arsitektur dan pendekatan pengembangannya berbeda, pemeliharaan paralel tidak berarti setiap fitur akan dirilis di kedua versi.

## Apakah NocoBase 3 memerlukan NocoBase 2 untuk diinstal?

Tidak. Aplikasi V3 Core memiliki runtime, basis data, dan kapabilitas fondasinya sendiri. Aplikasi ini dapat dikembangkan, di-deploy, dan dijalankan secara independen tanpa menginstal V2.

Jika Anda sudah memiliki sistem V2, Anda dapat mengintegrasikannya dengan aplikasi baru melalui API atau antarmuka lain yang sesuai. Integrasi ini bersifat opsional, bukan dependensi runtime V3. Tetapkan batas identitas, data, dan izin seperti dijelaskan di [Integrasi sistem yang sudah ada](existing-systems.md).

## Migrasi aplikasi yang sudah ada

Struktur aplikasinya berbeda. Sekadar mengubah nomor versi atau image tidak dapat meningkatkan aplikasi V2 secara langsung menjadi aplikasi V3 Core. Migrasi umumnya berarti membangun ulang halaman, API, struktur data, dan izin sesuai kebutuhan bisnis semula, lalu mengimpor data bisnisnya.

Inventarisasikan tabel dan relasi, peran dan cakupan data, alur kerja, lampiran, serta integrasi eksternal sebelum migrasi. Verifikasi pemetaan data dan operasi bisnis aktual setelahnya. Jangan berasumsi konfigurasi no-code, pengaturan plugin, atau konfigurasi karyawan AI dapat langsung digunakan ulang. Lihat [Menambahkan AI bisnis](business-ai.md) untuk integrasi AI dan [Pencadangan, pemulihan, dan migrasi](backup-and-migration.md) untuk memindahkan data.

[Panduan upgrade Core](../../core/developing-apps/upgrade-nocobase-core.md) memperbarui dependensi framework dan templat di dalam aplikasi V3. Panduan tersebut bukan alat migrasi otomatis dari V2 ke V3.
