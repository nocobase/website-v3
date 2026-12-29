---
title: Pengujian
metaDescription: "Kuasai gerbang kualitas NocoBase 3 (pnpm check), konfigurasi Vitest lingkungan ganda, mode debugging dan proxy pnpm dev, pengujian server dan basis data multi-dialek, pengujian integrasi renderWithApp, pengujian CLI, serta E2E Playwright."
---

Sebelum merilis sebuah fitur, verifikasi logika bisnis, batas izin, portabilitas dialek basis data, serta kontrak proyek secara menyeluruh. NocoBase 3 memadukan gerbang statis lengkap (`pnpm check`), diagnostik CLI, debugging hot-reload lokal, dan pengujian berlapis dengan `Vitest`, `@nocobase/app-testing`, dan `Playwright`.

## Gerbang kualitas dan lapisan pengujian

Susun berkas pengujian berdasarkan runtime di bawah direktori `tests/`, alih-alih meletakkan `*.test.ts` di samping berkas sumber atau menimpa `@vitest-environment` di bagian atas masing-masing berkas:

```text
tests/
├── database/     # Migrasi, seed, batasan skema, dan transaksi (Node)
├── server/       # Rute HTTP, layanan, autentikasi, otorisasi, dan OpenAPI (Node)
├── client/       # Halaman, komponen, layanan klien, cakupan locale, dan integrasi dalam proses (application)
├── cli/          # Pengujian perintah CLI aplikasi (Node)
├── project/      # Pemeriksaan konfigurasi root, metadata paket, penimpaan plugin, dan artefak build (Node)
├── fixtures/     # Fixture pengujian bersama (tanpa berkas pengujian)
├── helpers/      # Helper pengujian bersama (tanpa berkas pengujian)
├── setup/        # Berkas lingkungan Vitest dan setup global
└── playwright/   # Pengujian end-to-end pada peramban nyata (Playwright)
```

### Gerbang pnpm check dan konfigurasi Vitest lingkungan ganda

Jalankan `pnpm check` sebelum melakukan commit atau rilis untuk mengeksekusi gerbang rekayasa lengkap secara berurutan:

```text
pnpm check
  = pnpm check:packages          # Validasi dan jalankan skrip check di seluruh ./packages/**
  && pnpm nocobase openapi check # Validasi kontrak describeRoute, skema, dan cliRoute
  && pnpm lint                   # ESLint ditambah konvensi UI scripts/lint-ui.mjs
  && pnpm format:check           # Pemeriksaan format Prettier
  && pnpm typecheck              # Pemeriksaan tipe multi-tsconfig (client, server, tests)
  && pnpm test                   # Seluruh rangkaian pengujian Vitest
  && pnpm build                  # Build produksi penuh dan verifikasi dependensi server
```

Perlu diperhatikan bahwa `pnpm nocobase authorization check` dan `pnpm nocobase locales check` **tidak** termasuk dalam `pnpm check`; jalankan keduanya secara eksplisit saat mengubah izin atau berkas locale.

Berkas `vitest.config.ts` di root membagi pengujian ke dalam dua proyek Vitest:

| Proyek | Glob | Runtime dan konkurensi |
| --- | --- | --- |
| **`node`** | `tests/{server,database,cli,project}/**/*.test.{ts,tsx}` | Runtime Node; berkas pengujian dijalankan **secara paralel** secara bawaan, dengan `@nocobase/app-testing` menyiapkan direktori sementara dan basis data terisolasi untuk setiap aplikasi uji |
| **`client`** | `tests/client/**/*.test.{ts,tsx}` | Menggunakan `./tests/setup/application-environment.ts` kustom (`name: 'application'`, `viteEnvironment: 'ssr'`, mewarisi `jsdom`) dengan `setupFiles: ['./tests/setup/client-config.ts']` dan `server.deps.inline`, mendukung pengujian React berbasis mock maupun pengujian integrasi server Node nyata dalam satu proses |

### Pemeriksaan CLI diagnostik dan verifikasi tangkapan layar terisolasi

Selain rangkaian pengujian otomatis, NocoBase 3 menyediakan perintah diagnostik CLI dan verifikasi visual bawaan:

| Perintah | Cakupan dan catatan |
| --- | --- |
| `pnpm nocobase openapi check [--all \| --verbose \| --json]` | Memeriksa `describeRoute()`, skema bernama, serta `cliRoute({ action })` pada rute dengan `{ runToken: [] }` |
| `pnpm nocobase authorization check [--dir \| --json]` | Memverifikasi akses halaman, definisi sumber daya, preset, dan guard rute secara statis |
| `pnpm nocobase config check [--strict \| --connect \| --no-connect \| --json]` | Memvalidasi skema konfigurasi, interpolasi variabel lingkungan, serta konektivitas layanan secara opsional |
| `pnpm nocobase collections doctor [--connection \| --all \| --fix \| --json]` | Mendiagnosis penyimpangan antara tabel fisik dan cache metadata `database/<conn>/collections/`, lengkap dengan perbaikan otomatis opsional |
| `pnpm nocobase locales check [--json]` | **Hanya** membandingkan nama berkas `*.ts` antara `client/locales/` dan `server/locales/`; tidak memeriksa kunci terjemahan yang hilang (cakupan kunci diverifikasi oleh `tests/client/app-locale-coverage.test.ts`) |
| `pnpm nocobase plugin eject --status \| --check` | Menampilkan daftar unit plugin yang di-eject dan mendeteksi penyimpangan terhadap versi upstream |
| `pnpm nocobase commands --json` | Mencetak katalog perintah CLI yang ditemukan beserta sumbernya |
| `pnpm nocobase screenshot` | Menjalankan aplikasi dev terisolasi sekali pakai (`NOCOBASE_DEV_ISOLATED=true`) dan mengambil tangkapan layar lintas `--widths`, `--locales`, `--themes`, `--serve`, `--setup`, `--script`, `--sample-data`, dan `--guest` |

## Server dev lokal dan mode debugging

Jalankan `pnpm dev` (yang memanggil `pnpm nocobase dev`) untuk hot-reload full-stack dalam pengembangan sehari-hari. Untuk kolom log server dan pencatatan terstruktur, lihat [Logging](server/logging.md).

### Hot-reload full-stack, origin LAN, dan mode proxy jarak jauh

Pada mode full-stack bawaan, `pnpm dev` mengoordinasikan tiga komponen:

1. **Server dev klien Vite** (bawaan `127.0.0.1:5173`): Melayani modul HMR dan mem-proxy `/api` serta `/ws` ke entri server.
2. **Entri proxy koneksi Hono** (bawaan `127.0.0.1:13000`): Menjaga port yang menghadap peramban tetap stabil dan menyangga koneksi selama backend dimulai ulang.
3. **Worker server `tsx watch`** (port internal `14000`): Memulai ulang saat terjadi perubahan di `server/` dan `database/` dengan `APP_SHUTDOWN_TIMEOUT_MS=4000` (di bawah batas waktu `SIGKILL` 5 detik milik `tsx watch`) agar penghentian selesai dengan bersih.

Perilaku runtime utama dan flag debugging:

- **Kunci instans tunggal**: `storage/.dev-server.lock` mencegah dua server dev dijalankan secara tidak sengaja pada direktori yang sama; atur `NOCOBASE_DEV_ALLOW_MULTIPLE=true` jika Anda sengaja ingin menjalankan instans kedua.
- **Restart yang dipicu konfigurasi**: Menyunting `.env` atau `.env.local` akan memulai ulang Vite dan server sekaligus; menyunting `config.yml`, `package.json`, atau lockfile hanya memulai ulang server. Kendalikan penyegaran cache koleksi dengan `NOCOBASE_COLLECTIONS_REFRESH`.
- **Origin lokal dan LAN**: Mode dev secara otomatis menambahkan `localhost` dan `127.0.0.1` ke `BETTER_AUTH_TRUSTED_ORIGINS`. Saat melakukan pratinjau dari perangkat LAN lain, ikat alamat host dan tetapkan `APP_PUBLIC_ORIGIN` secara eksplisit agar tidak terjadi `403 INVALID_ORIGIN`:

```bash
APP_VITE_DEV_HOST=0.0.0.0 \
APP_SERVER_HOST=0.0.0.0 \
APP_PUBLIC_ORIGIN=http://192.168.50.145:13000 \
APP_VITE_HMR_HOST=192.168.50.145 \
pnpm dev
```

- **Mode proxy jarak jauh (`PROXY_TARGET_URL`)**: Atur `PROXY_TARGET_URL=https://staging.example.com` untuk mengembangkan klien terhadap backend jarak jauh. Mode proxy melewati server lokal dan kunci dev, mem-proxy `/api` dan `/ws` (termasuk WebSocket), menulis ulang `Origin`, `Referer`, serta `Domain`/`Path` cookie, dan memuat `#nocobase-runtime-config` dari HTML jarak jauh.

### Startup ketat, watcher polling, dan menghentikan proses dengan aman

- **Startup ketat (`NOCOBASE_STRICT_STARTUP=true`)**: Menonaktifkan watcher `.env`, `tsx watch`, proxy koneksi, serta watcher konfigurasi/dependensi, lalu langsung keluar (`process.exit(1)`) saat terjadi galat startup—berguna untuk skrip smoke test CI.
- **Watcher berkas berbasis polling (`CHOKIDAR_USEPOLLING=true` atau `1`)**: **Hanya aktif bila diaktifkan secara eksplisit** (tidak ada fallback otomatis), ditujukan untuk bind mount container atau sistem berkas jaringan tempat `inotify` tidak bekerja. Sesuaikan interval dengan `CHOKIDAR_INTERVAL` (bawaan `300` ms); mengaktifkan polling secara otomatis menetapkan `AGENT_ANNOTATIONS_ENABLED='false'`.
- **Menghentikan proses dev dengan aman**: Gunakan `Ctrl+C` di foreground, atau kirim `SIGTERM` ke PID pasti yang telah diverifikasi. Jangan pernah menjalankan perintah luas seperti `pkill -f` atau `killall` yang berisiko mematikan server dev di worktree lain.

## Pengujian server, basis data, dan multi-dialek

`@nocobase/app-testing/server` mengekspor ulang `@nocobase/db-testing/vitest`, sehingga pengujian server dan basis data cukup mengimpor dari satu titik masuk.

### Menggunakan createAppTest dan createDatabaseTest

- **`createAppTest()`**: Menjalankan aplikasi terisolasi (rute, autentikasi, otorisasi, container, dan basis data) serta menyuntikkan fixture `fetch`, `database`, `expectCollection`, dan fixture terkait lainnya. Atur granularitas siklus hidup melalui `scope: 'test' | 'file'`:

```ts
// tests/server/orders.test.ts
import { createAppTest } from '@nocobase/app-testing/server';
import { describe, expect } from 'vitest';
import { createServer } from '../../server/app.js';

const test = createAppTest({
  rootDir: process.cwd(),
  createServer,
});

describe('orders API', () => {
  test('menolak permintaan anonim dengan 401', async ({ fetch }) => {
    const res = await fetch('/api/orders');
    expect(res.status).toBe(401);
  });
});
```

- **`createDatabaseTest()`**: Menjalankan pengujian basis data atau Repository tanpa beban HTTP. `isolation: 'schema'` (bawaan) menjalankan migrasi dan seed pada basis data bersih untuk setiap pengujian serta mengisolasi kasus `test.concurrent` secara otomatis; `isolation: 'none'` berbagi satu `DatabaseManager` di seluruh berkas. Di balik layar, `createTestDatabase({ template: true })` meng-cache templat SQLite yang sudah dimigrasi agar rangkaian pengujian tetap cepat.

### Menguji migrasi, seed, dan rute yang di-eject

- **Verifikasi migrasi**: Gunakan `describeMigration()` dan `verifyMigration()` untuk memvalidasi `up()` / `down()` beserta snapshot skema hasilnya (lihat [Migrasi](database/migrations.md)).
- **Dataset pengujian**: Atur `APP_TEST_DATA=quality` atau `APP_TEST_DATA=perf` untuk memuat fixture seed yang lebih kaya (lihat [Seed](database/seeds.md)).
- **Regresi rute hasil eject**: Untuk rute API plugin yang diambil alih dengan `nocobase plugin eject`, panggil `requestOverriddenApiRoutesAnonymously()` untuk memastikan permintaan anonim tidak melewati autentikasi, serta `testEjectableRoutes()` untuk memeriksa kesesuaian pendaftaran (lihat [Kustomisasi kode sumber](../plugins/delivery/source-customization.md)).

### Eksekusi multi-dialek dan pembatasan kapabilitas

Pengujian yang dibangun di atas `@nocobase/app-testing/server` atau `@nocobase/db-testing` menggunakan SQLite secara bawaan dan dapat beralih ke PostgreSQL, MySQL, atau MariaDB melalui `NOCOBASE_TEST_DB_DIALECT` beserta variabel lingkungan koneksi yang sesuai.

Batasi perilaku khusus dialek menggunakan `testDatabaseCapabilities()` dan `test.skipIf(...)` alih-alih menuliskan nama dialek secara langsung:

```ts
import { testDatabaseCapabilities } from '@nocobase/app-testing/server';

const caps = testDatabaseCapabilities();
test.skipIf(!caps.supportsReturning)('mengembalikan kolom yang disisipkan melalui RETURNING', async () => {
  // ...
});
```

Pengelola dialek yang mengembangkan adaptor tingkat rendah juga dapat memakai `@nocobase/db-testkit`; lihat [Koneksi dan dialek](database/connections-and-dialects.md).

## Pengujian komponen klien dan perintah CLI

### Pengujian mock dan integrasi nyata dalam proses dengan renderWithApp

`@nocobase/app-testing/client` menyediakan `renderWithApp()` dan `answerApi()` untuk dua mode pengujian:

1. **Pengujian klien berbasis mock**: Berikan `fetch: answerApi(...)` untuk men-stub endpoint `/api/*` dan memeriksa validasi formulir, visibilitas `useCan()`, serta `toasts()`.
2. **Pengujian integrasi server nyata dalam satu proses**: Berkat `application-environment.ts`, Anda dapat meneruskan `server: testApp` nyata (dari `createTestApp()`) beserta `cookie` sesi langsung ke `renderWithApp()` untuk menguji alur lengkap dari React hingga basis data tanpa membuka soket jaringan maupun peramban:

```tsx
// tests/client/orders-page.test.tsx
import { answerApi, renderWithApp } from '@nocobase/app-testing/client';
import { screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

describe('OrdersPage', () => {
  it('memuat daftar pesanan dan menampilkan umpan balik toast', async () => {
    const view = await renderWithApp({
      initialPath: '/orders',
      fetch: answerApi({
        'GET /api/orders': () => ({ data: [], meta: { total: 0 } }),
      }),
    });

    expect(await screen.findByText(/orders/i)).toBeTruthy();
    expect(view.toasts()).toHaveLength(0);
  });
});
```

### Menguji perintah aplikasi dengan bindTestAppCommand

Tempatkan pengujian CLI di `tests/cli/` menggunakan `createTestAppConfig()`, `bindTestAppCommand()`, dan `runAppCommand()` dari `@nocobase/app-testing/cli`. `bindTestAppCommand()` sudah mengonfigurasi `configPath`, `storageDir`, dan `consoleLogStream: 'stderr'` secara otomatis—jangan menghubungkan `loadRuntime()` secara manual. Lihat [Menulis perintah aplikasi](cli/app-commands.md) untuk contoh pengujian lengkap.

## Pengujian end-to-end Playwright dan jebakan umum

Pengujian peramban end-to-end berada di `tests/playwright/*.test.ts` dan dikonfigurasi pada `playwright.config.ts` (`workers: 1`, `timeout: 120_000` ms), mencakup pengalihan login penuh, unggah/unduh berkas, pembaruan WebSocket langsung, dan regresi visual.

Waspadai beberapa jebakan yang sering terjadi berikut:

- **Lolos tanpa menjalankan uji akibat `passWithNoTests`**: Ketika `passWithNoTests: true` atau `--pass-with-no-tests` aktif, kesalahan ketik pada path berkas uji akan mencocokkan nol pengujian namun tetap keluar dengan kode `0`. Selalu periksa jumlah pengujian yang benar-benar dijalankan saat menargetkan satu berkas saja.
- **Pengaman komposisi minimal**: `tests/server/app-server.test.ts` menjalankan server dengan plugin minimal untuk memastikan kode inti tetap toleran bila layanan opsional seperti `authorizationToken` tidak tersedia. Lindungi akses ke token container opsional dengan `app.container.has(token)`.
- **Pemeriksaan kontrak proyek**: `tests/project/` menegakkan invarian `config.example.yml`, penimpaan plugin, dan build. Setelah menyunting skema konfigurasi atau skrip build, jalankan `pnpm check` atau jalankan ulang `tests/project/` bersama pemeriksaan [Build](build.md).

## Dokumentasi terkait

- Verifikasi bundel produksi `dist/`, dependensi native, dan upgrade templat: [Build](build.md)
- Tulis pengujian migrasi bolak-balik (`describeMigration`) dan uji idempotensi seed: [Migrasi basis data](database/migrations.md), [Seed dan data sampel](database/seeds.md)
- Uji rute kustom, tingkat autentikasi, dan batas izin peran: [Rute](server/routes.md), [Otorisasi](server/authorization.md)
- Praktik pengujian khusus plugin dan verifikasi sebelum publikasi: [Pengembangan plugin › Pengujian](../plugins/delivery/testing.md)
