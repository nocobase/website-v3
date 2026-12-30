---
title: Layanan dan kontainer
metaDescription: "Pelajari layanan bisnis sisi klien dan dependency injection di NocoBase 3 langkah demi langkah: empat konsep inti, membuat dan berlangganan layanan klien pertama dalam empat langkah, token dan hook bawaan, urutan registrasi dan jebakan siklus hidup, serta pengujian komponen."
---

Menulis state bersama lintas halaman, polling, atau langganan realtime langsung di dalam komponen React cepat menyulitkan sinkronisasi antar tampilan. Menaruh objek pada variabel global tingkat modul tidak memberi akses ke `ApiClient`, konfigurasi, dan layanan plugin yang dirakit saat runtime, memicu kontaminasi antar pengujian, dan tidak menyediakan pelepasan sumber daya secara terurut saat rollback startup atau teardown.

Tidak semua logika frontend perlu dimasukkan ke kontainer layanan:

- **Fungsi utilitas murni** (seperti pemformatan atau validasi tanpa state) cukup diimpor dengan `export` TypeScript biasa.
- **Pengambilan dan caching data server** sebaiknya mengutamakan TanStack Query (lihat [Permintaan API](api-requests.md)).
- **Konteks UI dan komponen wrapper global** di dalam pohon React (seperti tema dan host toast) berada di `client/react-providers.ts` (lihat [Komponen frontend › React Provider global](components.md#react-provider-global)).

Ketika suatu kapabilitas bergantung pada `apiClientToken`, `realtimeClientToken`, atau layanan plugin lain, berbagi state yang dapat berubah dan operasi di banyak halaman, atau mengelola sumber daya berumur panjang di seluruh siklus hidup aplikasi, bungkus sebagai layanan klien yang dikelola oleh `@nocobase/service-provider`. Setiap `ClientApplication` memelihara `ServiceContainer` singleton malas yang terisolasi di luar pohon komponen React, lalu komponen menyelesaikannya sesuai kebutuhan melalui React Hooks.

> [!TIP]
> Halaman ini berfokus pada praktik pengembangan aplikasi klien. Untuk mendalami mesin empat status kontainer, identitas token lintas paket, dan urutan startup tiga runtime, lihat [Container dependency injection](../../framework/dependency-injection.md) dan [Siklus hidup startup](../../framework/startup-lifecycle.md).

## Empat konsep inti

Sebelum menulis kode, pahami pembagian peran keempat konsep berikut di sisi klien:

| Konsep | Peran | Pola umum |
| --- | --- | --- |
| **Service (Layanan klien)** | Kelas TypeScript biasa yang membungkus operasi lintas tampilan, state eksternal, atau sumber daya jangka panjang | `class OrderDraftService { ... }` |
| **ServiceToken** | Kunci bertipe kuat yang dicocokkan berdasarkan referensi objek dan mempertahankan tipe penuh | `createServiceToken<OrderDraftService>('app/order-draft-service')` |
| **ServiceContainer** | Registri singleton tingkat aplikasi untuk mengelola instans dan resolusi dependensi (tampilan baca-saja: `app.services`) | `container.singleton(...)` / `app.services.resolve(...)` |
| **ServiceProvider** | Mendaftarkan layanan ke kontainer di luar pohon React dan terhubung ke siklus hidup startup serta shutdown | `class OrdersClientProvider extends ServiceProvider<ClientApplication>` |

Alur lengkapnya hanya empat langkah: **definisikan Service dan Token -> daftarkan di `register()` milik Provider -> tambahkan Provider ke `client/service-provider.ts` -> selesaikan dan langgani di komponen lewat `useService(token)`**.

## Mulai cepat: membuat dan memanggil layanan klien pertama

Contoh minimal berikut merakit layanan klien end-to-end yang membagikan jumlah draf pesanan lintas halaman, mengambil data saat mount, dan membatalkan permintaan yang masih berjalan saat unmount.

### Langkah 1: Tulis kelas layanan dan token

Buat `client/services/order-draft-service.ts`, terima dependensi (seperti `ApiClient`) melalui konstruktor, lalu ekspor `ServiceToken` pasangannya dari modul yang sama:

```ts
// client/services/order-draft-service.ts
import type { ApiClient } from '@nocobase/app-client';
import { createServiceToken } from '@nocobase/service-provider';

export interface OrderDraftSnapshot {
  readonly count: number;
  readonly syncing: boolean;
}

export class OrderDraftService {
  private snapshot: OrderDraftSnapshot = { count: 0, syncing: false };
  private readonly listeners = new Set<() => void>();

  constructor(private readonly api: ApiClient) {}

  getSnapshot = (): OrderDraftSnapshot => this.snapshot;

  subscribe = (listener: () => void): (() => void) => {
    this.listeners.add(listener);
    return () => {
      this.listeners.delete(listener);
    };
  };

  async refreshCount(signal?: AbortSignal): Promise<void> {
    this.update({ ...this.snapshot, syncing: true });
    try {
      const response = await this.api.request<{ data: { count: number } }>({
        path: '/orders/draft-summary',
        signal,
      });
      this.update({ count: response.data.count, syncing: false });
    } catch (error) {
      this.update({ ...this.snapshot, syncing: false });
      throw error;
    }
  }

  dispose(): void {
    this.listeners.clear();
  }

  private update(next: OrderDraftSnapshot): void {
    this.snapshot = next;
    for (const listener of this.listeners) listener();
  }
}

export const orderDraftServiceToken =
  createServiceToken<OrderDraftService>('app/order-draft-service');
```

### Langkah 2: Daftarkan layanan melalui ServiceProvider

Buat `client/providers/orders.ts`, daftarkan `OrderDraftService` sebagai singleton malas di dalam metode sinkron `register()` (parameter `resolver` merupakan tampilan baca-saja untuk menyelesaikan token bawaan atau token bisnis lain), dan bersihkan sumber daya milik sendiri di `shutdown()`:

```ts
// client/providers/orders.ts
import {
  apiClientToken,
  type ClientApplication,
} from '@nocobase/app-client';
import { ServiceProvider } from '@nocobase/service-provider';
import {
  OrderDraftService,
  orderDraftServiceToken,
} from '../services/order-draft-service.js';

export default class OrdersClientProvider extends ServiceProvider<ClientApplication> {
  readonly name = 'app/orders-client';

  override register(): void {
    this.app.container.singleton(
      orderDraftServiceToken,
      (resolver) => new OrderDraftService(resolver.resolve(apiClientToken)),
    );
  }

  override shutdown(): void {
    // Gunakan resolveIfCreated agar shutdown tidak memicu konstruksi singleton malas yang belum pernah dipakai
    this.app.container.resolveIfCreated(orderDraftServiceToken)?.dispose();
  }
}
```

Setiap `name` Provider harus unik dalam aplikasi, jika tidak pendaftaran akan langsung melempar galat. Saat layanan saling bergantung, cukup panggil `resolver.resolve(otherToken)` di dalam factory. Jika Anda menulis Provider klien di dalam plugin terpisah, Anda juga dapat membaca opsi plugin dari parameter konstruktor kedua `context` (lihat [Ekstensi Client](../../plugins/extensions/client.md)).

### Langkah 3: Tambahkan Provider ke daftar aplikasi

Tambahkan `OrdersClientProvider` ke array ekspor default di `client/service-provider.ts` (`client/runtime.ts` otomatis mengimpor ekspor default ini sehingga `runtime.ts` tidak perlu diubah):

```ts
// client/service-provider.ts
import { ClientApplication, toasterToken } from '@nocobase/app-client';
import type { ClientServiceProviderConstructor } from '@nocobase/app-client/plugins';
import { ServiceProvider } from '@nocobase/service-provider';

import { createToaster } from './lib/toaster.js';
import OrdersClientProvider from './providers/orders.js';

export class DefaultClientServiceProvider extends ServiceProvider<ClientApplication> {
  readonly name = '@nocobase/app-template-default/client';
  // ... pertahankan implementasi register / boot / shutdown bawaan templat
}

const serviceProviders: readonly ClientServiceProviderConstructor[] = [
  DefaultClientServiceProvider,
  OrdersClientProvider,
];

export default serviceProviders;
```

> [!IMPORTANT]
> Selalu pertahankan `DefaultClientServiceProvider` bawaan templat saat menambahkan Provider kustom: kelas ini mendaftarkan `toasterToken` (pendukung `useToaster()` di seluruh aplikasi) dan menyinkronkan `document.title` saat startup. Menghapusnya akan menonaktifkan notifikasi toast global.

### Langkah 4: Selesaikan dan langgani state di komponen

Panggil `useService(orderDraftServiceToken)` di halaman atau komponen bersama untuk mengambil singleton layanan, lalu langgani perubahan state menggunakan `useSyncExternalStore` dari React:

```tsx
// client/components/draft-orders-badge.tsx
import { useEffect, useSyncExternalStore } from 'react';
import { useService } from '@nocobase/app-client';
import { orderDraftServiceToken } from '../services/order-draft-service.js';

export function DraftOrdersBadge() {
  const drafts = useService(orderDraftServiceToken);
  const { count } = useSyncExternalStore(drafts.subscribe, drafts.getSnapshot);

  useEffect(() => {
    const controller = new AbortController();
    void drafts.refreshCount(controller.signal).catch(() => {});
    return () => controller.abort();
  }, [drafts]);

  return <span>{count}</span>;
}
```

`useService()` hanya mengembalikan referensi layanan dari kontainer secara sinkron; ia tidak memantau properti internal atau memicu render ulang. State berubah yang menggerakkan UI wajib dijembatani melalui `useSyncExternalStore`.

## Token layanan bawaan dan jebakan siklus hidup

### Token klien bawaan yang sering dipakai dan hook akses

Gunakan token bawaan berikut di factory `ServiceProvider` klien, layanan bisnis, atau komponen (daftar lengkap di [Service token](../../reference/service-tokens.md)):

| Token | Jalur impor | Kegunaan dan hook pintasan |
| --- | --- | --- |
| `apiClientToken` | `@nocobase/app-client` | Klien HTTP, streaming, dan Repository jarak jauh; menyertakan `Accept-Language` otomatis (`useApiClient()` di komponen) |
| `realtimeClientToken` | `@nocobase/app-client` | Klien WebSocket realtime koneksi malas yang menutup otomatis saat shutdown (utamakan hook di [Langganan realtime](realtime.md) untuk refresh halaman) |
| `toasterToken` | `@nocobase/app-client` | Layanan notifikasi toast global (`useToaster()` di komponen, `resolveToaster(app.services)` di luar React) |
| `authenticationClientToken` | `@nocobase/app-plugin-authentication/client` | Singleton klien browser Better Auth (utamakan `useAuthentication()` di komponen) |
| `authorizationClientToken` | `@nocobase/app-plugin-authorization/client` | Klien snapshot izin frontend dan pemeriksaan akses (utamakan `useCan()` di komponen) |

`@nocobase/app-client` mengekspor helper akses kontainer berikut:

- **`useService(token)`**: menyelesaikan token dari `ClientApplication` aktif; melempar galat bila dipanggil di luar `<AppClientRoot>` / `<AppClientProviders>`.
- **`useClientApplication()`**: mengembalikan instans `ClientApplication` aktif untuk mengakses `app.services` baca-saja, `app.runtime`, atau `app.config` dua kanal (lihat [Klien › Konfigurasi](configuration.md) untuk batas `app.config.get()` dan `app.config.public.get()`).
- **`useApiClient()`**: pintasan untuk `useService(apiClientToken)`.
- **`useToaster()` dan `resolveToaster(app.services)`**: masing-masing untuk komponen React dan kode layanan non-React; bila `toasterToken` belum terdaftar atau dipanggil di luar pohon aplikasi, keduanya aman mundur ke log konsol tanpa melempar galat.

### Siklus hidup klien dan jebakan urutan registrasi

Saat `ClientApplication.start()` berjalan, seluruh Provider melaju melalui penghalang fase berurutan: `register()` -> `boot()` -> *(membekukan `renderConfig` dan menjalankan `runtime.validate`)* -> `start()` -> `ready()`, baru menyerahkan kontrol ke `<AppClientRoot app={app} />` setelah mencapai `'started'` (lihat [Siklus hidup startup](../../framework/startup-lifecycle.md) dan [Container dependency injection](../../framework/dependency-injection.md)). Hindari empat jebakan khusus klien berikut:

- **Provider aplikasi didaftarkan sebelum plugin (kebalikan dari server)**: urutan sisi klien adalah inti framework -> aplikasi `client/service-provider.ts` -> plugin `client/plugins.ts` (sehingga `toasterToken` bawaan templat sudah siap sebelum plugin melakukan boot). Karena semua `register()` selesai sebelum `boot()` mana pun dijalankan, factory `singleton()` malas milik aplikasi tetap dapat menyelesaikan token plugin. Namun **`boot()` aplikasi berjalan sebelum `boot()` plugin**, sehingga logika inisialisasi yang bergantung pada langganan atau state dari `boot()` plugin harus diletakkan di `start()`, `ready()`, atau saat pemanggilan pertama.
- **`register()` wajib sinkron dan token dicocokkan berdasarkan referensi objek**: panggil hanya `singleton()` atau `instance()` di dalam `register()` tanpa jaringan atau operasi asinkron. Selalu ekspor dan gunakan kembali objek token yang sama dari satu modul (memanggil `createServiceToken('nama-sama')` dua kali menghasilkan dua objek berbeda). Pendaftaran duplikat dan ketergantungan siklik langsung melempar galat, dan pengecualian factory akan di-cache sebagai binding gagal.
- **Menutup tab browser tidak memanggil `shutdown()`**: `shutdown()` hanya berjalan dalam urutan terbalik saat rollback kegagalan startup, pembersihan pengujian unit, dan pelepasan mode tertanam. Pastikan `shutdown()` idempoten, pakai `resolveIfCreated()` agar tidak memicu konstruksi singleton malas, dan bersihkan hanya sumber daya milik sendiri — jangan pernah menutup layanan framework bersama seperti `realtimeClientToken`.
- **Singleton kontainer tidak otomatis dibersihkan saat ganti akun**: berbeda dengan cache TanStack Query di dalam rute yang dipasang ulang dan dikosongkan setiap sesi berganti, layanan kontainer bertahan sepanjang umur halaman. Bila layanan menyimpan data atau langganan spesifik pengguna, reset secara eksplisit saat keluar atau berpindah sesi untuk mencegah kebocoran data lintas akun.

## Praktik produksi dan pengujian

### Batas tanggung jawab antara layanan dan komponen

Simpan **state lintas tampilan dan operasi yang dapat digunakan ulang** di layanan klien, dan biarkan **rendering serta siklus hidup interaksi** di lapisan komponen:

| Lapisan | Bertanggung jawab atas | Tidak bertanggung jawab atas |
| --- | --- | --- |
| **Komponen (halaman dan komponen UI)** | Rendering UI, event pengguna, pembuatan dan pembatalan `AbortController`, pengiriman formulir serta umpan balik lewat `useSubmission` dan `useToaster` | Menduplikasi logika sinkronisasi state antar halaman, menyimpan singleton bersama atau koneksi di tingkat modul |
| **Layanan klien** | State bersama lintas halaman dan orkestrasi operasi, pembungkusan panggilan `ApiClient` / `RealtimeClient`, pengelolaan langganan dan pelepasan sumber daya | Menyimpan draf formulir lokal satu komponen, manipulasi DOM langsung, atau terikat pada tata letak halaman tertentu |

### Langganan state, pembatalan permintaan, dan penggunaan di luar React

- **Pastikan snapshot `useSyncExternalStore` stabil secara referensi**: `getSnapshot()` harus mengembalikan referensi objek yang sama persis ketika state tidak berubah, dan hanya menggantinya dengan objek baru saat pembaruan terjadi (seperti `this.snapshot = next`). Mengembalikan literal objek baru setiap kali dipanggil (`() => ({ count: this.count })`) memicu loop render ulang React tanpa henti.
- **Terima `AbortSignal` opsional pada operasi baca asinkron**: biarkan komponen pemanggil membatalkan permintaan usang pada pembersihan `useEffect` atau pemanggilan ulang. Untuk pengiriman formulir, kombinasikan dengan `useSubmission` di [Permintaan API](api-requests.md) guna mengelola kunci idempotensi dan timeout.
- **Gunakan layanan kontainer dan toast di luar React**: di dalam layanan klien lain atau hook `ServiceProvider`, selesaikan dependensi melalui `app.services` baca-saja atau injeksi konstruktor, lalu pakai `resolveToaster(app.services)` bersama `errorToastOptions(error)` untuk mempertahankan `requestId` server:

```ts
import { errorToastOptions, resolveToaster } from '@nocobase/app-client';

const toaster = resolveToaster(this.app.services);

try {
  await orderDrafts.refreshCount();
} catch (error) {
  toaster.show({
    type: 'error',
    title: 'Gagal memuat ulang jumlah draf pesanan',
    ...errorToastOptions(error),
  });
}
```

### Menyuntikkan layanan pada pengujian unit dan komponen

Karena kontainer menolak pendaftaran ganda untuk token yang sama, suntikkan test double pada tahap perakitan dalam tiga tingkatan (panduan lengkap di [Pengujian](../testing.md)):

- **Pengujian unit layanan murni**: lewati kontainer dan kirim fake minimal langsung ke `new OrderDraftService(fakeApi)` untuk menguji transisi state, pembatalan, dan penanganan galat.
- **Pengujian integrasi komponen dan kontainer (disarankan)**: gunakan `renderWithApp()` dan `answerApi()` dari `@nocobase/app-testing/client`. Fungsi ini otomatis menjalankan `ClientApplication` pengujian lengkap dengan `<MemoryRouter>`, `<AppClientProviders>`, `TestToaster` (dapat diperiksa lewat `view.toasts()`), dan `app.shutdown()` otomatis saat tes selesai; gunakan callback `services` untuk mendaftarkan layanan atau penggantinya saat startup:

```tsx
// tests/client/draft-orders-badge.test.tsx
import { apiClientToken } from '@nocobase/app-client';
import { answerApi, renderWithApp } from '@nocobase/app-testing/client';
import { screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import { DraftOrdersBadge } from '../../client/components/draft-orders-badge.js';
import {
  OrderDraftService,
  orderDraftServiceToken,
} from '../../client/services/order-draft-service.js';

describe('DraftOrdersBadge', () => {
  it('renders draft order count from client service', async () => {
    await renderWithApp(<DraftOrdersBadge />, {
      services: (app) => {
        app.container.singleton(
          orderDraftServiceToken,
          (resolver) =>
            new OrderDraftService(resolver.resolve(apiClientToken)),
        );
      },
      fetch: answerApi((call) => {
        if (call.method === 'GET' && call.path === 'orders/draft-summary') {
          return { data: { count: 3 } };
        }
        throw new Error(`Unexpected request: ${call.method} ${call.path}`);
      }),
    });

    expect(await screen.findByText('3')).toBeVisible();
  });
});
```

- **Pengujian perakitan runtime kustom**: hanya ketika menguji `client/runtime.ts` penuh atau `createRenderConfig` kustom, jalankan `resolveAppRuntime()` -> `createApp()` -> `await app.start()` secara manual, bungkus `<AppClientProviders app={app}>` di dalam `<MemoryRouter>` (`<AppClientRoot>` sudah menyertakan `<BrowserRouter>`), dan panggil `await app.shutdown()` saat pembersihan.

## Dokumentasi terkait

- Mesin status kontainer, identitas token, dan test double: [Container dependency injection](../../framework/dependency-injection.md)
- Penghalang fase `ServiceProvider` dan urutan startup tiga runtime: [Siklus hidup startup](../../framework/startup-lifecycle.md)
- Indeks lengkap token framework dan plugin resmi: [Service token](../../reference/service-tokens.md)
- Registrasi layanan sisi server dan penggunaan ulang multi-entry: [Server › Layanan dan container](../server/services-and-container.md)
- Wrapper React Context global dan aturan lapisan: [Komponen frontend › React Provider global](components.md#react-provider-global), [Perakitan plugin](../../framework/plugin-assembly.md)
- Konfigurasi browser dua kanal, permintaan API, dan pengujian frontend: [Klien › Konfigurasi](configuration.md), [Permintaan API](api-requests.md), [Pengujian](../testing.md)
