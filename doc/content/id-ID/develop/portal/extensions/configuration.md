---
title: Ekstensi konfigurasi
metaDescription: "Pelajari konvensi konfigurasi khusus portal di NocoBase 3: memisahkan metadata statis package.json#nocobase.portal dari konfigurasi runtime, mendaftarkan portal dengan nama paket lengkap, membaca per permintaan di definePortalApiRoutes, serta retensi konfigurasi saat penonaktifan dan pencopotan."
---

Sebagai domain bisnis independen yang dipasang di dalam aplikasi induk, portal Enterprise juga perlu mengelola pengaturan runtime seperti kredensial eksternal, batas waktu (timeout), dan sakelar fitur. Portal berbagi infrastruktur `AppConfig` yang sama persis dengan plugin standar, termasuk factory konfigurasi, pemasangan tanpa templat, `sectionSettings()`, varian dinamis, dan migrasi penyimpanan konfigurasi (lihat [Pengembangan plugin > Ekstensi konfigurasi](../../plugins/extensions/configuration.md) dan [Konfigurasi server](../../app/server/configuration.md)).

Namun, portal sedikit berbeda dari plugin biasa dalam hal metadata identitas, pendaftaran paket, serta siklus hidup penonaktifan dan pencopotan. Halaman ini berfokus pada ketiga konvensi khusus portal tersebut agar Anda dapat menjembatani perbedaannya dengan cepat setelah mempelajari konfigurasi plugin.

## 1. Pisahkan metadata statis `nocobase.portal` dari konfigurasi runtime

Portal menyertakan lapisan tambahan berupa metadata identitas statis yang dibekukan saat startup. Jangan mencampurkannya dengan konfigurasi runtime:

| Jenis konfigurasi | Pemilik dan titik masuk | Paling cocok untuk |
| --- | --- | --- |
| **Metadata identitas statis portal** | `nocobase.title`, `nocobase.description`, dan `nocobase.portal` di `package.json` | Nama portal, ringkasan, `key` URL, `icon`, dan `tone` (lihat [Struktur portal](../start/portal-structure.md)) |
| **Konfigurasi runtime server dan client** | `defineServerPlugin({ config })` (tandai bidang yang boleh dibaca browser dengan `public: true`) dan opsional `defineClientPlugin({ config })` | Parameter deployment, kredensial eksternal, ambang batas yang dapat disunting langsung, serta hook kode khusus browser |
| **Tabel bisnis portal** | `database/main/migrations/` | Aturan bisnis multi-rekaman, templat, dan data bercakupan peran (lihat [Ekstensi basis data](database.md)) |

Nama, deskripsi, ikon, dan tone portal yang tampil di **System settings › Portals** berasal dari metadata identitas statis di `package.json`, bukan dari `AppConfig` runtime:

![Daftar System settings › Portals: nama, deskripsi, ikon, dan tone berasal dari metadata statis package.json#nocobase.portal, terpisah dari status pemasangan dan konfigurasi runtime](https://static-docs.nocobase.com/v3/manual/platform/multi-portal-settings.webp)

- **Jangan pernah menempatkan parameter runtime yang dapat berubah atau rahasia (secret) di `package.json`**: `nocobase.portal` divalidasi secara ketat oleh `@nocobase/portal-metadata`; kunci yang tidak dikenal memicu `PortalManifestError`, dan metadata dibundel bersama manifes rute client.
- **Jangan pernah membaca atau menulis `config.yml` secara langsung atau membaca `process.env` secara ad hoc**: deklarasikan pemetaan `env` di dalam `fields` pada `defineAppConfig()` dan baca nilainya melalui `app.config`.

## 2. Pemasangan tanpa templat dan pendaftaran dengan nama paket lengkap

Pasang factory konfigurasi tanpa efek samping Anda secara langsung melalui `config` di `server/plugin.ts` milik portal. Anda tidak memerlukan direktori `templates/` atau `nocobase.appConfig` di dalam paket portal (`package.json` cukup menyimpan identitas portal di bawah `nocobase.portal`):

```ts
// packages/app-portal-inventory/server/plugin.ts
import path from 'node:path';
import { defineServerPlugin, type AppServerPlugin } from '@nocobase/app-server/plugins';
import { defineInventoryConfig } from './config.js';
import serviceProviders from './providers/index.js';
import routes from './routes.js';

const plugin: AppServerPlugin = defineServerPlugin({
  packageName: '@nocobase/app-portal-inventory',
  baseDir: path.resolve(import.meta.dirname, '..'),
  config: {
    inventory: defineInventoryConfig(),
  },
  serviceProviders,
  routes: [routes],
  database: { connections: { main: {} } },
});

export default plugin;
```

> [!IMPORTANT]
> Selalu berikan **nama paket lengkap beserta scope** milik portal (misalnya `@nocobase/app-portal-inventory`) saat menjalankan `plugin register` atau `plugin unregister`. Nama pendek akan diperluas ke `@nocobase/app-plugin-*` dan tidak akan cocok dengan paket portal.

Setelah pendaftaran, validasi konfigurasi dengan perintah CLI standar (`server/config/` dan `client/config/` milik host tidak perlu diubah kecuali host membuat berkas bagian bernama sama untuk menimpa nilai bawaan):

```bash
pnpm --filter @nocobase/app-portal-inventory check
pnpm nocobase plugin register @nocobase/app-portal-inventory --no-install
pnpm nocobase config check --strict
pnpm nocobase config manifest --section inventory
```

## 3. Pembacaan aman di rute portal dan retensi saat penonaktifan/pencopotan

### Baca per permintaan di `definePortalApiRoutes`

`definePortalApiRoutes({ manifest, createRouter: (app) => ... })` menerima `AppPluginApplication`. Panggil `app.config.get()` di dalam setiap handler permintaan alih-alih menyimpan cache bidang `writable` pada closure luar `createRouter`, sehingga perubahan `apply: 'live'` langsung berlaku (`liveMode: 'read-on-use'` merupakan bawaan dan tidak memerlukan subscription manual):

```ts
// packages/app-portal-inventory/server/routes.ts
const routes: AppApiRouteContribution<AppPluginApplication> = definePortalApiRoutes({
  manifest,
  createRouter: (app) => {
    const authz = app.container.resolve(authorizationToken);
    return new Hono<PortalApiEnv>().get('/materials', authz.guard(MATERIALS.view), async (c) => {
      // Baca per permintaan agar pembaruan langsung segera berlaku
      const config = app.config.get<InventoryConfig>('inventory');
      return c.json({
        data: [],
        meta: { pageSize: config?.defaultPageSize ?? 20 },
      });
    });
  },
});
```

Jika portal memelihara koneksi berumur panjang atau client terjadwal dan menyimpan cache konfigurasi di dalam `start(onStop)`, deklarasikan `liveMode: 'subscribe'` pada bagian konfigurasi tersebut, berlangganan melalui `app.config.subscribe()`, lalu berhenti berlangganan di dalam `onStop`.

### Pertahankan konfigurasi tersimpan saat dinonaktifkan dan dicopot

Saat Anda menonaktifkan atau mencopot portal di pengelolaan Portal, sistem menghentikan sumber daya berumur panjangnya dan memblokir seluruh akses halaman maupun API, tetapi **tidak menghapus nilai konfigurasi portal yang tersimpan**:

![Dialog konfirmasi pencopotan portal: data bisnis dan konfigurasi runtime tetap dipertahankan saat pencopotan dan otomatis dipulihkan saat dipasang ulang](https://static-docs.nocobase.com/v3/core/multi-portal/manage/uninstall.png)

- Berkas override milik host, bagian `config.yml`, dan override `writable` yang disimpan administrator di `configEntries` seluruhnya tetap utuh dan otomatis berlaku kembali ketika portal diaktifkan atau dipasang ulang.
- Apabila rilis mendatang mengganti nama atau menghapus jalur `writable`, gunakan helper migrasi plugin standar dari `@nocobase/app-plugin-config/server/migration` untuk memigrasikan nilai tersimpan dan rahasia tersegel (lihat [Pengembangan plugin > Ekstensi konfigurasi](../../plugins/extensions/configuration.md) dan [Siklus hidup dan host](../lifecycle-and-host.md)).

## Dokumentasi terkait

- Factory konfigurasi dua sisi tanpa templat, aturan override, varian dinamis, dan migrasi upgrade: [Pengembangan plugin › Ekstensi konfigurasi](../../plugins/extensions/configuration.md)
- Dasar konfigurasi server dan client tingkat aplikasi: [Server › Konfigurasi](../../app/server/configuration.md), [Klien › Konfigurasi](../../app/client/configuration.md)
- Titik masuk server portal dan ekstensi basis data: [Ekstensi server](server.md), [Ekstensi basis data](database.md)
