---
title: "Frontend, backend, dan basis data apa yang digunakan NocoBase 3?"
deprecated: true
---

Aplikasi Core menggunakan React di sisi frontend dan Node.js di sisi server, dengan Hono untuk menangani rute HTTP. UI bawaan mengikuti konvensi komponen shadcn/ui. Gunakan ulang komponen aplikasi dan NocoBase UI Library, lalu sesuaikan tampilannya melalui tema. Lihat [Runtime klien](../../core/framework/runtime/client.md), [Runtime server](../../core/framework/runtime/server.md), dan [Tema dan gaya](../../core/developing-apps/themes-and-styles.md).

Pilih dari driver basis data yang didukung: SQLite, PostgreSQL, MySQL/MariaDB, SQL Server, dan Oracle. Driver Dameng, KingbaseES, dan OceanBase memerlukan lisensi komersial yang sesuai serta memiliki mode kompatibilitas atau batasan eksperimental. Lihat [Dukungan dan kompatibilitas basis data](../../core/developing-apps/compatibility.md) untuk versi, driver, dan ketentuannya.

Templat bawaan menggunakan SQLite, tetapi tidak wajib untuk setiap aplikasi. Anda dapat menginstal driver lain dan mengonfigurasi koneksinya saat membuat aplikasi; lihat [Buat aplikasi dengan basis data berbeda](../../core/developing-apps/database-configuration.md). Mengubah koneksi atau dialek tidak memindahkan data yang sudah ada. Rencanakan [migrasi data](backup-and-migration.md) secara terpisah.
