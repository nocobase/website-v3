---
title: Ringkasan pengembang
metaDescription: "Titik masuk Panduan Pengembang NocoBase 3: pelajari pengembangan kode sumber full-stack mencakup Pengembangan aplikasi, Pengembangan plugin, Pengembangan persetujuan, Pengembangan portal, serta Framework dan referensi, dan pahami kepemilikan kode, batas kustomisasi, serta stack teknologi."
---

Aplikasi NocoBase 3 adalah proyek TypeScript, React, dan Node.js mandiri yang mengikuti standar modern. Aplikasi Anda memiliki sepenuhnya kode bisnisnya sendiri (migrasi basis data, endpoint API, layanan, halaman, dan pengujian), sementara kapabilitas bersama seperti autentikasi, otorisasi, penyimpanan berkas, notifikasi, dan tugas terjadwal disediakan oleh paket framework serta plugin modular yang terus berkembang lintas rilis.

Panduan ini ditujukan bagi engineer yang perlu membaca dan menulis kode sumber, meninjau atau mengambil alih hasil kerja agen coding, mengustomisasi plugin resmi secara selektif, atau membangun plugin mandiri dan portal bisnis. Jika Anda hanya perlu memasang dan menjalankan aplikasi, membangun fitur bersama agen coding menggunakan bahasa sehari-hari, mengonfigurasi fitur bawaan, atau mengelola operasional produksi, mulailah dari [Manual](../manual/index.md).

## Bagian panduan

Panduan ini mencerminkan struktur bilah sisi kiri dan dibagi menjadi lima bagian:

<div class="learn">

- [**Pengembangan aplikasi**](app/start/project-structure.md)
  Pengembangan full-stack menyeluruh untuk satu aplikasi bisnis: struktur proyek, migrasi basis data dan akses data, server, klien, CLI, konfigurasi, pengujian, build, dan deployment.
- [**Pengembangan plugin**](plugins/start/when-to-write.md)
  Mengemas kapabilitas yang digunakan bersama lintas aplikasi menjadi paket plugin mandiri, mencakup ekstensi per runtime, kustomisasi kode sumber, Plugin Skills, pengujian, build, dan publikasi.
- [**Pengembangan persetujuan**](approvals/index.md)
  Menyusun, memperluas, menguji, dan mengirimkan alur persetujuan di repositori aplikasi menggunakan berkas deklaratif, hook bisnis, aksi kustom, halaman formulir kustom, dan CLI.
- [**Pengembangan portal (Enterprise)**](portal/start/when-to-write.md)
  Membangun portal bisnis di dalam satu aplikasi Enterprise dengan tata letak independen, namespace rute, isolasi izin, dan siklus hidup instalasi tersendiri.
- [**Framework dan referensi**](framework/startup-lifecycle.md)
  Memahami siklus hidup startup, injeksi dependensi, perakitan plugin, pemuatan konfigurasi, dan internal App Host, serta menelusuri paket inti, token, HTTP API, opsi konfigurasi, dan perintah CLI.

</div>

## Kepemilikan kode dan batas kustomisasi

Sebelum mulai menulis kode, pahami batas kepemilikan dari ketiga lapisan berikut. Utamakan menulis kode di dalam direktori aplikasi, ambil alih halaman atau endpoint plugin tertentu hanya bila diperlukan, dan jangan pernah menyunting `node_modules/` secara langsung (lihat [Struktur proyek](app/start/project-structure.md) untuk tata letak direktori lengkap):

| Lapisan | Lokasi umum | Kepemilikan dan cara kustomisasi |
| --- | --- | --- |
| **Kode milik aplikasi** | `database/`, `server/`, `client/`, `cli/`, `tests/` | Dimiliki oleh tim aplikasi; sunting dan kelola versinya secara langsung. `client/components/ui/` juga milik aplikasi; buat `packages/` sesuai kebutuhan saat mengekstrak plugin lokal |
| **Kode sumber plugin yang di-eject secara selektif** | `client/overrides/`, `server/overrides/` | Gunakan `pnpm nocobase plugin eject` untuk menyalin hanya halaman atau endpoint tertentu yang perlu dikustomisasi dan menimpa implementasi bawaan, sementara bagian lain dari plugin tetap dapat di-upgrade seperti biasa |
| **Framework dan plugin resmi** | `node_modules/@nocobase/*` | Dipelihara melalui versi paket; jangan pernah disunting langsung, dan integrasikan melalui ekspor publik, `ServiceToken`, konfigurasi, serta titik ekstensi |

## Stack teknologi dan prasyarat

Pengembangan kode sumber lokal memerlukan **Node.js 24+** dan **pnpm 11** (di Windows, jalankan di dalam WSL). Stack teknologi inti tercantum di bawah ini (lihat [Paket dan plugin inti](reference/packages-and-plugins.md) untuk daftar paket lengkap):

| Lapisan | Teknologi dan paket inti |
| --- | --- |
| **Basis data** | `@nocobase/db`, mendukung SQLite, PostgreSQL, MySQL / MariaDB, SQL Server, Oracle, serta basis data enterprise seperti Dameng, Kingbase, dan OceanBase, lengkap dengan migrasi, seed, Repository, dan Query bawaan |
| **Server** | Node.js 24+, Hono, `@nocobase/app-server`, container injeksi dependensi dan `ServiceToken`, validasi Zod, serta OpenAPI |
| **Klien** | React 19, React Router 7, TanStack Query, Base UI / shadcn, Tailwind CSS, dan `@nocobase/app-client` |
| **CLI** | `@nocobase/app-cli` (perintah operasional dan perintah kustom aplikasi), CLI khusus aplikasi, dan MCP |
| **Perkakas** | pnpm 11, TypeScript, Vite, Vitest, Playwright, Oxlint, dan Prettier |

## Tautan cepat

- **Baru membuat proyek dan ingin gambaran full-stack**: Baca [Struktur proyek](app/start/project-structure.md) lalu lanjutkan ke [Anatomi fitur pertama Anda](app/start/first-feature.md).
- **Hanya ingin mengustomisasi beberapa halaman atau endpoint pada plugin resmi**: Gunakan `pnpm nocobase plugin eject` untuk menimpa halaman klien atau endpoint server; lihat [Halaman dan menu](app/client/pages-and-menus.md) dan [Rute](app/server/routes.md).
- **Mengemas plugin lintas aplikasi atau portal Enterprise**: Mulailah dari [Menulis plugin pertama Anda](plugins/start/first-plugin.md) atau [Menulis portal pertama Anda](portal/start/first-portal.md).
- **Menelusuri kontrak dan perintah**: Langsung menuju [Service token](reference/service-tokens.md), [Spesifikasi HTTP API](reference/http-api.md), [Referensi konfigurasi](reference/configuration.md), dan [Referensi CLI](reference/cli.md).
