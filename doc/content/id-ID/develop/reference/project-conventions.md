---
title: Konvensi proyek
metaDescription: "Cari tata letak direktori aplikasi, plugin, dan portal NocoBase 3, penimpaan client/server, konfigurasi menu, folder ai/ dan shared/, aturan dan skills .agents, impor subpath #components/*, ekstensi ESM .js, serta aturan dependencies vs devDependencies."
---

Baca [Struktur proyek](../app/start/project-structure.md) untuk pengantar terpandu. Referensi ini memetakan setiap jalur pada aplikasi bawaan NocoBase 3, plugin lokal, dan portal bisnis Enterprise ke tanggung jawab, konvensi impor, aturan dependensi, serta kepemilikan pemeliharaannya.

## Tata letak direktori aplikasi

```tree
my-app/
├── .agents/
│   ├── rules/                    # Aturan Agen milik proyek (shell, components, workspace, build)
│   └── skills/                   # Skills dependensi tersinkronisasi (hasil generasi; dicerminkan ke .claude/skills/)
├── ai/
│   └── skills/                   # Skills milik aplikasi yang dibundel untuk CLI aplikasi sendiri (nocobase.cli)
├── cli/
│   ├── commands/                 # Perintah aplikasi di bawah topik `app` (opsional)
│   └── plugins.ts                # Pendaftaran plugin CLI
├── client/
│   ├── config/                   # Konfigurasi klien dan tata letak menu (app-menu.ts, settings-menu.ts, shell.ts, ...)
│   ├── pages/                    # Halaman bisnis (gunakan folder dengan index.tsx untuk rute anak/file lokal)
│   ├── layouts/                  # Shell aplikasi dan tata letak halaman
│   ├── routing/                  # Kerangka perutean templat
│   ├── components/               # Komponen lintas aplikasi (`ui/` menyimpan primitif shadcn/ui)
│   ├── hooks/                    # Hook yang dipakai bersama lintas fitur
│   ├── lib/                      # Pembantu klien (branding, edisi, utilitas)
│   ├── extensions/               # Pembantu ekstensi klien
│   ├── locales/                  # String yang tampil ke pengguna (`system/` menyimpan teks templat)
│   ├── theme/                    # Preset tema dan gaya
│   ├── overrides/                # Halaman plugin yang diambil alih lewat `plugin eject` (`index.ts` dibuat otomatis)
│   ├── routes.ts                 # Deklarasi rute halaman, otorisasi, dan navigasi
│   ├── react-providers.ts        # Provider React berlapis (`root`, `application`, `extension`)
│   ├── service-provider.ts       # ServiceProvider startup klien
│   ├── plugins.ts                # Pendaftaran plugin klien
│   ├── runtime.ts                # Perakitan runtime klien
│   └── app.ts                    # Titik masuk aplikasi klien
├── database/
│   └── main/
│       ├── migrations/           # Migrasi skema dan metadata yang dapat dieksekusi
│       ├── seeds/                # Data awal dan seed contoh
│       ├── metadata/             # Metadata koneksi eksternal yang ditulis manual (opsional)
│       └── collections/          # Cache Koleksi terselesaikan (hasil generasi, diabaikan git)
├── server/
│   ├── routes/                   # Rute HTTP API dan agregator `index.ts`
│   ├── services/                 # Layanan domain bisnis (opsional)
│   ├── providers/                # ServiceProvider server, hook siklus hidup, dan jobs/konsumen
│   ├── config/                   # Default bagian, pemetaan env, validasi, dan `index.ts`
│   ├── overrides/                # Rute API plugin atau framework yang diambil alih lewat `plugin eject` (`index.ts` dibuat otomatis)
│   ├── plugins.ts                # Pendaftaran plugin server
│   ├── config.ts                 # Pemuat file konfigurasi
│   ├── runtime.ts                # Perakitan runtime server dan `AppPaths`
│   ├── app.ts                    # Perakitan `createAppFromRuntime()`
│   ├── standalone.ts             # Titik masuk HTTP Node standalone
│   └── embedded.ts               # Titik masuk mount host tersemat
├── shared/                       # Kode isomorfik yang dipakai bersama klien dan server (mis. `access.ts`, opsional)
├── packages/                     # Plugin lokal, portal bisnis, dan paket workspace internal (opsional)
├── scripts/                      # Pembantu build, pemeriksaan paket (`check-packages.mjs`), dan lint UI
├── public/                       # Aset statis yang disajikan secara langsung
├── tests/                        # Pengujian unit, integrasi, dan Playwright (jangan pernah di samping kode sumber)
├── storage/                      # Basis data runtime, unggahan, dan ekspor (hasil generasi, persisten)
├── dist/                         # Keluaran build produksi (hasil generasi)
├── node_modules/                 # Dependensi terpasang (hasil generasi)
├── AGENTS.md                     # Indeks panduan proyek selalu aktif (jaga ringkas, <= 32 KB)
├── CLAUDE.md                     # Titik masuk panduan Claude Code
├── config.example.yml            # Contoh konfigurasi yang boleh di-commit
├── config.yml                    # Konfigurasi lokal/deployment (diabaikan git)
├── components.json               # Konfigurasi shadcn/ui
├── package.json                  # Skrip, dependensi, peta `imports`, dan `nocobase.cli`
├── pnpm-lock.yaml                # Lockfile workspace bersama
└── pnpm-workspace.yaml           # Pola paket workspace (`packages/*`)
```

Buat direktori opsional (`shared/`, `server/services/`, `cli/commands/`, `packages/`, `database/<connection>/metadata/` eksternal) hanya bila dibutuhkan. Jangan pernah meletakkan file pengujian di samping file sumber; simpan seluruh pengujian di bawah `tests/`.

## Peta implementasi dan pendaftaran

| Lingkup | Lokasi implementasi | Titik masuk integrasi |
| --- | --- | --- |
| Halaman bisnis | `client/pages/` | `client/routes.ts` |
| Menu sidebar dan pengaturan | `client/config/app-menu.ts`, `client/config/settings-menu.ts`, `client/config/header-menu.ts` | Diimpor oleh shell klien (`client/config/shell.ts` untuk opsi shell) |
| Komponen dan hook bersama | `client/components/`, `client/hooks/` | Diimpor melalui `#components/*` dan `#hooks/*` |
| Primitif shadcn/ui | `client/components/ui/` | Ditambahkan lewat CLI shadcn; jangan pernah menulis atau mengedit primitif secara manual |
| Halaman plugin hasil eject | `client/overrides/` | `client/overrides/index.ts` (dihasilkan oleh `pnpm nocobase plugin eject`) |
| API plugin/framework hasil eject | `server/overrides/` | `server/overrides/index.ts` (dihasilkan oleh `pnpm nocobase plugin eject`) |
| Rute HTTP API | `server/routes/` | `server/routes/index.ts` |
| Konstanta bersama / ID akses | `shared/` (misalnya, `shared/access.ts`) | Diimpor oleh `client/` maupun `server/` |
| Layanan bisnis dan jobs | `server/providers/`, opsional `server/services/`, `client/service-provider.ts` | Didaftarkan di `runtime.ts` / `app.ts` masing-masing runtime |
| Bagian konfigurasi server | `server/config/<section>.ts` | `server/config/index.ts` (`defaultAppConfigs`) |
| Perintah CLI aplikasi | `cli/commands/` | Ditemukan otomatis di bawah `pnpm nocobase app ...` |
| Agent Skills CLI terbundel | `ai/skills/<bin>-cli/SKILL.md` | Direferensikan oleh `package.json -> nocobase.cli.skills` |
| Plugin | Paket terpasang atau `packages/app-plugin-<name>/` | Didaftarkan di `client/plugins.ts`, `server/plugins.ts`, dan `cli/plugins.ts` |
| Portal bisnis (Enterprise) | `packages/app-portal-<name>/` (dibuat via `@nocobase/create-portal`) | Direferensikan via `workspace:*` dan didaftarkan di `client/plugins.ts` serta `server/plugins.ts` setelah `@nocobase/app-plugin-multi-portal` (ditambah `cli/plugins.ts` jika diperlukan) |

## Komposisi runtime, menu, dan penimpaan plugin

- **Komposisi klien:** `client/runtime.ts` merakit runtime browser. `client/react-providers.ts` mendeklarasikan provider React pada tiga lapisan dari luar ke dalam: `root`, `application`, dan `extension` (aplikasi memakai dua lapisan pertama; plugin memakai `extension`; `before`/`after` hanya mengatur urutan di dalam lapisan yang sama).
- **Konfigurasi menu (`client/config/`):**
  - `client/config/app-menu.ts` mengekspor `appMenu` (tata letak sidebar utama kustom menggunakan `item`, `group`, `divider`, `hide`, `remaining`, yang dapat menyusun halaman bisnis, halaman plugin opsional, dan halaman System settings yang dipromosikan) serta `sidebarMenus` (sidebar rute independen atau `false` untuk mempertahankan modul di dalam sidebar utama). Biarkan `undefined` untuk memakai navigasi bawaan berbasis rute.
  - `client/config/settings-menu.ts` mengekspor `systemSettingsMenu` dan `personalSettingsMenu` untuk mengustomisasi navigasi System settings dan Personal settings.
- **Komposisi server:** `server/runtime.ts` merangkai konfigurasi, plugin, provider, dan rute; `server/app.ts` memanggil `createAppFromRuntime(runtime)` dan `startApplicationInScope` mengelola startup serta shutdown. `server/standalone.ts` menjalankan listener Node sementara `server/embedded.ts` memungkinkan host memasang runtime yang sama. `runtime.paths`, `paths` konteks konfigurasi, dan `app.paths` berbagi satu instans `AppPaths` terselesaikan (`paths.storage(...)`, `paths.database(...)`). Konsumen antrean dan tugas latar belakang didaftarkan secara eksplisit di dalam `ServiceProvider`, bukan ditemukan otomatis dari folder.
- **Penimpaan plugin (`client/overrides/` dan `server/overrides/`):** Dibuat dan diperiksa dengan `pnpm nocobase plugin eject`. Setiap salinan hasil eject memuat header yang melacak versi dan hash plugin hulu; `index.ts` di kedua folder dibuat otomatis. Lihat [Kustomisasi sumber](../plugins/delivery/source-customization.md).
- **Kode bisnis vs kerangka templat:** `client/routing/`, `client/layouts/`, `client/theme/`, file entri server, skrip build, dan tsconfig adalah milik aplikasi dan boleh diubah ketika opsi bawaan belum mampu mengekspresikan kebutuhan. Beri komentar mengapa perubahan kerangka diperlukan dan catat di `.agents/rules/` agar upgrade templat di masa depan dapat merekonsiliasinya secara bersih.

## Impor, ekstensi ESM `.js`, serta `dependencies` vs `devDependencies`

### Impor subpath (`#components/*`)

`package.json` templat bawaan mendefinisikan impor subpath paket Node agar kode klien terhindar dari jalur relatif yang rapuh:

```json
{
  "imports": {
    "#components/*": "./client/components/*.js",
    "#components/data-table": "./client/components/data-table/index.js",
    "#hooks/*": "./client/hooks/*.js",
    "#lib/*": "./client/lib/*.js",
    "#extensions/*": "./client/extensions/*.js",
    "#pages/*": "./client/pages/*.js"
  }
}
```

Gunakan `#components/...`, `#hooks/...`, `#lib/...`, `#extensions/...`, dan `#pages/...` di seluruh kode klien. Simpan pembantu khusus halaman di dalam folder halaman itu sendiri (`client/pages/<feature>/`) dan cadangkan `client/components/` untuk komponen lintas aplikasi.

### Ekstensi ESM `.js`

Aplikasi mendeklarasikan `"type": "module"`. Gunakan ekstensi `.js` secara eksplisit pada impor TypeScript relatif di modul ESM server, basis data, CLI, dan shared (misalnya, `import { orders } from './orders.js'`) agar resolusi Node ESM sesuai dengan keluaran terkompilasi di bawah `dist/` (`tsconfig.server.json` juga mengaktifkan `tsc-alias` dengan `resolveFullPaths: true`). Selalu impor paket eksternal dari `exports` publik yang dideklarasikan pada `package.json`, jangan pernah dari jalur internal `src/` atau `dist/`.

### `dependencies` vs `devDependencies`

Penempatan di `package.json` bergantung pada bagian aplikasi mana yang mengimpor paket tersebut, karena Vite membundel `client/` ke dalam `dist/client`, sedangkan `dist/server` me-resolve impor langsung saat runtime berdasarkan `dist/package.json` (yang dihasilkan dari `dependencies` saja):

| Tempat paket diimpor | Letakkan di |
| --- | --- |
| Impor nilai runtime (termasuk `import()` dinamis) di `server/`, `database/`, atau `cli/` | `dependencies` |
| Plugin runtime aktif yang terdaftar (`preinstall-and-enable` atau diaktifkan via `plugin register`) | `dependencies` |
| `@nocobase/db` bersama driver basis data | `dependencies` |
| Impor runtime `client/`, alat build, linter, framework pengujian | `devDependencies` |
| Hanya `import type` (di mana pun dalam repositori) | `devDependencies` |
| Plugin opsional terpasang bawaan yang belum terdaftar (`preinstall-only`) | `devDependencies` |

- `pnpm build` memverifikasi secara statis bahwa setiap impor nilai di `server/`, `database/`, dan `cli/` tercakup dalam `dist/package.json` (spesifier dinamis terhitung seperti ``import(`${name}/index.js`)`` tidak dapat diperiksa secara statis dan wajib ditambahkan ke `dependencies` secara manual).
- Saat CLI shadcn menambahkan paket khusus klien (seperti `react-day-picker`), pindahkan paket tersebut dari `dependencies` ke `devDependencies` agar tidak terpasang ke `node_modules` server produksi. Pertahankan `@nocobase/i18n` di `dependencies` dengan rentang `^`-nya karena server juga menggunakannya.

## Sumber daya basis data

Aset basis data dikelompokkan per koneksi di bawah `database/<connection>/`:

- `migrations/`: perubahan skema dan metadata yang dapat dieksekusi dan bersifat hanya-tambah. Jangan pernah mengubah migrasi yang sudah diterapkan; tambahkan migrasi baru sebagai gantinya.
- `seeds/`: data awal wajib dan data contoh opsional (`sample: true`).
- `metadata/`: JSON metadata opsional yang di-commit (`<name>.json`) untuk menambahkan judul, deskripsi, dan relasi bagi basis data eksternal.
- `collections/`: cache inspeksi hasil generasi (`collection.json`, `metadata.json`, `schema.json`, `_manifest.json`). Diabaikan git, jangan pernah diedit manual, diperbarui otomatis oleh `db apply` / `pnpm dev`, atau dibuat ulang melalui `pnpm nocobase collections generate`.

Plugin koneksi default menempatkan aset basis data di `database/migrations/` dan `database/seeds/`. Saat mendeklarasikan koneksi bernama melalui `database.connections` (seperti `main: {}` pada portal bisnis Enterprise atau plugin multi-koneksi), aset ditempatkan di bawah `database/<connection>/migrations/` dan `database/<connection>/seeds/`. Lihat [Ekstensi basis data](../plugins/extensions/database.md).

## Plugin lokal, portal, dan paket workspace internal

Aplikasi tetap berada di root workspace dan mendeklarasikan `packages: ['packages/*']` di `pnpm-workspace.yaml` dengan satu `pnpm-lock.yaml` bersama:

```tree
packages/
├── app-plugin-orders/            # Plugin runtime lokal
│   ├── client/
│   ├── server/
│   ├── cli/
│   ├── database/
│   ├── skills/
│   ├── tests/
│   ├── AGENTS.md
│   └── package.json
├── app-portal-inventory/         # Portal bisnis Enterprise (dibuat via `@nocobase/create-portal`, opsional)
│   ├── client/
│   ├── server/
│   ├── database/
│   │   └── main/
│   ├── AGENTS.md
│   └── package.json
├── orders-ui/                    # Paket UI Registry independen (opsional)
│   ├── registry/
│   ├── registry.json
│   └── package.json
└── shared-domain/                # Paket bersama internal biasa (opsional)
    ├── src/
    └── package.json
```

- Paket internal biasa dapat tetap `"private": true` dan direferensikan melalui `"workspace:*"` (di `dependencies` jika diimpor server/CLI, atau `devDependencies` jika khusus klien). Jangan pernah mengimpor paket saudara melalui jalur sistem file relatif.
- Definisikan `exports` yang menunjuk ke `./src/...` untuk pengembangan (dengan `./dist/*.d.ts` untuk tipe) serta `publishConfig.exports` yang menunjuk ke `./dist/*.js` agar `pnpm build` memasukkan paket runtime terkompilasi ke dalam `dist/vendor`.
- Setiap paket internal di bawah `packages/**` wajib mendefinisikan skrip `check` tidak kosong miliknya sendiri (`pnpm check:packages` memverifikasi dan menjalankannya sebelum pemeriksaan aplikasi; Oxlint dan Prettier root mengecualikan `packages/`). Lihat [Struktur plugin](../plugins/start/plugin-structure.md) dan [Struktur portal](../portal/start/portal-structure.md).

## Kepemilikan panduan Agen

| Jalur | Audiens dan kepemilikan |
| --- | --- |
| `AGENTS.md` | Indeks ringkas selalu aktif (<= 32 KB) yang menunjuk ke `.agents/rules/`; dipelihara oleh aplikasi |
| `.agents/rules/` | Aturan khusus proyek (`workspace.md`, `components.md`, `shell.md`, `build-and-deploy.md`, `notification-templates.md`); dipelihara oleh aplikasi |
| `.agents/skills/` (dan `.claude/skills/`) | Salinan baca-saja tersinkronisasi dari paket dan plugin NocoBase yang terpasang; segarkan lewat `pnpm nocobase skills sync`, jangan pernah edit manual |
| `ai/skills/` | Skills milik aplikasi yang dikirim bersama CLI bermerek aplikasi sendiri (`nocobase.cli`) |
| `AGENTS.md` dan `skills/<name>/SKILL.md` milik plugin/portal | Panduan pemelihara plugin atau portal dan Skills konsumen; dipelihara di dalam paket |

## File hasil generasi dan kontrol versi

- **Jangan di-commit:** `dist/`, `node_modules/`, `storage/` (data runtime persisten, hasil generasi bukan berarti sekali pakai), `database/<connection>/collections/`, `.agents/skills/`, `.claude/skills/`, `config.yml`.
- **Di-commit:** `config.example.yml` (tanpa secret asli), `pnpm-lock.yaml`, `pnpm-workspace.yaml`, `.agents/rules/`, `AGENTS.md`, `ai/skills/`, `client/overrides/`, `server/overrides/`, dan `database/<connection>/metadata/` (untuk DB eksternal).

## Dokumentasi terkait

- Peran direktori, alias path, dan perintah proyek sehari-hari: [Struktur proyek](../app/start/project-structure.md)
- Bagian konfigurasi bawaan, variabel lingkungan, dan kode galat: [Referensi konfigurasi](configuration.md)
- Referensi lengkap perintah `pnpm nocobase` dan keluaran JSON: [Referensi CLI](cli.md)
- Paket inti framework dan plugin aplikasi prainstal: [Paket inti dan plugin](packages-and-plugins.md)
