---
title: Ringkasan
metaDescription: "Bandingkan arsitektur Multi-portal, Multi-app, dan Multi-tenant pada NocoBase Enterprise: portal berbasis peran dalam satu aplikasi, aplikasi independen dengan platform SSO, dan multi-tenant berbasis instance khusus."
minimumEdition: enterprise
---

Seiring berkembangnya organisasi dari satu aplikasi menjadi beberapa lini bisnis, tim rekayasa yang terpisah, atau layanan SaaS untuk banyak pelanggan, NocoBase Enterprise menyediakan tiga arsitektur tingkat platform—**Multi-portal**, **Multi-app**, dan **Multi-tenant**—yang dapat Anda adopsi secara bertahap maupun kombinasikan.

## Perbandingan cepat

| Arsitektur | Masalah yang diselesaikan | Batas isolasi | Paling sesuai untuk |
| --- | --- | --- | --- |
| **[Multi-portal](multi-portal.md)** | Memisahkan **satu aplikasi** menjadi beberapa ruang kerja bisnis dengan logo dan menu masing-masing | Pengguna, peran, runtime, dan siklus rilis bersama | Satu sistem yang melayani inventaris, pesanan, dan aset dengan titik masuk berbasis peran |
| **[Multi-app](multi-app.md)** | Menjalankan **aplikasi terpisah** dengan akun platform, SSO, dan hosting terpusat | Basis kode, basis data, konfigurasi, dan jadwal rilis terpisah | CRM, gudang, dan keuangan yang dikelola tim berbeda dengan sekali masuk lintas aplikasi |
| **[Multi-tenant](multi-tenant/overview.md)** | Menyediakan **satu instance aplikasi khusus per pelanggan** lengkap dengan lisensi modul dan operasional terpadu | Basis data, berkas, dan URL terisolasi per pelanggan; jendela upgrade independen | Pengiriman ISV / SaaS atau deployment multi-anak perusahaan yang dikelola satu tim penyedia |

> [!NOTE] Kebutuhan platform mandiri
> Multi-portal dan Multi-app diaktifkan langsung di dalam aplikasi Enterprise dan tidak memerlukan pemasangan Platform Multi-tenant. Platform Multi-tenant merupakan konsol operasional dan pengiriman mandiri yang di-deploy terpisah untuk melayani banyak pelanggan independen dengan satu produk.

## Multi-portal: satu aplikasi, banyak ruang kerja

Satu aplikasi dapat menaungi beberapa portal—seperti Inventaris, Pesanan, dan Aset. Anggota masuk ke ruang kerja yang diizinkan melalui **My portals**, masing-masing dengan merek, halaman beranda, dan navigasi bilah samping sendiri, sambil tetap berbagi akun, notifikasi, dan upgrade.

::figure architecture-style+architecture-portals | Beberapa portal bisnis berjalan dalam satu aplikasi dengan autentikasi dan runtime bersama.

Portal menata titik masuk bisnis dalam satu aplikasi; portal **bukan** batas isolasi aplikasi maupun tenant. Akses data tetap diatur melalui peran dan cakupan data (dan satu aplikasi tetap dapat terhubung ke beberapa basis data bila diperlukan).

## Multi-app: aplikasi independen, sekali masuk terpadu

Ketika sistem bisnis memerlukan tim terpisah, basis data independen, dan ritme rilis yang berbeda, pisahkan semuanya menjadi aplikasi independen yang terhubung ke satu **aplikasi utama (Main app)** yang menyediakan akun platform, platform SSO, peluncur **My Apps**, hosting terpusat, dan integrasi aplikasi eksternal.

::figure architecture-apps | Aplikasi utama platform dan aplikasi anak bisnis berjalan independen, terhubung melalui identitas terpadu.

Sekali masuk terpadu hanya memverifikasi identitas pengguna—tidak pernah otomatis memberikan izin bisnis maupun izin admin di dalam aplikasi anak, dan tidak pula menggabungkan datanya.

## Multi-tenant: satu aplikasi khusus per pelanggan

NocoBase menerapkan multi-tenant dengan model **satu-tenant-satu-aplikasi**: penyedia mengoperasikan konsol **Platform Multi-tenant** khusus untuk menerbitkan rilis aplikasi tenant, mengemas bundel portal, menyediakan instance pelanggan yang terisolasi (di-host platform di node lokal/jarak jauh atau self-hosted di sisi pelanggan dengan lisensi offline), serta mengelola upgrade bertahap, pemulihan otomatis, pemantauan, dan dukungan operasional bercakupan peran.

::figure architecture-tenancy | Setiap tenant menjalankan instance aplikasinya sendiri yang terisolasi dengan hanya portal berlisensi yang diaktifkan.

## Kombinasi yang umum digunakan

- **Multi-app + Multi-portal**: Aplikasi utama menghosting beberapa aplikasi anak yang independen, dan masing-masing aplikasi anak menggunakan Multi-portal secara internal untuk memisahkan ruang kerja tiap departemen.
- **Multi-tenant + Multi-portal**: Bangun satu produk tenant yang fitur-fiturnya dikemas sebagai portal; pilih bundel yang dibeli pelanggan saat provisi, lalu aktifkan modul tambahan secara langsung nanti tanpa perlu men-deploy ulang kode.

## Langkah selanjutnya

- Pisahkan beberapa ruang kerja bisnis dan branding dalam satu aplikasi: [Multi-portal](multi-portal.md)
- Jalankan beberapa aplikasi independen di bawah satu akun terpadu dan SSO: [Multi-app](multi-app.md)
- Sediakan instans khusus per pelanggan dengan lisensi paket dan operasional terpusat: [Multi-tenant](multi-tenant/overview.md)
