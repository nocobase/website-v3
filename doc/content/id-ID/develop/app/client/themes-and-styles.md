---
title: Tema dan gaya
metaDescription: "Kuasai tema frontend dan Tailwind CSS v4 di NocoBase 3: preset tema dan variabel CSS runtime, warna semantik dan lapisan permukaan, kustomisasi warna merek serta preset baru, pengelolaan tampilan dengan useAppTheme, dan uji kontrak tema."
---

Gaya frontend NocoBase 3 dibangun di atas Tailwind CSS v4 dan variabel CSS semantik runtime. Warna, spasi, tipografi, tinggi baris, radius sudut, dan bayangan dipusatkan pada stylesheet tema sehingga halaman bisnis, primitif shadcn, dan blok NocoBase UI Library berganti mulus mengikuti mode terang/gelap serta preset tanpa build ulang.

> [!TIP]
> Jika Anda hanya perlu mengganti nama aplikasi, logo, favicon, watermark, tampilan bawaan, atau gaya sidebar, tidak perlu mengubah kode: administrator dapat mengaturnya langsung di antarmuka (lihat [Panduan pengguna › Tampilan](../../../manual/foundation/appearance.md)) atau melalui bagian `client.*` di `config.yml` (lihat [Referensi konfigurasi](../../reference/configuration.md)). Halaman ini berfokus pada penulisan gaya komponen, kustomisasi kode tema, dan API tampilan runtime.

## Arsitektur tema dan cara kerjanya

`client/styles.css` menghubungkan variabel preset tema ke Tailwind CSS v4:

- **Pergantian saat runtime**: `AppThemeProvider` menulis preset aktif ke atribut `data-theme="<id>"` pada `<html>`, sementara `next-themes` mengatur kelas `.light` / `.dark` dan `color-scheme`. `@theme inline` memetakan kelas utilitas semantik langsung ke variabel CSS runtime (misalnya `bg-card` menjadi `var(--card)` dan `p-4` menjadi `calc(var(--spacing) * 4)`).
- **Adaptor bayangan runtime**: secara default Tailwind mengompilasi bayangan bernama menjadi nilai statis. `client/styles.css` mereset `--shadow-2xs` hingga `--shadow-2xl` menjadi `initial` di `@theme` lalu mendefinisikannya ulang lewat `@utility shadow-*` (`@apply shadow-(--shadow-*)`) agar bayangan tetap dinamis sekaligus kompatibel dengan `ring-*`.
- **Urutan impor preset**: `client/styles.css` wajib mengimpor `@import './theme/themes/default.css'` paling awal. Hanya `default.css` yang membawa aturan fallback `:root` dan `:root.dark` polos; preset lain mengikuti di belakangnya.

Templat bawaan menyertakan dua preset yang berbagi warna, font, dan bayangan yang sama, hanya berbeda pada kerapatan dan tinggi baris:

| ID preset | Label UI | Peran | `--spacing` | Tinggi baris |
| --- | --- | --- | --- | --- |
| `compact` | Ringkas (Compact) | Entri pertama di `themePresets`; bawaan dan fallback terpasang | `0.225rem` | Lebih rapat dari default Tailwind |
| `default` | Lega (Spacious) | Alternatif dengan ruang lebih lega | `0.25rem` | Tinggi baris default Tailwind |

`default` mempertahankan ID historisnya demi kompatibilitas dengan penyimpanan browser dan `config.yml`, sedangkan label antarmukanya adalah **Lega / Spacious** dan bukan "Default" — jangan ubah kembali menjadi "Default". Selain menyesuaikan `--spacing` dan `--text-*--line-height`, `compact.css` menambahkan kompensasi kerapatan untuk dua kontrol berpiksel tetap: `[data-slot='switch']` menghitung ulang `width` dan `height` jalur switch dengan `calc(var(--spacing) * ...)` untuk ukuran `default` dan `sm`, sedangkan `[data-slot='chart']:has(.recharts-pie)` memulihkan `--spacing: 0.25rem` secara lokal agar cincin diagram pai beradius tetap tidak menipis.

## Menata komponen dengan variabel semantik

### Warna semantik dan lapisan permukaan

Selalu gunakan kelas semantik pada halaman dan komponen bisnis alih-alih palet Tailwind keras (seperti `bg-blue-600`, `text-gray-500`) atau kode warna heksadesimal:

| Kegunaan | Kelas semantik atau variabel yang disarankan | Hindari |
| --- | --- | --- |
| Latar halaman | `bg-background` | `bg-white`, `bg-gray-50` |
| Kartu dan panel | `bg-card text-card-foreground` | `bg-white` |
| Overlay (dialog, drawer, menu) | `bg-popover text-popover-foreground` | Warna latar tetap |
| Area redup dan teks sekunder | `bg-muted`, `text-muted-foreground` | `bg-gray-100`, `text-gray-500` |
| Teks isi dan aksi utama | `text-foreground`, `bg-primary text-primary-foreground`, `text-primary` | `text-black`, `bg-blue-600` |
| Hover dan item tersorot | `hover:bg-hover`, `bg-accent text-accent-foreground` | `hover:bg-gray-100` |
| Aksi destruktif dan galat | `text-destructive`, `bg-destructive/10` (`/20` di mode gelap) | `bg-red-500` |
| Garis batas, input, dan fokus | `border` (`border-border`), `border-input`, `ring-ring` | `border-gray-200` |
| Seri grafik | `fill-chart-1` hingga `fill-chart-5`, `var(--chart-1)` hingga `var(--chart-5)` | Warna heksadesimal keras |
| Sidebar | `bg-sidebar`, `text-sidebar-foreground`, `border-sidebar-border` | Menimpa `--card` di dalam sidebar |

Ikuti empat konvensi warna berikut:

- **Pilih permukaan berdasarkan lapisan elevasi**: `bg-background` (halaman) -> `bg-card` (panel dan kartu) -> `bg-popover` (dialog dan dropdown). Pada varian sidebar `inset`, tata letak secara otomatis memetakan ulang `--background` ke `var(--card)` di dalam kartu konten, sehingga kelas semantik menyesuaikan mode terang, mode gelap, dan semua varian tata letak tanpa perlu prefiks `dark:` manual.
- **Tidak ada token `--destructive-foreground`**: tombol dan peringatan destruktif menampilkan `text-destructive` di atas warna lembut `bg-destructive/10` (`/20` di mode gelap), sehingga `--destructive` sendiri harus memiliki kontras yang jelas pada permukaan halaman, kartu, dan popover.
- **Bedakan batas umum dan batas input**: `--border` sengaja lebih halus daripada `--input` untuk kartu, tabel, dan pemisah; pertahankan `border-input` pada kontrol formulir agar batas bidang masukan tetap jelas.
- **Badge status dan grafik**: tampilkan status enumerasi memakai `<StatusBadge>` dari `#components/status-badge` (`tone`: `'neutral'`, `'info'`, `'warning'`, atau `'success'`, didukung `--status-success*` dan `--status-warning*`) dan bukan `<Badge>` utama solid. Pada `ChartConfig` Recharts, gunakan `'var(--chart-1)'` hingga `'var(--chart-5)'` (`--chart-1` otomatis mengikuti `var(--primary)`).

### Spasi, tipografi, radius, bayangan, dan gaya global

- **Ikuti skala tema**: gunakan kelas skala Tailwind standar (`p-4`, `gap-3`, `h-8`, `text-sm`, `rounded-md`, `shadow-sm`) agar ukuran otomatis mengikuti `--spacing`, `--text-*`, `--radius` (`rounded-sm` sampai `rounded-4xl` diturunkan sebesar `0.6x` hingga `2.6x` dari `--radius`), dan `--shadow-*`. Pemeriksaan UI di `pnpm lint` akan menandai warna keras dan ukuran piksel sembarang (`text-[13px]`, `p-[7px]`) di halaman bisnis; bila nilai tetap memang diperlukan, tambahkan `// ui-component-exception: <alasan>` pada baris sebelumnya.
- **Font dan lebar konten**: `body`, `h1`–`h6`, dan `code`/`pre` sudah terikat ke `--font-sans`, `--font-heading`, dan `--font-mono`. Lebar maksimum konten dikendalikan oleh `--app-content-max-width` (default `1440px`, tidak ikut skala `--spacing`); halaman lebar penuh mendeklarasikan `layout: 'fullWidth'` pada rutenya (lihat [Halaman dan menu](pages-and-menus.md)).
- **Manfaatkan gaya global `client/styles.css`**: stylesheet sudah menyatukan kursor pointer pada kontrol yang dapat diklik (kecuali status nonaktif), cincin fokus halus 2px (jangan menimpa satu kontrol dengan `focus-visible:ring-*`), latar header dan baris hover tabel (`--hover`), ukuran Badge ringkas, serta scrollbar yang hanya muncul saat digulir (`[data-scrolling]`). Tambahkan `.scroll-shown` pada tabel atau papan lebar yang perlu selalu menampilkan scrollbar horizontal.

## Kustomisasi warna merek dan menambah preset

### Mengubah warna utama merek atau preset bawaan

Jika Anda hanya ingin mengganti warna biru bawaan dengan warna merek perusahaan, Anda tidak perlu membuat preset baru:

1. **Perbarui kedua file preset bawaan bersamaan**: ubah `--primary` dan `--primary-foreground` (serta `--accent` / `--accent-foreground` bila perlu) pada aturan terang dan gelap di `client/theme/themes/compact.css` dan `client/theme/themes/default.css`. `--ring`, `--chart-1`, `--sidebar-primary`, dan `--sidebar-primary-foreground` merujuk `var(--primary)` sehingga ikut berubah otomatis.
2. **Jaga kontrak paritas dua preset**: `tests/client/theme-tokens.test.ts` mewajibkan `compact.css` dan `default.css` tetap identik pada mode terang maupun gelap kecuali untuk token dimensi (`--spacing`, `--radius`, `--text-*`). Setiap perubahan warna, font, bayangan, atau `--app-content-max-width` wajib diterapkan pada kedua file; saat mengganti font, tetap deklarasikan `--font-heading` pada setiap aturan preset dengan font cadangan sesuai bahasa.
3. **Sinkronkan warna bilah browser mobile dan loader awal**: setelah mengganti warna utama, perbarui `THEME_COLORS` di `client/theme/theme-preferences.ts`, `<meta name="theme-color">` di `index.html`, serta warna awal `.app-bootstrap-loading`.

### Menambahkan preset tema kustom

Untuk menambahkan preset tambahan yang dapat dipilih pengguna (misalnya `brand`), jalankan lima langkah berikut. Perhatikan bahwa `package.json#imports` **tidak memiliki alias `#theme/*`**, jadi impor modul di bawah `client/theme/` menggunakan jalur relatif.

1. **Buat file CSS dengan keempat selektor persis**: salin `compact.css` atau `default.css` (sesuai kerapatan yang diinginkan) ke `client/theme/themes/brand.css` (nama file harus persis sama dengan ID preset berhuruf kecil, angka, dan tanda hubung). Jika menyalin dari `default.css`, **wajib hapus selektor polos `:root` dan `:root.dark`**. Definisikan seluruh 32 warna inti, 4 warna status, serta token font, teks, spasi, radius, bayangan, dan lebar pada aturan terang, serta 32 warna inti dan 4 warna status pada aturan gelap. Pertahankan keempat selektor persis seperti di bawah (termasuk tanda kutip tunggal yang dicek persis oleh `theme-tokens.test.ts`):

```css
/* client/theme/themes/brand.css */
:root[data-theme='brand'],
.theme-preview[data-theme='brand'] {
  /* Salin seluruh token dari compact.css atau default.css lalu sesuaikan warna dan radius */
  --primary: oklch(0.45 0.12 150);
  --primary-foreground: oklch(0.985 0.005 150);
  /* ... sisa warna inti, warna status, font, ukuran teks, spasi, bayangan, dan --app-content-max-width */
}

:root.dark[data-theme='brand'],
:root.dark .theme-preview[data-theme='brand'] {
  --primary: oklch(0.72 0.13 150);
  --primary-foreground: oklch(0.18 0.02 150);
  /* ... seluruh 32 warna inti gelap dan 4 warna status gelap */
}
```

2. **Impor di `client/styles.css`**: tambahkan setelah `default.css` dan `compact.css`:

```css
@import './theme/themes/default.css';
@import './theme/themes/compact.css';
@import './theme/themes/brand.css';
```

3. **Daftarkan di `client/theme/theme-presets.ts`**: tambahkan entri baru sambil mempertahankan `compact` di posisi pertama (entri pertama adalah fallback bawaan yang diharapkan pengujian templat). Array ini dibaca oleh pengalih UI sekaligus `server/config/client.ts`, sehingga tipe `ThemePresetId` dan validasi `client.app.defaultTheme` langsung ikut terbarui:

```ts
// client/theme/theme-presets.ts
export const themePresets = [
  { id: 'compact', labelKey: 'appearance.themes.compact' },
  { id: 'default', labelKey: 'appearance.themes.default' },
  { id: 'brand', labelKey: 'appearance.themes.brand' },
] as const;

export type ThemePresetId = (typeof themePresets)[number]['id'];
```

4. **Tambahkan label terjemahan di `client/locales/*.ts`**: perluas `appearance.themes` di `en-US.ts`, `zh-CN.ts`, dan file bahasa lain yang digunakan. **Selalu spread grup sistem terlebih dahulu** agar tidak menghapus teks tampilan bawaan lainnya (lihat [Internasionalisasi](i18n.md)):

```ts
// client/locales/en-US.ts
const enUS = {
  ...systemEnUS,
  ...fileUi,
  appearance: {
    ...systemEnUS.appearance,
    themes: {
      ...systemEnUS.appearance.themes,
      brand: 'Brand Green',
    },
  },
};
```

5. **Gunakan pengalih bawaan dan sinkronkan warna browser bila perlu**: setelah terdaftar, submenu Tema di menu akun dan kartu pratinjau di **Pengaturan pribadi › Preferensi** (menggunakan `.theme-preview[data-theme='brand']`) langsung menampilkan preset baru tanpa UI kustom. Jika preset baru dijadikan bawaan dengan warna utama berbeda, perbarui `THEME_COLORS` dan `index.html`.

### Menghapus preset kustom

Hapus empat tempat secara bersamaan: entri di `client/theme/theme-presets.ts`, `@import` di `client/styles.css`, file `client/theme/themes/<id>.css`, serta kunci `appearance.themes.<id>` pada setiap file bahasa. Perbarui `client.app.defaultTheme` di `config.yml` atau pengaturan Tampilan bila masih merujuk ID tersebut; ID lama yang tersisa di browser akan diabaikan otomatis saat startup dan mundur ke preset bawaan tanpa migrasi data. Jangan hapus atau ubah urutan preset bawaan `compact` dan `default`.

## Membaca dan mengganti tampilan saat runtime

### Menggunakan useAppTheme dan urutan prioritas

`AppThemeProvider` dipasang pada lapisan `'root'` (`name: 'theme'`) oleh `client/react-providers.ts`. Komponen membaca dan mengubah tampilan melalui `useAppTheme()`:

```tsx
import { Button } from '#components/ui/button';
import { useAppTheme } from '../theme/index.js';

export function ThemeQuickSwitch() {
  const { mode, resolvedMode, setMode, preset, setPreset } = useAppTheme();

  return (
    <Button
      variant="outline"
      onClick={() => setMode(resolvedMode === 'dark' ? 'light' : 'dark')}
    >
      {preset} ({mode})
    </Button>
  );
}
```

- **Gunakan `useAppTheme()`, bukan `useTheme()`**: `client/theme/index.ts` juga mengekspor ulang `useTheme()` dari `next-themes`, tetapi `useTheme().setTheme()` hanya mengubah status lokal browser tanpa menyimpan ke akun yang masuk. Selalu gunakan `useAppTheme()` untuk mengubah tampilan dan jangan pernah memodifikasi kunci penyimpanan atau atribut `<html>` secara langsung.
- **Jangan kirim prop `defaultTheme` langsung ke `AppThemeProvider`**: `initializeTheme()` berjalan sebelum React terpasang sehingga tidak melihat prop React dan memicu kedipan saat mount. Atur nilai bawaan melalui `client.app.defaultColorScheme` / `client.app.defaultTheme` di `config.yml` atau **Pengaturan sistem › Tampilan**.

Mode warna dan preset masing-masing diselesaikan secara independen dengan urutan prioritas berikut:

| Prioritas | Mode warna (`mode`) | Preset tema (`preset`) |
| --- | --- | --- |
| 1. Preferensi akun yang masuk | Preferensi pengguna `theme.mode` | Preferensi pengguna `theme.preset` |
| 2. Cache browser (belum masuk atau first paint) | Mode valid di `localStorage` | ID preset terdaftar di `localStorage` |
| 3. Bawaan aplikasi | `client.app.defaultColorScheme` | `client.app.defaultTheme` |
| 4. Fallback terpasang | `system` | Entri pertama `themePresets` (`compact`) |

### Inisialisasi tanpa kedip, sinkronisasi akun, dan isolasi tab

- **Startup tanpa kedip**: `client/index.tsx` memanggil `initializeTheme(resolveAppBase(), presetIds)` secara sinkron sebelum React mount, membaca kunci yang dipisahkan menurut base path (`nocobase:<scope>:theme:color-scheme` dan `nocobase:<scope>:theme:preset`, sehingga beberapa aplikasi pada origin yang sama tidak saling memengaruhi), lalu langsung menulis atribut `<html>` dan `<meta name="theme-color">` sambil membersihkan nilai tak valid.
- **Sinkronisasi akun dua arah**: `ThemeAccountSync` yang dipasang `AppLayout` menyinkronkan `theme.mode` dan `theme.preset` dengan `@nocobase/app-plugin-users/client/preferences` (`useUserPreferenceStore`). Akun baru tanpa preferensi tersimpan akan memakai nilai bawaan aplikasi, bukan mewarisi pilihan pengguna sebelumnya di browser yang sama.
- **Isolasi lintas tab saat masuk dan rollback saat gagal**: selama pengguna masuk, `AppThemeProvider` memblokir listener `StorageEvent` lintas tab agar tab lain dengan akun berbeda tidak mengambil alih tampilan halaman aktif melalui `localStorage` bersama (sesi tamu tetap tersinkronisasi lintas tab). Jika penyimpanan preferensi akun gagal, `ThemeAccountSync` menampilkan galat lewat `useToaster()` lalu mengembalikan mode dan preset sebelumnya.

## Verifikasi dan pemecahan masalah

Setelah mengubah token tema, preset, atau aturan gaya, lakukan tiga pemeriksaan:

1. **Jalankan uji kontrak tema dan terjemahan**:

```bash
pnpm exec vitest run \
  tests/client/theme-tokens.test.ts \
  tests/client/theme-preferences.test.ts \
  tests/client/client-theme.test.tsx \
  tests/client/app-locale-coverage.test.ts
pnpm lint
pnpm typecheck
```

`theme-tokens.test.ts` memverifikasi kelengkapan 32 warna inti dan token non-warna tiap preset, kesesuaian keempat selektor, paritas `compact` dan `default` di luar token dimensi, serta mengompilasi `client/styles.css` dengan Tailwind untuk memastikan seluruh kelas utilitas menunjuk ke variabel runtime `var(--...)`. `pnpm lint` menangkap warna keras dan piksel sembarang di halaman bisnis.

2. **Buka halaman pratinjau interaktif bawaan**: saat `pnpm dev` berjalan, buka `<URL-dasar-aplikasi>/tests/fixtures/theme-tokens.html` (misalnya `http://127.0.0.1:13000/main/tests/fixtures/theme-tokens.html`). Halaman ini merender sidebar, submenu tema, tombol, input, overlay, kartu, palet grafik, serta semua radius dan bayangan sekaligus.
3. **Periksa kontras dan kerapatan**: ganti antara mode terang/gelap serta `compact`, `default`, dan preset kustom di aplikasi aktif, pastikan keterbacaan teks dan `--primary-foreground`, kontras minimal `3:1` untuk seri grafik terhadap `--card`, serta tampilan switch, dialog, badge status, dan layar ponsel.

## Dokumentasi terkait

- Konvensi shadcn Base UI, React Provider global, dan integrasi UI Library: [Komponen frontend](components.md)
- Konfigurasi klien dua kanal dan penimpaan `server/config/client.ts`: [Konfigurasi](configuration.md)
- Memelihara `client/locales/` dan memperluas grup teks sistem: [Internasionalisasi](i18n.md)
- Kamus lengkap opsi `client.app.*` dan `client.layout.*`: [Referensi konfigurasi](../../reference/configuration.md)
- Pengaturan langsung oleh admin untuk nama, logo, watermark, tampilan bawaan, dan gaya sidebar: [Panduan pengguna › Tampilan](../../../manual/foundation/appearance.md)
