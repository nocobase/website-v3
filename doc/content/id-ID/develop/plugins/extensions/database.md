---
title: Ekstensi basis data
metaDescription: "Deklarasikan migrasi dan seed untuk koneksi default maupun bernama pada plugin NocoBase 3 melalui defineServerPlugin, mencakup pengurutan nama global, sifat imutabel, pengujian describeMigration, eksposur Repository, dan pengemasan nocobase-db-manifests."
---

Plugin mengontribusikan migrasi dan seed basis data melalui `defineServerPlugin({ baseDir, database })`, yang diterapkan oleh aplikasi host saat startup atau lewat `pnpm nocobase db apply`. API inti untuk pemodelan, query, migrasi, dan seeding dibahas di [Koleksi dan field](../../app/database/collections.md), [Migrasi basis data](../../app/database/migrations.md), [Seed dan data contoh](../../app/database/seeds.md), serta [Repository](../../app/database/repositories.md); panduan ini berfokus pada **deklarasi khusus plugin, penargetan multi-koneksi, manifest checksum, serta batas upgrade dan pencopotan (uninstall)**.

## Mendeklarasikan sumber daya basis data melalui `defineServerPlugin`

### Koneksi default dan `connections` bernama

Pembuatan kerangka dengan `--with database` menghasilkan `database/migrations/`, `database/seeds/` (draf `.ts.example` yang tidak aktif sampai diubah namanya menjadi `.ts`), serta skrip build manifest. Direktori plugin tidak menggunakan subfolder `main/` milik aplikasi dan mendeklarasikan path-nya di `server/plugin.ts`:

```ts
// server/plugin.ts
import path from 'node:path';
import {
  defineServerPlugin,
  type AppServerPlugin,
} from '@nocobase/app-server/plugins';

const plugin: AppServerPlugin = defineServerPlugin({
  packageName: '@nocobase/app-plugin-notice-data',
  baseDir: path.resolve(import.meta.dirname, '..'),
  database: {
    // Migrasi / seed tingkat atas menargetkan koneksi default aplikasi (database.default, tidak selalu bernama "main")
    migrations: './database/migrations',
    seeds: './database/seeds',
    // Targetkan koneksi aplikasi bernama ketika plugin berpartisipasi dalam koneksi sekunder:
    // connections: { analytics: { migrations: './database/analytics/migrations' } },
  },
});

export default plugin;
```

- `migrations` dan `seeds` tingkat atas selalu menargetkan `database.default`; hilangkan `seeds` jika tidak diperlukan data awal.
- Gunakan `database.connections` untuk menargetkan koneksi aplikasi bernama (entri kosong secara default mengarah ke `database/<connection>/{migrations,seeds}` relatif terhadap `baseDir`).

### Resolusi `baseDir` kode sumber vs hasil kompilasi

`baseDir` harus berupa path absolut, dan path sumber daya harus dimulai dengan `./` tanpa penelusuran induk (`..`):
- Dari kode sumber (`server/plugin.ts`), `baseDir` mengarah ke root plugin (`database/migrations/`, `database/seeds/`).
- Dari hasil kompilasi (`dist/server/plugin.js`), `baseDir` mengarah ke `dist/` (`dist/database/migrations/`, `dist/database/seeds/`), **tanpa fallback** antara kode sumber dan salinan hasil kompilasi.

Keberadaan direktori, deklarasi plugin, pendaftaran aplikasi (`server/plugins.ts`), dan eksekusi tugas (`db apply`) merupakan langkah terpisah; mendeklarasikan sumber daya basis data tidak pernah membuka rute CRUD maupun menu secara otomatis.

## Menulis migrasi yang imutabel dan seed yang deterministik

### Pengurutan lintas plugin dan sifat imutabel

```ts
// database/migrations/202611040020_notice_data_create_categories.ts
import { defineMigration, type MigrationDefinition } from '@nocobase/db';

const migration: MigrationDefinition = defineMigration({
  name: '202611040020_notice_data_create_categories',
  async up({ builder }) {
    await builder.createCollection('noticeCategories', (c) => {
      c.string('code', { length: 32 }).primary().notNull();
      c.string('title', { length: 100 }).notNull();
    });
  },
  async down({ builder }) {
    await builder.dropCollection('noticeCategories');
  },
});

export default migration;
```

Ikuti tiga aturan ketat berikut untuk migrasi plugin:

- **Nama unik global dan pengurutan global**: tugas dari aplikasi dan setiap plugin pada suatu koneksi digabungkan lalu **diurutkan secara global berdasarkan `name`** (`packageName` hanya mencatat asal paket dan tidak memengaruhi urutan maupun identitas). Cocokkan nama berkas dengan `name` yang diekspor, diawali stempel waktu dan pengenal plugin.
- **Migrasi yang sudah di-merge atau dirilis bersifat imutabel**: checksum menghitung hash dari teks sumber (SHA-256). Setelah di-merge atau dirilis pada versi mana pun (termasuk beta), jangan pernah mengedit berkas tersebut secara langsung—bahkan pemformatan ulang atau perubahan komentar akan mengubah checksum. Selalu tambahkan berkas migrasi baru sebagai gantinya.
- **Jaga migrasi tetap mandiri**: jangan pernah mengimpor definisi skema aktif yang dapat berubah ke dalam migrasi historis; gunakan `CollectionBuilder` atau bungkus DDL native di dalam `connection.notifySchemaChange()`.

### Seed wajib vs data contoh opsional (`sample` / `sampleDataToken`)

- **Seed wajib**: hanya sertakan rekaman awal stabil yang diperlukan agar plugin dapat beroperasi, menggunakan ID tetap dan logika eksekusi ulang yang idempoten sehingga tidak pernah menimpa perubahan administrator. Jangan pernah membuat skema atau melakukan seed berulang kali di dalam hook `boot` milik `ServiceProvider`.
- **Data contoh opsional**: tempatkan data demonstrasi pada seed terpisah dengan `sample: true` yang dikendalikan oleh pengaturan boot pertama dan `app.sampleData`. Ketika pembuatan data contoh harus memanggil layanan plugin lain, daftarkan generator bernamespace plugin pada `sampleDataToken` selama `ServiceProvider.boot()`.

## Melakukan query di kode server dan mengekspos Repository melalui HTTP

- **Query di server**: selesaikan `databaseManagerToken` (`@nocobase/db`) lalu gunakan `database.repository<T>(collection, connection?)` untuk metadata koleksi logis dan penanganan prefiks tabel (`database.query()` melewati metadata koleksi).
- **Eksposur HTTP (`defineRepositoryApiRoutes`)**: mengekspos aksi yang masuk daftar izin (allowlist) di `POST /api/{name}/{action}` dengan dua batasan utama:
  - `name` eksposur harus berupa segmen nama koleksi camelCase (`/^[a-z][a-zA-Z0-9]*$/`), **bukan** namespace plugin.
  - `defineRepositoryApiRoutes()` **tidak memasang autentikasi maupun otorisasi**: pasang `authenticationToken` serta kebijakan milik server (`buildRepositoryPolicy()` atau `authz.database.authorizeRepository`) secara eksplisit; simpul kebijakan yang dihilangkan ditolak secara default, dan selalu batasi `findMany.maxLimit`.

## Menguji instalasi, upgrade, dan pengiriman manifest

### Pengujian dengan `describeMigration` dan `createDatabaseTest`

Uji migrasi terhadap basis data nyata di bawah `tests/database/` menggunakan `@nocobase/app-testing/server`:

```ts
import { fileURLToPath } from 'node:url';
import { describeMigration } from '@nocobase/app-testing/server';
import metadata from '../../package.json' with { type: 'json' };

describeMigration('202611040020_notice_data_create_categories', {
  sources: [
    {
      packageName: metadata.name,
      directory: fileURLToPath(
        new URL('../../database/migrations/', import.meta.url),
      ),
    },
  ],
  up: async ({ expectCollection }) => {
    await expectCollection('noticeCategories').toHaveField('code', {
      type: 'string',
      nullable: false,
      length: 32,
    });
  },
  down: async ({ expectCollection }) => {
    await expectCollection('noticeCategories').not.toExist();
  },
});
```

`describeMigration()` menerapkan migrasi prasyarat, menjalankan `up()`, memeriksa konsistensi skema fisik dan logis, menggulirkan kembali (`down()`), lalu menerapkannya kembali. Sertakan direktori migrasi plugin prasyarat di dalam `sources` jika mereferensikan koleksinya. Gunakan `createDatabaseTest()` dari entri yang sama untuk pengujian seed, Repository, dan integrasi HTTP.

### `nocobase-db-manifests`, pengemasan, dan batas pencopotan

- **Pertahankan `nocobase-db-manifests` dalam build plugin**: setelah TypeScript selesai dikompilasi, `nocobase-db-manifests` menandai setiap tugas hasil kompilasi dan menghasilkan `.manifest.json` (`sourceChecksum` dan `artifactChecksum`) agar tugas dari kode sumber dan hasil kompilasi berbagi satu identitas. Jangan pernah mengedit manifest secara manual; manifest yang hilang atau tidak cocok menggagalkan pemuatan tanpa fallback ke kode sumber.
- **Batas tarball**: sertakan `dist/database/` beserta berkas `.manifest.json`-nya dan kecualikan kode sumber mentah `database/` dari tarball yang dipublikasikan agar tidak menutupi hasil kompilasi.
- **Pencopotan tidak pernah menghapus tabel**: `plugin unregister` dan `remove` menjaga skema serta data tetap utuh; `db rollback` menggulirkan kembali batch tingkat aplikasi di seluruh plugin dan bukan perintah pencopotan plugin.

## Dokumentasi terkait

- Panduan basis data inti: [Collection dan field](../../app/database/collections.md), [Migrasi basis data](../../app/database/migrations.md), [Seed dan data sampel](../../app/database/seeds.md), [Membaca dan menulis dengan Repository](../../app/database/repositories.md)
- Entri plugin server dan otorisasi rute: [Ekstensi Server](server.md)
- Struktur, pengujian, dan publikasi: [Struktur plugin](../start/plugin-structure.md), [Pengujian](../delivery/testing.md), [Build dan publikasi](../delivery/build-and-publish.md)
