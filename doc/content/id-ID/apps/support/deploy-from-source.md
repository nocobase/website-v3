---
title: "Penerapan dari kode sumber"
description: "Bangun NocoSupport dari kode sumbernya dan terapkan ke server, atur administrator, kunci enkripsi, dan alamat publik, serta jalankan di PostgreSQL atau MySQL."
---

Lakukan penerapan dari kode sumber jika Anda telah mengubah kode NocoSupport. Jika tidak, [Penerapan dengan Docker](docker.md) jauh lebih sederhana.

## Membangun dan menerapkan

Terapkan NocoSupport sebagaimana aplikasi NocoBase lainnya; lihat [Ringkasan deployment produksi](../../manual/operations/deployment/overview.md). Cara yang direkomendasikan adalah [Deploy dengan PM2 (app-installer)](../../manual/operations/deployment/pm2.md); jika berada di belakang Nginx atau proxy lain, lihat [Konfigurasi reverse proxy dan HTTPS](../../manual/operations/deployment/reverse-proxy.md). Anda juga dapat menyerahkan proses ini kepada agen coding.

Sistem untuk penggunaan nyata harus dimulai pada basis data baru tanpa data demo, jadi jangan atur `APP_SAMPLE_DATA`. Untuk menggunakan PostgreSQL atau MySQL, siapkan terlebih dahulu sebelum membangun aplikasi; lihat [Menggunakan PostgreSQL atau MySQL](#use-postgresql-or-mysql).

<span id="configure-before-going-live"></span>
## Konfigurasi sebelum mulai digunakan

Sebelum pertama kali dijalankan, atur parameter berikut di `config.yml` aplikasi atau melalui variabel lingkungan yang sesuai:

- **Bahasa default** (`i18n.defaultLocale`, atau `APP_DEFAULT_LOCALE`): bahasa yang pertama kali dilihat anggota tim baru. Default-nya bahasa Inggris jika tidak diatur, misalnya ke `zh-CN` untuk bahasa Mandarin Sederhana.
- **Administrator awal** (`users.initialAdmin`, atau `INITIAL_ADMIN_USERNAME`, `INITIAL_ADMIN_EMAIL`, dan `INITIAL_ADMIN_PASSWORD`): akun yang Anda gunakan untuk masuk pertama kali. Ganti kata sandi contohnya.
- **Kunci enkripsi** (`secrets.keys`, atau `SECRETS_KEYS`): NocoSupport menggunakannya untuk mengenkripsi kunci model, kata sandi kotak surat, dan kredensial koneksi platform yang tersimpan. Atur sebelum mulai digunakan, cadangkan dengan aman, dan jangan ubah saat melakukan pembaruan. Jika hilang, seluruh kredensial tersebut harus dimasukkan ulang.
- **Alamat publik** (`app.publicOrigin`, atau `APP_PUBLIC_ORIGIN`): alamat sistem yang diakses pengguna lain, tanpa path. Tanpa pengaturan ini, penyimpanan dari browser akan ditolak; tautan ke artikel Help center dalam balasan dan alamat callback setiap platform juga bergantung pada nilai ini.

Pemulihan kata sandi di portal pelanggan, email notifikasi, dan fitur sejenis memerlukan layanan email yang dapat mengirim pesan, yang dikonfigurasi di bawah `mail.providers` pada `config.yml`.

<span id="use-postgresql-or-mysql"></span>
## Menggunakan PostgreSQL atau MySQL

Secara default NocoSupport menyimpan data di SQLite, namun juga mendukung PostgreSQL dan MySQL (MariaDB menggunakan driver MySQL). Pilih basis data sebelum pertama kali dijalankan: mengubahnya di kemudian hari tidak memindahkan data, dan basis data baru akan dimulai dalam keadaan kosong.

1. Buat basis data kosong beserta akun yang memiliki izin membuat tabel di dalamnya. Untuk MySQL, gunakan set karakter `utf8mb4`.
2. Di folder NocoSupport, buat konfigurasi untuk basis data tersebut:

   ```bash
   pnpm nocobase config init --dialect postgres   # or mysql
   ```

   Hasil build sudah menyertakan driver SQLite dan PostgreSQL; untuk MySQL, perintah ini juga memindahkan driver-nya ke dependensi yang disertakan dalam build. Jika `config.yml` sudah ada, `--force` akan menggantinya beserta kunci enkripsinya, jadi lakukan langkah ini sebelum menyimpan kunci apa pun.
3. Isi detail koneksi di `config.yml` seperti pada [Koneksi dan dialek basis data](../../develop/app/database/connections-and-dialects.md#postgresql), lalu periksa dengan `pnpm nocobase config check`. Di server, variabel lingkungan `DB_DIALECT`, `DB_HOST`, `DB_PORT`, `DB_DATABASE`, `DB_USERNAME`, dan `DB_PASSWORD` akan menimpa nilai di `config.yml`.
4. Jalankan NocoSupport, atau bangun dan terapkan ke server. Tabel akan dibuat otomatis saat pertama kali dijalankan.
