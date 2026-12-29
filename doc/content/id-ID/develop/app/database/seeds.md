---
title: Seed dan data sampel
metaDescription: "Tulis seed dasar wajib, seed sampel basis data, dan data sampel tingkat aplikasi sampleDataToken di NocoBase 3, konfigurasikan eksekusi otomatis, jalankan db apply dan db sample, serta tulis pengujian idempotensi."
---

Data awal mengisi aplikasi yang baru diinstal dengan kamus default, peran bawaan, dan konfigurasi sistem, atau memuat catatan sampel sesuai permintaan di lingkungan pengembangan dan demo. Data awal tidak bertanggung jawab membuat tabel, mengubah tabel, atau mengembangkan skema saat upgrade; tugas tersebut berada di [Migrasi basis data](migrations.md).

## Memilih antara seed dasar dan data sampel

NocoBase 3 menyediakan tiga mekanisme inisialisasi yang dipilih berdasarkan tujuan data dan apakah layanan bisnis dibutuhkan:

| Mekanisme | Lokasi penulisan | Waktu eksekusi | Kasus penggunaan yang sesuai |
| --- | --- | --- | --- |
| **Seed dasar wajib** | `database/<conn>/seeds/`, `defineSeed({ name, run })` | Berjalan otomatis bersama `db apply` atau saat startup aplikasi baik di produksi maupun pengembangan | Catatan default yang esensial bagi operasional normal sistem, seperti kamus status, kumpulan izin bawaan, dan pengaturan default tingkat sistem |
| **Seed sampel basis data** | `database/<conn>/seeds/`, `defineSeed({ name, sample: true, run })` | Dilewati secara default; hanya berjalan saat `app.sampleData` aktif atau saat menjalankan `pnpm nocobase db sample` | Catatan demo murni di lapisan data (pelanggan fiktif, pesanan, baris item) tanpa dependensi layanan bisnis |
| **Data sampel tingkat aplikasi** | Didaftarkan pada `sampleDataToken` di `register()` atau `boot()` milik Provider | Berjalan setelah semua Provider siap; juga dipicu oleh `app.sampleData` atau `pnpm nocobase db sample` | Data demo yang memerlukan pemanggilan layanan bisnis seperti manajemen pengguna, autentikasi, persetujuan, atau berkas |

> **Jangan menulis data demo yang bergantung pada layanan bisnis di dalam `defineSeed()`**
>
> `defineSeed()` dieksekusi pada tahap boot basis data awal saat Provider bisnis lapisan atas belum siap, dan `SeedContext.container` hanya mengekspos dua token infrastruktur (`idGeneratorToken` dan `secretsServiceToken`); melakukan resolve layanan bisnis apa pun langsung melempar galat. Selalu daftarkan akun demo dengan hash kata sandi, penetapan cakupan peran, atau data yang memerlukan orkestrasi bisnis melalui `sampleDataToken`, dan jangan pernah merangkai tabel autentikasi internal secara manual di dalam `defineSeed()` untuk memintas layanan.

## Menulis data awal dasar (`defineSeed`)

### Struktur direktori dan konvensi inti

Tempatkan seed basis data di direktori `database/<connection>/seeds/` untuk koneksi terkelola (`managed`) yang bersangkutan, dengan `main` sebagai koneksi default:

```text
database/
├── tsconfig.json
└── main/
    ├── migrations/
    ├── seeds/
    │   ├── 202612010002_default_order_statuses.ts
    │   └── 202612040001_sample_orders.ts
    └── collections/
```

Perhatikan empat konvensi inti berikut sebelum menulis seed:

- **Default export dan kecocokan nama persis**: Setiap berkas wajib menggunakan `export default defineSeed({ ... })`, nilai `name` harus persis sama dengan nama berkas tanpa ekstensinya, dan semua nilai `name` di aplikasi maupun seluruh plugin pada koneksi yang sama harus unik secara global. Jangan menaruh utilitas pembantu langsung di tingkat atas `seeds/`.
- **Migrasi terlebih dahulu, lalu urut berdasarkan nama**: Di dalam koneksi yang sama, seluruh migrasi tertunda selalu dieksekusi terlebih dahulu; seed yang dikontribusikan oleh aplikasi dan plugin kemudian digabungkan lalu dieksekusi dalam urutan leksikografis berdasarkan `name`, tanpa memandang urutan registrasi plugin.
- **Hanya tambah (append-only), tanpa rollback**: Seed yang telah dipublikasikan tidak boleh diedit langsung atau disisipkan di luar urutan, dan tidak tersedia mekanisme rollback maupun `down()`. Untuk menambah atau mengoreksi data default, tambahkan berkas seed baru dengan timestamp lebih baru.
- **Transaksi terisolasi per seed**: `transaction` bernilai default `'auto'`, menjalankan setiap seed di dalam transaksinya sendiri sehingga penulisan data dan catatan riwayat melakukan commit atau rollback bersama-sama. Seed yang gagal langsung membatalkan seed berikutnya, dan eksekusi ulang setelah perbaikan dilanjutkan dari titik kegagalan. Setel `transaction: false` secara eksplisit hanya untuk kasus khusus seperti penyisipan batch berpotongan besar (dalam hal ini Anda harus menjamin keamanan percobaan ulang sendiri).

### Menulis data idempoten yang dapat diulang

Jangan keliru menganggap "sistem melewati berkas yang sudah dieksekusi menggunakan `__nocobase_seeds`" sebagai logika penulisan yang idempoten. Meskipun tabel riwayat direset atau skrip diputar ulang, kode seed harus tetap aman dijalankan berulang kali.

Buat batasan unik pada kunci bisnis alami setiap tabel di dalam migrasi terlebih dahulu, lalu pilih strategi penulisan berdasarkan apakah administrator dapat mengubah catatan tersebut di UI kemudian:

- **Catatan default yang dapat diedit administrator kemudian** (seperti judul status atau kategori default): Periksa berdasarkan kunci bisnis sebelum menyisipkan dan lewati catatan yang sudah ada agar kustomisasi aktif tidak tertimpa.
- **Metadata bawaan yang ditegakkan sistem atau izin terkait**: Sinkronkan berdasarkan kunci bisnis unik menggunakan `repository.upsertOne()`.

Contoh sisipkan-jika-belum-ada (melewati catatan yang sudah ada):

```ts
import { defineSeed } from '@nocobase/db';

export default defineSeed({
  name: '202612010002_default_order_statuses',
  async run({ repository }) {
    const statuses = repository('orderStatuses');
    for (const values of [
      { code: 'draft', title: 'Draft' },
      { code: 'paid', title: 'Paid' },
      { code: 'cancelled', title: 'Cancelled' },
    ]) {
      if (await statuses.findOne({ filter: { code: values.code } })) continue;
      await statuses.createOne({ values });
    }
  },
});
```

Menyinkronkan catatan bawaan dan menulis relasi langsung dengan `upsertOne()` tanpa mengelola tabel penghubung secara manual:

```ts
import { defineSeed } from '@nocobase/db';

export default defineSeed({
  name: '202612030001_default_roles',
  async run({ repository }) {
    await repository('roles').upsertOne({
      filter: { key: 'member' },
      create: {
        key: 'member',
        title: 'Member',
        permissions: {
          connect: [{ key: 'orders:read' }, { key: 'orders:comment' }],
        },
      },
      update: { title: 'Member' },
    });
  },
});
```

Data yang ditulis melalui `context.repository()` tidak memancarkan [Event perubahan data](events.md), sehingga mencegah hasil inisialisasi terpengaruh efek samping listener bisnis yang belum dijalankan atau bersifat opsional.

### Kapabilitas dan batasan `SeedContext`

Satu-satunya properti opsional pada `defineSeed()` adalah `sample` (default `false`) dan `transaction` (default `'auto'`, menerima `true`, `false`, atau `'auto'`). `SeedContext` yang diteruskan ke `run(context)` menyediakan kapabilitas berikut:

| Properti | Deskripsi |
| --- | --- |
| `repository(name)` | Default yang disarankan. Terikat ke koneksi atau transaksi saat ini; otomatis menangani pengodean/pendekodean field, timestamp, dan penulisan relasi tanpa memancarkan event perubahan data |
| `query` | Kueri dan penulisan tingkat baris berlevel rendah; gunakan hanya saat mengoperasikan tabel fisik tanpa Collection terdaftar |
| `connection` | Info koneksi terbatas (`name`, `driver`, `dialect`, `capabilities`, `client()`, `notifySchemaChange()`); tidak mengekspos `collections` |
| `config` | Cuplikan konfigurasi aplikasi hanya-baca yang dapat diakses melalui `config.get(key)` |
| `container` | Hanya mengizinkan `idGeneratorToken` (untuk menghasilkan primary key Snowflake secara eksplisit) dan `secretsServiceToken`; melakukan resolve `databaseManagerToken` atau layanan bisnis apa pun langsung melempar galat |

`SeedContext` sengaja tidak menyertakan `builder`. Jika tabel, kolom, atau batasan unik target belum ada, tulis [Migrasi basis data](migrations.md) terlebih dahulu.

## Menulis data sampel opsional

### Seed sampel basis data (`sample: true`)

Tempatkan catatan fiktif yang tidak membutuhkan layanan bisnis (pesanan, pelanggan, tiket, dan sebagainya) di direktori `database/<connection>/seeds/` yang sama dan tambahkan `sample: true`:

```ts
import { defineSeed } from '@nocobase/db';

export default defineSeed({
  name: '202612040001_sample_orders',
  sample: true,
  async run({ repository }) {
    const orders = repository('orders');
    if (await orders.findOne({ filter: { orderNo: 'SO-DEMO-001' } })) return;

    await orders.createOne({
      values: {
        orderNo: 'SO-DEMO-001',
        amount: '199.00',
        currency: 'USD',
        status: 'draft',
        paid: false,
        createdAt: new Date(),
      },
    });
  },
});
```

### Data sampel tingkat aplikasi (`sampleDataToken`)

Ketika Anda perlu membuat akun demo, menetapkan cakupan peran, atau memanggil layanan bisnis dari plugin lain, lakukan resolve `sampleDataToken` dari `@nocobase/app-server/sample-data` lalu daftarkan tugas selama fase `register()` atau `boot()` milik `ServiceProvider`:

```ts
import type { Application } from '@nocobase/app-server/application';
import { sampleDataToken } from '@nocobase/app-server/sample-data';
import { userManagementServiceToken } from '@nocobase/app-plugin-users/server';
import { ServiceProvider } from '@nocobase/service-provider';

export class SalesSampleDataProvider extends ServiceProvider<Application> {
  public override readonly name = 'sales-sample-data';

  public override async boot(): Promise<void> {
    const { container } = this.app;
    const sampleData = container.resolve(sampleDataToken);

    sampleData.register({
      name: 'sales/demo-users',
      packageName: 'my-app',
      run: async () => {
        const users = container.resolve(userManagementServiceToken);
        const existing = await users.list({ search: 'alice@example.com' });
        if (existing.items.some((u) => u.email === 'alice@example.com')) {
          return;
        }

        await users.create({
          name: 'Alice Chen',
          username: 'alice',
          email: 'alice@example.com',
          password: 'demo12345',
          roleScopes: { app: ['sales-engineer'] },
        });
      },
    });
  }
}
```

> `sampleData.register()` melarang nama duplikat di dalam aplikasi; sertakan prefiks modul atau paket pada `name` (seperti `sales/demo-users`).

### Perilaku utama dan catatan penting untuk data sampel

- **Nonaktif secara default tanpa menulis riwayat**: `app.sampleData` nonaktif secara default, sehingga baik tugas `sample: true` maupun `sampleDataToken` dilewati tanpa menulis catatan ke `__nocobase_seeds`. Mengaktifkan sakelar tersebut kemudian atau menjalankan `pnpm nocobase db sample` akan menjalankannya secara otomatis.
- **Waktu eksekusi dan deduplikasi**: Tugas sampel tingkat aplikasi berjalan setelah seluruh Provider menyelesaikan `ready()`, saat seluruh seed dasar wajib (termasuk peran dan kumpulan izin) serta layanan bisnis sudah siap. Setelah berhasil, setiap entri dicatat di tabel `__nocobase_seeds` koneksi default sebagai `sample-data:<name>` dan otomatis dilewati pada startup berikutnya.
- **Kegagalan terisolasi per entri**: Tugas sampel tingkat aplikasi dijalankan satu per satu secara terisolasi; jika satu entri melempar galat, sistem hanya mencatat galat dan tidak menulis baris riwayat tanpa membatalkan startup aplikasi maupun memblokir tugas lain. Coba ulang dengan `pnpm nocobase db sample` setelah perbaikan.
- **Perhatikan prasyarat `seeds.autoRun` pada koneksi default**: Sistem mengikat buku besar riwayat untuk `sampleDataToken` hanya ketika koneksi default mengizinkan eksekusi seed otomatis (`seeds.autoRun: true`, nilai default). Menyetel `database.connections.main.seeds.autoRun` ke `false` mencegah tugas sampel tingkat aplikasi berjalan baik saat startup maupun selama `db sample`.

## Perintah CLI dan konfigurasi

### Perintah CLI umum

```bash
# Pratinjau dan eksekusi migrasi serta seed wajib (data sampel tidak berjalan secara default)
pnpm nocobase db apply --connection main --dry-run
pnpm nocobase db apply --connection main

# Jalankan server pengembangan dan muat semua data sampel tertunda sekaligus (baik sample: true maupun sampleDataToken)
APP_SAMPLE_DATA=true pnpm dev

# Jalankan secara retroaktif semua data sampel tertunda pada basis data pengembangan yang sudah ada (khusus lingkungan pengembangan sumber)
pnpm nocobase db sample
pnpm nocobase db sample --all

# Selaraskan checksum riwayat saat penyimpangan hanya disebabkan oleh pemformatan atau komentar (tanpa menjalankan ulang kode)
pnpm nocobase db repair --dry-run
pnpm nocobase db repair
```

Cara setiap perintah basis data menangani seed dan data sampel:

| Perintah | Perilaku untuk seed wajib dan data sampel |
| --- | --- |
| `pnpm nocobase db apply` | Menjalankan seed wajib tertunda setelah migrasi pada setiap koneksi yang dipilih (mendukung `--dry-run`). Melewati `sample: true` secara default; dengan `APP_SAMPLE_DATA=true`, turut menjalankan seed basis data `sample: true`, tetapi tidak memulai aplikasi maupun menjalankan `sampleDataToken` |
| `pnpm nocobase db sample` | **Khusus lingkungan pengembangan sumber** (menjalankannya di dalam direktori deployment build `dist/` gagal dengan `DEVELOPMENT_ONLY`). Mengabaikan `app.sampleData`, melewati seed wajib reguler, menjalankan seed basis data `sample: true` tertunda pada koneksi terpilih, lalu menginisialisasi aplikasi di latar belakang (tanpa mendengarkan port HTTP) untuk menjalankan tugas `sampleDataToken`; mendukung `--connection <name>` dan `--all` |
| `pnpm nocobase db rollback` / `redo` | `rollback` tidak melakukan rollback maupun menjalankan ulang seed; `redo` menjalankan ulang migrasi lalu mengeksekusi seed tertunda yang belum tercatat |
| `pnpm nocobase db repair` | Menyelaraskan checksum riwayat berkas seed yang sudah dieksekusi dengan berkas sumber saat ini tanpa mengeksekusi ulang kode; tidak memengaruhi baris riwayat yang ditulis oleh `sampleDataToken` |
| `pnpm nocobase db reset` | Menghapus struktur tabel terkelola (termasuk `__nocobase_seeds`) lalu menjalankan ulang seluruh migrasi dan seed wajib; juga menjalankan seed `sample: true` jika `app.sampleData` aktif |
| `pnpm nocobase db unlock` | Memeriksa dan melepaskan baik kunci migrasi maupun kunci seed pada koneksi terpilih (memerlukan `--force` untuk kunci aktif) |

### Konfigurasi aplikasi

Konfigurasikan seed per koneksi di bawah `database.connections.<name>.seeds` dalam `config.yml` (atau `server/config/database.ts`), dan kendalikan sakelar data sampel melalui `app.sampleData` atau variabel lingkungan `APP_SAMPLE_DATA=true` (selalu jaga tetap nonaktif di produksi):

```yaml
# config.yml
app:
  # Aktifkan hanya di lingkungan pengembangan atau demo; selalu nonaktifkan di produksi
  sampleData: false

database:
  connections:
    main:
      seeds:
        autoRun: true
        onChecksumMismatch: error
    analytics:
      seeds:
        autoRun: false
        tableName: __analytics_seeds
        lockTableName: __analytics_seed_lock
```

Opsi konfigurasi umum:

| Opsi | Default | Deskripsi |
| --- | --- | --- |
| `autoRun` | `true` untuk koneksi default, `false` untuk lainnya | Apakah seed dijalankan otomatis untuk koneksi ini saat startup |
| `directory` | `database/<connection>/seeds` | Path direktori seed kustom (diselesaikan relatif terhadap root aplikasi); saling mengecualikan dengan `sources` |
| `sources` | Tidak disetel | Mendeklarasikan beberapa sumber seed secara eksplisit; saling mengecualikan dengan `directory` |
| `onChecksumMismatch` | `'warn'` | Kebijakan saat checksum sumber seed yang telah dieksekusi berubah (`'warn'` atau `'error'`) |
| `tableName` | `'__nocobase_seeds'` | Nama tabel riwayat seed kustom |
| `lockTableName` | `'__nocobase_seed_lock'` | Nama tabel kunci konkurensi seed kustom |
| `packageName` | `name` di `package.json` aplikasi | Nama paket sumber yang dicatat di tabel riwayat |
| `extensions` | `['.js', '.mjs', '.cjs', '.ts']` | Ekstensi berkas yang diizinkan untuk dimuat |

> Berbeda dengan migrasi, seed mengizinkan catatan riwayat dari plugin yang sedang dinonaktifkan tetap tersimpan di tabel riwayat (sehingga memudahkan mengaktifkan dan menonaktifkan plugin), karena itu tidak ada opsi `onMissingSource`. Namun, jika `directory` atau `sources` dikonfigurasi secara eksplisit dan direktori target tidak ada, perencanaan startup akan langsung gagal.

## Mekanisme eksekusi internal dan pengujian

### Tabel riwayat, checksum, dan kunci konkurensi

- **Tabel riwayat khusus**: Seed secara default mencatat nama paket sumber, nama, checksum, dan waktu eksekusi di `__nocobase_seeds`; berkas seed mencatat nama berkas tanpa ekstensi, sedangkan tugas sampel tingkat aplikasi mencatat `sample-data:<name>`. Karena seed tidak mendukung rollback batch, tidak ada konsep `batch` seperti pada migrasi.
- **Checksum dan kunci konkurensi**: Verifikasi artefak `.manifest.json` untuk berkas seed, penanganan `onChecksumMismatch`, `db repair`, serta perlindungan re-entry konkuren melalui `__nocobase_seed_lock` semuanya bekerja identik dengan [Migrasi basis data](migrations.md).
- **API terprogram**: Di dalam skrip kustom atau pengujian, gunakan `database.createSeeder(options)` (atau `createSeeder()`) untuk memanggil `run()`, `runSamples()`, `history()`, `repair()`, `lock()`, dan `unlock()`, atau panggil `validateSeeds()` untuk memvalidasi ekspor dan penamaan seed secara statis tanpa terhubung ke basis data.

### Menulis pengujian

Gunakan `createDatabaseTest()` dari `@nocobase/app-testing/server` untuk memverifikasi empat properti inti: validitas berkas statis, pelompatan `sample: true` secara default, idempotensi penulisan sejati tanpa menimpa editan pengguna saat diputar ulang dengan tabel riwayat baru, serta eksekusi `runSamples()` sesuai permintaan:

```ts
import path from 'node:path';
import { createDatabaseTest } from '@nocobase/app-testing/server';
import { validateSeeds } from '@nocobase/db';
import { describe, expect } from 'vitest';

const migrationsDir = path.resolve('database/main/migrations');
const seedsDir = path.resolve('database/main/seeds');

const test = createDatabaseTest({
  migrations: [{ packageName: 'my-app', directory: migrationsDir }],
});

describe('order seeds', () => {
  test('validates seed files statically', async () => {
    const loaded = await validateSeeds({
      directory: seedsDir,
      packageName: 'my-app',
    });
    expect(loaded.length).toBeGreaterThan(0);
  });

  test('writes defaults once and stays idempotent without history', async ({
    database,
    connection,
  }) => {
    const seeder = database.createSeeder({
      directory: seedsDir,
      packageName: 'my-app',
      sample: { enabled: false },
    });

    // 1. Eksekusi pertama: hanya menjalankan seed wajib dan melewati sample: true
    const first = await seeder.run();
    expect(first.executed).toContain('202612010002_default_order_statuses');
    expect(first.skippedSamples).toContain('202612040001_sample_orders');

    // Simulasikan administrator mengedit judul status di UI
    await connection
      .repository('orderStatuses')
      .updateOne({ filter: { code: 'draft' }, values: { title: 'Dalam draf' } });

    // 2. Putar ulang dengan tabel riwayat baru: memastikan logika penulisan idempoten dan mempertahankan editan kustom
    const replay = database.createSeeder({
      directory: seedsDir,
      packageName: 'my-app',
      tableName: '__seed_replay_check',
      sample: { enabled: false },
    });
    await replay.run();

    const draft = await connection
      .repository('orderStatuses')
      .findOne({ filter: { code: 'draft' } });
    expect(draft?.title).toBe('Dalam draf');

    // 3. Jalankan seed sampel sesuai permintaan
    const samples = await seeder.runSamples();
    expect(samples.executed).toContain('202612040001_sample_orders');
  });
});
```

Untuk menguji tugas `sampleDataToken` yang bergantung pada layanan bisnis secara ujung-ke-ujung (end-to-end), gunakan `createAppTest({ createServer, config: { app: { sampleData: true } } })` dari `@nocobase/app-testing/server` guna menjalankan aplikasi uji terisolasi, lalu lakukan asersi baik terhadap catatan bisnis melalui layanan maupun baris riwayat `sample-data:<name>` melalui `seeder.history()`.

Jalankan rangkaian pengujian yang sama terhadap basis data berbeda dengan mengganti `NOCOBASE_TEST_DB_DIALECT=postgres pnpm test ...`. Untuk utilitas pengujian lainnya, lihat [Pengujian](../testing.md).

## Dokumentasi terkait

- Kelola perubahan skema, checksum, dan kunci migrasi: [Migrasi basis data](migrations.md)
- Definisikan collection logis, field, dan relasi untuk skrip seed: [Collection dan field](collections.md)
- Lakukan pembacaan dan penulisan idempoten melalui API Repository: [Membaca dan menulis dengan Repository](repositories.md)
- Lingkungan uji terisolasi dan struktur pengujian aplikasi: [Pengujian](../testing.md)
