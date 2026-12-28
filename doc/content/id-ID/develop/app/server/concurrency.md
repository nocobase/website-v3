---
title: Kunci konkurensi
metaDescription: "Gunakan @nocobase/concurrency dan concurrencyServiceToken di server NocoBase 3, mencakup eksekutor sinkron bawaan, lompati berbatas waktu dan lease manual, jebakan nama sumber daya berkardinalitas tinggi, pengaturan config.yml, serta kunci terdistribusi Redis Enterprise."
---

Ketika beberapa permintaan atau tugas latar belakang berpotensi memproses sumber daya bisnis yang sama secara bersamaan (seperti rekonsiliasi merchant, sinkronisasi idempoten dengan gateway pembayaran eksternal, atau penentuan pemimpin outbox relay), Anda perlu menyerialisasi bagian kritis (critical section) untuk nama sumber daya tersebut.

Templat bawaan NocoBase 3 sudah memasang dan mengaktifkan `@nocobase/app-plugin-concurrency/server` di `server/plugins.ts` serta mengonfigurasi backend `mutex` satu proses di `server/config/concurrency.ts`. **Tidak diperlukan konfigurasi tambahan selama pengembangan: cukup resolve `concurrencyServiceToken` dan langsung gunakan.**

> [!TIP]
> Kunci konkurensi hanya mengoordinasikan mutual exclusion bagian kritis di tingkat aplikasi; mekanisme ini tidak dapat menggantikan transaksi basis data atau batasan unik (unique constraint), serta tidak menyediakan pembatasan laju (rate limiting) maupun semafor. Untuk konsistensi atomik basis data dan penguncian optimistik, lihat [Transaksi](../database/transactions.md). Untuk pemerataan beban asinkron atau pembatasan laju global lintas instans, lihat [Antrean](queues.md). Untuk pengiriman event yang terikat secara atomik dengan transaksi basis data, lihat [Message broker](message-broker.md).

## Kapan menggunakan kunci konkurensi

| Mekanisme | Masalah yang diselesaikan | Kasus penggunaan umum |
| --- | --- | --- |
| [Transaksi](../database/transactions.md), batasan unik, dan penguncian optimistik | Menjamin atomisitas dan konsistensi pada penulisan basis data lintas tabel | Pemotongan saldo, transisi status pesanan, pencegahan konflik kunci unik |
| **Kunci konkurensi (halaman ini)** | Menyerialisasi bagian kritis tingkat aplikasi untuk nama sumber daya logis yang sama | Sinkronisasi API eksternal yang idempoten, rekonsiliasi merchant, preemption relay terjadwal satu instans |
| [Cache](cache.md) `wrap()` | Menggabungkan pemuatan bersamaan untuk kunci cache yang belum ada dalam satu proses | Mencegah stampede pada kamus data panas dan kueri konfigurasi |
| [Antrean](queues.md) / [Tugas latar belakang](jobs.md) | Pemerataan beban asinkron, percobaan ulang, pengiriman tertunda, dan pembatasan laju global lintas instans | Ekspor batch, notifikasi asinkron, pemanggilan API eksternal dengan batas laju |

## Mulai cepat: menyerialisasi bagian kritis dengan eksekutor sinkron

Untuk sebagian besar skenario, utamakan `manager.createSynchronous(name, options?)`. Framework akan mengambil kunci secara otomatis dan melepaskannya setelah callback selesai, sehingga mencegah kebocoran kunci akibat `try / finally` yang terlewat.

### Opsi 1: menunggu kunci dan melepas otomatis (`run`)

Di dalam handler rute atau metode layanan bisnis, resolve `concurrencyServiceToken`, ambil manager default, lalu jalankan bagian kritis:

```ts
// Di dalam handler rute atau metode layanan bisnis
import { concurrencyServiceToken } from '@nocobase/app-plugin-concurrency/server';

const concurrency = app.container.resolve(concurrencyServiceToken);
const manager = await concurrency.getManager();
const executor = await manager.createSynchronous(
  `orders:reconcile:${merchantId}`,
  { ttl: 15_000 },
);

const summary = await executor.run(async () => {
  return reconcileMerchantOrders(merchantId);
});
```

### Opsi 2: lompati berbatas waktu atau non-blocking (`tryRun`, disarankan untuk endpoint)

`executor.run()` tidak memiliki batas waktu tunggu bawaan. Untuk permintaan HTTP eksternal, gunakan `executor.tryRun(fn, timeoutMs, { signal? })` guna membatasi waktu tunggu dan mencegah penumpukan permintaan tanpa batas:

```ts
// Tunggu maksimal 500ms; lewati eksekusi jika kunci tidak diperoleh tepat waktu
const result = await executor.tryRun(
  async () => reconcileMerchantOrders(merchantId),
  500,
);

if (!result.acquired) {
  return { skipped: true };
}
return { skipped: false, summary: result.value };
```

- Mengabaikan `timeoutMs` atau memberikan `0` akan melakukan **satu kali percobaan non-blocking** (langsung mengembalikan `{ acquired: false }` jika pemegang lain sudah memiliki kunci), cocok untuk relay latar belakang atau preemption polling terjadwal. Memberikan bilangan bulat positif (`1..2147483647` ms) akan menunggu hingga jendela batas waktu tersebut.

> [!IMPORTANT]
> **Waktu pemanggilan siklus hidup**: memanggil `resolve(concurrencyServiceToken)` sejak dini di `ServiceProvider.register()`, `boot()`, atau di tingkat atas pabrik rute bersifat aman. Namun, **`concurrency.getManager()` hanya boleh dipanggil setelah aplikasi menyelesaikan `start()`** (di dalam handler rute HTTP, eksekusi tugas latar belakang, atau `ServiceProvider.ready()`). Memanggilnya lebih awal akan melempar `ConcurrentAcquireError`.

## Penggunaan lanjutan dan jebakan umum

### Mengelola lease secara manual (`createLock`)

Gunakan `manager.createLock(name, options?)` hanya ketika kepemilikan kunci melintasi beberapa langkah kondisional atau perlu dilepas lebih awal berdasarkan status antara, dan selalu lepaskan lease di dalam `try / finally`:

```ts
const manager = await concurrency.getManager();
const lock = await manager.createLock('orders:outbox:relay', { ttl: 10_000 });

const lease = await lock.tryLock(0); // Percobaan non-blocking; mengembalikan undefined jika gagal memperoleh kunci
if (!lease) {
  return { skipped: true, processed: 0 };
}

try {
  const processed = await relayBatch();
  return { skipped: false, processed };
} finally {
  await lease.release();
}
```

Di dalam namespace yang sama, `createLock` dan `createSynchronous` bersaing pada kunci yang sama apabila keduanya menggunakan `name` sumber daya yang sama.

### Empat batasan pengembangan utama

1. **Jangan pernah menggunakan string berkardinalitas tinggi tanpa batas sebagai nama sumber daya**: `mutex` satu proses bawaan menyimpan setiap `name` yang pernah digunakan di dalam `Map` memori hingga proses berhenti. Jangan pernah menyisipkan UUID sekali pakai, stempel waktu, atau ID per permintaan ke dalam nama kunci (seperti `order:req:${uuid}`); gunakan kunci yang terbatas dan stabil seperti pengenal tenant, merchant, modul, atau shard tetap.
2. **`ttl` adalah masa berlaku lease yang dapat diperpanjang, bukan batas waktu eksekusi**: urutan prioritasnya adalah `options.ttl` > `ttl` konfigurasi backend > default `10000` ms. Backend `mutex` lokal memvalidasi `ttl` lalu mengabaikannya. Backend Redis Enterprise memperpanjang lease secara otomatis selama kunci dipegang; jika perpanjangan gagal, peringatan akan dicatat di log tanpa menghentikan callback yang sedang berjalan secara paksa.
3. **`AbortSignal` hanya membatalkan fase tunggu, dan kegagalan tidak pernah disamarkan sebagai perebutan kunci**: membatalkan fase tunggu dengan `{ signal }` akan melempar `ConcurrentAbortError`, tidak memengaruhi pengantre lain pada sumber daya yang sama, dan tidak secara otomatis melepaskan lease yang sudah memasuki bagian kritis. Kegagalan mendasar seperti koneksi Redis terputus, batas waktu habis, atau layanan yang belum dimulai akan langsung melempar galat alih-alih mengembalikan `{ acquired: false }` atau `undefined`.
4. **Referensi cepat kelas galat standar (seluruhnya diekspor dari `@nocobase/concurrency`)**:

| Kelas galat | Skenario pemicu umum |
| --- | --- |
| `ConcurrentConfigurationError` | Struktur konfigurasi atau opsi tidak valid, nama backend tidak ditemukan pada `getManager(name)`, duplikasi namespace lokal, atau adaptor belum terdaftar |
| `ConcurrentAcquireError` | Memanggil `getManager()` sebelum layanan menyelesaikan `start()`, galat komunikasi Redis mendasar, atau batas waktu perintah habis |
| `ConcurrentAbortError` | `AbortSignal` terpicu saat menunggu, atau memanggil `getManager()` / mengambil kunci setelah layanan memasuki `shutdown()` atau ditutup |
| `ConcurrentReleaseError` | Pelepasan mendasar gagal saat `lease.release()` manual (dapat dicoba ulang pada `lease` yang sama) |
| `ConcurrentCloseError` | Gagal menutup koneksi mendasar atau melepaskan sumber daya kunci saat shutdown |

## Konfigurasi produksi dan kunci terdistribusi Redis Enterprise

### Penyetelan lokal dan beberapa namespace (config.yml)

`server/config/concurrency.ts` pada templat bawaan menggunakan `defineConcurrencyConfig()` untuk mengonfigurasi backend satu proses `memory` (`adapter: mutex`) dan mendukung penimpaan backend default melalui variabel lingkungan **`CONCURRENCY_DEFAULT`**. Bagian root secara ketat hanya mengizinkan `default` dan `backends`:

```yaml
# config.yml (di direktori root aplikasi)
concurrency:
  default: memory
  backends:
    memory:
      adapter: mutex
      namespace: orders-main
    reports:
      adapter: mutex
      namespace: orders-reports
```

- Jika `namespace` diabaikan, nilainya mengikuti nama aplikasi secara default. Mendefinisikan beberapa backend `mutex` lokal di aplikasi yang sama **wajib menggunakan nilai `namespace` yang berbeda**, dan `adapter: mutex` melarang konfigurasi `connection`.
- `getManager(name)` melakukan pencarian ketat: memberikan nama yang tidak dikenal atau `'default'` langsung melempar galat tanpa fallback diam-diam. Mengubah `concurrency.default` secara langsung saat runtime hanya memengaruhi panggilan `getManager()` tanpa argumen berikutnya (dan harus menunjuk ke backend yang dideklarasikan saat startup); mengubah `connection`, `namespace`, atau `ttl` memerlukan restart.
- `mutex` satu proses hanya bekerja di dalam satu proses Node.js (menginisialisasinya di luar lingkungan pengembangan akan mencatat peringatan di log).

### Deployment multi-instans: beralih ke backend Redis Enterprise

> [!NOTE]
> Backend kunci terdistribusi Redis disediakan oleh plugin Enterprise `@nocobase/app-plugin-concurrency-redis`. Templat Community dan Professional tidak menyertakan plugin ini. Templat Enterprise memasangnya secara bawaan tanpa mengaktifkannya; sebelum digunakan, daftarkan secara eksplisit di `server/plugins.ts` pada setiap instans, dan **posisinya harus berada setelah `@nocobase/app-plugin-concurrency/server`**.

Langkah 1: daftarkan plugin di `server/plugins.ts`:

```ts
// server/plugins.ts
import concurrency from '@nocobase/app-plugin-concurrency/server';
import concurrencyRedis from '@nocobase/app-plugin-concurrency-redis/server';
import {
  defineServerPlugins,
  type AppServerPlugins,
} from '@nocobase/app-server/plugins';

const serverPlugins: AppServerPlugins = defineServerPlugins([
  concurrency,
  // ...plugin lainnya
  concurrencyRedis,
]);

export default serverPlugins;
```

Langkah 2: konfigurasikan `adapter: redis` di `config.yml` pada root aplikasi lalu tetapkan sebagai default (string YAML bersifat literal dan tidak mengekspansi `${...}` secara otomatis; suntikkan kata sandi dan sertifikat melalui izin berkas terbatas, penyimpanan konfigurasi, atau pemetaan variabel lingkungan eksplisit):

```yaml
# config.yml
concurrency:
  default: redis
  backends:
    memory:
      adapter: mutex
    redis:
      adapter: redis
      namespace: orders-prod
      ttl: 10000
      connection:
        host: 127.0.0.1
        port: 6379
        db: 0
        username: default
        password: replace-with-your-redis-password
        connectTimeout: 1000
        commandTimeout: 1000
        tls:
          servername: redis.internal.example.com
```

Empat batasan utama saat menggunakan kunci terdistribusi Redis di produksi:

- **Koneksi standalone khusus, fail-fast**: setiap backend Redis yang diaktifkan membuka satu koneksi standalone khusus dengan antrean offline dan penyambungan ulang otomatis dinonaktifkan. Adaptor yang belum terdaftar langsung melempar galat dan tidak pernah beralih diam-diam ke `mutex` lokal. **Redis Cluster, Sentinel, dan string koneksi `url` tidak didukung.**
- **Validasi ketat pada bidang koneksi**: hanya menerima `host` (default `'127.0.0.1'`), `port` (default `6379`), `db` (default `0`), `username`, `password`, `connectTimeout` / `commandTimeout` (default `1000` ms), dan `tls` (`true` atau `{ servername?, ca?, cert?, key? }`, dengan bidang sertifikat disensor otomatis dan verifikasi sertifikat wajib berlaku).
- **Isolasi multi-aplikasi**: konfigurasi yang berbagi `namespace` sama di dalam `db` Redis yang sama akan bersaing pada kunci yang sama. Tetapkan nilai `namespace` yang berbeda ketika beberapa aplikasi berbagi Redis. Panggil `concurrency.describe?.()` untuk membaca ringkasan status backend tanpa kredensial.
- **Tanpa fencing token**: jika jeda proses yang panjang atau partisi jaringan menyebabkan lease kedaluwarsa, penyimpanan hilir tidak secara otomatis menolak penulisan tertunda dari pemegang kunci lama, sehingga jalur penulisan tetap harus idempoten atau memvalidasi versi basis data.

### Urutan shutdown dan backend kustom

- **Hentikan pekerjaan bisnis sebelum menghentikan kunci**: selama shutdown aplikasi, `ConcurrencyService.shutdown()` langsung menolak permintaan kunci baru, melepaskan lease yang telah terkonfirmasi, dan menutup koneksi tanpa menunggu callback yang sedang berjalan selesai. Oleh karena itu, tugas terjadwal dan loop relay yang bergantung pada kunci konkurensi harus berhenti sebelum layanan konkurensi ditutup.
- **Ekstensi dengan backend kunci kustom**: untuk mengintegrasikan penyimpan kunci terdistribusi lain, panggil `concurrency.registerImplementation(adapter, implementation)` di `ServiceProvider.register()` untuk mendaftarkan implementasi kustom.

## Dokumentasi terkait

- [Transaksi](../database/transactions.md): batasan transaksi basis data, batasan unik, dan penguncian optimistik
- [Message broker](message-broker.md): koordinasi outbox relay multi-instans menggunakan kunci konkurensi
- [Cache](cache.md): penggabungan pemuatan bersamaan dalam satu proses dan cache Redis bersama Enterprise
- [Konfigurasi](configuration.md): berkas konfigurasi, penyensoran secret, dan pemetaan variabel lingkungan
- [Service token](../../reference/service-tokens.md): pencarian cepat jalur impor service token inti dan plugin
- [Ringkasan deployment klaster](../../../manual/operations/cluster/overview.md): pemeriksaan kesiapan klaster Enterprise dan infrastruktur bersama
