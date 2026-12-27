---
title: Rilis
metaDescription: Pantau pratinjau PR, deployment pengujian, jalur versi tag Git, dan artefak build di halaman Releases, dapatkan panduan deployment produksi, catat versi live, dan tangani rollback.
---

Halaman **Releases** proyek menyatukan seluruh alur pengiriman pasca-merge di satu tempat. Tinjau pratinjau PR, versi yang sedang berjalan di lingkungan pengujian, jalur versi tag Git, dan artefak build—lalu catat versi produksi aktif Anda setelah melakukan deployment di infrastruktur sendiri sehingga semua orang tahu tugas selesai mana yang sudah tayang di produksi dan mana yang masih menunggu dirilis.

![Memantau pratinjau PR, deployment pengujian, dan pengiriman versi untuk sebuah proyek](https://static-docs.nocobase.com/studio-en-project-releases-20261111-normal-2x.webp)

## Alur pengiriman

Buka **Releases** dari bilah samping dan pilih proyek untuk memantau pengiriman melalui empat tahap:

| Tahap | Yang ditampilkan | Tindakan utama |
| --- | --- | --- |
| Preview | Aplikasi pratinjau terisolasi dan status build untuk setiap PR | Verifikasi perubahan sebelum merge; lihat [Pratinjau PR](../configure/pr-previews.md) |
| Test | Commit atau versi yang sedang berjalan di setiap aplikasi pengujian | Verifikasi perubahan terintegrasi setelah merge; lihat [Lingkungan](../admin/environments.md) |
| Release | Versi tag Git yang dikelompokkan berdasarkan jalur versi beserta artefak siap deploy | Buat perintah rilis, unduh artefak, atau deploy ke lingkungan pengujian |
| Production | Versi live yang dicatat oleh tim Anda | Dapatkan panduan deployment dan [catat versi produksi](#record-a-production-version) setelah deployment selesai |

Studio menghosting aplikasi pratinjau dan pengujian, sementara **produksi berjalan di server Anda sendiri—Studio hanya mencatat versi yang sedang live**. Pemimpin proyek menerima pengingat tentang perubahan yang belum dirilis, sedangkan kegagalan deployment atau persetujuan lingkungan terproteksi masuk ke [Inbox](../use/my-tasks.md#inbox).

## Mengonfigurasi jalur versi

Studio mendeteksi versi secara otomatis dari tag Git dan menghitung tugas mana saja yang tercakup di setiap versi. Jalur versi (version track) menentukan tag mana saja yang termasuk dalam lini rilis yang sama.

![Memeriksa versi, tugas yang tercakup, dan artefak build siap deploy](https://static-docs.nocobase.com/studio-en-versions-20261111-normal-2x.webp)

1. Buka **Project Settings › Code repositories**, lalu edit **Version tracks**.
2. Pilih awalan yang disarankan dari tag yang sudah ada di repositori Anda, atau masukkan pola wildcard yang diakhiri `*` (seperti `v*` atau `release-beta/*`).
3. Satu repositori dapat memiliki beberapa jalur versi selama polanya tidak saling tumpang tindih. Aktifkan penyembunyian awalan untuk label versi yang lebih ringkas (misalnya, menampilkan `release-beta/1.2.0` sebagai `1.2.0`).

Jika repositori Anda belum memiliki tag, lakukan push tag versi pertama untuk mulai melacak. Mengubah aturan jalur versi di kemudian hari akan menghitung ulang secara otomatis tugas mana yang masuk ke versi mana tanpa menghapus artefak maupun riwayat deployment yang sudah ada.

## Membuat versi dan menautkan artefak

### Membuat dan melakukan push tag versi

1. Pilih proyek Anda di halaman **Releases**, lalu klik **How to release**.
2. Pilih jalur versi, branch tujuan, dan commit yang akan dirilis (Anda dapat memilih commit yang sedang berjalan di aplikasi pengujian atau menempelkan SHA commit lengkap).
3. Tinjau daftar tugas yang masuk ke versi ini beserta tugas selesai yang belum tercakup.
4. Konfirmasi nomor versi, salin perintah Git yang dihasilkan, lalu buat dan lakukan push tag tersebut di repositori Anda.

Studio mendeteksi tag yang baru di-push melalui webhook dan sinkronisasi terjadwal. Sebelum merilis versi, Anda dapat menjalankan [pengujian rilis](../quality/runs.md) terhadap tugas yang tertunda serta meninjau laporan dan temuan terbukanya sebelum dikirim ke produksi.

### Menautkan artefak build dan memantau rilis tertunda

Setiap versi dapat ditautkan ke tarball aplikasi atau container image:

- **Tarball aplikasi**: Dibangun dengan `pnpm build --tar` untuk aplikasi NocoBase—cocok untuk deployment ke host aplikasi bersama di Studio atau pemasangan di server produksi menggunakan installer.
- **Container image**: Dibangun dan di-push ke registry oleh pipeline CI atau agen coding Anda—cocok untuk lingkungan pengujian Docker atau platform kontainer produksi.

Buka versi mana pun untuk memeriksa artefak yang tertaut, mengunduh tarball, atau memicu deployment pengujian. Tampilan **Pending release** mencantumkan tugas selesai yang belum masuk ke produksi dan menunjukkan apakah masing-masing sudah di-deploy ke lingkungan pengujian.

## Panduan deployment produksi

Pilih proyek di **Releases** lalu buka **Deployment guide** pada kartu Production. Pemimpin proyek dapat memilih versi yang memiliki artefak tersedia untuk menghasilkan perintah instalasi pertama kali atau upgrade—atau menyalin prompt siap pakai untuk agen coding lokal:

![Mendapatkan instruksi deployment produksi dan mencatat versi live](https://static-docs.nocobase.com/studio-en-production-guide-20261111-normal-2x.webp)

| Metode | Lingkungan target | Cara kerja |
| --- | --- | --- |
| Docker | Docker dan Compose | Membangun image dari artefak atau menarik image dari registry, lalu menjalankan aplikasi |
| Installer | Node.js 24 dan PM2 | Memasang atau melakukan upgrade aplikasi menggunakan `@nocobase/app-installer` |

Kami menyarankan agar build image dan deployment dijalankan di dalam infrastruktur Anda sendiri sehingga konfigurasi produksi, basis data, dan kredensial rahasia tetap berada sepenuhnya di bawah kendali Anda. Selalu cadangkan basis data produksi sebelum melakukan upgrade, lalu verifikasi proses masuk dan alur bisnis penting setelahnya.

Untuk mengotomatiskan eksekusi, serahkan panduan deployment kepada agen coding lokal yang memiliki akses ke server produksi Anda. Studio sendiri tidak pernah melakukan deployment langsung ke produksi.

<span id="record-a-production-version"></span>

## Mencatat versi produksi

Setelah melakukan deployment dan memverifikasi lingkungan produksi Anda, catat versi yang baru dipasang di bagian bawah panduan deployment—atau pilih **Record as production version** dari menu tindakan lainnya pada versi tersebut.

Studio menghitung tugas selesai mana saja yang termuat dalam commit Git tersebut dan menandainya sudah tayang di produksi. Pencatatan ini sekadar mendokumentasikan versi produksi yang telah dikonfirmasi tim dan tidak pernah memicu deployment apa pun.

## Penghitungan ulang saat rollback produksi

Jika Anda perlu melakukan rollback produksi, ikuti langkah berikut secara berurutan:

1. Pulihkan container image versi sebelumnya di server produksi Anda, atau lakukan rollback ke versi tujuan menggunakan installer.
2. Jika upgrade sebelumnya menyertakan migrasi basis data, pulihkan juga cadangan basis data sebelum upgrade.
3. Setelah produksi dipastikan kembali sehat, catat nomor versi hasil rollback tersebut di Studio.

Studio akan langsung menghitung ulang silsilah commit terhadap versi produksi yang tercatat: perubahan yang tidak lagi ada di versi live akan dicabut tanda produksinya dan kembali ke **Pending release**, sementara status **Done** pada tiap tugas tetap terjaga.
