---
title: Message broker
metaDescription: "Panduan langkah demi langkah @nocobase/message-broker dan @nocobase/app-plugin-message-broker di NocoBase 3: Outbox transaksional dan Inbox idempoten, validasi Schema dan kontrol penyelesaian pesan, relay terkunci konkurensi multi-instans, pengikatan konfigurasi, serta integrasi RabbitMQ Enterprise."
---

Gunakan message broker NocoBase 3 (`@nocobase/message-broker`) ketika aplikasi Anda menghadapi salah satu dari dua skenario berikut:

- **Event domain yang konsisten dengan transaksi**: Penulisan data bisnis dan publikasi event harus commit secara atomik—tidak ada yang dipancarkan jika transaksi rollback, dan tidak ada event yang hilang begitu transaksi commit.
- **Konsumsi banyak hilir secara independen**: Beberapa modul bereaksi terhadap event yang sama dengan percobaan ulang, penanganan dead-letter, dan deduplikasi idempoten secara independen tanpa saling memblokir.

Templat default sudah mendaftarkan `MessageBrokerServiceProvider` di `server/app.ts`, memasang dan mengaktifkan `@nocobase/app-plugin-message-broker` (menyediakan tabel Outbox dan Inbox beserta relay), serta mengonfigurasi backend `inMemory` dalam proses yang siap pakai di `server/config/message-broker.ts`.

> [!TIP]
> Jika Anda hanya perlu menyegarkan halaman browser yang aktif, lihat [Realtime](realtime.md). Untuk tugas latar belakang sekali jalan atau jadwal berkala, lihat [Tugas latar belakang](jobs.md). Untuk antrean tugas dengan pengiriman tertunda, prioritas, atau pembatasan laju global, lihat [Antrean](queues.md).

## Komponen inti dan tanggung jawab

| Komponen | Edisi dan status default | Tanggung jawab |
| --- | --- | --- |
| `@nocobase/message-broker` + `@nocobase/app-server/message-broker` | Community (terdaftar di templat default) | Layanan inti (`messageBrokerServiceToken`), backend `inMemory` bawaan, codec, pemeriksaan kapabilitas, dan rangkaian uji kontrak |
| `@nocobase/app-plugin-message-broker` | Community (terpasang dan aktif secara default) | Migrasi `messageBrokerOutbox` dan `messageBrokerInbox`, `OutboxRelay` (`messageBrokerOutboxRelayToken`), serta pembersihan terjadwal |
| `@nocobase/app-plugin-message-broker-rabbitmq` | Enterprise (terpasang di templat Enterprise; wajib didaftarkan secara eksplisit sebelum diaktifkan) | Adaptor RabbitMQ berbasis `amqplib` (`adapter: 'rabbitmq'`), pemeriksaan topologi pra-penyediaan, percobaan ulang tertunda, dan perutean dead-letter |

Kode bisnis hanya merujuk pada **nama penerbit logis** dan **nama langganan logis** (cocok dengan `/^[A-Za-z0-9][A-Za-z0-9._:-]*$/`), sementara konfigurasi memetakannya ke backend konkret serta antrean atau exchange fisik.

## Mulai cepat: Outbox transaksional dan Inbox idempoten

Menggunakan alur pembuatan pesanan (`orderEvents`) ke pembuatan pengiriman (`orderShipments`) sebagai contoh, berikut cara melengkapi siklus penuh Outbox + Inbox dalam dua langkah.

### Langkah 1: Terbitkan event di dalam transaksi bisnis (Outbox)

Teruskan `{ transaction }` dari koneksi basis data default ke `publish()` agar penulisan tabel bisnis dan baris outbox commit secara atomik dalam transaksi basis data yang sama:

```ts
// Di dalam layanan bisnis atau handler rute
import { messageBrokerServiceToken } from '@nocobase/app-server/message-broker';
import { databaseManagerToken } from '@nocobase/db';

interface OrderPlaced {
  orderId: string;
  customerId: string;
  total: number;
}

const broker = app.container.resolve(messageBrokerServiceToken);
const database = app.container.resolve(databaseManagerToken);

await database.transaction(async (transaction) => {
  const created = await transaction
    .repository('orders')
    .createOne({ values: orderInput });

  await broker.publisher<OrderPlaced>('orderEvents').publish(
    {
      body: {
        orderId: String(created.id),
        customerId: String(created.customerId),
        total: Number(created.total),
      },
      messageId: `order-placed:${created.id}`,
      key: String(created.id),
      type: 'order.placed',
      correlationId: requestId,
    },
    { transaction },
  );
});
```

Tiga batasan utama publikasi transaksional:

- **Wajib menggunakan transaksi pada koneksi default**: Meneruskan koneksi non-transaksi atau koneksi basis data non-default langsung ditolak. Baik publikasi transaksional maupun `inbox: true` gagal jika `@nocobase/app-plugin-message-broker` tidak aktif.
- **Batas body pesan `65.535` byte**: Payload outbox yang disimpan dibatasi secara ketat (menyamakan batas `BLOB` MySQL secara seragam di seluruh dialek; melebihinya melempar `RangeError` secara sinkron). Teruskan hanya ID bisnis untuk objek berukuran besar.
- **Relay asinkron pasca-commit**: Publikasi transaksional mengembalikan `{ messageId, deferred: true }` dan membangunkan relay secara asinkron saat `afterCommit` tanpa memblokir transaksi bisnis. Pemanggilan `publish()` langsung tanpa `{ transaction }` hanya boleh dilakukan setelah aplikasi siap (batas waktu `10.000` ms) dan hanya sesuai bila atomisitas basis data tidak diperlukan.

### Langkah 2: Konsumsi secara idempoten dengan Inbox di dalam Provider

Daftarkan langganan di `ServiceProvider.boot()`, aktifkan `inbox: true`, validasi payload dengan validator Standard Schema seperti Zod, dan tunggu fungsi `unregister` di `shutdown()`:

```ts
// server/providers/shipment-consumer.ts
import type { Application } from '@nocobase/app-server/application';
import { messageBrokerServiceToken } from '@nocobase/app-server/message-broker';
import type { DatabaseConnection } from '@nocobase/db';
import { ServiceProvider } from '@nocobase/service-provider';
import { z } from 'zod';

const OrderPlacedSchema = z.object({
  orderId: z.string(),
  customerId: z.string(),
  total: z.number(),
});

export default class ShipmentConsumerProvider extends ServiceProvider<Application> {
  readonly name = 'app/shipment-consumer';
  private unregister?: () => Promise<void>;

  override async boot(): Promise<void> {
    const broker = this.app.container.resolve(messageBrokerServiceToken);
    this.unregister = broker
      .subscription('orderShipments', {
        schema: OrderPlacedSchema,
        inbox: true,
      })
      .consume(async (message, context) => {
        const tx = context.transaction as DatabaseConnection;
        await tx.repository('shipments').createOne({
          values: {
            orderId: message.body.orderId,
            customerId: message.body.customerId,
            status: 'pending',
          },
        });
      });
  }

  override async shutdown(): Promise<void> {
    await this.unregister?.();
  }
}
```

> [!NOTE]
> Pada backend `inMemory` default, jika penerbit dan langganan memiliki nama yang sama (misalnya keduanya bernama `'orderEvents'`), framework mengikat keduanya secara implisit. Ketika satu atau beberapa langganan (`'orderShipments'`, `'customerOrderStats'`) berlangganan topik bersama `'orderEvents'` seperti di atas, deklarasikan `topic: orderEvents` di `config.yml` (lihat bagian konfigurasi di bawah).

Tiga aturan penting saat menggunakan `inbox: true`:

- **Deduplikasi otomatis dalam transaksi**: Framework memulai transaksi pada koneksi default dan menyisipkan `(subscription, messageId, processedAt)` ke `messageBrokerInbox` terlebih dahulu. Hanya konflik batasan unik pada penyisipan tersebut yang langsung mengonfirmasi (`ack`) dan melewati handler (konflik unik pada tabel bisnis di dalam handler tetap dianggap kesalahan yang dapat dicoba ulang).
- **Semua akses basis data wajib memakai `context.transaction`**: Setiap pembacaan dan penulisan basis data di dalam handler konsumsi wajib melalui `context.transaction`; jika tidak, atomisitas rusak dan SQLite akan mengalami deadlock. Mengembalikan `retry()` atau `reject()` dari handler `inbox` melakukan rollback transaksi, membatalkan penulisan bisnis dan rekaman inbox secara bersamaan.
- **Efek samping eksternal tetap membutuhkan kunci idempotensi**: Inbox hanya melindungi transaksi basis data aplikasi saat ini. Saat memanggil API HTTP eksternal atau mengirim email, tetap teruskan `message.messageId` sebagai kunci idempotensi eksternal.

## Semantik konsumsi, mekanisme relay, dan kolaborasi asinkron

### Codec, validasi skema, dan kontrol penyelesaian (settlement)

- **Codec dan validasi**: Menggunakan `jsonCodec` secara default; teruskan `rawCodec` (`Buffer`) atau `Codec` kustom untuk payload biner mentah. Setiap langganan hanya dapat mengikat satu kombinasi `{ codec, schema, inbox }` dan hanya satu handler; meminta langganan yang sama lagi dengan opsi berbeda akan melempar kesalahan. **Baik kegagalan dekode codec maupun kegagalan validasi skema langsung masuk ke `deadLetter` tanpa memanggil handler atau mencoba ulang.** `headers` pesan hanya mengizinkan nilai string.
- **Hasil penyelesaian eksplisit**: Kembali secara normal berarti mengakui selesai (`ack()`), melempar kesalahan akan mencoba ulang hingga `maxAttempts`, atau Anda dapat mengembalikan helper penyelesaian eksplisit yang diekspor `@nocobase/message-broker`:
  - `ack()`: mengakui penyelesaian;
  - `retry({ delay })`: meminta percobaan ulang (`delay > 0` memerlukan kapabilitas `delayedRetry` pada backend, jika tidak pesan langsung diarahkan ke `deadLetter` saat runtime);
  - `reject(reason)`: mengarahkan langsung ke dead letter tanpa percobaan ulang.
- **Pemeriksaan kapabilitas saat startup dan perlindungan shutdown**: Selama `setup()`, broker memvalidasi kebutuhan langganan terhadap matriks kapabilitas backend (`deadLetter` wajib, `concurrency > 1` memerlukan `perMessageAck`, `retryDelay > 0` memerlukan `delayedRetry`, dan `ordered: true` memerlukan `orderedByKey`; kebutuhan yang tidak terpenuhi melempar `UnsupportedCapabilityError`). Begitu shutdown membatalkan `context.signal`, melempar kesalahan atau mengembalikan `retry()` langsung mencoba ulang dengan `delay: 0` (meskipun `maxAttempts` telah tercapai) agar pesan yang terinterupsi shutdown tidak keliru masuk dead-letter.

### Relay Outbox dan kunci konkurensi multi-instans

- **Kunci konkurensi multi-instans**: Relay di tiap instans pertama-tama memeriksa baris jatuh tempo dengan satu kueri terindeks. Bila ada pekerjaan, ia mencoba kunci non-pemblokiran `tryRun(..., 0)` pada `message-broker:outbox` melalui [Kunci konkurensi](concurrency.md) dan memproses hingga `100` baris per batch dalam urutan `id ASC`. Mengonfigurasi kunci konkurensi Redis bersama mencegah penyapuan relay ganda lintas instans; tanpanya, nilai `messageId` yang stabil dan `inbox` akan menyerap pengiriman duplikat.
- **Backoff eksponensial tak terbatas dan penundaan kunci sama per putaran**: Relay yang gagal mencoba ulang dengan backoff eksponensial (`2d, 4d, 8d...` dibatasi maksimal **5 menit**) dan **percobaan ulang tak terbatas**, tanpa pernah membuang rekaman yang sudah commit (`lastError` dipotong hingga `1024` karakter). Dalam satu putaran penyapuan, kegagalan pada sebuah `key` menunda baris berikutnya yang berbagi `(publisher, key)` yang sama pada putaran tersebut, tetapi **urutan global ketat lintas putaran tidak dijamin**.
- **Pembersihan terjadwal dan batas `inMemory`**: Relay membersihkan baris `messageBrokerOutbox` dan `messageBrokerInbox` yang kedaluwarsa satu jam sekali di bawah kunci. Perhatikan bahwa backend `inMemory` tidak memiliki persistensi setelah konfirmasi di memori, sehingga keluarnya proses tetap menghilangkan pesan yang belum dikonsumsi; beralihlah ke message broker persisten di produksi.

### Menyerahkan pekerjaan memakan waktu ke Antrean atau Tugas latar belakang

Konsumen pesan tidak boleh memblokir dalam durasi lama. Serahkan pekerjaan berat ke [Antrean](queues.md) atau [Tugas latar belakang](jobs.md) dan lakukan deduplikasi menggunakan `message.messageId`:

- **Menyerahkan ke [Antrean](queues.md)**: Turunkan ID tugas yang valid dari `message.messageId` melalui `jobIdProducer` (misalnya `` () => `ship-${Buffer.from(message.messageId).toString('base64url')}` ``) untuk mencegah pengantrean ganda saat pengiriman ulang;
- **Menyerahkan ke [Tugas latar belakang](jobs.md)**: Lakukan deduplikasi secara idempoten melalui kunci unik yang diturunkan dari `message.messageId` pada tabel bisnis target.

## Konfigurasi produksi dan integrasi RabbitMQ Enterprise

### Pengikatan logis dan pengaturan Outbox

Templat default `server/config/message-broker.ts` menggunakan `validateAppMessageBrokerConfig` untuk menegakkan skema root ketat (hanya `default` dan `backends` yang diizinkan, serta dua backend tidak boleh mendeklarasikan nama penerbit atau langganan yang sama), dengan default `{ default: 'memory', backends: { memory: { adapter: 'inMemory' } } }`. Deklarasikan pemetaan topik eksplisit, konkurensi, dan pengaturan percobaan ulang di `config.yml`:

```yaml
# Contoh pengikatan langganan eksplisit di config.yml
messageBroker:
  default: memory
  backends:
    memory:
      adapter: inMemory
      subscriptions:
        orderShipments:
          topic: orderEvents
        customerOrderStats:
          topic: orderEvents
          maxAttempts: 5
          retryDelay: 1000
          concurrency: 2
          ordered: false
```

- **Resolusi pengikatan**: Backend yang mendeklarasikan nama secara eksplisit akan menang. Jika tidak ada, backend default hanya dipakai apabila mendukung pengikatan implisit (hanya `inMemory` yang menyetel `implicitBindings === true`). Backend produksi seperti RabbitMQ selalu mewajibkan setiap penerbit dan langganan dideklarasikan secara eksplisit.
- **Permintaan dinamis setelah startup (`lateBinding`)**: Nama baru yang diakses pertama kali setelah `setup()` memicu pemeriksaan kapabilitas dan topologi secara langsung. Pemeriksaan yang gagal tidak di-cache, sehingga begitu tim operasional menyediakan sumber daya broker yang kurang, layanan langsung bekerja tanpa perlu restart.

`@nocobase/app-plugin-message-broker` juga membaca bagian `messageBrokerOutbox` untuk mengatur interval polling relay dan masa retensi (seluruhnya bilangan bulat milidetik, tanpa variabel lingkungan bawaan):

```yaml
messageBrokerOutbox:
  pollInterval: 5000        # Interval polling, default 5000 ms (1..2147483647)
  outboxRetention: 86400000 # Retensi baris outbox terkirim, default 1 hari (0 menghapus pada pembersihan berikutnya)
  inboxRetention: 604800000 # Retensi baris deduplikasi inbox, default 7 hari
```

> [!NOTE]
> `server/config/index.ts` pada templat default tidak mendeklarasikan `messageBrokerOutbox` secara eksplisit melalui `defineAppConfig`. Menuliskan bagian tersebut di `config.yml` tetap berlaku dan divalidasi oleh relay, tetapi tidak akan muncul pada `pnpm nocobase config manifest`.

### Integrasi RabbitMQ Enterprise

> [!NOTE]
> Adaptor RabbitMQ disediakan oleh plugin Enterprise `@nocobase/app-plugin-message-broker-rabbitmq`. Templat Community dan Professional tidak menyertakan plugin ini; templat Enterprise memasangnya tanpa mengaktifkannya, sehingga sebelum menggunakannya Anda wajib mendaftarkan `@nocobase/app-plugin-message-broker-rabbitmq/server` secara eksplisit di `server/plugins.ts` serta memetakan variabel lingkungan kata sandi di `server/config/message-broker.ts` menggunakan `rabbitmqPasswordEnvironment` (dari `@nocobase/app-plugin-message-broker-rabbitmq/config`).

```yaml
messageBroker:
  default: rabbitmq
  backends:
    rabbitmq:
      adapter: rabbitmq
      connection:
        host: rabbitmq.internal
        port: 5672
        vhost: /app
        username: app_user
        tls: true
      publishers:
        orderEvents:
          exchange: app.events
          routingKey: orders.placed
      subscriptions:
        orderShipments:
          queue: app.order-shipments
          concurrency: 4
          maxAttempts: 5
          retryDelay: 5000
          retry:
            exchange: app.retry
            routingKey: order-shipments
            queue: app.order-shipments.retry
          deadLetter:
            exchange: app.dlx
            routingKey: order-shipments
            queue: app.order-shipments.dlq
```

Empat batasan penting untuk deployment RabbitMQ produksi:

- **Koneksi dan pemeriksaan topologi pra-penyediaan**: `connection` mendukung bidang terpisah (`host` / `port` / `vhost` / `username` / `password` / `tls`, dipasangkan dengan `rabbitmqPasswordEnvironment`) atau URL koneksi (`amqp://` / `amqps://`; opsi TLS hanya diizinkan dengan `amqps:`). Seluruh exchange dan antrean wajib dibuat terlebih dahulu oleh tim operasional; startup menjalankan pemeriksaan pasif `checkExchange` / `checkQueue` dan memblokir startup dengan `MissingTopologyError` bila ada yang hilang.
- **Kapabilitas dan jebakan `maxAttempts`**: RabbitMQ menyediakan `perMessageAck: true`, `delayedRetry: true`, `deadLetter: true`, dan **`orderedByKey: false`**. **Tanpa rute `retry`, `maxAttempts` bernilai default `1` (default `3` hanya jika `retry` dikonfigurasi), dan menyetel `maxAttempts` lebih dari `1` tanpa `retry` melempar `TypeError`**; mengonfigurasi `retryDelay` tanpa `retry` mencatat peringatan dan diabaikan.
- **Antrean terpisah dan percobaan ulang tertunda**: `queue` masukan, `retry.queue`, dan `deadLetter.queue` semuanya harus berbeda. Percobaan ulang tertunda diimplementasikan lewat `expiration` AMQP per pesan dengan dead-lettering kembali ke antrean masukan (mencampur durasi tunda berbeda dalam satu antrean dapat menyebabkan pemblokiran TTL head-of-line).
- **Konfirmasi penerbit dan fallback dead-letter**: Penerbit memakai `ConfirmChannel` (`mandatory: true`, `persistent: true`, batas waktu konfirmasi `9.000` ms); pesan yang tidak dapat dirutekan memicu `basic.return` dan menggagalkan `publish()`. Framework mencadangkan header protokol `x-nocobase-*`. Menghilangkan rute `deadLetter` mencatat peringatan saat startup, dan kegagalan akhir hanya mencatat kategori yang disensor sebelum memanggil `nack(delivery, false, false)`.

## Helper pengujian dan rangkaian uji kontrak

- **Menggerakkan relay di pengujian integrasi**: Pada pengujian basis data terisolasi (lihat [Pengujian](../testing.md)) dengan backend `inMemory`, resolusi `messageBrokerOutboxRelayToken` dari `@nocobase/app-plugin-message-broker/server` dan panggil `await relay.round()` serta `await relay.idle()` secara eksplisit untuk memajukan pengiriman outbox secara deterministik tanpa menunggu interval polling 5 detik. Periksa dead letter dengan `inMemory.deadLetters(subscription)` dan cek status `outbox` / `inbox` dengan `broker.describe()`.
- **Pengujian kesesuaian untuk adaptor kustom**: Saat mengimplementasikan adaptor message broker pihak ketiga, jalankan `defineMessageBrokerContract` yang diekspor dari `@nocobase/message-broker/contract` untuk memverifikasi kepatuhan kontrak penuh.

## Dokumentasi terkait

- [Kunci konkurensi](concurrency.md): Mengonfigurasi kunci bersama untuk relay outbox multi-instans
- [Antrean](queues.md): Antrean dengan pengiriman tertunda, prioritas, pembatasan laju, dan deduplikasi `jobIdProducer`
- [Tugas latar belakang](jobs.md): Tugas latar belakang sekali jalan biasa dan jadwal berkala
- [Realtime](realtime.md): Notifikasi dorong realtime ringan untuk browser aktif
- [Token layanan](../../reference/service-tokens.md): Referensi cepat jalur impor token layanan inti dan plugin
- [Pengujian](../testing.md): Lingkungan pengujian basis data terisolasi dan penataan pengujian integrasi aplikasi
