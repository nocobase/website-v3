---
title: Layanan dan container
metaDescription: "Pelajari layanan bisnis sisi server dan injeksi dependensi di NocoBase 3 langkah demi langkah: empat konsep inti, membuat dan memanggil layanan pertama Anda dalam empat langkah, token bawaan yang sering digunakan, jebakan hook siklus hidup, serta kebijakan, transaksi, dan penggunaan ulang lintas entrypoint."
---

Menaruh logika bisnis langsung di dalam rute HTTP dengan cepat menghalangi penggunaan ulang di perintah CLI aplikasi, tugas latar belakang, dan pengujian integrasi. Menggantungkan layanan pada variabel global tingkat modul tidak dapat mengakses dependensi basis data, logging, dan plugin yang dirangkai saat runtime, menyebabkan kontaminasi silang antar banyak aplikasi atau pengujian bersamaan, serta tidak memiliki pembersihan sumber daya yang terurut saat shutdown.

Fungsi utilitas murni atau perhitungan tanpa status (seperti pemformatan atau validasi murni) cukup diimpor dengan `export` TypeScript biasa, **tanpa** memasukkannya ke dalam container. Ketika suatu kapabilitas bisnis bergantung pada layanan framework atau plugin, perlu digunakan ulang lintas rute, perintah CLI, dan tugas latar belakang, atau memerlukan inisialisasi dan pembersihan selama startup dan shutdown, bungkuslah sebagai layanan bisnis yang dikelola oleh `@nocobase/service-provider`. Framework ini menggunakan objek `ServiceToken` eksplisit tanpa decorator sama sekali; setiap `Application` memelihara `ServiceContainer` lazy-singleton yang independen tanpa cakupan permintaan (request scope) implisit.

> [!TIP]
> Halaman ini berfokus pada pengembangan praktis aplikasi server. Untuk pembahasan mendalam mengenai state machine empat status pada container, pemisahan identitas token lintas paket, pembatas fase lengkap, dan urutan startup tiga runtime, lihat [Container injeksi dependensi](../../framework/dependency-injection.md) dan [Siklus hidup startup](../../framework/startup-lifecycle.md).

## Empat konsep inti

Sebelum menulis kode, pahami peran masing-masing dari keempat konsep berikut:

| Konsep | Peran | Pola umum |
| --- | --- | --- |
| **Service** | Kelas TypeScript biasa yang membungkus logika bisnis konkret | `class OrderService { ... }` |
| **ServiceToken** | Kunci pencarian bertipe kuat (strongly typed) untuk layanan yang mempertahankan tipe penuh saat pendaftaran maupun resolusi | `createServiceToken<OrderService>('app/order-service')` |
| **ServiceContainer** | Registri singleton bercakupan aplikasi yang mengelola instans dan resolusi dependensi | `container.singleton(...)` / `container.resolve(...)` |
| **ServiceProvider** | Mendaftarkan layanan ke dalam container dan terhubung ke siklus hidup startup dan shutdown aplikasi | `class OrdersProvider extends ServiceProvider<Application>` |

Alur menyeluruhnya hanya memerlukan empat langkah: **definisikan Service dan Token -> daftarkan di `register()` pada Provider -> tambahkan Provider ke `server/providers/index.ts` -> panggil `resolve(token)` di rute, perintah, atau tugas**.

## Mulai cepat: buat dan panggil layanan pertama Anda

Contoh minimal di bawah ini merangkai layanan bisnis secara menyeluruh terlebih dahulu, tanpa menambahkan lapisan otorisasi, transaksi, atau anotasi OpenAPI dulu.

### Langkah 1: Tulis kelas layanan dan token

Buat `server/services/order-service.ts`, terima dependensi berumur panjang (seperti `DatabaseManager`) di konstruktor, dan ekspor `ServiceToken` yang sesuai dari modul yang sama:

```ts
import type { DatabaseManager } from '@nocobase/db';
import { createServiceToken } from '@nocobase/service-provider';

export class OrderService {
  constructor(private readonly db: DatabaseManager) {}

  async getOrderSummary(orderId: string) {
    return this.db.repository('orders').findOne({
      filter: { id: orderId },
      select: (s) => s.fields('id', 'orderNo', 'status', 'amount'),
    });
  }
}

export const orderServiceToken =
  createServiceToken<OrderService>('app/order-service');
```

### Langkah 2: Daftarkan layanan di ServiceProvider

Buat `server/providers/orders.ts` dan daftarkan `OrderService` sebagai lazy singleton di dalam metode sinkron `register()` (parameter factory `resolver` adalah tampilan baca-saja untuk meresolusi token framework atau bisnis lainnya):

```ts
import type { Application } from '@nocobase/app-server/application';
import { databaseManagerToken } from '@nocobase/db';
import { ServiceProvider } from '@nocobase/service-provider';
import { OrderService, orderServiceToken } from '../services/order-service.js';

export default class OrdersProvider extends ServiceProvider<Application> {
  readonly name = 'app/orders';

  override register(): void {
    this.app.container.singleton(
      orderServiceToken,
      (resolver) => new OrderService(resolver.resolve(databaseManagerToken)),
    );
  }
}
```

Nilai `name` setiap provider harus unik di dalam aplikasi; nama duplikat akan langsung melempar kesalahan saat pendaftaran. Ketika layanan saling bergantung, cukup panggil `resolver.resolve(otherServiceToken)` di dalam factory. Untuk pengujian unit murni, lewati container secara langsung dengan `new OrderService(fakeDb)` (lihat [Pengujian](../testing.md)).

### Langkah 3: Tambahkan provider ke daftar provider aplikasi

Tambahkan `OrdersProvider` ke `server/providers/index.ts` sambil mempertahankan provider bawaan dari templat default:

```ts
import TestDataProvider from '../test-data/provider.js';
import ConversationSharingProvider from './conversation-sharing.js';
import OrdersProvider from './orders.js';
import SubmissionProvider from './submission.js';
import type { ApplicationServiceProviderConstructor } from '@nocobase/app-server/application';

const serviceProviders: readonly ApplicationServiceProviderConstructor[] = [
  SubmissionProvider,
  ConversationSharingProvider,
  TestDataProvider,
  OrdersProvider,
];

export default serviceProviders;
```

Selama startup, provider yang didaftarkan oleh plugin selalu berjalan sebelum `serviceProviders` milik aplikasi sendiri, sehingga provider aplikasi dapat dengan aman meresolusi token yang diekspor oleh plugin resmi.

### Langkah 4: Resolusi dan pasang di rute HTTP

Buat `server/routes/orders.ts` dan resolusi layanan melalui `app.container.resolve(orderServiceToken)` (untuk autentikasi, otorisasi, validasi, dan deklarasi OpenAPI yang diperlukan pada rute produksi, lihat [Rute](routes.md) dan [Otorisasi](authorization.md)):

```ts
import type { Application } from '@nocobase/app-server/application';
import { defineApiRoutes } from '@nocobase/app-server/router';
import { Hono } from 'hono';
import { orderServiceToken } from '../services/order-service.js';

export const orderRoutes = defineApiRoutes<Application>((app) => {
  const orders = app.container.resolve(orderServiceToken);
  const router = new Hono();

  router.get('/orders/:id/summary', async (c) => {
    const summary = await orders.getOrderSummary(c.req.param('id'));
    return c.json({ data: summary });
  });

  return router;
});
```

Kemudian tambahkan `orderRoutes` ke array yang diekspor di `server/routes/index.ts` untuk mengaktifkannya (dapat diakses di `/api/orders/:id/summary`):

```ts
import { orderRoutes } from './orders.js';

const routes: readonly AppRouteContribution<Application>[] = [
  manifest,
  orderRoutes,
];

export default routes;
```

## Token layanan bawaan yang umum dan jebakan siklus hidup

### Token bawaan server yang sering disuntikkan

Di dalam factory atau hook siklus hidup `ServiceProvider`, impor token bawaan yang umum digunakan berikut dari subpath khususnya masing-masing (untuk referensi lengkap, lihat [Token layanan](../../reference/service-tokens.md)):

| Token | Subpath impor yang disarankan | Kegunaan |
| --- | --- | --- |
| `databaseManagerToken` | `@nocobase/db` | Koneksi basis data, Repository, dan manajemen transaksi |
| `loggingToken` | `@nocobase/app-server/logging` | Logger terstruktur bercakupan modul (`getLogger('orders')`) |
| `cachingToken` | `@nocobase/app-server/caching` | Caching aplikasi, counter, dan Bloom filter |
| `driveManagerToken` | `@nocobase/app-server/drive` | Driver penyimpanan berkas lokal, S3, OSS, dan lainnya |
| `jobExecutorServiceToken` | `@nocobase/app-server/jobs` | Mendaftarkan dan menjadwalkan tugas latar belakang asinkron dan berkala |
| `authenticationToken` | `@nocobase/app-plugin-authentication/server` | Instans autentikasi dan middleware penjaga rute (`required()` / `optional()`) |
| `authorizationToken` | `@nocobase/app-plugin-authorization/server` | Middleware penjaga otorisasi server dan evaluasi kebijakan data |

### Memilih hook siklus hidup dan menghindari jebakan

Selain `register()`, `ServiceProvider` menjalankan pembatas fase secara berurutan: `boot()` -> *(memasang rute HTTP)* -> `start()` -> `ready()`, dan menjalankan `shutdown()` dalam **urutan pendaftaran terbalik** saat aplikasi dihentikan atau startup gagal (untuk urutan lengkap dan invarian container, lihat [Siklus hidup startup](../../framework/startup-lifecycle.md) dan [Container injeksi dependensi](../../framework/dependency-injection.md)). Hindari empat jebakan umum berikut dalam pengembangan aplikasi:

- **`register()` bersifat sinkron ketat; hindari I/O dan pembacaan dini konfigurasi yang dapat ditulis**: Daftarkan hanya binding `singleton()` / `instance()` di sini. Letakkan inisialisasi yang bergantung pada basis data, konfigurasi lengkap, atau langganan event di `boot()`, dan komponen runtime aktif seperti konsumen antrean atau penjadwal di `start()`.
- **Jangan memanggil komponen yang baru aktif di `start()` pada tingkat atas factory rute**: Karena `defineApiRoutes` dijalankan setelah `boot()` dan sebelum `start()`, factory rute boleh meresolusi layanan bisnis di tingkat atas, tetapi kapabilitas yang dimulai pada `start()` harus dipanggil saat menangani permintaan.
- **Pencarian menggunakan identitas objek token, dan singleton tidak boleh menyimpan status permintaan**: Selalu impor objek token yang persis sama dari satu modul (jangan pernah memanggil `createServiceToken('same-name')` dua kali). Singleton dibagikan ke seluruh permintaan yang berjalan bersamaan, sehingga pengguna saat ini, transaksi `tx`, dan `RepositoryPolicy` harus diteruskan sebagai argumen metode.
- **`shutdown()` harus idempoten dan menggunakan `resolveIfCreated()` untuk melepaskan sumber daya milik sendiri**: Jika startup gagal di tengah jalan, sistem memanggil `shutdown()` secara terbalik untuk setiap provider yang telah tercapai. Jangan pernah memanggil `resolve()` di dalam `shutdown()` (yang akan memicu konstruksi lazy), dan jangan pernah menutup layanan framework bersama yang dipinjam:

```ts
override async boot(): Promise<void> {
  // Letakkan inisialisasi yang bergantung pada basis data atau penyimpanan konfigurasi di boot()
}

override async shutdown(): Promise<void> {
  const service = this.app.container.resolveIfCreated(orderServiceToken);
  if (!service) return;
  await service.close();
}
```

## Pola produksi dan penggunaan ulang lintas entrypoint

### Batas tanggung jawab antara layanan dan entrypoint

Simpan **aturan domain yang dapat digunakan ulang** di lapisan layanan dan **detail transport serta protokol** di lapisan entrypoint:

| Lapisan | Tanggung jawab | Bukan tanggung jawabnya |
| --- | --- | --- |
| **Entrypoint (rute / CLI / tugas latar belakang)** | Autentikasi, penguraian parameter permintaan atau opsi perintah, evaluasi kebijakan otorisasi, pemetaan kode status HTTP atau keluaran CLI | Validasi bisnis lintas tabel, orkestrasi transaksi, penyusunan penulisan basis data secara langsung |
| **Layanan bisnis** | Pembacaan dan penulisan data, validasi status domain, pengelolaan transaksi dan `afterCommit`, melempar kesalahan domain dengan semantik bisnis | Bergantung pada Hono `Context`, menyimpan status per permintaan, menyusun objek `Response` HTTP |

### Meneruskan kebijakan otorisasi, transaksi, dan kesalahan domain

Teruskan **konteks per pemanggilan** (seperti pengguna pelaksana `actorId` dan `policy` opsional) sebagai argumen metode, terapkan `withPolicy()` di dalam transaksi, dan lempar pengecualian domain yang terpisah dari HTTP:

```ts
import type { DatabaseManager, RepositoryPolicy } from '@nocobase/db';

export class OrderServiceError extends Error {
  constructor(
    readonly code: 'ORDER_NOT_FOUND' | 'ORDER_ALREADY_CONFIRMED',
    message: string,
  ) {
    super(message);
    this.name = 'OrderServiceError';
  }
}

export class OrderService {
  constructor(private readonly db: DatabaseManager) {}

  async confirmOrder(
    orderId: string,
    actorId: string,
    policy?: RepositoryPolicy,
  ) {
    return this.db.transaction(async (tx) => {
      const repo = tx.repository('orders');
      const orders = policy ? repo.withPolicy(policy) : repo;
      const order = await orders.findOne({ filter: { id: orderId } });
      if (!order) {
        throw new OrderServiceError('ORDER_NOT_FOUND', 'Pesanan tidak ditemukan.');
      }
      if (order.status !== 'draft') {
        throw new OrderServiceError(
          'ORDER_ALREADY_CONFIRMED',
          'Hanya pesanan draf yang dapat dikonfirmasi.',
        );
      }
      return orders.updateOne({
        filter: { id: orderId },
        values: { status: 'confirmed', confirmedBy: actorId },
      });
    });
  }
}
```

Di dalam rute HTTP, resolusi `authenticationToken` (`auth`) dan `authorizationToken` (`authz`), hitung `policy` permintaan saat ini untuk diteruskan ke layanan, dan petakan kesalahan domain secara konsisten ke `ApiError` yang diekspor dari `@nocobase/app-server/router` (untuk transaksi dan hook pasca-commit, lihat [Transaksi](../database/transactions.md) dan [Event perubahan data](../database/events.md)):

```ts
// Resolusi auth / authz dari container melalui authenticationToken / authorizationToken
// Impor ApiError dari @nocobase/app-server/router
router.post('/orders/:id/confirm', auth.required(), authz.guard(ORDERS_CONFIRM), async (c) => {
  const { user } = c.get('auth')!;
  const policy = await c.var.authz.policy(ORDERS_CONFIRM);

  try {
    const result = await orders.confirmOrder(c.req.param('id'), user.id, policy);
    return c.json({ data: result });
  } catch (error) {
    if (error instanceof OrderServiceError) {
      throw new ApiError({
        status: error.code === 'ORDER_NOT_FOUND' ? 'NOT_FOUND' : 'FAILED_PRECONDITION',
        reason: error.code,
        domain: 'orders',
        message: error.message,
      });
    }
    throw error;
  }
});
```

### Menggunakan ulang layanan di perintah CLI dan tugas latar belakang

- **Perintah CLI aplikasi** (lihat [Menulis perintah aplikasi](../cli/app-commands.md)): Buat aplikasi sesuai permintaan dengan `this.withApp(async ({ app }) => ...)` agar pembersihan berjalan otomatis ketika callback selesai atau melempar kesalahan. Panggil `app.registerProviders()` jika Anda hanya membutuhkan layanan ringan atau konfigurasi statis, atau panggil `await app.start()` jika Anda memerlukan akses basis data dan layanan runtime penuh:

```ts
await this.withApp(async ({ app }) => {
  await app.start();
  const orders = app.container.resolve(orderServiceToken);
  // Perintah pemeliharaan tingkat sistem dapat mengabaikan policy; susun dan teruskan RepositoryPolicy secara eksplisit saat bertindak atas izin pengguna tertentu
  await orders.confirmOrder(orderId, 'cli-operator');
});
```

- **Tugas latar belakang** (lihat [Tugas latar belakang](jobs.md)): Tugas latar belakang tidak memiliki konteks permintaan HTTP. Umumnya Anda meresolusi `jobExecutorServiceToken` di dalam `boot()` provider untuk mendaftarkan handler tugas dan memulai executor di `start()`. Ketika suatu tugas harus menegakkan izin pengguna tertentu, panggil `authz.for(identity)` secara eksplisit dan teruskan `subjects` (lihat [Otorisasi](authorization.md)).

## Dokumentasi terkait

- State machine container tingkat rendah, identitas token, dan test double: [Container dependency injection](../../framework/dependency-injection.md)
- Pembatas fase `ServiceProvider` dan urutan startup/shutdown tiga runtime: [Siklus hidup startup](../../framework/startup-lifecycle.md)
- Indeks lengkap token framework dan plugin resmi: [Service token](../../reference/service-tokens.md)
- Pendaftaran layanan sisi klien dan langganan status: [Klien › Layanan dan kontainer](../client/services-and-container.md)
- Definisi rute HTTP, validasi, dan penjaga otorisasi: [Rute](routes.md), [Otorisasi](authorization.md)
