---
title: Collection dan field
metaDescription: "Referensi CollectionBuilder NocoBase 3: model dua lapis dan aturan penamaan otomatis, pembuatan dan perubahan tabel, 19 tipe field dengan pemetaan fisik lintas basis data, modifier, batasan dan indeks, empat tipe relasi, view dan materialized view, matriks kapabilitas lintas basis data, serta perintah cache lokal."
---

Di NocoBase 3, **Collection** adalah model logis dari tabel data bisnis, dan `CollectionBuilder` merupakan builder terpadu untuk mendeklarasikan serta mengembangkan tabel, field, batasan, indeks, relasi, dan view. Perubahan skema yang persisten harus ditempatkan di [Migrasi basis data](migrations.md) dan dijalankan melalui `builder` yang disediakan oleh konteks migrasi.

Jika Anda sudah terbiasa dengan Schema Builder milik Knex.js, perhatikan tiga perbedaan utama berikut sebelum menggunakan `CollectionBuilder`:

1. **Nama logis di semua tempat**: Berikan nama logis (seperti `orderItems` dan `customerId`) untuk semua nama tabel, nama field, target batasan, kunci relasi, dan view terstruktur; aturan penamaan akan menurunkan nama tabel dan kolom fisik secara deterministik.
2. **Model dua lapis (skema fisik + metadata tambahan)**: Tabel fisik, kolom, primary key, batasan unik, foreign key, dan indeks menjadikan basis data sebagai sumber kebenaran; informasi yang tidak dapat diekspresikan sepenuhnya oleh basis data—seperti tipe field logis (`enum`, `datetimeTz`, `json`), definisi relasi, optimistic locking, `title`, dan `description`—disimpan dalam metadata tambahan dan disinkronkan secara otomatis oleh Builder.
3. **Kesadaran kapabilitas lintas basis data dan pratinjau**: Setiap metode mutasi mengembalikan `BuilderResult` dengan dukungan bawaan untuk `dryRun`, `previewSql`, `warnings` (pemberitahuan penurunan tingkat atau pelompatan kapabilitas), `impact` (tingkat dampak perubahan), dan mode `strict`.

## Model inti dan konvensi penamaan

### Model dua lapis dan aturan penamaan

Saat menyelesaikan (resolve) sebuah Collection pada waktu berjalan (runtime), NocoBase menggabungkan struktur tabel fisik yang mendasarinya, metadata tambahan, serta aturan penamaan koneksi atau Collection menjadi satu definisi logis yang utuh:

- **Tabel fisik adalah satu-satunya sumber kebenaran atas keberadaan Collection**: Ketika tabel fisik tidak ada, `collections.get(name)` tetap mengembalikan `undefined`, meskipun masih ada sisa catatan di metadata.
- **Pemetaan penamaan otomatis** (default: `underscored: true`, `tablePrefix: ''`):
  - Nama tabel dan field logis otomatis dikonversi ke `snake_case`, dan nama tabel otomatis diawali dengan `tablePrefix` tingkat koneksi atau tingkat Collection.
  - Nama indeks yang dibuat otomatis (`idx_...`) dan nama foreign key (`fk_...`) yang lebih panjang dari 63 karakter otomatis dipotong dengan akhiran hash yang stabil. Untuk indeks dan batasan penting pada migrasi produksi, tetap disarankan menentukan `name` secara eksplisit.
- **Tidak ada penimpaan nama fisik**: Menyertakan `tableName`, `columnName`, atau `namingStrategy` kustom di dalam definisi tidak didukung dan langsung melempar galat. Foreign key, relasi, dan view terstruktur menyelesaikan nama fisik menggunakan **penamaan efektif dari tabel target** (perhatikan bahwa [Kueri tingkat rendah dengan Query](query.md) hanya menerapkan penamaan tingkat koneksi dan tidak membaca penimpaan `naming` tingkat Collection).

### Mendapatkan `builder` dan tiga gaya penulisan

Di dalam migrasi, lakukan destrukturisasi `up({ builder })` secara langsung; di dalam skrip utilitas atau pengujian integrasi, gunakan `db.connection('main').builder` (atau `db.builder('main')`). `CollectionBuilder` mendukung tiga gaya deklarasi:

| Gaya | Titik masuk | Paling cocok untuk |
| --- | --- | --- |
| **Fluent DSL** | `builder.createCollection('orders', (c) => { ... })` | Migrasi dan pengujian TypeScript yang ditulis manual (gaya default dalam panduan ini) |
| **Object DSL** | `builder.createCollection('orders', { fields: [...], indexes: [...] })` | Objek konfigurasi, payload API, atau definisi tabel yang dihasilkan secara dinamis |
| **Operation DSL** | `builder.apply(operations, options)` | Rencana perubahan yang memerlukan serialisasi, pratinjau `dryRun` secara batch, dan audit |

## Membuat, mengubah, dan menghapus tabel

Semua metode mutasi pada `CollectionBuilder` bersifat asinkron, mengembalikan `Promise<BuilderResult>`, dan menerima opsi eksekusi opsional sebagai parameter terakhirnya:

| Metode | Deskripsi |
| --- | --- |
| `createCollection(name, input, options?)` | Membuat satu tabel dan menyinkronkan metadata; kirimkan `{ ifNotExists: true }` untuk melewati jika tabel sudah ada (tidak menyelaraskan tabel yang sudah ada dengan definisi baru) |
| `createCollections(items, options?)` | Membuat beberapa tabel dalam satu panggilan sesuai urutan array; **tidak melakukan pengurutan topologis otomatis**, sehingga tabel induk yang direferensikan oleh foreign key harus muncul lebih dulu |
| `alterCollection(name, input, options?)` | Menerapkan beberapa perubahan pada tabel yang sudah ada dalam satu panggilan: menambah, mengubah, atau menghapus kolom, menambah atau menghapus indeks dan batasan, atau memperbarui optimistic locking |
| `dropCollection(name, options?)` | Menghapus tabel fisik beserta metadatanya (`impact` ditandai `destructive`); menerima `{ ifExists: true }` |
| `renameCollection(oldName, newName, options?)` | Mengubah nama tabel reguler; tidak mendukung view, dan menolak berjalan jika masih ada referensi eksternal atau jika metadata tambahan tidak dapat dimigrasikan secara atomik |
| `hasCollection(name)` / `getCollection(name)` | Memeriksa apakah suatu Collection ada atau membaca cuplikan definisi lengkapnya saat ini (gunakan seperlunya, misalnya saat menjembatani nama indeks historis yang dibuat otomatis) |
| Metode pintasan perubahan tunggal | Panggil `addField`, `alterField`, `dropField`, `addIndex`, `dropIndex`, `addConstraint`, atau `dropConstraint` secara langsung tanpa membungkusnya di dalam `alterCollection()` |
| `apply(operations, options?)` | Mengeksekusi atau meninjau pratinjau sekumpulan `CollectionOperation[]` terstruktur; semua metode tingkat atas mendelegasikan secara internal ke `apply()` |

### Contoh pembuatan tabel dan atribut Collection

Callback builder mendukung `naming({ underscored?, tablePrefix? })`, `dbSchema(schema)`, `title(text)`, `description(text)`, dan `optimisticLock(field)` (hanya didukung pada tabel reguler, dan field yang ditentukan harus berupa **`integer` atau `bigInt` yang tidak boleh null**):

```ts
await builder.createCollection('orders', (collection) => {
  collection.title('Orders');
  collection.increments('id');
  collection.string('orderNo', { length: 64 }).notNull().unique({
    name: 'uk_orders_order_no',
  });
  collection.decimal('amount', { precision: 12, scale: 2 }).notNull().defaultTo(0);
  collection
    .enum('status', { values: ['draft', 'paid', 'cancelled'] })
    .notNull()
    .defaultTo('draft');
  collection.boolean('isUrgent').notNull().defaultTo(false);
  collection.json('metadata').nullable();
  collection.integer('version').notNull().defaultTo(1);
  collection.optimisticLock('version');
  collection.datetimeTz('createdAt').notNull();

  collection.index(['status', 'createdAt'], {
    name: 'idx_orders_status_created_at',
  });
});
```

### Metode khusus perubahan (`alter`)

Di dalam callback `alterCollection()`, pemanggilan metode field, metode relasi, atau `index()`, `unique()`, `foreignKey()`, dan `primary()` selalu **menambahkan** item baru. Gunakan metode berikut untuk memodifikasi atau menghapus item yang sudah ada:

```ts
await builder.alterCollection('orders', (collection) => {
  collection.datetimeTz('paidAt').nullable();
  collection.alterField('amount', { precision: 14, scale: 2 });
  collection.dropFields('legacyCode'); // Untuk satu field, dropField('legacyCode') juga dapat digunakan
  collection.index(['paidAt'], { name: 'idx_orders_paid_at' });
  collection.dropIndex('idx_orders_old');
  collection.dropConstraint('uk_orders_legacy');
  collection.clearOptimisticLock(); // Nonaktifkan optimistic locking jika diperlukan
});
```

- Saat menghapus relasi yang tidak memiliki kolom fisik (`hasOne`, `hasMany`, `belongsToMany`, atau `belongsTo` yang memakai ulang kolom skalar yang sudah ada), `dropField` hanya menghapus metadata dan tidak menghasilkan `DROP COLUMN`.
- `CollectionBuilder` **tidak memiliki metode `renameField` tersendiri**. Untuk pola migrasi tiga langkah guna mengganti nama field atau menambahkan kolom non-null pada tabel yang sudah berisi data, lihat [Migrasi basis data](migrations.md).

### Opsi eksekusi, pratinjau, dan batasan

```ts
// Pratinjau SQL, peringatan lintas basis data, dan dampak destruktif dengan dryRun tanpa mengubah basis data
const preview = await builder.apply(operations, {
  dryRun: true,
  previewSql: true,
  strict: true,
});
console.log(preview.sql, preview.warnings, preview.impact);

// Eksekusi secara nyata setelah dikonfirmasi; strict: true langsung melempar galat pada setiap penurunan kapabilitas lintas basis data
await builder.apply(operations, { strict: true });
```

- **Opsi umum**: `dryRun` (mengompilasi dan merencanakan tanpa mengubah basis data; tidak melempar galat meskipun `strict: true` disetel), `previewSql` (mengembalikan array pernyataan DDL yang dihasilkan), `strict` (melempar `UnsupportedCapabilityError` pada setiap penurunan tingkat atau pelompatan kapabilitas saat eksekusi nyata; ini bukan sakelar konfirmasi penghapusan, jadi periksa `result.impact` untuk perubahan destruktif), serta `ifNotExists` / `ifExists`.
- **Batasan transaksi**: `builder` sendiri tidak memulai transaksi. Saat membungkus DDL dalam transaksi di luar migrasi, gunakan `db.transaction(async (tx) => { await tx.builder.createCollection(...); })`.
- **Pembatasan koneksi eksternal**: Menjalankan DDL nyata pada koneksi dengan `schemaManagement: 'external'` akan melempar `SchemaManagementNotAllowedError`. Untuk mengintegrasikan basis data eksternal yang sudah ada, lihat [Menghubungkan basis data eksternal](external-databases.md).

## Tipe field dan modifier

Pilih tipe field portabel berdasarkan semantik bisnis, bukan dengan menebak metode pintasan dari ORM lain yang tidak tersedia.

### Pintasan yang tidak didukung (jangan ditebak)

| Sintaks tidak didukung | Sintaks NocoBase 3 yang benar |
| --- | --- |
| `collection.timestamp()` | Gunakan `datetimeTz()` untuk titik waktu persis, atau `datetime()` untuk tanggal-waktu kalender lokal |
| `collection.timestamps()` | Deklarasikan field `createdAt` dan `updatedAt` secara eksplisit |
| `collection.bigIncrements()` | Gunakan `collection.bigInt('id').primary().autoIncrement()` |
| `collection.binary()` | Gunakan `collection.blob()` |
| `collection.jsonb()` | Gunakan `collection.json()`, atau `collection.native('col', 'jsonb')` jika terikat khusus pada PostgreSQL |

### Referensi cepat untuk seluruh 19 tipe field skalar

Selain metode pintasan di bawah ini, Anda dapat menggunakan `collection.field({ name, type, ... })` lalu melanjutkan perantaian modifier:

| Kelompok | Metode dan tanda tangan | Kegunaan dan catatan |
| --- | --- | --- |
| **Auto-increment dan bilangan bulat** | `increments(name)` | Primary key integer auto-increment; **`name` wajib diisi** (tidak otomatis menjadi `id`), dan selalu menetapkan primary key serta auto-increment |
| | `integer(name)` | Bilangan bulat bertanda 32-bit, cocok untuk jumlah, urutan sortir, atau foreign key standar |
| | `bigInt(name)` | Bilangan bulat besar 64-bit, cocok untuk ID Snowflake; padukan dengan `.primary().autoIncrement()` untuk primary key auto-increment 64-bit |
| **Desimal** | `decimal(name, { precision?, scale? })` | Desimal titik tetap (fixed-point) yang presisi; **selalu gunakan ini untuk mata uang dan tarif pajak**, serta sertakan `precision` dan `scale` secara eksplisit |
| | `float(name)` / `double(name)` | Bilangan floating-point hampiran presisi tunggal atau ganda, hanya untuk koordinat, berat, atau nilai yang masih menerima galat pembulatan |
| **Teks dan enum** | `string(name, { length? })` | String pendek dengan panjang variabel; panjang default `255` |
| | `char(name, { length })` | String dengan panjang tetap; **`length` wajib berupa bilangan bulat positif**. Penanganan spasi akhir berbeda antar basis data, sehingga utamakan `string()` untuk teks umum |
| | `text(name)` | Isi teks panjang; OceanBase tidak mendukung nilai default pada kolom `TEXT`, jadi hindari `defaultTo()` pada `text()` demi portabilitas lintas basis data |
| | `enum(name, { values, length? })` | Enum logis atas sekumpulan string tetap, disimpan secara fisik sebagai kolom string dan divalidasi secara ketat di lapisan Repository |
| **Boolean** | `boolean(name)` | Nilai boolean; `.notNull().defaultTo(false)` disarankan. Repository hanya menerima `true` atau `false` secara ketat tanpa konversi implisit `1`/`0` |
| **Tanggal dan waktu** | `date(name)` | Hanya tanggal kalender (tanpa waktu, tanpa zona waktu), mengembalikan `YYYY-MM-DD` |
| | `time(name)` | Hanya waktu dalam sehari (tanpa tanggal, tanpa zona waktu), mengembalikan `HH:mm:ss.SSS` |
| | `datetime(name)` | Tanggal dan waktu kalender lokal (tanpa zona waktu), mengembalikan `YYYY-MM-DDTHH:mm:ss.SSS` |
| | `datetimeTz(name)` | Titik waktu eksak (dinormalisasi ke UTC), mengembalikan `YYYY-MM-DDTHH:mm:ss.SSSZ`, cocok untuk `createdAt` dan timestamp serupa |
| **Terstruktur dan lainnya** | `json(name)` | Dokumen JSON terstruktur; menerima objek atau array pada `defaultTo()` (OceanBase tidak mendukung default JSON, sehingga nilai default dilewati dengan peringatan) |
| | `blob(name, { length? })` | Data biner berukuran kecil; gunakan [Penyimpanan berkas](../server/file-storage.md) untuk berkas besar seperti gambar dan lampiran |
| | `uuid(name)` | Pengenal UUID, cocok untuk primary key terdistribusi atau kunci idempotensi |
| | `native(name, nativeType, options?)` | Mendeklarasikan tipe SQL asli milik basis data (seperti `inet` atau `jsonb` di PostgreSQL); dialek yang tidak mendukung (seperti SQLite) memancarkan peringatan dan menurunkan ke tipe portabel (default `text`) |

Perhatikan baik-baik tiga aturan berikut saat menggunakan tipe field berisiko tinggi:

- **Aturan `enum`**: `values` harus berisi 1 hingga 256 string unik tidak kosong, dan `defaultTo()` harus berupa anggota yang valid. Versi saat ini **melarang penggunaan `enum` sebagai primary key, kolom batasan unik, kolom auto-increment, atau kunci join relasi**, serta tidak mendukung pengurutan langsung atau `min`/`max` di Repository. Saat mengembangkan enum melalui `alterField`, hanya penambahan anggota baru atau pengurutan ulang anggota yang sudah ada yang diizinkan; anggota lama tidak dapat dihapus atau diganti namanya secara langsung.
- **Aturan tanggal dan waktu**: Kolom temporal secara seragam menggunakan presisi milidetik 3 digit dan menerima tahun `1000–9999`. Versi saat ini **tidak mengizinkan satu pun dari keempat tipe field temporal sebagai kunci join relasi**, dan Oracle tidak mengizinkan `datetimeTz` sebagai primary key atau kolom batasan unik.
- **Kesesuaian foreign key lintas basis data**: Di MySQL dan OceanBase, `increments()` menghasilkan `int unsigned`. Selalu rantaikan `.unsigned()` pada kolom foreign key integer yang mereferensikannya, jika tidak pembuatan foreign key akan gagal dengan galat ketidakcocokan tipe.

### Modifier berantai yang umum digunakan

Setiap metode entri field skalar mendukung modifier berantai berikut:

| Kelompok | Modifier | Deskripsi |
| --- | --- | --- |
| **Primary key dan numerik** | `primary(options?)`, `autoIncrement()`, `unsigned()` | Mendeklarasikan primary key satu kolom, kolom auto-increment, atau kolom numerik unsigned (gunakan `collection.primary([...])` tingkat tabel untuk primary key komposit) |
| **Nullability dan default** | `notNull()`, `nullable()`, `defaultTo(value)` | Mengonfigurasi nullability dan nilai default fisik; gunakan pola migrasi tiga langkah saat menambahkan kolom non-null pada tabel yang sudah berisi data |
| **Keunikan dan indeks** | `unique(options?)`, `index(options?)` | Membuat batasan unik satu kolom atau indeks kueri, mendukung opsi seperti `name` dan `predicate` |
| **Foreign key fisik saja** | `references({ collection, field \| fields })` | **Hanya membuat foreign key fisik di basis data tanpa mendaftarkan relasi Repository**; memanggilnya pada field relasi akan melempar galat |
| **Metadata dan opsi dialek** | `title(text)`, `description(text)`, `dbComment(text)`, `db(options)` | Dua yang pertama menulis metadata tingkat aplikasi; dua yang terakhir menulis komentar kolom fisik atau opsi ekstensi khusus dialek |

### Pemetaan tipe fisik lintas basis data

Tabel di bawah mencantumkan tipe kolom fisik yang dikompilasi oleh Builder di seluruh basis data open source dan komersial (KingbaseES selaras dengan PostgreSQL, dan OceanBase selaras dengan MySQL):

| Tipe logis | SQLite | PostgreSQL / KingbaseES<br><span class="edition-badge professional" title="Tersedia di edisi Professional dan Enterprise">Professional+</span> | MySQL / OceanBase<br><span class="edition-badge professional" title="Tersedia di edisi Professional dan Enterprise">Professional+</span> | SQL Server | Oracle | Dameng<br><span class="edition-badge professional" title="Tersedia di edisi Professional dan Enterprise">Professional+</span> |
| --- | --- | --- | --- | --- | --- | --- |
| `increments` | `integer primary key autoincrement` | `serial primary key` | `int unsigned auto_increment primary key` | `int identity(1,1) primary key` | `integer generated by default as identity` | `integer identity(1,1) primary key` |
| `bigInt` + `autoIncrement` | `integer primary key autoincrement` | `bigserial` | `bigint unsigned auto_increment` | `bigint identity(1,1)` | `number(20, 0) generated by default as identity` | `bigint identity(1,1)` |
| `integer` | `integer` | `integer` | `int` | `int` | `number(10, 0)` | `integer` |
| `bigInt` | `bigint` | `bigint` | `bigint` | `bigint` | `number(18, 0)` | `bigint` |
| `decimal(p, s)` | `float` | `decimal(p, s)` | `decimal(p, s)` | `decimal(p, s)` | `decimal(p, s)` | `decimal(p, s)` |
| `float` | `float` | `real` | `float(8, 2)` | `float` | `binary_float` | `binary_float` |
| `double` | `float` | `double precision` | `double` | `float` | `binary_double` | `binary_double` |
| `string(n)` | `varchar(n)` | `varchar(n)` | `varchar(n)` | `nvarchar(n)` | `varchar2(n)` | `varchar(n)` |
| `char(n)` | `char(n)` | `char(n)` | `char(n)` | `nchar(n)` | `char(n char)` | `char(n)` |
| `text` | `text` | `text` | `text` | `nvarchar(max)` | `clob` | `clob` |
| `enum(n)` | `varchar(n)` | `varchar(n)` | `varchar(n)` | `nvarchar(n)` | `varchar2(n char)` | `varchar(n)` |
| `boolean` | `boolean` | `boolean` | `boolean` (`tinyint(1)`) | `bit` | `number(1, 0)` (dengan cek `0`/`1`) | `number(1, 0)` |
| `date` | `text` | `date` | `date` | `date` | `date` | `date` |
| `time` | `text` | `time(3)` | `time(3)` | `time(3)` | `varchar2(18)` | `time(3)` |
| `datetime` | `text` | `timestamp(3) without time zone` | `datetime(3)` | `datetime2(3)` | `timestamp(3)` | `timestamp(3)` |
| `datetimeTz` | `text` | `timestamp(3) with time zone` | `datetime(3)` | `datetimeoffset(3)` | `timestamp(3) with time zone` | `timestamp(3) with time zone` |
| `json` | `json` | `json` | `json` | `nvarchar(max)` | `varchar2(4000)` (dengan cek `is json`) | `clob` |
| `blob` | `blob` | `bytea` | `blob` | `varbinary(max)` | `blob` | `blob` |
| `uuid` | `char(36)` | `uuid` | `char(36)` | `uniqueidentifier` | `char(36)` | `char(36)` |

## Batasan dan indeks tingkat tabel

Gunakan **batasan** (`primary`, `unique`, `foreignKey`) untuk integritas data dan **indeks** (`index`) untuk performa kueri. Tentukan `name` secara eksplisit untuk batasan dan indeks utama dalam migrasi produksi agar rollback dan penghapusan lebih terprediksi:

```ts
await builder.createCollection('orderItems', (collection) => {
  collection.integer('orderId').unsigned().notNull();
  collection.integer('lineNo').notNull();
  collection.string('sku', { length: 64 }).notNull();
  collection.datetimeTz('deletedAt').nullable();

  // Primary key komposit
  collection.primary(['orderId', 'lineNo'], { name: 'pk_order_items' });

  // Foreign key fisik
  collection.foreignKey('orderId', {
    references: { collection: 'orders', fields: ['id'] },
    name: 'fk_order_items_order',
    onDelete: 'cascade',
  });

  // Indeks unik parsial: memastikan sku unik per pesanan hanya untuk baris yang belum dihapus
  collection.unique(['orderId', 'sku'], {
    name: 'uk_order_items_active_sku',
    predicate: { deletedAt: { $is: null } },
  });

  // Indeks kueri komposit
  collection.index(['sku', 'deletedAt'], { name: 'idx_order_items_sku' });
});
```

Batasan penting lintas basis data:

- **Indeks unik parsial vs. indeks parsial reguler**: `predicate` mendukung kesetaraan serta `$eq`, `$ne`, `$gt`, `$gte`, `$lt`, `$lte`, `$notNull`, dan `$is`. Pada basis data yang tidak mendukung indeks parsial (seperti MySQL, Oracle, Dameng, dan OceanBase), **`predicate` pada `index` reguler diturunkan menjadi indeks reguler seluruh tabel** (`warning`), sedangkan **batasan `unique` parsial langsung dilewati sepenuhnya** (`unsafe` warning). Pertimbangkan perilaku ini dengan cermat pada proyek lintas basis data.
- **Perbedaan foreign key fisik**: `references.fields` wajib diisi dan panjangnya harus sama dengan daftar `fields` lokal. Oracle tidak mendukung `ON UPDATE`, dan hanya menghasilkan `'cascade'` serta `'set null'` untuk `ON DELETE`; SQL Server dan Dameng secara otomatis memetakan `'restrict'` ke `'NO ACTION'`.
- **Batasan yang dapat ditangguhkan (`deferrable`)**: Hanya didukung di PostgreSQL, KingbaseES, dan Oracle; basis data lain menurunkannya menjadi batasan reguler.
- **Batasan cek (`CHECK`)**: Belum dikompilasi ke SQL fisik pada versi saat ini (dilewati dengan peringatan `unsafe` saat eksekusi). Letakkan validasi rentang nilai bisnis di skema Zod lapisan layanan atau `enum()`; jika batasan `CHECK` fisik benar-benar diperlukan, tambahkan menggunakan SQL mentah dalam migrasi yang dibatasi untuk basis data target.

## Field relasi

Field relasi mendaftarkan asosiasi bisnis antar Collection di metadata tambahan sehingga [Membaca dan menulis dengan Repository](repositories.md) dapat mendukung `include`, pemfilteran relasional, dan penulisan relasi bersarang. **Tidak ada kunci relasi yang memiliki nilai default atau disimpulkan dari nama field; setiap kunci yang wajib harus dideklarasikan secara eksplisit.**

### Kunci wajib dan perilaku untuk keempat tipe relasi

| Tipe relasi | Kunci wajib (semuanya nama logis) | Membuat kolom lokal | Membuat indeks secara default | Membuat FK fisik secara default |
| --- | --- | --- | --- | --- |
| `belongsTo` | `foreignKey` (tabel saat ini), `targetKey` (tabel target) | Ya, jika belum ada kolom skalar dengan nama yang sama yang dideklarasikan lebih dulu | Ya (nonaktifkan dengan `.index(false)`) | Tidak (aktifkan dengan `.constraints(true)`) |
| `hasOne` | `sourceKey` (tabel saat ini), `foreignKey` (tabel target) | Tidak | Tidak | Tidak |
| `hasMany` | `sourceKey` (tabel saat ini), `foreignKey` (tabel target) | Tidak | Tidak | Tidak |
| `belongsToMany` | `sourceKey` (tabel saat ini), `targetKey` (tabel target), `through` (tabel penghubung), `foreignKey` (tabel penghubung → tabel saat ini), `otherKey` (tabel penghubung → tabel target) | Tidak | Tidak | Tidak |

### Contoh deklarasi

- **`belongsTo`**: Deklarasikan kolom foreign key skalar secara eksplisit terlebih dahulu, lalu ikat relasinya agar Anda memegang kendali penuh atas tipe kolom, nullability, dan `unsigned`. Jika Anda membiarkan `belongsTo` membuat kolom secara otomatis, Anda wajib memanggil `.foreignKeyType(...)` secara eksplisit:

```ts
await builder.createCollection('orders', (collection) => {
  collection.increments('id');
  collection.integer('customerId').unsigned().notNull();

  collection
    .belongsTo('customer', 'customers')
    .foreignKey('customerId')
    .targetKey('id')
    .constraints(true)
    .onDelete('restrict');
});
```

- **`hasOne` dan `hasMany`**: Hanya menulis metadata relasi tanpa membuat kolom pada tabel saat ini; `foreignKey` merujuk ke field pada tabel target:

```ts
await builder.createCollection('customers', (collection) => {
  collection.increments('id');
  collection.string('name', { length: 120 }).notNull();

  collection.hasOne('profile', 'customerProfiles').sourceKey('id').foreignKey('customerId');
  collection.hasMany('orders', 'orders').sourceKey('id').foreignKey('customerId');
});
```

- **`belongsToMany`**: Tidak membuat tabel penghubung secara otomatis. Buat tabel penghubung secara eksplisit terlebih dahulu (batasan unik pada pasangan kunci sangat disarankan), lalu deklarasikan relasi banyak-ke-banyak:

```ts
await builder.createCollection('orderTags', (collection) => {
  collection.integer('orderId').unsigned().notNull();
  collection.integer('tagId').unsigned().notNull();
  collection.string('note', { length: 120 }).nullable();
  collection.unique(['orderId', 'tagId'], { name: 'uk_order_tags_pair' });
});

await builder.alterCollection('orders', (collection) => {
  collection
    .belongsToMany('tags', 'tags')
    .sourceKey('id')
    .targetKey('id')
    .through('orderTags')
    .foreignKey('orderId')
    .otherKey('tagId');
});
```

Kedua sisi join relasi harus berasal dari rumpun tipe yang sama (sama-sama numerik atau sama-sama string, kecuali `enum` dan field temporal), dan Anda tidak boleh memanggil `references()` pada field relasi. Gunakan `db.connection('main').collections.validateRelations()` untuk memverifikasi integritas relasi di seluruh basis data.

## View dan materialized view

`CollectionBuilder` mendukung pemetaan view reguler (`createViewCollection` / `replaceViewCollection`) dan materialized view (`createMaterializedViewCollection` / `refreshMaterializedViewCollection`) menjadi Collection yang dapat di-resolve:

```ts
// 1. View reguler: utamakan as() terstruktur agar nama fisik dikompilasi dari aturan penamaan tabel sumber
await builder.createViewCollection('paidOrders', (view) => {
  view.title('Paid Orders');
  view.integer('id');
  view.string('orderNo');
  view.decimal('amount', { precision: 12, scale: 2 });

  view.as((query) =>
    query.from('orders').select('id', 'orderNo', 'amount').where('status', '=', 'paid'),
  );
});

// 2. Materialized view (gunakan asRaw saat dialek target sudah tetap dan DSL terstruktur tidak dapat mengekspresikan join atau agregasi)
await builder.createMaterializedViewCollection('dailySales', (view) => {
  view.date('saleDate');
  view.decimal('totalAmount', { precision: 14, scale: 2 });
  view.refresh({ strategy: 'manual' });
  view.asRaw('select sale_date, sum(amount) as total_amount from orders group by sale_date');
});

// Mendukung refresh konkuren di PostgreSQL / KingbaseES jika indeks unik tersedia
await builder.refreshMaterializedViewCollection('dailySales', { concurrently: true });
```

Batasan penggunaan view:

- **Dukungan materialized view**: Hanya PostgreSQL, KingbaseES, dan Oracle yang mendukung materialized view beserta operasi refresh-nya; basis data lain melewatinya dan memancarkan peringatan `unsafe`.
- **Tidak ada penggantian nama atau `dropViewCollection`**: `renameCollection()` menolak view, dan `dropCollection()` dikompilasi menjadi `DROP TABLE`. Untuk menghapus view dalam migrasi, jalankan `DROP VIEW` atau `DROP MATERIALIZED VIEW` melalui klien yang mendasarinya lalu bersihkan metadatanya.
- **Batasan view mentah (`asRaw`)**: Selama ada view `asRaw` mana pun di basis data, `renameCollection()` secara konservatif menolak mengganti nama tabel lain karena dependensi SQL tidak dapat dianalisis secara statis.

## Kapabilitas lintas basis data dan perintah cache lokal

### Matriks kapabilitas basis data

Pada waktu berjalan, baca `db.connection('main').capabilities` untuk memeriksa 10 flag kapabilitas skema pada koneksi saat ini:

| Flag kapabilitas | SQLite | PostgreSQL | MySQL / MariaDB | SQL Server | Oracle | Dameng<br><span class="edition-badge professional" title="Tersedia di edisi Professional dan Enterprise">Professional+</span> | KingbaseES<br><span class="edition-badge professional" title="Tersedia di edisi Professional dan Enterprise">Professional+</span> | OceanBase<br><span class="edition-badge professional" title="Tersedia di edisi Professional dan Enterprise">Professional+</span> |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| `schemas` | Tidak | Ya | Tidak | Ya | Ya | Tidak | Ya | Tidak |
| `views` | Ya | Ya | Ya | Ya | Ya | Ya | Ya | Ya |
| `replaceView` | Ya | Ya | Ya | Ya | Ya | Ya | Ya | Ya |
| `materializedViews` | Tidak | Ya | Tidak | Tidak | Ya | Tidak | Ya | Tidak |
| `refreshMaterializedViews` | Tidak | Ya | Tidak | Tidak | Ya | Tidak | Ya | Tidak |
| `foreignKeys` | Ya | Ya | Ya | Ya | Ya | Ya | Ya | Ya |
| `deferrableConstraints` | Tidak | Ya | Tidak | Tidak | Ya | Tidak | Ya | Tidak |
| `partialIndexes` | Ya | Ya | Tidak | Ya | Tidak | Tidak | Ya | Tidak |
| `nativeTypes` | Tidak | Ya | Ya | Ya | Ya | Ya | Ya | Ya |
| `comments` | Tidak | Ya | Ya | Ya | Ya | Ya | Ya | Ya |

Builder secara default menggunakan strategi **peringatan terlebih dahulu (warning-first)**: saat menemui fitur yang tidak didukung basis data target, Builder mencatat detail penurunan tingkat atau pelompatan di `BuilderResult.warnings` (misalnya komentar, batasan deferrable, indeks parsial reguler, dan tipe `native` diturunkan secara aman dengan tingkat keparahan `warning`, sedangkan item yang tidak dapat diturunkan secara aman, seperti batasan unik parsial, batasan cek, dan materialized view, dilewati dengan tingkat keparahan `unsafe`). Kirimkan `{ strict: true }` pada migrasi kritis atau CI untuk melempar `UnsupportedCapabilityError` dan memblokir eksekusi jika muncul peringatan apa pun.

### Perintah cache lokal dan handle runtime

Setelah menjalankan `pnpm nocobase db apply` pada koneksi terkelola (`managed`), NocoBase secara otomatis memperbarui berkas cache lokal di bawah `database/<connection>/collections/` (artefak hasil generate; jangan diedit secara manual). Perintah pemeriksaan dan pemecahan masalah yang umum digunakan:

```bash
# Verifikasi bahwa cache collections lokal cocok dengan basis data saat ini
pnpm nocobase collections generate --connection main --check

# Buat ulang cache collections lokal
pnpm nocobase collections generate --connection main

# Diagnosis resolusi Collection, konflik penamaan, metadata yatim, dan masalah relasi
pnpm nocobase collections doctor --connection main
```

Saat kode sisi server perlu membaca atau memelihara metadata secara terprogram (tanpa menjalankan DDL), koneksi menyediakan tiga handle berlapis (koneksi terbatas di dalam migrasi dan seed tidak menyertakan dua yang pertama):

- **`connection.collections`**: Membaca definisi lengkap hasil penggabungan (struktur fisik + metadata) berdasarkan nama logis (`get()`, `list()`, `validateRelations()`, `diagnose()`). Panggil `refresh()` setelah alat eksternal memodifikasi basis data secara langsung.
- **`connection.collectionMetadata`**: Membaca dan menulis metadata tambahan (seperti judul, deskripsi, relasi, dan pelengkap tipe logis, dengan pemeriksaan konkurensi optimistik `expectedRevision`) tanpa mengubah struktur tabel fisik.
- **`connection.schemaInspector`**: Melakukan introspeksi hanya-baca secara langsung pada struktur basis data fisik yang mendasarinya berdasarkan nama tabel fisik dan skema fisik.

## Langkah selanjutnya

- [Migrasi basis data](migrations.md): susun pembuatan Collection, perubahan struktur, dan pengisian balik (backfill) data ke dalam tugas migrasi yang terlacak
- [Membaca dan menulis dengan Repository](repositories.md): lakukan CRUD bisnis dan pemfilteran otorisasi menggunakan Collection, enum, field temporal, dan relasi yang telah didefinisikan
- [Koneksi dan dialek basis data](connections-and-dialects.md): konfigurasikan driver basis data, parameter koneksi, dan persyaratan versi
- [Menghubungkan basis data eksternal](external-databases.md): konfigurasikan basis data terkelola tambahan atau tulis pemetaan penamaan dan metadata untuk basis data eksternal yang sudah ada
