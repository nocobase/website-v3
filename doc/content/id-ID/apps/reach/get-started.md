---
title: Mulai
description: Instal NocoReach, buat proyek, siapkan model AI dan sumber data, hubungkan agen lokal, dan selesaikan tugas pertama Anda.
---

Untuk melihat-lihat tanpa menginstal apa pun, buka [demo online](https://solutions.nocobase.com/reach/). Anda akan masuk otomatis dengan akun demo, dan datanya fiktif. Untuk menjalankan NocoReach sendiri, instal dengan cara di bawah ini. NocoReach adalah aplikasi NocoBase 3 yang open source, dan kodenya ada di [GitHub](https://github.com/nocobase/NocoReach).

<span id="install"></span>
## Instalasi

### Instal dengan Docker

Ini adalah cara yang direkomendasikan, baik untuk mencoba maupun untuk penggunaan nyata. Di komputer atau server yang sudah terpasang Docker (Linux, macOS, atau Windows melalui WSL), satu perintah menjalankan NocoReach bersama PostgreSQL:

```bash
curl -fsSL https://raw.githubusercontent.com/nocobase/NocoReach/main/scripts/get-nocoreach/install.sh | sh
```

Untuk mencobanya terlebih dahulu, gunakan perintah berikut sebagai gantinya agar [data demo](demo-data.md) ikut ditambahkan. Start pertama memerlukan beberapa menit karena data demo sedang dibuat. Data demo tidak dapat dihapus, jadi jangan gunakan sistem yang memuatnya untuk pekerjaan nyata.

```bash
curl -fsSL https://raw.githubusercontent.com/nocobase/NocoReach/main/scripts/get-nocoreach/install.sh | sh -s -- --sample-data
```

Untuk opsi lainnya, akses dari komputer lain, upgrade, dan penghapusan, lihat [Deploy dengan Docker](docker.md).

<span id="run-from-the-source-code"></span>
### Jalankan dari kode sumber

Jalankan NocoReach dari kode sumber apabila Anda ingin mengubah kodenya. Anda memerlukan Node.js 24 atau versi lebih baru dan pnpm 11 (jalankan `corepack enable`). Secara default, data disimpan dalam file SQLite.

**Serahkan ke agen coding**: buka Claude Code, Codex, Cursor, atau agen coding lainnya di folder tempat NocoReach akan disimpan, lalu beri perintah berikut:

```text
Install NocoReach from https://github.com/nocobase/NocoReach, set the default language to English, start it with demo data, and follow its AGENTS.md and README.
```

**Instal secara manual**: jalankan perintah berikut di terminal secara berurutan:

```bash
git clone https://github.com/nocobase/NocoReach.git
cd NocoReach
pnpm install
pnpm nocobase config init --dialect sqlite
APP_DEFAULT_LOCALE=en-US APP_SAMPLE_DATA=true pnpm dev
```

`APP_DEFAULT_LOCALE=en-US` menetapkan bahasa Inggris sebagai bahasa default, dan `APP_SAMPLE_DATA=true` menambahkan data demo saat pertama kali dijalankan; hilangkan variabel ini untuk memulai dengan database baru tanpa data demo. Setiap pengguna dapat mengganti bahasa antarmuka ke bahasa Indonesia di menu akun.

Untuk men-deploy ke server dari kode sumber, atau untuk menggunakan PostgreSQL atau MySQL, lihat [Deploy dari kode sumber](deploy-from-source.md).

## Masuk

- **Docker**: buka alamat yang ditampilkan penginstal di akhir proses, biasanya `http://127.0.0.1:13000/`, lalu masuk dengan akun dan kata sandi yang ditampilkan: `admin` dan kata sandi yang dibuat otomatis.
- **Kode sumber**: alamatnya ada di terminal pada baris yang diawali `Local:`, biasanya `http://127.0.0.1:13000/main/`. Nama pengguna dan kata sandi ada di `users.initialAdmin` dalam `config.yml`; nama pengguna defaultnya `nocobase`.

Jika port 13000 sudah digunakan, port lain akan dipakai secara otomatis.

## Buat proyek

Satu proyek mewakili satu situs web atau produk, dengan sumber data, analisis harian, peluang, dan tugasnya sendiri.

1. Klik nama proyek di bagian atas halaman dan pilih **Tambah proyek**.
2. Isi **Nama proyek** dan **URL situs web**, lalu pilih **Bahasa konten AI**. Analisis harian, peluang, dokumen tugas, dan memori proyek semuanya ditulis dalam bahasa ini.
3. Klik **Buat dan hubungkan data**.

![Dialog untuk menambah proyek, dengan nama, URL situs web, dan bahasa konten AI](https://static-docs.nocobase.com/v3/apps/reach/en/new-project.webp)

## Siapkan model AI

Analisis harian, penyuntingan dan saran, serta panel percakapan menggunakan model cloud, yang Anda bayar ke penyedia model sesuai pemakaian.

1. Buka **Tim AI › Agen** dan klik **Hubungkan layanan model**.
2. Pilih penyedia, tempel kunci API, dan simpan setelah pengujian berhasil.

Ketiganya langsung dapat digunakan. Untuk memberi salah satunya model yang berbeda, klik **Pengaturan** di sebelahnya; lihat [Pengelolaan agen](agents.md#model-services).

<span id="connect-your-first-data-source"></span>
## Hubungkan sumber data pertama Anda

Buka **Pengaturan › Sumber data**. Ada tiga cara untuk memulai:

- **Temukan sumber data di situs web Anda**: masukkan alamat situs web Anda dan klik **Temukan data**. NocoReach membaca beranda dan tautannya, mencantumkan situs dokumentasi, repositori GitHub, dan forum komunitas yang ditemukan, lalu menghubungkannya setelah Anda konfirmasi.
- **Gunakan agen di komputer Anda**: klik **Salin instruksi untuk agen Anda** dan tempelkan ke Claude Code atau Codex di komputer Anda. Agen menyusun rencana koneksi dan menghubungkan semuanya setelah Anda konfirmasi. Otorisasi dan token tetap Anda masukkan sendiri di browser.
- **Satu per satu**: pilih sumber data di halaman tersebut dan klik **Hubungkan**.

Mulailah dengan **Konten situs web** dan [Google](google.md). Yang pertama hanya memerlukan alamat; yang kedua menyediakan data trafik dan pencarian, dasar dari sebagian besar analisis. Untuk sumber data lainnya, lihat [Ringkasan sumber data](connections.md).

Setelah data tersinkron, klik **Perbarui analisis** di **Wawasan** untuk analisis pertama Anda. Selanjutnya analisis berjalan setiap hari pukul 09:00.

## Hubungkan agen lokal

Tugas seperti menulis artikel atau mengubah situs web dikerjakan oleh Claude Code atau Codex di komputer atau server Anda, dengan akun yang masuk di sana.

1. Di komputer yang selalu menyala dan online, instal Claude Code atau Codex lalu masuk.
2. Buka **Tim AI › Agen**, klik **Tambah lingkungan eksekusi**, dan jalankan perintah yang ditampilkan di komputer tersebut.
3. Setelah lingkungan eksekusi online, aktifkan agen lokal dan jadikan sebagai agen default proyek.

Agar agen dapat mengubah situs web Anda, hubungkan juga **Kode sumber situs web (repositori Git)** di **Sumber data**; untuk menerbitkan artikel ke CMS, hubungkan **CMS blog**. Lihat [Tujuan penerbitan](publishing-targets.md).

## Selesaikan tugas pertama Anda

1. Buka **Peluang**, pilih salah satu, lalu baca potensi pertumbuhan dan buktinya.
2. Klik **Serahkan ke agen**. NocoReach membuat tugas dan membuka halamannya, dengan penjelasan tugas dan bukti yang sudah terisi.
3. Periksa penjelasan tugas, panduan kerja, dan halaman yang diubah, lalu klik **Mulai**.
4. Setelah agen selesai, tugas berpindah ke **Perlu tindakan Anda** dan Anda diberi tahu. Periksa hasilnya, lalu edit langsung, minta perubahan, atau setujui.
5. Setelah disetujui, perubahan digabungkan dan ditayangkan, atau artikel disimpan sebagai draf di CMS Anda. NocoReach membandingkan data sebelum dan sesudahnya pada hari ke-7 dan ke-28; lihat [Hasil](results.md).
