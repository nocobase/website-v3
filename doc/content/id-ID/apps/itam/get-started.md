---
title: "Mulai cepat"
description: "Mulai menggunakan NocoITAM: coba demo online, instal dengan Docker atau dari kode sumber, lalu siapkan untuk tim TI Anda."
---

Jika Anda ingin melihat-lihat tanpa menginstal apa pun, buka [demo online](https://solutions.nocobase.com/itam/). Anda akan masuk otomatis ke akun demo; data di dalamnya bersifat fiktif dan tidak dapat diubah. Untuk menjalankan NocoITAM sendiri, ikuti langkah instalasi di bawah ini. NocoITAM adalah aplikasi NocoBase 3 open source, dan kode sumbernya tersedia di [GitHub](https://github.com/nocobase/NocoITAM).

<span id="install"></span>
## Instalasi

### Instal dengan Docker

Ini adalah cara yang direkomendasikan, baik untuk mencoba NocoITAM maupun untuk penggunaan nyata. Di komputer atau server yang sudah terpasang Docker (Linux, macOS, atau Windows melalui WSL), satu perintah sudah cukup untuk menjalankan NocoITAM bersama PostgreSQL:

```bash
curl -fsSL https://raw.githubusercontent.com/nocobase/NocoITAM/main/scripts/get-nocoitam/install.sh | sh
```

Jika ingin sekadar mencoba, tambahkan data demo: sebuah perusahaan fiktif dengan sekitar empat puluh karyawan beserta perangkat, stok, lisensi software, PO, perbaikan, stock opname, penghapusan, serta platform Intune dan Jamf demo; lihat [Data demo](demo-data.md). Data demo tidak dapat dihapus, jadi jangan gunakan instalasi tersebut untuk operasional nyata.

```bash
curl -fsSL https://raw.githubusercontent.com/nocobase/NocoITAM/main/scripts/get-nocoitam/install.sh | sh -s -- --sample-data
```

Untuk opsi lainnya, cara mengakses dari komputer lain, upgrade, dan penghapusan, lihat [Deploy dengan Docker](docker.md).

<span id="run-from-the-source-code"></span>
### Jalankan dari kode sumber

Jalankan NocoITAM dari kode sumber apabila Anda ingin memodifikasi kodenya. Anda memerlukan Node.js 24 atau versi lebih baru dan pnpm 11 (jalankan `corepack enable`); secara default, data disimpan dalam file SQLite.

**Serahkan ke agen coding**: buka Claude Code, Codex, Cursor, atau agen coding lainnya di folder tempat NocoITAM akan disimpan, lalu beri perintah berikut:

```text
Install NocoITAM from https://github.com/nocobase/NocoITAM, set the default language to English, start it with demo data, and follow its AGENTS.md and README.
```

Agen tersebut akan mengkloning kode, menginstal dependensi, membuat konfigurasi, dan menjalankan NocoITAM dengan data demo.

**Instal secara manual**: jalankan perintah berikut di terminal secara berurutan:

```bash
git clone https://github.com/nocobase/NocoITAM.git
cd NocoITAM
pnpm install
pnpm nocobase config init --dialect sqlite
pnpm nocobase config set i18n.defaultLocale=en-US
APP_SAMPLE_DATA=true pnpm dev
```

`i18n.defaultLocale=en-US` mengatur bahasa default ke bahasa Inggris: kategori awal, lokasi, departemen, panduan bisnis, dan data demo ditulis dalam bahasa Inggris dengan mata uang dolar AS serta zona waktu US Eastern. Pengaturan ini hanya berlaku saat basis data dibuat pada proses mulai pertama. `APP_SAMPLE_DATA=true` menambahkan data demo saat pertama kali dijalankan; hilangkan variabel tersebut untuk memulai dengan basis data baru tanpa data demo.

Untuk men-deploy ke server dari kode sumber, atau menjalankannya di PostgreSQL atau MySQL, lihat [Deploy dari kode sumber](deploy-from-source.md).

## Masuk ke aplikasi

- **Docker**: buka alamat yang ditampilkan installer di bagian akhir, biasanya `http://127.0.0.1:13000/`, lalu masuk menggunakan akun dan kata sandi yang ditampilkan: `admin` beserta kata sandi yang dibuat secara otomatis.
- **Kode sumber**: agen coding akan memberi tahu alamatnya; jika Anda menginstal secara manual, lihat baris terminal yang diawali `Local:`, biasanya `http://127.0.0.1:13000/main/`. Masuk dengan nama pengguna `nocobase` dan kata sandi `admin123`.

Jika port 13000 sudah dipakai, port lain akan digunakan secara otomatis. Dengan data demo, Anda juga dapat masuk sebagai salah satu akun demo tim TI untuk melihat sistem dari sudut pandang masing-masing peran; lihat [Data demo](demo-data.md).

## Atur model AI

Asset Steward dan Agen latar belakang memerlukan layanan model; fitur lainnya tidak membutuhkannya. Instalasi baru belum memiliki layanan model, jadi tambahkan terlebih dahulu layanan model beserta kuncinya di **System settings › AI › Model services**, seperti DeepSeek, OpenAI, Claude, Gemini, atau Qwen.

Asset Steward, Agen latar belakang, dan fitur bantu AI di seluruh aplikasi menggunakan model obrolan default sistem hingga Anda memilih model lain untuk salah satunya di halamannya pada **Agents**. Pencarian web memerlukan model yang mendukung pencarian, seperti DeepSeek, OpenAI, Claude, Gemini, atau Qwen melalui alamat resmi penyedianya; lihat [Model, Skills, dan instruksi](agents.md#models-skills-and-instructions).

## Sebelum digunakan secara nyata

Sistem untuk penggunaan nyata dijalankan di server dengan basis data baru tanpa data demo. Konfigurasi yang Anda buat di komputer lokal tidak ikut terbawa, jadi lakukan langkah-langkah berikut pada sistem di server.

### Jelaskan bisnis Anda

1. Di **System settings › Business settings**, atur mata uang, zona waktu, bahasa kerja AI, serta siapa yang berwenang menyetujui PO dan penghapusan (secara default adalah IT Asset Manager). Sesuaikan ambang batas pengingat dan aturan penomoran bila perlu. Lihat [Pengaturan bisnis](settings.md).
2. Di **System settings › AI › Business guidance**, tuliskan aturan perusahaan Anda: ukuran perusahaan dan kantor-kantornya, perlengkapan standar untuk tiap peran, siklus penggantian, anggaran, serta hal-hal yang memerlukan persetujuan. Asset Steward dan setiap Agen bekerja berdasarkan panduan ini; lihat [Panduan bisnis](agents.md#business-guidance).
3. Di **Reference data**, lengkapi kategori, model, vendor, lokasi, dan departemen, lalu atur perlengkapan onboarding untuk setiap departemen dan jabatan; lihat [Data referensi](master-data.md) dan [Karyawan, karyawan masuk & keluar](people.md#onboarding-kits-and-preparing-joiners).

### Tambahkan anggota tim

Pendaftaran mandiri nonaktif secara default. Di **System settings › Users**, buat akun atau kirim undangan untuk tim TI, lalu berikan peran **IT Asset Manager** atau **IT Support**; lihat [Peran dan izin akses](roles-and-permissions.md). Karyawan biasa tidak memerlukan akun; mereka dicatat sebagai data karyawan di **Reference data › People**.

### Hubungkan platform manajemen perangkat

Jika Anda mengelola komputer dan ponsel dengan Microsoft Intune atau Jamf Pro, hubungkan keduanya di **System settings › Business settings › MDM**. Setelah terhubung, sistem menyinkronkan daftar perangkat setiap malam dan mencocokkannya dengan daftar aset berdasarkan nomor seri, lalu perangkat yang memiliki selisih akan muncul di **MDM review**; lihat [Menghubungkan Intune dan Jamf](device-sync.md).

### Impor data

Untuk memasukkan daftar aset yang sudah Anda miliki, [impor file CSV](import-and-export.md) pada masing-masing daftar. Data terkait dimasukkan berdasarkan nama, jadi impor data referensi terlebih dahulu—seperti lokasi, departemen, karyawan, dan model—baru kemudian perangkat, stok, dan lisensi software.

Karyawan dengan tanggal mulai kerja lebih dari 30 hari sebelum datanya dimasukkan akan dicatat sebagai karyawan lama dan tidak melalui proses onboarding. Begitu aset Anda masuk, risiko seperti tanggal kedaluwarsa, kelebihan alokasi, dan stok menipis akan muncul di **Needs attention** pada [Workbench](workbench-and-reports.md#needs-attention).
