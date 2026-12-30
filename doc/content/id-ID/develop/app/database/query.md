---
title: Kueri tingkat rendah dengan Query
metaDescription: "Tulis kueri dan penulisan SQL portabel lintas basis data dengan QueryAdapter @nocobase/db: selectFrom, ekspresi where, join, agregat dan pengelompokan, pagar pengaman penulisan seluruh tabel, pemakaian ulang immutable dan inspeksi kompilasi, serta aturan presisi BIGINT/DECIMAL."
---

**Query** (`QueryAdapter`) adalah query builder lapisan basis data di `@nocobase/db`, dengan API bergaya Kysely untuk menulis kueri dan mutasi SQL yang tetap portabel di berbagai basis data. Utamakan [Repository](repositories.md) untuk catatan dan relasi Collection reguler; beralihlah ke Query saat Anda membutuhkan laporan multi-tabel kompleks tanpa relasi terdaftar, hasil pengelompokan berpaginasi, subkueri, atau backfill data massal di dalam migrasi.

## Titik masuk dan batasan lapisan

```ts
import { databaseManagerToken } from '@nocobase/db';

const db = container.resolve(databaseManagerToken);
const query = db.query(); // Koneksi default; gunakan db.query('analytics') untuk koneksi bernama

await db.transaction(async (tx) => {
  // Catatan: db.query() adalah metode di luar transaksi, sedangkan tx.query adalah properti di dalam transaksi
  await tx.query.selectFrom('orders').selectAll().limit(10).execute();
});
```

Sebelum menggunakan Query, pahami dengan jelas batasannya terhadap Repository:

- **Tidak membaca metadata Collection**: mengabaikan relasi terdaftar, penimpaan penamaan tingkat Collection (`collection.naming(...)`), dan field optimistic-lock.
- **Tidak menerapkan kebijakan otorisasi secara otomatis**: tidak memiliki `withPolicy()`; pemanggil wajib menulis sendiri seluruh isolasi tenant, filter visibilitas, dan proyeksi field pada `where` dan `select`.
- **Tidak memancarkan event perubahan data**: penulisan melalui `query` tidak memicu [Event perubahan data](events.md).
- **Tidak ada titik masuk SQL mentah**: hanya jika sintaks khusus dialek benar-benar tidak terhindarkan (seperti pembuatan indeks konkuren di PostgreSQL) Anda boleh mengambil klien driver yang mendasarinya melalui `await connection.client()`, tanpa jaminan portabilitas lintas basis data.

## Mengkueri data

### Pemilihan field dan metode terminal

`selectFrom(table)` mendukung array nama kolom, callback ekspresi, dan `selectAll()`, dengan `distinct()` untuk deduplikasi:

```ts
const rows = await db
  .query()
  .selectFrom('orders')
  .select(['id', 'orderNo', 'amount', 'createdAt'])
  .where('status', '=', 'paid')
  .orderBy('createdAt', 'desc')
  .limit(20)
  .execute();
```

Metode terminal yang umum digunakan:

| Metode terminal | Nilai kembali |
| --- | --- |
| `execute()` | Array dari seluruh baris yang cocok |
| `executeTakeFirst()` | Baris pertama yang cocok atau `undefined` |
| `executeTakeFirstOrThrow()` | Baris pertama yang cocok; melempar galat jika tidak ada yang cocok |
| `value(column)` | Nilai tunggal dari kolom yang ditentukan pada baris pertama |
| `pluck(column)` | Array nilai untuk kolom yang ditentukan di seluruh baris yang cocok |
| `exists()` | `boolean` |

### Kondisi dan penyusunan ekspresi

Kondisi sederhana menggunakan `where(lhs, op, rhs)` **tiga argumen** dengan operator portabel `=`, `!=`, `<>`, `>`, `>=`, `<`, `<=`, `in`, `not in`, `is`, `is not`, `like`, dan `not like`. Query bukan Knex; **jangan** menggunakan `where(col, val)` dua argumen atau helper seperti `orWhere`, `whereIn`, atau `whereNull`.

Susun logika boolean kompleks, pola `LIKE` ter-escape, dan subkueri menggunakan bentuk callback `where((eb) => ...)`:

```ts
const matched = await db
  .query()
  .selectFrom('orders')
  .select(['id', 'orderNo', 'amount'])
  .where((eb) =>
    eb.and([
      eb('status', 'in', ['paid', 'shipped']),
      eb.or([
        eb('amount', '>=', '500.00'),
        // escapedLike menggunakan ! sebagai karakter escape, mencocokkan prefiks literal vip_ alih-alih wildcard satu karakter
        eb.fn.escapedLike(eb.fn.lower('orderNo'), eb.val('vip!_%')),
      ]),
      eb.exists(
        eb
          .selectFrom('orderItems')
          .select('id')
          .whereRef('orderItems.orderId', '=', 'orders.id'),
      ),
    ]),
  )
  .execute();
```

`eb.between(col, start, end)`, `eb.not(...)`, `eb.parens(...)`, dan `whereRef(lhs, op, rhs)` juga portabel di seluruh basis data.

### Join multi-tabel

Query mendukung `innerJoin`, `leftJoin`, `rightJoin`, dan `crossJoin`, menerima baik pasangan kolom join maupun callback untuk kondisi join majemuk:

```ts
const report = await db
  .query()
  .selectFrom('orders')
  .innerJoin('customers', 'customers.id', 'orders.customerId')
  .select([
    'orders.id',
    'orders.orderNo',
    'orders.amount',
    'customers.name',
  ])
  .where('orders.paid', '=', true)
  .execute();
```

### Agregasi, pengelompokan, pengurutan, dan paginasi

Gabungkan `select((eb) => [...])` dan `eb.fn` (`count`, `countAll`, `sum`, `avg`, `min`, `max`, masing-masing mendukung `.as(alias)` dan `.distinct()`) dengan `groupBy`, `having`, `orderBy`, `limit`, dan `offset` untuk laporan analitik kompleks:

```ts
const stats = await db
  .query()
  .selectFrom('orders')
  .select((eb) => [
    'status',
    eb.fn.countAll().as('orderCount'),
    eb.fn.sum('amount').as('totalAmount'),
  ])
  .groupBy('status')
  .having((eb) => eb(eb.fn.countAll(), '>=', 5))
  .orderBy('orderCount', 'desc')
  .limit(10)
  .offset(0)
  .execute();
```

## Menulis data dan pagar pengaman

```ts
// insertInto().values() menerima satu objek maupun array objek
await db
  .query()
  .insertInto('orders')
  .values({ orderNo: 'SO-1001', amount: '99.50', status: 'draft', paid: false })
  .execute();

await db
  .query()
  .updateTable('orders')
  .set({ status: 'paid', paid: true })
  .where('orderNo', '=', 'SO-1001')
  .execute();

await db
  .query()
  .deleteFrom('orders')
  .where('status', '=', 'cancelled')
  .execute();
```

- **Nilai kembali dan upsert**: `insertInto`, `updateTable`, dan `deleteFrom` mengembalikan objek hasil yang memuat jumlah baris terdampak (`insertedCount`, `updatedCount`, `deletedCount`). Query tidak menyediakan upsert lintas basis data; gunakan `upsertOne()` pada [Repository](repositories.md) saat Anda membutuhkan perilaku upsert.
- **Pagar pengaman penulisan seluruh tabel**: `updateTable()` dan `deleteFrom()` menolak eksekusi jika dipanggil tanpa klausa `where` guna mencegah pembaruan atau penghapusan seluruh tabel secara tidak sengaja; rantaikan `.allowAllRows()` secara eksplisit hanya ketika Anda memang bermaksud memengaruhi setiap baris.
- **Backfill massal dalam migrasi**: saat menulis [Migrasi basis data](migrations.md), jalankan backfill historis berbasis himpunan langsung melalui `up({ query })` agar migrasi tidak terikat pada definisi Collection yang mungkin berubah di masa depan; pembaruan seluruh tabel tanpa filter tetap memerlukan `.allowAllRows()`.

## Pemakaian ulang kueri, debugging kompilasi, dan presisi numerik

### Pemakaian ulang immutable dan inspeksi kompilasi

Query builder bersifat immutable, sehingga Anda dapat menurunkan kueri detail dan kueri hitung dengan aman dari satu basis bersama (mendukung `clearSelect()`, `clearWhere()`, `clearJoins()`, `clearOrderBy()`, `clearLimit()`, dan `clearOffset()`). Panggil `.compile()` untuk memeriksa `{ sql, parameters }` yang dihasilkan demi keperluan debugging atau asersi pengujian:

```ts
const base = db
  .query()
  .selectFrom('orders')
  .select(['id', 'orderNo', 'amount'])
  .where('status', '=', 'paid')
  .orderBy('createdAt', 'desc');

const rows = await base.limit(20).offset(0).execute();

const countQuery = base
  .clearSelect()
  .clearOrderBy()
  .select((eb) => [eb.fn.countAll().as('total')]);

const { sql, parameters } = countQuery.compile();
const totalRow = await countQuery.executeTakeFirst();
```

### Normalisasi penamaan dan presisi `BIGINT` / `DECIMAL`

- **Normalisasi penamaan tingkat koneksi**: Query menerima pengenal logis relatif terhadap koneksi (seperti `orders` dan `orderNo`) lalu otomatis menerapkan pengaturan `underscored` dan `tablePrefix` koneksi. Jangan menambahkan prefiks koneksi secara manual, dan ingat bahwa Query tidak membaca penimpaan `tablePrefix` lokal tingkat Collection.
- **`BIGINT` mengembalikan string**: pada driver default, kolom fisik `BIGINT` (termasuk alias dan kolom hasil join) secara konsisten dikembalikan sebagai string eksak agar nilai di atas `Number.MAX_SAFE_INTEGER` tidak pernah kehilangan presisi. Di SQLite, kolom `INTEGER` auto-increment tidak dapat dibedakan sebagai `bigInt` logis pada lapisan Query; gunakan Repository saat pendekodean berdasarkan tipe Collection logis diperlukan.
- **`DECIMAL` mengembalikan string**: kolom `DECIMAL` dan hasil agregat secara konsisten dikembalikan sebagai string atau `null` (tanpa memaksakan pemformatan nol akhir yang seragam, sehingga `'42.00'` dan `'42'` bernilai sama secara numerik). Hindari mengonversi nilai moneter secara sembarangan menggunakan `Number()`.

## Dokumentasi terkait

- CRUD bisnis standar dengan pemuatan relasi dan penerapan kebijakan izin: [Membaca dan menulis dengan Repository](repositories.md)
- Jalankan beberapa kueri secara atomik di dalam transaksi basis data: [Transaksi](transactions.md)
- Perbedaan dialek, driver koneksi, dan kueri pada basis data eksternal: [Koneksi dan dialek basis data](connections-and-dialects.md), [Menghubungkan basis data eksternal](external-databases.md)
