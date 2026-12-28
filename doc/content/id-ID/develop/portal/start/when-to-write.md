---
title: Kapan membuat portal
metaDescription: "Pahami apa itu portal NocoBase 3 Enterprise, perbandingannya dengan halaman ruang kerja, plugin, arsitektur Multi-app, dan Multi-tenant, serta hubungan dokumentasi portal dengan panduan plugin."
---

Di NocoBase 3 Enterprise, **portal** adalah paket milik aplikasi (`packages/app-portal-<name>/`) yang dibangun di atas plugin Client (`defineClientPlugin`) dan Server (`defineServerPlugin`) standar serta dikelola oleh plugin Enterprise `@nocobase/app-plugin-multi-portal`. Buatlah portal ketika satu aplikasi melayani beberapa lini bisnis yang masing-masing membutuhkan merek, tata letak, dan navigasi sendiri sambil tetap berbagi satu direktori pengguna, runtime, dan jadwal rilis.

## Apa itu portal

Portal tidak memperkenalkan runtime plugin yang terpisah. Karena `app-portal-*` berbagi kontrak paket plugin secara penuh dengan `app-plugin-*` (Server, Client, Basis data, CLI, Konfigurasi, i18n, serta opsional Skills portal dan `plugin eject`), portal menambahkan lapisan kontrak multi-portal di atas kapabilitas plugin standar:

- **Merek dan bingkai ruang kerja tersendiri**: Setiap portal memiliki `client/layout.tsx` sendiri (dibangun di atas `PortalLayout`), logo, dan struktur navigasi sendiri. `definePortalRoutes` memasangnya di bawah `/portals/<key>` tanpa bilah samping bawaan aplikasi induk, sambil menjaga tombol aksi header bersama dan menu akun tetap dapat dikonfigurasi.
- **Awalan API bisnis tersendiri**: Rute server yang dideklarasikan dengan `definePortalApiRoutes` melayani permintaan di bawah `/api/portals/<key>`, di balik dispatcher Multi-portal yang menegakkan autentikasi sesi, status pemasangan, dan sakelar utama portal sebelum meneruskan permintaan.
- **Sakelar utama dan surface otorisasi tersendiri**: Mendaftarkan portal pada `portalCenterServiceToken` secara otomatis mendaftarkan surface otorisasinya `portalSurface(portalId)`. Editor peran dan API key menampilkan sakelar utama portal `portalAccess(portalId)`, akses halaman, dan operasi bisnis di satu tempat.
- **Pengelolaan siklus hidup di dalam aplikasi**: Portal di-build dan di-deploy bersama aplikasi induk, dimulai dalam kondisi belum terpasang secara bawaan, serta dipasang, diaktifkan, dinonaktifkan, atau dicopot oleh administrator melalui **Settings › Portals** (pencopotan tetap menyimpan data bisnis dan riwayat migrasi).

## Perbandingan portal dengan opsi lain

Sebelum memisahkan suatu fitur menjadi portal, bandingkan lima model pengorganisasian di NocoBase 3:

| Dimensi | Halaman ruang kerja aplikasi | Plugin yang dapat digunakan ulang | Multi-portal (Enterprise) | Multi-app | Multi-tenant |
| --- | --- | --- | --- | --- | --- |
| Unit kepemilikan | Halaman dan rute di dalam kode sumber aplikasi induk | `packages/app-plugin-*` atau paket npm yang dipublikasikan | Paket `packages/app-portal-*` milik aplikasi | Aplikasi independen yang di-deploy terpisah dan dihubungkan oleh aplikasi utama (Main app) | Satu instance aplikasi khusus per pelanggan |
| Merek dan tata letak | Berbagi tata letak dan navigasi utama aplikasi | Terintegrasi ke menu aplikasi induk atau slot komponen | Logo, halaman beranda, dan bingkai navigasi independen per portal | Frontend, domain, dan merek terpisah per aplikasi | Domain, merek, dan instance khusus per tenant |
| Runtime dan basis data | Satu proses dan koneksi basis data aplikasi | Berjalan di dalam proses aplikasi induk | Berbagi proses, konfigurasi, dan koneksi basis data terkonfigurasi milik aplikasi induk | Proses, konfigurasi, dan basis data terpisah per aplikasi | Basis data, berkas, dan runtime terisolasi secara fisik per tenant |
| Izin dan siklus hidup | Akses halaman dan operasi bisnis aplikasi | Diaktifkan melalui `plugin register`, tanpa sakelar utama portal | Menggunakan kembali peran aplikasi dengan sakelar utama `portalAccess`, `portalSurface`, serta siklus hidup pasang/aktifkan/copot | Peran terpisah per aplikasi anak; Main app hanya menyediakan identitas SSO | Konsol platform mengontrol bundel portal dan operasional instance |
| Paling cocok untuk | Layar kerja sehari-hari dalam satu domain bisnis | Kapabilitas lintas aplikasi atau domain modular di dalam satu aplikasi | Beberapa ruang kerja departemen dalam satu aplikasi (Inventaris, Pesanan, Aset) | Tim independen, kepemilikan data terpisah, dan jadwal rilis independen | Layanan SaaS / ISV multi-pelanggan atau deployment anak perusahaan yang terisolasi |

## Apa yang bukan merupakan portal

Pahami empat batasan arsitektur berikut agar portal tidak disalahgunakan sebagai lapisan isolasi:

- **Bukan batas isolasi tenant**: Semua portal berjalan dalam proses aplikasi yang sama serta berbagi satu direktori identitas dan peran. Visibilitas data antar-portal diatur oleh peran, aksi bisnis, dan kebijakan rekaman. Jika pelanggan membutuhkan isolasi fisik, gunakan [Multi-tenant](../../../manual/platform/multi-tenant/overview.md).
- **Bukan proses terpisah**: Portal dijalankan dan dihentikan bersama aplikasi induk serta berbagi lingkungan runtime dan penyimpanan konfigurasinya.
- **Bukan basis data terpisah dengan sendirinya**: Mendeklarasikan `database.connections.main` merujuk ke koneksi bernama milik aplikasi induk; deklarasi tersebut tidak pernah membuat basis data baru secara mandiri. Aplikasi dapat mengonfigurasi beberapa koneksi untuk portal yang berbeda, tetapi aplikasi induk selalu menjadi pemilik dan pengonfigurasinya.
- **Bukan unit rilis mandiri**: Portal dikompilasi, dikemas, di-deploy, dan di-upgrade bersama aplikasi induk. Jika lini bisnis membutuhkan repositori, basis data, dan jadwal rilis yang terpisah, pisahkan dengan [Multi-app](../../../manual/platform/multi-app.md).

## Prasyarat dan pembagian tanggung jawab

Mulailah dari aplikasi Enterprise yang telah mengaktifkan Multi-portal:

- `@nocobase/app-plugin-multi-portal` harus sudah terpasang di aplikasi serta terdaftar di `client/plugins.ts` maupun `server/plugins.ts`.
- Untuk membuat aplikasi Enterprise, mengaktifkan Multi-portal, dan mengoperasikan portal melalui UI, lihat [Membuat dan menjalankan aplikasi](../../../manual/start/create-and-start.md) serta [panduan Multi-portal](../../../manual/platform/multi-portal.md). Bagian ini berfokus pada kontrak pengembang, bukan operasional atau upgrade.

Gunakan panduan ini berdampingan dengan dokumentasi Pengembangan plugin:

- **Mekanisme plugin umum**: Mekanisme standar Server, Client, Basis data, CLI, Konfigurasi, i18n, Skills, serta build/pengujian dibahas di [Kapan membuat plugin](../../plugins/start/when-to-write.md), [Struktur plugin](../../plugins/start/plugin-structure.md), [Ekstensi server](../../plugins/extensions/server.md), [Ekstensi client](../../plugins/extensions/client.md), [Ekstensi basis data](../../plugins/extensions/database.md), [Ekstensi CLI](../../plugins/extensions/cli.md), [Ekstensi konfigurasi](../../plugins/extensions/configuration.md), dan [Ekstensi internasionalisasi](../../plugins/extensions/i18n.md).
- **Kontrak khusus portal**: Metadata portal di `package.json`, pendaftaran pusat portal (portal center), `PortalLayout` dan `definePortalRoutes`, `definePortalApiRoutes` dan `usePortalApi()`, integrasi portal untuk CLI, konfigurasi, dan i18n (lihat [Ekstensi CLI](../extensions/cli.md), [Ekstensi konfigurasi](../extensions/configuration.md), dan [Ekstensi internasionalisasi](../extensions/i18n.md)), sakelar utama `portalAccess` dan `portalSurface`, dependensi lintas portal, serta siklus hidup pemasangan dibahas di bagian ini.

## Langkah selanjutnya

- Bangun portal menyeluruh dengan izin bisnis, rute API, dan halaman: [Membuat portal pertama Anda](first-portal.md)
- Pelajari struktur direktori hasil scaffold, skema manifes, dan aturan dependensi: [Struktur portal](portal-structure.md)
- Kustomisasi halaman portal, navigasi, dan bingkai tata letak: [Ekstensi client](../extensions/client.md)
