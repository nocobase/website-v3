---
title: Plugin
metaDescription: Pahami cara NocoBase menghadirkan kemampuan bawaan dan komersial sebagai plugin terlacak kode sumber, cara mengaktifkan, memperbarui, dan menonaktifkannya, serta cara memeriksa statusnya di System settings › Plugins.
---

Kemampuan bawaan dan ekstensi komersial NocoBase (seperti Persetujuan, Basis Pengetahuan, Cetak Templat, Log Audit, dan Multi-tenant) dihadirkan dalam bentuk **plugin**. Berbeda dari sistem hot-swap saat runtime, **plugin NocoBase merupakan bagian dari kode sumber dan dependensi aplikasi Anda**: mengaktifkan plugin akan menambahkannya ke `package.json` serta mendaftarkan entrypoint client, server, atau CLI secara statis agar semuanya tetap tercakup dalam Git, pemeriksaan tipe, pengujian, dan build.

## Mengaktifkan, memperbarui, dan menonaktifkan plugin

Dalam pekerjaan sehari-hari Anda tidak perlu menghafal nama paket atau perintah CLI—cukup jelaskan kemampuan bisnis yang dibutuhkan kepada agen coding Anda, lalu ia akan memeriksa dan mengaktifkan plugin yang tepat untuk Anda. Saat menjalankan perintah secara manual di **direktori kode sumber aplikasi** Anda:

- **Aktifkan**: Jalankan `pnpm nocobase plugin register <name>` (prasyarat yang kurang akan dihubungkan secara berurutan). Mulai ulang `pnpm dev` di lingkungan lokal, atau bangun ulang dan deploy untuk produksi.
- **Perbarui**: Jalankan `pnpm nocobase plugin update <name>`; Skills bawaannya ikut tersinkronisasi otomatis.
- **Nonaktifkan atau hapus**: Jalankan `pnpm nocobase plugin unregister <name>` untuk melepas pendaftaran runtime, atau `pnpm nocobase plugin remove <name>` untuk menghapus dependensi beserta Skills-nya sekaligus.

Tiga pengaman berlaku saat mengubah plugin:

- **Pengaman dependensi**: Jika plugin lain yang aktif atau kode sumber bisnis Anda masih mengimpor plugin tersebut, penonaktifan akan diblokir disertai daftar persis plugin atau jalur berkas yang harus dibersihkan terlebih dahulu.
- **Data historis tetap terjaga**: Menonaktifkan atau menghapus plugin tidak pernah menghapus tabel atau rekaman basis data yang sudah ada secara otomatis.
- **Produksi bersifat baca-saja**: Artefak hasil deployment tidak menyertakan berkas kode sumber. Selalu ubah plugin di repositori sumber, commit, lalu deploy ulang.

## Ekstensi dan eject parsial

Ketika plugin bawaan membutuhkan perilaku khusus bisnis, lakukan pendekatan bertahap dari yang paling ringan ke yang paling dalam:

- **Titik ekstensi terlebih dahulu**: Sebagian besar penyesuaian (penggantian teks, bidang tambahan, hook siklus hidup, penyedia kustom) cukup dilakukan melalui opsi plugin dan API layanan tanpa memengaruhi pembaruan di masa depan.
- **Eject sumber parsial (`plugin eject`)**: Untuk memodifikasi satu halaman atau rute plugin tertentu (seperti menambahkan kolom khusus perusahaan pada layar Users), lakukan eject hanya pada unit tersebut ke proyek Anda sementara bagian plugin lainnya tetap dapat diperbarui secara normal. Setelah pembaruan, `pnpm nocobase plugin eject --status` menampilkan unit hasil eject yang kode hulunya mengalami perubahan.
- **Plugin internal lintas proyek**: Kemas modul domain bersama (seperti mesin kontrak bersama atau konektor ERP) sebagai plugin internal agar setiap proyek dapat mengunci dan memperbarui versinya secara independen.

## Melihat status di System settings

Buka **System settings › Plugins** (`/main/settings/plugins`) untuk mengaudit setiap plugin yang aktif, terpasang awal, atau salah konfigurasi, serta menyalin perintah register, repair, update, atau disable yang siap dijalankan (plugin komersial menampilkan lencana **Professional** atau **Enterprise**, dan item yang membutuhkan perhatian selalu berada di bagian paling atas):

![System settings › Plugins menampilkan status enabled, preinstalled, dan needs attention](https://static-docs.nocobase.com/v3/manual/foundation/plugins-overview-v2.webp)

| Status | Arti |
| --- | --- |
| **Enabled** | Dideklarasikan di `dependencies` dan seluruh entrypoint yang diperlukan telah terdaftar |
| **Not enabled (preinstalled)** | Disertakan di `devDependencies` oleh templat untuk aktivasi lokal cepat, dikecualikan dari build produksi |
| **Needs attention** | Kekurangan entrypoint (client, server, atau CLI) atau dependensi wajib; buka **Commands** untuk menjalankan **Repair** atau minta agen coding Anda memperbaikinya |

## Dokumentasi terkait

- Cara Coding Agent memanfaatkan ulang dan menyesuaikan kapabilitas bawaan secara lokal: [Menggunakan kembali dan menyesuaikan kapabilitas bawaan](../agent/built-in-capabilities.md)
- Upgrade versi NocoBase atau beralih ke Professional dan Enterprise: [Upgrade versi](../operations/upgrade.md)
- Referensi pengembang untuk membuat plugin yang dapat digunakan ulang dan unit ejectable: [Pengembangan › Kapan perlu menulis plugin](../../develop/plugins/start/when-to-write.md), [Kustomisasi kode sumber](../../develop/plugins/delivery/source-customization.md)
