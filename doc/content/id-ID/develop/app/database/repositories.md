---
title: Membaca dan menulis dengan Repository
metaDescription: "Baca dan tulis catatan bisnis dengan Repository @nocobase/db: pemfilteran kueri dan paginasi kursor, iterasi streaming asinkron, agregasi dan pengelompokan, CRUD serta penulisan relasi bersarang, optimistic locking, dan pengikatan kebijakan."
---

**Repository** adalah lapisan akses data utama untuk kode server aplikasi. Dibangun di atas metadata Collection, Repository secara otomatis menangani nama field logis, pemetaan penamaan, keempat jenis relasi, optimistic locking, dan kebijakan otorisasi. Contoh di bawah ini menggunakan model `customers`, `orders`, `orderItems`, `tags`, dan `orderTags` yang didefinisikan di [Collection dan field](collections.md).

## Mendapatkan Repository dan memilih lapisan yang tepat

Lakukan resolve `databaseManagerToken` dari container di dalam rute server atau layanan bisnis, lalu minta Repository berdasarkan nama logis Collection-nya:

```ts
import { databaseManagerToken } from '@nocobase/db';

const db = container.resolve(databaseManagerToken);
const orders = db.repository('orders');
const analyticsOrders = db.connection('analytics').repository('orders');
```

Di dalam callback transaksi, selalu peroleh instans dari parameter callback `tx.repository(...)`, bukan `db.repository(...)` di luar transaksi (lihat [Transaksi](transactions.md)).

| Kasus penggunaan | Titik masuk yang disarankan |
| --- | --- |
| CRUD catatan bisnis, pembacaan relasi, penulisan relasi bersarang | **Repository** |
| Kebijakan otorisasi tingkat baris/field (`withPolicy`), optimistic locking, event perubahan | **Repository** |
| Join pelaporan kompleks tanpa relasi terdaftar, subkueri, atau backfill migrasi massal | [Kueri tingkat rendah dengan Query](query.md) |
| Membuat atau mengubah tabel, menambahkan indeks dan foreign key | [CollectionBuilder](collections.md) di dalam migrasi |

## Mengkueri catatan

### Metode kueri umum

| Metode | Deskripsi dan catatan |
| --- | --- |
| `findOne(options)` | Mengembalikan catatan pertama yang cocok atau `null`; memerlukan `filter` atau `sort` yang tidak kosong |
| `findMany(options)` | Mengembalikan `RepositoryQuery<T>` yang dapat di-await langsung menjadi array atau di-stream dengan `for await` |
| `count(options?)` | Menghitung catatan yang cocok; kueri daftar dan jumlah total sebaiknya berbagi `withPolicy` dan `filter` yang persis sama |
| `exists(options?)` | Mengembalikan `boolean` yang menunjukkan apakah ada catatan yang cocok |

### Pemfilteran, pemilihan field, dan pembacaan relasi

Untuk predikat kesetaraan sederhana, berikan objek biasa secara langsung (seperti `orders.findOne({ filter: { orderNo: 'SO-2026-001' } })`). Untuk kondisi kompleks, proyeksi field, dan pembacaan relasi, gunakan bentuk callback yang aman terhadap tipe:

```ts
const keyword = 'SO-2026';

const list = await orders.findMany({
  filter: (f) => {
    const conditions = [f.string('status').eq('paid')];
    if (keyword) {
      conditions.push(f.string('orderNo').includes(keyword));
    }
    return f.and(conditions);
  },
  select: (s) =>
    s
      .fields('id', 'orderNo', 'amount', 'createdAt')
      .include('customer', (c) => c.fields('id', 'name'))
      .include('items', (items) =>
        items
          .fields('id', 'productId', 'quantity')
          .sort((sort) => sort.field('id').asc())
          .limit(20),
      ),
  sort: (s) => [s.field('createdAt').desc(), s.field('id').desc()],
  limit: 20,
  offset: 0,
});
```

- `select` mencantumkan secara eksplisit field yang akan dikembalikan; klausa relasi `include()` sama-sama diatur oleh kebijakan otorisasi dan tidak pernah mengekspos field yang tidak diizinkan pada Collection target.
- Saat Anda memerlukan baris representatif yang dideduplikasi berdasarkan field tertentu, kirimkan `distinct` lalu padukan dengan paginasi.

### Pengurutan, paginasi, dan iterasi streaming

- **Paginasi offset (`limit` + `offset`)**: cocok untuk navigasi nomor halaman standar di tampilan admin; selalu tempatkan primary key di urutan terakhir `sort` guna menjamin urutan halaman yang stabil.
- **Paginasi kursor (`cursor` + `direction`)**: cocok untuk paginasi dalam (deep pagination) serta penyisipan atau penghapusan konkuren, melanjutkan dari batas eksklusif pada nilai pengurutan (saling mengecualikan dengan `offset`):

```ts
const nextPage = await orders.findMany({
  sort: (s) => [s.field('createdAt').desc(), s.field('id').desc()],
  cursor: { createdAt: lastRow.createdAt, id: lastRow.id },
  direction: 'forward', // Kirimkan 'backward' untuk mundur halaman sambil mempertahankan urutan sortir asli
  limit: 20,
});
```

Paginasi kursor memerlukan `sort` eksplisit tidak kosong yang hanya terdiri dari field skalar non-nullable pada tabel saat ini dan menyertakan primary key atau unique key lengkap. Kunci di dalam `cursor` harus cocok persis dengan field pengurutan.

- **Iterasi streaming**: `findMany()` tidak memiliki metode `stream()` terpisah; lakukan iterasi langsung dengan `for await (const row of orders.findMany(...))` untuk mengonsumsi catatan sesuai permintaan tanpa memuat set hasil besar ke memori sekaligus. Perhatikan bahwa satu instans `RepositoryQuery` hanya dapat dikonsumsi sekali (menggunakannya ulang melempar `QUERY_ALREADY_CONSUMED`), dan kueri yang dibuat di dalam transaksi harus selesai dikonsumsi sebelum transaksi berakhir.

### Agregasi dan pengelompokan

Untuk analitik rutin, gunakan `aggregate()` dan `groupBy()` secara langsung tanpa perlu turun ke SQL mentah:

```ts
const summary = await orders.aggregate({
  filter: { status: 'paid' },
  aggregate: (a) => ({
    orderCount: a.count(),
    totalAmount: a.sum('amount'),
    avgAmount: a.avg('amount'),
    maxAmount: a.max('amount'),
  }),
});

const byStatus = await orders.groupBy({
  by: ['status'],
  aggregate: (a) => ({
    orderCount: a.count(),
    totalAmount: a.sum('amount'),
  }),
  having: (f) => f.number('orderCount').gte(2),
  sort: (s) => s.field('orderCount').desc(),
});
```

- `count()` mengembalikan bilangan bulat aman `number`; `sum()` dan `avg()` mengembalikan string untuk kolom integer dan `decimal` guna menjaga presisi, serta mengembalikan `number` untuk kolom `float` dan `double`. Pada rentang kosong, `count` bernilai `0` dan semua agregat lainnya bernilai `null`.
- Di dalam `groupBy()`, `having` dan `sort` hanya berlaku pada field `by` dan alias agregat, sementara `limit`, `offset`, dan `cursor` tidak didukung (gunakan [Kueri tingkat rendah dengan Query](query.md) saat Anda perlu memaginasi hasil pengelompokan).

## Menulis catatan dan relasi bersarang

### Metode penulisan umum

| Metode | Opsi inti | Nilai kembali dan pagar pengaman |
| --- | --- | --- |
| `createOne` | `values`, `select?`, `meta?` | Mengembalikan `{ record, createdTargets, version? }` |
| `createMany` | `values: [...]`, `select?`, `meta?` | Mengembalikan `{ createdCount, records? }`; tidak mendukung penulisan relasi bersarang |
| `updateOne` | `filter`, `values`, `ifVersion?`, `select?`, `meta?` | Harus cocok tepat 1 baris dalam cakupan; mengembalikan `{ record, createdTargets, version? }` |
| `updateMany` | `filter`, `values`, `all?`, `select?`, `meta?` | Mengembalikan `{ updatedCount, records? }`; menolak pembaruan seluruh tabel tanpa filter secara default kecuali `all: true` diberikan secara eksplisit |
| `upsertOne` | `filter`, `create`, `update`, `ifVersion?` | `filter` harus berupa predikat kesetaraan pada primary key atau unique key lengkap, `create` harus menyertakan nilai kunci tersebut, dan `ifVersion` hanya membatasi cabang pembaruan; tidak ada `upsertMany` |
| `deleteOne` | `filter`, `select?`, `meta?` | Harus cocok tepat 1 baris; mengembalikan `{ deleted: true, record? }` |
| `deleteMany` | `filter`, `all?`, `select?`, `meta?` | Mengembalikan `{ deletedCount, records? }`; menolak penghapusan seluruh tabel tanpa filter secara default |

Contoh umum pembuatan satu catatan, pembaruan dengan optimistic locking, dan penghapusan:

```ts
// 1. Buat satu catatan dan kembalikan hanya field yang diperlukan
const created = await orders.createOne({
  values: { orderNo: 'SO-2026-001', status: 'draft', amount: '199.00' },
  select: (s) => s.fields('id', 'orderNo', 'status', 'version'),
});

// 2. Perbarui dengan versi optimistic-lock (melempar VERSION_CONFLICT / HTTP 409 pada editan konkuren)
await orders.updateOne({
  filter: { id: created.record.id },
  ifVersion: created.version,
  values: { status: 'paid' },
});

// 3. Hapus satu catatan
await orders.deleteOne({
  filter: { id: created.record.id },
});
```

### Penulisan relasi bersarang

Di dalam `values` pada `createOne`, `updateOne`, dan `upsertOne`, Anda dapat memodifikasi relasi yang telah dideklarasikan secara langsung; keseluruhan panggilan selesai secara atomik di dalam transaksi:

```ts
await orders.updateOne({
  filter: { id: orderId },
  values: {
    customer: { connect: { id: customerId } },
    items: {
      create: [{ productId: 101, quantity: 2 }],
      delete: [{ id: removedItemId }],
    },
    tags: {
      connect: [{ id: tagId, through: { note: 'VIP' } }],
    },
  },
  select: (s) => s.fields('id', 'status'),
});
```

Aksi relasi yang didukung mencakup `connect`, `disconnect`, `create`, `update`, `upsert`, `delete`, dan `set` (mengganti seluruh himpunan target). Saat menangani permintaan eksternal, selalu batasi aksi yang diizinkan dan field bersarang secara ketat melalui allowlist `relations` pada kebijakan otorisasi Anda.

### Optimistic locking, metadata event, dan pra-validasi

- **Optimistic locking (`ifVersion`)**: pada Collection yang mendeklarasikan `optimisticLock('version')`, kirimkan versi saat ini sebagai `ifVersion` saat memperbarui; jika penulisan lain memodifikasi catatan secara bersamaan, Repository melempar `VERSION_CONFLICT` (HTTP `409`).
- **Metadata event (`meta`)**: semua metode penulisan menerima `meta`, yang bekerja bersama `defineRepositoryEventMeta()` untuk meneruskan aktor atau asal permintaan ke listener [Event perubahan data](events.md).
- **Kapabilitas lanjutan (pembungkus API generik)**: saat membangun lapisan formulir atau endpoint generik, gunakan `describeMutation()` untuk memeriksa kardinalitas relasi dan aksi yang diizinkan, serta `validateMutation()` untuk memvalidasi bentuk input sebelum menulis ke basis data (tidak menggantikan batasan basis data maupun pemeriksaan otorisasi).

## Mengikat kebijakan dan allowlist penulisan

Secara default, Repository **tidak menyimpulkan pengguna saat ini maupun izin secara otomatis**. Saat menangani permintaan eksternal, peroleh `RepositoryPolicy` terlebih dahulu lalu ikat cakupan baris dan allowlist field dengan `withPolicy()`.

### Bekerja bersama lapisan otorisasi (disarankan)

Di dalam rute server, teruskan kebijakan yang dihasilkan oleh guard otorisasi langsung ke `withPolicy()` alih-alih merakit objek aturan secara manual (lihat [Otorisasi](../server/authorization.md)):

```ts
const policy = await c.var.authz.policy(ORDERS_VIEW);
const scopedOrders = db.repository('orders').withPolicy(policy);

const rows = await scopedOrders.findMany({ limit: 20 });
```

### Penyusunan manual dan kebijakan tingkat koneksi

Pada pekerjaan mandiri, pengujian, atau skenario yang mempersempit akses lebih jauh berdasarkan kondisi bisnis, Anda juga dapat memberikan objek kebijakan secara manual:

```ts
const scopedOrders = db.repository('orders').withPolicy({
  read: { scope: { customerId }, fields: ['id', 'orderNo', 'status', 'amount', 'version'] },
  create: {
    scope: { customerId },
    defaults: { customerId },
    fields: ['orderNo', 'amount'],
  },
  update: { scope: { customerId }, fields: ['status', 'amount'] },
  delete: false,
});
```

Ikuti empat aturan keamanan inti berikut saat mengikat kebijakan:

- **Deklarasikan keempat operasi secara eksplisit**: `read`, `create`, `update`, dan `delete` masing-masing harus dideklarasikan (`true`, `false`, atau objek dengan `scope`); `fields` dan `relations` merupakan allowlist, sehingga menghilangkannya berarti menolak akses.
- **Tidak ada kebocoran keberadaan data**: baris di luar `scope` berperilaku identik dengan baris yang tidak ada (`findOne` mengembalikan `null`, dan `updateOne` / `deleteOne` melempar `RECORD_NOT_FOUND`, HTTP `404`).
- **Verifikasi cakupan pasca-penulisan dan penegakan field**: catatan yang dibuat atau diperbarui harus tetap memenuhi `scope`, jika tidak penulisan di-rollback dan melempar `SCOPE_VIOLATION`; mengakses field atau relasi yang tidak diizinkan langsung melempar galat `403` terlarang.
- **Penurunan yang hanya mempersempit**: setelah diikat, `ScopedRepository` tidak lagi mengekspos `withPolicy()` dan hanya mengizinkan pembatasan lebih lanjut melalui `narrow(patch)`; untuk penulisan internal satu kali yang memerlukan pembatasan ekstra pada field atau aksi relasi, kirimkan `writePolicy` pada opsi metode penulisan.

Ketika satu permintaan menyentuh beberapa tabel dan mengoperasikan beberapa Repository di dalam transaksi, ikat peta kebijakan langsung di tingkat koneksi:

- **`connection.withPolicies(policies, principal)`**: meneruskan kebijakan per tabel yang terikat ke dalam transaksi secara otomatis sambil mempertahankan kapabilitas koneksi tingkat rendah.
- **`connection.restrict(policies, principal)`**: mengembalikan handle basis data terbatas yang hanya mengizinkan akses ke Collection yang tercantum dalam peta kebijakan, cocok untuk modul terisolasi atau tidak tepercaya.

## Dokumentasi terkait

- Definisikan collection logis, tipe field, dan relasi: [Collection dan field](collections.md)
- Tulis join kustom, CTE, dan agregasi pelaporan: [Kueri tingkat rendah dengan Query](query.md)
- Transaksi atomik, penguncian optimistik, dan peristiwa perubahan data: [Transaksi](transactions.md), [Event perubahan data](events.md)
- Hasilkan kebijakan cakupan baris dan daftar izin field dari penjaga otorisasi: [Otorisasi](../server/authorization.md)
