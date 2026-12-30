---
title: Event perubahan data
metaDescription: "Berlangganan event perubahan tingkat baris Repository NocoBase 3 (termasuk penulisan relasi bersarang) dengan connection.onRepositoryMutation: registrasi siklus hidup, semantik inTransaction dan afterCommit, optimasi penulisan massal keys: false, propagasi meta dan values, serta batasan multi-node."
---

Satu penulisan Repository dapat secara bersamaan memodifikasi catatan akar (root), catatan target terkait, dan tabel penghubung banyak-ke-banyak. `connection.onRepositoryMutation()` memungkinkan modul yang tertarik pada Collection tertentu berlangganan perubahan tingkat baris ini secara terpusat tanpa memancarkan notifikasi secara manual di setiap lokasi penulisan. Jika Anda hanya memerlukan pembersihan pasca-commit untuk satu lokasi penulisan yang sudah diketahui, pilihlah [`afterCommit` transaksi](transactions.md) yang lebih ringan.

## Berlangganan dan struktur event

### Registrasi, opsi, dan manajemen siklus hidup

Di dalam aplikasi atau plugin, biasanya lakukan resolve `databaseManagerToken` di dalam hook `boot()` atau `ready()` milik [ServiceProvider](../server/services-and-container.md) untuk mendaftarkan langganan, lalu panggil fungsi berhenti berlangganan yang dikembalikan di dalam `shutdown()` untuk melepaskan listener:

```ts
import type { Application } from '@nocobase/app-server/application';
import { databaseManagerToken } from '@nocobase/db';
import { ServiceProvider } from '@nocobase/service-provider';

export default class OrderEventsProvider extends ServiceProvider<Application> {
  readonly name = 'app/order-events';
  private off?: () => void;

  override async boot(): Promise<void> {
    if (!this.app.container.has(databaseManagerToken)) return;
    const db = this.app.container.resolve(databaseManagerToken);

    this.off = db.connection('main').onRepositoryMutation(
      {
        id: 'order-change-watcher',
        collections: ['orders', 'orderItems'],
      },
      {
        afterCommit: async (events) => {
          for (const event of events) {
            if (event.granularity !== 'rows') continue;
            for (const change of event.changes) {
              console.log(change.collection, change.kind, change.key);
            }
          }
        },
      },
    );
  }

  override async shutdown(): Promise<void> {
    this.off?.();
    this.off = undefined;
  }
}
```

Opsi langganan:

| Opsi | Default | Deskripsi |
| --- | --- | --- |
| `collections` | Wajib | Array tidak kosong berisi nama logis Collection; terpicu setiap kali salah satu Collection yang tercantum disentuh |
| `id` | Tidak ada | Pengenal diagnostik yang ditampilkan dalam konteks callback galat dan output `explainRepositoryEvents()` |
| `keys` | `true` | Apakah penulisan massal harus mengumpulkan kunci tingkat baris; setel ke `false` saat Anda hanya perlu mengetahui tabel berubah, guna menghindari overhead penguncian baris |
| `values` | `false` | Apakah perubahan `created` / `updated` menyertakan nilai tulis logis yang dinormalisasi (perhatikan paparan field sensitif; aktifkan hanya bila diperlukan) |

Langganan melekat pada koneksi akar dan dibagikan ke seluruh koneksi transaksi serta koneksi `withPolicies()` yang diturunkan darinya, sementara koneksi bernama yang berbeda tetap independen (handle terbatas dari `restrict()` tidak mengekspos `onRepositoryMutation()`). Ketika tidak ada langganan yang cocok pada suatu Collection, penulisan Repository tidak menimbulkan overhead tambahan sama sekali.

### Payload event dan perubahan tingkat baris

Mengeksekusi pembaruan satu baris pada `orders` (`updateOne({ filter: { id: 'order-1' }, values: { status: 'paid' } })`) mengirimkan array event berikut ke `afterCommit`:

```json
[
  {
    "operationId": "8f2b8a34-4a62-4e7d-9b30-1f8e7a5a1c20",
    "connection": "main",
    "collection": "orders",
    "operation": "updateOne",
    "scope": "connection",
    "meta": {},
    "granularity": "rows",
    "changes": [
      {
        "collection": "orders",
        "kind": "updated",
        "key": { "id": "order-1" },
        "fields": ["status"]
      }
    ]
  }
]
```

- **Field umum**: `operationId` mengidentifikasi panggilan secara unik (penulisan berantai yang dipicu di dalam listener juga menyertakan `parentOperationId`); `collection` adalah Collection akar titik masuk; `operation` adalah nama metode penulisan Repository; `scope` menunjukkan apakah penulisan berjalan di dalam transaksi eksplisit (`'transaction'`) atau panggilan implisit tunggal (`'connection'`).
- **Dua granularitas**: `granularity === 'rows'` membawa `changes: RowChange[]`; `granularity === 'count'` hanya membawa jumlah baris terdampak `count`. Selalu periksa `event.granularity === 'rows'` sebelum mengakses `event.changes`.
- **`key` dan `fields`**: `key` berasal dari primary key tabel atau batasan unik pertama yang seluruh kolomnya non-null; `fields` mencantumkan nama field logis yang ditulis dalam panggilan tersebut (termasuk field versi saat optimistic locking aktif); perubahan `deleted` tidak menyertakan `fields` maupun `values`.

### Pemetaan event untuk penulisan relasi bersarang

Saat penulisan satu baris memodifikasi beberapa relasi sekaligus, seluruh baris akar, anak, dan tabel penghubung yang terdampak digabungkan ke dalam array `changes` pada event yang sama:

| Tipe relasi | Aksi relasi | `RowChange` dalam event |
| --- | --- | --- |
| `belongsTo` | `connect` / `disconnect` | Field foreign key sumber dicatat sebagai `updated` (tabel target tidak tersentuh) |
| `belongsTo` | `create` / `delete` | Tabel target dicatat sebagai `created` / `deleted`; field foreign key sumber dicatat sebagai `updated` |
| `hasOne` / `hasMany` | `create` / `delete` | Tabel target dicatat sebagai `created` / `deleted` |
| `hasOne` / `hasMany` | `connect` / `disconnect` / `set` | Field foreign key target dicatat sebagai `updated` |
| `belongsToMany` | `connect` / `create` | Baris tabel penghubung dicatat sebagai `created` (memperbarui field payload pada tautan yang sudah ada dicatat sebagai `updated`); `create` juga mencatat target sebagai `created` |
| `belongsToMany` | `disconnect` / penghapusan `set` | Baris tabel penghubung dicatat sebagai `deleted` |
| `belongsToMany` | `delete` | Baris target dan baris tabel penghubung yang mereferensikannya seluruhnya dicatat sebagai `deleted` |

> [!NOTE]
> - **Aturan `key` tabel penghubung banyak-ke-banyak**: `key` tabel penghubung selalu tersusun dari kedua foreign key (seperti `{ orderId, tagId }`), terlepas dari apakah tabel penghubung mendefinisikan primary key sendiri.
> - **Pencocokan dan pemfilteran langganan**: pencocokan mengevaluasi Collection akar ditambah setiap Collection yang benar-benar ditulisi di `changes`. Misalnya, `customer: { connect }` hanya memodifikasi `orders.customerId` tanpa menulis ke `customers`, sehingga tidak memicu listener yang hanya berlangganan `customers`. Untuk mengamati perubahan tautan pesanan-tag, berlanggananlah ke tabel penghubung `orderTags`, lalu filter `event.changes` berdasarkan `change.collection` di dalam listener Anda.

## `inTransaction` dan `afterCommit`

Sediakan setidaknya salah satu dari `inTransaction` atau `afterCommit` saat mendaftarkan langganan. Beberapa langganan pada fase yang sama ditunggu secara berurutan sesuai urutan registrasi:

| Fase | Waktu dan argumen | Konsekuensi galat | Kasus penggunaan umum |
| --- | --- | --- | --- |
| `inTransaction(event, tx)` | Setelah penulisan panggilan selesai, sebelum transaksi berakhir; menerima satu event dan **koneksi transaksi saat ini** | Membatalkan listener berikutnya, membatalkan `afterCommit` panggilan ini, dan melakukan rollback transaksi | Baris log audit dalam transaksi yang sama, tabel turunan, catatan outbox, atau validasi invarian pasca-penulisan |
| `afterCommit(events, rootConn)` | Setelah transaksi terluar di-commit; menerima array seluruh event yang cocok dari transaksi tersebut dan **koneksi akar** | Tidak melakukan rollback atas data yang sudah di-commit maupun memengaruhi langganan lain; diteruskan ke `onRepositoryEventError` | Pembatalan validitas cache bersama, pengiriman pekerjaan latar belakang, notifikasi dorong realtime |

### Validasi pasca-penulisan, audit dalam transaksi yang sama, dan pengiriman pasca-commit

Gunakan `inTransaction` untuk memvalidasi status pasca-penulisan dan melempar galat guna melakukan rollback, atau menulis log audit secara atomik bersama mutasi bisnis:

```ts
db.connection('main').onRepositoryMutation(
  { id: 'order-audit-and-guard', collections: ['orders'] },
  {
    inTransaction: async (event, tx) => {
      if (event.granularity !== 'rows') return;

      for (const change of event.changes) {
        if (change.collection !== 'orders') continue;

        // Validasi pasca-penulisan: tolak penghapusan pesanan jika masih ada item tertunda
        if (change.kind === 'deleted') {
          const hasPendingItems = await tx.repository('orderItems').exists({
            filter: { orderId: String(change.key.id), status: 'pending' },
          });
          if (hasPendingItems) {
            throw new Error(`Pesanan ${String(change.key.id)} masih memiliki item tertunda.`);
          }
        }
      }

      // Catat baris audit dalam transaksi yang sama dengan penulisan bisnis
      await tx.repository('auditLogs').createMany({
        values: event.changes.map((change) => ({
          operationId: event.operationId,
          collection: change.collection,
          kind: change.kind,
          recordKey: change.key,
          fields: change.fields ?? [],
        })),
      });
    },
  },
);
```

`@nocobase/db` secara sengaja tidak menyediakan fase `before` maupun hook event yang memodifikasi `values`: nilai default, codec, dan allowlist penulisan menjadi tanggung jawab definisi Collection dan [kebijakan](repositories.md#mengikat-kebijakan-dan-allowlist-penulisan). Saat Anda perlu menolak penulisan, periksa kondisi pasca-penulisan di `inTransaction` lalu lempar galat; baik penghapusan satu baris, `deleteMany` massal, maupun penghapusan bersarang dari tabel induk tidak dapat memintasnya.

Gunakan `afterCommit` untuk notifikasi pasca-commit asinkron atau pengantrean pekerjaan; beberapa penulisan dalam satu transaksi luar digabungkan menjadi satu array `events` yang terurut:

```ts
db.connection('main').onRepositoryMutation(
  { id: 'order-search-sync', collections: ['orders', 'orderItems'] },
  {
    afterCommit: async (events) => {
      const ids = new Set<string>();
      for (const event of events) {
        if (event.granularity !== 'rows') continue;
        for (const change of event.changes) {
          if (change.collection === 'orders') ids.add(String(change.key.id));
        }
      }
      for (const orderId of ids) {
        await jobExecutor.addJob(new ReindexOrderJob({ orderId }));
      }
    },
  },
);
```

### Aturan transaksi, kebijakan, dan rekursi

- **Rollback dan savepoint**: saat transaksi luar melakukan rollback, `afterCommit` tidak berjalan; saat savepoint `tx.transaction()` bersarang melakukan rollback, hanya event di dalam savepoint tersebut yang dibuang. Di dalam transaksi eksplisit, jangan pernah menelan pengecualian `inTransaction` dengan `try / catch` lalu tetap melakukan commit (SQL yang telah dieksekusi akan tetap di-commit padahal `afterCommit` sudah dibatalkan); bungkus langkah opsional dalam savepoint `tx.transaction()` bersarang sebagai gantinya.
- **Tidak mewarisi kebijakan pemanggil**: penulisan yang dilakukan melalui `withPolicies()` atau `restrict()` tetap memancarkan event, tetapi `tx` dan `rootConn` yang diteruskan ke listener **tidak** membawa batasan kebijakan pemanggil; panggil `tx.withPolicies(...)` atau `tx.restrict(...)` secara eksplisit jika penulisan listener memerlukan penegakan kebijakan.
- **Mencegah loop umpan balik**: saat listener pada dua Collection saling menulis secara rekursif melampaui batas kedalaman (default `8`), penulisan berikutnya langsung ditolak sebelum dieksekusi dengan `REPOSITORY_EVENT_RECURSION`.
- **Callback galat dan batas kedalaman**: `db.transaction()` menunggu semua listener `afterCommit` selesai sebelum resolve, sehingga pindahkan pekerjaan lambat ke [Pekerjaan latar belakang](../server/jobs.md). Konfigurasikan batas rekursi dan callback galat `afterCommit` di bawah koneksi target pada `server/config/database.ts`:

```ts
// server/config/database.ts -> connections.main
repositoryEventMaxDepth: 8,
onRepositoryEventError(error, { subscriptionId, operationIds }) {
  console.error('Listener event Repository gagal:', subscriptionId, operationIds, error);
},
```

> [!TIP]
> Saat menulis ke basis data lagi di dalam listener, selalu gunakan argumen `tx` atau `rootConn` yang diteruskan ke callback alih-alih memintasnya dengan `db.repository(...)` luar, jika tidak Anda akan kehilangan pelacakan `parentOperationId` dan perlindungan batas kedalaman rekursi. Ingat pula bahwa transaksi asli telah berakhir ketika `afterCommit` berjalan, jadi jangan pernah menggunakan ulang koneksi transaksi asli.

## Optimasi penulisan massal (`keys: false`) dan diagnostik

Penulisan satu baris secara alami sudah mengetahui kunci barisnya, sehingga granularitasnya selalu `rows`. Untuk penulisan massal (`updateMany`, `deleteMany`, `createMany`), mempertahankan default `keys: true` mengharuskan pengambilan setiap primary key terdampak: `updateMany` dan `deleteMany` mengunci baris terlebih dahulu untuk mengumpulkan kunci sebelum menulis secara batch, dan `createMany` dengan primary key yang dihasilkan basis data juga menimbulkan overhead pengambilan kunci tambahan.

- **Nonaktifkan `keys` untuk notifikasi tingkat tabel**: ketika listener hanya perlu tahu bahwa tabel berubah agar dapat membatalkan validitas satu entri cache secara menyeluruh, setel `keys: false` secara eksplisit untuk tetap berada di jalur pernyataan tunggal (menerima `granularity: 'count'`) dan menghindari overhead penguncian baris:

```ts
db.connection('main').onRepositoryMutation(
  { id: 'tags-cache-invalidator', collections: ['tags', 'orderTags'], keys: false },
  {
    afterCommit: async () => {
      await cache.delete('tags:all');
    },
  },
);
```

- **Aturan tabel bersama**: jika **ada satu saja** langganan yang cocok pada Collection yang sama yang mempertahankan default `keys: true` (atau panggilan menyertakan `select` untuk mengembalikan catatan), penulisan massal akan mengambil jalur berkunci dan setiap langganan yang cocok menerima `granularity: 'rows'`.
- **Memeriksa jalur eksekusi**: saat mendiagnosis performa penulisan massal, panggil `await db.connection('main').explainRepositoryEvents({ collection: 'orderItems', operation: 'updateMany' })` untuk memeriksa langganan aktif, `strategy` eksekusi, granularitas, dan apakah transaksi implisit dibuka.

## Meneruskan konteks (`meta`) dan nilai tertulis (`values`)

### Meneruskan konteks bisnis dengan `meta`

Event secara default tidak menyertakan siapa yang memicu penulisan atau alasannya. Untuk meneruskan aktor audit, sumber permintaan, atau konteks bisnis lainnya, deklarasikan handle namespace bertipe menggunakan `defineRepositoryEventMeta<T>(namespace)`, kirimkan pada array `meta` panggilan penulisan, lalu baca dengan `.read(event)` di dalam listener:

```ts
import { defineRepositoryEventMeta } from '@nocobase/db';

// Definisikan di modul bersama; namespace berbeda menghindari bentrokan antar plugin
export const auditMeta = defineRepositoryEventMeta<{
  actorId: string;
  reason?: string;
}>('audit');

// Kirimkan di lokasi penulisan
await db.repository('orders').updateOne({
  filter: { id: 'order-1' },
  values: { status: 'cancelled' },
  meta: [auditMeta({ actorId: currentUser.id, reason: 'Permintaan pelanggan' })],
});

// Baca di dalam listener
db.connection('main').onRepositoryMutation(
  { id: 'order-audit', collections: ['orders'] },
  {
    inTransaction: async (event, tx) => {
      const audit = auditMeta.read(event);
      await tx.repository('auditLogs').createOne({
        values: {
          operationId: event.operationId,
          actorId: audit?.actorId ?? 'system',
          reason: audit?.reason ?? null,
        },
      });
    },
  },
);
```

- **Mencakup penulisan bersarang, tidak diwariskan antar listener**: `meta` yang diberikan ke satu panggilan ikut terbawa pada semua perubahan bersarang yang disentuh panggilan tersebut, tetapi penulisan baru yang dimulai di dalam listener tidak otomatis mewarisi `meta`; kirimkan kembali secara eksplisit jika propagasi diperlukan.
- **Perbedaan dengan `context`**: opsi `context` milik Repository hanya digunakan untuk mengevaluasi variabel filter dan penulisan serta tidak pernah masuk ke event; `meta` khusus untuk listener event dan tidak memengaruhi keputusan otorisasi.

### Mengaktifkan `values` sesuai permintaan

Secara default, `RowChange` hanya menyertakan nama field yang ditulis (`fields`), tanpa nilai konkretnya. Jika listener benar-benar membutuhkan nilai yang ditulis, aktifkan `values: true` pada opsi langganan:

```ts
db.connection('main').onRepositoryMutation(
  { id: 'order-paid-notifier', collections: ['orders'], values: true },
  {
    afterCommit: async (events) => {
      for (const event of events) {
        if (event.granularity !== 'rows') continue;
        for (const change of event.changes) {
          if (change.collection === 'orders' && change.values?.status === 'paid') {
            await notifyOrderPaid(String(change.key.id));
          }
        }
      }
    },
  },
);
```

Perhatikan tiga batasan berikut sebelum mengaktifkannya:

- **Terisolasi per langganan**: langganan lain pada tabel yang sama yang tidak menyetel `values: true` tidak akan menerima `values`.
- **Hanya berisi nilai tertulis yang dinormalisasi dari panggilan ini**: `values` bukan cuplikan pra-penulisan (sehingga Anda tidak dapat membandingkan nilai lama vs. baru secara langsung), serta tidak menyertakan nilai default basis data, nilai yang diubah trigger, atau nomor versi optimistic-lock yang dinaikkan.
- **Risiko field sensitif**: `values: true` menempatkan hash kata sandi, token, dan field sensitif lain yang ditulis secara apa adanya ke dalam event. Aktifkan `values: true` seperlunya saja; saat Anda membutuhkan tampilan pasca-penulisan yang lengkap dan terkontrol, utamakan membaca ulang field target berdasarkan `change.key` di dalam `inTransaction`.

## Batasan dan deployment multi-node

### Penulisan yang tidak memancarkan event

| Jalur penulisan | Penyebab dan panduan |
| --- | --- |
| `query` atau `connection.client()` tingkat rendah | Memintas lapisan penulisan Repository; gunakan metode penulisan Repository jika event harus dipicu |
| Baris anak yang dimodifikasi oleh foreign key basis data `ON DELETE CASCADE` / `SET NULL` | Dieksekusi secara internal oleh mesin basis data dan tidak terlihat oleh lapisan aplikasi; hapus catatan anak secara eksplisit melalui Repository jika pengamatan dibutuhkan |
| Semua penulisan di [Migrasi basis data](migrations.md) dan [Seed dan data sampel](seeds.md) | Layanan bisnis mungkin belum siap saat eksekusi, sehingga event dibungkam secara paksa; tulis data turunan secara eksplisit di dalam migrasi atau seed |
| Panggilan yang cocok dengan 0 baris atau gagal (seperti `RECORD_NOT_FOUND`, `VERSION_CONFLICT`) | Tidak terjadi perubahan baris yang sebenarnya |
| Penulisan dari proses Node.js lain atau alat eksternal ke basis data yang sama | Event hanya dikirimkan di dalam proses yang melakukan penulisan; lihat panduan multi-node di bawah ini |

### Deployment multi-node dan pilihan keandalan

Event perubahan Repository hanya dikirimkan **di dalam proses saat ini yang mengeksekusi penulisan**: event tidak disiarkan antar proses maupun disimpan secara persisten. Pilih pendekatan yang tepat untuk deployment multi-node berdasarkan tugas listener Anda:

| Tugas yang dilakukan listener | Status multi-node | Catatan |
| --- | --- | --- |
| `inTransaction` menulis tabel audit, ringkasan, atau outbox | Valid | Ditulis secara atomik bersama data bisnis di basis data bersama yang sama |
| `afterCommit` mengirimkan [Pekerjaan latar belakang](../server/jobs.md) | Valid (upaya terbaik) | Dikonsumsi sekali dari antrean bersama; jika pengiriman tahan crash diperlukan, tulis baris outbox di `inTransaction` lalu rekonsiliasi lewat pekerjaan latar belakang |
| `afterCommit` membatalkan validitas [Cache](../server/cache.md) bersama (seperti Redis) | Valid | Cache dibagikan lintas node, dan memadukannya dengan `keys: false` menghindari overhead penguncian baris |
| `afterCommit` mendorong pesan [Realtime](../server/realtime.md) | Bergantung pada deployment | Menjangkau semua klien terhubung jika layanan realtime dikonfigurasi dengan distribusi lintas node |
| `afterCommit` membersihkan cache memori dalam proses | Tidak valid | Hanya berlaku pada node yang menangani penulisan sementara node lain menyimpan entri usang; beralihlah ke cache bersama |

## Dokumentasi terkait

- Batas transaksi basis data serta callback `afterCommit` dan `afterRollback`: [Transaksi](transactions.md)
- Metode penulisan Repository yang memicu peristiwa perubahan: [Membaca dan menulis dengan Repository](repositories.md)
- Serahkan pekerjaan pasca-commit ke tugas latar belakang atau message broker: [Tugas latar belakang](../server/jobs.md), [Message broker](../server/message-broker.md)
- Batalkan cache bersama dan kirim pembaruan realtime setelah commit: [Cache](../server/cache.md), [Realtime](../server/realtime.md)
