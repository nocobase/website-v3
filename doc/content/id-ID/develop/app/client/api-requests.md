---
title: Permintaan API
metaDescription: "Panggil endpoint kustom, streaming, dan Repository dengan useApiClient di NocoBase 3, kombinasikan TanStack Query, useListData bawaan templat, dan resolveListState dengan tabel yang disinkronkan ke URL, serta bangun pengiriman idempoten dengan useSubmission, FeedbackForm, useToaster, createUuid, dan copyText."
---

Klien NocoBase 3 memadukan `@nocobase/api-client`, TanStack Query bawaan, hook daftar yang disinkronkan ke URL, dan pengendali pengiriman idempoten sehingga pemuatan data, pembaruan lintas tampilan, perlindungan pengiriman ganda, dan umpan balik galat mengikuti satu kontrak yang konsisten.

## Membuat permintaan dengan API Client

### Endpoint kustom, respons streaming, dan aksi Repository

Resolve singleton global `apiClientToken` di komponen melalui `useApiClient()` dari `@nocobase/app-client`. Secara default nilainya menggunakan `baseURL = config.get('api.baseURL') ?? resolveAppUrl('/api')`, `credentials: 'include'`, dan secara dinamis mengirimkan `Accept-Language: i18n.getLocale()` pada setiap permintaan.

`ApiClient` menyediakan tiga antarmuka permintaan:

```ts
import { useApiClient } from '@nocobase/app-client';

const api = useApiClient();

// 1. Rute HTTP kustom (default GET dan Accept: application/json; menetapkan Content-Type untuk json)
const summary = await api.request<{ data: { totalCents: number } }>({
  path: '/orders/summary',
  query: { status: 'paid' },
  signal,
});

// 2. Respons streaming (default Accept: text/event-stream; melempar ApiClientError jika non-OK, 204, atau body kosong)
const stream = await api.stream({
  method: 'POST',
  path: '/orders/export-stream',
  json: { status: 'paid' },
  signal,
});

// 3. Repository API (POST /<collection>/<action>, membuka bungkus response.data secara otomatis)
const orders = api.repository<Order, CreateOrderInput, UpdateOrderInput>('orders');

// findMany mengembalikan RemoteRepositoryQuery yang mengimplementasikan PromiseLike<Order[]> dan NDJSON AsyncIterable<Order>
const list = await orders.findMany({
  filter: { status: 'pending' },
  sort: ['-createdAt'],
  limit: 20,
  signal,
});

// Pembacaan streaming NDJSON (Accept: application/x-ndjson); jangan campur await dan for await atau mengiterasi dua kali (melempar QUERY_ALREADY_CONSUMED)
for await (const row of orders.findMany({ filter: { status: 'paid' }, signal })) {
  processRow(row);
}

// Operasi tulis menerima idempotencyKey (header Idempotency-Key) dan konkurensi optimistik ifVersion
const { record } = await orders.updateOne({
  filterByTk: orderId,
  values: { note: 'Pengiriman prioritas' },
  ifVersion: currentVersion,
  idempotencyKey,
  signal,
});
```

`RemoteRepository` mendukung seluruh 9 aksi (`findMany`, `findOne`, `aggregate`, `groupBy`, `count`, `exists`, `createOne`, `updateOne`, `deleteOne`) dan berpasangan dengan builder dari `@nocobase/repository-input` (`buildFilter`, `buildSelect`, `buildSort`, `buildAggregate`, `buildCreateValues`, `buildUpdateValues`).

### ApiClientError, umpan balik toast, dan helper URL

- **Properti `ApiClientError`**: respons non-2xx melempar `ApiClientError` dengan `status`, `payload`, `reason` (`payload.error.reason`), `domain`, `requestId` (`x-request-id` atau `payload.error.requestId`), dan `retryAfter` (`retry-after`).
- **Umpan balik toast standar**: panggil `useToaster()`, yang **hanya mengekspos `show(options)` dan `close(id)`** (tidak ada pintasan `toaster.success()` atau `toaster.error()`). Pasangkan toast galat dengan `errorToastOptions(error)` untuk menyertakan `requestId` secara otomatis:

```ts
import { errorToastOptions, useToaster } from '@nocobase/app-client';

const toaster = useToaster();

// Umpan balik berhasil
toaster.show({ type: 'success', title: t('orders.saved') });

// Umpan balik galat
toaster.show({
  type: 'error',
  title: t('orders.saveFailed'),
  ...errorToastOptions(error),
});
```

- **Resolusi URL**: `@nocobase/app-client` mengekspor `resolveAppBase()` (membaca `app.basePath` dari `<script id="nocobase-runtime-config">`), `resolveAppUrl(path)`, dan `resolveAssetUrl(path)` (menghormati `BASE_URL` CDN absolut).

## Query data, state daftar, dan persistensi URL

### TanStack Query dan pembaruan lintas tampilan useListData bawaan templat

`<AppClientProviders>` memasang `<QueryClientProvider>` paling dalam di sekitar rute dengan `APP_QUERY_DEFAULTS` (`{ queries: { refetchOnWindowFocus: false, placeholderData: keepPreviousData } }`) dan meresetnya secara bersih setiap kali sesi aktif berubah. Kombinasikan `useQuery` dan `useApiClient` dengan `refreshRealtimeQueries` di [Langganan realtime](realtime.md).

Templat bawaan juga menyediakan `#hooks/use-list-data` dan `#hooks/use-data-changes` dengan **sinkronisasi lintas tampilan** bawaan (menggantikan pengkabelan manual `<Outlet context={{ reload }} />`):

```tsx
import { announceDataChange } from '#hooks/use-data-changes';
import { useListData } from '#hooks/use-list-data';

// Halaman daftar dan detail berbagi scope yang sama
const request = useListData<OrdersPage>(`/orders?${params.toString()}`, {
  active,
  keepPreviousData: true,
  scopes: ['orders'],
});

// Umumkan mutasi setelah menyimpan: tampilan cakupan tunggal langsung mengganti data dari results; tampilan yang tumpang tindih menggabungkan atau memuat ulang (ditunda saat tidak aktif)
announceDataChange({
  scopes: ['orders', `orders:${updated.id}`],
  results: { [`orders:${updated.id}`]: { data: updated } },
});
```

`useListData` membersihkan `data` dalam cache saat menerima respons `401`, `403`, dan `404` sehingga rekaman usang atau tanpa izin tidak pernah tertinggal di layar.

### Memetakan state daftar lengkap dengan resolveListState

`resolveListState(snapshot, rowCount, filtered)` dari `@nocobase/app-client` menyederhanakan state query menjadi 8 nilai deterministik (`'loading' | 'empty' | 'no-results' | 'unauthenticated' | 'forbidden' | 'failed' | 'refresh-failed' | 'ready'`), berpasangan dengan `listStateShowsData(state)` dan `<ListFeedback>` (`#components/list-feedback`).

**Perbedaan bentuk snapshot**: `resolveListState` mengharapkan `ListSnapshot` (`{ data?, error?, isPending?, isFetching?, isPlaceholderData? }`). Teruskan hasil TanStack Query secara langsung, dan **petakan `isPending` secara eksplisit** saat memakai `useListData` bawaan templat (yang mengembalikan `{ data, loading, error }`):

```ts
import { resolveListState } from '@nocobase/app-client';

// Dengan TanStack Query
const queryState = resolveListState(ordersQuery, rows.length, hasFilters);

// Dengan useListData bawaan templat
const listState = resolveListState(
  {
    data: request.data,
    error: request.error,
    isPending: request.loading && !request.data,
  },
  rows.length,
  hasFilters,
);
```

### Menyimpan filter, paginasi, dan pengurutan di URL

Templat bawaan menyediakan `#hooks/use-list-location` (`{ params, setParams, active }` yang didukung `useRouteSearches()`) dan `#hooks/use-table-url-state`:

- `useTableUrlState` menyinkronkan `TABLE_URL_KEYS` (`['page', 'pageSize', 'sort', 'order', 'orderBy']`), dengan dukungan `sortFormat: 'sort-order' | 'orderBy'` dan `defaultSorting`.
- Halaman yang berada di luar rentang (misalnya setelah menghapus baris terakhir pada halaman terakhir) dikoreksi otomatis sambil mempertahankan filter, dibatasi hingga 2 percobaan per konteks sebelum memunculkan `ListRecoveryError`.
- Halaman detail turunan menggunakan `useAncestorSearch(pathname, publicKeys)` untuk kembali ke daftar induk dengan parameter query yang tetap utuh.

## Pengiriman formulir yang aman dan umpan balik interaktif

### Mencegah pengiriman ganda dengan useSubmission dan Idempotency-Key

Gunakan `useSubmission({ scope, timeoutMs? })` (default `30_000` ms) dari `@nocobase/app-client` untuk formulir tulis. Hook ini membuat kunci operasi aman-HTTP melalui `createOperationKey()` dan sidik jari input SHA-256 melalui `@noble/hashes/sha2.js` (menghindari `crypto.subtle` yang hanya bekerja di HTTPS), serta hanya menyimpan `{ key, digest }` di `sessionStorage`:

```tsx
import { useApiClient, useSubmission } from '@nocobase/app-client';

const api = useApiClient();
const submission = useSubmission({ scope: `orders:edit:${orderId}` });

const handleSubmit = async (values: UpdateOrderInput) => {
  // Selalu jalankan validasi sisi klien SEBELUM memanggil submission.run()!
  if (!validateLocally(values)) return;

  await submission.run(
    values,
    async (idempotencyKey, signal, snapshot, recovering) => {
      const { record } = await api.repository<Order>('orders').updateOne({
        filterByTk: orderId,
        values: snapshot,
        idempotencyKey,
        signal,
      });
      return record;
    },
  );
};
```

Berkas `server/providers/submission.ts` pada templat bawaan menghubungkan `repositoryIdempotencyToken` (`required: true`) dan memangkas tanda terima mutasi yang kedaluwarsa setiap jam. Mutasi multi-langkah dapat menurunkan kunci deterministik per langkah dengan `deriveSubmissionKey(key, label)`.

### Semantik pemulihan, penyimpanan draf, dan konfirmasi hasil

Ingat tiga aturan `useSubmission` berikut:

1. **Validasi sebelum memanggil `run()`**: kembali secara normal dari `execute` (termasuk `return undefined`) langsung menghapus status `pending` dan entri `sessionStorage`. Jangan pernah meletakkan validasi klien dengan `return` dini di dalam `execute`, karena percobaan pemulihan bisa membuang kunci idempotensi yang tersimpan.
2. **`recovering` dan pengecualian penghapusan 4xx**: parameter callback ke-4 `recovering: boolean` memberi tahu apakah hasil sebelumnya yang belum diketahui sedang dijalankan ulang. Pada `ApiClientError`, `pending` dibersihkan otomatis **hanya jika `!recovering` DAN `400 <= status < 500` DAN `reason` tidak termasuk `['OPERATION_EXPIRED', 'OPERATION_CONFLICT', 'REQUEST_TIMEOUT']`**. Semua kegagalan lain (`SubmissionTimeoutError`, 5xx, galat jaringan, atau 4xx saat pemulihan) mempertahankan `pending` dan draf formulir hingga dicoba ulang atau diselesaikan melalui `submission.acknowledgeOutcome('committed' | 'not-committed')`.
3. **Penjaga konflik**: mengubah input saat hasil `pending` belum terselesaikan akan melempar `PendingSubmissionError` sampai pengiriman sebelumnya tuntas.

### Menggunakan FeedbackForm dan usePendingFeedback

- **`<FeedbackForm>` (`#components/feedback-form`)**: membungkus `FormFeedback` dan `formFeedbackErrors`, memetakan `error.payload.error.fieldViolations` dari server ke kontrol yang tetap aksesibel, memfokuskan kontrol tidak valid pertama sesuai urutan DOM (memanggil `field.reveal?.()`), menghubungkan `values` dan `savedValues` ke konfirmasi pembuangan otomatis `RouteOverlay`, serta memancarkan `nocobase:form-submit` untuk mencegah overlay ditutup di tengah permintaan.
- **`usePendingFeedback(busy, identity?)` dan `<PendingButton>`**: menunda kemunculan spinner sebesar `300ms` agar tidak berkedip, menandai `longWaiting: true` setelah `10,000ms`, dan mereset secara sinkron setiap kali `busy` atau `identity` berubah.

## Utilitas browser yang aman untuk HTTP dan LAN

API browser `crypto.randomUUID()` dan `navigator.clipboard.writeText()` membutuhkan konteks aman (HTTPS atau `localhost`) dan gagal pada alamat HTTP LAN. Gunakan helper aman dari `@nocobase/app-client` sebagai gantinya.

### Membuat UUID dengan createUuid

```ts
import { createUuid } from '@nocobase/app-client';

const draftId = createUuid(); // didukung crypto.getRandomValues, berfungsi di HTTP biasa
```

### Menyalin teks dengan aman menggunakan copyText

`copyText(text, { container? })` memprioritaskan `navigator.clipboard.writeText` dan melakukan fallback secara sinkron di atas HTTP ke `<textarea>` tersembunyi + `document.execCommand('copy')` di dalam dialog aktif (atau `container`) sambil memulihkan fokus dan seleksi:

```tsx
import { copyText, useToaster } from '@nocobase/app-client';

const toaster = useToaster();

const handleCopy = async (orderNo: string) => {
  const copied = await copyText(orderNo);
  toaster.show({
    type: copied ? 'success' : 'error',
    title: copied ? t('actions.copied') : t('actions.copyFailed'),
  });
};
```

## Verifikasi dan pengujian

Cakup empat pemeriksaan dalam pengujian integrasi dan unit:

1. **Siklus penuh state URL**: filter, pengurutan, dan nomor halaman bertahan di parameter pencarian URL, tetap ada saat membuka halaman detail lalu kembali, dan terkoreksi rapi saat menghapus item terakhir di halaman terakhir.
2. **State daftar**: verifikasi bahwa `401`, `403`, `500`, daftar kosong, dan filter tanpa kecocokan terpetakan ke keluaran `resolveListState` yang diharapkan serta menghapus data usang saat `401/403`.
3. **Pengiriman idempoten dan pemulihan**: simulasikan `503 REQUEST_TIMEOUT` atau respons terputus untuk memastikan draf dan `pending` bertahan, percobaan ulang menggunakan `Idempotency-Key` yang persis sama, dan keberhasilan membersihkan `sessionStorage`.
4. **Kompatibilitas HTTP biasa**: verifikasi bahwa `createUuid()` dan fallback `copyText()` berjalan di luar konteks aman serta melaporkan umpan balik melalui `toaster.show(...)`.

## Dokumentasi terkait

- Definisikan rute server, validasi Zod, dan `executeIdempotentMutation`: [Rute](../server/routes.md)
- Amplop respons, kode galat, paginasi, dan header `Idempotency-Key`: [Spesifikasi HTTP API](../../reference/http-api.md)
- Segarkan cache TanStack Query secara otomatis dari peristiwa topik WebSocket: [Langganan realtime](realtime.md)
- Status sesi klien dan pemeriksaan izin di sekitar pemanggilan API: [Autentikasi dan otorisasi](auth.md)
