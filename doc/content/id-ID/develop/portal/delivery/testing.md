---
title: Pengujian
metaDescription: "Tulis pengujian berlapis untuk portal NocoBase 3: pemeriksaan root aplikasi dan eksekusi Vitest terarah, uji integrasi rute server, izin, dan kontrak OpenAPI dengan createAppTest, uji migrasi basis data dan seed instalasi, uji client usePortalApi, serta daftar periksa siklus hidup, persistensi, dan end-to-end."
---

Lolos pemeriksaan paket, mendaftarkan portal di aplikasi induk, dan membuktikan alur kerja pengguna end-to-end yang nyata memverifikasi tiga lapisan terpisah. Halaman ini membahas verifikasi khusus portal: perintah pemeriksaan dari root aplikasi, uji integrasi rute server dan kontrol akses lima lapis, uji migrasi basis data dan seed instalasi, uji client `usePortalApi()` dan namespace terjemahan, serta daftar periksa siklus hidup dan end-to-end. Untuk fixture pengujian plugin dan aplikasi secara umum serta perangkat multi-dialek, lihat [Pengujian plugin](../../plugins/delivery/testing.md) dan [Pengujian aplikasi](../../app/testing.md).

## Perintah pemeriksaan penting dan eksekusi terarah

Jalankan perintah berikut dari root aplikasi induk untuk memvalidasi paket portal, deklarasi otorisasi, kontrak OpenAPI, dan build produksi penuh:

```bash
pnpm --filter @nocobase/app-portal-inventory check   # lint, format:check, typecheck, test, dan build
pnpm nocobase authorization check                    # validasi deklarasi sumber daya/aksi portal dan aplikasi
pnpm nocobase openapi check --all                    # validasi kontrak dan skema OpenAPI untuk /api/portals/<key>/*
pnpm build                                           # verifikasi build produksi penuh aplikasi bersama seluruh portal
```

Setiap perintah memverifikasi lapisan yang berbeda:

- `pnpm --filter @nocobase/app-portal-<name> check`: menjalankan lint, pemeriksaan format, pemeriksaan tipe TypeScript, uji unit/integrasi, dan kompilasi (termasuk `nocobase-db-manifests`).
- `pnpm nocobase authorization check`: memverifikasi sumber daya bisnis portal yang dideklarasikan pada `portalSurface(PORTAL_ID)`, dependensi aksi, cakupan akses rekaman, dan izin halaman (lihat [Izin dan batasan](../permissions-and-isolation.md)).
- `pnpm nocobase openapi check --all`: memverifikasi deklarasi `describeRoute`, cakupan rute, keunikan awalan `operationId` camelCase, serta validitas skema di seluruh endpoint aplikasi dan portal (lihat [Ekstensi server](../extensions/server.md) dan [Referensi HTTP API](../../reference/http-api.md)).
- `pnpm build`: membuktikan bahwa bundel client, ekspor server, dan manifes basis data dikemas dengan bersih ke dalam keluaran `dist/` milik aplikasi induk.

Pertahankan pemisahan proyek Node vs jsdom hasil scaffold di `vitest.config.ts` dan impor fixture dari `@nocobase/app-testing` melalui subjalur `/server`, `/client`, atau `/cli`:

| Direktori | Lingkungan dan titik masuk | Fokus pengujian portal |
| --- | --- | --- |
| `tests/database/` | Node, `@nocobase/app-testing/server` | Penerapan/rollback `database/main/migrations/` lintas dialek dan idempotensi `seedPortalInstallation` |
| `tests/server/` | Node, `@nocobase/app-testing/server` | `createAppTest()` (`scope: 'test'`) untuk status pemasangan, sakelar utama, aksi bisnis, kebijakan baris, dan OpenAPI |
| `tests/client/` | jsdom, `@nocobase/app-testing/client` | `renderWithApp()` dan `answerApi()` untuk `usePortalApi()`, klasifikasi kegagalan akses, dan teks `NamespaceScope` |
| `tests/cli/` | Node, `@nocobase/app-testing/cli` | `bindAppCommand()` dan `runAppCommand()` saat portal menambahkan perintah `./cli` opsional |
| `tests/playwright/` aplikasi induk | Browser nyata, `@playwright/test` | Login nyata, URL bersarang langsung, muat ulang browser, base path, bilah samping desktop, dan drawer seluler |

Jalankan suite Vitest terarah dari root aplikasi (jalankan suite basis data, server, dan CLI secara sekuensial untuk mencegah gangguan status antar-berkas):

```bash
pnpm --filter @nocobase/app-portal-inventory exec vitest run tests/database/migrations.test.ts --project node --no-file-parallelism
pnpm --filter @nocobase/app-portal-inventory exec vitest run tests/server/routes.test.ts --project node --no-file-parallelism
pnpm --filter @nocobase/app-portal-inventory exec vitest run tests/client/materials-page.test.tsx --project client
pnpm --filter @nocobase/app-portal-inventory exec vitest run tests/cli/sync-stock.test.ts --project node --no-file-parallelism
```

## Uji integrasi rute server, izin, dan kontrak OpenAPI portal

### Dependensi pengujian dan isolasi fixture

Tambahkan paket berikut ke `devDependencies` di `package.json` milik paket portal:

- `@nocobase/app-testing`
- `@nocobase/app-plugin-authentication`
- `@nocobase/app-plugin-authorization`

Di `tests/server/routes.test.ts`, jalankan factory `createStandaloneServer` nyata milik aplikasi induk melalui `createAppTest()` dari `@nocobase/app-testing/server` dengan `scope: 'test'`. Portal hasil scaffold dimulai dalam kondisi belum terpasang; menyetel `scope: 'test'` menyediakan basis data terisolasi per kasus uji sehingga pemasangan atau pemberian izin portal pada satu pengujian tidak pernah bocor ke pengujian berikutnya. Masuk dengan akun uji menggunakan `signIn` dan `DEFAULT_ADMIN_CREDENTIALS` dari `@nocobase/app-plugin-authentication/testing`.

### Helper pemasangan dan pemberian izin portal

Uji integrasi portal membutuhkan dua helper khusus portal: memasang portal melalui kunci siklus hidup nyata (`withLifecycleLock` → `installation` → `setInstallation` → `finishInstallation`) dan memberikan pengguna uji `portalAccess(id)` beserta aksi bisnis yang diperlukan:

```ts
// tests/server/routes.test.ts
import {
  DEFAULT_ADMIN_CREDENTIALS,
  signIn,
} from '@nocobase/app-plugin-authentication/testing';
import { authorizationToken } from '@nocobase/app-plugin-authorization/server';
import { portalCenterServiceToken } from '@nocobase/app-plugin-multi-portal/server';
import {
  portalAccess,
  portalFromPackage,
} from '@nocobase/app-plugin-multi-portal/shared';
import type { Application } from '@nocobase/app-server/application';
import {
  findApiDocumentSchemaProblems,
  findUndeclaredApiRoutes,
} from '@nocobase/app-server/router';
import { createAppTest } from '@nocobase/app-testing/server';
import type { AccessCheck } from '@nocobase/authorization/core';
import { databaseManagerToken } from '@nocobase/db';
import { expect } from 'vitest';
import { createStandaloneServer } from '../../../../server/standalone.js';
import manifest from '../../package.json' with { type: 'json' };
import { MATERIALS } from '../../server/access.js';

const { id, entry } = portalFromPackage(manifest); // entry: /portals/<key>; API adalah /api + entry

const test = createAppTest({
  createServer: createStandaloneServer,
  scope: 'test',
});

/** Portal hasil scaffold dimulai belum terpasang; pasang melalui kunci siklus hidup nyata. */
async function install(app: Application): Promise<void> {
  const service = app.container.resolve(portalCenterServiceToken);
  const connection = app.container.resolve(databaseManagerToken).connection();
  await service.withLifecycleLock(async () => {
    const { revision } = await service.installation(id);
    const { operationId } = await connection.transaction((tx) =>
      service.setInstallation(id, true, revision, tx),
    );
    return service.finishInstallation(operationId);
  });
}

/** Berikan pengguna sakelar utama portal beserta aksi bisnis opsional. */
async function grantPortal(
  app: Application,
  userId: string,
  extraChecks: readonly AccessCheck[] = [],
): Promise<void> {
  const authorization = app.container.resolve(authorizationToken);
  const checks: AccessCheck[] = [portalAccess(id), ...extraChecks];
  await authorization.permissionSets.create({
    key: 'portal-member',
    grants: checks.map(({ resource, action }) => ({
      resource,
      actions: [{ action }],
    })),
  });
  await authorization.permissionSets.assign({
    id: 'portal-member-assignment',
    permissionSet: 'portal-member',
    subject: { type: 'user', id: userId },
  });
}

// Dalam pengujian, berikan sakelar utama saja atau tambahkan aksi bisnis tertentu:
// await grantPortal(app, member.user.id);
// await grantPortal(app, member.user.id, [MATERIALS.view]);
```

> [!NOTE]
> Baik `request()` dari `createAppTest` maupun `fetch()` pada client yang dikembalikan `signIn()` meresolusi jalur relatif terhadap root `/api` aplikasi: `${entry}/materials` mengirim permintaan ke `/api/portals/<key>/materials`, dan `/swagger` mengambil dokumen OpenAPI aktif.

### Kasus uji wajib dan asersi kontrak OpenAPI

Setiap `tests/server/routes.test.ts` milik portal sebaiknya mencakup minimal lima skenario kontrol akses HTTP berikut beserta asersi kontrak OpenAPI:

| # | Skenario | Status dan asersi yang diharapkan |
| --- | --- | --- |
| 1 | Pemanggil belum terautentikasi | `401` dengan `error.domain === 'portalCenter'` dan `error.reason === 'PORTAL_AUTHENTICATION_REQUIRED'` |
| 2 | Pemanggil sudah masuk saat portal belum terpasang | `404` dengan `error.domain === 'portalCenter'` dan `error.reason === 'PORTAL_NOT_AVAILABLE'` |
| 3 | Pemanggil sudah masuk pada portal terpasang tanpa sakelar utama | `403` dengan `error.domain === 'portalCenter'` dan `error.reason === 'PORTAL_ACCESS_DENIED'` |
| 4 | Pemanggil memiliki sakelar utama tetapi tidak memiliki aksi bisnis | `403` (diblokir oleh `authz.guard(...)` pada rute) |
| 5 | Pemanggil memiliki sakelar utama sekaligus aksi bisnis | `200`, dengan baris yang dikembalikan dibatasi oleh kebijakan tingkat baris (`withPolicy`) |
| 6 | Cakupan rute OpenAPI dan validitas skema | Baik `findUndeclaredApiRoutes(app)` maupun `findApiDocumentSchemaProblems(document)` mengembalikan `[]` |

Contoh asersi kontrak OpenAPI (membaca dokumen aktif dari `GET /swagger`):

```ts
test('mendeklarasikan semua rute portal dan skema OpenAPI yang valid', async ({
  app,
  testApp,
}) => {
  expect(findUndeclaredApiRoutes(app)).toEqual([]);
  const admin = await signIn(testApp, DEFAULT_ADMIN_CREDENTIALS);
  const response = await admin.fetch('/swagger');
  expect(response.status).toBe(200);
  const document = await response.json();
  expect(findApiDocumentSchemaProblems(document)).toEqual([]);
});
```

## Pengujian basis data, client, dan CLI

### Migrasi basis data dan seed instalasi

Gunakan `describeMigration` dan `createDatabaseTest` dari `@nocobase/app-testing/server` terhadap `database/main/migrations/` (dan direktori koneksi bernama tambahan lainnya) agar uji migrasi tetap portabel tanpa melakukan hard-code koneksi SQLite (lihat [Ekstensi basis data](../extensions/database.md)):

```ts
// tests/database/migrations.test.ts
import path from 'node:path';
import { describeMigration } from '@nocobase/app-testing/server';

const migrationsDir = path.resolve(
  import.meta.dirname,
  '../../database/main/migrations',
);

describeMigration('202611100001_inv_materials', {
  sources: [
    {
      packageName: '@nocobase/app-portal-inventory',
      directory: migrationsDir,
    },
  ],
  async up({ expectCollection }) {
    await expectCollection('invMaterials').toHaveField('code', {
      type: 'string',
      nullable: false,
    });
  },
  async down({ expectCollection }) {
    await expectCollection('invMaterials').not.toExist();
  },
});
```

- **Verifikasi multi-dialek**: pengujian berjalan pada basis data SQLite terisolasi secara bawaan. Sebelum men-deploy ke PostgreSQL atau dialek lain yang didukung, alihkan dialek pengujian melalui variabel lingkungan:

```bash
NOCOBASE_TEST_DB_DIALECT=postgres pnpm --filter @nocobase/app-portal-inventory test
```

- **Verifikasi idempotensi `seedPortalInstallation`**: saat menjalankan ulang `database/main/seeds/portal_<id>_installation.ts` dalam pengujian basis data, pastikan eksekusi pertama menyisipkan baris awal `installed: false` sementara eksekusi berikutnya tidak pernah menimpa baris `portalInstallations` yang sudah ada (seperti `installed: true` atau `enabled: false`).

### Komponen client, `usePortalApi()`, dan namespace terjemahan

Gunakan `renderWithApp()` dan `answerApi()` dari `@nocobase/app-testing/client` untuk menguji plugin client portal, router, dan runtime i18n secara nyata (lihat [Ekstensi client](../extensions/client.md) dan [Internasionalisasi](../extensions/i18n.md)):

- **Jalur dan kunci cache `usePortalApi()`**: pastikan permintaan melalui `usePortalApi()` teresolusi ke `portals/<key>/...` relatif terhadap `/api` (yakni `/api/portals/<key>/...`) dan `api.portalQueryKey(...)` menghasilkan `['portal', key, userId, ...parts]`. Karena `usePortalApi()` membaca ID pengguna yang masuk, bungkus uji komponen mandiri di dalam `<AuthenticationProvider>` dan daftarkan stub `authenticationClientToken` melalui `services`.
- **Klasifikasi `isPortalAccessFailure`**: verifikasi bahwa kegagalan dispatcher (`401 PORTAL_AUTHENTICATION_REQUIRED`, `403 PORTAL_ACCESS_DENIED`, `404 PORTAL_NOT_AVAILABLE` di bawah `domain: 'portalCenter'`) diklasifikasikan sebagai kegagalan akses portal yang ditangani oleh `PortalGate`, sedangkan penolakan rute bisnis tetap ditangani di dalam halaman yang terpasang.
- **Terjemahan `NamespaceScope`**: komponen di dalam `PortalLayout` otomatis meresolusi namespace portal melalui `<NamespaceScope>`; saat menguji komponen di luar `PortalLayout`, berikan `namespace: manifest.name` dan `locale` target ke `renderWithApp()`. Letakkan asersi `expect(...)` di luar callback `answerApi()` agar kesalahan asersi tidak berubah menjadi respons HTTP 500.

```tsx
// tests/client/materials-page.test.tsx
import { ApiClientError } from '@nocobase/app-client';
import {
  AuthenticationProvider,
  authenticationClientToken,
} from '@nocobase/app-plugin-authentication/client';
import multiPortal from '@nocobase/app-plugin-multi-portal/client';
import {
  isPortalAccessFailure,
  usePortalApi,
} from '@nocobase/app-plugin-multi-portal/client/layout';
import { answerApi, renderWithApp } from '@nocobase/app-testing/client';
import { useTranslation } from '@nocobase/i18n/client';
import { useQuery } from '@tanstack/react-query';
import { screen } from '@testing-library/react';
import { expect, test } from 'vitest';
import manifest from '../../package.json' with { type: 'json' };
import plugin from '../../client/index.js';

function MaterialsCard() {
  const { t } = useTranslation();
  const api = usePortalApi(manifest);
  const { data } = useQuery({
    queryKey: api.portalQueryKey('materials'),
    queryFn: ({ signal }) =>
      api.request<{ data: { name: string }[] }>({ path: 'materials', signal }),
  });
  return (
    <section>
      <h2>{t('overview')}</h2>
      <p>{data?.data[0]?.name}</p>
    </section>
  );
}

test('memanggil /api/portals/<key>, menerapkan namespace portal, dan mengklasifikasikan kegagalan akses', async () => {
  const calls: { method: string; path: string }[] = [];

  await renderWithApp(
    <AuthenticationProvider>
      <MaterialsCard />
    </AuthenticationProvider>,
    {
      plugins: [multiPortal(), plugin()],
      namespace: manifest.name,
      locale: 'en-US',
      services: (app) => {
        app.container.instance(authenticationClientToken, {
          getSession: async () => ({
            data: { user: { id: 'member-1', name: 'Lin' }, session: { id: 's1' } },
          }),
        });
      },
      fetch: answerApi((call) => {
        calls.push({ method: call.method, path: call.path });
        if (call.method === 'GET' && call.path === 'portals/inventory/materials') {
          return { data: [{ name: 'Copper' }] };
        }
        return new Response(null, { status: 404 });
      }),
    },
  );

  expect(await screen.findByText('Copper')).toBeInTheDocument();
  expect(screen.getByRole('heading', { name: 'Overview' })).toBeInTheDocument();
  expect(calls).toContainEqual({
    method: 'GET',
    path: 'portals/inventory/materials',
  });
  expect(
    isPortalAccessFailure(
      new ApiClientError('denied', {
        status: 403,
        domain: 'portalCenter',
        reason: 'PORTAL_ACCESS_DENIED',
        method: 'GET',
        url: '/api/portals/inventory/materials',
      }),
    ),
  ).toBe(true);
});
```

### Pengujian perintah CLI

Kerangka `minimal` dari `@nocobase/create-portal` tidak menghasilkan `./cli` secara bawaan. Ketika portal menambahkan perintah CLI (lihat [Ekstensi CLI](../extensions/cli.md)), uji kelas perintah produksi di bawah `tests/cli/` menggunakan `bindAppCommand()` dan `runAppCommand()` dari `@nocobase/app-testing/cli` untuk memverifikasi envelope `--json`, validasi argumen, dan kode keluar—dipasangkan dengan `bindTestAppCommand()` dan `createTestAppConfig()` bila perintah membuka aplikasi berbasis basis data. Untuk fixture umum di setiap lapisan, lihat [Pengujian plugin](../../plugins/delivery/testing.md) dan [Pengujian aplikasi](../../app/testing.md).

## Daftar periksa verifikasi siklus hidup, persistensi, dan end-to-end

Di luar pengujian otomatis, verifikasi perilaku runtime nyata setiap kali siklus hidup pemasangan, persistensi, atau tata letak UI berubah.

### Siklus hidup dan dependensi lintas portal

Jalankan alur siklus hidup lengkap pada aplikasi sementara (jangan pernah mencopot portal aktif milik pengguna hanya demi melengkapi daftar periksa):

- Jalankan pasang → akses normal → nonaktifkan atau copot → API bisnis ditolak → pasang ulang, pastikan data bisnis dan pengaturan yang ada tetap utuh setelah pemasangan ulang.
- Saat mendeklarasikan `dependencies` lintas portal (lihat [Ekstensi server](../extensions/server.md)), pastikan pemasangan portal dependen gagal sebelum prasyaratnya terpasang dan portal dependen yang terpasang memblokir pencopotan prasyaratnya.
- Saat mengambil timer, listener, atau koneksi persisten di `start(onStop)` (lihat [Siklus hidup dan host](../lifecycle-and-host.md)), pastikan seluruhnya dilepaskan dengan bersih dalam urutan LIFO saat pencopotan dan graceful shutdown server.

### Persistensi dan batas data

Jalankan migrasi dan seed pada basis data pengujian—jangan pernah menggunakan data produksi sebagai fixture pengujian:

- Verifikasi buat → muat ulang browser → baca agar penulisan terbukti bertahan setelah halaman dimuat ulang.
- Verifikasi menggunakan peran bisnis biasa (jangan pernah `root`) dan API key bercakupan terbatas bahwa rekaman terlarang serta bidang terbatas tidak dapat dibaca maupun diubah (lihat [Izin dan batasan](../permissions-and-isolation.md)).
- Bila menargetkan PostgreSQL atau dialek lain di produksi, verifikasi ulang penerapan/rollback migrasi serta kueri utama terhadap dialek target.

### Routing frontend, tata letak, dan penataan gaya

Verifikasi perilaku browser nyata untuk perubahan UI portal (lihat [Ekstensi client](../extensions/client.md)):

- **Routing dan muat ulang**: akses langsung ke URL rute bersarang, muat ulang browser penuh, dan navigasi antara halaman beranda serta sub-halaman semuanya berhasil—termasuk saat di-deploy di bawah `APP_BASE_PATH` non-root.
- **Tata letak responsif dan navigasi**: bilah samping desktop yang dapat diciutkan dan drawer seluler membuka dan menutup dengan mulus; item menu tanpa izin tetap tersembunyi dan navigasi langsung ke URL-nya tetap diblokir.
- **Lokalisasi, pengalih portal, dan header bersama**: judul dan deskripsi terlokalisasi tampil dengan benar, `<PortalSwitcher />` beralih portal secara andal, dan aksi header induk bersama sesuai konfigurasi `headerActions`.
- **Pemindaian kelas Tailwind**: jika halaman atau komponen baru kehilangan gaya Tailwind, pastikan pemindaian sumber Tailwind aplikasi induk menyertakan `packages/app-portal-*`.

Setelah semua pengujian dan pemeriksaan runtime lolos, lanjutkan ke [Build dan publikasi](build-and-publish.md).

## Dokumentasi terkait

- Build, periksa tarball, publikasikan paket portal bersama, dan sinkronkan Skills portal: [Build dan publikasi](build-and-publish.md)
- Batas otorisasi portal dan transisi siklus hidup yang diuji: [Izin dan batasan](../permissions-and-isolation.md), [Siklus hidup dan host](../lifecycle-and-host.md)
- Lapisan pengujian plugin umum dan praktik sebelum publikasi: [Pengembangan plugin › Pengujian](../../plugins/delivery/testing.md)
