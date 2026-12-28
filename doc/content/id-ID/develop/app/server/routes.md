---
title: Rute
metaDescription: "Bangun API bisnis kustom, endpoint data Repository, dan rute Web di NocoBase 3: validasi permintaan, penulisan idempoten dengan executeIdempotentMutation, ApiError, batas permintaan global, menimpa rute plugin secara aman, serta pemeriksaan kontrak OpenAPI 3.1 / CLI."
---

NocoBase 3 menata perutean HTTP server di atas Hono dengan menyalurkan API bisnis kustom, endpoint data Repository deklaratif, dan rute Web untuk browser melalui satu pipeline pemasangan terpadu yang otomatis menyediakan request ID, konversi kesalahan, pembatasan laju (rate limiting), batas waktu (timeout), perlindungan ukuran body, pemeriksaan tabrakan saat startup, dan verifikasi statis OpenAPI 3.1.

> [!TIP]
> Untuk spesifikasi protokol HTTP lengkap dan kamus kode kesalahan, lihat [Spesifikasi HTTP API](../../reference/http-api.md). Untuk pipeline deduplikasi rute `/api` dan penimpaan di tempat di baliknya, lihat [Perakitan plugin](../../framework/plugin-assembly.md). Halaman frontend dan navigasi termasuk rute klien; lihat [Halaman dan menu](../client/pages-and-menus.md).

## Jenis rute dan konvensi pemasangan

### Tiga factory rute

| Factory rute (`@nocobase/app-server/router`) | Titik pemasangan | Paling sesuai untuk |
| --- | --- | --- |
| `defineApiRoutes(factory)` | Sub-router `/api` terpadu | API JSON bisnis kustom, respons streaming, orkestrasi lintas tabel, dan penulisan idempoten |
| `defineRepositoryApiRoutes(options)` | `/api/{name}/{action}` (`POST`) | Kueri Collection standar, agregasi, pembacaan streaming, dan mutasi satu baris |
| `defineRootRoutes(factory)` | Router root `/` (setelah `/api`, sebelum fallback SPA) | Halaman HTML, pengalihan (redirect), manifes aplikasi (seperti `/manifest.webmanifest`), dan tautan unduhan |

### Titik masuk pemasangan, base path, dan awalan yang dicadangkan

Pada templat default, `server/routes/index.ts` sudah mendefinisikan `manifest` (`/manifest.webmanifest`) secara inline untuk pemasangan layar beranda seluler dan Web Push. Setelah menambahkan modul rute baru, tambahkan modul tersebut ke array yang diekspor:

```ts
// server/routes/index.ts
import type { Application } from '@nocobase/app-server/application';
import type { AppRouteContribution } from '@nocobase/app-server/router';
import { orderApiRoutes } from './orders.js';

// Pertahankan definisi rute manifest inline dari templat default
const routes: readonly AppRouteContribution<Application>[] = [
  manifest,
  orderApiRoutes,
];

export default routes;
```

Framework secara otomatis memasang `requestIdMiddleware()`, `noSniffMiddleware()`, middleware ekstensi yang didaftarkan melalui `app.addApiMiddleware()`, perlindungan permintaan global (rate limit -> timeout -> body limit), ditambah fallback `404 ROUTE_NOT_FOUND` dan penanganan kesalahan terpadu (`toApiError`) ke router `/api`. Perhatikan dua batasan berikut saat menulis path:

- **Selalu tulis path relatif tanpa `APP_BASE_PATH`**: Tulis `/orders` atau `/manifest.webmanifest`. Di produksi, adaptor runtime yang terpasang otomatis menghapus awalan masuk dan menulis ulang header `Location` relatif pada pengalihan `301`, `302`, `303`, `307`, dan `308`. Perlu dicatat bahwa memanggil `app.fetch()` secara langsung di pengujian unit tidak melewati adaptor base-path.
- **Jangan gunakan awalan `/api` yang dicadangkan**: `/api/auth`, `/api/healthz`, `/api/swagger`, dan `/api/cli` dicadangkan oleh framework; baik rute kustom maupun nama eksposur Repository (`name`) tidak boleh menggunakannya.

## Menulis API kustom

### Validasi permintaan, penjaga otorisasi, dan respons standar

Untuk API kustom yang terproteksi, susun middleware dalam urutan tetap: **autentikasi -> penjaga otorisasi bisnis -> `describeRoute()` -> `apiValidator()` -> handler**.

`apiValidator(target, schema, options?)` mendukung enam target: `param`, `query`, `json`, `header`, `form`, dan `cookie` (dengan `{ media }` opsional untuk menentukan tipe media). Kegagalan validasi otomatis mengembalikan `400 INVALID_ARGUMENT` beserta `fieldViolations`, dan respons `400` ditambahkan ke dokumen OpenAPI secara otomatis (lapisan dokumentasi otomatis mengabaikan tiga header standar `accept`, `authorization`, dan `content-type`).

```ts
// server/routes/orders.ts
import type { Application } from '@nocobase/app-server/application';
import {
  authenticationToken,
  credentialRouteSecurity,
  type AuthEnv,
} from '@nocobase/app-plugin-authentication/server';
import {
  authorizationToken,
  type AuthorizationEnv,
} from '@nocobase/app-plugin-authorization/server';
import {
  ApiError,
  apiErrorResponses,
  apiValidator,
  cliRoute,
  dataResponse,
  defineApiRoutes,
  describeRoute,
  listResponse,
} from '@nocobase/app-server/router';
import { databaseManagerToken } from '@nocobase/db';
import { Hono } from 'hono';
import { z } from 'zod';

const OrderSchema = z
  .object({
    id: z.string(),
    orderNo: z.string(),
    status: z.string(),
  })
  .meta({ ref: 'Order' });

const ListOrdersQuerySchema = z.object({
  status: z.string().optional(),
  page: z.coerce.number().int().min(1).default(1),
  pageSize: z.coerce.number().int().min(1).max(100).default(20),
});

// ORDERS_VIEW adalah konstanta aksi sumber daya yang dideklarasikan di modul otorisasi aplikasi Anda; lihat Otorisasi
export const orderApiRoutes = defineApiRoutes<Application>((app) => {
  const auth = app.container.resolve(authenticationToken);
  const authz = app.container.resolve(authorizationToken);
  const db = app.container.resolve(databaseManagerToken);
  const router = new Hono<AuthEnv & AuthorizationEnv>();

  router.get(
    '/orders',
    auth.required({ scopedKeys: true }),
    authz.guard(ORDERS_VIEW),
    describeRoute({
      tags: ['Orders'],
      operationId: 'listOrders',
      summary: 'Daftar pesanan',
      security: credentialRouteSecurity,
      ...cliRoute({ action: 'orders/view' }),
      responses: {
        200: listResponse(OrderSchema),
        ...apiErrorResponses,
      },
    }),
    apiValidator('query', ListOrdersQuerySchema),
    async (c) => {
      const { status, page, pageSize } = c.req.valid('query');
      const policy = await c.var.authz.policy(ORDERS_VIEW);
      const repo = db.repository('orders').withPolicy(policy);
      const filter = status ? { status } : undefined;
      const [items, total] = await Promise.all([
        repo.findMany({ filter, limit: pageSize, offset: (page - 1) * pageSize }),
        repo.count({ filter }),
      ]);
      return c.json({ data: items, meta: { page, pageSize, total } });
    },
  );

  // Endpoint detail menggunakan dataResponse(OrderSchema) dan apiValidator('param', ...); lempar ApiError jika tidak ditemukan
  router.get(
    '/orders/:id',
    auth.required({ scopedKeys: true }),
    authz.guard(ORDERS_VIEW),
    describeRoute({
      tags: ['Orders'],
      operationId: 'getOrder',
      summary: 'Ambil detail pesanan',
      security: credentialRouteSecurity,
      ...cliRoute({ action: 'orders/view' }),
      responses: { 200: dataResponse(OrderSchema), ...apiErrorResponses },
    }),
    apiValidator('param', z.object({ id: z.string().min(1) })),
    async (c) => {
      const { id } = c.req.valid('param');
      const policy = await c.var.authz.policy(ORDERS_VIEW);
      const order = await db.repository('orders').withPolicy(policy).findOne({ filter: { id } });
      if (!order) {
        throw new ApiError({
          status: 'NOT_FOUND',
          reason: 'ORDER_NOT_FOUND',
          domain: 'orders',
          message: 'Pesanan tidak ditemukan.',
        });
      }
      return c.json({ data: order });
    },
  );

  return router;
});
```

- Skema `z.object(...)` biasa mengizinkan properti tambahan di OpenAPI secara default; gunakan `z.strictObject(...)` jika Anda memerlukan `additionalProperties: false`. Angkat skema yang dapat digunakan ulang ke `components.schemas` dengan `.meta({ ref: 'Order' })`.
- Gunakan `dataResponse()`, `listResponse()`, dan `emptyResponse()` masing-masing untuk respons detail, daftar, dan kosong, serta gunakan ulang `apiErrorResponses` atau `apiErrorResponse(status, description)` untuk respons kesalahan. Pindahkan logika bisnis yang kompleks ke layanan bisnis; lihat [Layanan dan container](services-and-container.md).

### Penulisan idempoten dengan executeIdempotentMutation

Untuk endpoint penulisan seperti pembuatan, persetujuan, atau penagihan yang tidak boleh dieksekusi dua kali saat terjadi percobaan ulang jaringan, gunakan `executeIdempotentMutation()` yang didukung oleh tabel `mutationReceipts` pada koneksi basis data yang sama untuk menjamin idempotensi satu transaksi:

```ts
import {
  ApiError,
  executeIdempotentMutation,
} from '@nocobase/app-server/router';

const idempotencyKey = c.req.header('Idempotency-Key');
if (!idempotencyKey) {
  throw new ApiError({
    status: 'FAILED_PRECONDITION',
    reason: 'OPERATION_KEY_REQUIRED',
    domain: 'orders',
    message: 'Header Idempotency-Key wajib disertakan.',
  });
}

const { data, replayed } = await executeIdempotentMutation({
  connection: db.connection('main'),
  key: idempotencyKey,
  principal: `${app.appName}:${user.id}`,
  operation: 'orders:create',
  input: body,
  authorize: async () => {
    await c.var.authz.policy(ORDERS_CREATE);
  },
  authorizeReplay: async (result) => {
    const viewPolicy = await c.var.authz.policy(ORDERS_VIEW);
    const visible = await db
      .repository('orders')
      .withPolicy(viewPolicy)
      .exists({ filter: { id: result.id } });
    if (!visible) {
      throw new ApiError({
        status: 'PERMISSION_DENIED',
        reason: 'REPLAY_FORBIDDEN',
        domain: 'orders',
        message: 'Anda tidak lagi memiliki izin untuk melihat pesanan yang dibuat.',
      });
    }
  },
  execute: async (tx) => {
    // Kebijakan on: 'create' bernilai default read: false; gabungkan kebijakan baca yang sah agar createOne() dapat membaca kembali baris yang dibuat
    const createPolicy = await c.var.authz.policy(ORDERS_CREATE);
    const viewPolicy = await c.var.authz.policy(ORDERS_VIEW);
    return tx
      .repository('orders')
      .withPolicy({ ...createPolicy, read: viewPolicy.read })
      .createOne({ values: { ...body, ownerId: user.id } });
  },
});

c.header('Idempotency-Replayed', replayed ? 'true' : 'false');
return c.json({ data }, replayed ? 200 : 201);
```

Detail penting saat runtime:

- **Urutan validasi dan format kunci**: `authorize()` berjalan terlebih dahulu, diikuti validasi format kunci operasi `<timestamp ms 13 digit>.<UUID v4>`. Kunci berformat salah mengembalikan `400 INVALID_OPERATION_KEY`, kunci yang lebih lama dari 24 jam mengembalikan `400 OPERATION_EXPIRED`, kunci yang lebih cepat dari 60 detik dibanding jam server mengembalikan `400 OPERATION_CLOCK_SKEW`, dan penggunaan ulang kunci dengan digest input berbeda mengembalikan `409 OPERATION_CONFLICT`.
- **Roundtrip JSON pada eksekusi pertama**: Nilai kembalian `execute()` juga melewati `JSON.parse(JSON.stringify(data))` pada eksekusi awal (mengonversi nilai `Date` ke string ISO) agar respons awal dan respons replay identik.
- **Pembersihan otomatis**: `SubmissionProvider` bawaan templat default mendaftarkan `repositoryIdempotencyToken` dan secara otomatis memanggil `pruneMutationReceipts()` setiap jam untuk menghapus tanda terima yang kedaluwarsa.

## Mengekspos endpoint data Repository

### Konfigurasi Collection, pengikatan kebijakan, dan sembilan aksi

Ketika suatu endpoint utamanya mengekspos operasi data satu Collection standar, gunakan `defineRepositoryApiRoutes()` untuk memasang `POST /api/{name}/{action}` dengan cepat. Sembilan aksi didukung: `findMany`, `findOne`, `count`, `exists`, `aggregate`, `groupBy`, `createOne`, `updateOne`, dan `deleteOne`:

```ts
import { defineRepositoryApiRoutes } from '@nocobase/app-server/router';

export const catalogRepoRoutes = defineRepositoryApiRoutes({
  repositories: [
    {
      name: 'products',
      collection: 'products',
      connection: 'main',
      policy: {
        read: { scope: true, fields: ['id', 'sku', 'name', 'price'] },
        create: false,
        update: false,
        delete: false,
      },
      actions: {
        findMany: { maxLimit: 100 },
        findOne: {},
        count: {},
        exists: {},
        aggregate: {},
        groupBy: {},
      },
    },
  ],
});
```

- **Kebijakan dinamis dan otorisasi bisnis**: Selain `policy` statis, Anda dapat menyediakan `principal(context)` beserta `policy: (principal) => RepositoryPolicy` (`principal` kosong mengembalikan `403 PRINCIPAL_REQUIRED`), atau memasang `authz.database.authorizeRepository()` setelah middleware autentikasi untuk menyuntikkan kebijakan peran secara dinamis (lihat [Otorisasi](authorization.md#otorisasi-endpoint-repository)). Kebijakan tidak boleh menggunakan `ref()`.
- **Batasan keamanan dan ukuran**: Setiap endpoint Repository mewajibkan `Content-Type: application/json` (jika tidak, mengembalikan `415 UNSUPPORTED_MEDIA_TYPE`), menegakkan batas body permintaan bawaan sebesar **1 MiB** (`413 BODY_TOO_LARGE`), menolak `idempotencyKey` di dalam body JSON (gunakan header `Idempotency-Key` sebagai gantinya), dan memvalidasi `computedFields` terhadap kolom Collection.

### Pembacaan streaming, perbedaan respons, dan tanda terima idempotensi

- **Batas halaman default**: `findMany` memiliki `maxLimit` default **`100`**; jika permintaan tidak menyertakan `limit`, nilainya otomatis memakai `maxLimit`.
- **Pembacaan streaming NDJSON**: Mengirim `Accept: application/x-ndjson` ke `POST /api/{name}/findMany` beralih ke respons streaming NDJSON, mengeluarkan `{"type":"record","data":...}` baris demi baris dan diakhiri dengan `{"type":"end"}` atau `{"type":"error","error":...}`.
- **Perbedaan nilai kembalian `findOne` HTTP vs. klien**: Ketika tidak ada rekaman yang cocok, endpoint HTTP mengembalikan `200` dengan `{ "data": null }`; saat dipanggil melalui `@nocobase/api-client` (`api.repository('products').findOne(...)`), klien otomatis memetakan `null` menjadi `undefined`.
- **Tanda terima operasi tulis**: Dengan `repositoryIdempotencyToken` aktif, respons penulisan selalu menyertakan header `Idempotency-Replayed: true | false`, dan replay memverifikasi digest kebijakan sekaligus izin baca saat ini (`403 REPLAY_FORBIDDEN` jika tidak lagi diizinkan). Ketika `deleteOne` dijalankan di bawah kebijakan `read` yang tidak mencakup seluruh tabel, responsnya mengembalikan `{ "data": { "deleted": true } }`.

## Menulis rute Web

Daftarkan fragmen HTML untuk browser, pengalihan, atau unduhan berkas privat pada router root `/` dengan `defineRootRoutes`:

```ts
import type { Application } from '@nocobase/app-server/application';
import { defineRootRoutes } from '@nocobase/app-server/router';
import { Hono } from 'hono';
import { html } from 'hono/html';

export const publicWebRoutes = defineRootRoutes<Application>(() => {
  const router = new Hono();

  router.get('/status-card', (c) => {
    const title = c.req.query('title') ?? 'Layanan Pesanan';
    // Gunakan hono/html agar nilai interpolasi otomatis di-escape dan mencegah XSS
    return c.html(html`<!doctype html>
      <html>
        <body>
          <h1>${title}</h1>
        </body>
      </html>`);
  });

  router.get('/legacy-orders', (c) => c.redirect('/orders', 302));

  return router;
});
```

Saat menyajikan unduhan berkas privat, selalu lakukan autentikasi dan otorisasi di server terlebih dahulu serta setel `Cache-Control: private, no-store`, `X-Content-Type-Options: nosniff`, dan `Content-Disposition` yang aman. Jangan pernah menggabungkan path yang dikirim klien langsung ke path sistem berkas server; untuk alur lampiran, gunakan ulang [Penyimpanan berkas](file-storage.md).

## Penanganan kesalahan, batas global, dan menimpa rute plugin

### `ApiError` dan konversi kesalahan terpadu

Ketika layanan atau rute melempar `ApiError` (wajib: `status`, `reason`, `domain`, `message`; opsional: `httpStatus`, `localizedMessage`, `fieldViolations`, `metadata`), penangan kesalahan `/api` otomatis mengeluarkan amplop respons terpadu dengan `requestId`:

- `recognizeApiError()` otomatis mengenali `ApiError`, Hono `HTTPException`, `@nocobase/db` `RepositoryError` non-internal (mempertahankan `fieldViolations` dan `metadata`), dan pengecualian yang membawa `status` 4xx (seperti `AuthorizationDeniedError`).
- Pengecualian yang tidak dikenali dinormalisasi di puncak `/api` menjadi `500 INTERNAL_ERROR` yang buram tanpa membocorkan stack trace atau detail internal.

### Konfigurasi ukuran body, timeout, dan rate limit

Templat default `server/config/api.ts` mendeklarasikan pengaturan perlindungan global `/api` (semuanya nonaktif secara default; perubahan memerlukan restart):

```yaml
# config.yml
api:
  bodyLimit: 2mb
  timeout: 30s
  rateLimit:
    max: 300
    window: 1m
```

- Variabel lingkungan `API_BODY_LIMIT` dan `API_TIMEOUT` masing-masing menimpa `api.bodyLimit` dan `api.timeout` (`api.rateLimit` tidak memiliki variabel lingkungan bawaan).
- **`bodyLimit`**: Melebihi batas akan mengembalikan `413` (`status: 'INVALID_ARGUMENT'`, `reason: 'BODY_TOO_LARGE'`).
- **`timeout`**: Melebihi batas waktu akan mengembalikan **`503 UNAVAILABLE`** (`reason: 'REQUEST_TIMEOUT'`), bukan `504`. Fitur ini tidak memutus respons streaming yang sudah mulai dikirim dan **tidak dapat membatalkan handler asinkron yang masih berjalan di latar belakang** (pekerjaan berdurasi panjang harus memeriksa batas waktu secara eksplisit atau dialihkan ke [Tugas latar belakang](jobs.md)). `/api/healthz` dikecualikan dari timeout.
- **`rateLimit`**: Menerapkan **pembatasan laju jendela tetap dalam proses** per IP klien (melacak hingga 100.000 IP, dilewati bila IP klien tidak tersedia, mengecualikan `/api/healthz`), mengembalikan `429 RESOURCE_EXHAUSTED` (`reason: 'RATE_LIMITED'` beserta `Retry-After`). Pada deployment multi-instans, setiap node menghitung secara independen; konfigurasikan batas global pada API gateway atau reverse proxy Anda.

### Menimpa rute plugin secara aman

Saat startup, framework menjalankan deteksi tabrakan yang dinormalisasi parameternya melintasi seluruh rute yang dipasang dan diteruskan di bawah `/api`, lalu langsung memblokir startup bila ditemukan konflik (untuk pipeline di baliknya, lihat [Perakitan plugin](../../framework/plugin-assembly.md)). Ketika mengkustomisasi endpoint API milik plugin resmi, utamakan CLI eject:

```bash
pnpm nocobase plugin eject <plugin> --list
pnpm nocobase plugin eject <plugin> <unit>
```

Setelah menambahkan atau menghapus berkas penimpaan secara manual di bawah `server/overrides/_app/`, jalankan `pnpm nocobase plugin eject --sync` untuk menghasilkan ulang `server/overrides/index.ts`. Router penimpaan wajib memasang middleware secara inline pada masing-masing rute, tidak boleh menggunakan `router.use()` atau `router.all()`, dan tidak boleh menimpa rute milik aplikasi, rute yang diteruskan, atau endpoint yang sama dua kali; lihat [Kustomisasi kode sumber](../../plugins/delivery/source-customization.md).

## Dokumentasi OpenAPI dan pemeriksaan kontrak CLI

### `describeRoute`, deklarasi keamanan, dan akses Agent

Selalu impor `describeRoute()` dari `@nocobase/app-server/router`. Bidang `security`-nya ikut serta dalam **verifikasi kredensial saat runtime**:

- Ketika `auth.required()` atau `auth.optional()` berjalan, framework membaca `describeRoute({ security })` **hanya dari endpoint target itu sendiri** (deskripsi yang dipasang di `router.use(...)` tidak berpengaruh) untuk memutuskan apakah kredensial saat ini (seperti `runToken` Agent) diizinkan pada rute tersebut.
- `security` tingkat rute menimpa default global. API bisnis standar sebaiknya menggunakan `credentialRouteSecurity` yang diekspor dari `@nocobase/app-plugin-authentication/server` (mencakup `cookieAuth`, `bearerAuth`, `apiKeyAuth`, dan `runToken`) bersama `auth.required({ scopedKeys: true })`.
- **Dua aturan wajib `openapi check`**:
  1. Setiap rute yang menerima `{ runToken: [] }` wajib juga mendeklarasikan `...cliRoute({ action: '<resource>/<action>' })` (atau `requiresAny`), jika tidak pemeriksaan akan gagal.
  2. Setiap rute `GET` milik aplikasi (bahkan saat `hide: true` disetel) wajib membuka `{ runToken: [] }` + `cliRoute` atau menyetel `'x-agent-read-opt-out': '<reason>'` yang tidak kosong.

### Dokumentasi Swagger dan pengujian kontrak otomatis

Saat runtime, tinjau dokumentasi yang dihasilkan di `/api/swagger` (UI interaktif) dan `/api/swagger/docs` (spesifikasi JSON); untuk mengontrol visibilitas berdasarkan izin atau memasang fragmen kustom, resolusi `apiDocsToken`. Setelah mengubah rute atau skema, jalankan pemeriksaan statis dan ekspor:

```bash
pnpm nocobase openapi check
pnpm nocobase openapi check --all
pnpm nocobase openapi export --output openapi.json
```

Dalam pengujian aplikasi, panggil `findApiDocumentProblems(app, { applicationOnly: true })` untuk memverifikasi rute yang belum dideklarasikan, opt-in baca-saja Agent, pengikatan aksi `runToken`, bidang `operationId`, `tags`, dan `summary` yang hilang atau duplikat, serta validitas `$ref` dalam sekali jalan (untuk penyiapan lingkungan pengujian, lihat [Pengujian](../testing.md)):

```ts
import { findApiDocumentProblems } from '@nocobase/app-server/router';
import { expect, it } from 'vitest';

it('lolos pemeriksaan kontrak OpenAPI dan CLI', async () => {
  const problems = await findApiDocumentProblems(app, {
    applicationOnly: true,
  });
  expect(problems).toEqual([]);
});
```

## Dokumentasi terkait

- Referensi lengkap protokol HTTP dan kode kesalahan: [Spesifikasi HTTP API](../../reference/http-api.md)
- Middleware autentikasi server, penjaga peran, dan cakupan data: [Otorisasi](authorization.md)
- Memindahkan logika bisnis yang kompleks ke layanan yang dapat digunakan ulang: [Layanan dan container](services-and-container.md)
- Pipeline deduplikasi rute `/api` dan penimpaan di tempat: [Perakitan plugin](../../framework/plugin-assembly.md)
- Melakukan eject dan menimpa rute server plugin: [Kustomisasi kode sumber](../../plugins/delivery/source-customization.md)
