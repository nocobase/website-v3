---
title: "Deploy dari kode sumber"
description: "Build NocoITAM dari kode sumber dan deploy ke server, atur bahasa, administrator, kunci enkripsi, dan alamat, serta jalankan di PostgreSQL atau MySQL."
---

Deploy dari kode sumber jika Anda telah memodifikasi kode NocoITAM. Jika tidak, [Deploy dengan Docker](docker.md) jauh lebih praktis.

## Build dan deploy

Deploy NocoITAM seperti halnya aplikasi NocoBase lainnya; lihat [Ringkasan deployment produksi](../../manual/operations/deployment/overview.md). Cara yang direkomendasikan adalah [Deploy dengan PM2 (app-installer)](../../manual/operations/deployment/pm2.md); jika berjalan di belakang Nginx atau proxy lainnya, lihat [Konfigurasi reverse proxy dan HTTPS](../../manual/operations/deployment/reverse-proxy.md). Anda juga dapat menyerahkan proses ini ke agen coding.

Sistem untuk penggunaan nyata harus dimulai dari basis data baru tanpa data demo, jadi jangan setel `APP_SAMPLE_DATA`. Untuk menjalankan di PostgreSQL atau MySQL, siapkan basis datanya sebelum melakukan build; lihat [Menggunakan PostgreSQL atau MySQL](#use-postgresql-or-mysql).

## Konfigurasi sebelum digunakan

Sebelum dijalankan pertama kali, atur konfigurasi berikut di `config.yml` aplikasi atau melalui variabel lingkungan yang sesuai:

- **Bahasa default** (`i18n.defaultLocale`, atau `APP_DEFAULT_LOCALE`): bahasa yang digunakan untuk data awal. Default-nya adalah bahasa Inggris kecuali Anda mengubahnya; setel ke `zh-CN` agar data awal ditulis dalam bahasa Tionghoa Sederhana.
- **Administrator awal** (`users.initialAdmin`, atau `INITIAL_ADMIN_USERNAME`, `INITIAL_ADMIN_EMAIL`, dan `INITIAL_ADMIN_PASSWORD`): akun yang digunakan saat pertama kali masuk. Ganti kata sandi contohnya.
- **Kunci enkripsi** (`secrets.keys`, atau `SECRETS_KEYS`): digunakan oleh NocoITAM untuk mengenkripsi kunci model dan kredensial MDM yang disimpan. Atur sebelum mulai digunakan secara nyata, cadangkan dengan aman, dan pastikan tidak berubah saat Anda melakukan upgrade. Jika kunci hilang, kredensial tersebut harus dimasukkan ulang.
- **Alamat publik** (`app.publicOrigin`, atau `APP_PUBLIC_ORIGIN`): alamat untuk mengakses sistem, tanpa jalur (path). Tanpa pengaturan ini, penyimpanan dari browser akan ditolak.

<span id="use-postgresql-or-mysql"></span>
## Menggunakan PostgreSQL atau MySQL

Secara default, NocoITAM menyimpan datanya di SQLite, tetapi juga dapat berjalan di PostgreSQL dan MySQL (MariaDB menggunakan driver MySQL). Pilih basis data sebelum pertama kali dijalankan: menggantinya di kemudian hari tidak memindahkan data lama, dan basis data baru akan mulai dalam keadaan kosong.

1. Buat basis data kosong beserta akun yang memiliki izin untuk membuat tabel di dalamnya. Untuk MySQL, gunakan set karakter `utf8mb4`.
2. Di folder NocoITAM, buat file konfigurasi untuk basis data tersebut:

   ```bash
   pnpm nocobase config init --dialect postgres   # atau mysql
   ```

   Hasil build sudah menyertakan driver SQLite dan PostgreSQL; driver MySQL secara default hanya terpasang untuk pengembangan dan pengujian, dan opsi `--dialect mysql` juga memindahkannya ke dalam dependensi yang ikut dibawa hasil build. Jika `config.yml` sudah ada, `--force` akan menggantinya beserta kunci enkripsinya, jadi lakukan langkah ini sebelum Anda menyimpan kunci apa pun.
3. Isi detail koneksi di `config.yml` seperti dijelaskan pada [Koneksi dan dialek basis data](../../develop/app/database/connections-and-dialects.md#postgresql), lalu periksa dengan `pnpm nocobase config check`. Di server, variabel lingkungan `DB_DIALECT`, `DB_HOST`, `DB_PORT`, `DB_DATABASE`, `DB_USERNAME`, dan `DB_PASSWORD` akan menimpa pengaturan di `config.yml`.
4. Jalankan NocoITAM, atau lakukan build lalu deploy. Saat dijalankan pertama kali, tabel-tabel akan dibuat secara otomatis.
