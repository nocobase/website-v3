---
title: Migrasi basis data
metaDescription: "Tulis dan jalankan migrasi basis data di NocoBase 3: struktur direktori dan defineMigration, perubahan skema yang aman serta backfill data historis, operasi CLI dan konfigurasi, checksum dan kunci konkurensi, serta pengujian siklus tertutup up/down."
---

Di NocoBase 3, **Migrasi** menangani evolusi skema yang persisten dan pengisian balik (backfill) data historis saat upgrade. Setiap perubahan skema berkorespondensi dengan satu berkas migrasi yang tidak dapat diubah (immutable), dieksekusi sesuai urutan nama, dan dicatat di tabel riwayat.

Sebelum memulai, tinjau panduan terkait berdasarkan tanggung jawabnya:

- Sintaks deklarasi lengkap untuk field, indeks, batasan, relasi, dan view: [Collection dan field](collections.md).
- Catatan default saat instalasi dan data demo pengembangan: [Seed dan data sampel](seeds.md).
- Query builder tingkat rendah yang digunakan untuk backfill batch di dalam migrasi: [Kueri tingkat rendah dengan Query](query.md).
- Pengaturan multi-koneksi dan basis data eksternal hanya-baca: [Menghubungkan basis data eksternal](external-databases.md).

## Menulis migrasi pertama Anda

### Struktur direktori dan konvensi inti

Migrasi aplikasi disusun dalam direktori per koneksi untuk koneksi basis data terkelola (`managed`), dengan `main` sebagai koneksi default:

```text
database/
├── tsconfig.json
└── main/
    ├── migrations/
    │   ├── 202612010001_create_order_statuses.ts
    │   └── 202612050001_add_order_status_description.ts
    ├── seeds/
    └── collections/  # Cache Collection yang dihasilkan otomatis setelah migrasi (sudah ada di .gitignore)
```

> Nama direktori harus cocok dengan nama koneksi terkelola yang dikonfigurasi di `server/config/database.ts`; membuat direktori tidak otomatis mendaftarkan koneksi. Koneksi eksternal bertanda `schemaManagement: 'external'` tidak mengizinkan eksekusi migrasi (`--all` melewatinya secara otomatis). Pertahankan `database/tsconfig.json` bawaan templat agar berkas migrasi tetap tercakup dalam pemeriksaan tipe.

Perhatikan empat konvensi inti berikut saat menulis migrasi:

- **Default export dan kecocokan nama persis**: Setiap berkas wajib menggunakan `export default defineMigration({ ... })`. Nilai `name` harus persis sama dengan nama berkas tanpa ekstensinya, dan semua nilai `name` di aplikasi maupun seluruh plugin pada koneksi yang sama harus unik secara global. Jangan menaruh utilitas pembantu langsung di tingkat atas `migrations/`.
- **Urutan global berdasarkan nama**: Migrasi dari aplikasi dan semua plugin aktif pada koneksi yang sama digabungkan lalu dijalankan dalam urutan leksikografis berdasarkan `name`, **tanpa memandang urutan registrasi plugin**. Gunakan prefiks timestamp dengan panjang tetap (seperti `202612010001_<slug>`) untuk menjamin urutan yang deterministik.
- **Tepat satu antara `down` atau `irreversible: true`**: Setiap migrasi harus menyediakan fungsi rollback `down(context)` atau mendeklarasikan `irreversible: true` secara eksplisit; Anda tidak boleh menghilangkan keduanya atau menyetel keduanya secara bersamaan.
- **Berkas yang sudah dieksekusi bersifat immutable**: Setelah sebuah migrasi digabungkan ke branch utama atau dijalankan di lingkungan bersama, jangan mengedit logikanya secara langsung dan jangan menyisipkan timestamp yang lebih awal di luar urutan; selalu tambahkan migrasi baru dengan timestamp lebih baru untuk perubahan berikutnya.

### `defineMigration()` dan opsinya

```ts
import { defineMigration } from '@nocobase/db';

export default defineMigration({
  name: '202612010001_create_order_statuses',
  async up({ builder }) {
    await builder.createCollection('orderStatuses', (collection) => {
      collection.string('code', { length: 32 }).primary().notNull();
      collection.string('title', { length: 100 }).notNull();
    });
  },
  async down({ builder }) {
    await builder.dropCollection('orderStatuses');
  },
});
```

Seluruh opsi yang didukung oleh `defineMigration()`:

| Opsi | Wajib | Deskripsi |
| --- | --- | --- |
| `name` | Ya | Pengenal unik migrasi; harus persis sama dengan nama berkas tanpa ekstensinya |
| `up` | Ya | Logika upgrade maju dengan tanda tangan `(ctx: MigrationContext) => Promise<void>` |
| `down` | Salah satu antara `down` atau `irreversible` | Logika rollback; ketika `down` dideklarasikan, `irreversible: true` tidak boleh disetel |
| `irreversible` | Salah satu antara `down` atau `irreversible` | Setel ke `true` dan hilangkan `down` untuk penghapusan atau restrukturisasi data yang tidak dapat dibalik; melakukan rollback pada batch yang memuat migrasi ini akan gagal dan memblokir eksekusi |
| `transaction` | Tidak (default `'auto'`) | Menerima `true`, `false`, atau `'auto'`; setel secara eksplisit ke `false` saat menjalankan pernyataan DDL yang dilarang basis data di dalam transaksi |
| `shouldRun` | Tidak | Pemeriksaan prakondisi hanya-baca untuk migrasi tertunda; mengembalikan `false` akan melewati eksekusi tanpa menulis ke tabel riwayat |

### Kapabilitas dan batasan `MigrationContext`

`MigrationContext` yang diteruskan ke `up()`, `down()`, dan `shouldRun()` menyediakan kapabilitas terbatas berikut:

| Properti | Deskripsi |
| --- | --- |
| `builder` | Satu-satunya titik masuk untuk semua pembuatan tabel, perubahan struktur, penghapusan kolom, indeks, batasan, relasi, dan view |
| `query` | Titik masuk default untuk backfill data historis dan transformasi batch; mengikuti aturan penamaan koneksi tanpa terikat pada perubahan Collection di masa depan |
| `repository(name)` | Repository yang terikat ke koneksi migrasi saat ini; tidak memancarkan event perubahan data. Gunakan seperlunya di `up()` hanya ketika `query` tidak dapat mengekspresikan penulisan tersebut, dan jangan mengandalkannya di `down()` |
| `connection` | Objek koneksi terbatas (`name`, `driver`, `dialect`, `capabilities`, `client()`, `notifySchemaChange()`); tidak mengekspos `collections` |
| `config` | Cuplikan konfigurasi aplikasi hanya-baca yang dapat diakses melalui `config.get(key)` |
| `container` | Resolver layanan terbatas yang **hanya mengizinkan dua token infrastruktur**: `idGeneratorToken` (pembuatan primary key terdistribusi) dan `secretsServiceToken` (pembungkusan ulang ciphertext); melakukan resolve `databaseManagerToken` atau layanan bisnis apa pun langsung melempar galat |

## Pola umum perubahan skema dan backfill

### Menambah, mengubah, dan menghapus kolom serta indeks

Untuk menambahkan field atau indeks pada iterasi berikutnya, buat migrasi baru lalu panggil `builder.alterCollection()`:

```ts
import { defineMigration } from '@nocobase/db';

export default defineMigration({
  name: '202612050001_add_order_status_description',
  async up({ builder }) {
    await builder.alterCollection('orderStatuses', (collection) => {
      collection.text('description').nullable();
      collection.integer('sortOrder').notNull().defaultTo(0);
      collection.index(['sortOrder'], { name: 'idx_order_statuses_sort' });
    });
  },
  async down({ builder }) {
    await builder.alterCollection('orderStatuses', (collection) => {
      collection.dropIndex('idx_order_statuses_sort');
      collection.dropFields('description', 'sortOrder');
    });
  },
});
```

### Menambahkan kolom non-null, backfill data, dan mengganti nama field

Saat menambahkan kolom wajib (`notNull()`) ke tabel yang sudah memiliki baris data, jangan pernah menambahkan kolom non-null tanpa nilai default secara langsung, dan **jangan** memanggil `collection.string(...)` lagi setelah backfill (tindakan itu menghasilkan `ADD COLUMN` lagi dan gagal dengan galat kolom duplikat).

Ikuti pola standar tiga langkah: **tambahkan kolom sebagai nullable terlebih dahulu, lakukan backfill pada baris yang ada dengan `query`, lalu panggil `builder.alterField()` untuk memperketatnya menjadi non-null dengan nilai default**:

```ts
import { defineMigration } from '@nocobase/db';

export default defineMigration({
  name: '202612060001_add_order_currency',
  async up({ builder, query }) {
    // 1. Tambahkan field sebagai kolom nullable terlebih dahulu
    await builder.alterCollection('orders', (collection) => {
      collection.string('currency', { length: 16 }).nullable();
    });

    // 2. Isi balik (backfill) nilai default untuk baris yang sudah ada
    await query
      .updateTable('orders')
      .set({ currency: 'USD' })
      .where('currency', 'is', null)
      .execute();

    // 3. Ubah menjadi non-null dan tetapkan nilai default dengan alterField (jangan panggil collection.string lagi)
    await builder.alterField('orders', 'currency', {
      type: 'string',
      length: 16,
      nullable: false,
      defaultValue: 'USD',
    });
  },
  async down({ builder }) {
    await builder.dropField('orders', 'currency');
  },
});
```

- **Mengganti nama field**: `CollectionBuilder` tidak memiliki metode `renameField` tersendiri. Untuk mengganti nama kolom sambil mempertahankan data historis, ikuti pola yang sama: tambahkan kolom target nullable, salin nilai dari kolom lama ke kolom baru, perketat menjadi non-null dengan `alterField()` jika perlu, lalu hapus kolom lama dengan `dropField()` (pembaruan seluruh tabel tanpa klausa `where` harus merantaikan `.allowAllRows()` secara eksplisit pada `query.updateTable()`). Untuk penggabungan data atau penghapusan kolom yang tidak dapat dibalik, setel `irreversible: true` dan hilangkan `down()`.
- **Menghasilkan primary key terdistribusi**: Jika backfill memerlukan ID Snowflake, peroleh generator dari `container.resolve(idGeneratorToken)` (diimpor dari `@nocobase/app-server/id-generator`).

### Memilih antara `query` dan `repository()`

| Dimensi | `query` (default yang disarankan) | `repository(name)` (gunakan sesuai kebutuhan) |
| --- | --- | --- |
| Stabilitas jangka panjang | Hanya bergantung pada aturan penamaan koneksi, bukan pada definisi Collection di masa depan, sehingga jalur upgrade tetap tangguh | Menyelesaikan field dan relasi dari definisi Collection saat runtime; perubahan skema di masa depan dapat menyimpang dari asumsi migrasi lama |
| Paling cocok untuk | Backfill data historis, konversi nilai status, pembersihan batch, dan pembaruan lintas tabel | Pengodean/pendekodean nilai lintas basis data (seperti `json`, `boolean`, dan tanggal/waktu) atau penulisan relasi |
| Penggunaan di `down()` | Diizinkan | **Tidak disarankan** (saat rollback, definisi Collection saat ini sering kali tidak lagi sesuai dengan kondisi historis) |
| Event perubahan data | Tidak memancarkan | **Juga tidak memancarkan** (listener bisnis mungkin belum dijalankan selama migrasi; lihat [Event perubahan data](events.md)) |

### DDL non-transaksional dan pelompatan bersyarat (`shouldRun`)

Beberapa basis data menerapkan pembatasan khusus untuk DDL di dalam transaksi:

- **Pernyataan yang dilarang PostgreSQL di dalam transaksi**: Misalnya, `CREATE INDEX CONCURRENTLY` dan `ALTER TYPE ... ADD VALUE` harus mendeklarasikan `transaction: false`.
- **Commit implisit di MySQL dan Oracle**: Kedua basis data tersebut secara implisit melakukan commit atas transaksi aktif pada sebagian besar pernyataan DDL; meskipun transaksi diaktifkan, DDL sebelumnya tidak dapat di-rollback jika langkah berikutnya gagal.

Saat menulis migrasi `transaction: false` atau DDL multi-langkah, kombinasikan `IF NOT EXISTS` atau pemeriksaan kondisi melalui `builder.getCollection()` agar eksekusi ulang setelah gangguan tetap aman:

```ts
import { defineMigration } from '@nocobase/db';

export default defineMigration({
  name: '202612090001_create_orders_status_index_concurrently',
  transaction: false,
  async up({ connection }) {
    if (connection.dialect !== 'postgres') return;
    const knex = await connection.client<import('knex').Knex>();
    await knex.raw(
      'CREATE INDEX CONCURRENTLY IF NOT EXISTS idx_orders_status_created ON orders (status, created_at)',
    );
  },
  async down({ connection }) {
    if (connection.dialect !== 'postgres') return;
    const knex = await connection.client<import('knex').Knex>();
    await knex.raw(
      'DROP INDEX CONCURRENTLY IF EXISTS idx_orders_status_created',
    );
  },
});
```

Jika suatu migrasi hanya boleh berjalan ketika kondisi tertentu terpenuhi, deklarasikan `shouldRun(context)`:

- Dievaluasi hanya untuk migrasi tertunda sebelum transaksi `up` dimulai; wajib mengembalikan `boolean` secara ketat dan hanya melakukan pemeriksaan baca-saja (jangan menulis tabel atau mengubah skema).
- Mengembalikan `false` akan melewati migrasi **tanpa menulis ke tabel riwayat maupun menaikkan nomor batch**, sehingga migrasi akan dievaluasi ulang pada eksekusi berikutnya.
- `--dry-run` tidak mengeksekusi `shouldRun()` (sehingga migrasi tetap tampil di daftar tertunda), dan `rollback` juga mengabaikan `shouldRun()`.

## Perintah CLI dan konfigurasi

### Perintah CLI umum

```bash
# 1. Validasi konfigurasi dan pratinjau tugas tertunda sebelum rilis (--dry-run bersifat sepenuhnya hanya-baca: tanpa kunci, tanpa pembuatan tabel)
pnpm nocobase config check
pnpm nocobase db apply --connection main --dry-run

# 2. Terapkan migrasi tertunda dan seed wajib pada koneksi default atau seluruh koneksi terkelola
pnpm nocobase db apply
pnpm nocobase db apply --all

# 3. Verifikasi bahwa cache Collection yang dihasilkan lokal cocok dengan basis data
pnpm nocobase collections generate --connection main --check
pnpm nocobase collections doctor --connection main
```

Seluruh perintah operasional basis data (`--connection <name>` dan `--all` saling mengecualikan):

| Perintah | Kegunaan | Flag umum |
| --- | --- | --- |
| `pnpm nocobase db apply` | Menjalankan migrasi tertunda dan seed wajib secara berurutan; memvalidasi dependensi driver untuk koneksi yang dikonfigurasi terlebih dahulu | `--connection <name>`, `--all`, `--dry-run`, `--no-collections` |
| `pnpm nocobase db rollback` | Melakukan rollback semua migrasi pada **batch terbaru**, mengeksekusi `down()` dalam urutan terbalik (tidak ada flag `--steps`) | `--connection <name>`, `--all`, `--dry-run`, `--force` |
| `pnpm nocobase db redo` | Melakukan rollback batch migrasi terbaru, lalu menjalankan ulang migrasi dan seed yang tertunda | `--connection <name>`, `--all`, `--dry-run`, `--force` |
| `pnpm nocobase db repair` | Menyelaraskan checksum riwayat migrasi dan seed yang menyimpang agar cocok dengan berkas sumber saat ini **tanpa mengeksekusi kode migrasi atau mengubah skema** | `--connection <name>`, `--all`, `--dry-run`, `--force` |
| `pnpm nocobase db reset` | Menghapus seluruh objek skema terkelola (termasuk tabel riwayat) pada koneksi terkelola yang dipilih, lalu menjalankan ulang seluruh migrasi dan seed dari basis data kosong | `--connection <name>`, `--all`, `--dry-run`, `--force` |
| `pnpm nocobase db unlock` | Memeriksa dan melepaskan kunci migrasi serta kunci seed; melepaskan kunci kedaluwarsa secara default, dan `--force` melepaskan paksa kunci yang masih aktif | `--connection <name>`, `--all`, `--force` |

> Di terminal interaktif, `rollback`, `redo`, `repair`, dan `reset` menampilkan daftar koneksi dan migrasi yang terdampak lalu meminta konfirmasi; di lingkungan non-interaktif seperti CI, menghilangkan `--force` langsung menolak eksekusi guna mencegah perubahan yang tidak disengaja.

### Penanganan penyimpangan checksum dan batasan rollback

Ketika berkas sumber dari migrasi yang sudah dieksekusi berubah, eksekusi migrasi berikutnya akan melaporkan penyimpangan checksum. Pilih perintah yang tepat sesuai skenario:

| Skenario | Tindakan yang disarankan | Dampak sebenarnya |
| --- | --- | --- |
| Hanya pemformatan kode, komentar, atau impor tipe yang berubah, dengan **nol perubahan pada semantik skema maupun data** | `pnpm nocobase db repair` | Periksa daftarnya dengan `--dry-run` terlebih dahulu, lalu selaraskan checksum riwayat dengan hash sumber saat ini tanpa menjalankan `up()` maupun `down()` |
| Merevisi logika batch migrasi terbaru pada **branch pengembangan yang belum digabungkan** dan perlu menjalankannya ulang | `pnpm nocobase db redo` | Melakukan rollback batch terbaru terlebih dahulu, lalu menjalankan ulang migrasi dan seed yang tertunda (seed yang sudah tercatat tidak dijalankan ulang) |
| Migrasi **sudah digabungkan ke branch utama atau dijalankan di lingkungan bersama/produksi**, dan diperlukan perubahan lanjutan | Tambahkan berkas migrasi baru + `pnpm nocobase db apply` | Menjaga migrasi historis tetap immutable dan berkembang maju melalui migrasi baru |

Perhatikan dua batasan berikut saat menggunakan perintah rollback dan reset:

- **`db rollback` melakukan rollback satu batch utuh sekaligus**: Semua migrasi yang dieksekusi dalam satu panggilan `apply` (termasuk migrasi aplikasi maupun plugin di batch tersebut) berbagi satu nomor `batch` dan menjalankan `down()` bersama dalam urutan terbalik. Jika ada migrasi mana pun dalam batch yang kehilangan sumbernya, menyetel `irreversible: true`, atau tidak memiliki `down()`, seluruh rollback dibatalkan sebelum `down()` mana pun dieksekusi. Rollback tidak menjalankan ulang seed.
- **`db reset` hanya untuk pengembangan dan pengujian**: Perintah ini menghapus objek skema terkelola secara langsung tanpa memanggil `down()`. Dengan `--all`, jika koneksi berikutnya gagal, koneksi yang sebelumnya sudah direset tidak akan di-rollback.

### Konfigurasi aplikasi dan praktik rilis dev/produksi

Konfigurasikan migrasi per koneksi di bawah `database.connections.<name>.migrations` dalam `config.yml` (atau `server/config/database.ts`):

```yaml
# config.yml
database:
  connections:
    main:
      migrations:
        # Nonaktifkan auto-run startup saat rilis produksi multi-replika menjalankan db apply secara eksplisit di pipeline
        autoRun: false
        onChecksumMismatch: error
        onMissingSource: warn
    analytics:
      migrations:
        # Koneksi terkelola non-default bernilai default false; aktifkan sesuai kebutuhan
        autoRun: true
        tableName: __analytics_migrations
        lockTableName: __analytics_migration_lock
```

Opsi konfigurasi umum:

| Opsi | Default | Deskripsi |
| --- | --- | --- |
| `autoRun` | `true` untuk koneksi default, `false` untuk lainnya | Apakah migrasi dijalankan otomatis untuk koneksi ini saat startup |
| `directory` | `database/<connection>/migrations` | Path direktori migrasi kustom (diselesaikan relatif terhadap root aplikasi); saling mengecualikan dengan `sources` |
| `sources` | Tidak disetel | Mendeklarasikan beberapa sumber migrasi secara eksplisit; saling mengecualikan dengan `directory` |
| `onChecksumMismatch` | `'warn'` | Kebijakan saat checksum sumber migrasi yang telah dieksekusi berubah (`'warn'` atau `'error'`) |
| `onMissingSource` | `'warn'` | Kebijakan saat migrasi yang telah dieksekusi milik paket yang berpartisipasi kehilangan berkas sumbernya (`'warn'` atau `'error'`) |
| `tableName` | `'__nocobase_migrations'` | Nama tabel riwayat migrasi kustom |
| `lockTableName` | `'__nocobase_migration_lock'` | Nama tabel kunci konkurensi migrasi kustom |
| `packageName` | `name` di `package.json` aplikasi | Nama paket sumber yang dicatat di tabel riwayat |
| `extensions` | `['.js', '.mjs', '.cjs', '.ts']` | Ekstensi berkas yang diizinkan untuk dimuat |

Perilaku startup dan praktik rilis:

- **Urutan eksekusi dan penggabungan plugin**: Saat startup, koneksi default dijalankan pertama kali, diikuti koneksi terkelola lainnya secara alfabetis berdasarkan nama koneksi. Di dalam setiap koneksi, semua migrasi tertunda dijalankan sebelum seed tertunda, dan migrasi yang dikontribusikan oleh aplikasi maupun plugin digabungkan secara otomatis.
- **Mode pengembangan dan cache `collections/`**: Membiarkan `autoRun: true` pada koneksi default langsung siap pakai secara lokal. Setelah `pnpm dev` atau eksekusi direktori sumber dari `db apply`, `rollback`, `redo`, atau `reset` mengubah skema, NocoBase otomatis memperbarui `database/<connection>/collections/` (kirimkan `--no-collections` untuk melewati).
- **Rilis produksi**: Untuk deployment multi-replika atau lingkungan produksi dengan kontrol perubahan, setel `autoRun` ke `false` dan jalankan `pnpm nocobase db apply --dry-run` serta `pnpm nocobase db apply` secara eksplisit pada tahap pipeline pra-rilis. Direktori deployment hasil build (`dist/`) tidak pernah menulis berkas cache `collections/`.

## Mekanisme eksekusi internal dan keamanan konkurensi

### Tabel riwayat dan transaksi per migrasi

- **Tabel riwayat**: Setelah setiap migrasi berhasil, mesin menyisipkan satu baris ke tabel riwayat default `__nocobase_migrations` dalam transaksi yang sama, mencatat nama paket sumber, nama migrasi, nomor `batch`, checksum SHA-256 64 karakter, dan durasi eksekusi. `batch` bertambah 1 setiap kali minimal satu migrasi baru dieksekusi.
- **Transaksi terisolasi per migrasi**: Saat `transaction` bernilai `'auto'` (default) atau `true`, setiap migrasi berjalan dalam transaksinya sendiri yang terisolasi sehingga DDL dan baris riwayatnya melakukan commit atau rollback bersama-sama. Jika migrasi kedua dalam satu batch gagal, perubahan dan riwayat migrasi pertama yang sudah di-commit tetap utuh, mesin otomatis membatalkan validitas cache skema, dan eksekusi ulang setelah perbaikan dilanjutkan mulai dari migrasi kedua. Dengan `transaction: false`, pernyataan yang sudah dieksekusi sebelum kegagalan tidak di-rollback secara otomatis.

### Checksum, artefak build, dan perlindungan downgrade

Dalam mode sumber (`.ts`), SHA-256 dihitung langsung dari isi berkas migrasi. Paket plugin yang dibangun dan dipublikasikan menghasilkan `.manifest.json` di direktori output build untuk memverifikasi integritas artefak terkompilasi sebelum dimuat sambil membandingkan hash sumber asli terhadap tabel riwayat, sehingga checksum tetap identik antara pengembangan dan build produksi.

| Skenario pengecualian | `'warn'` (default) | `'error'` | Pemblokiran keras yang tidak dapat dilewati |
| --- | --- | --- | --- |
| Penyimpangan checksum sumber (`onChecksumMismatch`) | Mencatat peringatan dan melanjutkan | Melempar galat dan membatalkan, meminta konfirmasi serta `db repair` | Di bawah `'error'`, `rollback` hanya memblokir penyimpangan di dalam batch rollback target |
| Sumber hilang untuk migrasi yang sudah dieksekusi (`onMissingSource`) | Mempertahankan riwayat, mencatat peringatan, dan melanjutkan | Melempar galat dan membatalkan | 1. Jika prefiks timestamp catatan riwayat **lebih baru daripada sumber terbaru paket saat ini**, selalu melempar `The database is newer than the code` untuk memblokir downgrade. 2. `rollback` selalu melempar galat jika ada berkas sumber di batch target yang hilang |

### Kunci konkurensi dan pemecahan masalah

Ketika beberapa instans mulai secara bersamaan atau pipeline rilis tumpang tindih, mesin menggunakan tabel kunci default `__nocobase_migration_lock` untuk memastikan hanya satu migrasi yang berjalan pada satu waktu per koneksi: perolehan kunci menunggu hingga 30 detik secara default dan memperbarui heartbeat secara berkala saat dipegang; jika proses sebelumnya dihentikan paksa dan heartbeat kedaluwarsa (sekitar 30 detik), eksekusi berikutnya otomatis mengambil alih kunci usang tersebut.

Untuk memeriksa status kunci atau membersihkan kunci sisa secara manual:

```bash
# Periksa status kunci saat ini; otomatis melepaskan kunci kedaluwarsa atau melaporkan pemegang aktif
pnpm nocobase db unlock --connection main

# Gunakan --force hanya setelah memastikan proses migrasi asli telah keluar sepenuhnya
pnpm nocobase db unlock --connection main --force
```

> Jangan pernah menjalankan `db unlock --force` saat proses migrasi lain masih berjalan, karena dua proses dapat memodifikasi basis data yang sama secara bersamaan.

Untuk mengendalikan migrasi secara terprogram di dalam skrip kustom atau pengujian, gunakan `database.createMigrator(options)` (atau `createMigrator()`) guna memanggil `latest()`, `upTo()`, `rollback()`, `repair()`, `history()`, `lock()`, dan `unlock()`, atau panggil `validateMigrations()` untuk memvalidasi berkas migrasi secara statis tanpa terhubung ke basis data.

## Menguji migrasi

### Pengujian siklus tertutup up/down dengan `describeMigration()`

`describeMigration(name, options)` dari `@nocobase/app-testing/server` secara otomatis menjalankan verifikasi siklus tertutup 5 langkah pada basis data uji terisolasi:

1. Mengeksekusi seluruh migrasi prasyarat yang urutannya sebelum `name`.
2. Mengambil cuplikan skema logis dari seluruh tabel fisik saat ini dan menjalankan `before()` untuk menyisipkan data uji pra-migrasi.
3. Mengeksekusi migrasi target `name`, memverifikasi bahwa metadata cocok dengan tabel fisik, lalu menjalankan asersi `up()`.
4. Melakukan rollback migrasi secara otomatis, menegaskan bahwa cuplikan skema fisik persis sama dengan langkah 2, lalu menjalankan asersi `down()`.
5. Mengeksekusi ulang migrasi target dan menjalankan kembali asersi `up()` untuk memastikan stabilitas eksekusi ulang.

```ts
import path from 'node:path';
import { describeMigration } from '@nocobase/app-testing/server';
import { expect } from 'vitest';

const migrationsDir = path.resolve('database/main/migrations');

describeMigration('202612060001_add_order_currency', {
  sources: [{ packageName: 'my-app', directory: migrationsDir }],

  async before({ connection }) {
    await connection.query
      .insertInto('orders')
      .values({ orderNo: 'SO-001', amount: '120.00' })
      .execute();
  },

  async up({ connection, expectCollection }) {
    await expectCollection('orders').toHaveField('currency', {
      type: 'string',
      nullable: false,
      length: 16,
    });

    const row = await connection.query
      .selectFrom('orders')
      .select(['orderNo', 'currency'])
      .where('orderNo', '=', 'SO-001')
      .executeTakeFirst();
    expect(row?.currency).toBe('USD');
  },

  async down({ expectCollection }) {
    await expectCollection('orders').not.toHaveField('currency');
  },
});
```

Untuk migrasi yang mendeklarasikan `irreversible: true`, kirimkan `reversible: false` guna melewati rollback dan eksekusi ulang. Untuk memicu verifikasi siklus tertutup yang sama secara manual di dalam kasus uji kustom, panggil `await verifyMigration(name, options)`.

### Skenario kompleks dan verifikasi multi-basis data

- Untuk menguji rollback multi-batch, perbaikan checksum, atau perebutan kunci, padukan `createDatabaseTest()` dan `expectCollection()` dari `@nocobase/app-testing/server` dengan `validateMigrations()` dan `database.createMigrator()` dari `@nocobase/db`.
- `expectCollection(name)` melakukan asersi struktur tabel fisik melalui model logis, mengabstraksi perbedaan huruf besar/kecil dan penamaan lintas basis data, serta mendukung `toExist()`, `toHaveField()`, `toHaveIndex()`, `toHaveForeignKey()`, dan asersi negasi `.not`.
- Pengujian migrasi berjalan di SQLite secara default tanpa memerlukan layanan eksternal; ganti variabel lingkungan untuk menjalankan pengujian yang persis sama terhadap PostgreSQL, MySQL, atau basis data target lainnya:

```bash
# Jalankan dengan SQLite default
pnpm test tests/database/migrations.test.ts

# Beralih ke basis data target
NOCOBASE_TEST_DB_DIALECT=postgres pnpm test tests/database/migrations.test.ts
```

Untuk fixture pengujian dan mode isolasi lainnya, lihat [Pengujian](../testing.md).

## Dokumentasi terkait

- Definisikan collection logis, tipe field, indeks, dan relasi: [Collection dan field](collections.md)
- Inisialisasi data dasar wajib dan data contoh opsional secara idempoten: [Seed dan data sampel](seeds.md)
- Batas transaksi, konstrain unik, dan kunci konkurensi: [Transaksi](transactions.md)
- Fixture pengujian basis data terisolasi dan pengujian lintas dialek: [Pengujian](../testing.md)
