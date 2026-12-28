---
title: Komponen frontend
metaDescription: "Ikuti konvensi shadcn Base UI NocoBase 3 dan pemeriksaan linting UI melalui pnpm lint, gunakan ulang PageHeader, DataTable, StatusBadge, FeedbackForm, PendingButton, dan RouteDialog, manfaatkan useToaster serta penjaga penutupan non-rute, dan pelihara kode sumber NocoBase UI Library."
---

NocoBase 3 mengikuti model **shadcn Base UI (`base-nova`)**: kode sumber primitif UI tersimpan langsung di direktori `client/components/ui/` aplikasi Anda dan dibundel bersama halaman Anda.

## Konvensi shadcn Base UI dan linting UI

### Aturan Base UI, token semantik, dan ikon

`components.json` pada templat bawaan mengonfigurasi `style: "base-nova"` dan `iconLibrary: "lucide"` di atas `@base-ui/react` (bukan Radix UI):

- **Gunakan `render` alih-alih `asChild`**: saat merender `Button` sebagai elemen non-`<button>` seperti `<Link>`, teruskan `render` bersama `nativeButton={false}`:

```tsx
import { Link } from 'react-router';
import { Button } from '#components/ui/button';

<Button nativeButton={false} render={<Link to="/orders/new" />}>
  Pesanan baru
</Button>
```

- **Utilitas dan ikon**: impor `cn` dari paket `'cn'` (`client/lib/utils.ts` hanya ada demi kompatibilitas shadcn CLI); gunakan ikon `lucide-react`; render status enum dengan `<StatusBadge>` (`#components/status-badge`), jangan pernah menggunakan `<Badge variant="default">` berwarna primer solid.
- **Hanya token semantik**: berikan gaya menggunakan token semantik (`bg-background`, `text-muted-foreground`, `border-border`, `bg-hover`) alih-alih warna palet Tailwind hardcoded, nilai hex, atau skala arbitrer (lihat [Tema dan gaya](themes-and-styles.md)).

### Linting UI otomatis melalui pnpm lint

`pnpm lint` menjalankan `scripts/lint-ui.mjs` secara otomatis di seluruh halaman bisnis dalam `client/pages/` (tidak termasuk `auth`, `home`, `me`, dan `settings` bawaan):

- Menandai elemen mentah `<button>`, `<input>`, `<select>`, `<textarea>`, dan `<dialog>` agar diganti dengan primitif `#components/ui/*`.
- Menandai `<input type="date">` serta atribut validasi HTML asli (`required`, `min`, `max`, `pattern`); gunakan `DatePicker` hasil komposisi dan `FeedbackForm`.
- Menandai warna hardcoded, ikon selain `lucide-react`, penggunaan `Badge` untuk tag status, serta tabel daftar kustom alih-alih `DataTable`.
- **Pemeriksaan `FeedbackForm` dan penjaga pembuangan perubahan `values` / `savedValues` tidak dapat dikecualikan**; aturan yang dapat dikecualikan hanya boleh diberi pengecualian dengan `// ui-component-exception: <reason>` bila benar-benar diperlukan.

## Menggunakan ulang komponen aplikasi bawaan

### Komponen kerangka halaman dan daftar (PageHeader, DataTable)

Modul `#components/*` bawaan mencakup shell halaman standar dan daftar rekaman:

| Komponen | Path impor | Kapabilitas |
| --- | --- | --- |
| `PageContainer` / `PageHeader` | `#components/page-container`, `#components/page-header` | Lebar standar, judul, deskripsi, aksi, dan `eyebrow` (disembunyikan pada `< 640px`) |
| `BackButton` / `RecordLink` | `#components/back-button`, `#components/record-link` | Navigasi kembali yang mempertahankan parameter query daftar leluhur, serta tautan rekaman |
| Rangkaian `DataTable` | `#components/data-table` | Mengekspor `DataTable`, `DataTableColumnHeader`, `DataTablePagination`, `DataTableViewOptions`, `DataTableSortMenu`, `DataTableSearch`, `DataTableFilter`, dan `DataTableConditionFilter`; mendukung `search` / `searchBox`, `filters` / `filterCount` (sheet seluler otomatis), `conditions`, `summary`, `views?: DataTableViews` (ubah ukuran, bekukan kolom, kepadatan, kartu ponsel otomatis), `renderCard`, `listState`, `loadingIdentity`, dan `sortableColumns` |
| `RowActions` / `ListFeedback` | `#components/row-actions`, `#components/list-feedback` | Menu aksi baris serta state pemuatan, kosong, dan galat terpadu yang didukung `resolveListState` |

Teruskan input pencarian dan filter melalui `searchBox`, `filters`, dan `conditions` alih-alih menjejalkan `<Input>` ke dalam `toolbar` kustom:

```tsx
import { DataTable, DataTableConditionFilter } from '#components/data-table';
import { PageContainer } from '#components/page-container';
import { PageHeader } from '#components/page-header';

<PageContainer>
  <PageHeader title={t('orders.title')} actions={headerActions} />
  <DataTable
    columns={columns}
    data={rows}
    listState={listState}
    sortableColumns={tableState.sortableColumns}
    searchBox={{ value: search, onChange: setSearch, placeholder: t('orders.search') }}
    conditions={<DataTableConditionFilter {...conditionProps} />}
  />
</PageContainer>;
```

### Komponen formulir, lencana status, dan umpan balik

| Komponen | Path impor | Kapabilitas |
| --- | --- | --- |
| `StatusBadge` | `#components/status-badge` | Tag status enum dengan `tone?: 'neutral' | 'info' | 'warning' | 'success'` dan `size?: 'sm'` |
| `FeedbackForm` | `#components/feedback-form` | Memetakan `fieldViolations` dari server, memfokuskan galat sesuai urutan DOM, dan menghubungkan `values` / `savedValues` ke penjaga pembuangan perubahan |
| `PendingButton` | `#components/pending-button` | Menggunakan `usePendingFeedback` (penundaan 300 ms + tooltip tunggu lama 10 detik) dengan reservasi lebar berbasis CSS Grid |
| Widget khusus | `#components/*` | `Loading`, `TaskProgress`, `FlowDiagram`, `LifecycleDiagram`, `SetupReadiness`, `AttachmentList` |

## Primitif umpan balik aplikasi dan interaksi

### Melaporkan hasil aksi dengan useToaster

Laporkan setiap aksi yang dikirimkan melalui `useToaster()` dari `@nocobase/app-client` (atau `resolveToaster(services)` / `toasterToken` di luar React), yang dirender oleh satu `<Toaster />` terpasang di `client/react-providers.ts` (viewport pada `z-index: 100`):

- Jangan pernah membuat banner pesan terpisah atau mengubah gaya toast dengan batas berwarna maupun bilah aksen; status hanya ditampilkan melalui ikon standar.
- `Toaster` hanya mengekspos `show(options: ToastOptions): string` dan `close(id: string): void` (`type?: 'success' | 'info' | 'warning' | 'error' | 'loading'`); sebarkan `errorToastOptions(error)` agar `requestId` ikut disertakan secara otomatis.
- **Detail runtime**: toast `error` teks biasa tanpa `action` mendapat `priority: 'high'`, sedangkan toast JSX atau yang memiliki aksi tetap `priority: 'low'`; `duration: 0` atau `type: 'loading'` tidak pernah menutup sendiri; memakai ulang `id` akan memperbarui di tempat tanpa memanggil `onClose` sebelumnya; toast yang dipicu sebelum `<Toaster />` terpasang akan dibuang.

### FormFeedback, usePendingFeedback, dan penjaga penutupan non-rute

- **`FormFeedback` & `formFeedbackErrors`**: saat mengintegrasikan React Hook Form, teruskan `shouldFocusError: false` agar `FormFeedback` mengendalikan pemfokusan sesuai urutan DOM dan pembukaan `<details>` secara konsisten.
- **`usePendingFeedback(busy, identity?)`**: hook khusus presentasi (tidak mengunci pengiriman) yang menetapkan `visible: true` setelah `300ms` dan `longWaiting: true` setelah `10,000ms`.
- **Penjaga dialog non-rute**: untuk dialog berbasis state komponen (atau modal milik plugin di luar perutean), gunakan primitif headless `useUnsavedChangesGuard(dirty?)`, `useUnsavedChanges(dirty)` (mengembalikan `markSaved`), dan `useGuardedClose(guard, onClose)` dari `@nocobase/app-client`.

### Tumpukan back-dismiss seluler dan inisial avatar

- **`useOverlayBackDismiss`**: terpasang bawaan di `dialog.tsx`, `alert-dialog.tsx`, `sheet.tsx`, dan `drawer.tsx` pada templat sehingga tombol Kembali di ponsel menutup overlay non-rute pada viewport `< 768px` tanpa meninggalkan halaman. Overlay berbasis rute meneruskan `backDismiss={false}` agar riwayat browser dikendalikan oleh perutean.
- **`getAvatarInitials(name, { cjk?, fallback? })`**: mengambil 2 karakter non-spasi terakhir untuk nama CJK dan 2 inisial kata pertama untuk nama Latin (dengan fallback ke `fallback` atau `'?'`).

## Overlay rute dan perlindungan perubahan yang belum disimpan

### Kontrak RouteDialog, RouteDrawer, dan RouteChildPage

Rute turunan yang mendeklarasikan `presentation: { kind: 'dialog' | 'drawer' | 'child-page' }` harus merender satu root `<RouteDialog>`, `<RouteDrawer>`, atau `<RouteChildPage>` yang stabil dan dapat membaca state overlay melalui `useRouteOverlay()`. Untuk wrapper React Context global dan panel samping tata letak, lihat [React Provider global](#react-provider-global) di bawah serta ekstensi tata letak di [Halaman dan menu](pages-and-menus.md).

### DiscardScope otomatis dan perbandingan nilai FeedbackForm

`<RouteDialog>`, `<RouteDrawer>`, dan `<RouteChildPage>` **secara otomatis membungkus children dalam `DiscardScope`**. Teruskan `values` dan `savedValues` ke `<FeedbackForm>` (serta `dirty?: boolean | (() => boolean)` tambahan yang opsional pada overlay) untuk melindungi klik backdrop, tombol `Esc`, tombol kembali browser, dan navigasi dalam aplikasi secara seragam:

```tsx
import { FeedbackForm } from '#components/feedback-form';
import { PendingButton } from '#components/pending-button';
import { RouteDialog } from '#components/route-overlay';

export default function EditOrderDialog() {
  return (
    <RouteDialog>
      <FeedbackForm
        values={draft}
        savedValues={initialValues}
        onSubmit={handleSubmit}
      >
        {/* kontrol formulir */}
        <PendingButton type="submit" pending={submission.submitting}>
          Simpan
        </PendingButton>
      </FeedbackForm>
    </RouteDialog>
  );
}
```

**Jangan pernah memasang manual `AlertDialog`, `useNavigationGuard`, dan `beforeClose` kedua di dalam `<RouteDialog>`**: hal ini berbenturan dengan `DiscardScope` bawaan dan memicu konfirmasi pembuangan ganda.

## React Provider global

Saat Anda perlu membungkus seluruh pohon komponen aplikasi dengan React Context bersama, host overlay global, atau Error Boundary, daftarkan di `client/react-providers.ts` melalui `defineClientReactProviders()` (layanan bisnis lintas halaman di luar React serta sumber daya startup/shutdown dikelola di `client/service-provider.ts`; lihat [Layanan dan kontainer](services-and-container.md)).

Saat menambahkan komponen wrapper kustom, selalu pertahankan entri bawaan templat `theme` (lapisan `'root'`) dan `toaster` (lapisan `'application'`):

```ts
// client/react-providers.ts
import {
  defineClientReactProviders,
  type AppClientReactProviderDefinition,
} from '@nocobase/app-client/plugins';

import { Toaster } from '#components/ui/toast';

import { WorkspaceUiProvider } from './providers/workspace-ui-provider.js';
import { AppThemeProvider } from './theme/theme-provider.js';

export const reactProviders: readonly AppClientReactProviderDefinition[] =
  defineClientReactProviders([
    { name: 'theme', layer: 'root', component: AppThemeProvider },
    // Satu-satunya host toast templat; halaman tidak boleh memasang Toaster kedua
    { name: 'toaster', layer: 'application', component: Toaster },
    {
      name: 'workspace-ui',
      layer: 'application',
      component: WorkspaceUiProvider,
    },
  ]);

export default reactProviders;
```

`<AppClientRoot>` merender pohon komponen dengan urutan tetap dari luar ke dalam: `<BrowserRouter>` -> `<ClientApplicationContext.Provider>` / `<NavigationGuardProvider>` -> wrapper tetap templat (`AppI18nProvider`, `AppSidebarPreferenceProvider`) -> `reactProviders` berurutan menurut lapisan (`'root'` -> `'application'` -> `'extension'`) -> **`<RoutesQueryClientProvider>`** -> `<AppRouter>`. Patuhi tiga aturan ketat saat mengonfigurasi `client/react-providers.ts`:

- **Isolasi lapisan**: kode aplikasi hanya boleh mendeklarasikan `layer: 'root'` (seperti tema global atau Error Boundary) atau `layer: 'application'` (lapisan default untuk `toaster` dan konteks UI bisnis). `'extension'` khusus untuk plugin klien (seperti provider autentikasi dan otorisasi); pelanggaran lapisan akan melempar galat saat startup.
- **Pengurutan topologis dalam lapisan yang sama**: gunakan `before` dan `after` untuk mengatur urutan pembungkusan dalam lapisan yang sama dengan ID penuh berkualifikasi paket (`<packageName>:<name>`). Referensi lintas lapisan dan siklus akan gagal saat startup (lihat [Perakitan plugin](../../framework/plugin-assembly.md)).
- **Hook router dan kontainer tersedia, tetapi cache Query halaman tidak dapat diakses**: karena `<BrowserRouter>` dan `<ClientApplicationContext.Provider>` membungkus di luar, Anda dapat memanggil `useService()`, hook i18n, dan hook React Router dengan aman di dalam React Provider. Namun `<RoutesQueryClientProvider>` berada di bagian terdalam mengelilingi rute (dan dipasang ulang bersih saat sesi berganti), sehingga tidak ada React Provider yang dapat membaca cache TanStack Query halaman rute — gunakan layanan klien atau komponen di dalam rute untuk berbagi data lintas halaman.

## Menggunakan NocoBase UI Library dan memelihara kode sumber komponen

### Konfigurasi registry, menambahkan blok, dan mengelola devDependencies

`components.json` sudah mengonfigurasi registry `@nocobase` (`https://ui.nocobase.com/r/{name}.json`). Awali `shadcn add` dengan `yes n |` agar primitif kustom yang sudah ada tidak pernah tertimpa, lalu pindahkan paket khusus klien yang baru ditambahkan ke `devDependencies` (kode klien dibundel saat build; pertahankan dependensi server dan `@nocobase/i18n` berrentang `^` di `dependencies`):

```bash
# Tambahkan primitif shadcn atau blok @nocobase tanpa menimpa berkas yang ada
yes n | pnpm exec shadcn add calendar
yes n | pnpm exec shadcn add @nocobase/auth-forms
```

Untuk input tanggal, tambahkan `calendar`, pindahkan `react-day-picker` ke `devDependencies`, lalu susun `DatePicker` alih-alih menggunakan `<input type="date">`.

### Tujuh primitif kustom yang tidak boleh ditimpa dan proses pembaruan

Ketujuh (**7**) berkas berikut di `client/components/ui/` berisi integrasi NocoBase dan **tidak boleh pernah ditimpa** oleh `shadcn add`:

1. `dialog.tsx` (`useOverlayBackDismiss`, `backDismiss`, backdrop `forceRender`, `useTranslation`)
2. `alert-dialog.tsx` (`useOverlayBackDismiss`, `backDismiss`, `forceRender`)
3. `sheet.tsx` (`useOverlayBackDismiss`, `backDismiss`, `forceRender`, `useTranslation`)
4. `drawer.tsx` (menggunakan `@base-ui/react/drawer`, bukan `vaul`, bersama `useOverlayBackDismiss` dan `useTranslation`)
5. `spinner.tsx` (mengekspor ulang `BrandSpinner`)
6. `toast.tsx` (manajer Toast Base UI, `BrandSpinner`, `useTranslation`)
7. **`sidebar.tsx`** (mengekspor `SidebarExpandedScope` yang dibutuhkan oleh mode dialog Personal Settings)

Saat memperbarui primitif upstream, periksa perubahannya dengan `pnpm exec shadcn diff <name>`, gabungkan secara manual, lalu verifikasi dengan `pnpm lint` dan `pnpm test`.

## Dokumentasi terkait

- Token tema semantik, mode terang/gelap, dan preset kepadatan: [Tema dan gaya](themes-and-styles.md)
- Daftarkan rute, tata letak, dialog, drawer, dan entri menu: [Halaman dan menu](pages-and-menus.md)
- Internasionalisasikan label komponen, pesan toast, dan status kosong: [Internasionalisasi](i18n.md)
- Ringkasan blok bisnis dan penggunaan NocoBase UI Library: [Panduan › Pustaka komponen UI](../../../manual/foundation/ui-components.md)
