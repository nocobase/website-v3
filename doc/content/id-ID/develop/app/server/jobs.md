---
title: Tugas latar belakang
metaDescription: "Panduan langkah demi langkah tugas latar belakang server NocoBase 3: jalankan tugas asinkron sekali jalan dalam tiga langkah, bangun jadwal berkala dari aturan minimal hingga integrasi UI admin, ikuti tiga aturan keandalan, alihkan komputasi berat ke worker thread, konfigurasikan Redis Enterprise untuk deployment multi-instans, dan tulis pengujian unit."
---

Ketika suatu endpoint API perlu menjalankan pekerjaan yang memakan waktu (seperti mengekspor laporan besar, membuat dokumen secara massal, atau menyinkronkan dengan API eksternal yang lambat) maupun menjalankan tugas secara berkala, Anda tidak boleh memblokir permintaan HTTP; alihkan pekerjaan tersebut ke eksekusi latar belakang asinkron.

NocoBase 3 dilengkapi mesin tugas latar belakang bawaan yang didukung oleh `@nocobase/jobs` dan `@nocobase/app-server/jobs`. Templat default sudah mendaftarkan `JobExecutorServiceProvider` di `server/app.ts` dan mengonfigurasi backend `memory` satu proses yang siap pakai di `server/config/jobs.ts`. **Anda dapat langsung menulis kode bisnis dan menjalankan tugas tanpa konfigurasi awal apa pun.**

> [!TIP]
> Untuk menghubungkan jadwal berkala ke UI admin, riwayat eksekusi, dan perlindungan tumpang tindih lintas instans, lihat [Penjadwal](scheduler.md). Untuk pengiriman tertunda, prioritas pesan, deduplikasi kustom, atau pembatasan laju global, lihat [Antrean](queues.md). Untuk event asinkron yang wajib commit secara atomik bersama transaksi basis data bisnis, lihat [Message broker](message-broker.md).

## Kapan menggunakan tugas latar belakang

| Skenario umum | Pendekatan yang disarankan | Perbedaan inti |
| --- | --- | --- |
| Ekspor laporan, pembuatan massal, sinkronisasi eksternal lambat | Tugas latar belakang sekali jalan (`JobExecutor`, halaman ini) | Kelas tugas khusus, pelaporan progres (`0..100`), pemulihan interupsi saat graceful shutdown |
| Ringkasan harian, pemeriksaan kesehatan berkala, pembersihan data kedaluwarsa | Executor jadwal berkala (`ScheduleExecutor`, halaman ini) + [Penjadwal](scheduler.md) | Aturan cron/interval persisten; mendeklarasikan `meta` otomatis menghubungkannya ke UI admin dan riwayat eksekusi |
| Eksekusi tertunda, urutan prioritas, deduplikasi, pembatasan laju global, atau pembatalan aktif | [Antrean](queues.md) | Kontrol penjadwalan antrean yang lebih terperinci dan saluran multi-handler |
| Penulisan basis data dan event asinkron harus commit secara atomik, atau banyak modul mengonsumsi secara independen | [Message broker](message-broker.md) | Outbox transaksional dan Inbox idempoten memastikan tidak ada event yang hilang setelah commit |

## Tugas latar belakang sekali jalan

Menjalankan tugas latar belakang sekali jalan hanya membutuhkan tiga langkah: **definisikan kelas tugas, daftarkan dan mulai executor di dalam Provider, lalu masukkan tugas ke antrean dari kode bisnis Anda**.

### Langkah 1: Definisikan kelas tugas

Turunkan dari `Job<TPayload>` milik `@nocobase/jobs`, deklarasikan `jobName` statis, dan baca parameter tugas dari `this.payload` di dalam `execute()`:

```ts
// server/jobs/export-orders.ts
import { Job, type JobExecutionContext } from '@nocobase/jobs';

export interface ExportOrdersPayload {
  reportId: string;
  branch: string;
}

export class ExportOrdersJob extends Job<ExportOrdersPayload> {
  static readonly jobName = 'export-orders';

  async execute(_context: JobExecutionContext): Promise<void> {
    const { reportId, branch } = this.payload;
    await buildOrderReport(reportId, branch);
  }
}
```

- `static readonly jobName` wajib dideklarasikan pada subkelas itu **sendiri** (`jobName` yang diwarisi dari kelas induk akan ditolak) dan tidak boleh mengandung spasi maupun `:`. Konstruktor hanya menerima satu argumen `payload`.

### Langkah 2: Daftarkan dan mulai executor di dalam Provider

Resolusi `jobExecutorServiceToken` dari `@nocobase/app-server/jobs` di dalam `ServiceProvider` aplikasi, lalu kelola executor sesuai urutan siklus hidup: daftarkan kelas tugas di `boot()`, mulai konsumsi di `start()`, dan hentikan secara aman di `shutdown()`:

```ts
// server/providers/report-jobs.ts
import type { Application } from '@nocobase/app-server/application';
import { jobExecutorServiceToken } from '@nocobase/app-server/jobs';
import type { JobExecutor } from '@nocobase/jobs';
import { ServiceProvider } from '@nocobase/service-provider';
import { ExportOrdersJob } from '../jobs/export-orders.js';

export default class ReportJobsProvider extends ServiceProvider<Application> {
  readonly name = 'app/report-jobs';
  private executor?: JobExecutor;

  override async boot(): Promise<void> {
    const jobs = this.app.container.resolve(jobExecutorServiceToken);
    this.executor = jobs.getJobExecutor('@my-app/reports');
    this.executor.registerJob(ExportOrdersJob);
  }

  override async start(): Promise<void> {
    // Teruskan { consume: false } pada instans khusus produser yang tidak mengonsumsi tugas
    await this.executor?.setup({ consume: true });
  }

  override async shutdown(): Promise<void> {
    await this.executor?.shutdown();
  }
}
```

- **Rekomendasi penamaan `scope`**: Gunakan `@app-name/module-name` (seperti `'@my-app/reports'`) atau nama tanpa `/` (seperti `'app.reports'`). Framework mewajibkan `scope` bebas dari `:`, `\`, dan spasi, serta melarang `.` atau `..` sebagai segmen path. Satu `/` hanya diperbolehkan dalam format `@scope/name` (menulis `'app/reports'` langsung akan melempar kesalahan validasi).

### Langkah 3: Masukkan tugas ke antrean dari rute atau layanan

Panggil `jobs.getJobExecutor('@my-app/reports')` dengan **`scope` yang sama**, dan framework akan mengembalikan instans executor yang persis sama yang sudah didaftarkan dan dimulai oleh `ReportJobsProvider`. Panggil `executor.addJob(...)` untuk memasukkan tugas ke antrean secara asinkron dan langsung menerima tanda terima tugas:

```ts
// Di dalam handler rute atau layanan bisnis
const jobs = app.container.resolve(jobExecutorServiceToken);
const executor = jobs.getJobExecutor('@my-app/reports');

const receipt = await executor.addJob(
  new ExportOrdersJob({ reportId: 'rpt_001', branch: 'north' }),
);
// receipt: { jobId, jobName: 'export-orders', enqueuedAt }
```

### Peningkatan umum: pelaporan progres dan listener event

Untuk tugas berdurasi panjang yang perlu melaporkan progres ke log atau frontend, panggil `await context.reportProgress(value)` (`0..100`) di dalam `execute(context)`:

```ts
async execute(context: JobExecutionContext): Promise<void> {
  context.signal.throwIfAborted();
  await context.reportProgress(30);
  await buildOrderReport(this.payload.reportId, this.payload.branch);
  await context.reportProgress(100);
}
```

Dari luar, panggil `const off = executor.subscribe(listener)` untuk berlangganan event siklus hidup lokal pada instans ini: `JobStart`, `JobProgress` (termasuk `progress`), `JobEnd`, dan `JobError` (`reason`: `'handler-not-registered' | 'execute-failed' | 'interrupted'`). Jika suatu instans belum mendaftarkan kelas tugas yang cocok, tugas akan langsung gagal tanpa percobaan ulang.

## Executor jadwal berkala

Untuk menjalankan kode berdasarkan ekspresi cron atau interval tetap, gunakan `jobs.getScheduleExecutor(scope)`. Mulailah dengan jadwal berkala minimal, lalu aktifkan integrasi UI admin bila dibutuhkan.

### Langkah 1: Daftarkan tugas berkala minimal

Deklarasikan jadwal berkala di dalam `ServiceProvider` mengikuti siklus hidup pendaftaran di `boot()`, konsumsi di `start()`, dan penghentian aman di `shutdown()`:

```ts
// server/providers/daily-summary.ts
import type { Application } from '@nocobase/app-server/application';
import { jobExecutorServiceToken } from '@nocobase/app-server/jobs';
import type { ScheduleExecutor } from '@nocobase/jobs';
import { ServiceProvider } from '@nocobase/service-provider';

export default class DailySummaryProvider extends ServiceProvider<Application> {
  readonly name = 'app/daily-summary';
  private schedule?: ScheduleExecutor;

  override async boot(): Promise<void> {
    const jobs = this.app.container.resolve(jobExecutorServiceToken);
    this.schedule = jobs.getScheduleExecutor('@my-app/reports');

    await this.schedule.addJob({
      name: 'daily-order-summary',
      options: { cron: '0 2 * * *', tz: 'UTC' },
      payload: { branch: 'all' },
      execute: async (context) => {
        context.signal.throwIfAborted();
        await generateDailySummary(context.signal);
      },
    });
  }

  override async start(): Promise<void> {
    await this.schedule?.setup({ consume: true });
  }

  override async shutdown(): Promise<void> {
    await this.schedule?.shutdown();
  }
}
```

Setiap aturan wajib menentukan tepat satu dari `cron` atau `every` (dalam milidetik). Daftar lengkap bidang `ScheduleJobOption` tercantum di bawah ini:

| Bidang | Deskripsi |
| --- | --- |
| `cron` / `every` | Wajib tepat satu: ekspresi cron atau interval dalam milidetik |
| `tz` | Zona waktu IANA (default `'UTC'`) |
| `limit` | Jumlah maksimum pemicuan terjadwal (eksekusi manual `triggerNow` tidak dihitung ke batas ini) |
| `startDate` / `endDate` | Jendela waktu aktif; `startDate` tidak dapat digabung dengan `immediately: true`; `endDate <= Date.now()` menghapus aturan yang ada dan tidak menulis aturan baru |
| `immediately` | Apakah dijalankan sekali seketika saat aturan pertama kali dibuat (diabaikan saat memperbarui aturan yang sudah ada) |

Catatan: framework **melarang** penerusan `enabled`, `retry`, `retries`, `attempts`, `timeout`, atau `concurrency` pada `job` maupun `job.options` dan langsung melempar kesalahan bila ada (gunakan `meta.pausable`, `attempts` backend, `AbortSignal`, dan `meta.overlap` sebagai gantinya).

### Langkah 2: Tambahkan meta untuk UI admin dan perlindungan tumpang tindih

Secara default, tugas berkala yang didaftarkan bersifat internal (`visibility: 'internal'`) dan tidak muncul di UI admin. Menambahkan `meta` pada `addJob(...)` dan mengembalikan ringkasan objek biasa dari `execute` secara otomatis menghubungkan tugas ke [Penjadwal](scheduler.md) (`@nocobase/app-plugin-scheduler`), menampilkannya di bawah **System settings › Automation › Schedules** lengkap dengan riwayat eksekusi dan perlindungan tumpang tindih lintas instans:

```ts
import { APP_NS } from '@nocobase/i18n';

await this.schedule.addJob({
  name: 'daily-order-summary',
  options: { cron: '0 2 * * *', tz: 'UTC' },
  payload: { branch: 'all' },
  meta: {
    visibility: 'business', // 'internal' (default) | 'system' | 'business'
    title: { key: 'schedules.dailySummary.title', ns: APP_NS },
    description: { key: 'schedules.dailySummary.description', ns: APP_NS },
    overlap: 'skip', // Default: lease basis data terdistribusi mencegah tumpang tindih; setel 'allow' untuk eksekusi bersamaan
    pausable: true, // Izinkan administrator menjeda/melanjutkan di UI (default false)
    manualTrigger: true, // Izinkan administrator memicu secara manual di UI (default false)
  },
  execute: async (context) => {
    context.signal.throwIfAborted();
    const count = await generateDailySummary(context.signal);
    return { summarizedOrders: count }; // Otomatis disensor dan disimpan sebagai ringkasan eksekusi
  },
});
```

### Pemicuan manual, inspeksi, dan penghapusan aturan

- **Picu segera**: `await schedule.triggerNow('daily-order-summary', { jobId?, payload? })` memasukkan eksekusi segera ke antrean dan mengembalikan `ScheduleTriggerReceipt`. Perlu diingat ini adalah **pengantrean asinkron** dan tidak menunggu `execute` selesai; berlanggananlah melalui `schedule.subscribe(...)` dan dengarkan `ScheduleEnd` untuk mendeteksi penyelesaian (`attempts: 1` tetap; backend `memory` mengharuskan executor sedang mengonsumsi; di Redis, `jobId` duplikat dalam jendela retensi otomatis dideduplikasi secara diam-diam).
- **Periksa dan hapus aturan**: Gunakan `getJob(name)`, `listJob(start, end)`, dan `countJob()` untuk memeriksa aturan terdaftar, serta `removeJob(name)` untuk menghapus aturan persisten (saat shutdown aplikasi, panggil `shutdown()` saja dan jangan pernah menghapus aturan; Anda tetap harus mendaftarkan ulang handler saat restart).
- **Langganan event**: `schedule.subscribe(...)` memungkinkan Anda mendengarkan `ScheduleStart`, `ScheduleEnd`, `ScheduleError`, dan `ScheduleSkipped`.

## Tiga aturan menulis tugas yang andal

Saat berpindah dari pengembangan lokal ke eksekusi produksi yang andal, selalu ikuti ketiga aturan ini dalam implementasi `Job` dan `ScheduleJob`:

1. **Teruskan hanya data JSON biasa di payload**: Saat memasukkan ke antrean, framework menjalankan validasi salinan mendalam JSON ketat pada `payload`, menolak `undefined`, `NaN` / `Infinity`, `BigInt`, `Symbol`, fungsi, instans `Date` atau kelas, referensi melingkar, array renggang (sparse array), dan properti aksesor. Teruskan data polos seperti ID kunci utama dan string stempel waktu alih-alih entitas ORM atau objek `Date`.
2. **Pastikan logika tugas bersifat idempoten**: Percobaan ulang akibat kegagalan, pemulihan shutdown, dan pengiriman duplikat dapat menjalankan kode bisnis Anda lebih dari sekali. Lindungi penulisan basis data dengan batasan unik atau kunci idempotensi, dan buat berkas dengan menulis ke berkas sementara terlebih dahulu lalu menggantinya secara atomik. `addJob()` tidak ikut serta dalam transaksi basis data bisnis Anda; jika Anda memerlukan jaminan pemancaran event tanpa hilang setelah transaksi commit, gunakan transactional outbox di [Message broker](message-broker.md).
3. **Tanggapi `context.signal` untuk interupsi dan pemulihan yang aman**: `context.attempt` melacak jumlah eksekusi aktual. Pemanggilan `executor.shutdown()` saat aplikasi berhenti akan membatalkan `context.signal`:
   - Jika tugas mendeteksi pembatalan dan memanggil `context.signal.throwIfAborted()` atau melempar `JobInterruptedError` (hanya ketika `signal.aborted === true`), eksekusi dicatat sebagai `'interrupted'` dan dimasukkan kembali ke antrean untuk dilanjutkan pada startup berikutnya **tanpa mengurangi `attempts`**;
   - Jika tugas sudah melakukan commit hasil bisnisnya, kembalilah secara normal alih-alih melempar interupsi setelahnya;
   - Ikuti urutan shutdown ini: tutup `ScheduleExecutor` terlebih dahulu, hentikan penerimaan pengiriman tugas baru, dan tutup `JobExecutor` terakhir (`JobExecutorServiceProvider.shutdown()` berfungsi sebagai pengaman akhir untuk menutup executor yang tersisa).

## Lanjutan: Mengalihkan tugas intensif CPU ke worker thread

Ketika tugas latar belakang melibatkan pekerjaan intensif CPU seperti mengurai berkas besar, memproses gambar, atau kompresi, menjalankannya di thread utama akan memblokir permintaan HTTP. Gunakan `jobs.createWorker()` (dipasangkan dengan `@nocobase/jobs/worker`) untuk mengalihkan komputasi ke Node.js Worker Thread:

```ts
// server/workers/build-report.ts (mode modul)
import type { JobExecutionContext } from '@nocobase/jobs';
import { WorkerJob } from '@nocobase/jobs/worker';

export default class BuildReportWorker extends WorkerJob<{ rows: number }> {
  static readonly jobName = 'build-report';

  async execute(context: JobExecutionContext): Promise<void> {
    await context.reportProgress(50);
    // Jalankan komputasi intensif CPU
    await context.reportProgress(100);
  }
}
```

```ts
// Buat dan daftarkan tugas worker-thread di Provider.boot()
const jobs = this.app.container.resolve(jobExecutorServiceToken);
const executor = jobs.getJobExecutor('@my-app/reports');
const BuildReportJob = await jobs.createWorker<typeof BuildReportWorker>(
  new URL('../workers/build-report.js', import.meta.url),
  { abortTimeout: 5_000 },
);
executor.registerJob(BuildReportJob);
```

- Selain mode modul (`WorkerJob` / `WorkerScheduleJob` plus RPC dua arah melalui `createWorkerRpc`), mode native juga didukung: `jobs.createWorker(entry, { mode: 'native', type: 'job' | 'schedule', name, ... })` (jika menggunakan `transferList`, `workerOptions` wajib berupa fungsi yang mengembalikan opsi per eksekusi).
- `abortTimeout` bernilai default `5000` ms (`0` langsung menghentikan worker thread saat pembatalan). Modul worker dimuat ulang di dalam thread anak, jadi selalu gunakan `import type` saat mengimpor tipe dari modul host agar tidak memicu efek samping.

## Konfigurasi produksi: Penyetelan dan backend Redis Enterprise

Konfigurasi default langsung siap pakai untuk pengembangan satu node. Saat Anda perlu menyesuaikan konkurensi dan jumlah percobaan ulang, atau bersiap menuju deployment produksi multi-instans, konfigurasikan bagian `jobs` di `config.yml`.

### Menyetel konkurensi dan percobaan ulang lokal (config.yml)

Bagian konfigurasi `jobs` menerapkan **validasi tingkat atas yang ketat**: hanya `default` dan `backends` yang diizinkan di root. Kunci tingkat atas lama apa pun (seperti `jobs.memory` atau `jobs.redis`), meskipun tidak dipilih, langsung melempar kesalahan saat validasi startup.

Templat default `server/config/jobs.ts` menggunakan `validateAppJobsConfig` untuk mengonfigurasi awal backend `memory` satu proses (jalur persistensi default `storage/jobs`, `concurrency` dan `attempts` default masing-masing `1`, `backends.*.connection.password` dan `url` otomatis ditandai sebagai rahasia, serta tanpa variabel lingkungan `JOBS_*` bawaan). Sesuaikan di `config.yml` bila perlu:

```yaml
# Contoh penyetelan di config.yml
jobs:
  default: memory
  backends:
    memory:
      adapter: memory
      namespace: my-app
      concurrency: 2
      attempts: 3
      persistence:
        path: storage/jobs
```

| Opsi | Default | Deskripsi |
| --- | --- | --- |
| `adapter` | Wajib | `'memory'` (bawaan) atau `'redis'` (plugin Enterprise) |
| `namespace` | `appName` | Namespace isolasi fisik; digunakan sebagai awalan BullMQ di Redis |
| `concurrency` | `1` | Konkurensi lokal dalam satu instans executor (bilangan bulat positif, bukan batas lintas klaster) |
| `attempts` | `1` | Jumlah percobaan eksekusi maksimum untuk kegagalan biasa (termasuk eksekusi awal, bilangan bulat positif) |
| `persistence.path` | `storage/jobs` | Direktori berkas status yang hanya digunakan oleh `memory` |

**Urutan resolusi backend dan batasan `memory` satu proses**:

1. `name` eksplisit yang diteruskan ke `getJobExecutor(scope, name?)` (bila bukan `'default'` dan dideklarasikan di `jobs.backends`);
2. `jobs.default` (**langsung melempar kesalahan** jika menunjuk ke nama yang tidak ada di `jobs.backends`);
3. Fallback ke `memory` bawaan (mencatat peringatan di luar lingkungan `develop` / `development`).

Backend `memory` satu proses hanya menyimpan status ke `storage/jobs/` saat graceful shutdown. Mematikan proses secara paksa dapat menghilangkan tugas atau mengulang tugas lama, dan **banyak proses tidak boleh berbagi direktori status yang sama**. Di dalam satu proses, dua konfigurasi `memory` yang menunjuk ke berkas status tugas sekali jalan yang sama akan berbagi satu executor dan melempar kesalahan bila `concurrency` atau `attempts`-nya berbeda.

### Deployment multi-instans: Beralih ke backend Redis Enterprise

> [!NOTE]
> Backend eksekusi Redis disediakan oleh plugin Enterprise `@nocobase/app-plugin-jobs-redis`. Templat Community dan Professional tidak menyertakan plugin ini; templat Enterprise memasangnya tanpa mengaktifkannya, sehingga sebelum menggunakannya Anda harus mendaftarkan `@nocobase/app-plugin-jobs-redis/server` secara eksplisit di `server/plugins.ts` pada setiap instans produser maupun konsumen.

Setelah mendaftarkan plugin, alihkan backend default ke `redis` di `config.yml`:

```yaml
jobs:
  default: redis
  backends:
    redis:
      adapter: redis
      namespace: my-app
      concurrency: 4
      attempts: 3
      connection:
        host: 127.0.0.1
        port: 6379
        db: 0
      removeOnComplete:
        count: 1000
      removeOnFail:
        age: 604800
```

- **Tanpa fallback diam-diam**: Memilih `adapter: redis` tanpa mendaftarkan plugin Redis akan melempar `JobsBackendNotRegisteredError` dan tidak pernah diam-diam mundur ke `memory`.
- **Persyaratan operasional Redis**: Aktifkan persistensi dan setel `maxmemory-policy noeviction`. Menghubungkan ke Redis Cluster tidak disarankan (jika terpaksa, sertakan `{hash-tag}` di `namespace`). `removeOnComplete` default `{ count: 1000 }` dan `removeOnFail` default `{ age: 604800 }` (7 hari, dalam detik).

## Pengujian unit

Di pengujian unit, panggil helper sinkron `createTestJobExecutorService()` yang diekspor dari `@nocobase/jobs/testing` untuk membuat layanan pengujian berbasis direktori sementara terisolasi tanpa menjalankan aplikasi penuh. Saat menguji tugas berkala, panggil `schedule.triggerNow()` lalu tunggu event `ScheduleEnd` melalui `schedule.subscribe(...)` sebelum melakukan asersi:

```ts
import { createTestJobExecutorService } from '@nocobase/jobs/testing';
import { afterEach, expect, it } from 'vitest';

let cleanup: (() => Promise<void>) | undefined;

afterEach(async () => {
  await cleanup?.();
  cleanup = undefined;
});

it('menjalankan tugas terjadwal melalui triggerNow', async () => {
  const harness = createTestJobExecutorService({ attempts: 2 });
  cleanup = harness.cleanup;

  const schedule = harness.service.getScheduleExecutor('@my-app/reports');
  let runs = 0;

  let resolveDone!: () => void;
  const done = new Promise<void>((resolve) => {
    resolveDone = resolve;
  });

  schedule.subscribe(async (event) => {
    if (event.name === 'ScheduleEnd' && event.jobName === 'ping') {
      resolveDone();
    }
  });

  await schedule.addJob({
    name: 'ping',
    options: { cron: '0 0 1 1 *', tz: 'UTC' },
    payload: {},
    execute: async () => {
      runs += 1;
    },
  });
  await schedule.setup({ consume: true });
  await schedule.triggerNow('ping');
  await done;

  expect(runs).toBe(1);
});
```

Konsumsi bersaing multi-instans dan pemulihan failover harus diverifikasi terhadap lingkungan Redis nyata bersama `@nocobase/app-plugin-jobs-redis` (lihat [Pengujian](../testing.md)).

## Dokumentasi terkait

- [Penjadwal](scheduler.md): UI admin jadwal, lease tumpang tindih terdistribusi, riwayat eksekusi, dan konfigurasi online
- [Antrean](queues.md): Antrean tugas yang mendukung penundaan, prioritas, deduplikasi, dan pembatasan laju global
- [Message broker](message-broker.md): Event asinkron lintas modul yang didukung Outbox transaksional dan Inbox idempoten
- [Token layanan](../../reference/service-tokens.md): Referensi cepat jalur impor token layanan inti dan plugin
- [Pengujian](../testing.md): Lingkungan pengujian terisolasi dan penataan pengujian integrasi
