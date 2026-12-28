---
title: Spesifikasi HTTP API
metaDescription: "Cari titik masuk impor publik NocoBase 3, konvensi URL dan amplop HTTP API, pemetaan status galat, validasi Zod, deklarasi describeRoute OpenAPI, lingkup kredensial, tanda terima Idempotency-Key, permintaan klien, serta API HTTP dan konfigurasi server."
---

Halaman ini menggabungkan konvensi desain HTTP API NocoBase 3 dengan referensi cepat untuk API runtime publik yang umum di HTTP, permintaan klien, dan konfigurasi. Periksa deklarasi tipe terpasang Anda untuk tanda tangan dan overload lengkap. Untuk konsep siklus hidup runtime, lihat [Siklus hidup startup](../framework/startup-lifecycle.md); untuk alur perutean dan validasi, lihat [Rute](../app/server/routes.md); untuk kueri data dan kontrak Repository, lihat [Membaca dan menulis dengan Repository](../app/database/repositories.md).

## Titik masuk impor publik

| Titik masuk | Ekspor umum | Kegunaan |
| --- | --- | --- |
| `@nocobase/app-client` | `createApp`, `useService`, `useApiClient`, `useSubmission`, `useToaster`, `ApiClientError` | Perakitan runtime klien, resolusi layanan, permintaan API, perlindungan pengiriman duplikat, dan toast |
| `@nocobase/app-client/plugins` | `defineClientPlugin`, `defineClientPlugins`, `defineAppRoutes`, `defineSystemSettingsRoutes`, `definePersonalSettingsRoutes`, `pageAccess`, `actionAccess` | Deklarasi plugin klien, rute aplikasi dan pengaturan, serta pembantu akses halaman/aksi |
| `@nocobase/app-server/plugins` | `defineServerPlugin`, `defineServerPlugins` | Deklarasi plugin server |
| `@nocobase/app-server/router` | `defineApiRoutes`, `defineRepositoryApiRoutes`, `defineRootRoutes`, `defineHttpMiddleware`, `describeRoute`, `cliRoute`, `apiValidator`, `ApiError`, `apiErrorHandler`, `dataResponse`, `listResponse`, `emptyResponse`, `apiErrorResponse`, `apiErrorResponses`, `executeIdempotentMutation`, `apiDocsToken`, `cliToken` | Endpoint HTTP, validasi, galat, metadata OpenAPI, petunjuk CLI, dan mutasi idempoten |
| `@nocobase/app-server/config` | `defineAppConfig`, `defaultAppConfigs`, `envString`, `envInteger`, `envBoolean`, `envStrings` | Bagian konfigurasi server dan pemetaan variabel lingkungan |
| `@nocobase/service-provider` | `ServiceProvider`, `ServiceContainer`, `createServiceToken` | Container layanan klien dan server serta siklus hidup provider |
| `@nocobase/api-client` | `createApiClient`, `ApiClientError` | Klien HTTP berbasis fetch dan Repository jarak jauh mandiri |
| `@nocobase/db` | `createDatabaseManager`, `databaseManagerToken`, `isUniqueConstraintViolation`, `repositoryErrorStatuses` | Manajemen basis data, Repository, dan klasifikasi galat |

Direktori sumber dan ekspor paket npm dapat berbeda. Selalu impor dari titik masuk publik yang dideklarasikan di `package.json`, jangan pernah dari `src/` privat atau file hasil build milik dependensi. Lihat [Paket inti dan plugin](packages-and-plugins.md) untuk kegunaan paket.

## Desain HTTP API dan konvensi URL

Setiap rute di bawah `/api` mengikuti panduan desain API Google ([aip.dev](https://google.aip.dev)) dengan satu penyesuaian: metode kustom menggunakan pemisah garis miring (`/orders/{orderId}/cancel`) alih-alih titik dua (`/orders/{orderId}:cancel`). Rute root yang dideklarasikan dengan `defineRootRoutes()` mengikuti protokol eksternal apa pun yang dilayaninya (seperti webhook) dan dikecualikan.

### Struktur URL dan namespace

- **Segmen menggunakan `camelCase`.** Gunakan `/apiKeys` dan `/permissionSets`, jangan pernah `/api-keys` atau `/api_keys`. Segmen koleksi menggunakan kata benda jamak.
- **Namespace plugin:** Rute plugin diawali dengan namespace-nya, yaitu nama paket tanpa `app-plugin-`, dalam `camelCase`, menggunakan bentuk tunggal atau jamak yang terdengar alami sebagai sumber daya utamanya (misalnya, `/scheduler/schedules` atau `/notificationInApp/...`). Jika sumber daya utama memiliki nama yang sama dengan plugin-nya sendiri, jangan ulangi (`/users` dan `/users/{userId}/disable`, bukan `/users/users`). Rute milik aplikasi tidak memiliki namespace plugin (`/orders`).
- **Rute terdisposisi dan terhost:** Plugin yang dipasang di balik dispatcher plugin lain mempertahankan namespace dan domain galat milik host-nya (misalnya, `/authorization/defaultAccess`, `/authorization/sharingRules`, `/authorization/restrictionRules`). Sebuah plugin dispatcher boleh memiliki maksimal satu namespace dispatch tambahan berbentuk `/{dispatchNamespace}/{hostedKey}/...` (seperti `/portals/{portalKey}/...` milik Multi-portal), yang didaftarkan melalui `apiDocsToken.addApiRouter()`.
- **Prefiks cadangan:** `/swagger`, `/auth`, dan `/healthz` dicadangkan untuk dokumentasi API hasil generasi, Better Auth, dan pemeriksaan kesehatan.
- **Prioritas rute dan konflik:** Daftarkan segmen tetap sebelum parameter jalur (`/orders/archived` sebelum `/orders/:orderId`), dan tolak ID pilihan pengguna yang bertabrakan dengan segmen tetap sejajar (`400 INVALID_ARGUMENT`). Pendaftaran metode + jalur duplikat menggagalkan startup aplikasi (nama parameter tidak membedakan rute). Klien melakukan URL-encode pada ID yang mengandung `/` atau `:`.

### Metode standar dan kustom

| Operasi | Metode | Jalur | Respons berhasil |
| --- | --- | --- | --- |
| Daftar | `GET` | `/orders` | `200 { data: [], meta }` |
| Ambil satu | `GET` | `/orders/{orderId}` | `200 { data }` |
| Buat | `POST` | `/orders` | `201 { data }` |
| Perbarui bidang terpilih | `PATCH` | `/orders/{orderId}` | `200 { data }` |
| Ganti konfigurasi singleton | `PUT` | `/orders/{orderId}/config` | `200 { data }` |
| Hapus | `DELETE` | `/orders/{orderId}` | `204` (tanpa body) |
| Metode kustom pada satu sumber daya | `POST` | `/orders/{orderId}/cancel` | `200 { data }`, `202`, atau `204` |
| Metode kustom pada koleksi | `POST` | `/orders/archiveCompleted` | `200 { data }`, `202`, atau `204` |

- `GET` tidak boleh pernah memodifikasi state, menghapus baris kedaluwarsa, atau menulis ulang cookie sesi. Pembersihan merupakan tanggung jawab penulis atau tugas terjadwal.
- `DELETE` tidak membawa body permintaan; berikan konfirmasi sebagai parameter kueri (misalnya `DELETE /users/5?confirm=true`). Penghapusan asinkron dapat mengembalikan `202`.
- Gunakan metode kustom hanya apabila CRUD standar tidak dapat mengekspresikan operasinya (seperti `deploy`, `enable`, `disable`, `send`, `cancel`). Namai dengan kata kerja `camelCase` atau kata kerja + kata benda (`/markRead`, `/batchDelete`), jangan pernah kata kerja CRUD standar (`/getDetails`, `/listAll`), preposisi (`/sendToUser`), atau akhiran `Async` (`/deployAsync`). Pasangkan operasi berlawanan dengan pasangan kata kerja (`enable` / `disable`). Setiap operasi memiliki satu URL kanonis di seluruh sistem.

### Amplop respons, paginasi, pengurutan, dan pemfilteran

Setiap respons JSON yang berhasil menggunakan `{ data }`; setiap daftar menggunakan `{ data: [...], meta }`. Jangan pernah mengembalikan array atau objek telanjang, dan jangan pernah meletakkan bidang payload sejajar dengan `data`.

- **Paginasi:** Pilih salah satu dari dua gaya per endpoint daftar:
  - **Paginasi kursor** (feed dan pemanggil eksternal): parameter kueri `pageSize` dan `pageToken`; `meta` mengembalikan `nextPageToken` (dihilangkan pada halaman terakhir).
  - **Paginasi nomor halaman** (tabel administratif): parameter kueri `page` dan `pageSize`; `meta` mengembalikan `page`, `pageSize`, dan `total`.
  - `pageSize` memiliki default `20` dan dibatasi maksimal `100` (dokumentasikan di kode sumber bila sengaja menggunakan batas lebih besar).
  - Daftar konfigurasi terbatas (peran, penyedia, templat, katalog) boleh mengabaikan paginasi, namun tetap mengembalikan `{ data, meta }` dengan minimal `meta.total`.
- **Pencarian, pengurutan, dan pemfilteran:** Gunakan `q` untuk pencarian dan `orderBy` untuk pengurutan. Terima filter multi-nilai pada bidang yang sama dalam satu permintaan (misalnya `GET /orders?status=open,closed`) dengan semantik OR, sambil memvalidasi nilai yang diizinkan dan membatasi panjang daftar melalui `apiValidator()`.
- **Format data:** ID selalu berupa string (ID Snowflake melebihi `Number.MAX_SAFE_INTEGER`), stempel waktu berupa string RFC 3339 (`2026-10-04T08:00:00.000Z`), boolean berupa JSON `true` / `false`, dan nama bidang JSON menggunakan `camelCase`.

### Amplop galat dan pemetaan status

Lempar `ApiError` dari `@nocobase/app-server/router` alih-alih menyusun JSON galat secara manual. Handler `onError` pada rute kustom sebaiknya hanya menerjemahkan galat khusus domain menjadi `ApiError` lalu mendelegasikan sisanya ke `apiErrorHandler(error, context)`.

```ts
import { ApiError } from '@nocobase/app-server/router';

throw new ApiError({
  status: 'NOT_FOUND',
  reason: 'ORDER_NOT_FOUND',
  domain: 'orders',
  message: `Order ${orderId} was not found.`,
});
```

Setiap respons `/api` yang gagal mengembalikan amplop ini, selaras dengan header respons `x-request-id`:

```json
{
  "error": {
    "code": 404,
    "status": "NOT_FOUND",
    "reason": "ORDER_NOT_FOUND",
    "domain": "orders",
    "message": "Order 42 was not found.",
    "requestId": "7f1c9a3e-..."
  }
}
```

| `status` | HTTP | Digunakan untuk |
| --- | --- | --- |
| `INVALID_ARGUMENT` | `400` | Permintaan cacat atau bidang tidak valid (`fieldViolations: [{ field, description }]`) |
| `FAILED_PRECONDITION` | `400` | Permintaan valid, tetapi state sumber daya melarang aksi tersebut |
| `UNAUTHENTICATED` | `401` | Sesi atau API key tidak ada atau tidak valid |
| `PERMISSION_DENIED` | `403` | Pemanggil terautentikasi tetapi tidak diizinkan |
| `NOT_FOUND` | `404` | Pemanggil diizinkan, dan sumber daya bernama di URL tidak ditemukan |
| `ALREADY_EXISTS` | `409` | Membuat sumber daya yang sudah ada (misalnya pelanggaran batasan unik) |
| `ABORTED` | `409` | Konflik modifikasi bersamaan (seperti versi usang) |
| `RESOURCE_EXHAUSTED` | `429` | Batas laju atau kuota terlampaui |
| `INTERNAL` | `500` | Kegagalan server tak terduga (jangan pernah dilempar secara sengaja) |
| `UNAVAILABLE` | `503` | Dependensi hulu tidak tersedia atau batas waktu permintaan habis; aman dicoba lagi nanti |

- **Pengecualian status:** Hanya `413` (body permintaan melebihi batas rute atau `api.bodyLimit`) dan `415` (`Content-Type` permintaan tidak didukung) yang menimpa status HTTP melalui `INVALID_ARGUMENT` dengan `httpStatus`. API NocoBase tidak mengembalikan `422` (gunakan `400 INVALID_ARGUMENT` atau `400 FAILED_PRECONDITION`) maupun `502` (gunakan `503 UNAVAILABLE`).
- **Bidang amplop:** `reason` adalah pengenal `UPPER_SNAKE_CASE` stabil yang unik di dalam `domain` (klien melakukan percabangan pada `reason`, jangan pernah `message`). `domain` adalah namespace plugin pendefinisi, nama aplikasi, atau `app` untuk galat framework; galat yang dilempar ulang dari plugin lain mempertahankan `domain` plugin asalnya. Bidang opsional mencakup `localizedMessage` (`{ locale, message }`), `fieldViolations` (`[{ field, description }]`), dan `metadata` yang dapat dibaca mesin.
- **Urutan pemeriksaan:** Selalu tegakkan middleware autentikasi dan otorisasi **sebelum** memeriksa keberadaan sumber daya dan **sebelum** `apiValidator()`, agar pemanggil tidak berwenang menerima `403` tanpa mengetahui apakah ID ada atau skema apa yang diharapkan. Target URL yang hilang mengembalikan `404 NOT_FOUND`; referensi yang hilang di dalam body atau kueri mengembalikan `400 INVALID_ARGUMENT` dengan entri `fieldViolations`.
- **Galat yang ditangani framework:** Pengecualian tak terduga menjadi `500 INTERNAL` buram (`INTERNAL_ERROR`). Jalur `/api` tak dikenal mengembalikan `404 ROUTE_NOT_FOUND`. Galat Repository dari `@nocobase/db` membawa pemetaan statusnya sendiri di `repositoryErrorStatuses` (`400`, `403`, `404`, `409`, atau `500` buram untuk galat kebijakan internal) dan sebaiknya dibiarkan merambat.

### Batas API dan pengecualian terdokumentasi

Batas `/api` tingkat aplikasi yang opsional dapat dikonfigurasi di bawah `api` pada `config.yml` (`api.bodyLimit` → `413 BODY_TOO_LARGE`, `api.timeout` → `503 REQUEST_TIMEOUT`, `api.rateLimit` → `429 RATE_LIMITED` dengan `Retry-After`). Batas per rute dapat menggunakan `bodyLimit` milik Hono bersama `apiErrorHandler`.

Rute `/api` berikut secara sengaja mempertahankan bentuk protokolnya sendiri:

- **Endpoint data Repository** (`defineRepositoryApiRoutes`): `POST /api/{name}/{action}` (seperti `findMany`, `createOne`), selalu `POST` untuk membawa pohon filter, menggunakan amplop galat standar.
- **Endpoint unggahan file**: `POST /api/{name}/uploadOne` dan `POST /api/{name}/uploadMany` menerima `multipart/form-data` dan menggunakan amplop galat standar.
- **Rute Better Auth**: `/api/auth/*` mempertahankan kontrak Better Auth.
- **Probe kesehatan**: `GET /api/healthz` mempertahankan format probe load balancer.
- **Respons streaming**: `text/event-stream` dan `application/x-ndjson` mempertahankan format frame-nya setelah terbuka, sedangkan kegagalan sebelum stream tetap mengembalikan amplop galat standar.

## Validasi masukan, OpenAPI, dan petunjuk CLI

Validasi setiap parameter jalur, string kueri, dan body JSON dengan Zod melalui `apiValidator(target, schema)` dari `@nocobase/app-server/router`. Baca data tervalidasi secara eksklusif melalui `context.req.valid(...)` (jangan pernah `context.req.json()` atau `context.req.query()` mentah):

- Body JSON: `z.strictObject(...)` menolak bidang tak dikenal dengan `400 INVALID_INPUT` dan `fieldViolations`.
- String kueri dan parameter jalur: `z.object(...)`.
- Hindari `z.any()`; gunakan `z.unknown()` hanya untuk payload yang benar-benar bebas bentuk disertai komentar yang menjelaskan alasannya.

Setiap rute `/api` yang ditulis manual wajib mendeklarasikan dirinya dengan `describeRoute()` yang diimpor dari `@nocobase/app-server/router` (jangan pernah langsung dari `hono-openapi`, karena membuat registri metadata terpisah):

```ts
import {
  apiErrorResponse,
  apiErrorResponses,
  apiValidator,
  cliRoute,
  dataResponse,
  describeRoute,
} from '@nocobase/app-server/router';

router.post(
  '/orders/:orderId/cancel',
  auth.required(),
  ordersAccess('cancel'),
  describeRoute({
    tags: ['Orders'],
    summary: 'Cancel an order',
    operationId: 'cancelOrder',
    ...cliRoute({
      command: 'order cancel',
      flags: { orderId: { name: 'order' }, reason: { contentFile: true } },
      confirm: 'Cancel the order?',
      action: 'shop.orders/cancel',
    }),
    responses: {
      '200': dataResponse(OrderSchema, 'The cancelled order.'),
      ...apiErrorResponses,
      '400': apiErrorResponse(400, 'The order is already cancelled (`ORDER_NOT_OPEN`).'),
      '404': apiErrorResponse(404),
    },
  }),
  apiValidator('param', OrderParams),
  apiValidator('json', CancelOrderInput),
  async (context) => {
    const { orderId } = context.req.valid('param');
    const input = context.req.valid('json');
    return context.json({ data: await orders.cancel(orderId, input) });
  },
);
```

- **`tags` / `summary` / `operationId`:** `tags` menggunakan nama plugin atau sumber daya dalam PascalCase. `operationId` bersifat unik secara global dalam `camelCase`: `<pluginNamespace><Verb><Resource>` untuk plugin (`schedulerListOccurrences`), `<verb><Resource>` untuk rute aplikasi (`cancelOrder`), atau `<hostedKey><Verb><Resource>` untuk rute dispatch terhost (`salesListOrders`).
- **Pembantu respons:** Gunakan `dataResponse(schema)`, `listResponse(itemSchema, metaSchema?)`, `emptyResponse()`, `apiErrorResponse(status, description?)`, dan `apiErrorResponses` (`401`, `403`, `500`). Rute yang memakai `apiValidator()` secara otomatis mendokumentasikan `400` untuk galat validasi.
- **Rute tersembunyi (`describeRoute({ hide: true })`):** Diizinkan hanya untuk endpoint shell/bootstrap aplikasi, handshake OAuth/sesi khusus browser, rute dokumentasi itu sendiri, transport non-HTTP (upgrade WebSocket), atau router fallback `503` yang belum terkonfigurasi.
- **Endpoint dan pemeriksaan OpenAPI:**
  - `GET <APP_BASE_PATH>/api/swagger` menyajikan dokumen JSON OpenAPI 3.1.
  - `GET <APP_BASE_PATH>/api/swagger/docs` menyajikan Swagger UI (dibundel bersama `@nocobase/app-server`, tanpa CDN eksternal).
  - Akses dibatasi oleh pemeriksaan `apiDocsToken` (cookie sesi masuk atau header `x-api-key`); pemanggil tidak terautentikasi menerima `401 API_DOCS_UNAUTHENTICATED`, dan aplikasi tanpa pemeriksaan akses mengembalikan `404 ROUTE_NOT_FOUND`.
  - Jalankan `pnpm nocobase openapi check` untuk memverifikasi deklarasi rute, skema, dan aturan akses agen, serta `pnpm nocobase openapi export --output openapi.json` untuk mengekspor dokumen secara offline.
- **Petunjuk CLI (`cliRoute()`):** Memperhalus cara suatu operasi diterbitkan melalui `GET <APP_BASE_PATH>/api/cli/manifest` (`command`, `args`, `flags`, `bodyFile`, `columns`, `confirm`, `action`, `requiresAll`, `requiresAny`, atau `cliRoute(false)` untuk mengecualikan). Lihat [CLI aplikasi](../app/cli/app-cli.md).

## Lingkup kredensial (`scopedKeys`, `humanOnly`) dan `Idempotency-Key`

### Kunci berlingkup, `runToken` Agen, dan `humanOnly`

- **`auth.required({ scopedKeys: true })`:** Secara eksplisit mengizinkan rute yang memenuhi syarat menerima API key berlingkup dan kredensial `runToken` milik Agen dalam aplikasi.
- **Akses baca Agen:** Endpoint baca milik aplikasi (`GET` daftar dan detail) yang ditujukan bagi Agen bawaan mendeklarasikan `auth.required({ scopedKeys: true })` dan mencantumkan `{ runToken: [] }` berdampingan dengan alternatif yang ada pada `describeRoute.security` (karena `security` tingkat operasi menimpa default dokumen):

  ```ts
  security: [{ cookieAuth: [] }, { apiKeyAuth: [] }, { runToken: [] }]
  ```

  Pertahankan endpoint tulis (`POST`, `PATCH`, `PUT`, `DELETE`) tertutup bagi kredensial agen secara default (mengembalikan `403 CREDENTIAL_NOT_ACCEPTED`). Untuk rute `GET` milik aplikasi mana pun yang sengaja tetap tertutup bagi Agen (termasuk rute `GET` tersembunyi), deklarasikan alasan `'x-agent-read-opt-out'` tidak kosong di `describeRoute()`. `pnpm nocobase openapi check` memverifikasi setiap rute `GET` milik aplikasi memiliki `runToken` atau `'x-agent-read-opt-out'`.
- **`humanOnly`:** Pada definisi aksi otorisasi (`@nocobase/authorization`), mendeklarasikan alasan `humanOnly` terlokalisasi mengecualikan **seluruh** API key (termasuk kunci "Same as me") dan Agen dalam aplikasi, sehingga mewajibkan sesi masuk manusia interaktif. Cadangkan fitur ini untuk operasi sensitif seperti membuat akun, menetapkan peran, atau mengubah kredensial. Lihat [Otorisasi](../app/server/authorization.md).

### `Idempotency-Key` dan perlindungan pengiriman duplikat

Aplikasi bawaan mendaftarkan `SubmissionProvider`, yang mewajibkan header `Idempotency-Key` pada endpoint Repository standar `createOne`, `updateOne`, dan `deleteOne` serta penulisan administratif bawaan (pengguna, peran, akses default):

- **Format header:** `<13 digit milidetik Unix>.<UUID v4>`, berlaku dalam jendela percobaan ulang 24 jam dan maksimal 1 menit lebih cepat dari waktu server.
- **Sisi klien:** Gunakan `useSubmission({ scope })` dari `@nocobase/app-client` agar klik tombol, pengiriman Enter, dan percobaan ulang berbagi satu kunci operasi dan digest permintaan SHA-256. Gunakan `deriveSubmissionKey(groupKey, stepLabel)` untuk penulisan multi-langkah.
- **Sisi server:** Tanda terima disimpan secara atomik di tabel internal `mutationReceipts` pada koneksi basis data terkelola yang sama. Pemutaran ulang mengembalikan respons wire asli dengan header `Idempotency-Replayed: true` setelah memeriksa ulang autentikasi, otorisasi, dan visibilitas hasil saat ini. Untuk endpoint HTTP kustom yang menimbulkan efek samping, gunakan `executeIdempotentMutation()` dari `@nocobase/app-server/router`.
- **Alasan galat idempotensi standar:** `OPERATION_EXPIRED` (melewati jendela percobaan ulang), `OPERATION_CONFLICT` (payload berbeda pada kunci yang sama), `REPLAY_FORBIDDEN` (kebijakan pemanggil atau visibilitas baris berubah sebelum replay), dan `IDEMPOTENCY_UNAVAILABLE` (penyimpan tanda terima tidak terintegrasi).

## Permintaan klien

Panggil `useApiClient()` di dalam komponen React aplikasi untuk memperoleh klien yang sudah terkonfigurasi. Pemanggil independen dapat menggunakan `createApiClient({ baseURL })` dari `@nocobase/api-client`, dengan mendeklarasikan paket tersebut sebagai dependensi langsung.

| API | Nilai kembalian / batasan |
| --- | --- |
| `api.request<T>(options)` | `Promise<T>` berisi body respons yang telah diuraikan |
| `api.stream(options)` | `Promise<ReadableStream<Uint8Array>>` |
| `api.repository(name)` | Klien jarak jauh untuk endpoint Repository server yang sesuai |
| `ApiClientError` | Kegagalan HTTP terstruktur yang membawa status, `reason`, `domain`, `fieldViolations`, dan `requestId` |

Opsi permintaan mencakup `path`, `method`, `query`, `headers`, `signal`, dan `credentials`. Gunakan `json` untuk body JSON atau `body` untuk body lainnya; jangan setel keduanya bersamaan. Metode default adalah `GET`; kredensial default adalah `include`.

```ts
import type { ApiClient } from '@nocobase/app-client';

type Announcement = { id: string; title: string };

export async function loadAnnouncements(api: ApiClient) {
  const response = await api.request<{ data: Announcement[]; meta: { total: number } }>({
    path: '/announcements',
    method: 'GET',
    query: { pageSize: 20 },
  });
  return response.data;
}
```

`request()` mempertahankan amplop `{ data, meta }`; generik TypeScript tidak memvalidasi payload saat runtime. Panggilan `repository()` jarak jauh memerlukan endpoint server yang sesuai yang didaftarkan dengan `defineRepositoryApiRoutes()`; membuat tabel basis data saja tidak otomatis mengeksposnya melalui HTTP.

## API HTTP dan konfigurasi server

| API | Kegunaan |
| --- | --- |
| `defineApiRoutes(createRouter)` | Mendeklarasikan rute Hono di bawah `/api` |
| [`defineRepositoryApiRoutes({ repositories, principal? })`](../app/server/routes.md) | Mendeklarasikan endpoint data Repository dengan Koleksi, aksi, dan kebijakan eksplisit |
| `defineRootRoutes(createRouter)` | Mendeklarasikan rute di bawah root aplikasi (di luar `/api`) |
| `defineHttpMiddleware({ name, register })` | Mendaftarkan middleware HTTP bernama |
| `defineAppConfig({ defaults, env, fields, writable, apply, public, validate })` | Mendefinisikan bagian konfigurasi server, metadata, dan aturannya |
| `defaultAppConfigs({ section: factory })` | Menyusun bagian konfigurasi server |
| `config.get<T>(key)` | Membaca nilai konfigurasi efektif; dapat mengembalikan `undefined` |
| `config.update(changes, options)` | Menyimpan perubahan konfigurasi runtime yang dapat ditulis ke store aktif |
| `config.reload()` | Memuat ulang sumber konfigurasi |

Lihat [Rute](../app/server/routes.md), [Membaca dan menulis dengan Repository](../app/database/repositories.md), [Ekstensi server](../plugins/extensions/server.md), dan [Referensi konfigurasi](configuration.md).

## Dokumentasi terkait

- [Rute](../app/server/routes.md): panduan ujung ke ujung untuk rute server kustom, middleware, dan endpoint Repository.
- [Permintaan API](../app/client/api-requests.md): memanggil API dari klien dengan `useApiClient()`, TanStack Query, dan `useSubmission()`.
- [Container injeksi dependensi](../framework/dependency-injection.md): `ServiceContainer`, hook siklus hidup `ServiceProvider`, dan DI klien/server.
- [Service token](service-tokens.md): indeks referensi service token publik milik framework dan plugin bawaan.
- [Membaca dan menulis dengan Repository](../app/database/repositories.md): `databaseManagerToken`, kueri Repository, penulisan, transaksi, dan kebijakan izin.
- [Referensi CLI](cli.md): perintah `pnpm nocobase`, termasuk `openapi check` dan `openapi export`.
