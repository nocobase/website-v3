---
title: "Mulai cepat"
description: "Mulai menggunakan NocoCRM: coba demo online, instal dengan Docker atau dari kode sumber, lalu siapkan untuk tim Anda."
---

Jika Anda ingin melihat-lihat tanpa menginstal apa pun, buka [demo online](https://solutions.nocobase.com/crm/). Anda akan masuk otomatis ke akun demo; data di dalamnya bersifat fiktif dan tidak dapat diubah. Untuk menjalankan NocoCRM sendiri, ikuti langkah instalasi di bawah ini. NocoCRM adalah aplikasi NocoBase 3 open source, dan kode sumbernya tersedia di [GitHub](https://github.com/nocobase/NocoCRM).

<span id="install"></span>
## Instalasi

### Instal dengan Docker

Ini adalah cara yang direkomendasikan, baik untuk mencoba NocoCRM maupun untuk penggunaan produksi. Di komputer atau server yang sudah terpasang Docker (Linux, macOS, atau Windows melalui WSL), satu perintah sudah cukup untuk menjalankan NocoCRM bersama PostgreSQL:

```bash
curl -fsSL https://raw.githubusercontent.com/nocobase/NocoCRM/main/scripts/get-nococrm/install.sh | sh
```

Jika ingin sekadar mencoba, tambahkan data demo: sebuah tim penjualan fiktif lengkap dengan pelanggan, peluang, tugas, dan persetujuannya; lihat [Data demo](demo-data.md). Data demo tidak dapat dihapus, jadi jangan gunakan instalasi tersebut untuk operasional nyata.

```bash
curl -fsSL https://raw.githubusercontent.com/nocobase/NocoCRM/main/scripts/get-nococrm/install.sh | sh -s -- --sample-data
```

Untuk opsi lainnya, cara mengakses dari komputer lain, upgrade, dan penghapusan, lihat [Deploy dengan Docker](docker.md).

<span id="run-from-the-source-code"></span>
### Jalankan dari kode sumber

Jalankan NocoCRM dari kode sumber apabila Anda ingin memodifikasi kodenya. Anda memerlukan Node.js 24 atau versi lebih baru dan pnpm 11 (jalankan `corepack enable`); secara default, data disimpan dalam file SQLite.

**Serahkan ke agen coding**: buka Claude Code, Codex, Cursor, atau agen coding lainnya di folder tempat NocoCRM akan disimpan, lalu beri perintah berikut:

```text
Install NocoCRM from https://github.com/nocobase/NocoCRM, set the default language to English, start it with demo data, and follow its AGENTS.md and README.
```

Agen tersebut akan mengkloning kode, menginstal dependensi, membuat konfigurasi, dan menjalankan NocoCRM dengan data demo.

**Instal secara manual**: jalankan perintah berikut di terminal secara berurutan:

```bash
git clone https://github.com/nocobase/NocoCRM.git
cd NocoCRM
pnpm install
pnpm nocobase config init --dialect sqlite
APP_DEFAULT_LOCALE=en-US APP_SAMPLE_DATA=true pnpm dev
```

`APP_DEFAULT_LOCALE=en-US` mengatur bahasa default ke bahasa Inggris, dan `APP_SAMPLE_DATA=true` menambahkan data demo saat pertama kali dijalankan; hilangkan variabel tersebut untuk memulai dengan basis data baru tanpa data demo.

Untuk men-deploy ke server dari kode sumber, atau menjalankannya di PostgreSQL atau MySQL, lihat [Deploy dari kode sumber](deploy-from-source.md).

## Masuk ke aplikasi

- **Docker**: buka alamat yang ditampilkan installer di bagian akhir, biasanya `http://127.0.0.1:13000/`, lalu masuk menggunakan akun dan kata sandi yang ditampilkan: `admin` beserta kata sandi yang dibuat secara otomatis.
- **Kode sumber**: agen coding akan memberi tahu alamatnya; jika Anda menginstal secara manual, lihat baris terminal yang diawali `Local:`, biasanya `http://127.0.0.1:13000/main/`. Masuk dengan nama pengguna `nocobase` dan kata sandi `admin123`.

Jika port 13000 sudah dipakai, port lain akan digunakan secara otomatis. Dengan data demo, Anda juga dapat masuk sebagai salah satu dari empat tenaga penjualan demo; lihat [Data demo](demo-data.md).

<span id="set-up-ai-models"></span>
## Atur model AI

Fitur AI di NocoCRM memerlukan layanan model. Instalasi baru belum memilikinya, jadi tambahkan terlebih dahulu di **System settings › AI › Model services**.

![Halaman Model services dengan layanan DeepSeek](https://static-docs.nocobase.com/v3/apps/crm/models.webp)

Setelah itu, buka **AI › Agents**:

- Di bagian **Settings** pada **Sales Expert**, pilih **Available models**. Minimal satu model harus dipilih, jika tidak, pengguna tidak akan bisa memulai percakapan.
- Agen latar belakang yang belum dipilih modelnya akan menggunakan model pertama yang tersedia di layanan model. Untuk memakai model lain, pilih di **Settings** pada halaman Agen tersebut.

## Sebelum digunakan secara nyata

Sistem untuk penggunaan nyata dijalankan di server dengan basis data baru tanpa data demo. Konfigurasi yang Anda buat di komputer lokal tidak ikut terbawa, jadi lakukan langkah-langkah berikut pada sistem di server.

### Jelaskan bisnis Anda

1. Di **System settings › Business settings**, atur mata uang, zona waktu bisnis, dan bahasa kerja AI, serta sesuaikan jumlah hari untuk pengingat dan data yang mandek bila perlu; lihat [Pengaturan bisnis](settings.md).
2. Di **System settings › AI › Business guidance**, jelaskan perusahaan Anda: apa yang Anda jual, edisi dan harga yang tersedia, serta siapa target pelanggan Anda. Agen tidak akan pernah mengutip harga kepada pelanggan di luar yang tertulis di sini; lihat [Panduan bisnis](agents.md#business-guidance).
3. Untuk mencatat detail pelanggan yang belum memiliki field bawaan di NocoCRM, tambahkan [field kustom](custom-fields.md).

### Tambahkan anggota tim

Di **System settings › Users**, buat atau undang anggota tim lalu berikan peran **Salesperson** atau **Sales manager**. Manajer penjualan adalah pihak yang memutuskan persetujuan, sehingga Anda memerlukan setidaknya satu orang dengan peran tersebut; lihat [Peran dan izin akses](roles-and-permissions.md#add-members-and-assign-roles).

### Hubungkan kotak surat

Setiap anggota menghubungkan kotak surat masing-masing di **Communication › Mailboxes**. Setelah terhubung, email yang dipertukarkan dengan pelanggan akan muncul di data yang bersangkutan, dan Agen akan membacanya saat menindaklanjuti; lihat [Email](mail.md).

### Impor data

Untuk memindahkan data pelanggan Anda yang sudah ada, [impor file CSV](import-and-export.md) berisi prospek, perusahaan, kontak, dan peluang.

Begitu anggota tim mulai membuat prospek dan mencatat aktivitas mereka, saran dari [Lead follow-up](lead-follow-up.md) dan [Opportunity follow-up](opportunity-follow-up.md) akan mulai muncul di [To decide](inbox.md).
