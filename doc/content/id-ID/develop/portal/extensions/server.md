---
title: Ekstensi server
metaDescription: "Bangun paket server portal NocoBase 3 dengan defineServerPlugin, daftarkan portal dan sumber daya otorisasi di PortalProvider, ekspos API bisnis di bawah /api/portals/<key> menggunakan definePortalApiRoutes, serta berkolaborasi lintas portal dengan ServiceToken dan dependensi siklus hidup."
---

Lapisan server portal menggunakan kembali container plugin server standar, routing, dan runtime asinkron NocoBase 3 sambil menambahkan kontrak khusus portal untuk pendaftaran portal center, namespace dispatch `/api/portals/<key>`, surface otorisasi, serta kolaborasi lintas portal. Untuk kapabilitas plugin server umum, lihat [Ekstensi server](../../plugins/extensions/server.md), [Rute dan API](../../app/server/routes.md), dan [Referensi HTTP API](../../reference/http-api.md); untuk izin, tugas basis data, dan pemanggilan dari browser, lihat [Izin dan batasan](../permissions-and-isolation.md), [Ekstensi basis data](database.md), dan [Ekstensi client](client.md).

## Entri server portal dan pendaftaran

### Definisi entri `server/plugin.ts`

Deklarasikan kontribusi server portal secara statis di `server/plugin.ts` dengan `defineServerPlugin`, lalu ekspor ulang definisi tersebut sebagai default export dari `server/index.ts`:

```ts
// server/plugin.ts
import path from 'node:path';
import {
  defineServerPlugin,
  type AppServerPlugin,
} from '@nocobase/app-server/plugins';
import serviceProviders from './providers/index.js';
import routes from './routes.js';

const plugin: AppServerPlugin = defineServerPlugin({
  packageName: '@nocobase/app-portal-inventory',
  baseDir: path.resolve(import.meta.dirname, '..'),
  serviceProviders,
  routes: [routes],
  database: {
    connections: {
      main: {},
    },
  },
});

export default plugin;
```

- `packageName` harus cocok dengan `name` di `package.json` serta mengidentifikasi portal sekaligus pemilik sumber daya runtime-nya.
- `baseDir` selalu menggunakan `path.resolve(import.meta.dirname, '..')`, yang mengarah ke root paket dalam mode sumber dan ke `dist/` pada hasil kompilasi `dist/server/plugin.js`.
- Selain pendaftaran portal dan rute portal, portal dapat menggunakan kembali semua fitur plugin server standar—termasuk container DI, tugas latar belakang dan konsumen antrean yang didaftarkan melalui `serviceProviders`, `locales` server, serta deklarasi bagian konfigurasi (lihat [Ekstensi server](../../plugins/extensions/server.md), [Ekstensi basis data](database.md), [Ekstensi konfigurasi](configuration.md), dan [Ekstensi internasionalisasi](i18n.md)).
- Di `server/plugins.ts` milik aplikasi induk, selalu daftarkan paket portal **setelah** `@nocobase/app-plugin-multi-portal/server`; jika tidak, resolusi `portalCenterServiceToken` akan gagal saat startup.

### Mendaftarkan portal dan sumber daya bisnis di `PortalProvider`

Di `server/providers/portal-provider.ts`, `PortalProvider` mendaftarkan definisi portal secara sinkron selama `register()` dan mendeklarasikan sumber daya otorisasi bisnisnya selama `boot()`:

```ts
// server/providers/portal-provider.ts
import { authorizationToken } from '@nocobase/app-plugin-authorization/server';
import { portalCenterServiceToken } from '@nocobase/app-plugin-multi-portal/server';
import {
  portalFromPackage,
  portalSurface,
} from '@nocobase/app-plugin-multi-portal/shared';
import type { AppPluginApplication } from '@nocobase/app-server/plugins';
import { ServiceProvider } from '@nocobase/service-provider';
import manifest from '../../package.json' with { type: 'json' };
import { MATERIALS_RESOURCE, PORTAL_ID } from '../access.js';

export class PortalProvider extends ServiceProvider<AppPluginApplication> {
  public readonly name: string = manifest.name;

  public override register(): void {
    this.app.container.resolve(portalCenterServiceToken).register({
      ...portalFromPackage(manifest),
      defaultInstalled: false,
      // Opsional: dependencies: ['@nocobase/app-portal-shared'],
      // Opsional: async start(onStop) { ... },
    });
  }

  public override async boot(): Promise<void> {
    this.app.container.resolve(authorizationToken).resources.define({
      id: MATERIALS_RESOURCE,
      surface: portalSurface(PORTAL_ID),
      title: { key: 'operations.materials', ns: PORTAL_ID },
      collection: 'invMaterials',
      recordAccess: ['allRecords', 'customFilter'],
      usedOn: [`portal:${PORTAL_ID}/materials`],
      actions: {
        view: {
          title: { key: 'actions.view', ns: PORTAL_ID },
          agentDefault: true,
        },
        create: {
          title: { key: 'actions.create', ns: PORTAL_ID },
          requires: ['view'],
        },
        update: {
          title: { key: 'actions.update', ns: PORTAL_ID },
          requires: ['view'],
        },
      },
    });
  }
}
```

- **Daftarkan portal dan surface secara sinkron di `register()`**: Memanggil `portalCenterServiceToken.register(...)` memvalidasi metadata `package.json` dan secara otomatis mendaftarkan surface otorisasi portal `portalSurface(PORTAL_ID)` (`portal:<portalId>`). Jaga agar `register()` bebas dari I/O jaringan, penulisan basis data, timer, atau langganan (subscription).
- **Deklarasikan sumber daya bisnis di `boot()`**: Definisikan setiap sumber daya bisnis melalui `authz.resources.define(...)` pada `portalSurface(PORTAL_ID)`. Setiap pemeriksaan terhadap aksi tersebut—baik dari rute portal, API key, maupun Agen dalam aplikasi—secara otomatis menegakkan status pemasangan, status aktif, hak entitlement kebijakan host, dan sakelar utama portal (lihat [Izin dan batasan](../permissions-and-isolation.md)).
- **`dependencies` dan `start(onStop)`**: Sertakan `dependencies` opsional untuk portal prasyarat dan `start(onStop)` untuk sumber daya runtime berumur panjang di dalam pemanggilan `register(...)`; lihat [Siklus hidup dan host](../lifecycle-and-host.md) untuk kunci siklus hidup dan urutan pembersihan.

## API bisnis di bawah `/api/portals/<key>`

### Namespace dispatch `/api/portals/<key>`

Multi-portal mengelola namespace dispatch `/api/portals/*` (`portalApiPrefix = '/api/portals'`), sedangkan endpoint administratifnya sendiri (katalog portal, pemasangan, aktif/nonaktif, dan My portals) berada di bawah `/api/portalCenter/*`:

- **Dikhususkan dari plugin lain**: Saat startup, Multi-portal memeriksa seluruh kontribusi rute dan langsung menggagalkan startup—sambil menyebutkan plugin yang melanggar—jika ada plugin lain yang mendaftarkan rute di `/api/portals` atau di bawah `/api/portals/*` di luar `definePortalApiRoutes`.
- **Awalan polos tidak melayani apa pun**: Permintaan ke `/api/portals` atau `/api/portals/<key>` polos mengembalikan `404`. Endpoint portal harus berada pada subjalur di bawah `/api/portals/<key>/...`.
- **Jaga `nocobase.portal.key` tetap stabil**: `nocobase.portal.key` di `package.json` mengontrol `/portals/<key>`, `/api/portals/<key>/*`, dan awalan `operationId` camelCase. Mengubahnya setelah publikasi akan memindahkan seluruh endpoint API sekaligus memutus marka buku halaman yang tersimpan.

### Mendefinisikan rute portal dengan `definePortalApiRoutes`

Deklarasikan endpoint portal di `server/routes.ts` menggunakan `definePortalApiRoutes` dari `@nocobase/app-plugin-multi-portal/server/http`, lalu daftarkan di `server/plugin.ts` sebagai `routes: [routes]`. Tulis jalur relatif terhadap `/api/portals/<key>`, dan gunakan `Hono<PortalApiEnv>()` agar handler memiliki akses bertipe ke `c.var.portal` (`PortalDefinition`) dan `c.var.authz`:

```ts
// server/routes.ts
import { authorizationToken } from '@nocobase/app-plugin-authorization/server';
import {
  definePortalApiRoutes,
  type PortalApiEnv,
} from '@nocobase/app-plugin-multi-portal/server/http';
import type { AppPluginApplication } from '@nocobase/app-server/plugins';
import {
  apiErrorResponses,
  apiValidator,
  describeRoute,
  listResponse,
  type AppApiRouteContribution,
} from '@nocobase/app-server/router';
import { databaseManagerToken } from '@nocobase/db';
import { Hono } from 'hono';
import { z } from 'zod';
import manifest from '../package.json' with { type: 'json' };
import { MATERIALS } from './access.js';

interface MaterialRow {
  id: string;
  code: string;
  name: string;
  stock: number;
}

const listQuery = z.object({
  page: z.coerce.number().int().min(1).default(1),
  pageSize: z.coerce.number().int().min(1).max(100).default(20),
});

const materialSchema = z.object({
  id: z.string(),
  code: z.string(),
  name: z.string(),
  stock: z.number(),
});

const routes: AppApiRouteContribution<AppPluginApplication> =
  definePortalApiRoutes({
    manifest,
    createRouter: ({ container }) => {
      const authz = container.resolve(authorizationToken);
      const db = container.resolve(databaseManagerToken);

      return new Hono<PortalApiEnv>().get(
        '/materials', // Dipasang di GET /api/portals/inventory/materials
        authz.guard(MATERIALS.view),
        describeRoute({
          tags: ['Inventory'],
          operationId: 'inventoryListMaterials',
          summary: 'Tampilkan daftar material',
          description: 'Memerlukan aksi view pada inventory.materials.',
          responses: {
            200: listResponse(materialSchema),
            ...apiErrorResponses,
          },
        }),
        apiValidator('query', listQuery),
        async (c) => {
          // Resolusi kebijakan baris dan bidang untuk pemanggil ini (peran, API key, atau Agen)
          const policy = await c.var.authz.policy(MATERIALS.view);
          const repository = db
            .repository<MaterialRow>('invMaterials')
            .withPolicy(policy);
          const { page, pageSize } = c.req.valid('query');
          const [data, total] = await Promise.all([
            repository.findMany({
              limit: pageSize,
              offset: (page - 1) * pageSize,
            }),
            repository.count({}),
          ]);
          return c.json({
            data,
            meta: { total, portalId: c.var.portal.id },
          });
        },
      );
    },
  });

export default routes;
```

### Validasi rute saat startup dan kontrak OpenAPI

Di dalam `/api/portals/<key>`, ikuti [Referensi HTTP API](../../reference/http-api.md) aplikasi seolah-olah awalan tersebut adalah `/api` milik portal sendiri:

- **Tanpa namespace berulang**: Gunakan `/materials`, bukan `/inventory/materials`.
- **Penamaan dan urutan**: Gunakan segmen jalur camelCase dan nama sumber daya jamak; deklarasikan jalur tetap sebelum jalur `:id`; nyatakan aksi rekaman sebagai `POST /materials/:id/approve` dan komputasi non-sumber daya sebagai `/calculateStock`.
- **Envelope dan validasi**: Kembalikan `{ data }` untuk item tunggal dan `{ data, meta }` untuk daftar, validasi masukan dengan `apiValidator`, serta lempar `ApiError` saat terjadi kegagalan.
- **OpenAPI dan awalan `operationId`**: Beri anotasi pada setiap rute dengan `describeRoute`, gunakan nama portal pada `tags`, dan sebutkan izin yang dibutuhkan pada `description`. Setiap `operationId` wajib diawali kunci portal dalam format camelCase diikuti kata kerja berhuruf kapital (`^<camelCaseKey>[A-Z][a-zA-Z0-9]*$`—misalnya, `inventory` -> `inventoryListMaterials`, `sales-crm` -> `salesCrmGetOrder`) serta harus unik di seluruh aplikasi.
- **Pendaftaran OpenAPI otomatis**: `definePortalApiRoutes` mendaftarkan router melalui `apiDocsToken.addApiRouter(...)`, sehingga rute tampil di dokumen OpenAPI dan Swagger serta dapat diverifikasi dengan `pnpm nocobase openapi check --all` dan `findUndeclaredApiRoutes(app)`.

Startup akan langsung gagal—menyebutkan paket portal yang bermasalah—jika salah satu pemeriksaan berikut gagal:

1. Aplikasi induk belum mendaftarkan plugin server Multi-portal (`portalCenterServiceToken`).
2. Dua portal menggunakan kunci API portal yang sama, atau dua kunci berbeda menyusut ke awalan `operationId` camelCase yang sama (seperti `sales-1` dan `sales1`).
3. Sebuah rute didaftarkan langsung pada awalan polos `/api/portals/<key>`.
4. Rute yang dideklarasikan dan tidak tersembunyi tidak memiliki atau memiliki awalan `operationId` tidak valid, atau bertabrakan dengan `operationId` lain di aplikasi.
5. Metode HTTP dan pola jalur yang sama didaftarkan dua kali di dalam portal (meskipun menggunakan nama parameter yang berbeda).

## Alur pra-pemeriksaan dispatcher dan domain kesalahan

### Alur pra-pemeriksaan empat langkah

Sebelum meneruskan permintaan ke router Hono milik portal, dispatcher `/api/portals/:key/*` menjalankan empat pemeriksaan secara berurutan sambil mempertahankan segmen jalur yang di-encode URL dan header `X-Request-Id`:

| Langkah | Pemeriksaan | Respons kegagalan (status, `domain`, `reason`) |
| --- | --- | --- |
| 1 | Autentikasi melalui `authenticationToken.required({ scopedKeys: true })` (sesi, API key bercakupan terbatas, dan token Agen) | `401`, `portalCenter`, `PORTAL_AUTHENTICATION_REQUIRED` |
| 2 | Pendaftaran router portal, kecocokan definisi, dan pemasangan selesai (`requireInstalled`) | `404`, `portalCenter`, `PORTAL_NOT_AVAILABLE` |
| 3 | Sakelar utama portal `c.var.authz.can(portalAccess(portal.id))` (termasuk cakupan API key terbatas) | `403`, `portalCenter`, `PORTAL_ACCESS_DENIED` |
| 4 | Status aktif portal (`installation.enabled !== false`) dan entitlement kebijakan host (`getPolicy(portal.id).entitled`) | `403`, `portalCenter`, `PORTAL_ACCESS_DENIED` |

Setelah diteruskan ke router portal:

1. **Tegakkan otorisasi bisnis sebelum validasi**: Tempatkan `authz.guard(...)` sebelum `apiValidator(...)` agar pemanggil tanpa izin tidak dapat menyelidiki skema masukan.
2. **Terapkan kebijakan data tingkat baris dan bidang**: Panggil `await c.var.authz.policy(...)` dan berikan kebijakan tersebut ke `db.repository(...).withPolicy(policy)`. Jangan pernah memeriksa izin halaman (`pageAccess`) di endpoint server—hanya sesi browser manusia yang memilikinya.

### Domain kesalahan dan konvensi kesalahan bisnis

- **Alasan dispatcher yang dicadangkan**: Di dalam domain `portalCenter`, alasan `PORTAL_AUTHENTICATION_REQUIRED` (`401`), `PORTAL_ACCESS_DENIED` (`403`), dan `PORTAL_NOT_AVAILABLE` (`404`) dicadangkan khusus untuk sinyal penolakan tingkat portal dari dispatcher.
- **Kesalahan bisnis buatan portal**: Kegagalan `ApiError` kustom yang dilempar oleh rute portal sendiri menggunakan `domain: 'portalCenter'` dengan awalan `reason` unik milik portal (seperti `INVENTORY_MATERIAL_NOT_FOUND` atau `INVENTORY_STOCK_INSUFFICIENT`) yang tidak bertabrakan dengan dispatcher maupun portal lain.
- **Kesalahan pass-through dari plugin lain**: Kesalahan yang diteruskan dari plugin lain atau integrasi eksternal harus mempertahankan `domain` dan `reason` aslinya—termasuk kesalahan `401` pass-through—agar client tidak salah mengklasifikasikannya sebagai sesi portal yang kedaluwarsa.

## API koleksi generik dan batas rute root

- **API koleksi generik (`defineRepositoryApiRoutes`)**: CRUD koleksi standar tetap berada pada `defineRepositoryApiRoutes` milik framework di `/api/<collection>/...` (lihat [Repository](../../app/database/repositories.md)). Perhatikan bahwa rute koleksi generik diatur oleh izin koleksi, bukan sakelar utama portal; endpoint yang wajib mematuhi sakelar utama portal dan operasi bisnis portal harus diekspos melalui `definePortalApiRoutes` di bawah `/api/portals/<key>`.
- **Jangan pernah mengklaim `/portals/<key>` di rute root**: Rute non-API yang didaftarkan dengan `defineRootRoutes` tidak boleh dipasang di bawah `/portals/<key>` atau subjalurnya, karena jalur tersebut dicadangkan khusus untuk halaman client portal.

## Layanan portal dan kolaborasi lintas portal

### Mengorganisasi layanan domain dengan `ServiceToken` dan `ServiceProvider`

Ketika portal mengimplementasikan logika domain atau persistensi yang tidak sederhana, pisahkan logika bisnis dari handler rute HTTP menggunakan provider server standar (lihat [Layanan dan container](../../app/server/services-and-container.md)):

```text
packages/app-portal-inventory/
└── server/
    ├── index.ts                    # Mengekspor definisi plugin server dan ServiceToken publik
    ├── plugin.ts                   # Entri defineServerPlugin
    ├── access.ts                   # PORTAL_ID dan pemeriksaan aksi bisnis
    ├── routes.ts                   # Rute API portal (definePortalApiRoutes)
    ├── services/
    │   └── materials.ts            # Layanan domain dan akses repository (independen dari HTTP)
    └── providers/
        ├── index.ts                # Mengekspor semua konstruktor ServiceProvider
        ├── portal-provider.ts      # Mendaftarkan portal dan sumber daya bisnis
        └── materials.ts            # Mendaftarkan layanan domain dan ServiceToken
```

- Pisahkan layanan domain di `server/services/` dari konteks Hono; ambil repository melalui `databaseManagerToken` dan terima kebijakan pemanggil serta transaksi sebagai argumen metode.
- Untuk layanan yang dapat digunakan ulang, definisikan `ServiceToken` asli di `server/providers/` atau `server/tokens.ts` lalu ekspor dari `server/index.ts`; ekspor seluruh array konstruktor `ServiceProvider` dari `server/providers/index.ts`.
- Kelola sumber daya latar belakang berumur panjang (timer, subscription, atau koneksi persisten) di dalam `start(onStop)` saat pendaftaran portal, bukan memicu efek samping runtime di dalam `register()` (lihat [Siklus hidup dan host](../lifecycle-and-host.md)).

### Kolaborasi layanan lintas portal dan dependensi siklus hidup

Beberapa portal dalam satu aplikasi induk sering berbagi data master—misalnya, portal Orders yang membaca data material yang dikelola oleh portal Inventory. Kolaborasi antar-portal wajib mematuhi batas kepemilikan skema maupun otorisasi:

- **Aturan pemilik tunggal untuk tabel bersama**: Satu portal penyedia memiliki setiap tabel bersama beserta seluruh migrasinya (lihat [Ekstensi basis data](database.md)). Portal konsumen tidak boleh menduplikasi migrasi atau mengimpor berkas internal privat milik penyedia.
- **Konsumsi melalui kontrak publik**: Portal konsumen meresolusi `ServiceToken` asli yang diekspor secara publik oleh penyedia atau memanggil API HTTP terautentikasinya.
- **Deklarasikan dependensi paket npm**: Ketika konsumen mengimpor `ServiceToken` atau tipe bersama milik penyedia saat runtime, deklarasikan paket tersebut di `peerDependencies` atau `dependencies` dalam `package.json`.
- **Proses yang sama tidak berarti bebas otorisasi**: Berbagi proses atau basis data tidak pernah melewati pemeriksaan akses. Layanan dan endpoint bersama tetap wajib menegakkan identitas pemanggil, ketersediaan portal, dan cakupan data.

Di dalam `PortalProvider.register()` milik portal konsumen, sertakan ID portal prasyarat (nama paket lengkap) pada `dependencies`:

```ts
// packages/app-portal-orders/server/providers/portal-provider.ts
import { portalCenterServiceToken } from '@nocobase/app-plugin-multi-portal/server';
import { portalFromPackage } from '@nocobase/app-plugin-multi-portal/shared';
import type { AppPluginApplication } from '@nocobase/app-server/plugins';
import { ServiceProvider } from '@nocobase/service-provider';
import manifest from '../../package.json' with { type: 'json' };

export class PortalProvider extends ServiceProvider<AppPluginApplication> {
  public readonly name: string = manifest.name;

  public override register(): void {
    this.app.container.resolve(portalCenterServiceToken).register({
      ...portalFromPackage(manifest),
      defaultInstalled: false,
      dependencies: ['@nocobase/app-portal-inventory'],
    });
  }
}
```

Mendeklarasikan `dependencies` menegakkan aturan siklus hidup berikut:

| Jaminan | Perilaku |
| --- | --- |
| Urutan pemasangan | Setiap portal prasyarat harus sudah berstatus `installed` sebelum portal yang bergantung dapat dipasang |
| Perlindungan pencopotan | Portal prasyarat tidak dapat dicopot selama masih ada portal dependen terpasang yang membutuhkannya; copot portal dependen terlebih dahulu |
| Tanpa siklus | Dependensi portal yang melingkar ditolak selama validasi siklus hidup |

Perhatikan hal-hal yang **tidak** dilakukan oleh `dependencies`:

- Tidak memberikan akses kepada pemanggil ke portal prasyarat atau data bisnisnya.
- Tidak mengonfigurasi koneksi basis data atau membagikan migrasi bagi konsumen.
- Tidak menggantikan deklarasi `dependencies` atau `peerDependencies` npm di `package.json`.

Untuk uji integrasi server yang mencakup pemanggil anonim, portal belum terpasang, tanpa sakelar utama, tanpa aksi bisnis, pemanggilan yang diizinkan, serta `findUndeclaredApiRoutes(app)`, lihat [Pengujian](../delivery/testing.md).

## Dokumentasi terkait

- Bangun halaman portal, navigasi, dan pemanggilan `usePortalApi()`: [Ekstensi client](client.md)
- Migrasi portal, eksekusi basis data lintas siklus hidup, dan kepemilikan tunggal tabel: [Ekstensi basis data](database.md)
- Sakelar akses portal, kebijakan rekaman, dan siklus hidup host: [Izin dan batasan](../permissions-and-isolation.md), [Siklus hidup dan host](../lifecycle-and-host.md)
- Uji tingkat otorisasi portal dan pemeriksaan rute yang belum dideklarasikan: [Pengujian](../delivery/testing.md)
