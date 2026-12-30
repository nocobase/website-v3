---
title: Struktur proyek
metaDescription: "Pahami tata letak direktori aplikasi NocoBase 3, tempat penulisan kode bisnis, titik masuk perakitan inti, batasan Git dan dependensi, serta perintah pengembangan sehari-hari."
---

Setelah membuat dan menjalankan `my-app/` mengikuti [Membuat dan menjalankan aplikasi](../../../manual/start/create-and-start.md), halaman ini membedah repositori yang dihasilkan untuk menjelaskan tata letak direktorinya, tempat penulisan kode bisnis, titik komposisi inti, batasan Git dan dependensi, serta perintah harian yang paling sering digunakan.

Aplikasi NocoBase 3 yang dihasilkan adalah proyek TypeScript ESM standar (`"type": "module"`, memerlukan Node.js `>= 24.0.0`) yang menyatukan kode frontend, server, basis data, dan CLI dalam satu repositori. Anda memiliki seluruh kode sumber di sini dan menulis tabel bisnis, API, halaman, serta perintah Anda langsung di dalamnya.

## Gambaran umum direktori

```text
my-app/
├── client/                     # Aplikasi frontend React
│   ├── pages/                  # Komponen halaman bisnis
│   ├── routes.ts               # Pendaftaran rute halaman frontend
│   ├── components/             # Komponen bisnis (termasuk data-table) dan primitif shadcn di ui/
│   ├── config/                 # Konfigurasi runtime frontend dan definisi menu
│   ├── layouts/ / routing/     # Tata letak shell aplikasi, rendering rute, dan kontrol akses
│   ├── extensions/ / theme/    # Blok ekstensi bisnis dan gaya tema
│   ├── overrides/              # Penimpaan halaman plugin hasil eject (index.ts dibuat otomatis oleh CLI)
│   ├── locales/                # Pesan pelokalan (locale) frontend
│   ├── plugins.ts              # Manifes plugin klien
│   └── runtime.ts              # Titik komposisi (composition root) klien
├── server/                     # Aplikasi server Node.js
│   ├── routes/                 # Rute HTTP / Repository API kustom
│   ├── providers/              # ServiceProvider bisnis dan hook siklus hidup
│   ├── config/                 # Deklarasi bagian konfigurasi aplikasi
│   ├── overrides/              # Penimpaan rute API plugin hasil eject (index.ts dibuat otomatis oleh CLI)
│   ├── locales/                # Pesan pelokalan (locale) server
│   ├── plugins.ts              # Manifes plugin server
│   ├── runtime.ts              # Titik komposisi (composition root) server
│   └── standalone.ts / embedded.ts  # Titik masuk proses mandiri (standalone) dan tertanam (embedded) di host
├── database/
│   └── main/
│       ├── migrations/         # Migrasi basis data (perubahan skema dan pengisian ulang data saat upgrade)
│       ├── seeds/              # Data seed dan data contoh
│       ├── metadata/           # Metadata opsional yang ditulis manual untuk tabel baca-saja eksternal
│       └── collections/        # Cache koleksi logis yang disegarkan otomatis saat pengembangan (diabaikan Git)
├── cli/
│   ├── plugins.ts              # Manifes plugin CLI
│   └── commands/               # Perintah aplikasi kustom (buat sesuai kebutuhan, ditemukan otomatis)
├── tests/                      # Pengujian unit/integrasi Vitest dan pengujian E2E Playwright
├── public/                     # Aset statis (favicon, logo kustom, dll.)
├── config.example.yml          # Templat konfigurasi dengan komentar (di-commit ke Git)
├── config.yml                  # Konfigurasi runtime lokal (dibuat oleh config init, diabaikan Git)
└── storage/                    # Basis data SQLite lokal, log, unggahan, dan ekspor (diabaikan Git)
```

- **Pahami aplikasi dari titik komposisinya**: Untuk melihat dengan cepat modul apa saja yang dimuat aplikasi beserta urutannya, mulailah dari `server/runtime.ts`, `client/runtime.ts`, serta `plugins.ts` dan `routes.ts` di kedua sisi.
- **Perbedaan templat komersial**: Professional dan Enterprise menggunakan kerangka direktori yang sama, dengan perbedaan pada plugin komersial dan driver basis data yang sudah dipasang sebelumnya untuk masing-masing edisi. Enterprise juga menyertakan direktori `presets/` dan perintah `pnpm app:enable` untuk mengaktifkan kapabilitas multi-app, sub-app, multi-portal, dan multi-tenant sesuai kebutuhan.
- **Direktori `packages/` opsional**: Aplikasi yang baru dibuat tidak menyertakan `packages/` secara bawaan. Buat direktori ini sesuai kebutuhan saat mengekstrak plugin lokal aplikasi, lalu daftarkan ke `pnpm-workspace.yaml` agar tercakup oleh pemeriksaan workspace.

## Penempatan kode bisnis

| Tugas pengembangan | Lokasi penulisan | Dokumentasi terkait |
| --- | --- | --- |
| Membuat atau mengubah tabel, menambahkan indeks, dan mengisi ulang data historis | `database/main/migrations/` | [Koleksi dan bidang](../database/collections.md), [Tabel dan migrasi](../database/migrations.md) |
| Menyiapkan kamus bawaan, peran bawaan, atau data demo | `database/main/seeds/` dan `sampleDataToken` | [Seed dan data contoh](../database/seeds.md) |
| Menulis layanan bisnis backend dan hook siklus hidup startup | `server/providers/` | [Layanan dan container](../server/services-and-container.md) |
| Menulis endpoint kustom atau mengekspos API data | `server/routes/` | [Rute](../server/routes.md) |
| Membangun halaman frontend, menu, dan komponen yang dapat digunakan kembali | `client/pages/`, `client/routes.ts`, `client/components/` | [Halaman dan menu](../client/pages-and-menus.md), [Komponen frontend](../client/components.md) |
| Menambahkan bagian konfigurasi dan pemetaan variabel lingkungan | `server/config/` dan `config.example.yml` | [Konfigurasi server](../server/configuration.md), [Konfigurasi klien](../client/configuration.md) |
| Menambahkan terjemahan frontend dan backend | `client/locales/` dan `server/locales/` | [Internasionalisasi klien](../client/i18n.md), [Internasionalisasi server](../server/i18n.md) |
| Menulis perintah CLI kustom dan pengujian | `cli/commands/`, `tests/` | [Menulis perintah aplikasi](../cli/app-commands.md), [Pengujian](../testing.md) |

Saat Anda siap mulai membangun, ikuti [Anatomi fitur pertama Anda](first-feature.md) untuk menelusuri alur kerja lengkap dari frontend hingga backend.

## Batasan penting yang perlu diperhatikan

- **Jaga agar secret lokal dan artefak runtime tidak masuk ke Git**: `config.yml` (yang menyimpan kunci master enkripsi), `.env`, `storage/`, `dist/`, `database/*/collections/`, serta `.agents/skills/` yang disinkronkan sudah tercantum dalam `.gitignore`. Jangan pernah memaksa commit berkas-berkas tersebut.
- **Jangan menyunting berkas yang dihasilkan otomatis secara manual**: `client/overrides/index.ts` dan `server/overrides/index.ts` dikelola oleh `pnpm nocobase plugin eject`; `.agents/skills/` dan `.claude/skills/` disinkronkan otomatis setelah `pnpm install` (simpan aturan AI milik aplikasi di `.agents/rules/` dan `AGENTS.md`, lalu commit seperti biasa).
- **Pertahankan entri templat yang sudah ada**: Saat menambahkan kode bisnis ke `server/providers/index.ts`, `server/routes/index.ts`, dan `database/main/migrations/`, jangan hapus entri dasar yang disertakan oleh templat.
- **Kelola plugin melalui CLI**: Gunakan `pnpm nocobase plugin register`, `unregister`, atau `remove` untuk mengaktifkan, menonaktifkan, atau mencopot plugin agar CLI memperbarui `package.json` serta kedua berkas `plugins.ts` frontend dan backend secara bersamaan.
- **Tempatkan dependensi sesuai target runtime**: Kode server, basis data, dan CLI dimuat langsung oleh Node.js dari `dist/` produksi, sehingga impor runtime dan driver basis data yang diaktifkan wajib ditempatkan di `dependencies`, sedangkan komponen khusus klien serta perkakas pengembangan atau pengujian ditempatkan di `devDependencies` (lihat [Build](../build.md)). Kode klien dapat langsung menggunakan alias path `#components/*`, `#components/data-table`, `#hooks/*`, `#lib/*`, `#extensions/*`, dan `#pages/*`.

## Perintah sehari-hari

| Perintah | Kegunaan |
| --- | --- |
| `pnpm dev` | Menjalankan server pengembangan hot-reload frontend dan backend lokal (saat `PROXY_TARGET_URL` diatur, hanya menjalankan frontend dan mem-proxy ke backend jarak jauh) |
| `pnpm check` | Gerbang kualitas pra-commit lengkap yang menjalankan pemeriksaan paket, pemeriksaan OpenAPI, lint, pemeriksaan format, pemeriksaan tipe, pengujian, dan build secara berurutan |
| `pnpm fix` | Memperbaiki masalah lint dan memformat kode secara otomatis |
| `pnpm test` / `pnpm test:e2e` | Menjalankan pengujian unit dan integrasi Vitest, atau pengujian end-to-end Playwright |
| `pnpm build` / `pnpm start` | Membangun keluaran produksi `dist/` yang dapat direlokasi dan menjalankan layanan (lihat [Build](../build.md) dan [Deployment](../deployment.md)) |
| `pnpm nocobase <command>` | Menjalankan perintah CLI aplikasi seperti migrasi basis data, pengelolaan konfigurasi, pengelolaan plugin, dan pemeriksaan locale (jalankan `pnpm nocobase --help` untuk melihat semua perintah; lihat [Referensi CLI](../../reference/cli.md)) |

## Langkah selanjutnya

- Telusuri satu fitur lengkap dari migrasi, rute, izin, hingga halaman React: [Anatomi fitur pertama Anda](first-feature.md)
- Mulai membangun model data dan layanan server: [Collection dan field](../database/collections.md), [Layanan dan container](../server/services-and-container.md)
- Periksa konvensi direktori, berkas hasil generasi, dan aturan Git: [Konvensi proyek](../../reference/project-conventions.md)
