---
title: Cadangan & peringatan
metaDescription: "Jaga ketahanan data dan keandalan layanan pada Platform Multi-tenant NocoBase: cadangan platform dan pemulihan offline, cadangan tenant otomatis dengan salinan balik dari node jarak jauh, alat cadangan basis data, pencatatan cadangan eksternal, serta peringatan terkelompok berdasarkan akar masalah dan mode senyap."
minimumEdition: enterprise
---

Operator menjaga ketahanan data dan kesehatan layanan melalui **cadangan dua lapis** serta **peringatan terkelompok berdasarkan akar masalah**. Seluruh cadangan terjadwal mengikuti **zona waktu platform** yang diatur di **System settings › Basic info**.

## Cadangan dua lapis dan pemulihan

Pencadangan dibagi menjadi dua lapisan yang tidak tumpang tindih: **cadangan platform** melindungi inventaris tenant, lisensi, akun, dan pengaturan pada control plane (tidak termasuk paket versi dan data bisnis pelanggan); **cadangan tenant** melindungi basis data serta berkas unggahan milik setiap tenant ter-host.

### Cadangan platform

- Daftarkan disk cadangan privat yang diizinkan di bawah `platformBackup.disks` pada `config.yml` (merujuk ke `drive.disks`), lalu aktifkan **Daily automatic platform backup** di **System settings › Backup** dengan jam sepi trafik, masa retensi (`1–365` hari), dan pilihan disk; Anda dapat memicu **Back up now** atau mengunduh arsip kapan saja.
- **Deteksi cadangan terhenti**: Proses cadangan yang berjalan mengirimkan heartbeat setiap menit; jika crash menghentikan proses lebih dari 30 menit, platform menandainya sebagai terhenti, melepaskan kunci (lock), dan memunculkan peringatan agar Anda dapat langsung mencoba lagi.
- **Pemulihan offline**: Untuk memulihkan platform, hentikan seluruh proses platform lalu ikuti petunjuk **Offline CLI restore** di halaman tersebut guna memverifikasi dan memulihkan data sebelum menyalakan ulang layanan.

### Cadangan tenant dan alat cadangan

| Jenis tenant | Perilaku cadangan | Catatan operasional |
| --- | --- | --- |
| **Tenant ter-host dengan cadangan platform** (SQLite, PostgreSQL, KingbaseES, atau MySQL pada node lokal maupun jarak jauh) | Cadangan harian otomatis pukul `03:00` (retensi 30 hari), ditambah cadangan otomatis pra-upgrade dan pra-pemulihan serta pemulihan otomatis jika upgrade gagal | Memerlukan alat CLI basis data yang sesuai di node (lihat di bawah); cadangan dari node jarak jauh otomatis disinkronkan kembali ke penyimpanan platform agar bisa diunduh atau dipakai untuk pemulihan offline; sesuaikan jadwal, retensi (`1–365` hari), **Back up now**, atau **Restore** (membuat cadangan pengaman terlebih dahulu) di **Backup & restore** |
| **Tenant ter-host dengan basis data eksternal lainnya** (SQL Server, Oracle, Dameng, OceanBase, dsb.) | Tidak dicadangkan otomatis oleh platform, dan upgrade yang gagal tidak dipulihkan otomatis | Kelola cadangan secara eksternal di sisi basis data dan **catat cadangan eksternal** sebelum melakukan upgrade |
| **Tenant deployment privat** | Dikelola pelanggan di server mereka sendiri | Tidak disimpan di platform |

Saat node deployment (lokal maupun jarak jauh) menghosting tenant PostgreSQL, KingbaseES, atau MySQL, pasang alat CLI yang sesuai di node tersebut (alat yang belum terpasang akan ditandai pada tabel **Deployment nodes**):
- **PostgreSQL / KingbaseES**: `pg_dump`, `pg_restore`, `psql`
- **MySQL**: `mysqldump`, `mysql`

<span id="record-external-backups"></span>
### Mencatat cadangan eksternal

Untuk tenant ter-host yang menggunakan basis data eksternal lainnya (seperti SQL Server, Oracle, Dameng, atau OceanBase), buka **Backup & restore** setelah menyelesaikan cadangan eksternal lalu klik **Record external backup** beserta stempel waktu dan catatan (tercatat di **Activity log**). Catatan yang belum ada sejak upgrade terakhir akan ditandai di halaman tersebut dan dalam pemeriksaan pra-upgrade.

## Peringatan terkelompok akar masalah dan mode senyap

Platform memeriksa node, instance, sumber daya, sinkronisasi lisensi, dan cadangan setiap menit, lalu menampilkan masalah di **Operations monitor › Alerts**. Gejala yang saling berkaitan otomatis dikelompokkan berdasarkan **akar masalah**—satu node yang offline akan memunculkan satu insiden terkelompok alih-alih mengirim puluhan peringatan tenant yang berulang:

![Operations monitor › Alerts yang menampilkan ringkasan terkelompok berdasarkan akar masalah dan daftar peringatan terperinci di kiri, serta penerima, eskalasi, ambang batas default, dan mode senyap aktif di kanan](https://static-docs.nocobase.com/v3/manual/platform/multi-tenant-alerts.webp)

### Aturan peringatan inti dan ambang batas default

| Kategori | Item peringatan | Pemicu default |
| --- | --- | --- |
| **Tenant & instance** | Instance offline / Upgrade gagal / Lisensi belum tersinkron | Offline > 5 menit / Segera / Tidak tersinkron > 7 hari |
| **Node deployment** | Kontrol terputus / Node tidak tersedia / Batas sumber daya | CPU > 85% (kritis 95%), memori > 90% (kritis 95%) selama 5 menit; disk > 85% atau diproyeksikan penuh dalam 14 hari (kritis 95%) |
| **Penyimpanan & cadangan** | DB tenant terlalu besar / Ruang disk platform rendah / Masalah cadangan platform | DB satu tenant > 20 GB; ruang kosong platform < 15% (kritis 5%); cadangan terhenti > 30 menit atau > 2 hari tanpa cadangan berhasil |

- **Penerima, eskalasi, dan mode senyap (silence)**: Klik **Edit** di sisi kanan untuk memilih penerima notifikasi (dalam aplikasi + email), menyesuaikan ambang batas, dan mengaktifkan **eskalasi** (mengirim ulang notifikasi ke penanggung jawab eskalasi jika peringatan kritis belum ditangani lewat 30 menit). Selain mode senyap otomatis saat pemeliharaan, buat mode senyap manual `1 / 4 / 24` jam untuk cakupan platform, satu node, atau satu tenant. Ubah redaksi peringatan di **System settings › Notifications**.
- **Saat pemeriksaan peringatan berhenti**: Jika pemeriksa peringatan berhenti lebih dari 5 menit, spanduk peringatan merah akan tampil di **Overview** dan **Operations monitor** bagi admin; periksa log platform dan padukan dengan pemantauan eksternal `/main/api/platformHealth` (lihat [Deployment & pengaturan awal](deploy.md#two-health-endpoints-do-not-mix-them)).

## Dokumentasi terkait

- Tetapkan peran SRE dan operasional untuk pencadangan, pemulihan, dan pengelolaan peringatan: [Keamanan & izin](security-and-permissions.md)
- Konfigurasikan probe eksternal (`/main/api/platformHealth`) dan upgrade platform: [Deployment & pengaturan awal](deploy.md)
- Gunakan mode pemeliharaan node untuk meredam peringatan selama pembaruan host: [Node deployment](nodes.md)
