---
title: Deploy dari kode sumber
description: Build NocoReach dari kode sumber dan deploy ke server, atur administrator, kunci enkripsi, dan alamat akses, serta jalankan dengan PostgreSQL atau MySQL.
---

Deploy dari kode sumber apabila Anda sudah mengubah kode NocoReach. Jika tidak, [Deploy dengan Docker](docker.md) lebih sederhana.

## Build dan deploy

NocoReach di-deploy seperti aplikasi NocoBase lainnya; lihat [Ringkasan deployment produksi](../../manual/operations/deployment/overview.md). Cara yang direkomendasikan adalah [Deploy dengan PM2 (app-installer)](../../manual/operations/deployment/pm2.md); jika berada di belakang Nginx atau proxy lain, lihat [Konfigurasi reverse proxy dan HTTPS](../../manual/operations/deployment/reverse-proxy.md). Anda juga dapat menyerahkan pekerjaan ini ke agen coding.

Sistem untuk penggunaan nyata dimulai dengan database baru tanpa data demo, jadi jangan atur `APP_SAMPLE_DATA`.

NocoReach berjalan sebagai satu proses aplikasi. Jangan menjalankan beberapa proses pada satu database, termasuk pada PostgreSQL atau MySQL.

## Konfigurasi sebelum digunakan

Atur hal berikut di `config.yml` aplikasi atau melalui variabel lingkungan yang sesuai:

- **Administrator awal** (`users.initialAdmin`, atau `INITIAL_ADMIN_USERNAME`, `INITIAL_ADMIN_EMAIL`, dan `INITIAL_ADMIN_PASSWORD`): akun untuk masuk pertama kali. Ganti kata sandi contohnya.
- **Kunci enkripsi** (`secrets.keys`, atau `SECRETS_KEYS`): NocoReach memakainya untuk mengenkripsi kredensial yang disimpan, seperti kunci model, otorisasi Google, dan token setiap sumber data. Atur sebelum sistem digunakan, dan jangan mengubahnya saat upgrade.
- **Alamat akses** (`APP_PUBLIC_ORIGIN` dan `APP_BASE_PATH`): domain dan path yang benar-benar dibuka orang. Alamat callback untuk otorisasi Google dibentuk darinya, dan agen lokal terhubung melaluinya.

Server harus dapat menjangkau sumber data yang Anda hubungkan. Jika harus melewati proxy, lihat [Proksi dan akses keluar](projects-network-schedules.md#proxy-and-outbound-access).

## Gunakan PostgreSQL atau MySQL

NocoReach menyimpan data di SQLite secara default dan juga berjalan dengan PostgreSQL dan MySQL. Pengujian database di repositori menggunakan PostgreSQL 16 dan MySQL 8.4. Pilih database sebelum pertama kali dijalankan: menggantinya nanti tidak memindahkan data, dan database baru dimulai dalam keadaan kosong.

1. Buat database kosong dan akun yang dapat membuat tabel di dalamnya. Untuk MySQL, gunakan set karakter `utf8mb4`.
2. Di direktori NocoReach, buat konfigurasi untuk database tersebut:

   ```bash
   pnpm nocobase config init --dialect postgres   # atau mysql
   ```

   Jika `config.yml` sudah ada, jangan membuatnya ulang: ubah hanya koneksi database dan pertahankan `secrets.keys` yang asli.
3. Isi koneksi di `config.yml` seperti dijelaskan di [Konfigurasi koneksi database](../../develop/app/database/connections-and-dialects.md#postgresql), lalu periksa dengan `pnpm nocobase config check`. Di server, variabel lingkungan `DB_DIALECT`, `DB_HOST`, `DB_PORT`, `DB_DATABASE`, `DB_USERNAME`, `DB_PASSWORD`, dan `DB_SSL` menggantikan nilai di `config.yml`.
4. Jalankan NocoReach, atau build lalu deploy. Tabel dibuat saat pertama kali dijalankan.

Hasil build sudah memuat driver SQLite dan PostgreSQL. Untuk MySQL, sebelum build pastikan `@nocobase/db-mysql` ada di `dependencies` dalam `package.json`, bukan hanya di `devDependencies`.
