---
title: Plugin Skills
metaDescription: "Tulis dan sinkronkan Skills integrasi plugin di direktori skills/ untuk Agen aplikasi host, sambil memelihara konvensi pengembangan dan verifikasi tingkat kode sumber di AGENTS.md pada root plugin."
---

Plugin NocoBase 3 dapat menyertakan dua jenis panduan Agen yang menyasar audiens dan tanggung jawab berbeda:

| Berkas | Audiens | Konten inti | Disinkronkan oleh `skills sync`? |
| --- | --- | --- | --- |
| `<plugin>/skills/<skill>/SKILL.md` | Agen aplikasi host yang menggunakan plugin | Entri publik, prasyarat, langkah integrasi, izin, dan metode verifikasi | Ya (disinkronkan ke `<app>/.agents/skills/<skill>/`) |
| `<plugin>/AGENTS.md` (dan `CLAUDE.md`) | Pengembang dan Agen yang memelihara kode sumber plugin | Tata letak modul internal, perubahan terkait, kontrak kompatibilitas, dan perintah pemeriksaan | Tidak (tetap berada di root plugin) |

Plugin Skill hanya menjelaskan cara menggunakan kontrak publik milik plugin. Skill **tidak** mengimplementasikan logika runtime dan **tidak** mendaftarkan entrypoint Client, Server, atau CLI secara otomatis. Memisahkan petunjuk integrasi konsumen di `skills/` dan batasan pemeliharaan kode sumber di `AGENTS.md` membuat kedua dokumen tetap fokus dan ringkas.

## Menulis Plugin Skills (`skills/`)

### Kapan perlu menulisnya dan aturan penamaan kepemilikan paket

Sediakan Plugin Skill ketika Agen aplikasi perlu memanggil API publik plugin, menyusun komponen atau hook yang diekspor, menyelesaikan `ServiceToken`, menjalankan perintah CLI, atau memecahkan masalah konfigurasi. Plugin yang hanya berisi satu halaman mandiri sederhana tanpa langkah integrasi tambahan tidak memerlukannya.

Saat membuat plugin baru, sertakan `--with skills` untuk membuat draf lalu ganti isinya dengan kapabilitas nyata yang sudah terverifikasi sebelum mendaftarkan plugin. Untuk plugin yang sudah ada, buat direktori `skills/` secara langsung:

```text
packages/app-plugin-notice-cli/
├── cli/
├── skills/
│   └── acme-app-plugin-notice-cli/
│       └── SKILL.md
└── package.json
```

Nama direktori Skill harus sama persis dengan `name` pada frontmatter dan mematuhi prefiks kepemilikan paket secara ketat (huruf kecil kebab-case):

- `@nocobase/app-plugin-notice-cli` dipetakan ke prefiks `nocobase-app-plugin-notice-cli`.
- Pertahankan scope kustom di dalam prefiks: `@acme/app-plugin-notice-cli` dipetakan ke `acme-app-plugin-notice-cli` dan tidak boleh mengklaim prefiks `nocobase-*`.
- Ketika memecah menjadi beberapa Skill, pisahkan berdasarkan **tugas host yang independen** (bukan berdasarkan direktori `client/` atau `server/`) lalu tambahkan sufiks tugas setelah prefiks yang dimiliki (misalnya, `acme-app-plugin-audit-diagnostics`).
- Jangan pernah mengklaim prefiks paket lain atau nama cadangan `nocobase-app-plugin-development`.

Pastikan array `files` pada `package.json` plugin menyertakan `dist` dan `skills` agar Skills ikut terkirim bersama paket yang dipublikasikan:

```json
{
  "files": ["dist", "skills"]
}
```

### Menyusun `SKILL.md` berdasarkan tugas host

Susun konten di sekitar tugas nyata yang akan ditangani oleh Agen aplikasi:

- Nyatakan kondisi pemicu yang konkret dan pengecualian secara eksplisit di dalam `description`.
- Jaga `SKILL.md` tetap singkat dan dapat langsung dijalankan, hanya mencakup prasyarat, langkah integrasi terpendek, batas izin dan kepemilikan, serta kriteria penerimaan yang dapat diamati. Pindahkan tabel parameter panjang atau panduan pemecahan masalah ke berkas yang ditautkan langsung di bawah direktori sejajar `references/`.
- Tabel di bawah ini merangkum batasan yang perlu dinyatakan secara jelas saat menulis Skill:

| Hal yang harus dinyatakan dengan jelas | Hal yang tidak boleh diperintahkan kepada Agen aplikasi |
| --- | --- |
| Ekspor subpath publik, `ServiceToken` asli, path API, perintah CLI, dan aset UI Library | Mengimpor berkas kode sumber privat plugin atau path mendalam yang tidak diekspor |
| Identitas autentikasi, izin sumber daya dan aksi, cakupan data, serta batas endpoint publik | Menganggap penyembunyian tombol frontend sebagai pemeriksaan izin di sisi server |
| Prasyarat yang disediakan aplikasi (tabel bisnis, bagian konfigurasi, pemberian peran, pendaftaran plugin eksplisit) | Berasumsi plugin sudah terdaftar dan aktif hanya karena dependensinya terpasang |
| Kode galat stabil, field keluaran, persyaratan idempotensi, dan metode verifikasi yang dapat diamati | Menggantikan verifikasi perilaku nyata dengan `plugin inspect` |
| Hanya jelaskan kapabilitas yang sudah diimplementasikan saat ini beserta hal di luar cakupan secara eksplisit | Mendokumentasikan antarmuka yang masih direncanakan atau belum diimplementasikan di dalam Skill |

Sebutkan secara langsung batas yang mudah disalahpahami: misalnya, sekadar mengimpor komponen Client publik tidak mengharuskan penambahan plugin ke `client/plugins.ts` (daftarkan hanya jika `./client` menyediakan factory plugin runtime), dan konsumen server wajib mengimpor `ServiceToken` asli yang diekspor penyedia alih-alih membuatnya ulang dengan string yang sama.

Contoh minimal `SKILL.md`:

````markdown
---
name: acme-app-plugin-notice-cli
description: Pratinjau teks notice dengan plugin notice-cli yang terpasang saat memeriksa spasi atau jumlah karakter. Tidak menyimpan, memublikasikan, atau mengirim notice.
---

# Pratinjau teks notice

Bekerjalah dari root aplikasi target menggunakan CLI publik milik plugin; jangan mengimpor berkas kode sumber privat.

- **Prasyarat**: `@acme/app-plugin-notice-cli` terpasang dan entri `./cli`-nya terdaftar di `cli/plugins.ts`.
- **Perintah**: jalankan `pnpm nocobase notice-cli preview --text "Hello" --json`.
- **Kontrak**: memangkas spasi di awal dan akhir, menerima 1-200 unit kode UTF-16, dan mengembalikan `ok: true`, `result.text`, serta `result.length` (poin kode Unicode). Teks kosong atau melebihi batas keluar dengan kode bukan nol dan `error.code: "INVALID_TEXT"`.
- **Cakupan**: pratinjau baca-saja; tidak menyimpan, memublikasikan, atau mengirim notice.
````

### Menyinkronkan dan memverifikasi Plugin Skills

Menjalankan `pnpm nocobase plugin register` di aplikasi target secara otomatis menyinkronkan Skills bawaan plugin secara default (kecuali `--no-skills` dikirimkan). Anda juga dapat menyinkronkannya secara manual dari root aplikasi kapan saja:

```bash
# Sinkronkan Skills dari seluruh dependensi @nocobase/* yang dideklarasikan langsung dan plugin yang terdaftar
pnpm nocobase skills sync

# Sinkronkan hanya satu paket terpasang tertentu
pnpm nocobase skills sync --package @acme/app-plugin-notice-cli
```

Perhatikan batas kepemilikan `.agents/` di sisi aplikasi (sesuai `.gitignore` templat):

- **`.agents/skills/`, `.claude/skills/`, dan `.agents/.skills-sync.json`** adalah keluaran sinkronisasi yang dihasilkan otomatis dan sudah tercantum dalam `.gitignore`. Jangan pernah mengedit salinan hasil sinkronisasi secara langsung. Sinkronisasi penuh secara otomatis membersihkan Skills usang dari paket yang telah dicopot sambil mempertahankan Skills milik aplikasi yang tidak menggunakan prefiks `nocobase-`.
- **`.agents/rules/`** dimiliki oleh aplikasi, di-commit ke Git, dan tidak pernah ditimpa oleh `skills sync`.

Setelah sinkronisasi, verifikasi tiga hal berikut:

1. Pastikan `<app>/.agents/skills/<skill>/SKILL.md` telah tersinkronisasi dan arsip yang dihasilkan oleh `pnpm --filter <plugin> pack` menyertakan `skills/`.
2. Ikuti Skill tersebut secara menyeluruh di aplikasi target untuk jalur integrasi maupun jalur galat, memastikan perintah, masukan, izin, dan keluaran persis sesuai implementasi.
3. Setiap kali ekspor publik, perintah, masukan, izin, atau langkah verifikasi berubah, perbarui `skills/` dalam perubahan yang sama.

## Memelihara panduan pengembangan plugin (`AGENTS.md`)

`@nocobase/create-plugin` menghasilkan `AGENTS.md` dan `CLAUDE.md` di root plugin (`CLAUDE.md` hanya mereferensikan `@AGENTS.md` untuk menjaga satu sumber kebenaran). Fokuskan `AGENTS.md` pada konvensi khusus plugin yang tidak dapat disimpulkan Agen secara langsung dari nama direktori, tanpa menduplikasi panduan pengembangan plugin umum:

| Topik | Detail penting yang perlu didokumentasikan |
| --- | --- |
| Tanggung jawab dan kepemilikan | Apa yang dimiliki plugin ini, serta tabel, izin, atau alur kerja mana yang dimiliki aplikasi host atau plugin lain |
| Entrypoint utama dan perubahan terkait | Path modul inti, ditambah ekspor, pengujian, README, dan Skills yang harus diperbarui bersamaan saat mengubah perilaku |
| Kontrak kompatibilitas | Path ekspor yang digunakan secara eksternal, path API, `operationId`, argumen CLI, kode galat, dan `ServiceToken` |
| Perintah verifikasi | Skrip paket nyata yang dijalankan dari root aplikasi (seperti `pnpm --filter <pkg> check`) dan langkah penerimaan di host |
| Batasan khusus | Detail yang mudah terlewat (seperti aturan penghitungan karakter, batasan migrasi, atau urutan pelepasan sumber daya saat shutdown) |

Setiap kali kontrak publik berubah, perbarui `AGENTS.md`, `README.md`, pengujian, dan `skills/` secara bersamaan, lalu segera hapus catatan pemecahan masalah sementara.

## Dokumentasi terkait

- Tata letak direktori plugin, manifest paket, dan entri publik: [Struktur plugin](../start/plugin-structure.md)
- Pengujian dan pengemasan plugin untuk rilis: [Pengujian](testing.md), [Build dan publikasi](build-and-publish.md)
