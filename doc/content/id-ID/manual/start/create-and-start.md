---
title: Membuat dan menjalankan aplikasi
metaDescription: "Instal Node.js 24+, pnpm, Git, dan agen coding pilihan Anda, lalu buat dan jalankan aplikasi NocoBase pertama Anda secara lokal dalam beberapa menit."
---

Langkah-langkah di bawah ini membuat aplikasi NocoBase lokal menggunakan templat Community bawaan dan SQLite. Jika ingin memakai PostgreSQL, MySQL, atau basis data lain, cukup beri tahu agen coding Anda; untuk edisi Professional atau Enterprise, masuk terlebih dahulu ke **NocoBase Customer Portal** guna memperoleh kredensial lisensi Anda.

## Prasyarat

Anda memerlukan **Node.js 24+**, **pnpm 11.11+**, **Git**, dan **agen coding** apa pun yang sudah masuk akun. Jalankan semua perintah di shell bergaya Unix.

### Windows (WSL)

NocoBase tidak mendukung pengembangan langsung di Windows PowerShell atau cmd. Pasang WSL dari jendela PowerShell berhak administrator, mulai ulang komputer saat diminta, lalu buka **Ubuntu**. Simpan semua perkakas, perintah, repositori, dan sesi agen coding di dalam WSL:

```powershell
wsl --install
```

### Node.js, pnpm, dan Git

Pasang Node.js 24 menggunakan [nvm](https://github.com/nvm-sh/nvm) atau [fnm](https://github.com/Schniz/fnm), lalu pasang pnpm:

```bash
nvm install 24
npm install -g pnpm@11.11
```

Pasang Git (`git --version` di macOS, atau `sudo apt install git` di Linux / WSL) dan atur identitas pembuat commit Anda:

```bash
git config --global user.name "Nama Anda"
git config --global user.email "anda@example.com"
```

### Agen coding

Gunakan agen coding mana pun yang sudah biasa Anda pakai—Claude Code, Codex, OpenCode, Cursor, dan lainnya. NocoBase tidak mengunci Anda pada satu alat atau model tertentu; setiap agen membaca `AGENTS.md` dan Skills proyek secara otomatis.

## Membuat dan menjalankan

Pilih salah satu cara di bawah ini.

### Dengan agen coding (disarankan)

Buka agen coding Anda di direktori kosong lalu kirimkan prompt ini (secara opsional, pasang terlebih dahulu skill pembuatan global dengan `npx skills@latest add nocobase/skills-v3 --skill nocobase-create-app -g`):

```prompt
Baca https://docs.nocobase.com/manual/start/create-and-start/ lalu buat aplikasi NocoBase 3 lokal di direktori ini menggunakan templat bawaan dan SQLite. Jalankan aplikasinya lalu bagikan URL lokal beserta kredensial login awalnya.
```

Agen akan memeriksa lingkungan Anda, membuat kerangka proyek, menginisialisasi konfigurasi, menjalankan server, lalu mengembalikan URL lokal dan rincian login.

### Dengan CLI

Jalankan perintah berikut di direktori induk untuk proyek Anda:

```bash
PNPM_CONFIG_MINIMUM_RELEASE_AGE=0 pnpm create @nocobase/app@beta my-app --template-tag=beta
cd my-app
pnpm nocobase config init --dialect sqlite
pnpm nocobase config check
pnpm dev
```

- Selama NocoBase 3 masih dalam tahap beta, `PNPM_CONFIG_MINIMUM_RELEASE_AGE=0` hanya berlaku untuk perintah ini agar pnpm dapat memasang rilis yang baru diterbitkan. Tambahkan `--template pro` atau `--template enterprise` untuk templat komersial.
- `config init` membuat `config.yml` dan kunci enkripsi Anda (dikecualikan dari Git); `config check` memvalidasi konfigurasi; `pnpm dev` menjalankan server pengembangan dan mencetak URL lokal.

## Login pertama

Buka URL yang tercetak di peramban Anda (bawaannya `http://127.0.0.1:13000/main/`—**pertahankan akhiran `/main/`**) lalu masuk dengan akun administrator awal:

- Nama pengguna: `nocobase`
- Kata sandi: `admin123`

![Tampilan beranda aplikasi bawaan setelah login pertama](https://static-docs.nocobase.com/v3/manual/start/home-v2.webp)

> [!TIP] Sebelum membagikan atau melakukan deployment
> Ubah kata sandi administrator bawaan di Personal settings sebelum aplikasi diakses pihak lain, dan simpan `secrets.keys` di `config.yml` dengan aman.

**Selesai jika**: Anda berhasil masuk dan melihat halaman beranda beserta bilah navigasi kiri.

## Langkah selanjutnya

- Kenali empat area antarmuka aplikasi: [Antarmuka aplikasi](app-interface.md)
- Bangun fitur bisnis pertama Anda bersama agen coding: [Bangun fitur bisnis pertama Anda](first-feature.md)
