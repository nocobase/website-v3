---
title: Menghubungkan basis data eksternal
metaDescription: "Konfigurasikan beberapa koneksi basis data dan hubungkan basis data eksternal yang sudah ada di NocoBase 3: bandingkan mode managed dan external, tambahkan koneksi bernama dengan config.yml dan connectionEnvironment(), tulis metadata dan pemetaan penamaan untuk basis data eksternal, serta pilih koneksi secara eksplisit di layanan dan rute HTTP."
---

Satu aplikasi NocoBase 3 dapat terhubung ke beberapa basis data secara bersamaan: Anda dapat memasang basis data terkelola tambahan yang skemanya dimiliki oleh aplikasi (`managed`), atau terhubung ke basis data yang sudah ada dengan skema yang dikelola sistem eksternal seperti CRM atau ERP (`external`). Nama koneksi dipetakan ke direktori `database/<connection>/` semata-mata untuk mengorganisasi tugas basis data dan Collection; nama tersebut bukan nama modul bisnis maupun aturan isolasi tenant.

## Dua mode koneksi: `managed` dan `external`

Setiap koneksi mendeklarasikan kepemilikan skema melalui `schemaManagement`:

| Mode | Kepemilikan skema | Perilaku runtime dan CLI |
| --- | --- | --- |
| `managed` (default) | Dimiliki oleh aplikasi ini | Memelihara migrasi dan seed di bawah `database/<connection>/migrations/` dan `seeds/`. Hanya satu koneksi terkelola yang boleh menargetkan basis data atau skema fisik yang sama; target duplikat akan ditolak |
| `external` | Dimiliki oleh sistem eksternal | Framework membaca struktur tabel fisik yang sudah ada lalu melapisinya dengan metadata tulisan tangan dari `database/<connection>/metadata/`. Startup dan `db apply --all` otomatis melewati koneksi ini; menjalankan migrasi, seed, atau DDL Builder secara eksplisit akan melempar galat |

> [!IMPORTANT] `external` bukan sakelar izin hanya-baca
> `schemaManagement: 'external'` hanya mencegah aplikasi mengubah struktur tabel fisik (DDL); mode ini tidak memblokir penulisan data. Untuk menerapkan akses hanya-baca ke basis data eksternal, batasi baik hak akses akun basis data (berikan `SELECT` saja) maupun kebijakan otorisasi aplikasi serta operasi API yang diekspos.

## Menambahkan koneksi bernama

Nama koneksi hanya boleh berisi huruf, angka, garis bawah, atau tanda hubung (seperti `analytics` atau `externalCrm`).

### 1. Deklarasikan koneksi di `config.yml`

Deklarasikan koneksi tambahan langsung di bawah `database.connections` pada `config.yml` (driver basis data yang sesuai harus sudah terinstal di `dependencies` produksi aplikasi; lihat [Koneksi dan dialek basis data](connections-and-dialects.md)):

```yaml
database:
  default: main
  connections:
    main:
      dialect: sqlite
      database: database.sqlite
      schemaManagement: managed

    # Skenario A: Basis data tambahan yang dikelola oleh aplikasi ini (misalnya analytics)
    analytics:
      dialect: postgres
      host: analytics-db.example.com
      port: 5432
      database: app_analytics
      username: analytics_user
      # Kata sandi disuntikkan melalui variabel lingkungan DB_ANALYTICS_PASSWORD
      schemaManagement: managed
      migrations:
        autoRun: false
      seeds:
        autoRun: false

    # Skenario B: Basis data yang sudah ada dengan skema dikelola sistem eksternal
    externalCrm:
      dialect: postgres
      host: crm-db.example.com
      port: 5432
      database: legacy_crm
      username: crm_reader
      # Kata sandi disuntikkan melalui variabel lingkungan DB_EXTERNAL_CRM_PASSWORD
      schemaManagement: external
      naming:
        underscored: true
        tablePrefix: crm_
```

### 2. Ikat variabel lingkungan khusus di `server/config/database.ts` (sesuai kebutuhan)

`connectionEnvironment('main')` default hanya mengikat variabel lingkungan `DB_*` ke `main`. Jika Anda membutuhkan prefiks variabel lingkungan khusus untuk koneksi tambahan (seperti `DB_ANALYTICS_*` atau `DB_EXTERNAL_CRM_*`) atau nilai default koneksi tingkat kode, edit `server/config/database.ts`:

```ts
import {
  connectionEnvironment,
  defineAppDatabaseConfig,
} from '@nocobase/app-server/database';

export default defineAppDatabaseConfig(
  ({ paths }) => ({
    default: 'main',
    connections: {
      main: {
        dialect: 'sqlite',
        filename: paths.storage('database.sqlite'),
        schemaManagement: 'managed',
      },
    },
  }),
  {
    env: {
      ...connectionEnvironment('main'),
      ...connectionEnvironment('analytics', 'DB_ANALYTICS'),
      ...connectionEnvironment('externalCrm', 'DB_EXTERNAL_CRM'),
    },
  },
);
```

Perhatikan tiga aturan dasar berikut saat mengonfigurasi beberapa koneksi:

- **Jangan mengubah `database.default` hanya untuk mengkueri basis data lain**: Migrasi plugin, tabel bawaan, serta pembacaan atau penulisan default tanpa nama koneksi eksplisit semuanya mengikuti `database.default`.
- **Dua koneksi `managed` tidak boleh menunjuk ke basis data atau skema fisik yang sama**: Alias hostname, symlink, atau penggantian nama tabel riwayat migrasi tidak mengisolasi kepemilikan Collection. Koneksi `external` tidak terkena pemeriksaan ini.
- **Validasi konfigurasi setelah mengedit**: Jalankan `pnpm nocobase config check` untuk memverifikasi dependensi driver dan konektivitas bagi semua koneksi yang baru ditambahkan.

## Skenario 1: Menghubungkan basis data eksternal yang sudah ada (`external`)

Misalkan basis data CRM eksternal sudah memiliki dua tabel fisik:

- `crm_customers`: `id`, `display_name`, `email`
- `crm_orders`: `id`, `order_no`, `customer_id` (mereferensikan `crm_customers.id`)

Selesaikan integrasi dalam tiga langkah:

### Langkah 1: Konfigurasikan pemetaan penamaan (`naming`)

Mengonfigurasi `naming: { underscored: true, tablePrefix: 'crm_' }` pada `externalCrm` otomatis memetakan tabel fisik `crm_orders` ke Collection logis `orders` dan kolom fisik `customer_id` ke field logis `customerId`. Berkas metadata dan kueri Repository selanjutnya menggunakan nama logis tersebut secara konsisten.

### Langkah 2: Tulis metadata secara manual (`metadata/`)

Pada waktu berjalan, aplikasi secara default membaca `database/<connection>/metadata/<logical-collection>.json` untuk melengkapi judul, deskripsi, dan relasi logis yang tidak ada pada basis data fisik (Anda dapat menyesuaikan path dengan `metadataStore` tingkat koneksi, selama tidak menunjuk ke direktori `collections/` hasil generate). Berkas metadata **hanya mendeskripsikan struktur yang sudah ada dan tidak pernah membuat tabel, kolom, atau foreign key**; commit berkas ini ke Git.

Buat `database/externalCrm/metadata/customers.json`:

```json
{
  "version": 1,
  "name": "customers",
  "title": "Pelanggan CRM",
  "fields": {
    "displayName": { "title": "Nama Pelanggan" },
    "email": { "title": "Alamat Email" }
  }
}
```

Buat `database/externalCrm/metadata/orders.json` (`foreignKey` dan `targetKey` menggunakan nama field logis hasil pemetaan):

```json
{
  "version": 1,
  "name": "orders",
  "title": "Pesanan CRM",
  "fields": {
    "orderNo": { "title": "Nomor Pesanan" }
  },
  "relations": {
    "customer": {
      "type": "belongsTo",
      "target": "customers",
      "foreignKey": "customerId",
      "targetKey": "id",
      "title": "Pelanggan"
    }
  }
}
```

### Langkah 3: Hasilkan tampilan Collection dan perbarui setelah perubahan skema eksternal

```bash
pnpm nocobase collections generate --connection externalCrm
pnpm nocobase collections generate --connection externalCrm --check
```

Perintah ini menggabungkan struktur fisik basis data eksternal dengan metadata tulisan tangan Anda lalu menuliskan hasilnya ke `database/externalCrm/collections/` (jangan mengedit berkas hasil generate di bawah `collections/` secara manual).

> [!TIP] Cara menyinkronkan setelah sistem eksternal mengubah tabel
> Ketika sistem eksternal menambah atau menghapus tabel atau kolom, perbarui `database/externalCrm/metadata/*.json` seperlunya, jalankan ulang `pnpm nocobase collections generate --connection externalCrm`, dan restart aplikasi yang berjalan untuk menyegarkan cache di memori. Kolom yang hilang harus ditangani oleh pengelola sistem eksternal; jangan menambahkan migrasi aplikasi ke koneksi `external`.

## Skenario 2: Mengelola basis data aplikasi tambahan (`managed`)

Untuk basis data tambahan yang dikelola oleh aplikasi ini (seperti `analytics`), buat direktori khusus yang sesuai dengan nama koneksinya:

```text
database/
├── main/
│   ├── migrations/
│   └── seeds/
└── analytics/
    ├── migrations/
    └── seeds/
```

Nama direktori harus cocok dengan nama koneksi yang dikonfigurasi; koneksi tanpa tugas tidak memerlukan direktori kosong. Migrasi dan seed menggunakan sintaks penulisan yang persis sama dengan basis data utama (lihat [Migrasi basis data](migrations.md) dan [Seed dan data sampel](seeds.md)); tentukan koneksi target dengan `--connection` saat menjalankan perintah CLI:

```bash
# Pratinjau dan terapkan migrasi serta seed khusus untuk analytics (tanpa memengaruhi main)
pnpm nocobase db apply --connection analytics --dry-run
pnpm nocobase db apply --connection analytics

# Verifikasi tampilan Collection yang dihasilkan untuk koneksi ini
pnpm nocobase collections generate --connection analytics --check

# Terapkan semua koneksi managed secara berurutan (koneksi default dulu, lalu urut naik berdasarkan nama; otomatis melewati koneksi external dan berhenti pada kegagalan pertama)
pnpm nocobase db apply --all
```

Saat startup aplikasi, koneksi default (`main`) menjalankan migrasi dan seed secara otomatis, sedangkan koneksi lain bernilai default `autoRun: false`. Menjalankan `db apply` secara manual mengabaikan `autoRun`.

## Memilih koneksi secara eksplisit di kode bisnis dan API

### Melakukan kueri pada kode sisi server

Selesaikan (resolve) `databaseManagerToken` dari container aplikasi, pilih koneksi secara eksplisit melalui `db.connection('<connection>')` (atau pintasan `db.repository('orders', 'externalCrm')`), dan ikat kebijakan otorisasi permintaan `RepositoryPolicy`:

```ts
import { databaseManagerToken, type RepositoryPolicy } from '@nocobase/db';
import type { Application } from '@nocobase/app-server/application';

export async function listCrmOrders(
  app: Application,
  policy: RepositoryPolicy,
) {
  const db = app.container.resolve(databaseManagerToken);

  return db
    .connection('externalCrm')
    .repository('orders')
    .withPolicy(policy)
    .findMany({
      select: (s) =>
        s
          .fields('id', 'orderNo')
          .include('customer', (c) => c.fields('id', 'displayName')),
      sort: (s) => [s.field('id').asc()],
      limit: 20,
    });
}
```

- **Selalu kirimkan nama koneksi secara eksplisit**: Menghilangkannya akan jatuh kembali ke `database.default`, yang mudah mengkueri basis data yang salah saat dua basis data memiliki nama tabel yang sama. Jangan pernah membuat instans sementara `DatabaseManager` atau connection pool di dalam handler permintaan.
- **Pemeriksaan otorisasi relasi**: `include('customer', ...)` tidak otomatis memberikan akses baca ke Collection terkait; `policy` yang diberikan harus mengotorisasi baik field pesanan maupun field pelanggan yang disertakan (lihat [Membaca dan menulis dengan Repository](repositories.md)).

### Mengekspos koneksi eksternal secara eksplisit di API HTTP

Menambahkan koneksi atau berkas metadata tidak pernah mengekspos endpoint HTTP secara otomatis. Untuk mengekspos endpoint kueri standar, gunakan `defineRepositoryApiRoutes()` untuk mendeklarasikan `connection`, aksi yang diizinkan, dan kebijakan hanya-baca secara eksplisit (perhatikan bahwa helper ini tidak menyertakan middleware autentikasi; gabungkan dengan autentikasi dan otorisasi sebelum diekspos di produksi; lihat [Rute](../server/routes.md) untuk penggunaan lengkap):

```ts
import { defineRepositoryApiRoutes } from '@nocobase/app-server/router';

export const crmOrderRoutes = defineRepositoryApiRoutes({
  repositories: [
    {
      name: 'crmOrders',
      collection: 'orders',
      connection: 'externalCrm',
      policy: {
        read: { scope: true, fields: ['id', 'orderNo', 'customerId'] },
        create: false,
        update: false,
        delete: false,
      },
      actions: {
        findMany: { maxLimit: 100 },
        findOne: {},
        count: {},
      },
    },
  ],
});
```

## Batasan lintas koneksi

- **Transaksi tidak menjangkau antar koneksi**: Satu transaksi hanya mencakup satu koneksi tersebut saja (misalnya `db.connection('analytics').transaction(...)`). Menulis ke `analytics` di dalam transaksi `main` tidak bersifat atomik antar basis data; gunakan kompensasi eksplisit atau sinkronisasi asinkron sebagai gantinya (lihat [Transaksi](transactions.md)).
- **Tidak ada kueri relasional lintas koneksi**: Jangan mengonfigurasi Collection yang berasal dari koneksi berbeda sebagai relasi untuk `include()` langsung. Kueri masing-masing koneksi secara terpisah di lapisan layanan Anda lalu gabungkan hasilnya.
- **Ikat otorisasi bisnis secara konsisten**: Baik koneksi berstatus `managed` maupun `external`, selalu terapkan kebijakan autentikasi dan otorisasi aplikasi saat mengeksposnya ke klien atau pemanggil eksternal.

## Dokumentasi terkait

- Driver basis data utama, parameter koneksi, dan batasan versi: [Koneksi dan dialek basis data](connections-and-dialects.md)
- Definisi skema, migrasi, dan data awal: [Collection dan field](collections.md), [Migrasi basis data](migrations.md), [Seed dan data sampel](seeds.md)
- Pembacaan/penulisan Repository, kebijakan otorisasi, dan transaksi: [Membaca dan menulis dengan Repository](repositories.md), [Transaksi](transactions.md)
- Mengekspos API data dan konfigurasi server: [Rute](../server/routes.md), [Server › Konfigurasi](../server/configuration.md)
