---
title: Deployment & pengaturan awal
metaDescription: "Deploy Platform Multi-tenant NocoBase: rencanakan kapasitas server dan origin HTTPS, inisialisasi konfigurasi dan jalankan dengan Docker Compose, lengkapi lisensi, merek, dan zona waktu, hubungkan probe kesehatan, serta lakukan upgrade platform."
minimumEdition: enterprise
---

Sebelum menerima pelanggan pertama, administrator sistem perlu menyelesaikan tiga langkah dasar: **merencanakan sumber daya server di balik origin HTTPS yang stabil**, **men-deploy dan menjalankan platform**, serta **menginisialisasi lisensi, merek white-label, dan zona waktu platform**. [Hubungi tim NocoBase](https://www.nocobase.com/contact/) untuk memperoleh image kontainer platform dan License Key.

## Perencanaan pra-deployment & peluncuran pertama

Siapkan server Linux dengan Docker dan Docker Compose (untuk instalasi offline, muat image dengan `docker load -i <image-archive>`), lalu tetapkan dua prasyarat berikut terlebih dahulu:

- **Tetapkan origin publik HTTPS yang stabil**: Callback SSO tenant, perutean, dan sinkronisasi lisensi seluruhnya bergantung pada alamat publik platform (misalnya `https://tenants.example.com`). Konfigurasikan [reverse proxy dan HTTPS](../../operations/deployment/reverse-proxy.md) Anda (dengan mempertahankan jalur lengkap, cookie, dan WebSocket) sebelum membuat tenant pertama.
- **Ukur kapasitas memori berdasarkan jumlah tenant ter-host**: Setiap tenant ter-host berjalan sebagai instance aplikasi yang terisolasi. Platform mencadangkan sekitar **320 MB per tenant** saat mengizinkan start instance baru (tenant yang sedang tidur akan aktif kembali saat ada trafik, jadi hitung kapasitas untuk total tenant ter-host ditambah ruang cadangan bagi platform, OS, dan basis data yang berjalan di server yang sama). Sesuaikan ruang disk untuk paket versi, berkas tenant, dan cadangan harian default selama 30 hari.

  | Jumlah tenant ter-host | Estimasi cadangan memori tenant |
  | --- | --- |
  | 10 | ~3,2 GB |
  | 50 | ~16 GB |
  | 100 | ~32 GB |

Ikuti panduan [Deploy dengan Docker](../../operations/deployment/docker.md) dan catatan paket pengiriman untuk menginisialisasi konfigurasi menggunakan Docker Compose (selalu cadangkan master key `config.yml` bersama basis data) lalu jalankan platform. Setelah masuk, buka **Operations monitor › Deployment nodes** untuk memastikan node bawaan `Local Host` berstatus **Running** (browser mengakses tenant ter-host melalui domain platform tanpa perlu membuka port tambahan).

## Pengaturan awal

Buka **System settings** untuk mengonfigurasi **Basic info**, **Login & security**, **Notifications**, **Backup**, **AI & models**, **API keys**, **License**, dan **More settings**:

![System settings › Basic info pada Platform Multi-tenant yang menampilkan sinkronisasi URL platform, nama/logo/warna merek white-label, kontak dukungan, dan zona waktu platform](https://static-docs.nocobase.com/v3/manual/platform/multi-tenant-settings.webp)

Selesaikan keempat pemeriksaan berikut sebelum meng-onboard pelanggan:

1. **Aktifkan License Key Anda** (tab **License**): Masukkan License Key yang diterima dan pastikan statusnya aktif.
2. **Konfigurasikan merek white-label & email dukungan** (tab **Basic info**): Atur nama lengkap platform, nama singkat, logo (unggah gambar atau tanda singkat), dan warna aksen—seluruhnya akan tampil di konsol, judul browser, serta layar "Sign in with platform account" di setiap tenant. Mengisi **email dukungan** juga mengaktifkan peringatan otomatis menjelang masa berlaku lisensi habis.
3. **Tetapkan zona waktu platform** (tab **Basic info**): Tanggal kedaluwarsa lisensi, masa aktif tenant uji coba, pengingat perpanjangan, ringkasan harian, serta seluruh cadangan terjadwal mengikuti zona waktu platform. Atur sesuai zona waktu bisnis Anda (misalnya `Asia/Jakarta` atau `Asia/Shanghai`) agar cadangan malam hari tidak berjalan pada jam kerja sibuk.
4. **Sinkronisasi URL platform**: Jika alamat publik platform suatu saat berubah, **Basic info** otomatis mendeteksi tenant yang masih merujuk ke alamat lama dan menyediakan tombol **Update all** untuk memperbaiki callback SSO.

## Probe kesehatan eksternal dan upgrade platform

<span id="two-health-endpoints-do-not-mix-them"></span>
### Dua endpoint health check (jangan tertukar)

Kedua endpoint ini tidak memerlukan login dan mengembalikan `200` saat sehat atau `503` saat tidak sehat:

- **Liveness probe** (`/main/api/healthz`): Hanya memeriksa apakah proses masih hidup tanpa mengueri dependensi—hubungkan endpoint ini ke Docker atau supervisor proses untuk restart otomatis.
- **Pemeriksaan kesehatan platform** (`/main/api/platformHealth`): Memverifikasi konektivitas basis data, penyimpanan yang dapat ditulis, serta memastikan pemeriksaan peringatan berjalan dalam 5 menit terakhir—hubungkan endpoint ini ke pemantauan cloud atau probe uptime untuk **mengirim peringatan ke SRE** (jangan pernah menggunakannya sebagai probe restart kontainer).

### Meng-upgrade Platform Multi-tenant

1. Picu cadangan platform terbaru serta cadangkan `storage/` dan `config.yml` dari direktori deployment.
2. Perbarui tag image platform di `docker-compose.yml` lalu jalankan `docker compose -p multi-tenant up -d --wait --wait-timeout 180` (migrasi basis data platform berjalan otomatis saat startup).
3. Untuk node jarak jauh, masukkan ke mode pemeliharaan satu per satu, perbarui `nocobase-daemon`, lalu keluar dari mode pemeliharaan (lihat [Node deployment](nodes.md#maintain-remote-nodes)).

> Meng-upgrade platform **tidak pernah** meng-upgrade aplikasi tenant pelanggan secara otomatis; jadwalkan upgrade tenant secara bertahap di [Rilis & upgrade](releases.md).

## Langkah selanjutnya

- Adaptasikan aplikasi Enterprise untuk pengiriman multi-tenant dan kemas rilisnya: [Mengembangkan aplikasi tenant](tenant-app.md)
- Hubungkan dan kelola node deployment lokal maupun jarak jauh untuk instans tenant: [Node deployment](nodes.md)
- Siapkan pencadangan terjadwal dan peringatan terkelompok berdasarkan akar masalah: [Cadangan & peringatan](backups-and-alerts.md)
