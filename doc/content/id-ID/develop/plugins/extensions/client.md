---
title: Ekstensi Client
metaDescription: "Bangun plugin client NocoBase 3 berbasis defineClientPlugin, mencakup rute bisnis/pengaturan, sidebar workspace, aksi header, item menu pengguna, ekstensi tata letak, penggantian komponen rute, provider client, dan halaman yang dapat di-eject."
---

Plugin mengekspos kapabilitas browser-nya melalui `./client` menggunakan **`defineClientPlugin()`**, yang mengembalikan factory untuk dipanggil oleh aplikasi host di `client/plugins.ts`. Konsep inti routing, komponen, dan container dibahas di [Halaman dan menu](../../app/client/pages-and-menus.md) serta [Layanan dan container Client](../../app/client/services-and-container.md); panduan ini berfokus pada **setiap slot `defineClientPlugin()` dan batas lintas paket khusus plugin**.

## Ringkasan `defineClientPlugin` dan slot kontribusi

Berbeda dari `defineServerPlugin()`, `defineClientPlugin<TOptions>()` mengembalikan **factory pendaftaran** `AppClientPluginFactory<TOptions>`. Hampir setiap slot menerima nilai statis atau resolver `(options) => ...`:

```ts
// client/plugin.ts
import {
  defineClientPlugin,
  type AppClientPluginFactory,
} from '@nocobase/app-client/plugins';

import headerActions from './header-actions.js';
import locales from './locales/index.js';
import serviceProviders from './providers/index.js';
import reactProviders from './react-providers/index.js';
import routes from './routes.js';

export interface HelpCenterOptions {
  readonly enabled?: boolean;
}

const helpCenter: AppClientPluginFactory<HelpCenterOptions> =
  defineClientPlugin<HelpCenterOptions>({
    packageName: '@nocobase/app-plugin-help-center',
    serviceProviders,
    reactProviders,
    routes: (options) =>
      options.enabled === false ? routes.map((r) => ({ ...r, disabled: true })) : routes,
    locales,
    headerActions,
  });

export default helpCenter;
```

| Field | Menerima `(options) =>` | Kegunaan |
| --- | --- | --- |
| `packageName` | Tidak | Nama paket berscope yang cocok dengan `package.json#name`; menetapkan namespace i18n default dan ID rute global (`<packageName>:<name>`) |
| `routes` | Ya | Kontribusi rute dari `defineAppRoutes()`, `defineSystemSettingsRoutes()`, dan `definePersonalSettingsRoutes()` |
| `serviceProviders` | Ya | Konstruktor `ServiceProvider` Client yang menerima `(app, { packageName, source, options })` |
| `reactProviders` | Ya | React Provider lapisan `root` atau `application` dengan pengurutan opsional `before` / `after` |
| `locales` | Tidak | Manifest client lazy 12-locale; lihat [Ekstensi internasionalisasi](i18n.md) |
| `headerActions` | Ya | Tombol aksi di area header kanan atas di sebelah kiri menu akun |
| `userMenuItems` | Ya | Entri di dalam dropdown akun yang sedang masuk (dengan `overlay` terpisah opsional) |
| `layoutExtensions` | Ya | Pembungkus shell saat masuk (`provider`) dan panel samping kanan (`aside`), misalnya panel asisten persisten |
| `routeComponentOverrides` | Ya | Mengganti komponen rute yang sudah ada sambil mempertahankan path, autentikasi, otorisasi, menu, dan rute turunannya |

> [!NOTE]
> Tidak ada kontribusi `config` client pada `defineClientPlugin()`: default UI aplikasi berada di `client/config/` milik host, dan pengaturan yang dipublikasikan server dibaca melalui `app.config.public.get()` (lihat [Ekstensi konfigurasi](configuration.md)). Apa pun yang didaftarkan secara statis saat startup (provider, aksi header, ekstensi tata letak) dimuat di setiap halaman—jaga pembungkus tetap ringan dan lakukan lazy-load pada UI berat menggunakan `React.lazy()`.

## Kontribusi rute: bisnis, pengaturan sistem, dan pengaturan pribadi

### Tiga area rute dan flag `disabled`

`client/routes.ts` dapat mengekspor array yang menggabungkan ketiga area berikut:

| Helper | Prefiks mount | Akses default dan kasus penggunaan |
| --- | --- | --- |
| `defineAppRoutes(routes, options?)` | Root aplikasi | Halaman bisnis dan workspace; deklarasikan `auth` dan `authz` secara eksplisit (misalnya `pageAccess('orders')`) |
| `defineSystemSettingsRoutes(routes, options?)` | `/settings` | Pengaturan admin; tetapkan `parent: SYSTEM_SETTINGS_CATEGORIES.<cat>` (`account`, `ai`, `messages`, `automation`, `data`, `application`, `system`, `other`); mengosongkan `authz` membatasi akses hanya untuk admin tanpa batas |
| `definePersonalSettingsRoutes(routes, options?)` | `/me` | Halaman layanan mandiri pengguna (preferensi, kunci pribadi); tetapkan `parent: PERSONAL_SETTINGS_CATEGORIES.<cat>` (`account` atau `integrations`); default untuk semua pengguna yang sudah masuk |

Ketika opsi plugin mematikan halaman bawaan (seperti `agents({ chatRoutes: false })`), kirimkan `{ disabled: true }` alih-alih menghilangkan kontribusi tersebut—cara ini membebaskan path untuk aplikasi sambil memungkinkan override, aksi header, dan item menu pengguna yang menargetkan ID rute tersebut dilewati secara bersih tanpa melempar galat.

```ts
import {
  defineAppRoutes,
  defineSystemSettingsRoutes,
  pageAccess,
  SYSTEM_SETTINGS_CATEGORIES,
  type AppClientRouteContribution,
} from '@nocobase/app-client/plugins';

export function buildRoutes(enablePages = true): readonly AppClientRouteContribution[] {
  return [
    defineAppRoutes(
      [
        {
          name: 'help',
          path: '/help',
          auth: 'required',
          authz: pageAccess('help'),
          navigation: { title: 'navigation.help', order: 100 },
          breadcrumb: { title: 'navigation.help' },
          componentLoader: () => import('./pages/help/index.js'),
        },
      ],
      { disabled: !enablePages },
    ),
    defineSystemSettingsRoutes([
      {
        parent: SYSTEM_SETTINGS_CATEGORIES.application,
        name: 'helpSettings',
        path: '/help', // Diselesaikan menjadi /settings/help
        authz: pageAccess('settings.help'),
        navigation: { title: 'settings.title', order: 100 },
        breadcrumb: { title: 'settings.title' },
        componentLoader: () => import('./pages/help/settings.js'),
      },
    ]),
  ];
}
```

### Pemasangan lintas paket, sidebar workspace, dan lencana (badge)

- **Pemasangan lintas paket (`parent`)**: entri root di `defineAppRoutes()` dapat menentukan `parent: '<packageName>:<groupName>'` untuk menempel di bawah grup navigasi atau rute tata letak milik plugin lain; path diselesaikan relatif terhadap target sementara terjemahan tetap berada di namespace plugin pengontribusi. Tetapkan `navigation.visibility: 'optional'` untuk entri yang tetap tersembunyi sampai host menempatkannya secara eksplisit di `client/config/app-menu.ts` atau `settings-menu.ts`.
- **Sidebar workspace (`route.sidebar`)**: hanya diizinkan pada rute bershell dengan `auth: 'required'` di dalam `defineAppRoutes()` (tidak boleh bersarang atau digunakan di halaman pengaturan). Mendukung `primaryAction`, `footerItems`, dan `contentLoader` lazy untuk navigasi berbasis data; di dalam halaman, panggil `useRouteSidebarActive()` untuk menyediakan fallback saat shell kustom menonaktifkan sidebar.
- **Lencana navigasi (`navigation.badge`)**: menerima React Hook yang mengembalikan `{ count, tone?: 'default' | 'attention' }` atau `undefined` (`0` menyembunyikan lencana). Baca dari cache query yang diinvalidasi oleh topik realtime atau mutasi alih-alih memicu panggilan jaringan setiap kali render.

## Aksi header, item menu pengguna, dan ekstensi tata letak

### `headerActions` dan `userMenuItems`

Setiap `name` harus unik secara global di seluruh aplikasi dan semua plugin karena host menyembunyikan atau mengganti entri berdasarkan `name`:

```ts
import {
  defineHeaderActions,
  defineUserMenuItems,
} from '@nocobase/app-client/plugins';

export const headerActions = defineHeaderActions([
  {
    name: 'notificationsInbox',
    order: 20,
    placement: 'beforeAccount', // Menjaga aksi tetap di sebelah menu akun bahkan pada layar seluler
    auth: 'required',           // Default 'required'; set 'optional' untuk header saat belum masuk
    routeId: '@nocobase/app-plugin-notification:inbox', // Otomatis disembunyikan jika rute dikecualikan atau tidak diizinkan
    component: InboxButton,
  },
]);

export const userMenuItems = defineUserMenuItems([
  {
    name: 'switchWorkspace',
    order: 50,
    component: SwitchWorkspaceMenuItem,
    // Dipasang di luar dropdown agar dialog tetap bertahan saat menu ditutup
    overlay: SwitchWorkspaceDialog,
  },
]);
```

Saat menautkan ke halaman milik plugin opsional lain, hilangkan `routeId` dan lindungi perenderan di dalam komponen dengan `useHasRoute('<packageName>:<routeName>')`.

### `layoutExtensions` dan `routeComponentOverrides`

- **`layoutExtensions`**: membungkus shell pengguna yang sudah masuk dengan `provider` bersama dan/atau merender panel `aside` persisten di samping konten utama (seperti laci asisten AI), diidentifikasi oleh `name` yang unik.
- **`routeComponentOverrides`**: memungkinkan plugin ekstensi atau komersial menukar komponen rute yang ada sambil mempertahankan path, autentikasi, izin, dan rute turunannya. Selalu kirimkan **`presentation: 'inherit'`** saat ingin mempertahankan presentasi wadah rute asli (dialog, drawer, halaman turunan)—menghilangkan `presentation` tidak mewariskannya secara otomatis:

```ts
routeComponentOverrides: () => [
  {
    routeId: '@nocobase/app-plugin-approvals:center',
    componentLoader: () => import('./pages/pro-center.js'),
    presentation: 'inherit',
  },
],
```

## ServiceProvider Client, React Provider, dan ekspor komponen

### Menggerakkan layanan dan React Context dengan `options`

- **`ServiceProvider` Client**: tanda tangan konstruktornya adalah `constructor(app: ClientApplication, context: ClientServiceProviderContext<TOptions>)`, sehingga memberikan akses ke `context.options` di seluruh `register()`, `boot()`, dan `shutdown()`.
- **`reactProviders`**: deklarasikan `name`, `component`, `layer` (`'root'` atau `'application'`), serta pengurutan opsional `before` / `after`. Mutasi layanan tidak merender ulang React secara otomatis; jembatani pembaruan melalui langganan (subscription) atau Context.

### Kepemilikan komponen UI plugin dan halaman yang dapat di-eject

- **Kepemilikan komponen dan `#imports`**: primitif shadcn / UI Library NocoBase yang dipasang ke dalam plugin adalah milik plugin tersebut di bawah `client/components/`, diselesaikan melalui `package.json#imports` dan `publishConfig.imports` (`#components/*`, `#hooks/*`, `#lib/*`). Pertahankan impor nilai client saat runtime (`react`, `react-router`, `@base-ui/react`, `cn`, `lucide-react`) di `peerDependencies`. Paket khusus komponen dapat mengekspor subpath publik tanpa entri plugin `./client`, meskipun terjemahan milik plugin tetap memerlukan pendaftaran entri locale.
- **Halaman yang dapat di-eject (`nocobase.ejectable.client`)**: halaman yang didaftarkan untuk `nocobase plugin eject` wajib berupa modul komposisi murni, tidak mengandung impor relatif (`./` atau `../`), dan memanggil `useTranslation('<packageName>')` secara eksplisit setiap kali halaman itu sendiri merender teks terjemahan (lihat [Kustomisasi kode sumber](../delivery/source-customization.md)).

## Verifikasi dan pengujian

Gunakan `@nocobase/app-testing/client` (`renderWithApp`, `answerApi`) untuk memverifikasi pendaftaran plugin nyata, navigasi rute, penyembunyian berdasarkan izin, serta pergantian locale (lihat [Pengujian plugin](../delivery/testing.md)):

```bash
pnpm --filter @nocobase/app-plugin-help-center check
```

## Dokumentasi terkait

- Panduan client inti: [Halaman dan menu](../../app/client/pages-and-menus.md), [Klien › Layanan dan kontainer](../../app/client/services-and-container.md), [Komponen frontend](../../app/client/components.md)
- Ekstensi plugin pendamping: [Ekstensi Server](server.md), [Ekstensi konfigurasi](configuration.md), [Ekstensi internasionalisasi](i18n.md)
- Halaman yang dapat di-eject dan tata letak: [Kustomisasi kode sumber](../delivery/source-customization.md), [Struktur plugin](../start/plugin-structure.md)
