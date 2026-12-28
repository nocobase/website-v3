---
title: Antrean
metaDescription: "Panduan langkah demi langkah @nocobase/queue dan queueServiceToken di NocoBase 3: konsumsi dan publikasi saluran dalam dua langkah, penundaan, prioritas, dan deduplikasi jobIdProducer, fan-out multi-handler, pembatasan laju dan pembatalan saat runtime, konsumsi worker-thread, serta backend Redis Enterprise."
---

Ketika beban kerja Anda membutuhkan lebih dari sekadar eksekusi latar belakang dasar—seperti **pengiriman tertunda, prioritas pesan, kunci deduplikasi kustom, pembatasan laju global lintas instans, atau pembatalan aktif atas tugas yang sedang berjalan**—gunakan layanan antrean bawaan NocoBase 3 (`@nocobase/queue` dan `@nocobase/app-server/queue`).

Templat default sudah mendaftarkan `QueueServiceProvider` (menyediakan `queueServiceToken`) di `server/app.ts` dan mengonfigurasi awal backend `inMemory` satu proses yang siap pakai di `server/config/queue.ts`. **Tidak diperlukan konfigurasi tambahan selama pengembangan: tulis konsumen dan produser Anda lalu langsung jalankan.**

> [!TIP]
> Utamakan [Tugas latar belakang](jobs.md) untuk tugas latar belakang sekali jalan biasa dan jadwal berkala. Untuk event asinkron yang wajib commit secara atomik bersama transaksi basis data bisnis (Outbox / Inbox), lihat [Message broker](message-broker.md).

## Kapan menggunakan antrean

| Kapabilitas | [Tugas latar belakang](jobs.md) (`@nocobase/jobs`) | Antrean (`@nocobase/queue`, halaman ini) |
| --- | --- | --- |
| Pengiriman tertunda (`delay`) dan prioritas pesan (`priority`) | Tidak didukung | Didukung |
| Deduplikasi `jobIdProducer` kustom dan publikasi massal (`publishMany`) | Tidak didukung | Didukung |
| Pembatasan laju global lintas instans (`rateLimit`) serta `configure` / `drain` saat runtime | Tidak didukung | Didukung |
| Pembatalan aktif tugas yang sedang berjalan (`cancelJob` / `cancelAllJobs`) | Tidak didukung | Didukung |
| Fan-out paralel multi-handler per saluran (`withChannel`) dalam satu instans konsumen | Tidak didukung | Didukung |
| Publikasi event transaksional dan deduplikasi konsumsi idempoten | Lihat [Message broker](message-broker.md) | Lihat [Message broker](message-broker.md) |

## Mulai cepat: Mengonsumsi dan menerbitkan pesan

Di NocoBase 3, antrean diorganisasikan berdasarkan **nama antrean logis (`queue`) dan saluran pesan (`channel`)**. Konsumen wajib didaftarkan sebelum startup aplikasi selesai (`ServiceProvider.boot()`), dan kode bisnis menerbitkan pesan setelah aplikasi siap.

### Langkah 1: Daftarkan konsumen di dalam Provider

Di `ServiceProvider.boot()` (sebelum `QueueServiceProvider.start()` menjalankan `setup()`), resolusi `queueServiceToken`, saring saluran dengan `withChannel()` untuk mendaftarkan handler konsumsi, lalu tunggu fungsi `unregister` di `shutdown()`:

```ts
// server/providers/order-queue.ts
import type { Application } from '@nocobase/app-server/application';
import { queueServiceToken } from '@nocobase/app-server/queue';
import { withChannel, type UnregisterHandler } from '@nocobase/queue';
import { ServiceProvider } from '@nocobase/service-provider';

export default class OrderQueueProvider extends ServiceProvider<Application> {
  readonly name = 'app/order-queue';
  private unregister?: UnregisterHandler;

  override async boot(): Promise<void> {
    const queue = this.app.container.resolve(queueServiceToken);
    this.unregister = queue.consumer('order-sync').consume(
      withChannel('order.export', async (_channel, message, signal) => {
        signal.throwIfAborted();
        await exportOrder(message as { orderId: string; format: string }, signal);
      }),
    );
  }

  override async shutdown(): Promise<void> {
    await this.unregister?.();
    this.unregister = undefined;
  }
}
```

- **Jangan pernah memanggil `await unregister()` di dalam handler konsumsi**: `unregister()` menunggu seluruh handler yang sedang berjalan selesai, sehingga memanggilnya dari dalam dirinya sendiri menyebabkan deadlock permanen. Ketika handler terakhir pada suatu antrean dilepas, konsumsi lokal otomatis terjeda.

### Langkah 2: Terbitkan pesan di rute atau layanan

Setelah `QueueServiceProvider.start()` menyelesaikan inisialisasi, panggil `producer.publish()` atau `publishMany()` dari handler rute maupun layanan bisnis:

```ts
// Di dalam handler rute atau layanan bisnis
import { queueServiceToken } from '@nocobase/app-server/queue';

const queue = app.container.resolve(queueServiceToken);
const producer = queue.producer('order-sync');

// Publikasi tunggal (mendukung delay, priority, dan pembuat kunci deduplikasi kustom)
const { jobId } = await producer.publish(
  'order.export',
  { orderId: 'order-1', format: 'csv' },
  {
    delay: 5_000,
    priority: 10,
    jobIdProducer: (_queue, _channel, msg) =>
      `export-${(msg as { orderId: string }).orderId}`,
  },
);

// Publikasi massal (memvalidasi serialisasi dan opsi semua item sebelum menulis bersama)
await producer.publishMany([
  { channel: 'order.export', message: { orderId: 'order-2', format: 'csv' } },
  { channel: 'order.export', message: { orderId: 'order-3', format: 'csv' } },
]);
```

- **ID tugas kustom hanya diatur melalui `jobIdProducer`**: `PublishOptions` menegakkan validasi daftar izin ketat dan tidak memiliki bidang `jobId`; meneruskan bidang yang tidak dideklarasikan melempar `TypeError` saat runtime.
- **Pengikatan kunci backend permanen**: Pemanggilan pertama `producer`, `consumer`, atau `manager(queue, configKey?)` secara permanen mengikat nama antrean logis tersebut ke kunci konfigurasi backend yang diresolusi. Pemanggilan berikutnya untuk antrean yang sama dengan `configKey` yang merujuk ke backend berbeda akan langsung melempar kesalahan.

## Semantik inti dan kontrol runtime

### Semantik konsumsi, prioritas, dan batas deduplikasi

- **Bersaing lintas instans, fan-out paralel secara lokal**: Di dalam klaster, setiap pesan hanya diklaim oleh **satu** instans. Instans tersebut memanggil semua handler yang terdaftar pada antrean secara paralel (masing-masing menerima salinan pesan hasil deserialisasi tersendiri). Jika salah satu handler melempar kesalahan, seluruh tugas gagal dan **semua handler dijalankan ulang pada percobaan ulang**. Jika semua handler melewati saluran tersebut melalui `withChannel`, tugas dianggap selesai.
- **Jebakan urutan prioritas**: Mengikuti BullMQ, **tugas tanpa prioritas (`priority: 0` atau dihilangkan) berjalan lebih dulu**, baru diikuti tugas berprioritas dalam urutan menaik `1..2097151` (angka lebih kecil memiliki prioritas lebih tinggi).
- **Aturan `jobId` kustom**: `jobIdProducer` wajib mengembalikan string tidak kosong, **tidak boleh berupa string angka murni** (seperti `'123'`), dan **tidak boleh mengandung `:` kecuali terdiri dari tepat 3 segmen yang dipisahkan titik dua**. Deduplikasi hanya berlaku selama tugas masih berstatus menunggu, tertunda, aktif, atau tersimpan di riwayat selesai/gagal (`inMemory` tidak mempertahankan riwayat melintasi restart).
- **Serialisasi dan anggaran publikasi 10 detik**: Pesan tingkat atas `undefined` berubah menjadi `{}`, `Date` dikonversi menjadi string ISO, dan `BigInt` atau referensi melingkar melempar kesalahan. Setiap publikasi memiliki anggaran keras **10 detik** (termasuk pembukaan antrean secara lazy); kesalahan timeout tidak menjamin pesan belum tersimpan. Di Redis, `publishMany` memakai pipeline yang bisa menulis sebagian saat terjadi kesalahan jaringan, jadi pasangkan percobaan ulang massal dengan `jobIdProducer` yang stabil.

### Konfigurasi dinamis, pengosongan (drain), pembatalan, dan graceful shutdown

Kelola antrean saat runtime melalui `const manager = queue.manager('order-sync')`:

- **`await manager.configure({ concurrency, rateLimit, attempts, backoff, jobIdProducer, removeOnComplete, removeOnFail })`**: Menyesuaikan parameter runtime secara dinamis. Perhatikan bahwa hanya **`rateLimit` yang berlaku global lintas instans** (teruskan `null` untuk menghapus batas laju tersimpan); opsi lainnya hanya mengubah instans saat ini.
- **`await manager.drain({ delayed?: boolean })`**: Menghapus tugas yang menunggu (dan secara opsional yang tertunda) pada antrean fisik, memengaruhi semua instans yang berbagi antrean fisik tersebut.
- **`manager.cancelJob(jobId, reason?)` / `manager.cancelAllJobs(reason?)`** (**metode sinkron, jangan di-`await`**): Mengirim sinyal pembatalan hanya ke tugas yang **sedang berjalan di instans ini**; `cancelJob` mengembalikan `boolean` yang menandakan apakah tugas yang sedang berjalan ditemukan. Tugas yang dibatalkan gagal dengan `UnrecoverableError` dan tidak dicoba ulang, meskipun handler mengabaikan `signal` dan kembali secara normal.
- **Graceful shutdown dan pengantrean ulang akibat interupsi**: Setelah berhenti mengambil tugas baru, `queueService.shutdown()` menunggu tugas yang sedang berjalan selesai (hingga `shutdownTimeoutMs`, default 30 detik; tugas yang sedang berjalan masih boleh memanggil `publish` dalam jendela ini). Setelah melewati batas waktu, ia mengirim interupsi shutdown dan menunggu `cancellationGraceMs` (default 5 detik). Tugas yang dibatalkan karena interupsi shutdown dikembalikan ke antrean menunggu **tanpa mengurangi `attempts`**; jika handler mengabaikan sinyal melewati masa tenggang, `shutdown()` akan menolak (reject).

## Lanjutan: Konsumsi dengan worker thread

Ketika logika konsumsi melibatkan pekerjaan intensif CPU, gunakan `queue.createWorker(entry, options?)` untuk membuat `ConsumeHandler` secara sinkron yang berjalan di dalam Node.js Worker Thread:

```ts
// server/workers/export-order.ts (mode modul, ekspor default WorkerConsumeHandler)
import type { WorkerConsumeHandler } from '@nocobase/queue';

const handleExport: WorkerConsumeHandler<{ orderId: string }> = async (
  _channel,
  message,
  signal,
) => {
  signal.throwIfAborted();
  await renderLargeCsv(message.orderId, signal);
};

export default handleExport;
```

```ts
// Daftarkan di Provider.boot() (gunakan import type saja agar tidak memicu efek samping di thread utama)
import type handleExport from '../workers/export-order.js';

this.unregister = queue.consumer('order-sync').consume(
  withChannel(
    'order.export',
    queue.createWorker<typeof handleExport>(
      new URL('../workers/export-order.js', import.meta.url),
    ),
  ),
);
```

- Selain mode modul, mode native `{ mode: 'native', workerOptions }` juga didukung (dipasangkan dengan `defineWorker`; saat meneruskan `transferList`, `workerOptions` wajib berupa fungsi yang mengembalikan opsi per eksekusi), dengan RPC dua arah melalui `createWorkerRpc` dari `@nocobase/worker-thread`.
- Setelah masa tenggang shutdown atau pembatalan berakhir, `createWorker` langsung menghentikan worker thread. Ingat bahwa nilai `concurrency` yang tinggi mengalikan jumlah worker thread sesuai jumlah slot konkurensi.

## Konfigurasi produksi: Penyetelan dan backend Redis Enterprise

### Menyetel konkurensi dan percobaan ulang lokal (config.yml)

Seperti `jobs`, root konfigurasi `queue` hanya mengizinkan `default` dan `backends` (kunci tingkat atas datar lama ditolak oleh `validateAppQueueConfig`, dan tidak ada variabel lingkungan `QUEUE_*` bawaan). **Perhatikan secara khusus: adaptor memori bawaan untuk antrean bernama camelCase `inMemory`** (bukan `memory`).

Templat default `server/config/queue.ts` hanya mengonfigurasi awal backend `inMemory` satu proses (default `persistence.path: storage/queue`, default `concurrency` dan `attempts` masing-masing `1`). Timpa konkurensi, percobaan ulang, atau backoff di `config.yml` sesuai kebutuhan:

```yaml
# Contoh penyetelan di config.yml
queue:
  default: memory
  backends:
    memory:
      adapter: inMemory
      namespace: my-app
      concurrency: 4
      attempts: 3
      backoff:
        type: exponential
        delay: 1000
      persistence:
        path: storage/queue
```

Opsi backend lengkap dan urutan prioritas (opsi per publikasi > `manager.configure()` > konfigurasi backend > default):

| Opsi | Default | Deskripsi |
| --- | --- | --- |
| `adapter` | Wajib | `'inMemory'` (bawaan) atau `'redis'` (plugin Enterprise) |
| `namespace` | `appName` | Namespace fisik (tidak kosong, tanpa karakter kontrol, maks 256 byte UTF-8) |
| `concurrency` | `1` | Konkurensi per instans dan per antrean (bilangan bulat positif) |
| `rateLimit` | Tidak ada | `{ max, duration }` (milidetik, pembatasan laju global lintas instans); teruskan `null` untuk menghapus batas tersimpan |
| `attempts` | `1` | Jumlah percobaan maksimum saat gagal (termasuk eksekusi awal) |
| `backoff` | Tidak ada | Milidetik atau `{ type: 'fixed' \| 'exponential', delay?, jitter?: 0..1 }` (hanya strategi bawaan BullMQ) |
| `removeOnComplete` / `removeOnFail` | `{ count: 1000 }` / `{ age: 604800 }` | Kebijakan retensi riwayat selesai dan gagal (`age` dalam detik) |
| `jobIdProducer` | Tidak ada | Konfigurasi khusus kode: `(queue, channel, message) => string` |
| `persistence.path` | `storage/queue` | Khusus `inMemory` (meneruskannya pada adaptor lain akan melempar kesalahan) |
| `setupTimeoutMs` / `shutdownTimeoutMs` / `cancellationGraceMs` | `10000` / `30000` / `5000` | Anggaran waktu startup, tunggu shutdown, dan masa tenggang interupsi paksa (milidetik) |

Adaptor `inMemory` bawaan melarang `connection` dan `queueBackend`. Berkas statusnya ditulis ke `<persistence.path>/queue.<base64url>.state.json` hanya saat shutdown bersih; crash menghilangkan perubahan yang belum tersimpan, jadi gunakan khusus untuk pengembangan dan pengujian satu proses.

### Deployment multi-instans: Beralih ke backend Redis Enterprise

> [!NOTE]
> Backend antrean Redis disediakan oleh plugin Enterprise `@nocobase/app-plugin-queue-redis` (didukung oleh BullMQ). Templat Community dan Professional tidak menyertakan plugin ini; templat Enterprise memasangnya tanpa mengaktifkannya, sehingga sebelum menggunakannya Anda wajib mendaftarkan `@nocobase/app-plugin-queue-redis/server` secara eksplisit di `server/plugins.ts` pada setiap instans.

Setelah mendaftarkan plugin, alihkan backend default ke `redis` di `config.yml`:

```yaml
queue:
  default: redis
  backends:
    redis:
      adapter: redis
      namespace: my-app
      concurrency: 4
      rateLimit:
        max: 20
        duration: 1000
      connection:
        host: 127.0.0.1
        port: 6379
        db: 0
```

- **Tanpa fallback diam-diam**: Memilih adaptor yang tidak terdaftar langsung melempar kesalahan saat startup dan tidak pernah diam-diam mundur ke `inMemory`. `setup()` memvalidasi semua konfigurasi backend yang adaptornya terdaftar.
- **Persyaratan operasional Redis**: Aktifkan persistensi dan `maxmemory-policy noeviction`. **Redis Cluster dan `keyPrefix` ioredis tidak didukung.** Untuk menyediakan `BackendFactory` BullMQ kustom, daftarkan `new RedisQueueImplementation({ custom: factory })` di Provider milik aplikasi lalu pilih melalui `queueBackend`.

> [!NOTE]
> **Catatan migrasi deklarasi plugin lama**: Deklarasi lama `defineServerPlugin({ queue: { jobs } })` telah usang dan diabaikan saat runtime (startup mencatat peringatan, dan `pnpm nocobase plugin inspect` melaporkan `SERVER_QUEUE_JOBS_DEPRECATED`). Daftarkan konsumen antrean melalui `queueServiceToken` di `ServiceProvider.boot()`, atau pindahkan pekerjaan standar ke [Tugas latar belakang](jobs.md).

## Dokumentasi terkait

- [Tugas latar belakang](jobs.md): Tugas latar belakang sekali jalan biasa, executor jadwal berkala, dan worker thread
- [Message broker](message-broker.md): Event asinkron lintas modul yang didukung Outbox transaksional dan Inbox idempoten
- [Token layanan](../../reference/service-tokens.md): Referensi cepat jalur impor token layanan inti dan plugin
- [Pengujian](../testing.md): Lingkungan pengujian terisolasi, pengujian antrean satu node, dan pengujian integrasi Redis multi-instans
