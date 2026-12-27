---
title: "Mulai cepat"
description: "Mulai menggunakan NocoSupport: coba demo online, instal dengan Docker atau dari kode sumber, lalu siapkan untuk tim dukungan pelanggan Anda."
---

Untuk melihat-lihat tanpa menginstal apa pun, buka [demo online](https://solutions.nocobase.com/support/). Halaman tersebut akan otomatis memasukkan Anda ke akun demo; datanya bersifat fiktif dan tidak dapat diubah. Untuk menjalankan NocoSupport sendiri, instal dengan langkah-langkah di bawah ini. NocoSupport adalah aplikasi NocoBase 3 open source, dan kode sumbernya tersedia di [GitHub](https://github.com/nocobase/NocoSupport).

<span id="install"></span>
## Instalasi

### Instal dengan Docker

Ini adalah cara yang direkomendasikan, baik untuk mencoba NocoSupport maupun untuk penggunaan produksi. Di komputer atau server yang sudah terpasang Docker (Linux, macOS, atau Windows di WSL), satu perintah langsung menjalankan NocoSupport bersama PostgreSQL:

```bash
curl -fsSL https://raw.githubusercontent.com/nocobase/NocoSupport/main/scripts/get-nocosupport/install.sh | sh
```

Untuk mencobanya terlebih dahulu, tambahkan data demo: simulasi tim dukungan pelanggan dari sebuah vendor perangkat lunak fiktif lengkap dengan pelanggan, tiket dari berbagai saluran, tugas, persetujuan, dan artikel basis pengetahuan; lihat [Data demo](demo-data.md). Data demo tidak dapat dihapus, jadi jangan gunakan instalasi ini untuk penggunaan nyata.

```bash
curl -fsSL https://raw.githubusercontent.com/nocobase/NocoSupport/main/scripts/get-nocosupport/install.sh | sh -s -- --sample-data
```

Bahasa default-nya adalah bahasa Inggris, begitu pula data demo-nya. Tambahkan `--lang zh-CN` untuk bahasa Mandarin Sederhana. Untuk opsi lainnya, cara mengakses dari komputer lain, pembaruan, dan penghapusan, lihat [Penerapan dengan Docker](docker.md).

<span id="run-from-the-source-code"></span>
### Menjalankan dari kode sumber

Jalankan NocoSupport dari kode sumbernya jika Anda ingin mengubah kode aplikasi. Anda memerlukan Node.js 24 atau lebih baru dan pnpm 11 (jalankan `corepack enable`); secara default data disimpan dalam berkas SQLite.

**Serahkan kepada agen coding**: buka Claude Code, Codex, Cursor, atau agen coding lainnya di folder tempat NocoSupport akan dipasang, lalu berikan instruksi berikut:

```text
Install NocoSupport from https://github.com/nocobase/NocoSupport, set the default language to English, start it with demo data, and follow its AGENTS.md and README.
```

Agen coding akan mengkloning kode, menginstal dependensi, menghasilkan konfigurasi, dan menjalankan NocoSupport dengan data demo.

**Instal secara manual**: jalankan perintah berikut di terminal secara berurutan:

```bash
git clone https://github.com/nocobase/NocoSupport.git
cd NocoSupport
pnpm install
pnpm nocobase config init --dialect sqlite
APP_SAMPLE_DATA=true pnpm dev
```

`APP_SAMPLE_DATA=true` menambahkan data demo saat pertama kali dijalankan; hilangkan opsi ini untuk memulai dengan basis data baru tanpa data demo. Bahasa default-nya adalah bahasa Inggris, dan data demo ditulis dalam bahasa Inggris. Untuk bahasa Mandarin Sederhana, jalankan `pnpm nocobase config set i18n.defaultLocale=zh-CN` sebelum pertama kali menjalankan `pnpm dev`: pengaturan ini hanya berlaku saat pertama kali dijalankan, dan data demo akan ditulis dalam bahasa Mandarin Sederhana.

Untuk menerapkannya ke server dari kode sumber, atau menjalankannya di PostgreSQL atau MySQL, lihat [Penerapan dari kode sumber](deploy-from-source.md).

## Masuk

- **Docker**: buka alamat yang ditampilkan installer di bagian akhir, biasanya `http://127.0.0.1:13000/`, lalu masuk dengan akun dan kata sandi yang ditampilkan: `admin` dan kata sandi yang dibuat secara otomatis.
- **Kode sumber**: agen coding akan memberi tahu alamatnya; jika Anda menginstal secara manual, alamatnya ada pada baris terminal yang diawali `Local:`, biasanya `http://127.0.0.1:13000/main/`. Masuk dengan nama pengguna `nocobase` dan kata sandi `admin123`.

Jika port 13000 sudah digunakan, sistem akan memakai port lain. Dengan data demo, Anda juga dapat masuk sebagai anggota tim dukungan demo, atau membuka portal pelanggan sebagai pelanggan; lihat [Data demo](demo-data.md).

<span id="set-up-ai-models"></span>
## Menyiapkan model AI

Hanya Agen yang memerlukan layanan model AI. Fitur lain tidak membutuhkannya.

1. Di **System settings › AI › Models**, tambahkan layanan model dan masukkan kuncinya, misalnya DeepSeek, OpenAI, Claude, Gemini, atau Qwen.
2. Buka **Agent** di bilah sisi, pilih model, lalu simpan.

Agen aktif secara default dan langsung mulai bekerja begitu Anda memilih model. Konten tiket akan dikirim ke penyedia model yang dipilih. Untuk detail fungsi masing-masing kapabilitas, lihat [Halaman Agen](agents.md).

## Sebelum digunakan secara nyata

Sistem untuk penggunaan nyata berjalan di server dengan basis data baru tanpa data demo. Pengaturan yang Anda buat di komputer lokal tidak ikut berpindah, jadi lakukan langkah-langkah berikut pada sistem di server setelah [menyiapkan model AI](#set-up-ai-models) di sana.

### Menyiapkan layanan dan aturan

1. Di **System settings › Service catalog**, atur jam kerja dan target untuk setiap prioritas sesuai layanan yang Anda jual, lalu pilih layanan default; lihat [Layanan dan SLA](services-and-sla.md).
2. Buat tag yang sering digunakan di **Tags**, dan tentukan kepada siapa tiket baru diarahkan di **Assignment rules**; lihat [Konfigurasi bisnis](settings.md).
3. Di **System settings › Ticket rules**, sesuaikan masa pembukaan kembali serta pengingat dan penutupan otomatis untuk tiket yang menunggu pelanggan; lihat [Aturan tiket](ticket-rules.md).
4. Di **Agent** pada bilah sisi, isi **Background**: profil perusahaan, produk dan edisi, kebijakan layanan, dan informasi relevan lainnya. Agen akan merujuk ke informasi ini saat bekerja membantu tim Anda; lihat [Halaman Agen](agents.md#basics).

### Menambahkan anggota tim

NocoSupport tidak memiliki pendaftaran mandiri. Di **System settings › Users**, buat akun untuk tim dukungan Anda atau kirim undangan, lalu berikan peran **Agent** atau **Supervisor** kepada masing-masing orang; lihat [Peran dan izin](roles-and-permissions.md).

### Memasukkan data pelanggan

Buat perusahaan dan kontak di **Customers** pada bilah sisi, lalu catat layanan yang dibeli setiap perusahaan beserta masa berlakunya di tab **Services** perusahaan; lihat [Perusahaan dan kontak](customers.md). Agar pelanggan dapat mengirim dan memantau tiket secara online, aktifkan **Portal sign-in** untuk kontak tersebut; lihat [Portal pelanggan](customer-portal.md).

### Menghubungkan saluran

Di **System settings › Connections**, hubungkan kotak surat dukungan, formulir web, setiap platform chat, dan API Anda; lihat [Saluran dan penautan grup](channels.md). Grup atau obrolan di platform chat harus ditautkan ke suatu perusahaan terlebih dahulu agar pesannya menjadi tiket perusahaan tersebut.

### Menyiapkan basis pengetahuan

Tulis artikel bantuan di **Knowledge** pada bilah sisi, atau impor dokumentasi produk yang sudah Anda miliki di bawah **External documents**; lihat [Basis pengetahuan](knowledge.md). Baik draf balasan maupun balasan otomatis bergantung pada konten ini.
