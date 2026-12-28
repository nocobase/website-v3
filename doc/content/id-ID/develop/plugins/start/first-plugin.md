---
title: Menulis plugin pertama Anda
metaDescription: "Buat kerangka plugin announcements di dalam aplikasi NocoBase 3 dengan @nocobase/create-plugin, lalu bangun dan verifikasi rute API, halaman, menu, locale, pengujian, pendaftaran, dan build produksinya."
---

Panduan ini memandu Anda membuat dan mengimplementasikan plugin "announcements" di dalam aplikasi NocoBase 3 yang sudah ada: pengguna membuka Announcements dari menu sidebar, lalu halaman mengambil daftar pengumuman dari API plugin. Contoh ini mencakup Client dan Server sekaligus agar Anda merasakan proses pembuatan kerangka (scaffolding), implementasi, pengujian, pendaftaran, hingga build aplikasi penuh secara menyeluruh.

Mulailah dengan data pengumuman statis agar langkah awal tetap berfokus pada penyambungan arsitektur. Setelah berjalan, Anda dapat menambahkan tabel basis data, izin, dan konfigurasi menggunakan [Struktur plugin](plugin-structure.md) serta panduan ekstensi.

## 1. Membuat kerangka plugin dan menambahkan komponen UI

Mulailah dari aplikasi yang sudah terpasang dan dapat dijalankan sesuai [Membuat dan menjalankan aplikasi](../../../manual/start/create-and-start.md). **Jalankan seluruh perintah di bawah ini dari direktori root aplikasi; seluruh jalur berkas bersifat relatif terhadap root tersebut.**

Gunakan `@nocobase/create-plugin` untuk membuat kerangka plugin dengan kapabilitas `--with` secara eksplisit. Pratinjau rencana pembuatan dengan `--dry-run --json` terlebih dahulu, lalu jalankan tanpa `--dry-run` untuk menulis berkas dan memasang dependensi:

```bash
# Pratinjau berkas yang dihasilkan dan perubahan workspace root tanpa menulis ke disk
pnpm create @nocobase/plugin@beta announcements \
  --with client.routes --with client.locales --with server.routes \
  --dry-run --json

# Buat plugin dan sinkronkan dependensi
pnpm create @nocobase/plugin@beta announcements \
  --with client.routes --with client.locales --with server.routes
```

Generator akan menyiapkan paket secara otomatis:

- Membuat `packages/app-plugin-announcements/` (versi `3.0.0-beta.0`, `private: true` untuk plugin lokal aplikasi), menurunkan entri `./client` dan `./server` dari kapabilitas yang dipilih, serta menghasilkan konfigurasi bersama (`oxlint.config.ts`, `vitest.config.ts`, `tsconfig.json`).
- Menambahkan direktori ke `pnpm-workspace.yaml`, menambahkan `"@nocobase/app-plugin-announcements": "workspace:*"` ke `package.json` aplikasi, menyelesaikan versi dependensi yang kompatibel dari aplikasi, dan menjalankan `pnpm install`.
- Nama singkat seperti `announcements` secara default menghasilkan `@nocobase/app-plugin-announcements`; kirimkan nama lengkap dengan scope (seperti `@my-company/app-plugin-announcements`) untuk mempertahankan scope organisasi Anda (direktori tetap `packages/app-plugin-announcements/`). Lihat [Struktur plugin](plugin-structure.md) untuk semua 12 kapabilitas dan [Referensi CLI](../../reference/cli.md) untuk semua flag generator.

Pertahankan berkas `client/plugin.ts`, `server/plugin.ts`, dan kedua berkas `index.ts` yang dihasilkan. Selanjutnya, pasang komponen wadah halaman (page container) dan header dari UI Library NocoBase ke `client/components/` milik plugin sendiri:

```bash
pnpm --filter @nocobase/app-plugin-announcements exec shadcn add \
  @nocobase/page-container @nocobase/page-header
```

Tinjau `package.json` milik plugin: tempatkan paket runtime client (`react` dan helper client yang ditambahkan shadcn seperti `cn`) di `peerDependencies` menggunakan rentang versi yang kompatibel, serta pertahankan paket runtime server seperti `hono` di `dependencies`. Jalankan `pnpm install` di root aplikasi untuk menyinkronkan lockfile.

## 2. Menambahkan rute API pengumuman

Buat `packages/app-plugin-announcements/shared/announcement.ts` untuk tipe bersama:

```ts
export interface Announcement {
  readonly id: string;
  readonly title: string;
  readonly content: string;
}
```

Buat `packages/app-plugin-announcements/server/routes/schemas.ts` untuk skema respons OpenAPI:

```ts
import type { ApiSchema } from '@nocobase/app-server/router';

export const announcementSchema: ApiSchema = {
  type: 'object',
  required: ['id', 'title', 'content'],
  properties: {
    id: { type: 'string', description: 'ID pengumuman.' },
    title: { type: 'string', description: 'Judul pengumuman.' },
    content: { type: 'string', description: 'Isi pengumuman.' },
  },
};
```

Ganti daftar rute kosong di `packages/app-plugin-announcements/server/routes/index.ts`:

```ts
import type { AppPluginApplication } from '@nocobase/app-server/plugins';
import {
  defineApiRoutes,
  describeRoute,
  listResponse,
  type AppApiRouteContribution,
} from '@nocobase/app-server/router';
import { Hono } from 'hono';

import type { Announcement } from '../../shared/announcement.js';
import { announcementSchema } from './schemas.js';

const announcements: Announcement[] = [
  { id: 'welcome', title: 'Welcome', content: 'Your first plugin is ready.' },
];

export const apiRoutes: AppApiRouteContribution<AppPluginApplication> =
  defineApiRoutes(() => {
    const router = new Hono();
    router.get(
      '/announcements',
      describeRoute({
        operationId: 'announcementsList',
        summary: 'List public announcements',
        tags: ['Announcements'],
        security: [],
        responses: { 200: listResponse(announcementSchema) },
      }),
      (context) =>
        context.json({
          data: announcements,
          meta: { total: announcements.length },
        }),
    );
    return router;
  });

const routes: readonly AppApiRouteContribution<AppPluginApplication>[] = [
  apiRoutes,
];
export default routes;
```

`defineApiRoutes()` memasang router di bawah prefiks API aplikasi, jadi deklarasikan `/announcements` tanpa path dasar maupun `/api`. Karena contoh ini mengembalikan item publik yang statis, `security: []` ditetapkan secara eksplisit; saat mengubahnya ke data internal, terapkan autentikasi dan otorisasi di sisi server alih-alih mengandalkan penjaga halaman di sisi client.

## 3. Membangun halaman pengumuman

Buat `packages/app-plugin-announcements/client/pages/announcements.tsx`:

```tsx
import { useApiClient } from '@nocobase/app-client';
import { useTranslation } from '@nocobase/i18n/client';
import { useEffect, useState, type ReactElement } from 'react';

import { PageContainer } from '#components/page-container';
import { PageHeader } from '#components/page-header';
import type { Announcement } from '../../shared/announcement.js';

export default function AnnouncementsPage(): ReactElement {
  const api = useApiClient();
  const { t } = useTranslation('@nocobase/app-plugin-announcements');
  const [items, setItems] = useState<Announcement[] | null>(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    let active = true;
    void api.request<{ data: Announcement[] }>({ path: 'announcements' }).then(
      ({ data }) => {
        if (active) setItems(data);
      },
      () => {
        if (active) setFailed(true);
      },
    );
    return () => {
      active = false;
    };
  }, [api]);

  return (
    <PageContainer>
      <PageHeader title={t('title')} />
      {failed ? (
        <p role='alert'>{t('error')}</p>
      ) : items === null ? (
        <p role='status'>{t('loading')}</p>
      ) : items.length === 0 ? (
        <p>{t('empty')}</p>
      ) : (
        <ul className='space-y-4'>
          {items.map((item) => (
            <li key={item.id} className='rounded-lg border p-4'>
              <h2 className='font-semibold'>{item.title}</h2>
              <p className='mt-2 text-sm text-muted-foreground'>
                {item.content}
              </p>
            </li>
          ))}
        </ul>
      )}
    </PageContainer>
  );
}
```

- `useApiClient()` menggunakan kembali API client milik aplikasi host; `path` bersifat relatif terhadap root API tanpa menuliskan origin atau `/main/api` secara statis.
- Mengirimkan nama paket plugin ke `useTranslation('@nocobase/app-plugin-announcements')` menjamin resolusi namespace meskipun dirender di luar subtree rute milik plugin sendiri.
- `#components/*` diselesaikan melalui `package.json#imports` milik plugin sendiri, sehingga tetap independen dari internal aplikasi host.

## 4. Mendaftarkan rute menu dan locale

Ganti `packages/app-plugin-announcements/client/routes.ts`:

```ts
import {
  defineAppRoutes,
  type AppClientRouteContribution,
} from '@nocobase/app-client/plugins';

const routes: readonly AppClientRouteContribution[] = [
  defineAppRoutes([
    {
      name: 'announcements',
      path: '/announcements',
      auth: 'required',
      authz: 'skip',
      navigation: { title: 'title' },
      componentLoader: () => import('./pages/announcements.js'),
    },
  ]),
];
export default routes;
```

`navigation` menambahkan entri menu sidebar dan `componentLoader` memuat halaman secara lazy; hilangkan prefiks mount aplikasi (seperti `/main`). `auth: 'required'` mewajibkan pengguna masuk, sementara `authz: 'skip'` melewati pemeriksaan izin halaman terpisah untuk contoh awal ini.

Kerangka plugin menghasilkan semua 12 berkas locale yang didukung di bawah `client/locales/` yang diketik dari `en-US`. Perbarui `packages/app-plugin-announcements/client/locales/en-US.ts`:

```ts
import type { LocaleResource } from '@nocobase/i18n';

const enUS = {
  title: 'Announcements',
  loading: 'Loading announcements…',
  empty: 'No announcements yet.',
  error: 'Could not load announcements. Please refresh to try again.',
};
export type AnnouncementsResource = LocaleResource<typeof enUS>;
export default enUS;
```

Perbarui `packages/app-plugin-announcements/client/locales/zh-CN.ts`:

```ts
import type { AnnouncementsResource } from './en-US.js';

const zhCN: AnnouncementsResource = {
  title: '公告栏',
  loading: '正在加载公告…',
  empty: '暂无公告。',
  error: '公告加载失败，请刷新页面重试。',
};
export default zhCN;
```

Untuk contoh lokal ini, pangkas `packages/app-plugin-announcements/client/locales/index.ts` agar hanya berisi bahasa yang Anda terjemahkan dan hapus berkas yang tidak digunakan (untuk plugin yang dipublikasikan, lengkapi semua 12 bahasa yang didukung):

```ts
import type { LocaleLoaders } from '@nocobase/i18n';

const locales: LocaleLoaders = {
  'en-US': () => import('./en-US.js'),
  'zh-CN': () => import('./zh-CN.js'),
};
export default locales;
```

## 5. Menulis pengujian dan menjalankan pemeriksaan plugin

Ganti asersi rute kosong bawaan kerangka dengan pengujian perilaku yang sesungguhnya.

Perbarui `packages/app-plugin-announcements/tests/server/routes.test.ts`:

```ts
import {
  findApiDocumentSchemaProblems,
  findUndeclaredApiRoutes,
  generateApiDocument,
} from '@nocobase/app-server/router';
import { describe, expect, it } from 'vitest';

import { apiRoutes } from '../../server/routes/index.js';

describe('announcements API', () => {
  it('returns public announcements without credentials', async () => {
    const router = await apiRoutes.createRouter(undefined);
    const response = await router.request('/announcements');
    expect(response.status).toBe(200);
    expect(await response.json()).toEqual({
      data: [
        {
          id: 'welcome',
          title: 'Welcome',
          content: 'Your first plugin is ready.',
        },
      ],
      meta: { total: 1 },
    });
    expect(findUndeclaredApiRoutes(router)).toEqual([]);
    const document = await generateApiDocument(router, {
      info: { title: 'Announcements', version: '1' },
    });
    expect(findApiDocumentSchemaProblems(document)).toEqual([]);
    expect(
      (await router.request('/announcements', { method: 'POST' })).status,
    ).toBe(404);
  });
});
```

Perbarui `packages/app-plugin-announcements/tests/client/routes.test.ts`:

```ts
import { describe, expect, it } from 'vitest';

import routes from '../../client/routes.js';

describe('announcements navigation', () => {
  it('declares the page and menu', () => {
    expect(routes).toMatchObject([
      {
        parent: 'app',
        routes: [
          {
            name: 'announcements',
            path: '/announcements',
            auth: 'required',
            authz: 'skip',
            navigation: { title: 'title' },
          },
        ],
      },
    ]);
  });
});
```

Buat `packages/app-plugin-announcements/tests/client/page.test.tsx` untuk mencakup status memuat, tampilan data, status kosong, dan penanganan kegagalan:

```tsx
import { answerApi, renderWithApp } from '@nocobase/app-testing/client';
import { screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import announcements from '../../client/index.js';
import AnnouncementsPage from '../../client/pages/announcements.js';

const options = {
  plugins: [announcements()],
  namespace: '@nocobase/app-plugin-announcements',
  locale: 'en-US',
};

describe('announcements page', () => {
  it('requests the API and displays announcements', async () => {
    await renderWithApp(<AnnouncementsPage />, {
      ...options,
      fetch: answerApi((call) => {
        expect(call).toMatchObject({ method: 'GET', path: 'announcements' });
        return {
          data: [{ id: 'one', title: 'Test announcement', content: 'Hello!' }],
          meta: { total: 1 },
        };
      }),
    });
    expect(await screen.findByText('Test announcement')).toBeInTheDocument();
    expect(
      screen.getByRole('heading', { name: 'Announcements' }),
    ).toBeInTheDocument();
  });

  it('shows an empty state', async () => {
    await renderWithApp(<AnnouncementsPage />, {
      ...options,
      fetch: answerApi(() => ({ data: [], meta: { total: 0 } })),
    });
    expect(await screen.findByText('No announcements yet.')).toBeInTheDocument();
  });

  it('shows an API failure', async () => {
    await renderWithApp(<AnnouncementsPage />, {
      ...options,
      fetch: answerApi(() => new Response(null, { status: 500 })),
    });
    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Could not load announcements',
    );
  });
});
```

Format kode dan jalankan gerbang kualitas lengkap milik plugin (Oxlint, Prettier, TypeScript, Vitest, dan build):

```bash
pnpm --filter @nocobase/app-plugin-announcements format
pnpm --filter @nocobase/app-plugin-announcements check
```

## 6. Mendaftarkan di aplikasi serta memverifikasi runtime dan build

Memasang dependensi workspace hanya membuat paket dapat diselesaikan oleh resolver; pemuatan saat runtime memerlukan pendaftaran eksplisit di dalam aplikasi. Pratinjau terlebih dahulu, lalu terapkan dengan `--no-install` karena dependensi workspace sudah terpasang:

```bash
pnpm nocobase plugin register @nocobase/app-plugin-announcements --no-install --dry-run
pnpm nocobase plugin register @nocobase/app-plugin-announcements --no-install
```

CLI akan menambahkan plugin ke `client/plugins.ts` dan `server/plugins.ts` sambil mempertahankan entri yang sudah ada. Jalankan atau mulai ulang dev server:

```bash
pnpm dev
```

Masuk ke aplikasi dan buka **Announcements** dari sidebar (dengan asumsi path mount default `/main`):

| Pemeriksaan | Hasil yang diharapkan |
| --- | --- |
| `/main/announcements` | Menampilkan `Welcome` dan `Your first plugin is ready.` |
| `/main/api/announcements` | Mengembalikan `{ data, meta: { total: 1 } }` tanpa kredensial |
| Ganti locale | Judul menu dan teks UI berganti sementara data server tetap utuh |

Terakhir, verifikasi build aplikasi secara penuh (yang mengompilasi plugin workspace lokal secara berurutan dan membundelnya ke dalam `dist/vendor/`):

```bash
pnpm build
```

## Langkah selanjutnya

- Tinjau tata letak direktori lengkap, seluruh 12 kapabilitas `--with`, ekspor, dan aturan dependensi: [Struktur plugin](plugin-structure.md)
- Tambahkan tabel basis data, izin server, konfigurasi kustom, atau perintah CLI: [Ekstensi basis data](../extensions/database.md), [Ekstensi Server](../extensions/server.md), [Ekstensi Client](../extensions/client.md), [Ekstensi konfigurasi](../extensions/configuration.md)
- Bagikan dan kelola versi di berbagai aplikasi: [Build dan publikasi](../delivery/build-and-publish.md)
