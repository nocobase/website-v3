---
title: Logging
metaDescription: "Gunakan @nocobase/logging dan loggingToken di aplikasi server NocoBase 3 langkah demi langkah: peroleh logger bernama dan child logger, korelasikan requestId, pahami penyensoran secret dua lapis, sesuaikan logging.level secara langsung, serta konfigurasikan rotasi file config.yml dan transport Pino kustom."
---

NocoBase 3 membungkus Pino di dalam `@nocobase/logging`, yang dirangkai oleh `LoggingProvider` sebagai singleton container `loggingToken` untuk menangani log file JSON Lines terstruktur, keluaran konsol, log akses HTTP, dan penyensoran bidang sensitif.

Templat bawaan sudah mendaftarkan `LoggingProvider` dan `requestLoggingMiddleware` di `server/app.ts` serta mengonfigurasi keluaran file bergulir dan konsol di `server/config/logging.ts`. **Tidak diperlukan pengaturan tambahan selama pengembangan: cukup resolve `loggingToken` secara langsung untuk menulis log terstruktur.**

> [!TIP]
> Panduan ini membahas **log runtime aplikasi** yang digunakan pengembang dan operator untuk pemecahan masalah. Untuk catatan bisnis yang dipakai dalam kepatuhan keamanan, akuntabilitas aktor, dan jejak perubahan data, gunakan [Log audit](audit-logs.md). Untuk bagian konfigurasi kustom dan live reload, lihat [Konfigurasi](configuration.md).

## Mulai cepat: menulis log terstruktur dan mengorelasikan permintaan

### 1. Memperoleh logger bernama dan menurunkan child logger

Panggil `logging.getLogger(source)` untuk mendapatkan dan men-cache Pino `Logger` bernama (secara otomatis mencatat `logger: source`, atau `'system'` jika diabaikan). Ikuti konvensi Pino: **berikan objek bidang terstruktur sebagai argumen pertama dan pesan statis singkat sebagai argumen kedua**, serta letakkan objek galat pada kunci `err` untuk ekstraksi stack dan penyensoran otomatis:

```ts
// server/services/pay-order.ts
import type { Logger } from '@nocobase/logging';

export async function payOrder(
  ordersLog: Logger,
  orderId: string,
  amountCents: number,
  requestId?: string,
): Promise<{ orderId: string; status: 'paid' }> {
  // Turunkan child logger untuk operasi bisnis ini agar tidak mengulang bidang yang sama di setiap entri
  const log = ordersLog.child({
    orderId,
    ...(requestId ? { requestId } : {}),
  });

  log.info({ amountCents }, 'Processing order payment');

  try {
    // Jalankan penagihan dan perbarui status pesanan
    log.info({ status: 'paid' }, 'Order payment completed');
    return { orderId, status: 'paid' };
  } catch (err) {
    log.error({ err, amountCents }, 'Order payment failed');
    throw err;
  }
}
```

### 2. Meneruskan `requestId` di rute HTTP

Framework tidak melampirkan instans `Logger` pada `c.var` milik Hono. Pada rute kustom, resolve `loggingToken` dari container untuk mendapatkan `Logger` bernama, dan ambil ID permintaan saat ini melalui `getRequestId(c)` yang diekspor dari `@nocobase/app-server/router` agar log bisnis terhubung dengan log akses HTTP yang dicatat framework:

```ts
// server/routes/orders.ts
import type { Application } from '@nocobase/app-server/application';
import { loggingToken } from '@nocobase/app-server/logging';
import { defineApiRoutes, getRequestId } from '@nocobase/app-server/router';
import { Hono } from 'hono';
import { payOrder } from '../services/pay-order.js';

export const orderRoutes = defineApiRoutes<Application>((app) => {
  const ordersLog = app.container.resolve(loggingToken).getLogger('orders');
  const router = new Hono();

  router.post('/orders/:id/pay', async (c) => {
    const requestId = getRequestId(c);
    const orderId = c.req.param('id');
    const { amountCents } = await c.req.json<{ amountCents: number }>();

    const result = await payOrder(ordersLog, orderId, amountCents, requestId);
    return c.json({ data: result });
  });

  return router;
});
```

Untuk pola endpoint produksi lengkap yang mencakup autentikasi, otorisasi, dan validasi, lihat [Rute](routes.md). Untuk menyuntikkan `Logger` melalui konstruktor pada `ServiceProvider`, lihat [Layanan dan container](services-and-container.md).

## Mekanisme inti dan batasan keamanan

### Level log dan batas ukuran satu baris

Level bawaan berurutan dari tingkat keparahan tertinggi ke terendah adalah `fatal`, `error`, `warn`, `info` (default), `debug`, `trace`, dan `silent` (nonaktif). Level kustom tambahan dapat dideklarasikan melalui `logging.customLevels`.

- **Jangan menyisipkan nilai dinamis ke dalam string pesan**: letakkan ID, status, dan durasi di dalam objek bidang terstruktur agar dapat dicari dan diagregasi. Bidang dasar (`time`, `level`, `logger`, `service`, `appId`) disuntikkan secara otomatis oleh framework.
- **Perlindungan luapan satu baris `32 KiB`**: keluaran file dan konsol bawaan secara otomatis memadatkan setiap entri terserialisasi yang melebihi `32 KiB` dan menandainya dengan `truncated: true` (hanya mempertahankan metadata inti, stack galat yang dipangkas, serta bidang korelasi utama). Jangan pernah mencatat seluruh body permintaan atau array besar secara langsung.

### Pencatatan akses HTTP otomatis dan `requestId`

Framework secara otomatis memasang `requestIdMiddleware()` pada router `/api`, dan templat bawaan mendaftarkan `requestLoggingMiddleware` pada router root di `server/app.ts` (hanya mencatat `/api` dan `/api/*`):

- **Propagasi `requestId`**: memakai ulang header masuk `x-request-id` yang valid atau menghasilkan UUID secara otomatis. Nilai yang sama ditulis ke log akses, dikembalikan pada header respons `x-request-id`, serta disertakan dalam `error.requestId` pada respons `ApiError`.
- **Level log berbasis status**: mencatat permintaan `/api` dan `/api/*` secara otomatis (melewati jalur non-API dan `/api/healthz`, menggunakan sumber logger `'request'`): awal permintaan pada level `debug`, `< 400` pada `info`, `400..499` pada `warn`, dan `>= 500` atau pengecualian tak tertangani pada `error`.
- **Perlindungan jalur dan parameter**: `req.path` hanya mencatat pola rute Hono (seperti `/api/orders/:id`), tidak pernah URL mentah yang mungkin memuat token. Parameter rute dan kueri melewati daftar izin serta pemeriksaan nama sensitif: nilai `req.params` yang tidak diizinkan diganti dengan `'[REDACTED]'`, dan entri `req.query` yang tidak diizinkan dibuang. Header permintaan yang terdaftar dalam daftar izin terkontrol hanya dicatat pada level `debug` atau `>= 400`.

### Penyensoran secret otomatis dua lapis

Logging server mengaktifkan dua lapisan penyensoran independen secara default untuk mencegah kebocoran kredensial secara tidak sengaja:

1. **Lapisan 1: Pino `redact`** (26 jalur bawaan): mencakup `password`, `password_confirmation`, `token`, `accessToken`, `refreshToken`, `apiKey`, dan `secret` pada tingkat atas maupun bersarang satu tingkat, serta `authorization` dan `cookie` pada tingkat atas dan header permintaan (mencakup huruf kecil maupun huruf kapital). Aturan `redact` kustom digabungkan secara otomatis dengan jalur bawaan, bukan menimpanya.
2. **Lapisan 2: Penyensoran wajib pada keluaran bawaan dan serializer `err` (`sanitizeLog()`)**: ditegakkan pada batas penulisan file/konsol bawaan dan serialisasi galat, serta tetap aktif meskipun `logging.redact: false` dikonfigurasi. Lapisan ini secara rekursif menyensor nama kunci sensitif (sambil tetap mempertahankan kunci penghitung penggunaan seperti `inputTokens`, `maxTokens`, dan `tokensUsed`), kunci privat PEM, token `Bearer` / `Basic`, kredensial di URL, serta prefiks token API yang umum.

> [!WARNING]
> Mengonfigurasi `transport` Pino kustom akan melewati alur keluaran file dan konsol bawaan, sehingga hanya menyisakan penyensoran Lapisan 1 Pino `redact` dan serializer `err`. Jangan pernah mengatur `logging.redact: false` saat menggunakan `transport` kustom, dan pastikan alur pengumpul log hilir menangani penyensoran dengan benar.

## Konfigurasi produksi dan penyetelan langsung

### Konfigurasi `config.yml` dan perbedaan templat bawaan

`server/config/logging.ts` pada templat bawaan menyetel `level: 'info'`, mengaktifkan log file bergulir (`storage/logs`, prefiks `app`, retensi 7 hari, 10 MB per file, total 500 MB), serta mengarahkan log akses `request` ke prefiks file khusus. Di dalam kode, `console.pretty` otomatis mengikuti `NODE_ENV !== 'production'`.

> [!NOTE]
> `config.example.yml` pada templat ditujukan untuk deployment produksi dan secara eksplisit menyetel `console.pretty: false`. Jika Anda menyalinnya langsung menjadi `config.yml` untuk pengembangan lokal, konsol juga akan mengeluarkan baris JSON; ubah `console.pretty` menjadi `true` atau hapus entri tersebut untuk mengembalikan keluaran yang mudah dibaca manusia.

Timpa pengaturan di `config.yml` untuk produksi sesuai kebutuhan, atau pisahkan modul bervolume tinggi ke file log tersendiri:

```yaml
# Contoh penimpaan produksi config.yml
logging:
  level: info
  console:
    enabled: true
    pretty: false
  file:
    enabled: true
    name: app
    retentionDays: 14
    maxFileSizeMB: 20
    maxTotalSizeMB: 1000
  loggers:
    request:
      file:
        name: request
    orders:
      level: info
      file:
        name: orders
```

| Opsi | Default | Mode penerapan | Keterangan |
| --- | --- | --- | --- |
| `level` | `'info'` | Pembaruan langsung (`live`) | Dipetakan dari variabel lingkungan `APP_LOG_LEVEL` |
| `console.enabled` / `pretty` | `true` / `true` saat dev | Perlu restart | Saat `pretty: true`, log `INFO` dari `request` menyederhanakan detail panjang di keluaran konsol (log file tetap lengkap) |
| `console.color` | Otomatis (`FORCE_COLOR` > `NO_COLOR` > `isTTY`) | Perlu restart | Hanya berlaku bila `console.pretty: true` |
| `file.enabled` | `true` | Perlu restart | Jika diatur `false` secara global, `loggers.<source>.file.enabled: true` per sumber tidak dapat mengaktifkan kembali keluaran file |
| `file.directory` / `name` | `storage/logs` / `'app'` | Perlu restart | Lingkungan multi-app terkelola mengunci direktori ke `storage/logs`; `name` hanya mengizinkan `[a-zA-Z0-9_-]+` |
| `file.retentionDays` | `7` | Perlu restart | Masa retensi dalam hari untuk arsip log lama (bilangan bulat positif) |
| `file.maxFileSizeMB` / `maxTotalSizeMB` | `10` / `500` | Perlu restart | Batas ukuran per file dan batas ukuran total direktori (batas pertama harus `<=` batas kedua) |
| `loggers.<source>` | Hanya `request` yang dipisah secara default | Perlu restart | Penimpaan per sumber untuk `level`, `enabled`, `base`, `redact`, dan `file` (`file` per sumber hanya mendukung `enabled`, `name`, dan `directory`; beberapa sumber boleh berbagi `file.name` yang sama) |

- **Isolasi keluaran CLI**: saat menjalankan perintah melalui CLI aplikasi, log konsol beralih ke `stderr` secara otomatis agar keluaran standar `--json` tetap bersih.
- **Bidang usang (deprecated)**: bidang lawas `logging.default`, `logging.pretty`, dan `logging.file.maxSizeMB` sudah usang dan memunculkan peringatan; gunakan `getLogger(name)`, `logging.console.pretty`, dan `logging.file.maxTotalSizeMB`.

### Menyesuaikan level log sementara secara online

Hanya `logging.level` yang mendukung pembaruan langsung (perubahan langsung berlaku pada logger aktif yang ada maupun yang baru dibuat). Saat pemecahan masalah secara langsung, naikkan level sementara ke `debug` melalui CLI konfigurasi (lihat [Referensi CLI](../../reference/cli.md)):

```bash
# Periksa sumber aktif untuk memastikan APP_LOG_LEVEL atau kebijakan host tidak menutupinya
pnpm nocobase config get logging.level --explain --json

# Beralih sementara ke debug (langsung berlaku tanpa restart)
pnpm nocobase config set logging.level=debug --target store

# Kembalikan penimpaan setelah pemecahan masalah agar kembali ke level dasar
pnpm nocobase config unset logging.level --target store
```

Jika `APP_LOG_LEVEL` diatur di variabel lingkungan atau runtime multi-app terkelola menerapkan kebijakan logging, perubahan di penyimpanan runtime akan tertutupi oleh sumber berprioritas lebih tinggi.

## Lanjutan: rotasi file, transport kustom, dan kontrol terprogram

### Rotasi file bawaan dan kontrol terprogram

- **Arsip bergulir bawaan**: file dinamai `<name>.<YYYY-MM-DD>.<000000>.log`. Saat restart, penulisan otomatis dilanjutkan pada file terbaru untuk hari berjalan. Ukuran diperiksa sebelum setiap penulisan guna mencegah luapan batas dan pemotongan, dan file lama yang melebihi `retentionDays` atau `maxTotalSizeMB` dipangkas secara asinkron berdasarkan waktu modifikasi (selalu mempertahankan file yang sedang aktif).
- **Kontrol level terprogram dan pengujian unit**: panggil `logging.setLevel(level, loggerName?)` untuk mengubah level secara dinamis saat runtime (`LoggingProvider.shutdown()` secara otomatis melakukan flush dan menutup stream file saat shutdown). Di pengujian unit, gunakan `createSilentLoggingConfig()` yang diekspor dari `@nocobase/logging` agar keluaran tes tetap senyap (lihat [Pengujian](../testing.md)).

### Transport Pino kustom

Untuk meneruskan log ke pengumpul eksternal seperti OpenTelemetry atau Loki, konfigurasikan transport Pino standar di bawah `logging.transport` atau `logging.loggers.<source>.transport` (`destination` dan `file` mendukung placeholder `{logger}`):

```yaml
# Contoh transport Pino kustom di config.yml (hanya untuk deployment standalone)
logging:
  level: info
  transport:
    target: pino/file
    options:
      destination: ./storage/logs/{logger}.jsonl
      mkdir: true
```

Perhatikan tiga batasan saat menggunakan `transport` kustom:

- Opsi ini mengambil alih dan mengabaikan keluaran `file` dan `console` bawaan milik logger;
- Stream yang mendasarinya harus dapat ditutup (mengimplementasikan `end()` dan `once()`);
- **Di lingkungan multi-app terkelola, kebijakan host secara otomatis menghapus transport kustom**, lalu kembali ke keluaran bawaan.

## Dokumentasi terkait

- [Log audit](audit-logs.md): jejak kepatuhan operasi tulis bisnis, penyensoran dan pemotongan, serta audit basis data Enterprise
- [Konfigurasi](configuration.md): prioritas berkas konfigurasi, pemetaan variabel lingkungan, dan live reload
- [Referensi konfigurasi](../../reference/configuration.md): indeks bagian konfigurasi `logging` dan konfigurasi lengkap
- [Rute](routes.md): `getRequestId`, `ApiError`, dan pola endpoint bisnis kustom
- [Layanan dan container](services-and-container.md): menyuntikkan `Logger` ke layanan dan siklus hidup `ServiceProvider`
- [Service token](../../reference/service-tokens.md): jalur impor `loggingToken` dan service token inti
- [Pengujian](../testing.md): lingkungan pengujian terisolasi dan pola pengujian unit server
