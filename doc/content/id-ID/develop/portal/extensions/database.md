---
title: Ekstensi basis data
metaDescription: "Deklarasikan koneksi basis data bernama di server/plugin.ts milik portal NocoBase 3, ikuti aturan migrasi tidak dapat diubah, nocobase-db-manifests, dan seed instalasi, serta pahami eksekusi basis data sepanjang siklus hidup portal dan batas tabel pemilik tunggal."
---

Portal menggunakan kembali runtime migrasi, seed, dan multi-koneksi milik plugin server standar NocoBase 3 sambil menambahkan konvensi khusus portal untuk deklarasi koneksi bernama, seed instalasi satu kali, semantik eksekusi siklus hidup, dan kepemilikan tabel bersama. Untuk pembuat skema umum, kueri, dan konfigurasi koneksi, lihat [Ekstensi basis data](../../plugins/extensions/database.md) dan [Koneksi dan dialek](../../app/database/connections-and-dialects.md); untuk routing dan layanan server, lihat [Ekstensi server](server.md); untuk mesin status pemasangan lengkap, lihat [Siklus hidup dan host](../lifecycle-and-host.md).

## Mendeklarasikan koneksi basis data bernama di `server/plugin.ts`

Deklarasikan sumber tugas basis data portal di bawah `database.connections` dalam `server/plugin.ts` menggunakan `defineServerPlugin`:

```ts
// server/plugin.ts
import path from 'node:path';
import {
  defineServerPlugin,
  type AppServerPlugin,
} from '@nocobase/app-server/plugins';
import serviceProviders from './providers/index.js';
import routes from './routes.js';

const plugin: AppServerPlugin = defineServerPlugin({
  packageName: '@nocobase/app-portal-inventory',
  baseDir: path.resolve(import.meta.dirname, '..'),
  serviceProviders,
  routes: [routes],
  database: {
    connections: {
      main: {},
    },
  },
});

export default plugin;
```

- `packageName` memiliki tugas basis data tersebut dan harus cocok dengan `name` di `package.json`.
- `baseDir` adalah root absolut untuk resolusi direktori relatif: mengarah ke root paket dalam mode sumber dan ke `dist/` pada hasil kompilasi `dist/server/plugin.js`.
- Jangan pernah menjalankan perubahan skema atau penulisan data sebagai efek samping impor modul; nyatakan seluruh evolusi skema dan inisialisasi melalui migrasi dan seed.

### Mengapa `main: {}` disengaja

`main: {}` di bawah `database.connections` **bukan** string koneksi, **bukan** placeholder kredensial kosong, dan **bukan** permintaan untuk membuat basis data baru. Deklarasi ini menyatakan bahwa portal menyumbangkan tugas basis data ke koneksi bernama `main` milik aplikasi induk, dengan folder konvensional relatif terhadap `baseDir`:

```text
database/main/migrations/
database/main/seeds/
```

Secara lebih umum, objek kosong untuk koneksi bernama `<conn>` mana pun secara bawaan mengarah ke `database/<conn>/migrations/` dan `database/<conn>/seeds/`. Aplikasi induk memiliki definisi koneksi, driver basis data, kredensial, dan pengaturan tugas (lihat [Ekstensi basis data](../../plugins/extensions/database.md) dan [Koneksi dan dialek](../../app/database/connections-and-dialects.md)). Saat mempertahankan direktori datar yang sudah ada atau tata letak lama, tentukan jalur relatif eksplisit pada entri koneksi:

```ts
database: {
  connections: {
    main: {
      migrations: './database/migrations',
      seeds: './database/seeds',
    },
  },
},
```

Jangan memindahkan atau mengganti nama migrasi atau seed yang sudah pernah dieksekusi semata-mata demi mengikuti struktur folder bawaan, karena hal tersebut akan membuat riwayat tugas yang tercatat dan checksum sumber menjadi tidak valid.

### Mendeklarasikan koneksi bernama tambahan

Ketika portal menyimpan data pada basis data terpisah yang dikonfigurasi host (misalnya koneksi bernama `warehouse`), tambahkan kunci tersebut di bawah `database.connections`:

```ts
database: {
  connections: {
    main: {},
    warehouse: {},
  },
},
```

Perhatikan aturan berikut untuk koneksi bernama tambahan:

- **Host harus mengonfigurasi koneksi dan driver terlebih dahulu**: Mendeklarasikan kunci koneksi tidak pernah membuat basis data secara otomatis. Aplikasi induk harus mendefinisikan koneksi tersebut dalam konfigurasi dan memasang driver dialeknya.
- **`autoRun` saat startup atau rencana tugas lengkap**: Pemasangan portal memverifikasi dan menjalankan migrasi serta seed yang tertunda di seluruh koneksi yang dideklarasikan. Aktifkan `autoRun` migrasi dan seed pada koneksi untuk eksekusi saat startup, atau jalankan rencana tugas basis data lengkap yang mencakup semua koneksi yang dibutuhkan.
- **Tidak ada transaksi lintas basis data**: Transaksi tidak mencakup beberapa koneksi bernama sekaligus. Jika tugas gagal pada salah satu koneksi, portal tetap tidak tersedia sementara setiap koneksi mempertahankan riwayat eksekusinya agar percobaan ulang dapat dilanjutkan dengan aman setelah penyebabnya diperbaiki (lihat [Siklus hidup dan host](../lifecycle-and-host.md)).

## Migrasi, seed bisnis, dan `nocobase-db-manifests`

### Aturan imutabilitas dan pembuatan manifes

Migrasi dan seed portal mengikuti jaminan imutabilitas dan pengurutan global yang sama dengan plugin lain (lihat [Migrasi basis data](../../app/database/migrations.md) dan [Seed dan data contoh](../../app/database/seeds.md)):

- **Jangan pernah menyunting atau menghapus migrasi atau seed yang sudah dieksekusi**: Pertahankan berkas sumbernya tetap utuh di dalam paket meskipun portal dinonaktifkan atau dicopot. Upgrade, pemasangan ulang, dan validasi startup semuanya memverifikasi nama tugas serta checksum SHA-256 sumber terhadap berkas-berkas tersebut.
- **Pertahankan `nocobase-db-manifests` di skrip `build`**: `package.json` hasil scaffold menjalankan `nocobase-db-manifests` tepat setelah kompilasi TypeScript sehingga keluaran `dist/` mempertahankan identitas tugas dan checksum sumbernya. Jangan menghapusnya:

```json
{
  "scripts": {
    "build": "tsc -p tsconfig.json && nocobase-db-manifests"
  }
}
```

### Seed instalasi vs. seed bisnis

Generator portal membuat `database/main/seeds/portal_<id>_installation.ts`, yang memanggil `seedPortalInstallation` dari `@nocobase/app-plugin-multi-portal/server`:

```ts
// database/main/seeds/portal_inventory_installation.ts
import { defineSeed, type SeedDefinition } from '@nocobase/db';
import { seedPortalInstallation } from '@nocobase/app-plugin-multi-portal/server';
import manifest from '../../../package.json' with { type: 'json' };

const seed: SeedDefinition = defineSeed({
  name: 'portal_inventory_installation',
  async run(context) {
    await seedPortalInstallation(context, manifest, false);
  },
});

export default seed;
```

- **Inisialisasi satu kali yang idempoten**: `seedPortalInstallation(context, manifest, false)` membuat baris `portalInstallations` (`installed: false`) hanya jika belum ada dan tidak pernah menimpa status pemasangan atau pengaktifan yang sudah ada.
- **Jangan memodifikasinya untuk memaksa pemasangan saat startup**: Jangan pernah menyunting seed instalasi yang sudah dieksekusi untuk mereset portal atau memaksa pemasangan pada setiap restart. Host mandiri yang memasang portal lebih awal pada basis data baru harus mengaturnya melalui seed inisialisasi milik host (lihat [Siklus hidup dan host](../lifecycle-and-host.md)).
- **Pisahkan seed bisnis wajib dari data demo**: Seed bisnis hanya boleh berisi rekaman dasar yang stabil dan diperlukan agar portal dapat beroperasi, serta harus bersifat idempoten. Simpan rekaman demonstrasi atau contoh di alur inisialisasi demo eksplisit atau fixture pengujian, bukan di seed produksi tanpa syarat.

## Eksekusi basis data sepanjang siklus hidup portal dan kepemilikan tabel

### Semantik pemasangan, upgrade, dan pencopotan

Tugas basis data portal dieksekusi di bawah kunci siklus hidup Multi-portal dan mengikuti status pemasangan portal (lihat [Siklus hidup dan host](../lifecycle-and-host.md) untuk mesin enam status lengkap dan detail percobaan ulang):

| Fase siklus hidup | Perilaku eksekusi basis data |
| --- | --- |
| **Pasang (Install)** | Memverifikasi bahwa setiap portal prasyarat di `dependencies` telah terpasang, lalu menerapkan seluruh migrasi dan seed tertunda di setiap koneksi bernama yang dideklarasikan sebelum memanggil `start(onStop)` |
| **Upgrade** | Saat aplikasi dimulai ulang, menerapkan migrasi dan seed inkremental baru **hanya** untuk portal yang sudah berada dalam status `installed`; portal yang belum terpasang tidak pernah dipasang otomatis oleh pembaruan kode |
| **Copot (Uninstall)** | Menghentikan sumber daya runtime dan menyetel `installed: false`, sambil **mempertahankan seluruh data bisnis, rekaman konfigurasi, serta riwayat eksekusi migrasi dan seed** tanpa menghapus tabel atau melakukan rollback skema |
| **Kegagalan dan coba lagi** | Kegagalan tugas koneksi mana pun menandai portal sebagai `failed` (`errorStep: 'database'`) sambil mempertahankan riwayat tugas yang sudah selesai di setiap koneksi; perbaiki koneksi atau skrip lalu coba lagi melalui alur siklus hidup yang didukung |

> [!WARNING]
> Jangan pernah menyunting tabel internal `portal*` secara manual, menghapus baris riwayat tugas, atau menulis ulang checksum untuk melewati status gagal.

### Aturan pemilik tunggal untuk tabel bersama

Ketika beberapa portal berbagi satu basis data induk dan merujuk data master bersama (misalnya, portal Orders yang membaca data material milik portal Inventory), tegakkan kepemilikan skema secara ketat:

- **Satu pemilik untuk setiap tabel bersama**: Satu portal penyedia memiliki setiap tabel bersama beserta seluruh migrasinya. Portal konsumen tidak boleh menduplikasi migrasi skema atau mengimpor berkas internal privat milik penyedia.
- **Berkolaborasi melalui kontrak publik**: Portal konsumen mengakses data bersama melalui `ServiceToken` publik milik penyedia atau API HTTP terautentikasinya, serta mendeklarasikan ID portal prasyarat di `dependencies` di dalam `PortalProvider.register()` (bersamaan dengan dependensi paket npm di `package.json`); lihat [Ekstensi server](server.md) dan [Siklus hidup dan host](../lifecycle-and-host.md).
- **Berbagi basis data tidak pernah melewati otorisasi**: Meskipun dua portal berbagi satu koneksi bernama, setiap operasi baca dan tulis tetap wajib menegakkan izin pemanggil dan cakupan data melalui `c.var.authz.policy(...)` dan `repository.withPolicy(policy)`. Mendeklarasikan `dependencies` tidak pernah memberikan akses data.

Setelah mengimplementasikan migrasi dan persistensi, verifikasi migrasi up/down, alur buat-dan-baca, serta penolakan akses tanpa izin terhadap basis data pengujian nyata (lihat [Pengujian](../delivery/testing.md)).

## Dokumentasi terkait

- Akses tabel bersama lintas portal melalui `ServiceToken` dan `dependencies`: [Ekstensi server](server.md)
- Siklus hidup portal enam status, percobaan ulang, dan retensi data: [Siklus hidup dan host](../lifecycle-and-host.md)
- Uji migrasi portal, pengulangan seed, dan batas persistensi: [Pengujian](../delivery/testing.md)
- Pola migrasi skema umum dan pengujian `describeMigration()`: [Migrasi basis data](../../app/database/migrations.md)
