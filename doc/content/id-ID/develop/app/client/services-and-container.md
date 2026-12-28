---
title: Layanan dan kontainer
metaDescription: "Daftarkan dan resolve token layanan klien di NocoBase 3, implementasikan kelas ServiceProvider, berlangganan ke state bersama, bedakan app.config.get dari app.config.public.get, serta pahami siklus hidup startup lima tahap dan React Provider tiga lapis."
---

Layanan klien berbagi operasi bisnis, state lintas tampilan, atau sumber daya cakupan aplikasi di berbagai halaman dan komponen tanpa mengikatnya ke pohon React. Kelas `ServiceProvider` mendaftarkan layanan ke dalam kontainer injeksi dependensi `ClientApplication`, sementara komponen React me-resolve layanan tersebut melalui hook.

Untuk konsep kontainer dan siklus hidup tingkat framework, lihat [Injeksi dependensi dan kontainer layanan](../../framework/dependency-injection.md) dan [Startup dan siklus hidup](../../framework/startup-lifecycle.md).

## Kapan menggunakan layanan dan token bawaan

Ekstrak logika ke dalam layanan klien alih-alih state komponen lokal atau React context ad-hoc ketika:

- Beberapa halaman berbagi state, cache, atau langganan (misalnya status koneksi realtime, snapshot otorisasi, atau pengendali toast global).
- Logika membutuhkan `apiClientToken`, `realtimeClientToken`, atau layanan plugin saat startup serta pembersihan deterministik saat rollback atau pembongkaran pengujian.
- Baik komponen React maupun hook `ServiceProvider` dari plugin lain perlu mengonsumsi modul yang sama.

Token klien inti dan templat bawaan yang terdaftar otomatis saat startup:

| Token layanan | Paket sumber | Didaftarkan oleh | Tanggung jawab |
| --- | --- | --- | --- |
| `apiClientToken` | `@nocobase/app-client` | `CoreClientServiceProvider` | Singleton klien HTTP dan Repository; menyertakan `Accept-Language` secara otomatis |
| `realtimeClientToken` | `@nocobase/app-client` | `CoreClientServiceProvider` | Singleton klien realtime WebSocket lazy; ditutup otomatis saat `shutdown()` |
| `toasterToken` | `@nocobase/app-client` | `DefaultClientServiceProvider` templat | Pengendali toast global (`show` / `close`) |
| `authenticationClientToken` | `@nocobase/app-plugin-authentication/client` | Plugin klien autentikasi | Singleton klien browser Better Auth |
| `authorizationClientToken` | `@nocobase/app-plugin-authorization/client` | Plugin klien otorisasi | Klien snapshot izin frontend dan invalidasi realtime |

## Menulis dan mendaftarkan layanan klien

### Mendefinisikan token dan mengimplementasikan ServiceProvider

Buat token identitas objek beku dengan `createServiceToken<T>(name)` dari `@nocobase/service-provider` (memanggilnya dua kali dengan nama yang sama menghasilkan dua token berbeda, jadi selalu ekspor dan gunakan ulang satu token).

Di `ClientApplication`, konstruktor provider juga menerima argumen kedua opsional `context` (`{ packageName, source, options }`) untuk membaca opsi plugin:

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

  public constructor(private readonly api: ApiClient) {}

  public getSnapshot = (): OrderDraftSnapshot => this.snapshot;

  public subscribe = (listener: () => void): (() => void) => {
    this.listeners.add(listener);
    return () => {
      this.listeners.delete(listener);
    };
  };

  public async refreshCount(signal?: AbortSignal): Promise<void> {
    this.update({ ...this.snapshot, syncing: true });
    try {
      const count = await this.api.repository('orders').count({
        filter: { status: 'draft' },
        signal,
      });
      this.update({ count, syncing: false });
    } catch (error) {
      this.update({ ...this.snapshot, syncing: false });
      throw error;
    }
  }

  public dispose(): void {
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

Daftarkan layanan tersebut di `client/service-provider.ts` (atau daftarkan provider tambahan di `client/runtime.ts`):

```ts
// client/service-provider.ts
import {
  apiClientToken,
  type ClientApplication,
} from '@nocobase/app-client';
import type { ClientServiceProviderContext } from '@nocobase/app-client/plugins';
import { ServiceProvider } from '@nocobase/service-provider';
import {
  OrderDraftService,
  orderDraftServiceToken,
} from './services/order-draft-service.js';

export class OrdersClientServiceProvider extends ServiceProvider<ClientApplication> {
  public readonly name = 'app/orders-client';

  public constructor(
    app: ClientApplication,
    private readonly context?: ClientServiceProviderContext,
  ) {
    super(app);
  }

  public override register(): void {
    this.app.container.singleton(orderDraftServiceToken, (resolver) => {
      return new OrderDraftService(resolver.resolve(apiClientToken));
    });
  }

  public override shutdown(): void {
    // Selalu gunakan resolveIfCreated agar shutdown tidak menginstansiasi singleton yang belum pernah dipakai
    this.app.container.resolveIfCreated(orderDraftServiceToken)?.dispose();
  }
}
```

### singleton, instance, dan batasan kontainer

Kontainer klien menegakkan invarian yang ketat:

- **`singleton(token, factory)`**: diinstansiasi secara lazy pada pemanggilan `resolve(token)` pertama, men-cache baik instans hasil resolusi maupun kegagalan factory (`state: 'failed'`), serta mendeteksi dependensi melingkar (`A -> B -> A`).
- **`instance(token, value)`**: mengikat objek yang sudah ada secara langsung (dipakai templat bawaan untuk `toasterToken`).
- **Tidak boleh ada token atau nama provider duplikat**: mendaftarkan `ServiceToken` yang sama dua kali atau mendaftarkan dua provider dengan `name` sama akan melempar galat saat startup.
- **`app.services` baca-saja**: prioritaskan meneruskan `ServiceResolver` (`has`, `resolve`, `resolveIfCreated`) ketika konsumen hanya perlu membaca layanan.

## Menggunakan layanan di komponen dan pengujian

### Menggunakan useService, useClientApplication, dan langganan state

`@nocobase/app-client` mengekspor empat hook kontainer:

- `useService(token)`: me-resolve token dari `ClientApplication` yang aktif; melempar galat di luar `AppClientRoot` / `AppClientProviders`.
- `useClientApplication()`: mengembalikan `ClientApplication` yang aktif (`app.config`, `app.runtime`, `app.services`).
- `useApiClient()`: pintasan untuk me-resolve `apiClientToken`.
- `useToaster()`: me-resolve `toasterToken`, dengan fallback aman ke pencatatan konsol di luar aplikasi atau sebelum pendaftaran alih-alih melempar galat.

Langganan komponen ke state layanan yang dapat berubah menggunakan `useSyncExternalStore` dari React:

```tsx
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

### Pembatalan permintaan dan pengujian unit AppClientProviders

- **Batalkan saat unmount**: terima `AbortSignal` opsional pada metode layanan asinkron dan batalkan dari fungsi pembersihan komponen. Untuk formulir tulis yang dikirimkan pengguna, kombinasikan pemanggilan layanan dengan `useSubmission` di [Permintaan API](api-requests.md) guna menegakkan kunci idempotensi dan mencegah pengiriman ganda.
- **Pemasangan pada pengujian unit**: titik masuk browser merender `<AppClientRoot app={app} />` (yang mengelola `<BrowserRouter basename>`). Pada pengujian Vitest / Testing Library, bungkus `<AppClientProviders app={app}>` dengan `<MemoryRouter>` Anda sendiri dan panggil `await app.shutdown()` di dalam `afterEach`.

## Konfigurasi klien dan konfigurasi publik yang dipublikasikan server

Kode browser mengakses dua namespace konfigurasi yang terpisah secara ketat melalui `app.config`: `app.config.get(path)` membaca nilai default `client/config/index.ts` yang digabungkan di bawah override `client.*` dari server, sedangkan `app.config.public.get(path)` membaca nilai baca-saja yang dipublikasikan secara eksplisit melalui daftar izin `public` server (mencampur keduanya melempar galat atau memunculkan peringatan saat pengembangan).

Untuk tata letak direktori `client/config/`, mendeklarasikan bagian klien kustom, penjaga dua kanal, dan augmentasi modul `PublicAppConfig`, lihat [Klien > Konfigurasi](configuration.md).

## Siklus hidup startup dan lapisan React Provider

### Urutan startup lima tahap dan waktu shutdown

Titik masuk browser (`client/index.tsx`) menjalankan `resolveAppRuntime(appRuntime)` -> `createApp(runtime)` -> `await app.start()` -> `root.render(<AppClientRoot app={app} />)`, serta merender `<AppStartupError>` dan melakukan pembersihan bila gagal.

Provider didaftarkan dalam urutan tetap: `CoreClientServiceProvider` (pertama) -> `client/service-provider.ts` milik aplikasi -> `serviceProviders` plugin sesuai urutan `client/plugins.ts`. `app.start()` berjalan dalam urutan pasti:

1. `register()` (pendaftaran token secara sinkron)
2. `await boot()` (inisialisasi asinkron dan pengkabelan lintas plugin)
3. Membekukan `renderConfig` (`createRenderConfig(this)`) dan menjalankan `await runtime.validate?.(this)`
4. `await start()` (menjalankan listener runtime, seperti `CoreClientServiceProvider` yang menyinkronkan lokal dokumen)
5. `await ready()` (pekerjaan kesiapan akhir; memindahkan status ke `'started'`; membaca `app.renderConfig` sebelum tahap ini melempar galat)

Setiap kegagalan memindahkan status ke `'failed'` dan menjalankan `shutdown()` dalam urutan terbalik di seluruh provider yang sudah diinisialisasi (melewati `'new'` dan `'shutdown'`, serta menggabungkan banyak galat ke dalam `AggregateError`). Perhatikan bahwa **menutup tab browser tidak memanggil `app.shutdown()`**; `shutdown()` berjalan pada rollback startup, pembongkaran pengujian, dan unmount tersemat.

### React Provider tiga lapis dan penempatan QueryClient

`<AppClientProviders>` memasang provider dengan urutan tetap dari luar ke dalam:

1. `<ClientApplicationContext.Provider>` dan `<NavigationGuardProvider>`
2. Provider luar tetap bawaan templat (`AppI18nProvider`, `AppSidebarPreferenceProvider`)
3. `reactProviders` yang diurutkan menurut lapisan:
   - **Lapisan `'root'`**: hanya untuk `client/react-providers.ts` aplikasi (misalnya `theme`)
   - **Lapisan `'application'`**: hanya untuk `client/react-providers.ts` aplikasi (lapisan default, misalnya `toaster`)
   - **Lapisan `'extension'`**: hanya untuk plugin klien (misalnya `authentication` -> `authorization`)
4. **`<RoutesQueryClientProvider>` (paling dalam)** yang membungkus `<AppRouter>`

Tiga aturan keras mengatur `reactProviders`:

- **Kepemilikan lapisan yang ketat**: mendeklarasikan `layer: 'extension'` di kode aplikasi atau `layer: 'root' | 'application'` di plugin akan melempar galat saat startup.
- **Pengurutan topologis dalam satu lapisan**: `before` dan `after` mewajibkan ID berkualifikasi paket (`<packageName>:<name>`), tidak dapat merujuk ke provider di lapisan lain, dan menolak siklus.
- **`QueryClient` paling dalam**: karena `<RoutesQueryClientProvider>` membungkus rute di dalam semua `reactProviders`, **React Provider tidak dapat membaca cache TanStack Query milik rute**. Bagikan state lintas rute melalui layanan klien atau komponen yang dipasang di dalam rute.

## Dokumentasi terkait

- Kontainer injeksi dependensi dan siklus hidup `ServiceProvider` di sisi server: [Server › Layanan dan container](../server/services-and-container.md)
- Deklarasikan halaman aplikasi, rute bersarang, dan menu navigasi: [Halaman dan menu](pages-and-menus.md)
- Mesin status kontainer, identitas token, dan penghalang fase startup: [Container dependency injection](../../framework/dependency-injection.md), [Siklus hidup startup](../../framework/startup-lifecycle.md)
- Indeks service token bawaan untuk klien dan server: [Service token](../../reference/service-tokens.md)
