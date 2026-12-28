---
title: Konfigurasi
metaDescription: "Kuasai dua kanal konfigurasi sisi browser di NocoBase 3: baca konfigurasi yang dipublikasikan server melalui app.config.public.get(), deklarasikan hook kode dan nilai default khusus browser dengan client/config/ serta ClientAppConfig, dan pahami konfigurasi shell templat bawaan maupun override client.* dari server."
---

Saat membangun UI browser, Anda biasanya menghadapi dua jenis pengaturan yang sebaiknya tidak ditulis hardcoded di dalam komponen:

1. **Sakelar atau ambang batas publik milik server** (seperti apakah sebuah modul aktif pada lingkungan saat ini, atau ukuran halaman default): operator mengelolanya di `config.yml`, variabel lingkungan, atau UI admin. Frontend hanya memerlukan akses baca-saja yang aman tanpa pernah mengekspos secret server maupun parameter koneksi internal ke browser.
2. **Pengaturan tingkat kode yang hanya ada di browser** (seperti callback pemformat judul kustom, array plugin klien Better Auth, serta judul shell, logo, dan tata letak sidebar default): pengaturan ini dapat memuat fungsi atau instans objek yang tidak bisa dinyatakan dalam YAML, tetapi tetap perlu dibaca secara konsisten dan ditimpa sesuai kebutuhan di seluruh frontend.

Untuk mencegah kebocoran data sensitif sekaligus memisahkan kedua kategori ini dengan tegas, NocoBase 3 menyediakan dua kanal baca yang terisolasi ketat pada `app.config` milik `ClientApplication`:

| API | Sumber dan cakupan | Contoh umum |
| --- | --- | --- |
| `app.config.public.get(path, defaultValue?)` | Nilai baca-saja yang dipublikasikan secara eksplisit oleh bagian konfigurasi server melalui `public: true`, ditambah metadata runtime `i18n.defaultLocale`, `app.displayName`, dan `app.version` | `feature.enabled`, `feature.pageSize`, `i18n.defaultLocale` |
| `app.config.get(path, defaultValue?)` | Nilai default klien (`defineClientPlugin({ config })` dari plugin dan `client/config/index.ts` dari host), dilapisi override shell saat runtime dari `server/config/client.ts` server | `feature.formatTitle`, `app.title`, `api.baseURL`, `layout.sidebarVariant` |

Pemilihan kanal bergantung pada satu batasan jelas: **setiap parameter yang dikelola operator atau administrator melalui `config.yml`, variabel lingkungan, atau UI admin (baik dikonsumsi server maupun browser) masuk ke [Server > Konfigurasi](../server/configuration.md) dengan `public: true`**. Gunakan `client/config/` khusus untuk hook kode khusus browser yang tidak dapat diserialisasi dan nilai default shell aplikasi.

## Payload dua kanal yang disuntikkan ke HTML awal

Saat server merender HTML titik masuk SPA, kedua kanal diserialisasi secara terpisah ke dalam `<script id="nocobase-runtime-config" type="application/json">`. Berikut contoh payload runtime nyata (dengan `feature.pageSize` diperbarui daring menjadi `25` dan plugin contoh `example` terpasang):

```json
{
  "version": 1,
  "config": {
    "personalSettings": { "openMode": "page" },
    "app": {
      "title": "NocoBase Configuration Demo App",
      "basePath": "/main"
    },
    "systemSettings": { "entry": "sidebar" },
    "layout": { "sidebarVariant": "sidebar" },
    "api": { "baseURL": "/main/api" }
  },
  "public": {
    "feature": {
      "enabled": true,
      "pageSize": 25
    },
    "example": {
      "enabled": true,
      "pageSize": 4
    },
    "auth": {
      "emailAndPassword": { "enabled": true }
    },
    "i18n": { "defaultLocale": "en-US" },
    "app": {
      "displayName": "Configuration Demo App",
      "version": "3.0.0-beta.15"
    }
  }
}
```

Perhatikan pemisahan yang ketat:

- Kanal `config` hanya membawa override tampilan shell `client.*` dari server dan path mount turunan runtime (`app.basePath`, `api.baseURL`), yang digabungkan dengan `client/config/` browser lalu dibaca melalui `app.config.get()`.
- Kanal `public` hanya membawa field yang ditandai `public: true` secara eksplisit ditambah metadata aplikasi publik. Field non-publik seperti `timeoutMs` dan field `secret: true` seperti `apiSecret` serta `secrets.keys` tidak pernah muncul di HTML.

## Membaca konfigurasi publikasi server (`app.config.public`)

Melanjutkan bagian `feature` dari [Server > Konfigurasi](../server/configuration.md), setelah menandai `enabled` dan `pageSize` dengan `public: true` di `server/config/feature.ts`, lakukan augmentasi `PublicAppConfig` di klien (baik dalam berkas khusus `client/config/public.ts` maupun berdampingan dengan `ClientAppConfig` di `client/config/feature.ts`):

```ts
// client/config/feature.ts (augmentasi modul PublicAppConfig)
declare module '@nocobase/app-client' {
  interface PublicAppConfig {
    feature: {
      enabled?: boolean;
      pageSize?: number;
    };
  }
}
```

Baca nilai tersebut di komponen React atau layanan klien mana pun melalui `useClientApplication()`:

```tsx
import { useClientApplication } from '@nocobase/app-client';

export function useFeaturePublicConfig() {
  const app = useClientApplication();
  return {
    // Meneruskan nilai default akan langsung fallback tanpa peringatan jika belum dipublikasikan, tanpa perlu pemeriksaan has() tambahan
    enabled: app.config.public.get('feature.enabled', true),
    pageSize: app.config.public.get('feature.pageSize', 20),
  };
}
```

Perhatikan dua pengaman berikut:

- **Jangan pernah membaca kunci publikasi server dengan `app.config.get()`**: memanggil `app.config.get()` pada path server yang dipublikasikan akan melempar galat di mode pengembangan untuk mengingatkan agar memakai `app.config.public.get()`, dan mengembalikan `undefined` atau nilai default di produksi.
- **Tidak menyertakan nilai default memunculkan peringatan pengembangan**: jika Anda memanggil `app.config.public.get('feature.enabled')` tanpa argumen kedua dan server belum memublikasikan path tersebut, mode pengembangan mencatat peringatan untuk membantu mendeteksi `public: true` yang terlewat.

## Mendeklarasikan konfigurasi tingkat kode khusus browser (`client/config/`)

Saat aplikasi Anda perlu mengelola konfigurasi tingkat kode khusus browser yang memuat callback, instans objek, atau array plugin klien (seperti pemformat judul kustom `formatTitle(item)`), tambahkan berkas bagian di bawah `client/config/` dan perluas `ClientAppConfig` agar memperoleh pelengkapan otomatis path dan keamanan tipe yang sama seperti `PublicAppConfig`:

```ts
// client/config/feature.ts
import { defineAppConfig, type AppConfigFactory } from '@nocobase/app-client';

export interface FeaturePreviewItem {
  readonly id: string;
  readonly title: string;
  readonly summary: string;
}

export interface FeatureClientConfig {
  readonly labelPrefix: string;
  readonly minQueryLength: number;
  readonly formatTitle: (item: FeaturePreviewItem) => string;
}

declare module '@nocobase/app-client' {
  interface ClientAppConfig {
    feature: FeatureClientConfig;
  }

  interface PublicAppConfig {
    feature: {
      enabled?: boolean;
      pageSize?: number;
    };
  }
}

const feature: AppConfigFactory<FeatureClientConfig> = defineAppConfig(() => ({
  labelPrefix: '#',
  minQueryLength: 2,
  formatTitle: (item) => `#${item.id} ${item.title.trim()}`,
}));

export default feature;
```

Daftarkan di `defaultAppConfigs({ ... })` dalam `client/config/index.ts` (sambil mempertahankan semua bagian shell bawaan):

```ts
// client/config/index.ts
import { defaultAppConfigs, type AppConfigFactory } from '@nocobase/app-client';
import type { AuthConfig } from '@nocobase/app-plugin-authentication/client';
import api from './api.js';
import app from './app.js';
import auth from './auth.js';
import feature from './feature.js';
import { layout, systemSettings } from './shell.js';

const defaultConfigs: AppConfigFactory<{
  auth: AuthConfig;
  app: ReturnType<typeof app>;
  api: ReturnType<typeof api>;
  feature: ReturnType<typeof feature>;
  systemSettings: ReturnType<typeof systemSettings>;
  layout: ReturnType<typeof layout>;
}> = defaultAppConfigs({
  auth,
  app,
  api,
  feature,
  systemSettings,
  layout,
});

export default defaultConfigs;
```

Setelah itu, Anda dapat membaca seluruh bagian atau path bersarang secara aman tipe di komponen atau layanan klien mana pun:

```tsx
const app = useClientApplication();
const featureClientConfig = app.config.get('feature');
const labelPrefix = app.config.get('feature.labelPrefix');
```

`defineAppConfig((runtime) => ...)` di klien menerima konteks runtime (memungkinkan `resolveAppUrl()` menyesuaikan diri dengan subpath mount apa pun) dan tidak menyediakan kapabilitas server `env`, `secret`, maupun `writable` basis data. Jika aplikasi Anda memasang plugin klien yang menyertakan `config` sendiri, host hanya perlu membuat berkas bernama sama saat ingin menimpa hook atau opsi defaultnya (lihat [Mengembangkan plugin > Ekstensi konfigurasi](../../plugins/extensions/configuration.md)).

## Struktur `client/config/` templat bawaan dan override server

Direktori `client/config/` pada templat bawaan memuat dua jenis berkas yang sama sekali berbeda, dan hanya jenis pertama yang ikut serta dalam penggabungan `AppConfig`:

| Kategori | Berkas | Tanggung jawab dan perilaku runtime |
| --- | --- | --- |
| **Bagian konfigurasi shell (di `defaultAppConfigs`)** | `app.ts`, `api.ts`, `auth.ts`, `shell.ts`, `index.ts` | Mendeklarasikan konfigurasi shell default (`app`, `api`, `auth`, `systemSettings`, `layout`), yang kunci tampilan dan tata letaknya dapat ditimpa saat runtime oleh `server/config/client.ts` server |
| **Kustomisasi navigasi dan ikon statis** | `app-menu.ts`, `settings-menu.ts`, `header-menu.ts`, `menu-icons.ts` | Modul kode statis yang diimpor langsung oleh tata letak frontend untuk mengatur navigasi utama, menu pengaturan, aksi header, dan pemetaan ikon kustom; bukan bagian dari `AppConfig` (lihat [Halaman dan menu](pages-and-menus.md)) |

Masing-masing dari lima bagian shell bawaan memiliki cakupan yang jelas:

- `app` (`app.ts`): judul aplikasi, varian logo (`light`, `dark`, `mark`, `markDark`), `favicon`, dan watermark latar belakang.
- `api` (`api.ts`): URL dasar API yang diturunkan melalui `resolveAppUrl('/api')` untuk awalan mount yang aktif.
- `auth` (`auth.ts`): opsi klien Better Auth dan parameter autentikator kustom sisi browser.
- `systemSettings` (`shell.ts`): penempatan entri System settings (`sidebar`, `header`, `none`) dan tombol aktif global (`enabled`).
- `layout` (`shell.ts`): gaya sidebar (`sidebar`, `floating`, `inset`) dan pengaturan footer sidebar (`sidebarFooter`).

### Override runtime dari bagian `client` server

Templat bawaan mendefinisikan bagian `client` sisi server di `server/config/client.ts` (setiap field yang dideklarasikan bersifat `writable`, `apply: 'live'`, `liveMode: 'read-on-use'`) dan menyuntikkan nilai hasil resolusi ke kanal `config` pada `<script id="nocobase-runtime-config">` di respons HTML, sehingga menimpa nilai default yang cocok dari `client/config/app.ts` dan `client/config/shell.ts`.

Saat administrator menyesuaikan nama aplikasi, merek, skema warna default, atau tata letak navigasi di **System settings › Appearance**, UI menulis ke `client.*` server melalui endpoint terlindungi dan langsung berlaku:

![System settings › Appearance: ubah nama aplikasi, bahasa default, aset merek, dan preset tema secara daring; menyimpan akan menulis ke penyimpanan runtime untuk server/config/client.ts serta menimpa nilai default client/config/ di HTML awal](/assets/develop/configuration/app-client-appearance-zh.png)

- **Path yang dapat ditimpa melalui `config.yml` atau System settings › Appearance**: `app.title`, `app.defaultColorScheme`, `app.defaultTheme`, `app.logo.{light,dark,mark,markDark}`, `app.favicon`, `app.watermark`, `personalSettings.openMode`, `systemSettings.entry`, dan `layout.sidebarVariant` (Professional dan Enterprise juga mengekspos `layout.sidebarFooter.{title,subtitle,href}`).
- **Batasan edisi**: edisi Community tidak mendeklarasikan field footer kustom di `server/config/client.ts` dan shell mengabaikannya; teks serta tautan footer sidebar kustom tersedia di Professional dan Enterprise.
- **Jangan pernah meletakkan nilai sensitif atau konfigurasi bisnis/plugin di `client.*`**: `client.*` disuntikkan ke HTML frontend dalam bentuk teks biasa dan hanya ditujukan untuk tampilan serta tata letak shell. Deklarasikan pengaturan runtime bisnis dan plugin di bagian server masing-masing lalu publikasikan field yang aman melalui `public: true`.

## Dokumentasi terkait

- Deklarasi konfigurasi server, variabel lingkungan, dan pembaruan langsung: [Server > Konfigurasi](../server/configuration.md)
- Konfigurasi dan override plugin dua sisi tanpa templat: [Mengembangkan plugin > Ekstensi konfigurasi](../../plugins/extensions/configuration.md)
- Kontainer klien, provider, dan penyuntikan HTML: [Layanan dan kontainer](services-and-container.md), [Pemuatan konfigurasi](../../framework/configuration-loading.md)
- Bagian bawaan dan kamus `client.*`: [Referensi konfigurasi](../../reference/configuration.md)
