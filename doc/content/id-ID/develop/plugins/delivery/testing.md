---
title: Pengujian
metaDescription: "Tulis pengujian berlapis untuk basis data, server, client, dan CLI pada plugin NocoBase 3 dengan @nocobase/app-testing, menggabungkan pergantian multi-dialek, validasi manifest ejectable, serta verifikasi build aplikasi target."
---

Lulus pengujian unit milik plugin sendiri, mendaftarkannya di dalam aplikasi, dan memastikan alur kerja pengguna nyata berjalan dengan benar adalah tiga lapisan verifikasi yang berbeda. Jalankan verifikasi lapis demi lapis mengikuti area dampak perubahan Anda: jalankan pengujian unit dan integrasi milik plugin terlebih dahulu, lalu verifikasi perilaku runtime dan build penuh pada aplikasi target; saat memublikasikan ke luar, verifikasi juga manifest paket dan pemasangan di sisi konsumen.

## Direktori pengujian dan entri `@nocobase/app-testing`

Deklarasikan `@nocobase/app-testing` di `devDependencies` plugin lalu impor fixture dari subpath `/server`, `/client`, atau `/cli` sesuai direktori pengujiannya (paket ini tidak mengekspor `/database` maupun `/playwright`). Tempatkan fixture pengujian di bawah `tests/fixtures/` dan helper bersama di bawah `tests/helpers/`, serta pertahankan pemisahan lingkungan `vitest.config.ts` hasil kerangka (`createNodeVitestConfig()` untuk suite Node dan `createReactVitestConfig()` untuk `tests/client/**/*.test.{ts,tsx}`).

| Direktori | Lingkungan dan entri | Cakupan |
| --- | --- | --- |
| `tests/database/` | Node, `@nocobase/app-testing/server` | `describeMigration()` untuk up, down, dan replay; `createDatabaseTest()` untuk verifikasi Repository dan seed |
| `tests/server/` | Node, `@nocobase/app-testing/server` | `createRouter()`, `testEjectableRoutes()`, `createAppTest()` / `createTestApp()` untuk API, layanan, dan izin |
| `tests/client/` | jsdom, `@nocobase/app-testing/client` | `renderWithApp()` dan `answerApi()` untuk komponen, locale, interaksi, dan kontrak permintaan |
| `tests/cli/` | Node, `@nocobase/app-testing/cli` | `bindAppCommand()`, `runAppCommand()`, `bindTestAppCommand()`, dan `validateEjectableManifest()` |
| `tests/playwright/` aplikasi target | Browser nyata, `@playwright/test` | Masuk nyata, navigasi lintas halaman, muat ulang, fokus, dan alur kerja halaman end-to-end |

Jalankan pengujian terarah dari root aplikasi (jalankan suite basis data, server, dan CLI secara berurutan untuk menghindari gangguan state):

```bash
pnpm --filter @my-company/app-plugin-announcements exec vitest run tests/database/migrations.test.ts --project node --no-file-parallelism
pnpm --filter @my-company/app-plugin-announcements exec vitest run tests/server/routes.test.ts --project node --no-file-parallelism
pnpm --filter @my-company/app-plugin-announcements exec vitest run tests/client/page.test.tsx --project client
pnpm --filter @my-company/app-plugin-announcements exec vitest run tests/cli/info.test.ts --project node --no-file-parallelism
```

## Menguji implementasi produksi secara langsung

Pengujian wajib menjalankan deklarasi dan implementasi nyata milik plugin secara langsung alih-alih mengimplementasikan ulang rute, layanan, atau model versi sederhana di dalam berkas pengujian.

### Pengujian basis data dan migrasi multi-dialek

Gunakan `describeMigration()` dan `createDatabaseTest({ migrations })` dari `@nocobase/app-testing/server` untuk memverifikasi terhadap basis data nyata alih-alih menuliskan koneksi SQLite secara statis di dalam pengujian plugin:

```ts
// tests/database/migrations.test.ts
import path from 'node:path';
import { describeMigration } from '@nocobase/app-testing/server';

const migrationsDir = path.resolve(import.meta.dirname, '../../database/migrations');

describeMigration('202611040020_announcements_create_table', {
  sources: [
    {
      packageName: '@my-company/app-plugin-announcements',
      directory: migrationsDir,
    },
  ],
  async up({ expectCollection }) {
    await expectCollection('announcements').toHaveField('title', {
      type: 'string',
      nullable: false,
    });
  },
  async down({ expectCollection }) {
    await expectCollection('announcements').not.toExist();
  },
});
```

Secara default, pengujian berjalan menggunakan basis data SQLite terisolasi. Untuk memverifikasi dialek target seperti PostgreSQL atau MySQL, beralihlah langsung melalui variabel lingkungan:

```bash
NOCOBASE_TEST_DB_DIALECT=postgres pnpm --filter @my-company/app-plugin-announcements test
```

Untuk pola pengujian migrasi dan seed lainnya, lihat [Tabel dan migrasi](../../app/database/migrations.md) serta [Seed dan data contoh](../../app/database/seeds.md).

### Pemeriksaan rute server, izin, dan OpenAPI

- **Pengujian unit rute ringan**: panggil `apiRoutes.createRouter({ container })` produksi secara langsung dengan objek `Request` nyata untuk memverifikasi validasi parameter, kode status, dan respons galat.
- **Pengujian integrasi aplikasi penuh**: ketika autentikasi, izin, transaksi, atau kolaborasi lintas plugin terlibat, sediakan aplikasi fixture minimal di `tests/fixtures/app/`, daftarkan plugin produksi melalui `createStandaloneServer` nyata yang diteruskan ke `createAppTest({ createServer: createStandaloneServer })`, masuk dengan `signIn()` dari `@nocobase/app-plugin-authentication/testing`, lalu verifikasi ketiga jalur: **akses anonim (`401`)**, **sudah masuk tanpa izin (`403`)**, dan **akses yang diizinkan**.
- **Pemeriksaan OpenAPI dan rute yang dapat di-eject**: pastikan `findUndeclaredApiRoutes()` dan `findApiDocumentSchemaProblems()` mengembalikan hasil kosong dalam pengujian integrasi; jika plugin mendeklarasikan `nocobase.ejectable`, gunakan juga `validateEjectableManifest()` dan `testEjectableRoutes()` untuk memverifikasi manifest serta kebijakan keamanan anonim per endpoint (lihat [Kustomisasi kode sumber](source-customization.md)).

### Komponen Client dan `answerApi()`

`renderWithApp()` memasang plugin Client nyata, container layanan, router, dan runtime i18n (tidak perlu membungkus secara manual dengan `MemoryRouter`). Ikuti tiga praktik berikut saat membuat mock permintaan:

- Cocokkan baik `call.method` maupun `call.path` yang relatif terhadap API di dalam `answerApi()`, lalu kembalikan respons `404` atau kegagalan untuk permintaan tak terduga.
- Letakkan asersi `expect(...)` di luar callback agar galat asersi tidak tertangkap dan diubah menjadi respons HTTP 500.
- Saat menguji status memuat dan penjaga pengiriman ganda, tahan permintaan menggunakan `Promise.withResolvers<Response>()` lalu lepaskan di dalam `act()` pada blok `finally` alih-alih menggunakan `sleep` tetap.

```tsx
// tests/client/announcements-page.test.tsx
import { answerApi, renderWithApp } from '@nocobase/app-testing/client';
import { screen } from '@testing-library/react';
import { expect, test } from 'vitest';
import plugin from '../../client/index.js';
import AnnouncementsPage from '../../client/pages/announcements.js';

test('menampilkan status kosong dalam bahasa Mandarin', async () => {
  const calls: { method: string; path: string }[] = [];

  await renderWithApp(<AnnouncementsPage />, {
    plugins: [plugin()],
    namespace: '@my-company/app-plugin-announcements',
    locale: 'zh-CN',
    fetch: answerApi((call) => {
      calls.push({ method: call.method, path: call.path });
      if (call.method === 'GET' && call.path === 'announcements') {
        return { data: [], meta: { total: 0 } };
      }
      return new Response(null, { status: 404 });
    }),
  });

  expect(await screen.findByText('暂无公告。')).toBeInTheDocument();
  expect(calls).toEqual([{ method: 'GET', path: 'announcements' }]);
});
```

### Pengujian perintah CLI

Gunakan `bindAppCommand()` / `runAppCommand()` dari `@nocobase/app-testing/cli` untuk mengikat kelas perintah produksi serta memverifikasi keluaran `--json` dan kode keluar. Bila perintah perlu membuka aplikasi lengkap berbasis basis data, gabungkan `createTestAppConfig()` dengan `bindTestAppCommand()` (serta bersihkan direktori konfigurasi dan basis data sementara di dalam `finally`). Lihat [Ekstensi CLI](../extensions/cli.md).

## Menjaga pengujian tetap ramping dan pemeriksaan pra-pengiriman

- **Buktikan perilaku pada lapisan berbiaya paling rendah**: tempatkan teks, interaksi, serta status kosong/galat/memuat pada pengujian unit komponen; tempatkan validasi, izin, dan batas data pada pengujian rute atau integrasi aplikasi; tempatkan navigasi lintas halaman, muat ulang browser, dan proses masuk nyata pada pengujian Playwright di aplikasi target.
- **Hindari jeda waktu nyata**: suntikkan nilai singkat melalui konfigurasi atau gunakan fake timer untuk interval polling, jeda backoff, dan TTL cache, serta jangan pernah menggunakan penundaan timeout untuk membuktikan bahwa sesuatu "tidak terjadi".
- **Bersihkan pengujian saat menghapus kapabilitas**: hapus atau perbarui pengujian terkait dalam perubahan yang sama saat menghapus rute, opsi, atau ekspor; jangan pertahankan kasus uji berlebih untuk susunan kata dokumentasi atau fitur yang telah dihapus.
- **Pastikan kasus uji benar-benar dijalankan**: jangan pernah menganggap suite kosong yang lulus di bawah `--passWithNoTests` sebagai keberhasilan pengujian.

Sebelum melakukan commit atau pengiriman, jalankan pemeriksaan plugin, pemeriksaan otorisasi, pemeriksaan OpenAPI, dan build penuh aplikasi secara berurutan dari root aplikasi:

```bash
pnpm --filter @my-company/app-plugin-announcements check
pnpm nocobase authorization check   # Saat plugin mendeklarasikan sumber daya dan aksi otorisasi
pnpm nocobase openapi check         # Verifikasi deklarasi OpenAPI rute
pnpm build
```

| Area yang diubah | Verifikasi tambahan sebelum pengiriman |
| --- | --- |
| Halaman Client | Akses saat masuk, URL langsung, muat ulang, navigasi Mundur/Maju, tema terang/gelap, dan pergantian bahasa |
| API Server | Prefiks deployment nyata, respons anonim/tanpa izin/diizinkan, bentuk galat, dan `/api/swagger/docs` |
| Migrasi dan seed | Pemasangan basis data baru, upgrade data eksisting, rollback dan replay, serta artefak hasil kompilasi `dist/database/` dan `.manifest.json` |
| Perintah CLI | Eksekusi nyata perintah mode dev yang terdaftar dan CLI produksi hasil build |
| Ekspor publik atau publikasi eksternal | Verifikasi peta ekspor, kategori dependensi, dan isi tarball melalui `pnpm pack`, lalu validasi pemasangan di aplikasi terpisah |

> `pnpm nocobase plugin inspect` hanya membaca metadata pendaftaran statis dan tidak dapat menggantikan pengujian maupun verifikasi runtime. Selanjutnya, lihat [Build dan publikasi](build-and-publish.md).

## Dokumentasi terkait

- Verifikasi ekspor tarball dan publikasikan paket ke registri privat: [Build dan publikasi](build-and-publish.md)
- Tata letak paket, ekspor berpasangan, dan aturan penempatan dependensi: [Struktur plugin](../start/plugin-structure.md)
- Validasi manifes `nocobase.ejectable` dan kompatibilitas rute yang di-eject: [Kustomisasi kode sumber](source-customization.md)
- Infrastruktur pengujian Vitest dan Playwright di sisi aplikasi induk: [Pengujian](../../app/testing.md)
