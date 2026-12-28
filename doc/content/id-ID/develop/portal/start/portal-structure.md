---
title: Struktur portal
metaDescription: "Referensi letak portal NocoBase 3 Enterprise di dalam workspace aplikasi, struktur direktori lengkap dari @nocobase/create-portal, perbedaannya dengan plugin standar, aturan metadata package.json, urutan pendaftaran dual-runtime, klasifikasi dependensi, dan #imports lokal portal."
---

Setelah menyelesaikan [Membuat portal pertama Anda](first-portal.md), gunakan referensi ini untuk memahami tata letak paket portal di dalam workspace aplikasi, perbedaannya dengan plugin standar, kontrak metadata `package.json`, urutan pendaftaran dual-runtime eksplisit, klasifikasi dependensi, dan `#imports` lokal portal. Untuk aturan pengemasan dan lapisan build bersama, lihat [Struktur plugin](../../plugins/start/plugin-structure.md).

## Letak portal di dalam aplikasi

Portal adalah paket workspace milik aplikasi di bawah `packages/app-portal-<name>/`. Aplikasi induk mengelola penautan workspace (`workspace:*`) dan pendaftaran Client/Server secara eksplisit:

```text
my-app/
├── client/plugins.ts                          # Mendaftarkan multi-portal/client dulu, lalu entri ./client portal
├── server/plugins.ts                          # Mendaftarkan multi-portal/server dulu, lalu entri ./server portal
├── packages/
│   └── app-portal-inventory/                  # Paket portal milik aplikasi (@nocobase/app-portal-inventory)
│       ├── client/                            # Tata letak portal, rute, halaman, logo, dan locale
│       ├── server/                            # Pendaftaran portal center, sumber daya otorisasi, dan rute bisnis
│       ├── database/main/                     # Migrasi milik portal dan seed instalasi satu kali
│       └── package.json                       # Manifes, metadata nocobase.portal, exports, dan #imports
├── package.json                               # Bergantung pada paket portal melalui workspace:*
└── pnpm-workspace.yaml                        # Menyertakan packages/* di dalam pnpm workspace
```

Seperti halnya plugin standar, aplikasi induk mengontrol pemuatan melalui `client/plugins.ts` dan `server/plugins.ts`; bedanya dari plugin biasa, setiap portal harus didaftarkan **setelah** `@nocobase/app-plugin-multi-portal`.

## Struktur direktori hasil scaffold dan perbedaan dari plugin standar

Men-scaffold portal `inventory` dengan `@nocobase/create-portal` menghasilkan struktur paket berikut (tanda hubung pada nama portal diubah menjadi garis bawah pada nama berkas seed, sehingga `quality-checks` menghasilkan `portal_quality_checks_installation.ts`):

```text
packages/app-portal-inventory/
├── package.json                                 # Identitas paket, metadata portal, pasangan exports & #imports
├── package.ts                                   # Penanda kompilasi dasar
├── client/
│   ├── index.ts                                 # Entri publik ./client (mengekspor factory plugin Client)
│   ├── plugin.ts                                # defineClientPlugin({ packageName, locales, routes })
│   ├── routes.ts                                # Katalog halaman definePortalRoutes + pageAccess(...)
│   ├── layout.tsx                               # Bingkai PortalLayout (logo, pengalih portal, dan navigasi)
│   ├── assets/
│   │   └── logo.tsx                             # Komponen logo placeholder untuk diganti
│   ├── pages/
│   │   └── overview.tsx                         # Halaman beranda awal di atas PortalPage
│   ├── locales/
│   │   └── index.ts                             # Terjemahan Client lazy 12-locale
│   └── styles.css                               # Titik masuk gaya shadcn / Tailwind
├── server/
│   ├── index.ts                                 # Entri publik ./server (mengekspor plugin Server)
│   ├── plugin.ts                                # defineServerPlugin, baseDir, dan database.connections.main
│   ├── access.ts                                # PORTAL_ID serta konstanta sumber daya/aksi bisnis
│   ├── routes.ts                                # definePortalApiRoutes yang dipasang di bawah /api/portals/<key>
│   └── providers/
│       ├── index.ts                             # Daftar ServiceProvider server
│       └── portal-provider.ts                   # Mendaftarkan portal dan mendefinisikan sumber daya pada portalSurface
├── database/
│   └── main/
│       ├── migrations/
│       │   └── .gitkeep                         # Migrasi skema milik portal (awalnya kosong)
│       └── seeds/
│           ├── .gitkeep
│           └── portal_inventory_installation.ts # Seed satu kali: seedPortalInstallation(..., false)
├── components.json                              # Konfigurasi shadcn (base-nova) lokal portal
├── tsconfig.json                                # Konfigurasi build dan pemeriksaan tipe TypeScript
├── oxlint.config.ts                             # Konfigurasi lint berbasis @nocobase/dev-config/oxlint
├── vitest.config.ts                             # Konfigurasi pengujian Vitest
├── AGENTS.md                                    # Panduan kode sumber portal (termasuk kontrak izin portal)
├── CLAUDE.md                                    # Merujuk ke AGENTS.md
├── README.md                                    # Ringkasan paket dan perintah pemeriksaan
├── CHANGELOG.md                                 # Changelog paket
├── .gitignore
└── .prettierignore
```

Templat `minimal` hasil scaffold sengaja belum menyertakan tabel bisnis, layanan, dan `tests/`; tambahkan `server/services/`, `database/main/migrations/`, dan `tests/` seiring Anda mengimplementasikan fitur domain.

Tabel berikut menyoroti perbedaan paket portal dari [plugin standar](../../plugins/start/plugin-structure.md):

| Area | Plugin standar (`create-plugin`) | Paket portal (`create-portal`) |
| --- | --- | --- |
| Paket dan direktori | `packages/app-plugin-<name>/` | `packages/app-portal-<name>/` (`@nocobase/app-portal-<name>`) |
| Scaffold kapabilitas | Memilih dari 12 kapabilitas via `--with` atau `--empty` | Kerangka `minimal` dual-runtime tetap (`client` + `server` + `database`) tanpa `cli/` atau `tests/` awal (tambahkan ekstensi plugin lain sesuai kebutuhan) |
| Metadata `package.json` | `nocobase.title`, `description`, `appConfig`, `ejectable` | Menambahkan objek ketat wajib `nocobase.portal` (`icon`, `tone`, opsional `key`) yang divalidasi oleh `portalFromPackage` |
| Tata letak dan rute Client | `defineAppRoutes` yang dirender di dalam tata letak aplikasi induk | `definePortalRoutes` memasang `/portals/<key>` dengan `layout: 'none'`; `client/layout.tsx` merender `PortalLayout` |
| Rute API Server | `defineApiRoutes` di bawah `/api/...` | `definePortalApiRoutes` di bawah `/api/portals/<key>/...` di balik dispatcher Multi-portal |
| Model izin | Izin halaman aplikasi, operasi bisnis, atau sumber daya pengaturan | Sakelar utama `portalAccess(id)`, halaman portal `portal:<id>/<key>`, dan surface khusus `portalSurface(id)` |
| Struktur basis data dan seed | `database/{migrations,seeds}` dengan draf `.ts.example` | `database/main/{migrations,seeds}` dengan seed aktif satu kali `portal_<id>_installation.ts` |

### Bagaimana enam kapabilitas ekstensi dipetakan ke portal

Paket portal mewarisi seluruh enam kapabilitas ekstensi plugin standar, sementara Multi-portal menambahkan kontrak khusus portal pada setiap lapisan:

| Ekstensi | Diwarisi dari plugin standar | Tambahan Multi-portal | Panduan portal |
| --- | --- | --- | --- |
| **Server** | `defineServerPlugin`, `ServiceProvider`, `ServiceToken`, rute Hono dan Zod, tugas latar belakang dan antrean | `portalCenterServiceToken.register(...)`, `definePortalApiRoutes` (dispatcher `/api/portals/<key>/*` dan awalan `operationId`), `portalSurface(id)`, `start(onStop)`, serta dependensi lintas portal | [Ekstensi server](../extensions/server.md) |
| **Client** | `defineClientPlugin`, rute React Router lazy, komponen UI Library, TanStack Query, `useCan` | `definePortalRoutes` (`/portals/<key>`, `layout: 'none'`), `PortalLayout` / `PortalPage` / `PortalSwitcher`, `usePortal()` / `usePortalApi()` / `portalQueryKey`, dan `PortalGate` | [Ekstensi client](../extensions/client.md) |
| **Basis data** | `defineServerPlugin({ baseDir, database })`, migrasi dan seed koneksi bernama, repository dengan `withPolicy`, `nocobase-db-manifests` | Menjalankan migrasi dan seed hanya untuk portal terpasang, seed satu kali `seedPortalInstallation`, mempertahankan data bisnis dan riwayat tugas saat dicopot | [Ekstensi basis data](../extensions/database.md) |
| **CLI** | Entri `./cli` dan `defineCliPlugin`, `AppCommand`, `devCommands`, `buildHooks`, `devHooks`, pendaftaran `cli/plugins.ts` | Templat `minimal` tidak menyertakan `cli/` secara bawaan (tambahkan sesuai kebutuhan); `pluginTopicFor()` menghapus scope dan awalan `app-portal-` untuk topik bawaan | [Ekstensi CLI](../extensions/cli.md) |
| **Konfigurasi** | Factory `defineAppConfig()` murni, `templates/server/config/*.ts` dan auto-wiring `nocobase.appConfig`, pembaruan `writable` langsung | Berbagi penyimpanan konfigurasi aplikasi induk; `plugin register @nocobase/app-portal-<name>` melakukan auto-wiring berkas konfigurasi menggunakan nama paket lengkap beserta scope | [Ekstensi konfigurasi](../extensions/configuration.md) |
| **Internasionalisasi** | `client/locales/` dan `server/locales/` lazy 12-locale, `AppI18nError`, `nocobase.title` dan `description` di `package.json` | `PortalLayout` membungkus child dalam `<NamespaceScope ns={context.portal.namespace}>` sehingga `useTranslation()` otomatis memakai namespace portal; `usePortalText(portal)` membaca metadata paket | [Ekstensi internasionalisasi](../extensions/i18n.md) |

## Kontrak metadata portal `package.json`

Teks tampilan portal, kunci URL, ikon, dan nada warna grafik ditempatkan di `package.json` di bawah `nocobase`, dan divalidasi terhadap `@nocobase/portal-metadata`:

```json
{
  "name": "@nocobase/app-portal-inventory",
  "nocobase": {
    "title": {
      "en-US": "Inventory",
      "zh-CN": "库存管理",
      "ja-JP": "在庫管理"
    },
    "description": {
      "en-US": "Manage materials and stock.",
      "zh-CN": "管理物料与库存。"
    },
    "portal": {
      "key": "inventory",
      "icon": "Warehouse",
      "tone": 1
    }
  }
}
```

### Aturan bidang dan perilaku fallback

| Bidang | Wajib | Aturan validasi dan perilaku fallback |
| --- | --- | --- |
| `name` | Ya | ID paket npm yang valid (maksimal 214 karakter); berfungsi sebagai `id` portal yang stabil sekaligus `namespace` i18n client |
| `nocobase.title` | Ya | String satu baris tidak kosong (1–256 karakter, tanpa jeda baris, wajib mengandung karakter non-spasi), atau peta locale tidak kosong dengan kunci BCP 47 (maksimal 64 karakter). Urutan fallback: locale yang diminta → `en-US` → `name` paket |
| `nocobase.description` | Tidak | String (maksimal 8192 karakter) atau peta locale BCP 47. Nilai yang hanya berisi spasi diperlakukan sebagai kosong. Urutan fallback: locale yang diminta → `en-US` → diabaikan |
| `nocobase.portal` | Ya | **Objek ketat** — properti apa pun selain `key`, `icon`, dan `tone` akan ditolak |
| `nocobase.portal.key` | Tidak | Slug huruf kecil yang cocok dengan `^[a-z][a-z0-9]*(?:-[a-z0-9]+)*$` (maksimal 40 karakter). Secara bawaan diambil dari nama paket tanpa scope dan tanpa awalan `app-portal-`. Menentukan `/portals/<key>`, `/api/portals/<key>`, dan awalan `operationId` camelCase; **jaga agar tetap stabil setelah dipublikasikan** |
| `nocobase.portal.icon` | Ya | Harus berupa salah satu dari 12 nama ikon Lucide bawaan yang didukung |
| `nocobase.portal.tone` | Ya | Bilangan bulat dari `1` hingga `5`, dipetakan ke variabel tema CSS `--chart-<tone>` |

### Ikon dan nada warna grafik yang didukung

`nocobase.portal.icon` hanya menerima 12 nama ikon Lucide berikut (peka huruf besar-kecil):

- `FlaskConical`
- `ShieldAlert`
- `Monitor`
- `ClipboardCheck`
- `Leaf`
- `Package`
- `Warehouse`
- `Bot`
- `LayoutGrid` (bawaan pada `@nocobase/create-portal`)
- `ShoppingCart`
- `Users`
- `Boxes`

`nocobase.portal.tone` menerima bilangan bulat dari `1` hingga `5` (bawaan `1`), dipetakan ke `var(--chart-<tone>)` untuk warna ikon dan latar belakang lencana bernuansa warna di **My portals** dan **System settings › Portals**.

### Validasi startup dengan `portalFromPackage`

Baik Client (`definePortalRoutes`) maupun Server (`PortalProvider.register()`, `definePortalApiRoutes`) membaca manifes melalui `portalFromPackage(manifest)` yang diekspor dari `@nocobase/app-plugin-multi-portal/shared`. Fungsi ini memvalidasi `package.json` dan mengembalikan `{ id, namespace, entry, icon, tone, packageText }`. Setiap bidang wajib yang hilang, ikon atau tone yang tidak valid, properti tidak dikenal di dalam `nocobase.portal`, atau `key` turunan yang tidak valid akan melempar `PortalManifestError` (beserta `field` dan `derivedKey`) dan langsung menggagalkan startup.

## Pendaftaran dual-runtime eksplisit, dependensi, dan impor internal

### Entri Client/Server dan urutan pendaftaran

Portal mengikuti kontrak deklarasi statis dan pasangan ekspor yang sama dengan plugin standar (`exports` mengarah ke berkas sumber `.ts`; `publishConfig.exports` mengarah ke berkas hasil kompilasi `./dist/.../*.js` dan `.d.ts`):

- **Entri Client (`client/plugin.ts`)**: Memanggil `defineClientPlugin({ packageName, locales, routes })`, diekspor ulang dari `client/index.ts`.
- **Entri Server (`server/plugin.ts`)**: Memanggil `defineServerPlugin({ packageName, baseDir: path.resolve(import.meta.dirname, '..'), serviceProviders, routes: [routes], database: { connections: { main: {} } } })`, diekspor ulang dari `server/index.ts`.
  - `baseDir` memastikan migrasi dan seed teresolusi dengan andal baik dalam mode sumber (root paket) maupun hasil kompilasi `dist/server/plugin.js` (`dist/`).
  - `database: { connections: { main: {} } }` memilih jalur bawaan `database/main/migrations/` dan `database/main/seeds/` pada koneksi `main` milik aplikasi induk; ini bukan string koneksi dan tidak pernah membuat basis data baru (lihat [Ekstensi basis data](../extensions/database.md)).

Di `client/plugins.ts` dan `server/plugins.ts` milik aplikasi induk, selalu daftarkan `@nocobase/app-plugin-multi-portal` **sebelum** setiap paket portal:

```ts
// server/plugins.ts (ilustrasi)
import { defineServerPlugins } from '@nocobase/app-server/plugins';
import multiPortal from '@nocobase/app-plugin-multi-portal/server';
import inventory from '@nocobase/app-portal-inventory/server';

export default defineServerPlugins([
  // ...plugin inti lainnya
  multiPortal,
  inventory,
]);
```

Jika sebuah portal dicantumkan sebelum `multi-portal`, baik `PortalProvider.register()` (saat meresolusi `portalCenterServiceToken`) maupun `definePortalApiRoutes` akan gagal saat startup.

### `peerDependencies` vs `dependencies`

Karena portal berjalan di dalam runtime aplikasi induk, klasifikasikan dependensi secara ketat untuk menghindari duplikasi singleton saat runtime:

| Bagian manifes | Apa yang masuk di sini | Contoh tipikal portal |
| --- | --- | --- |
| `peerDependencies` | Runtime induk, paket `ServiceToken` bersama, konteks React, serta seluruh impor nilai Client (termasuk impor dinamis) | `@nocobase/app-plugin-multi-portal`, `@nocobase/app-plugin-authorization`, `@nocobase/authorization`, `@nocobase/app-client`, `@nocobase/app-server`, `@nocobase/db`, `@nocobase/i18n`, `@nocobase/service-provider`, ditambah pustaka Client yang diimpor halaman (`react`, `react-router`, `@tanstack/react-query`, `lucide-react`, `cn`) |
| `dependencies` | Dependensi runtime Server dan basis data biasa (di luar singleton induk bersama) | `hono`, `zod`, dan pustaka server milik portal |
| `devDependencies` | Alat build, lint, dan pengujian, ditambah paket khusus tipe saat kompilasi | `@nocobase/dev-config`, `@nocobase/app-skills`, `@nocobase/app-testing`, `typescript`, `oxlint`, `vitest`, `shadcn`, `@types/react` |

Gunakan `workspace:*` untuk paket workspace lokal dan versi konkret yang sesuai dengan aplikasi untuk paket eksternal; jangan pernah menyalin rentang `catalog:` dari repositori sumber NocoBase.

### `package.json#imports` lokal portal

Scaffolder mengonfigurasi pasangan `imports` dan `publishConfig.imports` di dalam `package.json` milik portal:

```json
{
  "imports": {
    "#components/*": {
      "development": "./client/components/*.js",
      "default": "./dist/client/components/*.js"
    },
    "#hooks/*": {
      "development": "./client/hooks/*.js",
      "default": "./dist/client/hooks/*.js"
    },
    "#lib/*": {
      "development": "./client/lib/*.js",
      "default": "./dist/client/lib/*.js"
    },
    "#extensions/*": {
      "development": "./client/extensions/*.js",
      "default": "./dist/client/extensions/*.js"
    }
  },
  "publishConfig": {
    "imports": {
      "#components/*": "./dist/client/components/*.js",
      "#hooks/*": "./dist/client/hooks/*.js",
      "#lib/*": "./dist/client/lib/*.js",
      "#extensions/*": "./dist/client/extensions/*.js"
    }
  }
}
```

- `#components/*`, `#hooks/*`, `#lib/*`, dan `#extensions/*` selalu mengarah ke direktori `client/` **milik paket portal itu sendiri** (dan `dist/client/` saat di-build), tidak pernah ke berkas privat `client/` milik aplikasi induk.
- Item UI Library yang dipasang dengan `shadcn add` di dalam direktori portal dikelola oleh paket portal. Setiap impor tingkat direktori seperti `#components/data-table` memerlukan entri persis yang eksplisit di `imports` maupun `publishConfig.imports`.

## Langkah selanjutnya

- Tinjau konvensi API portal, layanan server, dan dependensi lintas portal: [Ekstensi server](../extensions/server.md)
- Kustomisasi halaman portal, menu navigasi, `PortalLayout`, dan `usePortalApi()`: [Ekstensi client](../extensions/client.md)
- Tambahkan koleksi portal, migrasi koneksi bernama, dan seed instalasi: [Ekstensi basis data](../extensions/database.md)
- Gunakan ulang perintah CLI, bagian konfigurasi aplikasi, dan cakupan i18n portal: [Ekstensi CLI](../extensions/cli.md), [Ekstensi konfigurasi](../extensions/configuration.md), [Ekstensi internasionalisasi](../extensions/i18n.md)
- Pelajari lebih dalam surface otorisasi portal, kebijakan rekaman, dan kontrol siklus hidup host: [Izin dan batasan](../permissions-and-isolation.md), [Siklus hidup dan host](../lifecycle-and-host.md)
- Tulis pengujian portal dan verifikasi build aplikasi: [Pengujian](../delivery/testing.md), [Build dan publikasi](../delivery/build-and-publish.md)
