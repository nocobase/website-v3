---
title: Halaman dan menu
metaDescription: "Deklarasikan rute klien NocoBase 3 dengan defineAppRoutes, rute pengaturan sistem dan pribadi, defaultChild, overlay rute dengan DiscardScope otomatis, sidebar ruang kerja, menu deklaratif, mode dialog Personal Settings, dan override eject plugin."
---

NocoBase 3 menggunakan definisi rute deklaratif untuk mendeskripsikan URL, loader halaman lazy, host presentasi, aturan autentikasi dan otorisasi, sidebar ruang kerja, serta breadcrumb, sekaligus memisahkan pengelompokan dan pengurutan menu dalam berkas konfigurasi khusus.

## Pendaftaran rute dan tiga area antarmuka

### defineAppRoutes, pengaturan sistem, dan pengaturan pribadi

`@nocobase/app-client/plugins` (dan `@nocobase/app-client`) mengekspor tiga helper khusus untuk masing-masing area antarmuka:

| Helper | Awalan mount | Area dan kategori bawaan |
| --- | --- | --- |
| `defineAppRoutes(routes, options?)` | `/` | Rute ruang kerja utama; `options` menerima `{ layout?: 'none' | 'fullWidth'; disabled?: boolean }` |
| `defineSystemSettingsRoutes(routes, options?)` | `/settings` (`SYSTEM_SETTINGS_ROUTE_PATH`) | Pengaturan sistem; `SYSTEM_SETTINGS_CATEGORIES` (`account`, submenu `ai` secara default, `messages`, `automation`, `data`, `application`, `system`, fallback `other`) |
| `definePersonalSettingsRoutes(routes, options?)` | `/me` (`PERSONAL_SETTINGS_ROUTE_PATH`) | Pengaturan pribadi; `PERSONAL_SETTINGS_CATEGORIES` (fallback `account`, `integrations`; alias lama `preferences`/`messages`/`other` dipetakan ke `account`) |

Deklarasikan rute aplikasi di `client/routes.ts` dan hubungkan di `client/runtime.ts`:

```ts
// client/routes.ts
import {
  actionAccess,
  defineAppRoutes,
  pageAccess,
} from '@nocobase/app-client/plugins';

export default defineAppRoutes([
  {
    name: 'orders',
    path: '/orders',
    componentLoader: () => import('./pages/orders/list.js'),
    auth: 'required',
    authz: pageAccess('orders'),
    navigation: { title: 'nav.orders', icon: 'shopping-bag', order: 10 },
    children: [
      {
        name: 'orders.new',
        path: 'new',
        componentLoader: () => import('./pages/orders/create-dialog.js'),
        authz: actionAccess('orders', 'create'),
        presentation: { kind: 'dialog', title: 'orders.newTitle' },
      },
      {
        name: 'orders.detail',
        path: ':id',
        componentLoader: () => import('./pages/orders/detail.js'),
        presentation: { kind: 'child-page' },
      },
    ],
  },
]);
```

### Rute turunan default dan pengecualian runtime

- **`defaultChild` bawaan**: halaman atau grup pemilik path yang memiliki turunan dapat menetapkan `defaultChild: '<childName>'`. Validasi startup memastikan targetnya adalah halaman turunan dengan path statis dan otomatis memasang `<Route index element={<Navigate replace to={route.defaultChild.path} />} />` tanpa kode `matchPath` / `<Navigate>` manual.
- **Menonaktifkan dan mengecualikan rute**: kontribusi rute individual menerima `{ disabled: true }`; runtime host juga dapat menonaktifkan seluruh area atau ID tertentu di `client/runtime.ts` melalui `defineAppRuntime({ excludedRouteIds, systemSettingsRoutes: false, personalSettingsRoutes: false })`.
- **Catatan `client.systemSettings.enabled`**: menetapkan `client.systemSettings.enabled: false` di `config.yaml` statis akan melepas mount `/settings` di `AppRouter`, tetapi `server/config/client.ts` tidak menandainya sebagai `writable`, sehingga nilainya tidak dapat diubah melalui `nocobase config set`.

## Parameter path, penumpukan rute, dan presentasi

### Path statis, parameter dinamis, dan state query

- Segmen statis (`orders/new`) dan parameter dinamis (`orders/:id`) dapat berdampingan dengan rapi; path kanonis duplikat atau nama parameter yang bentrok pada tingkat yang sama (`:id` vs `:orderId`) akan gagal pada validasi startup.
- Simpan filter daftar, pengurutan, dan paginasi di parameter pencarian URL menggunakan `useListLocation` dan `useTableUrlState` di [Permintaan API](api-requests.md). Periksa apakah rute target opsional sudah terdaftar dengan `useHasRoute(routeId)`.

### Halaman turunan, dialog rute, dan drawer rute

Rute turunan mendeklarasikan cara tampilannya di atas induk melalui `presentation` (`AppClientRoutePresentation`):

| `presentation.kind` | Perilaku dan komponen shell |
| --- | --- |
| `'content'` | Dirender sebaris (inline) di dalam `<Outlet />` milik induk |
| `'child-page'` | Menutupi area konten utama induk sambil mempertahankan state induk; bungkus turunan dengan `<RouteChildPage>` (`#components/route-child-page`) |
| `'dialog'` | Membuka dialog modal di atas induk (wajib menyertakan `presentation.title`, opsional `namespace`); bungkus turunan dengan `<RouteDialog>` (`#components/route-overlay`) |
| `'drawer'` | Membuka drawer samping di atas induk (wajib menyertakan `presentation.title`, opsional `namespace`); bungkus turunan dengan `<RouteDrawer>` |

`@nocobase/app-client/route-containers` berbagi `RouteOverlayContext`, `RouteOverlayHostContext`, dan `RouteChildPageHostContext` sehingga overlay plugin dan aplikasi menggunakan satu panel host yang sama.

### Kembali ke induk, DiscardScope otomatis, dan penjaga navigasi

- **Kembali dengan filter tetap terjaga**: gunakan `<BackButton>` (`#components/back-button`) atau `useAncestorSearch(pathname, publicKeys)` untuk kembali ke daftar induk tanpa menghilangkan parameter pencariannya.
- **Penjaga perubahan yang belum disimpan secara otomatis (`DiscardScope`)**: `<RouteDialog>`, `<RouteDrawer>`, dan `<RouteChildPage>` **secara otomatis membungkus children di dalam `DiscardScope`**. Teruskan `values` dan `savedValues` ke `<FeedbackForm>` (`#components/feedback-form`), atau teruskan prop opsional `dirty` pada overlay, agar konfirmasi pembuangan perubahan bekerja konsisten saat klik backdrop, menekan `Esc`, tombol kembali browser, maupun perpindahan rute. **Jangan menambahkan `AlertDialog` dan `useNavigationGuard` manual kedua di dalam `RouteDialog`.**
- **Tanda tangan guard kustom**: untuk pemeriksaan keluar non-formulir, teruskan `(attempt: NavigationAttempt) => boolean | Promise<boolean>` ke `useNavigationGuard`, dengan `attempt` berisi `{ action: 'push' | 'replace' | 'pop'; destination?: Partial<Path> }`. Perubahan kedalaman overlay pada URL yang sama yang dipicu oleh `useOverlayBackDismiss` di seluler secara otomatis melewati penjaga halaman.

## Autentikasi, izin, dan batasan tata letak

### Pengalihan autentikasi, pewarisan authz, dan nilai default pengaturan pribadi

- **Pengalihan pasca-login otomatis**: `auth` menerima `'required'` (default), `'guest'`, atau `'optional'`. Kunjungan tanpa autentikasi ke rute `auth: 'required'` akan dialihkan ke `/login?redirect=<encodedPath>`, dan `GuestAuthentication` mengembalikan pengguna ke path dalam aplikasi yang telah divalidasi tersebut setelah masuk.
- **Pemeriksaan `authz` dan array OR**: menerima `'skip'`, `'unrestricted'`, satu pemeriksaan (`pageAccess`, `actionAccess`), atau array pemeriksaan tidak kosong (semantik OR). Rute turunan mewarisi `authz` leluhur terdekat jika tidak diisi.
- **Nilai default tingkat atas**:
  - Halaman tingkat atas dengan `auth: 'required'` di `defineAppRoutes` dan `defineSystemSettingsRoutes` memakai default `'unrestricted'` bila `authz` tidak diisi (serta mencatat peringatan di mode pengembangan).
  - **Pengecualian `definePersonalSettingsRoutes`**: mengosongkan `authz` pada halaman pengaturan pribadi dengan `auth: 'required'` memakai default **`'skip'`** agar setiap pengguna yang sudah masuk dapat mengelola akunnya sendiri.
  - Rute `auth: 'guest'` dan `'optional'` memakai default `'skip'`.

### Aturan tata letak, penyimpanan draf saat pemeriksaan ulang izin, dan percobaan ulang pemuatan

- **Matriks `layout`**: menerima `'fullWidth'` atau `'none'` dan mewajibkan `auth: 'required'`. `defineSystemSettingsRoutes()` **hanya mengizinkan `'fullWidth'`**; `definePersonalSettingsRoutes()` **melarang `layout`**; rute turunan tidak boleh menimpa `layout` halaman leluhurnya.
- **Pemeriksaan ulang izin yang mempertahankan draf**: saat invalidasi izin secara langsung memicu pemeriksaan ulang pada halaman yang sudah terpasang, `ClientRoute` menyembunyikan pohon komponen di dalam React 19 `<Activity mode="hidden">` sambil memblokir navigasi melalui `useNavigationGuard` dan `beforeunload`. Jika akses tetap diizinkan, draf yang belum disimpan tetap utuh; jika dicabut, halaman dilepas dan beralih ke tampilan akses ditolak.
- **Pemulihan kegagalan chunk dua tahap**: kegagalan impor lazy mula-mula menampilkan tombol **Retry**, lalu menambahkan aksi **Reload page** jika percobaan ulang masih gagal (untuk mengatasi kegagalan module-map browser yang kedaluwarsa).

## Penyusunan menu, sidebar ruang kerja, dan ekstensi header

### Menu aplikasi dan pengaturan secara deklaratif

Tata letak menu berada di `client/config/` menggunakan primitif dari `@nocobase/app-client/menu` (`item`, `submenu`, `group`, `divider`, `hide`, `remaining`):

- `client/config/app-menu.ts`: navigasi utama (`appMenu`) dan sidebar per ruang kerja (`sidebarMenus`).
- `client/config/settings-menu.ts`: pengaturan sistem (`systemSettingsMenu`, menggantikan `defineSettingsCategories()` yang sudah usang) dan pengaturan pribadi (`personalSettingsMenu`).
- `client/config/header-menu.ts`: aksi header (`headerActionsMenu`) dan menu pengguna (`userMenu`).

Keenam ekspor konfigurasi tersebut menerima baik **array entri statis** maupun **fungsi builder `(context) => entries`**. Status lipatan (fold) tetap tersimpan meskipun drawer seluler dilepas melalui `useMenuFolds` / `useSettingsFolds`, dan secara otomatis membuka leluhur dari item yang aktif.

### Sidebar ruang kerja dan aksi utama

Di dalam `defineAppRoutes()`, **baik halaman maupun grup murni dapat mendeklarasikan `sidebar`** (memerlukan `auth: 'required'`, `layout !== 'none'`, dan tidak ada `sidebar` pada leluhur):

```ts
{
  name: 'approvals',
  path: '/approvals',
  auth: 'required',
  navigation: { title: 'nav.approvals', icon: 'stamp' },
  sidebar: {
    backLabel: 'nav.backToWorkspace',
    primaryAction: {
      title: 'approvals.initiate',
      icon: 'plus',
      // Gunakan routeId (nama polos, <pkg>:<name>, atau app:<name>) atau useAction langsung
      useAction: () => ({ onSelect: () => openInitiateModal() }),
    },
    footerItems: [{ routeId: 'approvals.settings' }],
    contentLoader: () => import('./pages/approvals/sidebar-content.js'),
  },
  children: [/* ... */],
}
```

- Grup murni dengan `sidebar` diringkas menjadi satu tautan menu utama yang menavigasi ke halaman turunan pertama yang diizinkan.
- Kunci polos pada `sidebarMenus` hanya mencocokkan rute aplikasi (`source === 'application'`); sidebar plugin harus menggunakan `<packageName>:<routeName>`.
- `useSidebarReturn` melacak riwayat area sehingga tautan kembali pada header sidebar mengarahkan kembali ke ruang kerja sebelumnya.

### Aksi header, item menu pengguna, lencana, dan ekstensi tata letak

- **Aksi header (`defineHeaderActions` / `defineHeaderActionOverrides`)**: mendukung `name`, `order`, `placement?: 'auto' | 'beforeAccount'`, `component`, `auth?: 'required' | 'optional'`, `routeId?`, `badge?`, dan `visibility?: 'default' | 'optional'`. Di bawah lebar `768px`, aksi reguler mempertahankan maksimal 2 item sebaris (kelebihannya diringkas ke popover More yang menjumlahkan angka lencana luapan dengan tingkat urgensi tertinggi `danger > attention > default`), sedangkan `beforeAccount` tetap sebaris.
- **Item menu pengguna (`defineUserMenuItems` / `defineUserMenuItemOverrides`)**: `component` menerima `{ closeMenu }`; pasang dialog modal melalui `overlay?: ComponentType` agar penutupan dropdown tidak melepas dialog yang sedang aktif.
- **Lencana (badge)**: `AppLayout` merender menu utama, ruang kerja, dan pengaturan melalui `<ComposedNavigation>` dan `<SettingsNavigation>` (`<NavigationMenu>` hanya dipakai untuk tombol footer System settings yang disematkan). Teruskan lencana dinamis melalui `<ComposedNavigation badges={...} />` atau `navigation.badge`; **entri halaman di dalam submenu yang dapat diciutkan juga merender `SubEntryBadge`**.
- **Ekstensi tata letak (`defineLayoutExtensions`)**: plugin menyumbangkan `{ name, provider?, aside? }` yang dipasang di `AppLayoutProviders` dan `<AppAsideOutlet>` di samping `<main>` (misalnya panel samping AI).

### Mode dialog Personal Settings dan breadcrumb

- **Mode dialog Personal Settings**: menetapkan `client.personalSettings.openMode: 'dialog'` (default `'page'`) di `config/config.yaml` membuat `usePersonalSettingsNavigation()` membuka `/me/*` di dalam dialog modal melalui `?personalSettings=<subpath>`, menjaga halaman latar tetap terpasang serta melewati penjaga navigasi latar belakang.
- **Breadcrumb dinamis**: `Breadcrumbs` secara otomatis menyertakan halaman menu leluhur, menambahkan tingkat beranda area pengaturan di awal, dan menyembunyikan leluhur tanpa izin. Tambahkan segmen dinamis (seperti nomor pesanan) dengan `usePageBreadcrumb(levels)` (setiap level dibandingkan dengan `JSON.stringify`, jadi pastikan semuanya dapat diserialisasi ke JSON).

## Pemasangan lintas paket dan override komponen

### Aturan pemasangan parent dan jenis grup pengaturan

- **Target `parent`**: dapat merujuk ke grup murni maupun **halaman tata letak yang mendeklarasikan `children`**. Pada kontribusi pengaturan sistem/pribadi, `parent` polos menargetkan kategori pengaturan bersama (dengan fallback ke `'other'` / `'account'`).
- **Metadata grup pengaturan**: kategori pengaturan tingkat atas menetapkan `category: true` (hanya di root, opsional `submenu?: boolean`); grup pengaturan bersarang harus menentukan `kind: 'module' | 'submenu'` (`kind: 'module'` merender halaman turunan sebagai tab berbasis URL melalui `SettingsModulePage` dan mendukung `defaultOpen`).

### Override eject plugin dan jebakan presentasi

Sesuaikan halaman plugin melalui `pnpm nocobase plugin eject <plugin>`, yang menuliskan pendaftaran ke `client/overrides/index.ts` (sudah terhubung ke `client/runtime.ts` lewat `applyClientRouteComponentOverrides`).

**Jebakan penting**: `applyClientRouteComponentOverrides()` **menghapus `presentation` rute asli secara default**. Saat menimpa rute plugin bertipe `dialog`, `drawer`, atau `child-page`, **tetapkan `presentation: 'inherit'` secara eksplisit** (atau berikan objek `presentation` kustom), jika tidak halaman akan dirender sebaris (inline):

```ts
// client/overrides/index.ts
import { defineClientRouteComponentOverrides } from '@nocobase/app-client/plugins';

export default defineClientRouteComponentOverrides([
  {
    packageName: '@nocobase/app-plugin-users',
    routeName: 'users.create',
    componentLoader: () => import('./users/create-dialog.js'),
    presentation: 'inherit', // mempertahankan host dialog / drawer / child-page
  },
]);
```

## Referensi konfigurasi rute

| Field | Berlaku untuk | Nilai default / aturan |
| --- | --- | --- |
| `name` | Halaman / grup | Wajib, unik dalam satu paket; digabungkan dengan nama paket untuk membentuk `routeId` |
| `path` | Halaman / grup pemilik path | Segmen statis, relatif, atau `:param`; rute sejajar yang bentrok ditolak |
| `componentLoader` | Halaman | `() => import('./page.js')`; dibungkus dalam `<NamespaceScope ns={route.packageName}>` |
| `defaultChild` | Halaman / grup pemilik path | Nama halaman turunan ber-path statis untuk pengalihan `index` otomatis |
| `auth` | Halaman / grup | `'required'` (default), `'guest'`, `'optional'`; tidak dapat diubah pada rute turunan |
| `authz` | Halaman / grup | `'skip'`, `'unrestricted'`, satu pemeriksaan, atau array OR tidak kosong; pengaturan pribadi default `'skip'` |
| `layout` | Halaman / grup | `'fullWidth' | 'none'`; memerlukan `auth: 'required'`; pengaturan sistem hanya mengizinkan `'fullWidth'`; pengaturan pribadi melarang `layout` |
| `presentation` | Halaman turunan | `{ kind: 'content' | 'child-page' | 'dialog' | 'drawer', title?, namespace? }` |
| `sidebar` | Halaman aplikasi / grup murni | `true` atau `{ primaryAction?, footerItems?, backLabel?, contentLoader? }`; tidak dapat bersarang |
| `navigation` | Halaman / grup | `{ title, icon?, order?, badge?, hidden? }` |
| `parent` | Pemasangan lintas paket | `routeId` grup target atau halaman tata letak (nama polos menargetkan kategori pengaturan bersama) |
| `category` / `kind` / `submenu` / `defaultOpen` | Grup murni pengaturan | Kategori tingkat atas memakai `category: true`; sub-grup wajib menentukan `kind: 'module' | 'submenu'` |

## Dokumentasi terkait

- Bangun halaman mengikuti konvensi shadcn dan blok NocoBase UI Library: [Komponen frontend](components.md)
- Lindungi rute dengan penjaga `auth` dan `authz` serta periksa izin di UI: [Autentikasi dan otorisasi](auth.md)
- Terjemahkan judul navigasi, breadcrumb, dan teks halaman: [Internasionalisasi](i18n.md)
- Panduan pengguna untuk area tata letak bawaan dan pengaturan menu: [Panduan › Halaman dan menu](../../../manual/foundation/pages-and-menus.md)
