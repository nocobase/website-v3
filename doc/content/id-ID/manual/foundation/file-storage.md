---
title: Penyimpanan file
metaDescription: "Pelajari fungsi Penyimpanan file NocoBase, backend penyimpanan yang didukung (disk lokal, S3-compatible, Alibaba Cloud OSS), cara kerja isolasi lampiran dan pratinjau browser, serta cara memeriksa disk di System settings."
---

**Penyimpanan file** mengelola penyimpanan dasar, otorisasi unduhan, dan pratinjau browser untuk setiap lampiran bisnis, aset merek, serta hasil ekspor di seluruh aplikasi Anda. Kode bisnis berkomunikasi melalui satu antarmuka file standar alih-alih terikat pada vendor tertentu—kembangkan secara lokal di disk, lalu beralih ke S3 atau Alibaba Cloud OSS di produksi cukup lewat konfigurasi.

## Backend penyimpanan yang didukung

Deklarasikan disk di bawah `drive` pada `config.yml` (atau melalui variabel lingkungan), lalu restart atau deploy ulang untuk menerapkan:

| Backend | Paling cocok untuk | Pengaturan utama |
| --- | --- | --- |
| **Sistem file lokal (`fs`)** | Pengembangan lokal, server node tunggal, atau volume bersama (disk bawaan `local` secara default) | `location` (default `storage/`), `visibility` (private / public) |
| **Kompatibel S3 (`s3`)** | AWS S3, MinIO, Cloudflare R2, Tencent COS, dan penyimpanan kompatibel S3 lainnya | `bucket`, `region`, opsional `endpoint` / `forcePathStyle`, kredensial (atau IAM role) |
| **Alibaba Cloud OSS (`oss`)** | Alibaba Cloud OSS | `bucket`, `region` (`oss-<region>`), opsional HTTPS `domain`, AccessKey atau ECS RAM Role (pilih salah satu) |

> [!TIP] Deployment multi-instans
> Node berkontainer dan klaster memiliki disk lokal yang saling terisolasi. Gunakan `s3`, `oss`, atau volume bersama untuk klaster produksi multi-instans; lihat [Deployment klaster](../operations/cluster/overview.md).

## Isolasi izin, pratinjau browser, dan ekstraksi teks

- **Isolasi izin tingkat rekaman**: NocoBase sengaja tidak menyediakan penjelajah file global yang mencampur lampiran dari semua modul ke satu folder. Tabel bisnis mana pun dapat melampirkan file (dilengkapi progres unggah, coba ulang, dan batal bawaan), dan proses unduh memverifikasi izin rekaman menggunakan URL bertanda tangan berumur pendek. Operasi tulis bisnis yang gagal otomatis membersihkan file yang telanjur diunggah agar tidak menjadi file yatim, dan file terkelola otomatis tercakup dalam arsip cadangan terpadu.
- **Pratinjau browser bawaan & ekstraksi teks lokal**: Gambar umum, PDF, teks biasa / Markdown, audio/video, serta **DOCX, XLSX, PPTX** ditampilkan langsung di browser—termasuk file privat yang memerlukan autentikasi (`.doc/.xls/.ppt` lawas menggunakan pratinjau eksternal khusus tautan publik; HTML, SVG, dan XML tidak pernah dirender inline demi keamanan). Teks dokumen dari PDF dan file Office juga dapat diekstrak secara lokal di dalam proses server terisolasi (tidak pernah dikirim ke layanan eksternal) untuk [Basis pengetahuan](knowledge.md) dan pencarian bisnis.

## Pemeriksaan dan pengujian disk

Buka **System settings › File storage** (`/main/settings/file-storage`) untuk melihat secara hanya-baca daftar disk yang terkonfigurasi dan fitur terdaftar (hanya menampilkan ringkasan lokasi yang disensor, tanpa kredensial mentah):

![System settings › File storage menampilkan disk terkonfigurasi, visibilitas, batas ukuran, jumlah fitur, dan tindakan Check](https://static-docs.nocobase.com/v3/manual/foundation/file-storage-disks-v2.webp)

- **Pemeriksaan penyimpanan & konektivitas**: Periksa visibilitas, batas ukuran per file, jumlah pemakaian, serta sumber konfigurasi tiap disk. Klik **Check** atau **Check all disks** untuk menjalankan verifikasi empat tahap di dalam `nocobase-check/` (tulis file sementara → baca kembali dan verifikasi → buat URL unduhan → hapus file sementara) tanpa menyentuh file bisnis; setiap pemeriksaan dicatat di [Log audit](audit-logs.md).
- **Fitur terdaftar**: Beralih ke **Features** untuk mengaudit plugin dan modul mana saja yang memiliki tabel file, ke disk mana file ditulis, apakah unduhan memerlukan autentikasi atau memakai tautan publik, serta total jumlah dan ukuran file.

![System settings › File storage › Features menampilkan daftar tabel lampiran terdaftar, disk tujuan, dan kebijakan akses](https://static-docs.nocobase.com/v3/manual/agent/verify-file-storage-v2.webp)

## Batasan operasional

- **Mengganti disk default tetap menjaga riwayat**: Mengubah `drive.default` hanya berlaku untuk unggahan baru; pertahankan entri disk lama di `drive.disks` agar file lama tetap dapat dibaca.
- **Selaraskan batas body proxy**: Setiap disk menerapkan `maxFileSizeMb` (default `20 MB`). Naikkan juga batas Nginx / Ingress (seperti `client_max_body_size`) saat memperbesar batas ini.
- **Menghapus rekaman tetap menyimpan file fisik secara default**: Menghapus rekaman lampiran hanya menghapus metadata guna mencegah kehilangan data tidak disengaja; pembersihan objek fisik ditangani secara eksplisit per fitur bila diperlukan.
- **Izin admin**: Di [Peran dan izin](roles-and-permissions.md), membuka layar ini memerlukan akses halaman **File storage** dan **View**; menjalankan pengujian juga memerlukan **Check storage**.

## Minta agen coding Anda mengonfigurasi penyimpanan atau menambahkan lampiran

```prompt
Tambahkan disk Alibaba Cloud OSS sebagai penyimpanan default di config.yml (gunakan kredensial placeholder dan oss-cn-hangzhou), naikkan batas per file menjadi 50 MB, dan pertahankan disk local yang sudah ada agar file lama tetap bisa diakses.
```

```prompt
Tambahkan unggah lampiran privat, daftar lampiran, dan pratinjau browser pada halaman detail Contract menggunakan disk default di bawah contracts/, serta hanya izinkan unduhan bagi anggota yang berwenang melihat kontrak tersebut.
```

## Dokumentasi terkait

- FAQ penyimpanan objek: [Bisakah file disimpan di Alibaba Cloud OSS atau S3?](../../guides/faq/object-storage.md)
- Izin dan jejak audit: [Peran dan izin](roles-and-permissions.md) · [Log audit](audit-logs.md)
- Klaster & konfigurasi: [Deployment klaster](../operations/cluster/overview.md) · [Konfigurasi](../operations/configuration.md)
- Referensi pengembang: [Develop › File storage](../../core/framework/file-storage.md) · [File management](../../core/using-plugins/data-and-files/file-management.md)
