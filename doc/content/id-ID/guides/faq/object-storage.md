---
title: "Bisakah file disimpan di Alibaba Cloud OSS atau penyimpanan objek lainnya?"
deprecated: true
---

Ya. Pustaka penyimpanan Core menyediakan driver native `oss` dan driver `s3` untuk layanan yang kompatibel dengan S3. Plugin file menambahkan pencatatan file, unggahan, unduhan, dan kontrol akses di atas driver penyimpanan. Lihat [Penyimpanan file dan driver](../../core/framework/file-storage.md) dan [Manajemen file](../../core/using-plugins/data-and-files/file-management.md).

Untuk Alibaba Cloud OSS, tambahkan disk dengan `driver: oss` di bawah `drive.disks`, konfigurasikan bucket, region, serta kredensial sisi server, lalu pilih melalui `drive.default` atau konfigurasi file milik fitur bisnis. Gunakan kredensial AccessKey atau ECS RAM Role bila runtime memenuhi persyaratannya. Lihat [konfigurasi driver OSS](https://github.com/nocobase/nocobase/blob/2d79f24347b38e9286ffc5eac0ba451d7dae2841/packages/libs/drive/skills/nocobase-drive/references/oss.md) untuk daftar kolom dan persyaratan jaringan.

Simpan kunci di konfigurasi sisi server. Konfigurasikan kebijakan akses bucket dan izin file aplikasi secara terpisah, lalu verifikasi unggahan, unduhan, serta percobaan akses oleh pengguna tanpa izin. Mengubah disk default hanya memengaruhi operasi file baru yang memakai default tersebut; perubahan ini tidak memindahkan objek yang sudah ada maupun memperbarui rekaman file. Migrasi juga memerlukan penyalinan objek dan pembaruan rekaman.
