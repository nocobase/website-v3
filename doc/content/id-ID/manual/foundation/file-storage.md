---
title: Penyimpanan file
metaDescription: "Pelajari fungsi Penyimpanan file NocoBase, backend penyimpanan yang didukung (disk lokal, S3-compatible, Alibaba Cloud OSS), cara kerja isolasi lampiran dan pratinjau browser, serta cara mengelola dan memeriksa disk di System settings."
---

**Penyimpanan file** mengelola penyimpanan dasar, otorisasi unduhan, dan pratinjau browser untuk setiap lampiran bisnis, aset merek, serta hasil ekspor di seluruh aplikasi Anda. Kode bisnis berkomunikasi melalui satu antarmuka file standar alih-alih terikat pada vendor tertentu—kembangkan secara lokal di disk, lalu beralih ke S3 atau Alibaba Cloud OSS di produksi cukup lewat konfigurasi.

## Backend penyimpanan yang didukung

Administrator dapat menambahkan dan mengubah disk di **System settings › File storage**, dan perubahan langsung berlaku setelah disimpan tanpa perlu restart. Anda juga dapat mendeklarasikan disk di bawah `drive` pada `config.yml`; perubahan lewat cara ini memerlukan restart:

| Backend | Paling cocok untuk | Pengaturan utama |
| --- | --- | --- |
| **Sistem file lokal (`fs`)** | Pengembangan lokal, server node tunggal, atau volume bersama (disk bawaan `local` secara default) | `visibility` (private / public). Disk lokal yang ditambahkan dari halaman selalu disimpan di `storage/uploads/<name>`; untuk memakai direktori lain atau volume terpasang, atur `location` di `config.yml` |
| **Kompatibel S3 (`s3`)** | AWS S3, MinIO, Cloudflare R2, Tencent COS, dan penyimpanan kompatibel S3 lainnya | `bucket`, `region`, opsional `endpoint` / `forcePathStyle`, kredensial (atau IAM role) |
| **Alibaba Cloud OSS (`oss`)** | Alibaba Cloud OSS | `bucket`, `region` (`oss-<region>`), opsional HTTPS `domain`, AccessKey atau ECS RAM Role (pilih salah satu) |

> [!TIP] Deployment multi-instans
> Node berkontainer dan klaster memiliki disk lokal yang saling terisolasi. Gunakan `s3`, `oss`, atau volume bersama untuk klaster produksi multi-instans; lihat [Deployment klaster](../operations/cluster/overview.md).

## Isolasi izin, pratinjau browser, dan ekstraksi teks

- **Isolasi izin tingkat rekaman**: NocoBase sengaja tidak menyediakan penjelajah file global yang mencampur lampiran dari semua modul ke satu folder. Tabel bisnis mana pun dapat melampirkan file (dilengkapi progres unggah, coba ulang, dan batal bawaan), dan proses unduh memverifikasi izin rekaman menggunakan URL bertanda tangan berumur pendek. Operasi tulis bisnis yang gagal otomatis membersihkan file yang telanjur diunggah agar tidak menjadi file yatim, dan file terkelola otomatis tercakup dalam arsip cadangan terpadu.
- **Pratinjau browser bawaan & ekstraksi teks lokal**: Gambar umum, PDF, teks biasa / Markdown, audio/video, serta **DOCX, XLSX, PPTX** ditampilkan langsung di browser—termasuk file privat yang memerlukan autentikasi (`.doc/.xls/.ppt` lawas menggunakan pratinjau eksternal khusus tautan publik; HTML, SVG, dan XML tidak pernah dirender inline demi keamanan). Teks dokumen dari PDF dan file Office juga dapat diekstrak secara lokal di dalam proses server terisolasi (tidak pernah dikirim ke layanan eksternal) untuk [Basis pengetahuan](knowledge.md) dan pencarian bisnis.

## Kelola disk penyimpanan

Buka **System settings › File storage** (`/main/settings/file-storage`) untuk mengelola disk penyimpanan dan melihat fitur mana saja yang menyimpan file. Halaman ini tidak pernah menampilkan kredensial rahasia yang tersimpan.

- **Tambah penyimpanan**: Pilih disk lokal, penyimpanan kompatibel S3, Alibaba Cloud OSS, atau tipe yang disediakan plugin, lalu isi pengaturannya. Sebelum menyimpan, server menulis, membaca, membuat tautan, dan menghapus file sementara menggunakan pengaturan tersebut. Jika salah satu tahap gagal, tidak ada perubahan yang disimpan.
- **Edit**: Tipe penyimpanan, direktori disk lokal, serta bucket dan region pada S3 dan OSS tidak dapat diubah setelah disk ditambahkan; tambahkan disk lain sebagai gantinya. Jika disk sudah berisi file, server juga membaca salah satunya sebelum menyimpan agar perubahan tidak membuat file lama gagal dibaca.
- **Jadikan default**: Disk diperiksa terlebih dahulu, dan disk default tidak berubah jika pemeriksaan gagal. Setelah beralih, unggahan baru yang mengikuti default diarahkan ke disk baru, sedangkan file lama tetap berada di tempatnya dan tetap dapat diunduh. Hanya disk privat yang dapat dijadikan default.
- **Ubah visibilitas**: Disk selain disk default dan disk bawaan `local` dapat beralih antara privat dan publik. Peralihan ini tidak memperbarui izin file yang sudah ada secara massal, tetapi dapat memengaruhi siapa yang bisa membukanya: setelah menjadi publik, file privat lama bisa ikut terekspos dan unggahan baru juga menjadi publik; setelah menjadi privat, tautan publik lama dapat berhenti berfungsi dan alamat publik disk lokal tidak lagi dilayani. Sebelum menjadikan disk publik, pastikan tidak ada konten di dalamnya yang seharusnya tetap privat.
- **Disk bawaan `local`**: Baik berstatus default maupun tidak, hanya batas ukuran maksimum per file yang dapat diubah, dan disk ini tidak dapat dihapus.
- **Pulihkan pengaturan deployment**: Mengembalikan disk yang berasal dari deployment dan sempat diubah di halaman ini ke pengaturan deployment semula. Disk juga diperiksa terlebih dahulu sebelum dipulihkan.

![System settings › File storage: 1 tombol untuk memeriksa semua disk dan menambah penyimpanan, 2 hasil pemeriksaan tiap disk, 3 menu baris berisi tindakan untuk satu disk](https://static-docs.nocobase.com/v3/manual/foundation/file-storage-disks-v3.webp)

### Periksa apakah disk berfungsi

Saat pengguna yang memiliki izin **Check storage** membuka halaman ini, setiap disk dengan konfigurasi lengkap yang belum memiliki hasil pemeriksaan akan diperiksa satu kali secara otomatis. Anda juga dapat mengeklik **Check storage** di menu baris suatu disk, atau **Check all disks**, kapan saja. Pemeriksaan hanya menulis, membaca, dan menghapus file sementara di direktori `nocobase-check/` pada disk tanpa menyentuh file bisnis, lalu mencatatnya di [Log audit](audit-logs.md). Pada deployment multi-instans, hanya instans yang merespons yang diperiksa.

### Disk yang tidak dapat dihapus

Disk bawaan, serta disk yang berasal dari kode aplikasi atau `config.yml`, tidak memiliki tindakan **Delete**.

Untuk disk yang ditambahkan di halaman ini, **Delete** tidak tersedia (dan halaman menjelaskan alasannya) ketika:

- disk tersebut adalah disk default;
- ada pengaturan yang menyebutnya, seperti disk untuk artefak build atau cadangan di hosting aplikasi;
- ada fitur yang menyimpan file baru di sana, atau masih ada file yang tersimpan di dalamnya;
- file dari suatu fitur tidak dapat dihitung.

Menghapus disk hanya menghapus konfigurasinya dan tidak memindahkan file.

### Lihat fitur mana saja yang menyimpan file

Tab **Features** mencantumkan setiap fitur yang menyimpan file, disk yang digunakan, apakah unduhan memerlukan masuk dan izin, serta jumlah dan ukuran total filenya. Jika plugin terkait aktif, ekspor log audit dan artefak build dari hosting aplikasi juga tercantum di sini.

![System settings › File storage › Features: 1 tab Features, 2 disk yang digunakan tiap fitur, 3 metode unduhan, 4 jumlah dan ukuran total file](https://static-docs.nocobase.com/v3/manual/foundation/file-storage-features-v3.webp)

## Batasan operasional

- **Mengganti disk default tidak mengubah file yang ada**: Hanya unggahan baru yang masuk ke disk baru. File yang sudah ada tetap dibaca dari disk asalnya, sehingga halaman tidak mengizinkan penghapusan disk yang masih berisi file. Disk yang dideklarasikan di `config.yml` tidak memiliki perlindungan ini, jadi jangan menghapusnya secara manual selama masih digunakan.
- **Selaraskan batas body proxy**: Setiap disk menerapkan `maxFileSizeMb` (default `20 MB`). Naikkan juga batas Nginx / Ingress (seperti `client_max_body_size`) saat memperbesar batas ini.
- **Menghapus rekaman tetap menyimpan file fisik secara default**: Menghapus rekaman lampiran hanya menghapus metadata guna mencegah kehilangan data tidak disengaja; pembersihan objek fisik ditangani secara eksplisit per fitur bila diperlukan.
- **Izin admin**: Di [Peran dan izin](roles-and-permissions.md), membuka halaman ini memerlukan akses halaman **File storage** dan **View**. Memeriksa disk memerlukan **Check storage**. Menambahkan, mengubah, atau menghapus disk serta memilih disk default memerlukan **Configure storage**, yaitu izin sensitif yang sebaiknya hanya diberikan kepada administrator pengelola sistem.

## Minta agen coding Anda mengonfigurasi penyimpanan atau menambahkan lampiran

Anda dapat melakukannya langsung di halaman ini. Jika ingin menyimpan pengaturan penyimpanan bersama deployment Anda, minta agen coding untuk mengedit `config.yml`:

```prompt
Tambahkan disk Alibaba Cloud OSS sebagai penyimpanan default di config.yml (gunakan kredensial placeholder dan oss-cn-hangzhou), naikkan batas per file menjadi 50 MB, dan pertahankan disk local yang sudah ada agar file lama tetap bisa diakses.
```

```prompt
Tambahkan unggah lampiran privat, daftar lampiran, dan pratinjau browser pada halaman detail Contract menggunakan disk default di bawah contracts/, serta hanya izinkan unduhan bagi anggota yang berwenang melihat kontrak tersebut.
```

## Dokumentasi terkait

- Izin dan jejak audit: [Peran dan izin](roles-and-permissions.md) · [Log audit](audit-logs.md)
- Klaster & konfigurasi: [Deployment klaster](../operations/cluster/overview.md) · [Konfigurasi](../operations/configuration.md)
- Referensi pengembang: [Pengembangan › Penyimpanan file](../../develop/app/server/file-storage.md)
