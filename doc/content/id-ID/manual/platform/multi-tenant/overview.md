---
title: Ringkasan
metaDescription: "Ringkasan Platform Multi-tenant NocoBase Enterprise: isolasi satu-tenant-satu-aplikasi dipadukan dengan lisensi modul multi-portal, peran penyedia vs. tenant, tiga model pengiriman, dasbor operasional, serta asisten AI bawaan."
minimumEdition: enterprise
---

Ketika ISV atau tim TI perusahaan perlu menghadirkan aplikasi bisnis yang sama bagi banyak pelanggan independen atau anak perusahaan—dengan data, berkas, dan konfigurasi terisolasi, lisensi bundel modul serta kontrol masa berlaku yang fleksibel, dan jadwal upgrade per pelanggan—gunakan **Platform Multi-tenant** NocoBase.

> [!NOTE] Platform operasional khusus yang berdiri sendiri
> Berbeda dengan [Multi-portal](../multi-portal.md) dan [Multi-app](../multi-app.md) yang diaktifkan di dalam aplikasi bisnis, **Platform Multi-tenant** adalah control plane enterprise mandiri (di-deploy melalui image kontainer + License Key) yang dirancang khusus untuk tim operasional penyedia, manajer rilis, SRE, dan dukungan teknis—bukan halaman pengaturan di dalam aplikasi bisnis. Untuk membandingkan ketiga arsitektur, lihat [Ringkasan platform](../overview.md).

![Dasbor ringkasan Platform Multi-tenant yang menampilkan total tenant, jumlah berjalan, kendala provisi, masa berlaku 30 hari, pengguna aktif, daftar tugas terkategori, grafik pengguna aktif 12 minggu, dan node deployment](https://static-docs.nocobase.com/v3/manual/platform/multi-tenant-overview.webp)

## Satu tenant, satu aplikasi + lisensi multi-portal

NocoBase menerapkan multi-tenant dengan arsitektur **satu-tenant-satu-aplikasi**: penyedia cukup memelihara satu produk aplikasi tenant, sementara platform menyediakan instance runtime terisolasi bagi setiap pelanggan.

- **Isolasi data dan runtime**: Setiap pelanggan memperoleh basis data sendiri (atau skema PostgreSQL / KingbaseES khusus), konfigurasi, penyimpanan berkas, dan URL masing-masing. Lonjakan trafik atau kendala upgrade pada satu pelanggan tidak pernah memengaruhi pelanggan lain.
- **Jual per bundel modul dengan Multi-portal**: Kemas modul-modul di dalam aplikasi tenant menggunakan [Multi-portal](../multi-portal.md) (misalnya Operasional Peralatan, Suku Cadang, Inspeksi Kualitas, dan Layanan Lapangan). Centang portal yang dibeli pelanggan saat provisi; pembelian modul tambahan di kemudian hari berlaku **dalam 30 detik** tanpa perlu deploy ulang kode.

| Contoh pelanggan | Bundel portal berlisensi | Yang dilihat pelanggan setelah masuk |
| --- | --- | --- |
| East China Precision | Equipment Ops, Spare Parts, Field Service | Tiga kartu portal berlisensi di ruang kerjanya |
| Hengyuan Logistics | Equipment Ops, Spare Parts | Hanya dua portal; modul tambahan langsung muncul setelah dilisensikan |

## Konsol penyedia vs. aplikasi tenant

| Dimensi | Platform penyedia (satu konsol) | Aplikasi tenant (satu per pelanggan) |
| --- | --- | --- |
| **Pengguna** | Admin penyedia, manajer rilis, tim operasional, SRE, dan dukungan teknis | Administrator tenant dan staf masing-masing pelanggan |
| **Tanggung jawab** | Menerbitkan versi, menyusun bundel portal, memprovisi & memperpanjang tenant, menjalankan upgrade bertahap, memantau node/cadangan, serta melakukan pemecahan masalah baca-saja yang diaudit | Alur kerja bisnis harian, mengakses portal berlisensi, serta mengelola pengguna dan peran milik pelanggan sendiri |
| **Kepemilikan data** | Menyimpan inventaris tenant, status lisensi, akun, dan telemetri—**tidak pernah menyimpan data bisnis pelanggan** | Menyimpan seluruh basis data bisnis dan berkas unggahan pelanggan |

::figure multi-tenant-roles | Platform mengelola semua tenant secara terpusat; setiap tenant menjalankan instance aplikasinya sendiri dengan hanya portal berlisensi yang diaktifkan.

## Tiga model pengiriman

Padukan pengiriman **ter-host platform** dan **self-hosted pelanggan** di antara berbagai pelanggan dalam satu konsol yang sama:

::figure multi-tenant-deployment | Tenant ter-host platform berjalan di node lokal atau jarak jauh di balik alamat platform; tenant self-hosted berjalan di server pelanggan sendiri.

- **Ter-host platform · Node lokal**: Sudah terintegrasi di dalam kontainer platform sehingga Anda dapat langsung memprovisi tenant lengkap dengan cadangan harian otomatis dan rollback otomatis jika upgrade gagal.
- **Ter-host platform · Node jarak jauh**: Hubungkan server Linux tambahan saat jumlah tenant bertambah atau ketika pelanggan tertentu memerlukan perangkat keras khusus—pelanggan tetap mengakses domain platform terpadu, dengan dukungan cadangan otomatis yang sama (disinkronkan balik ke penyimpanan platform secara default) serta migrasi antar-node.
- **Self-hosted pelanggan (deployment privat)**: Bagi pelanggan yang mewajibkan seluruh sistem berjalan on-premises, daftarkan tenant di platform lalu ekspor **lisensi offline** bertanda tangan dan berkas lingkungan; perpanjangan masa aktif dan penambahan portal cukup dilakukan dengan menerbitkan berkas lisensi terbaru.

## Tiga batas izin

- **Administrator tenant** (diatur di platform): Siapa yang dapat masuk ke tenant tersebut melalui platform SSO sebagai administratornya (**kosongkan peran platform**—peran platform hanya mengendalikan akses ke konsol penyedia).
- **Portal & kuota** (diatur di platform): Portal apa saja, batas jumlah pengguna internal/eksternal, dan tanggal kedaluwarsa yang dibeli pelanggan.
- **Izin bisnis dalam tenant** (diatur di dalam aplikasi tenant): Staf mana yang boleh membuka portal tertentu dan mengakses data mana—sepenuhnya dikendalikan oleh pelanggan. Misalnya, mengaktifkan Equipment Ops untuk Perusahaan A memberikan akses modulnya; admin Perusahaan A yang menentukan karyawan mana yang dapat mengedit atau hanya membaca.

## Asisten AI bawaan

Setelah layanan model dikonfigurasi, **Assistant** di bilah atas dan alat AI inline membantu mendiagnosis kegagalan provisi atau upgrade tenant, menyusun catatan rilis, menilai dampak upgrade antar-versi, serta menyusun pengingat perpanjangan atau pemberitahuan upgrade pelanggan—dengan penyamaran otomatis untuk data sensitif serta konfirmasi manusia untuk tindakan berisiko.

## Peta panduan

Multi-tenant merupakan solusi Enterprise—[hubungi tim NocoBase](https://www.nocobase.com/contact/) untuk mendapatkan image kontainer platform dan License Key. Ikuti 7 panduan berikut sesuai urutan penerapan:

1. **[Deployment & pengaturan awal](deploy.md)**: Perencanaan kapasitas, instalasi, pengaturan awal (License, merek white-label, zona waktu), probe kesehatan, dan upgrade platform.
2. **[Mengembangkan aplikasi tenant](tenant-app.md)**: Mengaktifkan kapabilitas aplikasi multi-tenant, memecah modul siap jual dengan Multi-portal, aturan pengembangan & migrasi, serta pemeriksaan pengemasan pra-rilis.
3. **[Rilis & upgrade](releases.md)**: Mengunggah versi, menyusun katalog portal dan bundel umum, promosi dari pengujian ke rilis, upgrade massal, pemulihan otomatis, dan rollback 30 hari.
4. **[Manajemen tenant](tenants.md)**: Provisi empat langkah (produksi, uji coba dengan isolasi trafik keluar, dan pengiriman offline privat), pembaruan lisensi langsung dalam 30 detik, proteksi baca-saja saat kedaluwarsa, pemecahan masalah teraudit, dan pemulihan dari tempat sampah.
5. **[Node deployment](nodes.md)**: Pengelolaan node deployment lokal dan jarak jauh, mode pemeliharaan, operasi instance, serta penambahan atau pemeliharaan node jarak jauh.
6. **[Cadangan & peringatan](backups-and-alerts.md)**: Cadangan dua lapis dan pencatatan cadangan eksternal, ditambah peringatan terkelompok berdasarkan akar masalah dan mode senyap.
7. **[Keamanan & izin](security-and-permissions.md)**: Kebijakan login & keamanan, serta 5 peran bawaan penyedia dengan isolasi cakupan tenant.
