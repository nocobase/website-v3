---
title: Basis data
metaDescription: "Pelajari 8 basis data yang didukung NocoBase, cara kerja koneksi multi-basis data dan basis data eksternal yang sudah ada, evolusi skema lewat migrasi berversi, serta cara memeriksa tabel secara hanya-baca di System settings."
---

NocoBase menjaga aplikasi Anda bebas dari ketergantungan pada satu vendor basis data: sistem ini secara resmi mendukung 8 mesin basis data open source dan komersial, memungkinkan satu aplikasi terhubung ke beberapa basis data sekaligus atau basis data ERP/CRM yang sudah ada tanpa mengubah skemanya, mengelola evolusi skema melalui migrasi berversi di kode, serta menyediakan penjelajah skema hanya-baca untuk verifikasi dan pemecahan masalah.

## Basis data yang didukung dan mode koneksi

Pengembangan lokal langsung berjalan menggunakan SQLite sejak awal; untuk beralih ke basis data lain, cukup beri tahu agen coding Anda:

- **Open source (5)**: SQLite, PostgreSQL, MySQL / MariaDB, SQL Server, dan Oracle.
- **Komersial (3, Pro+)**: Dameng, KingbaseES, dan OceanBase.

Satu aplikasi dapat terhubung ke beberapa basis data sekaligus, masing-masing dikonfigurasi dengan salah satu dari dua mode kepemilikan skema:

| Mode | Skema dikelola oleh | Penggunaan umum |
| --- | --- | --- |
| **Managed** (`managed`) | Aplikasi ini melalui migrasi berversi dan seed | Basis data utama aplikasi atau basis data analitik khusus |
| **External** (`external`) | ERP, CRM, atau sistem hulu yang sudah ada | Terhubung ke basis data eksisting tanpa menjalankan migrasi maupun DDL |

**External** menentukan kepemilikan skema, bukan akses data hanya-baca; apakah kode bisnis dapat membaca atau menulis baris data tetap bergantung pada hak akses pengguna basis data dan izin aplikasi.

## Kelola basis data bersama agen coding

Pembuatan tabel, perubahan kolom, dan indeks disimpan sebagai migrasi berversi di repositori Anda—ditinjau lewat Git, diuji, lalu di-deploy secara rapi, bukan diedit langsung di browser. Migrasi dijalankan dengan **kunci migrasi** (hanya satu yang berjalan dalam satu waktu) dan **verifikasi checksum** (riwayat yang diubah paksa otomatis ditolak). Anda juga dapat mengemas basis data terkelola beserta file ke dalam satu **arsip cadangan terverifikasi SHA-256**—proses pemulihan akan mengambil cuplikan kondisi saat ini terlebih dahulu, menolak arsip yang tidak kompatibel, dan melakukan rollback otomatis jika terjadi kegagalan:

```prompt
Rancang dua tabel, Contracts dan Payments: Contracts memiliki nomor kontrak unik, pelanggan, total nominal, tanggal tanda tangan, dan status. Payments mereferensikan Contracts, penghapusan kontrak yang sudah memiliki pembayaran harus diblokir, dan tambahkan indeks pada kontrak + tanggal pembayaran. Tulis dan jalankan migrasinya.
```

```prompt
Hubungkan basis data pelanggan PostgreSQL eksternal hanya-baca bernama externalCrm. Jangan jalankan migrasi atau DDL apa pun ke sana, dan sambungkan parameter koneksinya lewat prefiks variabel lingkungan khusus.
```

## Periksa skema secara hanya-baca di System settings

Buka **System settings › Database** (`/main/settings/database-explorer`), pilih koneksi dan tabel, lalu beralih antara **Logical definition** dan **Physical structure** untuk memverifikasi model atau memeriksa skema produksi (klik **Refresh** setelah menjalankan migrasi atau perubahan dari sistem hulu guna memuat ulang metadata tanpa restart):

- **Logical definition (default)**: Menampilkan model hasil parsing NocoBase—nama tabel logis dan fisik, tipe serta atribut bidang (primary key, panjang, presisi, default, unique, enum), relasi, indeks logis, dan SQL view.

![Tampilan Logical definition untuk tabel orders yang menampilkan primary key, batasan unik, nilai default, dan tipe bidang](https://static-docs.nocobase.com/v3/manual/start/first-feature-db-v2.webp)

- **Physical structure (sesuai permintaan)**: Mengkueri basis data yang mendasarinya secara langsung saat tab dibuka untuk menampilkan **kolom fisik**, **foreign key** (beserta aturan `ON DELETE` / `ON UPDATE`), **indeks fisik**, dan batasan asli.

![Tampilan Physical structure untuk tabel orders yang menampilkan kolom asli, indeks, dan batasan](https://static-docs.nocobase.com/v3/manual/foundation/database-physical-v2.webp)

## Batasan keamanan dan izin

- **Hanya metadata tersaring**: Endpoint hanya mengembalikan nama koneksi, dialek, mode kepemilikan, dan skema—tidak pernah host, port, kredensial, path SQLite, sertifikat TLS, maupun pengaturan pool. Menampilkan daftar koneksi tidak menghubungi basis data, sehingga satu basis data eksternal yang sedang tidak dapat dijangkau tidak menghalangi pemeriksaan basis data lain.
- **Sepenuhnya hanya-baca**: Tidak ada endpoint tulis, migrasi, atau kueri isi baris. Koneksi eksternal hanya membaca metadata katalog dan tidak pernah membuat tabel di basis data eksternal.
- **Izin terpisah**: [Peran dan izin](roles-and-permissions.md) memisahkan **Database** (akses halaman) dan **Database explorer › View** (`databaseExplorer`); tampilan lewat browser memerlukan keduanya, sedangkan [API key](api-keys.md) terbatas hanya memerlukan View.

## Dokumentasi terkait

- Tetapkan izin akses halaman dan tampilan penjelajah basis data: [Peran dan izin](roles-and-permissions.md)
- Kelola lapisan konfigurasi koneksi `config.yml` dan variabel lingkungan basis data: [Konfigurasi aplikasi](../operations/configuration.md)
- Konfigurasi multi-basis data: [Pengembangan › Koneksi dan dialek basis data](../../develop/app/database/connections-and-dialects.md), [Menghubungkan basis data eksternal](../../develop/app/database/external-databases.md)
- Migrasi berversi dan seed: [Pengembangan › Migrasi basis data](../../develop/app/database/migrations.md)
