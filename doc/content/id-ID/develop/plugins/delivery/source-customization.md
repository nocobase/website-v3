---
title: Kustomisasi kode sumber
metaDescription: "Aktifkan override nocobase plugin eject yang aman untuk halaman dan API plugin NocoBase 3 menggunakan manifest package.json nocobase.ejectable, ekspor publik page-kit dan route-kit, aturan pengemasan kode sumber, serta pemeriksaan validateEjectableManifest() dan testEjectableRoutes()."
---

Setelah plugin mendeklarasikan unit yang dapat di-eject, aplikasi pengguna dapat menjalankan `pnpm nocobase plugin eject` untuk menyalin kode sumber satu halaman plugin atau satu endpoint API ke `client/overrides/` atau `server/overrides/` lalu menyesuaikannya sesuai kebutuhan tanpa harus melakukan fork terhadap seluruh plugin. Halaman, layanan, model data, dan pembaruan versi plugin lainnya tetap berasal dari paket yang terpasang.

## Cara kerja dan kontrak kompatibilitas

Saat aplikasi pengguna menjalankan `pnpm nocobase plugin eject <plugin> <unit>`, CLI menuliskan header asal pada baris pertama berkas salinan (mencatat nama paket hulu, versi, path sumber, 12 karakter pertama hash SHA-256, dan nama unit) serta menghasilkan ulang `client/overrides/index.ts` atau `server/overrides/index.ts`:

```bash
pnpm nocobase plugin eject <plugin> --list     # Tampilkan daftar unit yang dapat di-eject milik plugin
pnpm nocobase plugin eject <plugin> <unit>     # Eject satu halaman atau satu endpoint API
pnpm nocobase plugin eject --status            # Periksa salinan hasil eject dan perubahan versi hulu
pnpm nocobase plugin eject --check             # Verifikasi konsistensi pendaftaran override
```

Agar kode sumber hasil eject langsung berjalan di aplikasi pengguna dan mudah digabungkan setelah upgrade plugin, plugin wajib memenuhi tiga kontrak berikut:

- **Salin dan langsung jalan**: Setiap berkas dalam manifest lulus pemeriksaan tipe dan dapat berjalan setelah disalin ke pohon aplikasi, tanpa perlu mengubah jalur impor secara manual.
- **Pertahankan logika bersama di ekspor publik**: Simpan pemuatan data, manajemen state, skema Zod, penjaga izin, dan pemetaan galat pada ekspor subpath publik milik plugin agar salinan hasil eject menerima perbaikan bug secara otomatis saat plugin diperbarui.
- **Kontrak kompatibilitas publik**: Kunci unit dalam manifest, metode HTTP dan path endpoint, serta simbol publik yang diimpor oleh berkas unit semuanya termasuk kontrak publik. Merusaknya akan menyebabkan kegagalan build atau runtime pada aplikasi yang telah melakukan eject terhadap unit tersebut.

## Mendeklarasikan `nocobase.ejectable` di `package.json`

Deklarasikan halaman dan rute API yang dapat dikustomisasi di bawah `nocobase.ejectable` pada `package.json` plugin:

- **`nocobase.ejectable.client`**: Memetakan setiap `name` rute Client yang terdaftar ke path sumber relatif terhadap root plugin di bawah `client/` (`.ts`, `.tsx`, `.js`, atau `.jsx`, tidak pernah `.d.ts`). Nama unit harus berupa pengenal yang valid (tanda hubung diperbolehkan di sisi client); beberapa rute terkait (seperti halaman buat dan edit) boleh mengarah ke berkas sumber yang sama.
- **`nocobase.ejectable.server`**: Memetakan `operationId` OpenAPI milik setiap endpoint ke path sumber relatif terhadap root plugin di bawah `server/`. Nama unit harus berupa pengenal JavaScript yang valid (**tanpa tanda hubung**), karena indeks override server yang dihasilkan aplikasi mengimpor setiap salinan menggunakan nama tersebut sebagai pengenal variabel impor.
- Di dalam satu plugin yang sama, nama unit tidak boleh bentrok antara `client` dan `server`.

```json
{
  "name": "@my-company/app-plugin-announcements",
  "nocobase": {
    "ejectable": {
      "client": {
        "announcementsList": "client/pages/announcements/list.tsx",
        "announcementDetail": "client/pages/announcements/detail.tsx"
      },
      "server": {
        "announcementsList": "server/routes/announcements/list.ts",
        "announcementsCreate": "server/routes/announcements/create.ts"
      }
    }
  }
}
```

## Aturan penulisan kode sumber yang dapat di-eject

`validateEjectableManifest()` menganalisis berkas yang terdaftar secara statis menggunakan parser AST tanpa menjalankan kode plugin atau mewajibkan dependensi terpasang terlebih dahulu. Setiap berkas yang dideklarasikan sebagai unit yang dapat di-eject wajib memenuhi empat aturan berikut.

### Server: satu endpoint per berkas

Setiap berkas dalam `nocobase.ejectable.server` wajib mengekspor default kontribusi `defineApiRoutes(({ container }) => new Hono()...)` dan **hanya mendaftarkan satu endpoint**:

- Tuliskan path lengkap di bawah `/api` (misalnya, `/announcements` atau `/announcements/:id`).
- Sertakan seluruh middleware langsung pada pemanggilan metode endpoint (`.get()`, `.post()`, `.patch()`, `.put()`, `.delete()`), dengan menempatkan penjaga autentikasi dan otorisasi di urutan pertama (kecuali pada endpoint yang memang disengaja untuk publik).
- **Jangan pernah memanggil `.use()`** dan jangan pernah mendaftarkan rute wildcard; handler `.onError()` tingkat router diperbolehkan.
- Pertahankan `server/routes/index.ts` sebagai array kontribusi rute yang terurut, memasang segmen path tetap (seperti `/announcements/options`) sebelum path berparameter sejajarnya (`/announcements/:id`).

```ts
// server/routes/announcements/list.ts
import type { AppPluginApplication } from '@nocobase/app-server/plugins';
import {
  apiErrorResponses,
  apiValidator,
  defineApiRoutes,
  describeRoute,
  listResponse,
  type AppApiRouteContribution,
} from '@nocobase/app-server/router';
import { Hono } from 'hono';
import {
  AnnouncementSchema,
  guardAnnouncements,
  handleAnnouncementApiError,
  ListAnnouncementsQuery,
  requireSignIn,
} from '@my-company/app-plugin-announcements/server/route-kit';
import { announcementServiceToken } from '@my-company/app-plugin-announcements/server/tokens';

const announcementsList: AppApiRouteContribution<AppPluginApplication> =
  defineApiRoutes(({ container }) => {
    const service = container.resolve(announcementServiceToken);
    return new Hono()
      .onError(handleAnnouncementApiError)
      .get(
        '/announcements',
        requireSignIn(container, { scopedKeys: true }),
        guardAnnouncements(container, 'view'),
        describeRoute({
          tags: ['Announcements'],
          summary: 'List announcements',
          operationId: 'announcementsList',
          responses: {
            200: listResponse(AnnouncementSchema),
            ...apiErrorResponses,
          },
        }),
        apiValidator('query', ListAnnouncementsQuery),
        async (context) => {
          const query = context.req.valid('query');
          const result = await service.list(query);
          return context.json({
            data: result.items,
            meta: { total: result.total },
          });
        },
      );
  });

export default announcementsList;
```

### Client: jaga halaman tetap berupa komposisi ringan

Pindahkan pengambilan data, state pengiriman formulir, logika validasi, dan blok yang dapat digunakan ulang ke dalam hook serta komponen yang diekspor secara publik. Biarkan berkas halaman sendiri hanya bertanggung jawab merakit modul-modul tersebut dan mengekspor default komponen halaman, sambil menyediakan titik ekstensi pada hook (seperti menambah kolom atau meneruskan `extraFields` / `validate`).

### Impor berdasarkan nama paket dan gunakan ulang `page-kit` serta `route-kit`

Begitu sebuah berkas disalin ke pohon aplikasi, path relatif yang mengarah ke modul privat plugin akan langsung rusak:

- **Tanpa impor relatif privat**: Impor kapabilitas bersama dari subpath publik plugin menggunakan nama paket lengkap (umumnya `<package>/client` atau `<package>/client/page-kit` di client, serta `<package>/server/route-kit` ditambah `<package>/server/tokens` di server). Ekspor skema permintaan dan respons sebagai objek Zod agar aplikasi dapat memperluas field dengan `.extend()`.
- **Gunakan alias `#` hanya di sisi client**: Halaman client boleh mengimpor modul bersama milik aplikasi `#components/*`, `#hooks/*`, dan `#lib/*`. Berkas rute server tidak boleh mengimpor alias `#` (validasi akan melaporkan `server-package-import`), karena aplikasi tidak menyediakan alias `#` di sisi server.
- Jika sebuah berkas memakai impor relatif yang mengarah ke salah satu berkas entri publik paket yang dideklarasikan di `exports`, `plugin eject` akan otomatis menulis ulang menjadi nama paket saat penyalinan. Meskipun demikian, tulis impor menggunakan nama paket secara langsung agar kode sumber plugin dan salinan hasil eject tetap identik.

### Deklarasikan namespace terjemahan secara eksplisit

Setiap komponen halaman yang merender string terjemahannya sendiri wajib meneruskan nama paket plugin secara eksplisit sebagai namespace `useTranslation()`:

```tsx
import { useTranslation } from '@nocobase/i18n/client';

export default function AnnouncementsListPage() {
  const { t } = useTranslation('@my-company/app-plugin-announcements');
  // ...
}
```

Begitu halaman disalin ke `client/overrides/` aplikasi, namespace default-nya tidak lagi dapat disimpulkan dari path direktorinya; meneruskan namespace secara eksplisit memastikan terjemahan termuat dengan benar dan dikenali oleh pemeriksaan locale aplikasi. Halaman yang hanya menyusun komponen turunan atau merender pengalihan (redirect) tanpa merender teks sendiri tidak perlu memanggil `useTranslation()`.

### Batas rute yang tidak cocok untuk override ejectable

Halaman bisnis dan endpoint bisnis `/api` standar sebaiknya seluruhnya disertakan dalam `nocobase.ejectable`. Hanya rute upgrade WebSocket tingkat rendah, dispatcher dinamis runtime, callback protokol OAuth/OIDC native, dan endpoint aset build statis yang perlu dikecualikan dari `nocobase.ejectable.server`.

## Aturan pengemasan untuk kode sumber dan `dist`

Saat mengemas dan memublikasikan plugin yang mendeklarasikan `nocobase.ejectable`, sertakan kode sumber `client/` dan `server/` berdampingan dengan `dist/` hasil kompilasi, sambil **selalu mengecualikan kode sumber `database/`**:

| Field `package.json` | Persyaratan plugin ejectable |
| --- | --- |
| `files` | Sertakan `"client"`, `"server"`, dan `"dist"` (ditambah `"shared"` dan `"skills"` sesuai kebutuhan), serta kecualikan `"!dist/client/**/*.js"` dan `"!dist/client/**/*.js.map"`; **selalu kecualikan `"database"` dan `"CHANGELOG.md"`** |
| `exports` | Entri kode sumber pengembangan (`./server`, `./server/route-kit`, `./client`, `./client/page-kit`, `./package.json`) |
| `publishConfig.exports` | Setiap entri `./client*` mempertahankan `./dist/client/...d.ts` untuk `types` dan mengarahkan `import` ke kode sumber `./client/...ts`; setiap entri `./server*` mengarahkan baik `types` maupun `import` ke hasil kompilasi `./dist/server/...` |
| `imports` dan `publishConfig.imports` | Petakan `#components/*`, `#hooks/*`, dan `#lib/*` ke `./client/.../*.js` agar resolusi modul tetap konsisten di workspace maupun paket terpasang |

```json
{
  "files": [
    "client",
    "server",
    "shared",
    "dist",
    "!dist/client/**/*.js",
    "!dist/client/**/*.js.map",
    "README.md",
    "skills"
  ],
  "publishConfig": {
    "access": "public",
    "exports": {
      "./server": {
        "types": "./dist/server/index.d.ts",
        "import": "./dist/server/index.js"
      },
      "./server/route-kit": {
        "types": "./dist/server/route-kit.d.ts",
        "import": "./dist/server/route-kit.js"
      },
      "./client": {
        "types": "./dist/client/index.d.ts",
        "import": "./client/index.ts"
      },
      "./client/page-kit": {
        "types": "./dist/client/page-kit.d.ts",
        "import": "./client/page-kit.ts"
      },
      "./package.json": "./package.json"
    }
  }
}
```

> **Mengapa kode sumber `server/` dapat disertakan sementara kode sumber `database/` wajib dikecualikan**: Runtime server tidak lagi memindai `server/` berdasarkan path sistem berkas, sehingga kode sumber `server/` yang disertakan hanya digunakan untuk salinan `nocobase plugin eject` dan tidak menutupi `dist/server/`. Migrasi dan seed basis data masih dimuat berdasarkan path relatif terhadap `baseDir`, sehingga paket yang dipublikasikan hanya boleh berisi `dist/database/` dan `.manifest.json` hasil kompilasi.

## Validasi otomatis

Kombinasikan `validateEjectableManifest()` dan `testEjectableRoutes()` di dalam pengujian plugin untuk menjaga aturan manifest statis sekaligus keamanan akses anonim per endpoint:

```ts
// tests/server/ejectable.test.ts
import path from 'node:path';
import { validateEjectableManifest } from '@nocobase/app-testing/cli';
import { testEjectableRoutes } from '@nocobase/app-testing/server';
import { authenticationToken } from '@nocobase/app-plugin-authentication';
import { authorizationToken } from '@nocobase/app-plugin-authorization';
import { describe, expect, it } from 'vitest';
import packageMetadata from '../../package.json' with { type: 'json' };
import plugin from '../../server/plugin.js';

describe('ejectable units', () => {
  it('passes static ejectable manifest validation', async () => {
    const problems = await validateEjectableManifest(
      path.resolve(import.meta.dirname, '../..'),
    );
    expect(problems).toEqual([]);
  });

  // Pasang setiap endpoint yang dapat di-eject satu per satu dan verifikasi permintaan anonim tidak dapat melewati autentikasi untuk mencapai layanan bisnis
  testEjectableRoutes({
    units: packageMetadata.nocobase.ejectable.server,
    load: (file) => import(/* @vite-ignore */ `../../${file}`),
    mounted: plugin.routes,
    authentication: authenticationToken,
    authorization: authorizationToken,
  });
});
```

`validateEjectableManifest()` mengembalikan kode galat terstruktur berikut:

| Kode galat | Arti |
| --- | --- |
| `manifest-missing` / `manifest-invalid` | `nocobase.ejectable` tidak ada, grup sisi tidak valid, nama unit tidak valid atau duplikat lintas sisi, atau path berkas keluar batas |
| `file-missing` / `file-unreadable` | Berkas yang terdaftar tidak ada atau mengandung galat sintaks |
| `relative-import` | Berkas mengandung impor relatif yang bukan merupakan entri publik |
| `server-package-import` | Berkas server yang dapat di-eject mengimpor alias `#` |
| `server-use` | Berkas server yang dapat di-eject memanggil `.use()` alih-alih menyertakan middleware langsung pada satu endpoint |

## Dokumentasi terkait

- Aturan eject dan override di sisi aplikasi: [Rute](../../app/server/routes.md), [Halaman dan menu](../../app/client/pages-and-menus.md), [Referensi CLI](../../reference/cli.md)
- Pengujian dan publikasi plugin: [Pengujian](testing.md), [Build dan publikasi](build-and-publish.md)
