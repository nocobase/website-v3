---
title: Ekstensi Server
metaDescription: "Bangun plugin server NocoBase 3 berbasis defineServerPlugin, mencakup ServiceToken, kepemilikan siklus hidup ServiceProvider, rute dan izin mandiri, job latar belakang/antrean/pesan transaksional, serta pengujian."
---

Plugin mengekspos kapabilitas server-nya melalui `./server` menggunakan **`defineServerPlugin()`**, yang didaftarkan secara eksplisit oleh aplikasi host di `server/plugins.ts`. API server umum untuk container, rute, otorisasi, dan runtime asinkron dibahas pada bagian Mengembangkan aplikasi › Server; panduan ini berfokus pada **kontrak `defineServerPlugin()` dan batas lintas paket khusus plugin**.

## Ringkasan `defineServerPlugin` dan slot kontribusi

Deklarasikan seluruh kontribusi server secara statis di `server/plugin.ts` lalu ekspor ulang definisinya bersama kontrak publik yang disengaja dari `server/index.ts`:

```ts
// server/plugin.ts
import path from 'node:path';
import {
  defineServerPlugin,
  type AppServerPlugin,
} from '@nocobase/app-server/plugins';

import locales from './locales/index.js';
import serviceProviders from './providers/index.js';
import routes from './routes/index.js';

const plugin: AppServerPlugin = defineServerPlugin({
  packageName: '@nocobase/app-plugin-announcements',
  baseDir: path.resolve(import.meta.dirname, '..'),
  requiredConfigSections: ['announcements'],
  serviceProviders,
  routes,
  database: {
    migrations: './database/migrations',
    seeds: './database/seeds',
  },
  locales,
});

export default plugin;
```

| Field | Wajib | Tanggung jawab dan bacaan lanjutan |
| --- | --- | --- |
| `packageName` | Ya | Nama paket berscope yang cocok dengan `package.json#name`; mencegah pendaftaran ganda dan menetapkan namespace default |
| `baseDir` | Ya | Direktori dasar absolut (`path.resolve(import.meta.dirname, '..')`); mengarah ke root paket pada kode sumber dan ke `dist/` setelah di-build |
| `serviceProviders` | Tidak | Array konstruktor `ServiceProvider` untuk layanan, katalog izin, job, konsumen antrean, dan pembersihan sumber daya |
| `routes` | Tidak | Kontribusi `defineApiRoutes()`, `defineRootRoutes()`, dan `defineRepositoryApiRoutes()` |
| `database` | Tidak | Direktori migrasi dan seed (koneksi default dan `connections` bernama); lihat [Ekstensi basis data](database.md) |
| `locales` | Tidak | Manifest server lazy 12-locale; lihat [Ekstensi internasionalisasi](i18n.md) |
| `requiredConfigSections` / `configVariants` | Tidak | Bagian konfigurasi wajib dan varian entri dinamis; lihat [Ekstensi konfigurasi](configuration.md) |

> [!NOTE]
> Field lama `queue: { jobs }` telah ditinggalkan (deprecated) dan diabaikan saat startup. Daftarkan job latar belakang, konsumen antrean, dan handler message broker di dalam `serviceProviders`.

## Kontrak layanan, ServiceToken, dan siklus hidup

### Mengekspor Token asli dan layanan bebas HTTP

Ketika kapabilitas plugin digunakan bersama rute host, perintah CLI, atau plugin sejawat, deklarasikan antarmuka dan `ServiceToken` asli di `server/tokens.ts` lalu ekspor keduanya dari `server/index.ts` (pertahankan `@nocobase/service-provider` dan `@nocobase/app-server` di `peerDependencies`):

```ts
// server/tokens.ts
import {
  createServiceToken,
  type ServiceToken,
} from '@nocobase/service-provider';

export interface AnnouncementPreview {
  readonly text: string;
  readonly length: number;
}

export interface AnnouncementPreviewService {
  preview(text: string): AnnouncementPreview;
}

export const announcementPreviewToken: ServiceToken<AnnouncementPreviewService> =
  createServiceToken<AnnouncementPreviewService>(
    '@nocobase/app-plugin-announcements/preview',
  );
```

Konsumen wajib mengimpor objek Token asli dari ekspor `./server` milik penyedia—memanggil `createServiceToken()` lagi dengan string yang sama menghasilkan identitas berbeda yang tidak akan menyelesaikan binding tersebut. Tempatkan implementasi domain di `server/services/` tanpa ketergantungan pada konteks Hono maupun kode status HTTP, serta kirimkan identitas per panggilan, kebijakan, dan transaksi sebagai argumen metode alih-alih menyimpannya pada properti singleton.

### Mendaftar, menginisialisasi, dan mematikan secara aman di ServiceProvider

Implementasikan kelas `ServiceProvider<AppPluginApplication>` di bawah `server/providers/` dan ekspor default array konstruktornya dari `server/providers/index.ts` (jangan pernah menginstansiasi provider di dalam array):

```ts
// server/providers/preview.ts
import type { AppPluginApplication } from '@nocobase/app-server/plugins';
import { ServiceProvider } from '@nocobase/service-provider';

import { DefaultAnnouncementPreviewService } from '../services/preview.js';
import { announcementPreviewToken } from '../tokens.js';

export class AnnouncementPreviewProvider extends ServiceProvider<AppPluginApplication> {
  public readonly name: string = '@nocobase/app-plugin-announcements/preview';

  public override register(): void {
    this.app.container.singleton(
      announcementPreviewToken,
      () => new DefaultAnnouncementPreviewService(),
    );
  }

  public override async shutdown(): Promise<void> {
    const service = this.app.container.resolveIfCreated(announcementPreviewToken);
    if (service) {
      // Lepaskan hanya sumber daya yang dibuat dan dimiliki oleh Provider ini
    }
  }
}
```

Ikuti batas kepemilikan siklus hidup host secara ketat (lihat [Layanan dan container](../../app/server/services-and-container.md) untuk linimasa boot lengkap):

- **Jaga `register()` tetap sinkron dan bebas efek samping**: lakukan binding singleton/instans atau daftarkan factory ekstensi saja; jangan melakukan I/O jaringan atau membaca bagian konfigurasi `writable` (yang akan memicu `CONFIG_READ_BEFORE_STORE`).
- **Gunakan `boot()` untuk inisialisasi dan deklarasi**: baca konfigurasi `writable`, berlangganan perubahan konfigurasi live, definisikan sumber daya otorisasi, serta daftarkan konsumen antrean atau message broker.
- **Gunakan `start()` / `ready()` untuk worker aktif**: jalankan executor, listener, atau timer milik plugin tanpa berasumsi bahwa port HTTP eksternal sudah mulai mendengarkan selama `ready()`.
- **Jangan melampaui batas saat `shutdown()`**: lindungi pembersihan dengan `resolveIfCreated()` agar shutdown tidak pernah membuat singleton lazy, dan **jangan pernah mematikan** `DatabaseManager`, logging, cache, antrean, atau layanan job bersama milik host.

## Rute HTTP dan batas keamanan

### Mengontribusikan rute dengan `defineApiRoutes` dan `defineRootRoutes`

Kontribusikan endpoint `/api` melalui `defineApiRoutes()` dan endpoint tingkat root (seperti webhook atau unduhan) melalui `defineRootRoutes()`, lalu teruskan ke `defineServerPlugin({ routes })`. Terapkan empat batasan lintas paket berikut (lihat [Rute](../../app/server/routes.md)):

- **Miliki batas keamanan setiap rute sendiri**: jangan pernah bergantung pada middleware atau urutan pendaftaran plugin lain. Pasang autentikasi (`authenticationToken`) dan otorisasi (`authorizationToken`) secara eksplisit pada rute terlindungi, atau deklarasikan `security: []` serta uji akses anonim untuk batas protokol publik.
- **Beri namespace path kustom dalam camelCase**: tempatkan endpoint kustom di bawah `/<namespace>/...`, kembalikan `{ data }`, lempar `ApiError` dengan kode `reason` yang stabil, validasi masukan dengan `apiValidator()`, dan dokumentasikan setiap rute menggunakan `describeRoute()`. Gunakan `defineRepositoryApiRoutes()` untuk CRUD koleksi (lihat [Ekstensi basis data](database.md)).
- **Selesaikan layanan host di dalam factory rute**: peroleh Token dari `app.container.resolve()` di dalam `defineApiRoutes((app) => ...)` alih-alih membuat client di tingkat atas modul.
- **Ikuti aturan ejectable saat membuka pengambilalihan kode sumber**: daftarkan rute yang dapat di-eject di `package.json#nocobase.ejectable.server` dengan kunci berupa `operationId` (lihat [Kustomisasi kode sumber](../delivery/source-customization.md)).

### Mendaftarkan katalog izin dan menerapkan kebijakan data

Integrasikan langsung dengan layanan otorisasi host alih-alih membuat tabel izin sendiri (lihat [Otorisasi](../../app/server/authorization.md)):

1. Ekspor konstanta bersama `pageAccess(...)` dan `actionAccess(...)` dari `shared/access.ts` menggunakan `@nocobase/authorization/core`.
2. Di dalam `ServiceProvider.boot()`, selesaikan `authorizationToken` dan panggil `authz.resources.define(...)` (hilangkan `collection` untuk sumber daya toggle, deklarasikan `collection` untuk sumber daya satu tabel, atau `collections` ditambah `objectSlot` untuk sumber daya multi-tabel) dengan deskriptor `{ ns: '<packageName>', key }` untuk `title`, `description`, dan `humanOnly`.
3. Lindungi rute dengan urutan `authentication` → `authz.guard(check)` → `apiValidator()`, lalu terapkan kebijakan data di dalam handler menggunakan `ctx.require(check)`, `ctx.policy(check)`, atau `ctx.policies(check)`. Aktifkan `authentication.required({ scopedKeys: true })` hanya pada rute non-`humanOnly`.
4. Beri anotasi pada endpoint yang mengubah state menggunakan `describeAudit()` dari `@nocobase/audit`, sambil memastikan rahasia tidak masuk ke metadata audit.

## Job latar belakang, antrean, dan pesan transaksional

Plugin selalu menggunakan ulang runtime asinkron yang dikelola host dan dikonfigurasi oleh aplikasi (`memory` / `inMemory` secara lokal, `redis` / `rabbitmq` di produksi) serta tidak pernah menimpa pengaturan backend global. Lihat [Job latar belakang](../../app/server/jobs.md), [Penjadwal](../../app/server/scheduler.md), [Antrean](../../app/server/queues.md), dan [Message broker](../../app/server/message-broker.md) untuk semantik runtime lengkap.

### Siklus hidup `JobExecutor` dan `ScheduleExecutor`

Ikuti aturan kepemilikan berikut saat mendaftarkan job sekali jalan (`JobExecutor`) atau jadwal berulang (`ScheduleExecutor`):

- **Beri namespace nama job dan cakupannya dengan nama paket Anda**: misalnya `static readonly jobName = '@acme/app-plugin-announcements/summary'`, serta jaga `jobName` tetap stabil di berbagai refaktor agar pekerjaan yang sudah masuk antrean tetap bertahan melewati deployment.
- **Jaga payload murni JSON dan suntikkan layanan melalui closure**: kirimkan ID alih-alih instans aktif atau kredensial, periksa `context.signal.throwIfAborted()`, dan buat operasi tulis bersifat idempoten untuk pengiriman at-least-once.
- **Daftarkan job sebelum `setup()`, terima setelah `setup()`, hentikan terlebih dahulu saat `shutdown()`**: selesaikan `jobExecutorServiceToken` di `ServiceProvider.start()`, daftarkan setiap kelas job sebelum `executor.setup()`, dan tolak antrean baru sebelum menunggu `executor.shutdown()`. Jangan pernah menghapus jadwal persisten saat `shutdown()`, dan jangan pernah mematikan `jobExecutorServiceToken` milik host.

```ts
// server/jobs/provider.ts (kerangka siklus hidup inti)
import { jobExecutorServiceToken } from '@nocobase/app-server/jobs';
import type { AppPluginApplication } from '@nocobase/app-server/plugins';
import type { JobClass, JobExecutor } from '@nocobase/jobs';
import { ServiceProvider } from '@nocobase/service-provider';

export class AnnouncementJobsProvider extends ServiceProvider<AppPluginApplication> {
  private executor?: JobExecutor;
  private accepting = false;

  public override async start(): Promise<void> {
    const jobs = this.app.container.resolve(jobExecutorServiceToken);
    const SummaryJob: JobClass<{ id: string }> = createSummaryJob(/* suntikkan layanan */);
    this.executor = jobs.getJobExecutor('@nocobase/app-plugin-announcements');
    // Daftarkan setiap kelas job sebelum setup() agar job yang dilanjutkan menemukan handler-nya
    this.executor.registerJob(SummaryJob);
    await this.executor.setup();
    this.accepting = true;
  }

  public override async shutdown(): Promise<void> {
    this.accepting = false;
    const executor = this.executor;
    this.executor = undefined;
    await executor?.shutdown();
  }
}
```

### Konsumen antrean dan outbox / inbox transaksional

- **Antrean (`@nocobase/queue`)**: selesaikan `queueServiceToken` (`@nocobase/app-server/queue`) di `boot()`, daftarkan handler melalui `queue.consumer('<packageName>/...').consume(withChannel(...))`, dan tunggu fungsi berhenti berlangganan (unsubscribe) yang dikembalikan di dalam `shutdown()`.
- **Message broker (`@nocobase/message-broker`)**: selesaikan `messageBrokerServiceToken` (`@nocobase/app-server/message-broker`) di `boot()`, berlangganan dengan `inbox: true` untuk konsumsi idempoten dan berhenti berlangganan di dalam `shutdown()`. Publikasikan di dalam transaksi bisnis melalui `publish(message, { transaction })` dengan `messageId` yang stabil.

## Verifikasi dan pengujian

Uji ekspor server produksi menggunakan `@nocobase/app-testing/server`, container nyata, dan kontribusi rute nyata (lihat [Pengujian plugin](../delivery/testing.md)):

- **Pengujian Container dan Token**: verifikasi pembuatan singleton lazy, identitas Token bersama, dan pembersihan `resolveIfCreated()`.
- **Pengujian rute produksi**: panggil `apiRoutes.createRouter(app)` untuk mencakup permintaan tanpa autentikasi, peran tanpa izin, ID tebakan, penolakan `humanOnly`, API key berscope, serta validasi OpenAPI (`findUndeclaredApiRoutes()` dan `findApiDocumentSchemaProblems()`).
- **Pemeriksaan statis dan workspace**:

```bash
pnpm --filter @nocobase/app-plugin-announcements check
pnpm nocobase authorization check
pnpm nocobase openapi check
```

## Dokumentasi terkait

- API server inti: [Layanan dan container](../../app/server/services-and-container.md), [Rute](../../app/server/routes.md), [Otorisasi](../../app/server/authorization.md), [Tugas latar belakang](../../app/server/jobs.md)
- Panduan ekstensi plugin terfokus: [Ekstensi basis data](database.md), [Ekstensi konfigurasi](configuration.md), [Ekstensi internasionalisasi](i18n.md)
- Struktur dan API yang dapat di-eject: [Struktur plugin](../start/plugin-structure.md), [Kustomisasi kode sumber](../delivery/source-customization.md)
