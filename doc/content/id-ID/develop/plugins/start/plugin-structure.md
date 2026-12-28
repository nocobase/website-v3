---
title: Struktur plugin
metaDescription: "Pahami lokasi plugin NocoBase 3 di dalam workspace aplikasi, tata letak direktori lengkap yang dipetakan ke 12 kapabilitas --with, alur penyambungan tiga runtime, metadata package.json dan ekspor berpasangan, aturan dependensi, serta keluaran build plugin dibanding aplikasi."
---

Setelah menyelesaikan [Menulis plugin pertama Anda](first-plugin.md), gunakan panduan ini sebagai referensi struktur plugin NocoBase 3: penempatan di workspace, direktori dan pemetaan kapabilitas `--with`, penyambungan tiga runtime, kontrak manifest, aturan dependensi, serta batas build.

## Lokasi plugin di dalam aplikasi

Plugin lokal dibuat di bawah `packages/app-plugin-<name>/` di dalam pnpm workspace aplikasi. Aplikasi bertanggung jawab atas tautan dependensi dan pendaftaran runtime secara eksplisit:

```text
my-app/
├── client/plugins.ts                          # Mendaftarkan entri ./client plugin
├── server/plugins.ts                          # Mendaftarkan entri ./server plugin
├── cli/plugins.ts                             # Mendaftarkan entri ./cli plugin (jika ada)
├── packages/
│   └── app-plugin-announcements/
│       ├── client/                            # Halaman client, rute, komponen, locale
│       ├── server/                            # Rute server, layanan, job, locale
│       ├── shared/                            # Tipe bersama dan utilitas murni
│       ├── tests/                             # Pengujian yang dikelompokkan per kapabilitas
│       ├── package.json                       # Manifest mandiri, ekspor, dan skrip
│       └── AGENTS.md                          # Panduan penulisan kode sumber plugin
├── package.json                               # Bergantung pada plugin lokal melalui workspace:*
└── pnpm-workspace.yaml                        # Menyertakan packages/* dalam workspace
```

Berkas `client/plugins.ts`, `server/plugins.ts`, dan `cli/plugins.ts` milik aplikasi mengendalikan plugin mana yang dimuat; berkas `client/plugin.ts`, `server/plugin.ts`, dan `cli/index.ts` milik plugin mendeklarasikan apa yang dikontribusikan oleh plugin tersebut.

## Tata letak direktori dan pemetaan kapabilitas

Pohon direktori di bawah ini menampilkan gabungan seluruh kapabilitas yang didukung oleh `@nocobase/create-plugin`. Hanya direktori untuk kapabilitas `--with` yang Anda pilih yang akan dibuat; `client/pages/` dan `templates/` ditambahkan sesuai kebutuhan, sedangkan `dist/` dihasilkan saat proses build:

```text
packages/app-plugin-demo/
├── client/                                     # Client (opsional)
│   ├── components/                             # Komponen milik plugin (termasuk kode sumber shadcn)
│   ├── contexts.ts                             # Definisi React Context
│   ├── index.ts                                # Entri publik ./client (mengekspor factory)
│   ├── locales/                                # Terjemahan Client lazy 12-locale
│   ├── pages/                                  # Ditambahkan sesuai kebutuhan: modul halaman lazy
│   ├── plugin.ts                               # Deklarasi Client statis (defineClientPlugin)
│   ├── providers/                              # ServiceProvider Client dan siklus hidupnya
│   ├── react-providers/                        # Deklarasi React Provider
│   ├── routes.ts                               # Deklarasi rute dan menu
│   └── styles.css                              # Entrypoint pembuatan shadcn
├── server/                                     # Server (opsional)
│   ├── config.ts                               # Ditambahkan sesuai kebutuhan: factory konfigurasi murni
│   ├── index.ts                                # Entri publik ./server dan ekspor yang disengaja
│   ├── jobs/                                   # Job JobExecutor dan Provider pemiliknya
│   ├── locales/                                # Terjemahan Server lazy 12-locale
│   ├── plugin.ts                               # Komposisi Server statis dan baseDir absolut
│   ├── providers/                              # Pendaftaran ServiceProvider dan siklus hidupnya
│   ├── routes/                                 # Kontribusi HTTP (defineApiRoutes / defineRootRoutes)
│   ├── services/                               # Implementasi domain
│   └── tokens.ts                               # Kontrak layanan publik dan ServiceToken asli
├── database/                                   # Sumber daya basis data (opsional)
│   ├── migrations/                             # Draf (.ts.example menjadi aktif sebagai .ts)
│   └── seeds/                                  # Draf (.ts.example menjadi aktif sebagai .ts)
├── cli/                                        # CLI (opsional)
│   ├── index.ts                                # Deklarasi plugin publik ./cli
│   └── info.ts                                 # Implementasi perintah
├── templates/                                  # Ditambahkan sesuai kebutuhan: templat nocobase.appConfig
├── skills/                                     # Panduan integrasi App Agent (opsional)
│   └── nocobase-app-plugin-demo/SKILL.md
├── tests/                                      # Dikelompokkan di bawah client / server / database / cli
├── dist/                                       # Hasil build (JS, .d.ts, .manifest.json basis data)
├── components.json                             # Konfigurasi shadcn (base-nova) untuk kode client
├── package.json                                # Manifest, metadata nocobase, ekspor, skrip
├── package.ts                                  # Berkas penanda agar paket kosong tetap dapat di-build
├── tsconfig.json                               # Konfigurasi kompilasi TypeScript dan typecheck
├── oxlint.config.ts                            # Konfigurasi lint berbasis @nocobase/dev-config/oxlint
├── vitest.config.ts                            # Konfigurasi pengujian
├── AGENTS.md / CLAUDE.md                       # Panduan pemeliharaan kode sumber plugin
└── README.md / CHANGELOG.md                    # Dokumentasi paket dan changelog
```

Setiap kapabilitas `--with` dipetakan ke berkas yang dihasilkan serta entri runtime yang diturunkan secara otomatis (`--empty` hanya membuat fondasi paket tanpa entri runtime; `--with all` memilih seluruh 12 kapabilitas):

| Kategori | Nilai `--with` | Direktori / berkas yang dihasilkan | Entri runtime turunan |
| --- | --- | --- | --- |
| Client | `client.routes` | `client/routes.ts` dan pengujian | `./client` (`client/index.ts`, `client/plugin.ts`) |
| Client | `client.service-providers` | `client/providers/` dan pengujian | `./client` |
| Client | `client.react-providers` | `client/contexts.ts`, `client/react-providers/`, `client/components/provider.tsx` | `./client` |
| Client | `client.locales` | `client/locales/` (kerangka 12-locale) | `./client` |
| Client | `client.components` | `client/components/plugin-component.tsx` dan ekspor publik | Hanya ekspor komponen (tanpa entri plugin `./client`) |
| Server | `server.service-providers` | `server/services/`, `server/providers/`, `server/tokens.ts` | `./server` (`server/index.ts`, `server/plugin.ts`) |
| Server | `server.routes` | `server/routes/index.ts` dan pengujian | `./server` |
| Server | `server.jobs` | `server/jobs/` (`JobExecutor` dan Provider pemiliknya) | `./server` |
| Server | `server.locales` | `server/locales/` (kerangka 12-locale) | `./server` |
| Basis data | `database` | `database/migrations/`, `database/seeds/` (`.ts.example`) dan build manifest | `./server` |
| CLI | `cli` | `cli/index.ts`, `cli/info.ts`, dan pengujian | `./cli` (`cli/index.ts`) |
| Skills | `skills` | Draf `skills/<plugin-skill-name>/SKILL.md` | Tanpa entri runtime |

Ingat dua konvensi berikut:
- Membuat `client/pages/` tidak mendaftarkan rute secara otomatis (deklarasikan di `client/routes.ts`), dan berkas di `server/jobs/` tidak ditemukan secara otomatis (daftarkan executor di `ServiceProvider` pemiliknya).
- Direktori locale memerlukan pemilihan eksplisit `client.locales` atau `server.locales`; memilih rute atau provider saja tidak akan membuatnya.

## Deklarasi statis dan penyambungan tiga runtime

Penyambungan Client, Server, dan CLI tetap sepenuhnya independen:

```text
Client: client/pages/*.tsx → client/routes.ts → client/plugin.ts
       → client/index.ts → package.json (./client) → App client/plugins.ts

Server: server/routes/index.ts → server/plugin.ts
       → server/index.ts → package.json (./server) → App server/plugins.ts

CLI:    cli/info.ts → cli/index.ts → package.json (./cli) → App cli/plugins.ts
```

- **Entri Client (`defineClientPlugin()`)**: mengekspor fungsi factory yang menerima opsi pendaftaran bertipe dan mendeklarasikan `serviceProviders`, `reactProviders`, `routes`, `locales`, serta `routeComponentOverrides` opsional (tidak ada kontribusi `config` client).
- **Entri Server (`defineServerPlugin()`)**: mengekspor definisi plugin statis secara langsung dan wajib mendeklarasikan `baseDir` absolut `path.resolve(import.meta.dirname, '..')` (meski tanpa sumber daya basis data) agar plugin hasil kompilasi dapat menemukan migrasi, seed, dan job secara andal.
- **Deklarasi statis tanpa efek samping tingkat atas**: mengimpor modul deklarasi tidak boleh menghubungkan ke layanan, memasang listener, memulai timer, atau menyentuh DOM. Lakukan lazy-load pada komponen halaman, sumber daya locale, dan SDK berukuran besar di batas daun modul. Menambahkan rute atau halaman di dalam plugin yang sudah terdaftar tidak memerlukan pendaftaran ulang di aplikasi.

## Manifest, dependensi, dan kepemilikan sumber daya

### Metadata `package.json` dan ekspor berpasangan

Setiap plugin memelihara `package.json`-nya sendiri (dimulai dari `3.0.0-beta.0` pada jalur NocoBase 3 `>= 3.0.0`, dengan `private: true` untuk plugin lokal aplikasi):

- **Pasangkan `exports` dengan `publishConfig.exports`**: selama pengembangan, `exports` mengarah ke kode sumber TypeScript (`./client/index.ts`, `./server/index.ts`); `publishConfig.exports` mengarah ke berkas hasil kompilasi `./dist/.../*.js` dan `.d.ts`. Build aplikasi membaca `publishConfig.exports` bahkan untuk plugin workspace lokal, jadi selalu jaga keselarasan kedua peta tersebut.
- **Metadata `nocobase`**:
  - `title`, `description` (satu string atau peta 12-locale), dan `docs` opsional: ditampilkan di **System settings › System › Plugins** (`package.json#description` yang ditujukan bagi pengembang tidak pernah ditampilkan di sana).
  - `appConfig`: mendeklarasikan metadata bagian konfigurasi yang terhubung otomatis beserta berkas templatnya (lihat [Ekstensi konfigurasi](../extensions/configuration.md)).
  - `ejectable`: mendeklarasikan halaman dan rute API yang dapat diambil alih oleh aplikasi menggunakan `nocobase plugin eject` (lihat [Kustomisasi kode sumber](../delivery/source-customization.md)).
  - `deprecatedEntries`: menghentikan satu entri runtime (seperti `["cli"]`) tanpa merusak pendaftaran yang sudah ada.
- **`scripts.check`**: setiap paket di bawah `packages/**` wajib mendefinisikan skrip `check` tidak kosong yang dipanggil oleh `pnpm check:packages` di root aplikasi.

### Klasifikasi dependensi

| Penggunaan | Bagian manifest |
| --- | --- |
| Runtime host, ServiceToken bersama, React Context, singleton, dan seluruh impor nilai Client (termasuk impor dinamis) | `peerDependencies` |
| Dependensi runtime Server, basis data, dan CLI biasa (tidak termasuk peer host bersama) | `dependencies` |
| Perkakas pengujian, build, dan lint, serta impor khusus tipe yang dihapus saat kompilasi | `devDependencies` |

Pada plugin lokal aplikasi, referensikan paket workspace lokal dengan `workspace:*` dan pertahankan versi konkret yang diselesaikan dari aplikasi untuk dependensi eksternal—jangan pernah menyalin rentang `catalog:` dari repositori kode sumber NocoBase. Halaman Plugins juga memeriksa entri `app-plugin-*` di `peerDependencies` untuk memberi tahu pengguna mengenai plugin prasyarat.

### `baseDir` basis data, komponen UI, dan kepemilikan Skills

- **Sumber daya basis data dan `baseDir`**: berkas `.ts.example` yang dihasilkan di `database/migrations/` dan `database/seeds/` tetap tidak aktif hingga diganti namanya menjadi `.ts` dengan nama tugas ekspor yang cocok. Dari kode sumber, `baseDir` mengarah ke root plugin; dari `dist/server/plugin.js`, `baseDir` mengarah ke `dist/`, berdampingan dengan berkas checksum `.manifest.json` hasil build. Jangan pernah menyertakan direktori kode sumber mentah `database/` di dalam tarball yang dipublikasikan karena dapat menutupi `dist/`.
- **Komponen UI dan `#imports`**: plugin berkemampuan client menyertakan `components.json` (gaya `base-nova` dan registry UI Library `@nocobase`) serta `client/styles.css`. Komponen shadcn / UI Library yang terpasang adalah milik plugin dan diselesaikan melalui `package.json#imports` serta `publishConfig.imports` (`#components/*`, `#hooks/*`, `#lib/*`, `#extensions/*`). Primitif yang dihasilkan mengimpor `cn` dari paket `cn` alih-alih menambahkan `clsx` atau `tailwind-merge`.
- **`AGENTS.md` vs `skills/`**: `AGENTS.md` di root (direferensikan oleh `CLAUDE.md`) memandu pengembang yang memelihara kode sumber plugin; `skills/*/SKILL.md` memandu App Agent yang menggunakan plugin dan disinkronkan ke `.agents/skills/` aplikasi melalui `pnpm nocobase skills sync` (jangan pernah mengedit salinan hasil sinkronisasi).
- **Konfigurasi dev bersama**: pertahankan `oxlint.config.ts`, `tsconfig.json`, dan `vitest.config.ts` yang dihasilkan agar tetap ditenagai oleh `@nocobase/dev-config` alih-alih menduplikasi konfigurasi penuh.

## Build plugin vs build aplikasi

`dist/` milik plugin dan `dist/` milik aplikasi melayani lapisan build yang berbeda:

| Direktori | Isi |
| --- | --- |
| `packages/app-plugin-<name>/dist/` | JS hasil kompilasi, `.d.ts`, dan manifest basis data untuk satu plugin |
| `dist/` root aplikasi | Aplikasi lengkap yang siap di-deploy, dengan plugin workspace lokal hasil kompilasi dikumpulkan ke dalam `dist/vendor/` |

Build satu plugin secara individual dengan `pnpm --filter <package> build`, atau build seluruh aplikasi yang siap di-deploy dengan `pnpm build`. **Plugin lokal di-build dan di-deploy bersama aplikasi tanpa perlu dipublikasikan ke npm terlebih dahulu.** Jangan pernah mengedit berkas di dalam `dist/` secara manual.

## Langkah selanjutnya

- Implementasikan ekstensi server, klien, dan basis data pada plugin: [Ekstensi Server](../extensions/server.md), [Ekstensi Client](../extensions/client.md), [Ekstensi basis data](../extensions/database.md)
- Tambahkan konfigurasi tanpa templat, internasionalisasi, dan perintah CLI: [Ekstensi konfigurasi](../extensions/configuration.md), [Ekstensi internasionalisasi](../extensions/i18n.md), [Ekstensi CLI](../extensions/cli.md)
- Deklarasikan unit ejectable, tulis Skills plugin, uji, dan publikasikan paket: [Kustomisasi kode sumber](../delivery/source-customization.md), [Plugin Skills](../delivery/plugin-skills.md), [Pengujian](../delivery/testing.md), [Build dan publikasi](../delivery/build-and-publish.md)
- Opsi perintah lengkap untuk scaffolding dan pengelolaan siklus hidup plugin: [Referensi CLI](../../reference/cli.md)
