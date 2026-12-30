---
title: Anatomi fitur pertama Anda
metaDescription: "Telusuri fitur pesanan penjualan full-stack di NocoBase 3: migrasi basis data, otorisasi sumber daya dan cakupan rekaman, rute terlindungi dengan OpenAPI dan cliRoute, notifikasi transaksional, UI klien, serta pemeriksaan kualitas."
---

Dalam [Bangun fitur bisnis pertama Anda](../../../manual/start/first-feature.md), fitur **pesanan penjualan (orders)** dibangun dari kebutuhan bisnis lalu diverifikasi di antarmuka. Panduan ini membedah kode sumber aplikasi di baliknya lapis demi lapis—model data, otorisasi, rute server dan notifikasi, UI klien, serta pemeriksaan kualitas—untuk memperlihatkan bagaimana sebuah fitur yang lolos `pnpm check` tersusun secara utuh.

## Cakupan dan tata letak berkas

Mengikuti konvensi direktori dan pendaftaran pada [Struktur proyek](project-structure.md), modul pesanan penjualan mencakup berkas-berkas berikut:

| Lapisan | Berkas bisnis | Entri pendaftaran | Tanggung jawab |
| --- | --- | --- | --- |
| **Migrasi basis data** | `database/main/migrations/202612180001_create_orders.ts` | Dimuat oleh `pnpm nocobase db apply` | Mendeklarasikan kolom `orders`, nilai bawaan, batasan unik, dan indeks |
| **Konstanta akses bersama** | `shared/access.ts` | Diimpor oleh klien dan server | Mendefinisikan deskriptor `pageAccess` dan `actionAccess` di satu tempat |
| **Provider server** | `server/providers/orders.ts` | `server/providers/index.ts` | Mendaftarkan sumber daya otorisasi dan jenis notifikasi persetujuan pesanan pada `boot()` |
| **Rute server** | `server/routes/orders.ts` | `server/routes/index.ts` | Menerapkan guard autentikasi dan otorisasi, metadata OpenAPI dan `cliRoute`, pembaruan transaksional, serta notifikasi pasca-commit |
| **Rute dan halaman klien** | `client/pages/orders/index.tsx` | `client/routes.ts` | Menambahkan entri navigasi, membatasi aksi dengan `useCan()`, memanggil API, dan menampilkan umpan balik melalui toast |
| **Locale dan pengujian** | `client/locales/{en-US,zh-CN}.ts`, `tests/server/orders.test.ts` | Dimuat otomatis oleh templat, `pnpm test` | Menyediakan terjemahan dan menguji peran non-root pada basis data nyata |

Satu permintaan persetujuan mengalir dari ujung ke ujung sebagai berikut:

```text
Pengguna mengklik Approve (client/pages/orders/index.tsx)
  -> POST /api/orders/:id/approve (server/routes/orders.ts)
  -> auth.required({ scopedKeys: true }) + authz.guard(ORDERS_APPROVE)
  -> apiValidator('json', ApproveBody) memvalidasi payload
  -> c.var.authz.policy(ORDERS_APPROVE) menghasilkan RepositoryPolicy satu tabel
  -> db.transaction() memperbarui secara kondisional lewat tx.repository('orders').withPolicy(policy)
  -> tx.afterCommit() memanggil notification.notify('orders.approved', ...) secara asinkron
```

## Model data dan migrasi

Di NocoBase 3, migrasi yang bersifat immutable di dalam `database/<connection>/migrations/` merupakan satu-satunya sumber kebenaran untuk definisi skema; tidak ada berkas Model terpisah di samping migrasi:

```ts
// database/main/migrations/202612180001_create_orders.ts
import { defineMigration } from '@nocobase/db';

export default defineMigration({
  name: '202612180001_create_orders',
  async up({ builder }) {
    await builder.createCollection('orders', (collection) => {
      collection.string('id', { length: 64 }).primary().notNull();
      collection.string('orderNo', { length: 32 }).notNull();
      collection.string('customerName', { length: 120 }).notNull();
      collection.decimal('amount', { precision: 12, scale: 2 }).notNull();
      collection.decimal('discount', { precision: 5, scale: 2 }).notNull().defaultTo(0);
      collection.string('status', { length: 24 }).notNull().defaultTo('draft');
      collection.string('ownerId', { length: 64 }).notNull();
      collection.string('branch', { length: 64 }).notNull();
      collection.date('orderDate').notNull();
      collection.unique('orderNo');
      collection.index(['status', 'branch']);
      collection.index('ownerId');
    });
  },
  async down({ builder }) {
    await builder.dropCollection('orders');
  },
});
```

Tiga praktik pemodelan utama yang diterapkan di sini:

- **Invarian ditegakkan oleh basis data**: Keunikan pada `orderNo`, nilai bawaan `'draft'` untuk `status`, dan nilai bawaan `0` untuk `discount` berada di dalam skema basis data agar penulisan konkuren tetap konsisten.
- **Nama logis terpisah dari kolom fisik**: Kode aplikasi selalu memakai nama logis camelCase (`orderNo`, `ownerId`), sementara dialek basis data memetakan dan mengutip pengenal fisiknya.
- **Kolom kepemilikan untuk keamanan tingkat baris**: Menyimpan ID pengguna tenaga penjualan pada `ownerId` mengaktifkan cakupan bawaan `recordsIOwn` tanpa perlu resolver filter kustom.

Menjalankan `pnpm nocobase db apply` akan membuat tabel dan menyegarkan metadata koleksi yang di-cache di `database/main/collections/`. Lihat [Migrasi](../database/migrations.md).

## Izin sumber daya dan cakupan rekaman

Deklarasikan deskriptor akses halaman dan aksi sekali saja di `shared/access.ts` agar klien dan server selalu merujuk pada kunci yang identik:

```ts
// shared/access.ts
import { actionAccess, pageAccess } from '@nocobase/authorization/core';

export const ORDERS_PAGE = pageAccess('sales.orders');
export const ORDERS_VIEW = actionAccess('orders', 'view');
export const ORDERS_CREATE = actionAccess('orders', 'create');
export const ORDERS_EDIT = actionAccess('orders', 'edit');
export const ORDERS_APPROVE = actionAccess('orders', 'approve');
```

Daftarkan sumber daya otorisasi sekaligus jenis notifikasi untuk pengguna di dalam `server/providers/orders.ts` (`boot()`), lalu tambahkan `OrdersProvider` ke array yang diekspor oleh `server/providers/index.ts`:

```ts
// server/providers/orders.ts
import { authorizationToken } from '@nocobase/app-plugin-authorization/server';
import { notificationTemplateRegistryToken } from '@nocobase/app-plugin-notification/server';
import type { Application } from '@nocobase/app-server/application';
import { ServiceProvider } from '@nocobase/service-provider';

// ns harus cocok dengan root package.json#name dan tersedia di client/locales/{en-US,zh-CN}.ts
const label = (key: string) => ({ key, ns: 'my-app' });

export default class OrdersProvider extends ServiceProvider<Application> {
  readonly name = 'app.orders';

  override async boot(): Promise<void> {
    const authz = this.app.container.resolve(authorizationToken);
    authz.resources.define({
      id: 'orders',
      title: label('orders.title'),
      usedOn: ['sales.orders'],
      collection: 'orders',
      recordAccess: ['recordsIOwn', 'allRecords', 'customFilter'],
      actions: {
        view: { title: label('orders.actions.view'), defaultFor: ['sales.orders'], agentDefault: true },
        create: { title: label('orders.actions.create'), requires: ['view'] },
        edit: { title: label('orders.actions.edit'), requires: ['view'] },
        approve: {
          title: label('orders.actions.approve'),
          requires: ['view'],
          on: 'update',
          risk: 'sensitive',
        },
      },
    });

    if (this.app.container.has(notificationTemplateRegistryToken)) {
      const templates = this.app.container.resolve(notificationTemplateRegistryToken);
      templates.register({
        id: 'orders.approved',
        contributor: 'my-app',
        category: 'Orders',
        name: 'Hasil persetujuan pesanan',
        trigger: 'Saat pesanan penjualan berstatus pending disetujui atau dikembalikan',
        recipients: 'Tenaga penjualan pemilik pesanan',
        businessRule: 'Dikirim setelah pembaruan status pesanan di-commit',
        locales: ['en-US', 'zh-CN'],
        languagePolicy: 'Menggunakan preferensi masing-masing penerima, dengan cadangan bawaan aplikasi',
        variables: [
          { name: 'orderNo', description: 'Nomor pesanan penjualan' },
          { name: 'decision', description: 'Keputusan persetujuan (approved atau draft)' },
        ],
        channels: { 'in-app': 'required', email: 'on' },
        content: ({ locale, data }) => {
          const orderNo = String(data.orderNo ?? '');
          const decision = String(data.decision ?? '');
          if (locale === 'zh-CN') {
            return {
              title: `订单 ${orderNo} 审批结果更新`,
              body: `订单 ${orderNo} 状态已变更为 ${decision}。`,
            };
          }
          return {
            title: `Order ${orderNo} ${decision}`,
            body: `Order ${orderNo} status changed to ${decision}.`,
          };
        },
        sample: { orderNo: 'SO-2026-0001', decision: 'approved' },
      });
    }
  }
}
```

Konvensi penting saat mendefinisikan sumber daya:

- **Namespace dan label aksi**: Tetapkan `ns` agar cocok dengan `package.json#name` di root proyek dan sediakan terjemahannya di `client/locales/en-US.ts` maupun `client/locales/zh-CN.ts`. Buat judul aksi singkat berupa kata kerja umum (`View`, `Create`, `Edit`, `Approve`) tanpa mengulang kata benda sumber dayanya.
- **Cakupan rekaman otomatis**: Mengaitkan `collection: 'orders'` memungkinkan administrator menetapkan `recordsIOwn` untuk tenaga penjualan dan `allRecords` untuk manajer penjualan di **System settings > Roles & permissions**.
- **Isolasi aksi sensitif**: Menandai `approve` dengan `on: 'update'` dan `risk: 'sensitive'` menampilkan lencana sensitif di editor peran serta mencegah templat pilih-semua (select-all) memberikannya secara tidak sengaja.

Lihat [Otorisasi](../server/authorization.md) dan [Notifikasi](../server/notifications.md).

## Rute server, OpenAPI, dan aksi bisnis

`server/routes/orders.ts` mendaftarkan endpoint `/api/orders` menggunakan `defineApiRoutes()` lalu ditambahkan ke `server/routes/index.ts`.

### Mendeklarasikan rute daftar dan persetujuan yang dilindungi

Setiap rute harus memadukan autentikasi, otorisasi, metadata OpenAPI, dan metadata CLI. Secara khusus, setiap rute yang mendeklarasikan `{ runToken: [] }` di dalam `security` wajib menyertakan `...cliRoute({ action: '...' })` agar `pnpm nocobase openapi check` tidak gagal:

```ts
// server/routes/orders.ts
import { authenticationToken, type AuthEnv } from '@nocobase/app-plugin-authentication/server';
import { authorizationToken, type AuthorizationEnv } from '@nocobase/app-plugin-authorization/server';
import { notificationServiceToken } from '@nocobase/app-plugin-notification/server';
import type { Application } from '@nocobase/app-server/application';
import {
  ApiError,
  apiErrorHandler,
  apiErrorResponses,
  apiValidator,
  cliRoute,
  dataResponse,
  defineApiRoutes,
  describeRoute,
  listResponse,
  type AppApiRouteContribution,
} from '@nocobase/app-server/router';
import { databaseManagerToken, isDatabaseError, type FilterBuilder } from '@nocobase/db';
import { Hono } from 'hono';
import { z } from 'zod';
import { ORDERS_APPROVE, ORDERS_VIEW } from '../../shared/access.js';

const OrderSchema = z
  .object({
    id: z.string(),
    orderNo: z.string(),
    customerName: z.string(),
    amount: z.union([z.number(), z.string()]),
    discount: z.union([z.number(), z.string()]),
    status: z.enum(['draft', 'pending', 'approved', 'shipped', 'completed']),
    ownerId: z.string(),
    branch: z.string(),
    orderDate: z.string(),
  })
  .meta({ ref: 'Order' });

const ListQuery = z.object({
  status: z.enum(['draft', 'pending', 'approved', 'shipped', 'completed']).optional(),
  branch: z.string().trim().max(64).optional(),
  q: z.string().trim().max(100).optional(),
});

const ApproveBody = z.strictObject({
  decision: z.enum(['approved', 'draft']),
});

const ORDER_SECURITY = [{ cookieAuth: [] }, { apiKeyAuth: [] }, { runToken: [] }];

export const orderRoutes: AppApiRouteContribution<Application> = defineApiRoutes((app) => {
  const router = new Hono<AuthEnv & AuthorizationEnv>();
  router.onError(apiErrorHandler);

  const db = app.container.resolve(databaseManagerToken);
  const auth = app.container.resolve(authenticationToken);
  const authz = app.container.resolve(authorizationToken);
  const notification = app.container.resolve(notificationServiceToken);

  // Batasi middleware autentikasi ke modul ini, bukan wildcard '*'
  router.use('/orders', auth.required({ scopedKeys: true }));
  router.use('/orders/*', auth.required({ scopedKeys: true }));

  router.get(
    '/orders',
    authz.guard(ORDERS_VIEW),
    describeRoute({
      tags: ['Orders'],
      operationId: 'listOrders',
      summary: 'Menampilkan daftar pesanan penjualan',
      security: ORDER_SECURITY,
      ...cliRoute({ action: 'orders/view' }),
      responses: { 200: listResponse(OrderSchema), ...apiErrorResponses },
    }),
    apiValidator('query', ListQuery),
    async (c) => {
      const policy = await c.var.authz.policy(ORDERS_VIEW);
      const { status, branch, q } = c.req.valid('query');
      const repo = db.repository('orders').withPolicy(policy);
      const criteria = {
        filter: (f: FilterBuilder) =>
          f.and([
            ...(status ? [f.string('status').eq(status)] : []),
            ...(branch ? [f.string('branch').eq(branch)] : []),
            ...(q
              ? [f.or([f.string('orderNo').includes(q), f.string('customerName').includes(q)])]
              : []),
          ]),
      };
      const [rows, total] = await Promise.all([
        repo.findMany({ ...criteria, limit: 100 }),
        repo.count(criteria),
      ]);
      return c.json({ data: rows, meta: { total } });
    },
  );
```

- **Impor autentikasi server dari `@nocobase/app-plugin-authentication/server`**: Pastikan impor sisi server tetap diarahkan ke subpath `/server`.
- **Beri nama skema respons dengan `.meta({ ref: 'Order' })`**: Menghasilkan skema komponen OpenAPI yang dapat digunakan kembali alih-alih objek `z.record(...)` tanpa tipe.
- **Resolve layanan sekali saat inisialisasi**: `db`, `auth`, `authz`, dan `notification` di-resolve satu kali di dalam factory rute, lalu `findMany()` dan `count()` berbagi `policy` yang sama.

### Pembaruan transaksional, pemeriksaan konkurensi, dan notifikasi

Mutasi persetujuan menggabungkan prasyarat status, penanganan konkurensi, dan notifikasi pasca-commit. Selalu sertakan properti wajib `domain` pada `new ApiError(...)`, serta ubah `RECORD_NOT_FOUND` dari `updateOne({ filter: { id, status: 'pending' } })` kondisional menjadi `400 FAILED_PRECONDITION` agar persetujuan konkuren melaporkan konflik prasyarat dan bukan `404`:

```ts
  router.post(
    '/orders/:id/approve',
    authz.guard(ORDERS_APPROVE),
    describeRoute({
      tags: ['Orders'],
      operationId: 'approveOrder',
      summary: 'Menyetujui atau mengembalikan pesanan penjualan',
      security: ORDER_SECURITY,
      ...cliRoute({ action: 'orders/approve', command: 'orders approve' }),
      responses: { 200: dataResponse(OrderSchema), ...apiErrorResponses },
    }),
    apiValidator('json', ApproveBody),
    async (c) => {
      const policy = await c.var.authz.policy(ORDERS_APPROVE);
      const id = c.req.param('id');
      const { decision: nextStatus } = c.req.valid('json');

      const updated = await db.transaction(async (tx) => {
        const repo = tx.repository('orders').withPolicy(policy);
        const current = await repo.findOne({ filter: { id } });
        if (!current) {
          throw new ApiError({
            status: 'NOT_FOUND',
            domain: 'orders',
            reason: 'ORDER_NOT_FOUND',
            message: 'Pesanan tidak ditemukan.',
          });
        }
        if (current.status !== 'pending') {
          throw new ApiError({
            status: 'FAILED_PRECONDITION',
            domain: 'orders',
            reason: 'ORDER_NOT_PENDING',
            message: 'Hanya pesanan berstatus pending yang dapat disetujui.',
          });
        }

        let record: Record<string, unknown>;
        try {
          ({ record } = await repo.updateOne({
            filter: { id, status: 'pending' },
            values: { status: nextStatus },
          }));
        } catch (error) {
          if (isDatabaseError(error, 'RECORD_NOT_FOUND')) {
            throw new ApiError({
              status: 'FAILED_PRECONDITION',
              domain: 'orders',
              reason: 'ORDER_NOT_PENDING',
              message: 'Status pesanan berubah sebelum persetujuan selesai.',
            });
          }
          throw error;
        }

        // Kirim notifikasi di dalam afterCommit agar transaksi yang di-rollback tidak pernah mengirim notifikasi
        tx.afterCommit(() =>
          notification.notify('orders.approved', {
            to: [String(current.ownerId)],
            data: { orderNo: String(current.orderNo), decision: nextStatus },
            target: { type: 'route', path: `/orders/${id}` },
            source: { type: 'sales.order', referenceId: id },
            idempotencyKey: `order-approval:${id}:${nextStatus}`,
          }),
        );
        return record;
      });

      return c.json({ data: updated });
    },
  );

  return router;
});
```

Memanggil `notification.notify('orders.approved', ...)` alih-alih `notification.send()` tingkat rendah akan mematuhi templat terdaftar, locale penerima, dan preferensi kanal, sementara `idempotencyKey` mencegah pengiriman duplikat saat percobaan ulang. Lihat [Rute HTTP](../server/routes.md), [Repository](../database/repositories.md), dan [Transaksi](../database/transactions.md).

## Rute klien, halaman, dan UI sadar izin

Menghubungkan halaman ke shell aplikasi dan status otorisasi memerlukan dua langkah.

### Mendaftarkan rute dan entri menu

Tambahkan rute pesanan di dalam `defineAppRoutes([...])` pada `client/routes.ts` dengan menggunakan ulang `ORDERS_PAGE` dari `shared/access.ts`:

```ts
// client/routes.ts
import { ShoppingCart } from 'lucide-react';
import { ORDERS_PAGE } from '../shared/access.js';

{
  name: 'orders',
  path: '/orders',
  auth: 'required',
  authz: ORDERS_PAGE,
  navigation: { title: 'navigation.orders', icon: ShoppingCart },
  componentLoader: () => import('./pages/orders/index.js'),
}
```

- Jangan sertakan base path deployment (seperti `/main`) pada `path`; runtime klien akan menambahkannya di awal secara otomatis.
- Menetapkan `authz: ORDERS_PAGE` akan menyaring menu bilah sisi per pengguna dan menampilkan halaman ini di **Roles & permissions > Page access**.

### Memanggil API, membatasi tombol, dan menampilkan umpan balik

Di dalam `client/pages/orders/index.tsx`, panggil API melalui `useApiClient()`, lakukan destructure terhadap `can` dari `useCan()`, lindungi mutasi dengan `useSubmission()`, dan laporkan hasilnya melalui `useToaster()`:

```tsx
import { useApiClient, useSubmission, useToaster } from '@nocobase/app-client';
import { useCan } from '@nocobase/app-plugin-authorization/client';
import { ORDERS_APPROVE, ORDERS_CREATE } from '../../shared/access.js';

interface OrderRow {
  id: string;
  orderNo: string;
  customerName: string;
  status: string;
}

const api = useApiClient();
const toaster = useToaster();
const { can: canCreate } = useCan(ORDERS_CREATE);
const { can: canApprove } = useCan(ORDERS_APPROVE);

// ApiClient menggunakan api.request() dengan `query` (bukan `params`)
async function fetchOrders(filters: { status?: string; branch?: string; q?: string }, signal?: AbortSignal) {
  return api.request<{ data: OrderRow[]; meta: { total: number } }>({
    path: 'orders',
    query: filters,
    signal,
  });
}

const approveSubmission = useSubmission(async (orderId: string) => {
  await api.request({
    method: 'POST',
    path: `orders/${orderId}/approve`,
    json: { decision: 'approved' },
  });
});

async function handleApprove(order: OrderRow) {
  try {
    await approveSubmission.run(order.id);
    toaster.show({ type: 'success', title: `Pesanan ${order.orderNo} disetujui.` });
  } catch (error) {
    toaster.show({
      type: 'error',
      title: error instanceof Error ? error.message : 'Tidak dapat menyetujui pesanan.',
    });
  }
}
```

Waspadai tiga jebakan umum berikut:

- **`ApiClient` tidak menyediakan helper `.get()` atau `.post()`**: Selalu gunakan `api.request({ method, path, query, json, signal })` dengan path yang relatif terhadap `/api`.
- **`useCan()` mengembalikan `{ can, isPending, error, retry }`**: Lakukan destructure pada `can` (misalnya `const { can: canApprove } = useCan(ORDERS_APPROVE)`) alih-alih memperlakukan objek kembaliannya sebagai boolean. Nilai `can` bawaannya adalah `false` (fail-closed) saat sedang memuat atau terjadi galat.
- **Laporkan setiap aksi yang dikirim melalui `useToaster()`**: Jangan membuat banner peringatan kustom atau menambahkan garis tepi berwarna pada toast.

Lihat [Halaman dan menu](../client/pages-and-menus.md), [Autentikasi klien](../client/auth.md), dan [Permintaan API](../client/api-requests.md).

## Pemeriksaan statis dan pengujian otomatis

Sebelum menyelesaikan sebuah fitur, tambahkan terjemahan, tulis pengujian, lalu jalankan pemeriksaan rekayasa berikut:

- **Cakupan locale**: Tambahkan `navigation.orders` dan kunci aksi sumber daya ke `client/locales/en-US.ts` serta `client/locales/zh-CN.ts` (jangan pernah menyunting `client/locales/system/`), lalu verifikasi cakupannya dengan `pnpm test tests/client/app-locale-coverage.test.ts`.
- **Pengujian integrasi server**: Di `tests/server/orders.test.ts`, gunakan `createAppTest` dari `@nocobase/app-testing/server` memakai akun **tenaga penjualan** dan **manajer penjualan** biasa (bukan admin root) untuk memverifikasi empat jalur: respons `401` tanpa autentikasi, isolasi rekaman tenaga penjualan serta `403` saat menyetujui, persetujuan manajer yang memperbarui status sekaligus membuat notifikasi, dan persetujuan ganda yang mengembalikan `400 FAILED_PRECONDITION`.
- **Pengaman penetapan izin**: Templat bawaan menyertakan `tests/server/authorization-assignment-safety.test.ts` yang memeriksa sumber daya dan preset baru terhadap potensi eskalasi hak akses.
- **Perintah verifikasi**:

```bash
pnpm nocobase db apply              # Terapkan migrasi dan segarkan metadata koleksi
pnpm nocobase authorization check   # Validasi halaman, sumber daya, dan guard rute
pnpm nocobase openapi check         # Validasi describeRoute, skema, dan metadata cliRoute
pnpm lint                           # Jalankan ESLint dan pemeriksaan UI scripts/lint-ui.mjs
pnpm test tests/server/orders.test.ts
pnpm check                          # Gerbang rekayasa lengkap pra-commit
```

Untuk helper pengujian lengkap dan debugging dev lokal, lihat [Pengujian](../testing.md). Untuk mendalami masing-masing lapisan secara terperinci, lanjutkan ke [Layanan dan container](../server/services-and-container.md), [Rute HTTP](../server/routes.md), dan [CLI aplikasi](../cli/app-cli.md).

## Langkah selanjutnya

- Pelajari pemodelan tabel, relasi, dan migrasi berversi secara mendalam: [Collection dan field](../database/collections.md), [Migrasi basis data](../database/migrations.md)
- Susun layanan domain, rute HTTP, dan penjaga otorisasi: [Layanan dan container](../server/services-and-container.md), [Rute](../server/routes.md), [Otorisasi](../server/authorization.md)
- Bangun halaman frontend, menu, dan permintaan API bertipe: [Halaman dan menu](../client/pages-and-menus.md), [Permintaan API](../client/api-requests.md)
- Siapkan pengujian integrasi Vitest terisolasi dan E2E Playwright: [Pengujian](../testing.md)
