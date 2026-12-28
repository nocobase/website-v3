---
title: Tema dan gaya
metaDescription: "Beri gaya antarmuka NocoBase 3 dengan token tema semantik dan Tailwind CSS v4, pahami preset compact vs default serta kompensasi kepadatan, daftarkan preset kustom, sinkronkan preferensi akun dengan useAppTheme, dan konfigurasikan merek serta tampilan tata letak."
---

Penataan gaya NocoBase 3 dibangun di atas Tailwind CSS v4 dan variabel CSS semantik saat runtime. Warna, spasi, tipografi, radius, dan bayangan berada di dalam stylesheet tema sehingga halaman bisnis, primitif shadcn, dan blok NocoBase UI Library beradaptasi secara otomatis pada setiap preset dan mode warna.

## Mode warna dan arsitektur preset tema

### Inventaris token semantik dan pemetaan bayangan Tailwind v4

`client/styles.css` mengimpor preset dengan urutan ketat: `@import './theme/themes/default.css'` **harus diletakkan paling pertama** sebagai garis dasar, diikuti oleh `compact.css` dan preset kustom. Berkas ini juga mereset `--shadow-*: initial` di dalam `@theme` dan memetakan `@utility shadow-*` ke `shadow-(--shadow-*)` agar bayangan tetap berupa variabel CSS saat runtime.

Inventaris token lengkap per preset:

| Cakupan | Jumlah | Token |
| --- | --- | --- |
| Blok terang (total 79) | 32 warna inti + 4 status + 3 merek autentikasi + 40 skala/tipografi/bayangan | 32 warna inti (termasuk `--hover` yang diekspos sebagai `bg-hover`), 4 warna status (`--status-success`, `--status-success-background`, `--status-warning`, `--status-warning-background`), 3 warna merek autentikasi (`--auth-brand-background`, `--auth-brand-highlight`, `--auth-brand-muted`), 4 tumpukan font, `--spacing`, 26 token ukuran/tinggi baris `--text-*`, 7 token `--shadow-*`, `--app-content-max-width: 1440px`, `--radius: 0.5rem` |
| Blok gelap (total 36) | 32 warna inti + 4 status | Override mode gelap untuk seluruh 32 warna inti (termasuk `--hover`) dan 4 warna status |
| Tata letak global (`styles.css`) | Helper shell | `--app-header-height: calc(var(--spacing) * 16)` dan variabel skala `.theme-preview` (`--preview-pad`, `--preview-gap`, `--preview-row`) |

### Perbedaan antara preset compact dan default

Templat bawaan menyertakan `compact` (tata letak padat default) dan `default` (tata letak lapang):

- **Kepadatan dasar**: `default.css` menetapkan `--spacing: 0.25rem`; `compact.css` menetapkan `--spacing: 0.225rem`.
- **Kompensasi kepadatan komponen**: `compact.css` secara eksplisit mengembalikan `--spacing: 0.25rem` pada `[data-slot='switch']` dan `[data-slot='chart']:has(.recharts-pie)` agar tombol sakelar dan diagram lingkaran mempertahankan proporsi yang rapi.
- **Kontrak pengujian**: `tests/client/theme-tokens.test.ts` mengizinkan `--spacing`, `--radius`, dan `--text-*` berbeda antar preset (memastikan `compact --spacing < default --spacing`) sambil menegakkan kesamaan seluruh token warna dan font non-dimensi.

## Menulis komponen yang mendukung tema

### Warna, status hover, lencana status, dan umpan balik interaktif

Gunakan hanya kelas semantik; jangan pernah menuliskan rona palet Tailwind hardcoded (`bg-blue-600`) atau warna hex (otomatis ditandai oleh `pnpm lint`):

- **Permukaan dan teks**: `bg-background`, `bg-card`, `bg-muted`, `text-foreground`, `text-muted-foreground`, `border-border`.
- **Status hover**: gunakan `hover:bg-hover` (dipetakan ke `--hover`) untuk baris tabel, entri menu, dan kartu interaktif.
- **Status enum**: render status dengan `<StatusBadge tone="neutral | info | warning | success" />` (`#components/status-badge`) alih-alih `<Badge>` berwarna primer solid.

### Spasi, radius, tipografi, dan bilah gulir

- Gunakan utilitas skala standar Tailwind (`p-4`, `gap-3`, `rounded-md`, `text-sm`) alih-alih nilai piksel arbitrer (`p-[13px]`) agar spasi dan tipografi ikut menyesuaikan dengan preset.
- `client/styles.css` menggunakan bilah gulir yang sembunyi otomatis (`[data-scrolling]`) secara default; tambahkan kelas utilitas `.scroll-shown` pada tabel lebar atau kontainer kode yang perlu selalu menampilkan bilah gulir.

## Menyesuaikan dan mendaftarkan preset tema

### Memodifikasi preset yang ada dan pengujian theme-tokens

Setelah menyunting `client/theme/themes/default.css` atau `compact.css`, jalankan `pnpm test` untuk memverifikasi `tests/client/theme-tokens.test.ts`:

- Memastikan setiap preset terdaftar mendefinisikan seluruh 32 warna inti, semua token bersama, dan selektor `.theme-preview` yang sesuai.
- Memastikan Tailwind mengompilasi kelas warna, font, ukuran, spasi, bayangan, dan radius ke `var(--...)`.

### Mendaftarkan preset kustom dan theme-color seluler

Tambahkan preset baru (misalnya `brand`) dalam lima langkah (perhatikan bahwa **tidak ada alias impor `#theme/*`** di `package.json#imports`; gunakan path relatif ke `client/theme/`):

1. Buat `client/theme/themes/brand.css` dengan `[data-theme='brand']`, `.dark[data-theme='brand']`, dan `.theme-preview[data-theme='brand']`.
2. Impor `@import './theme/themes/brand.css'` di `client/styles.css` setelah `default.css`.
3. Tambahkan preset ke `client/theme/theme-presets.ts` (dibaca baik oleh pengaturan klien maupun `server/config/client.ts` di server):

```ts
// client/theme/theme-presets.ts
export const themePresets = [
  { id: 'compact', labelKey: 'appearance.themes.compact' },
  { id: 'default', labelKey: 'appearance.themes.default' },
  { id: 'brand', labelKey: 'appearance.themes.brand' },
] as const;
```

4. Tambahkan terjemahan `appearance.themes.brand` di `client/locales/en-US.ts`, `client/locales/zh-CN.ts`, dan `client/locales/ja-JP.ts`.
5. **Warna bilah alat browser seluler**: `applyThemeColor()` di `client/theme/theme-preferences.ts` saat ini menetapkan `<meta name="theme-color">` ke `#002ad1` (terang) / `#070707` (gelap); perbarui `THEME_COLORS` di sana jika rona merek Anda berubah.

## Membaca dan mengganti tema saat runtime

### Menggunakan useAppTheme dan sinkronisasi preferensi akun

`AppThemeProvider` dipasang pada lapisan `'root'` (`name: 'theme'`) melalui `client/react-providers.ts`. Baca dan perbarui mode atau preset melalui `useAppTheme()`:

```tsx
import { useAppTheme } from '../theme/index.js';

export function ThemeQuickSwitch() {
  const { mode, resolvedMode, setMode, preset, setPreset } = useAppTheme();

  return (
    <button
      type="button"
      onClick={() => setMode(resolvedMode === 'dark' ? 'light' : 'dark')}
    >
      {preset} / {mode}
    </button>
  );
}
```

- **Inisialisasi lukisan pertama (first-paint)**: `client/index.tsx` menjalankan `initializeTheme(base, presets)` secara sinkron sebelum React dipasang, membaca `nocobase:<encodedBase>:theme:color-scheme` dan `nocobase:<encodedBase>:theme:preset` dari `localStorage` atau nilai default runtime.
- **Sinkronisasi saat masuk**: `ThemeAccountSync` (terpasang di dalam `AppLayout`) menyinkronkan `theme.mode` dan `theme.preset` ke `@nocobase/app-plugin-users/client/preferences` (`useUserPreferenceStore`).

### Isolasi antar tab dan rollback kegagalan penyimpanan

- **Isolasi antar tab saat masuk**: ketika pengguna sedang masuk, `AppThemeProvider` menahan sinkronisasi `StorageEvent` dari `localStorage` agar tab browser lain yang masuk dengan akun berbeda tidak mengambil alih tampilan tab aktif; tab anonim tetap tersinkronisasi.
- **Rollback saat gagal**: jika penyimpanan preferensi tema akun gagal, `ThemeAccountSync` menampilkan toast galat melalui `useToaster()` dan mengembalikan UI ke mode serta preset sebelumnya.

## Konfigurasi merek dan tata letak

### Judul, rantai fallback logo multi-varian, dan watermark

Konfigurasikan merek di bawah `client.app` dalam `config/config.yaml`:

```yaml
client:
  app:
    title: Acme Commerce
    defaultColorScheme: system # light | dark | system
    defaultTheme: compact
    logo:
      light: /assets/logo-light.svg
      dark: /assets/logo-dark.svg
      mark: /assets/mark.svg
      markDark: /assets/mark-dark.svg
    favicon: /assets/favicon.png
    watermark: "" # '' menyembunyikan watermark; kosongkan untuk geometri default; mendukung path, URL https, data:image/, atau boolean lama
```

Aturan resolusi yang berlaku:

- **Rantai fallback logo**: `base = light ?? mark ?? dark ?? markDark`; `light = base`, `dark = dark ?? base`, `mark = mark ?? base`, dan **`markDark` diselesaikan dengan urutan `markDark -> mark -> dark -> light`**. Menetapkan logo kustom apa pun mengatur `customLogo: true` dan menyembunyikan panel promosi NocoBase pada halaman autentikasi.
- **Penyuntikan HTML server dan `og:image`**: `runtime-html.ts` menulis ulang `<title>`, mengganti `<link rel="icon">` (tetap mempertahankan `apple-touch-icon` dan `mask-icon`), serta mengisi `og:image` / `twitter:image` mengikuti **`mark -> light -> dark -> markDark`**. `data:image/` sebaris berfungsi untuk `favicon` dan logo klien, **tidak pernah untuk `og:image` / `twitter:image`**; path relatif-root hanya menjadi URL absolut bila `app.publicOrigin` dikonfigurasi.

### Varian sidebar, opsi footer, dan batasan konfigurasi publik

- **Varian sidebar**: `client.layout.sidebarVariant` menerima `'sidebar'`, `'floating'`, atau `'inset'` (yang memetakan ulang variabel permukaan konten).
- **Footer sidebar dan pembatasan edisi**: `client.layout.sidebarFooter` menerima `'default'`, `'compact'`, `false`, atau `{ title, subtitle?, href? }`. **Bentuk objek hanya aktif pada edisi Pro dan Enterprise**; Community secara diam-diam kembali ke `'default'`.
- **Namespace konfigurasi**: `client.app.*` dan `client.layout.*` adalah kunci bagian klien yang dibaca melalui `app.config.get(...)`, terpisah dari `app.config.public.get(...)` yang dipublikasikan server (lihat [Layanan dan kontainer](services-and-container.md)).

## Memverifikasi perilaku tema

Jalankan tiga pemeriksaan setelah mengubah tema atau merek:

1. Jalankan `pnpm test` untuk memverifikasi `tests/client/theme-tokens.test.ts`.
2. Jalankan `pnpm lint` untuk memastikan halaman bisnis tidak memuat warna hardcoded atau nilai spasi arbitrer.
3. Periksa mode terang/gelap di seluruh preset `compact`, `default`, dan preset kustom pada tabel, sakelar, dialog, lencana status, dan panel merek halaman masuk.

## Dokumentasi terkait

- Konvensi komponen, berkas dasar terlindungi, dan integrasi UI Library: [Komponen frontend](components.md)
- Baca konfigurasi runtime `client.app.*` untuk branding dan tema bawaan: [Konfigurasi](configuration.md)
- Konfigurasikan varian sidebar, tata letak halaman, dan struktur navigasi: [Halaman dan menu](pages-and-menus.md)
- Panduan admin untuk mengubah logo, watermark, tema bawaan, dan gaya sidebar: [Panduan › Tampilan](../../../manual/foundation/appearance.md)
