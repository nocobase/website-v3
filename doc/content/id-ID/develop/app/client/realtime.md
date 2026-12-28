---
title: Langganan realtime
metaDescription: "Gunakan useRealtimeRefresh, refreshRealtimeQueries, useRealtimeReadiness, useRealtimeTopic, dan realtimeClientToken di klien NocoBase 3 langkah demi langkah: penyegaran halaman langsung, menghilangkan race pemuatan awal, penggunaan ulang layanan non-React, konfigurasi klien, penangguhan latar belakang, dan pemulihan resync."
---

Langganan realtime pada klien NocoBase 3 mengikuti model **invalidasi ringan dorongan server, pengambilan ulang HTTP terautentikasi**. Klien tidak mengekspos metode `publish()`. Kontainer aplikasi mendaftarkan singleton global lazy `realtimeClientToken` secara default, dilengkapi sambung ulang otomatis saat sesi berubah, invalidasi izin langsung, dan banner status luring bawaan sehingga halaman tidak pernah perlu mengelola WebSocket secara manual.

> [!TIP]
> Seluruh penulisan bisnis dan pembacaan snapshot otoritatif tetap melalui [Permintaan API](api-requests.md). Untuk mendeklarasikan topik di server, menegakkan otorisasi ulang tingkat sumber daya, dan menerbitkan sinyal setelah commit transaksi, lihat [Realtime](../server/realtime.md).

## Mulai cepat: menyegarkan tampilan dengan `useRealtimeRefresh`

Untuk sebagian besar halaman bisnis, menghubungkan penyegaran langsung cukup dilakukan dengan memadukan `useRealtimeRefresh` dan `refreshRealtimeQueries` dari `@nocobase/app-client`:

```tsx
import { useQuery, useQueryClient } from '@tanstack/react-query';
import {
  refreshRealtimeQueries,
  useApiClient,
  useRealtimeRefresh,
} from '@nocobase/app-client';

export function OrdersListPage() {
  const api = useApiClient();
  const queryClient = useQueryClient();

  const ordersQuery = useQuery({
    queryKey: ['orders', 'list'],
    queryFn: () =>
      api
        .repository<Order>('orders')
        .findMany({ sort: (s) => s.field('createdAt').desc() }),
  });

  const realtime = useRealtimeRefresh(
    'orders:list',
    (signal) =>
      refreshRealtimeQueries(queryClient, { queryKey: ['orders', 'list'] }, signal),
    { delayMs: 150 },
  );

  return (
    <div>
      {realtime.status === 'failed' && (
        <button type="button" onClick={realtime.retry}>
          Coba lagi pembaruan langsung
        </button>
      )}
      {/* Render ordersQuery.data */}
    </div>
  );
}
```

### Tiga aturan inti yang wajib diikuti

1. **Selalu pasangkan TanStack Query dengan `refreshRealtimeQueries` alih-alih `invalidateQueries` polos**: jika invalidasi tiba saat permintaan HTTP sebelumnya masih berjalan, `refreshRealtimeQueries()` menunggu `query.promise` yang sedang berlangsung selesai (menghormati `signal`-nya sendiri tanpa membatalkan observer lain secara tiba-tiba) sebelum menjalankan pengambilan ulang yang tepat agar respons usang tidak menimpa state yang lebih baru. Jika penyegaran mengembalikan `ApiClientError` `401` atau `403`, fungsi ini langsung menghapus data sensitif dari cache lalu melempar ulang galat tersebut.
2. **`refresh(signal)` harus mengembalikan `Promise` permintaan yang sebenarnya dan tidak boleh menelan galat**: callback sebaris dipertahankan stabil secara internal melalui `callbacksRef` sehingga tidak memicu churn langganan, tetapi meneruskan pemicu sinkron yang tidak mengembalikan `Promise` (seperti `useListData().reload` bawaan templat) atau menangkap galat menjadi `undefined` akan menghalangi penjadwal menserialisasikan eksekusi yang tumpang tindih, melacak status gagal, maupun mencoba ulang secara otomatis.
3. **Kalibrasi `onReady` awal secara otomatis**: setelah `useRealtimeRefresh` dipasang, penerimaan konfirmasi `subscribed` awal dari server memicu satu penyegaran kalibrasi untuk menutup celah antara pembacaan HTTP awal dan aktifnya langganan. Untuk menghilangkan pengambilan awal ganda sepenuhnya, lihat `useRealtimeReadiness` di bawah.

### Penggabungan debounce, penangguhan latar belakang, dan opsi percobaan ulang

`useRealtimeRefresh(topic, refresh, options?)` mendukung opsi umum berikut:

| Opsi | Default | Deskripsi |
| --- | --- | --- |
| `enabled` | `true` | Meneruskan `false` atau `topic` kosong (`null` / `undefined`) akan menjeda dan menghentikan langganan |
| `delayMs` | `100` | Jendela debounce (ms) untuk menggabungkan lonjakan singkat event |
| `retries` / `retryDelayMs` / `retryMaxDelayMs` | `3` / `1000` / `30000` | Percobaan ulang exponential backoff setelah kegagalan penyegaran sementara (dengan jitter `0.5..1.0x`) |
| `shouldRetry` | `isTransientRefreshError` | Secara default mencoba ulang galat jaringan, non-`ApiClientError`, `<400`, `>=500`, `408`, dan `429`; langsung berhenti pada `401`, `403`, `404`, dan galat 4xx lainnya |
| `refreshIntervalMs` | Nonaktif | Interval polling kalibrasi berkala frekuensi rendah opsional (aktifkan sesuai kebutuhan pemulihan) |
| `onError` / `onStateChange` | — | Callback untuk galat penyegaran dan perubahan status penjadwal |
| `onSubscriptionError` / `onSubscriptionStateChange` | — | Callback untuk kegagalan otorisasi langganan dan perubahan status langganan (terpisah dari kegagalan penyegaran) |

Pada objek yang dikembalikan `{ status, stale, failures, error, lastSuccessfulRefresh, retry }`, `status` bernilai `'idle' | 'pending' | 'refreshing' | 'retrying' | 'failed' | 'closed'`, dan memanggil `retry()` mencoba ulang baik langganan dasar maupun penjadwal penyegaran. Saat halaman berada di tab latar belakang, event masuk hanya menandai state sebagai kotor tanpa mengirim permintaan HTTP; kembali ke latar depan (`visibilitychange`) hanya melepas satu penyegaran gabungan jika ada event tertunda atau kegagalan yang dapat dicoba ulang saat tersembunyi, sedangkan kembali daring (`online`) memvalidasi secara proaktif satu kali. Begitu masuk ke `'failed'`, event masuk biasa tidak menghapus status gagal secara otomatis: pulihkan dengan memanggil `retry()`, menunggu topik kembali menjadi `onReady`, atau membiarkan galat sementara dicoba ulang saat kembali ke latar depan maupun kembali daring.

## Penggunaan lanjutan: race pemuatan awal, event mentah, dan kode non-React

### Menghilangkan race pemuatan awal dengan `useRealtimeReadiness`

Untuk halaman yang sangat peka waktu (seperti manajemen izin atau antrean klaim tiket), tahan snapshot HTTP awal dengan `useRealtimeReadiness(topics, onRecovery?)` sehingga query pertama baru dimulai setelah semua topik mengonfirmasi kesiapan:

```tsx
import { useCallback } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import {
  refreshRealtimeQueries,
  useApiClient,
  useRealtimeReadiness,
  useRealtimeTopic,
} from '@nocobase/app-client';

const TOPICS = ['orders:list'] as const;

export function LiveOrdersBoard() {
  const api = useApiClient();
  const queryClient = useQueryClient();

  const refresh = useCallback(() => {
    void refreshRealtimeQueries(queryClient, {
      queryKey: ['orders', 'list'],
    }).catch((error) => {
      console.error('Gagal menyegarkan daftar pesanan.', error);
    });
  }, [queryClient]);

  // Tunggu ACK langganan; fallback ke HTTP setelah 1 detik (FALLBACK_MS) atau saat koneksi bermasalah, lalu jalankan refresh saat pulih
  const ready = useRealtimeReadiness(TOPICS, refresh);

  useRealtimeTopic('orders:list', refresh);

  const ordersQuery = useQuery({
    queryKey: ['orders', 'list'],
    enabled: ready,
    queryFn: () =>
      api
        .repository<Order>('orders')
        .findMany({ sort: (s) => s.field('createdAt').desc() }),
  });

  return <OrdersTable data={ordersQuery.data} loading={ordersQuery.isPending} />;
}
```

- **Tidak pernah memblokir pemuatan awal tanpa batas**: jika konfirmasi belum tiba dalam `1,000` ms (`FALLBACK_MS`), jika koneksi berstatus `'reconnecting' | 'closed'`, atau jika ada topik yang melaporkan galat langganan, `useRealtimeReadiness` langsung mengembalikan `true` agar rendering HTTP tetap berjalan, lalu memanggil `onRecovery()` begitu langganan berhasil terbentuk atau pulih guna mengejar pembaruan yang terlewat. Meneruskan array kosong langsung mengembalikan `true`.
- **Penanganan galat dan lonjakan event**: saat memicu `refreshRealtimeQueries()` langsung dari `useRealtimeTopic`, selalu tangkap penolakan promise (seperti `.catch(...)` di atas); jika halaman mengalami lonjakan event yang sering serta membutuhkan penggabungan debounce dan percobaan ulang sementara, pasangkan dengan `createRealtimeRefresh` di bawah.

### Menerima event mentah dan status koneksi secara langsung

- **`useRealtimeTopic<Payload>(topic, listener, options?)`**: menerima event mentah dari server `{ type: 'event', eventId?, topic, payload, publishedAt }`, cocok untuk pembaruan state lokal terarah atau umpan balik interaktif; mendukung `{ enabled?, onReady?, onError?, onStateChange? }` dengan callback sebaris yang stabil.
- **`useRealtimeConnectionState()`**: berlangganan ke status koneksi global `'idle' | 'connecting' | 'open' | 'reconnecting' | 'closed'` melalui `useSyncExternalStore`.

### Modul non-React dan berbagi antar banyak observer

Di luar pohon komponen React (seperti pada `ServiceProvider` klien, layanan kotak masuk dalam aplikasi, atau modul yang mengoordinasikan banyak topik), gunakan primitif agnostik-framework yang diekspor `@nocobase/app-client`:

- Resolve `realtimeClientToken` dari kontainer untuk memperoleh `RealtimeClient` (mengekspos `watch(topic, options)`, `subscribe(topic, listener)`, `reconnect()`, `close()`, serta metode listener status).
- Gunakan `createRealtimeRefresh(refresh, options?)` untuk memakai ulang penggabungan event, kesadaran visibilitas, dan percobaan ulang exponential backoff, serta `watchReadiness(realtime, topics, options?)` untuk mengoordinasikan penghalang kesiapan multi-topik; selalu bersihkan kedua handle pembersihan tersebut saat host melakukan shutdown.
- **Berbagi satu langganan**: ketika beberapa komponen atau layanan berlangganan topik yang sama, klien secara otomatis berbagi **satu langganan server**; watcher yang bergabung belakangan ke topik yang sudah siap atau berada dalam status galat akan menerima `onReady` atau `onStateChange('error')` / `onError` secara asinkron melalui `queueMicrotask`.

## Manajemen koneksi bawaan, konfigurasi, dan pemecahan masalah

### Pengkabelan otomatis dan kapabilitas global bawaan

- **Koneksi lazy dan pelepasan otomatis**: `realtimeClientToken` yang didaftarkan oleh `CoreClientServiceProvider` menurunkan URL `/ws` same-origin secara default dari `api.realtimeURL` atau `api.baseURL` (`http:` menjadi `ws:`, `https:` menjadi `wss:`). Tidak ada WebSocket yang dibuka sebelum ada langganan; menutup langganan terakhir otomatis melepas socket, dan `app.shutdown()` membersihkannya.
- **Sambung ulang otomatis saat identitas berubah**: `AuthenticationProvider` memantau `[session?.user.id, session?.session.id]` dan otomatis memanggil `realtime.reconnect()` saat masuk, keluar, berganti akun, atau penggantian sesi pasca-reset kata sandi apabila klien realtime sudah dibuat dan memiliki langganan aktif. Rendering halaman tidak pernah terblokir menunggu jabat tangan WebSocket.
- **Invalidasi izin bawaan dan banner status jaringan**: `AuthorizationServiceProvider` berlangganan topik perubahan izin saat startup melalui `watchReadiness()` dan langsung menyegarkan izin dalam cache saat ada pembaruan maupun pemulihan koneksi ulang. Pada tata letak terautentikasi, `<NetworkStatusBar />` menampilkan banner atas non-pemblokir ketika luring atau tertahan di `'connecting' | 'reconnecting'` lebih dari `3,000` ms (`NETWORK_STATUS_DELAY_MS`), disertai tombol coba lagi manual (yang memanggil `realtime.reconnect()`) selama kondisi koneksi tidak stabil.

### Konfigurasi klien, penangguhan latar belakang, dan batasan kode galat

1. **Opsi konfigurasi klien**: konfigurasikan `realtimeURL` (endpoint WebSocket kustom) dan `realtimeHiddenDisconnectMs` (durasi putus saat idle setelah tab terus tersembunyi; default `600,000` ms atau 10 menit, `0` menonaktifkan) saat runtime di bawah `client.api` dalam `config.yml`, yang disuntikkan langsung ketika server menyajikan halaman tanpa perlu build ulang frontend. Anda juga dapat menyesuaikan nilai default kode frontend di `client/config/api.ts` (menyunting kode sumber memerlukan build ulang aset frontend).
2. **Keepalive latar depan dan penangguhan latar belakang**: saat halaman terlihat, klien mengirim `ping` tingkat aplikasi setiap 30 detik (timeout `pong` 10 detik memicu sambung ulang); saat tersembunyi, `ping` dari browser dijeda (dijaga tetap hidup oleh heartbeat asli server) hingga tab terus tersembunyi selama `realtimeHiddenDisconnectMs`, lalu klien memutus koneksi ke `'idle'`, dan otomatis tersambung kembali serta memicu `onReady` ketika kembali ke latar depan atau kembali daring.
3. **Validasi topik secara sinkron**: `watch()` dan `subscribe()` memvalidasi nama topik secara sinkron terhadap `/^[a-z][a-z0-9:-]{0,127}$/`; huruf kapital atau garis bawah **langsung melempar `RealtimeProtocolError('INVALID_TOPIC')` secara sinkron**.
4. **Galat langganan sementara vs. permanen**: hanya `SUBSCRIPTION_TIMEOUT` (default 10 detik), `AUTHORIZATION_TIMEOUT`, `AUTHORIZATION_BUSY`, `REALTIME_ERROR`, dan `SERVICE_CLOSED` yang dicoba ulang otomatis dengan exponential backoff (default 5 percobaan, 1 detik hingga 30 detik ber-jitter); `FORBIDDEN`, `TOPIC_NOT_FOUND`, `TOPIC_CLOSED`, dan `AUTHENTICATION_REQUIRED` merupakan galat permanen yang bertahan pada `'error'` sampai `retry()` dipanggil secara eksplisit atau perubahan sesi memicu sambung ulang.
5. **Pemulihan `resync` server dan pengujian unit**: saat server mengirim frame `{ type: 'resync' }` (misalnya setelah broker Redis Enterprise tersambung ulang), klien otomatis menghancurkan socket lama, menyambung ulang dengan jitter, mengonfirmasi ulang seluruh topik, dan memicu penyegaran kalibrasi `onReady`. Di pengujian Vitest, resolve `realtimeClientToken` dari kontainer aplikasi pengujian untuk membuat stub `watch`, atau buat `createRealtimeClient` dari `@nocobase/realtime/client` dengan WebSocket tiruan guna menguji penggabungan debounce, pembersihan cache 401/403, serta fallback kesiapan 1 detik.

## Dokumentasi terkait

- [Realtime](../server/realtime.md): deklarasi topik server, otorisasi ulang tingkat sumber daya, penerbitan pasca-commit, dan penskalaan Redis Enterprise
- [Permintaan API](api-requests.md): `useApiClient`, permintaan Repository, TanStack Query, dan pengiriman formulir
- [Layanan dan kontainer](services-and-container.md): `ServiceProvider` klien, resolusi token kontainer, dan siklus hidup start/stop
- [Konfigurasi](configuration.md): nilai default `client/config/` dan batas bagian `client` di `config.yml`
- [Autentikasi dan otorisasi](auth.md): pemantauan state sesi frontend dan penyegaran izin realtime
- [Token layanan](../../reference/service-tokens.md): rujukan cepat path impor untuk token inti klien dan server
