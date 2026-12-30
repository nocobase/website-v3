---
title: Izin dan batasan
metaDescription: "Implementasikan kontrol akses portal pada otorisasi terpadu NocoBase 3 menggunakan model lima lapis, penegakan otomatis sakelar utama portalAccess, izin halaman definePortalRoutes, sumber daya portalSurface dan kebijakan baris, batas API key dan Agen, serta batasan isolasi."
---

Multi-portal dibangun langsung di atas akun, peran, dan mesin otorisasi terpadu milik aplikasi—tidak diperlukan sistem identitas terpisah. Di atas model **akses halaman × operasi bisnis** milik aplikasi, setiap portal menambahkan satu **sakelar utama** dan mengisolasi seluruh operasi bisnisnya pada sebuah `surface` otorisasi tersendiri. Untuk konsep dasar otorisasi, lihat [Otorisasi](../app/server/authorization.md) dan [Autentikasi dan otorisasi](../app/client/auth.md); untuk penyambungan endpoint, lihat [Ekstensi server](extensions/server.md).

## Model akses lima lapis dan sakelar utama

Akses portal ditegakkan melalui lima lapisan yang berbeda:

| Lapisan | Pengenal dan mekanisme | Tanggung jawab |
| --- | --- | --- |
| **Administrasi portal** | `pageAccess('settings.portals')` dan `multiPortal.management` (`read`, `install`, `uninstall`) | Mengontrol tampilan, pemasangan (`risk: 'sensitive'`), pengaktifan/penonaktifan, dan pencopotan (`risk: 'high'`) portal di **System settings › Portals** |
| **Sakelar utama portal** | `portalAccess(portalId)` | Ketika mati, menyembunyikan portal dan memblokir seluruh halaman serta operasi bisnis—baik untuk manusia, API key, maupun Agen |
| **Akses halaman client** | `pageAccess('<key>')` di dalam `definePortalRoutes`, atau `portalAllPagesAccess(portalId)` yang diberikan kepada peran | Mengontrol navigasi browser dan akses URL (khusus manusia; tidak pernah dimiliki API key atau Agen) |
| **Operasi bisnis** | `authz.resources.define({ surface: portalSurface(portalId), ... })` | Mengontrol endpoint server dan visibilitas aksi client di dalam portal |
| **Kebijakan data tingkat baris** | `c.var.authz.policy(action)` → `db.repository(...).withPolicy(policy)` | Membatasi rekaman dan bidang yang diizinkan meskipun beberapa portal berbagi layanan atau basis data |

Ketika `portalCenterService.register(...)` mendaftarkan portal di server, Multi-portal otomatis mendaftarkan surface otorisasinya `portalSurface(portalId)` (`portal:<portalId>`) serta menegakkan pemeriksaan sakelar utama dan ketersediaan di empat tempat—pengembang portal tidak perlu menulis pemeriksaan sakelar secara manual:

1. **Rute root portal** (`/portals/<key>`): `PortalGate` memblokir akses apabila portal belum terpasang atau tidak aktif, pemanggil tidak memiliki sakelar utama, atau pemanggil tidak dapat membuka minimal satu halaman.
2. **Daftar My portals** (`GET /api/portalCenter/myPortals`): Server hanya mengembalikan portal yang terpasang, aktif, dan berhak diakses (`entitled`) yang sakelar utamanya dimiliki pemanggil, dan browser menyaringnya lebih lanjut hanya untuk portal dengan minimal satu halaman yang diizinkan.
3. **Dispatcher API** (`/api/portals/<key>/*`): Memverifikasi autentikasi, pemasangan, sakelar utama, status aktif, dan entitlement host sebelum meneruskan ke handler rute portal.
4. **Hook `beforeAuthorize` pada surface**: Berjalan sebelum setiap pemeriksaan aksi pada `portalSurface(portalId)` dari titik masuk mana pun—rute HTTP di dalam maupun di luar `/api/portals/<key>`, API key, Agen dalam aplikasi, tugas latar belakang, atau `snapshot()`—memeriksa entitlement host, pemasangan, status aktif, dan `portalAccess(portalId)`. Ketika portal dinonaktifkan, dicopot, atau tidak berhak diakses (`unentitled`), akses ditolak bahkan untuk administrator tanpa batasan (`root`).

## Mendeklarasikan izin halaman client

Impor `definePortalRoutes`, `pageAccess`, dan `actionAccess` dari `@nocobase/app-plugin-multi-portal/client/routes` di dalam `client/routes.ts` dan berikan `{ manifest, layout?, routes }`:

```ts
// client/routes.ts
import {
  actionAccess,
  definePortalRoutes,
  pageAccess,
} from '@nocobase/app-plugin-multi-portal/client/routes';
import { AlertTriangle, Boxes, LayoutDashboard, LifeBuoy } from 'lucide-react';
import manifest from '../package.json' with { type: 'json' };

export default definePortalRoutes({
  manifest,
  layout: () => import('./layout.js'),
  routes: [
    {
      name: 'overview',
      path: '',
      authz: pageAccess('overview'),
      navigation: { title: 'nav.overview', icon: LayoutDashboard, order: 10 },
      componentLoader: () => import('./pages/overview.js'),
    },
    {
      name: 'materials',
      path: 'materials',
      authz: pageAccess('materials'),
      navigation: { title: 'nav.materials', icon: Boxes, order: 20 },
      componentLoader: () => import('./pages/materials/list.js'),
      children: [
        {
          // Mengabaikan authz akan mewarisi pageAccess('materials') dari rute induk
          name: 'materialDetail',
          path: ':id',
          componentLoader: () => import('./pages/materials/detail.js'),
        },
        {
          // Sub-halaman berbasis aksi memakai ulang aksi bisnis tanpa menambah kotak centang halaman
          name: 'materialCreate',
          path: 'create',
          authz: actionAccess('inventory.materials', 'create'),
          componentLoader: () => import('./pages/materials/create.js'),
        },
      ],
    },
    {
      // Berbagi kunci halaman 'materials' sehingga kedua halaman memakai satu kotak centang peran
      name: 'materialAlerts',
      path: 'material-alerts',
      authz: pageAccess('materials'),
      navigation: { title: 'nav.materialAlerts', icon: AlertTriangle, order: 30 },
      componentLoader: () => import('./pages/materials/alerts.js'),
    },
    {
      // Terbuka bagi siapa pun yang boleh masuk portal (tetap dijaga sakelar utama portal)
      name: 'help',
      path: 'help',
      authz: 'skip',
      navigation: { title: 'nav.help', icon: LifeBuoy, order: 90 },
      componentLoader: () => import('./pages/help.js'),
    },
  ],
});
```

Aturan kompilasi dan pewarisan:

- **Kompilasi per halaman dan All pages**: `definePortalRoutes` mengompilasi `pageAccess('<key>')` menjadi `[pageAccess('portal:<portalId>/<key>'), portalAllPagesAccess(portalId)]`, dengan `portalAllPagesAccess(portalId)` bernilai `pageAccess('portal:<portalId>/*')`. Dengan demikian peran dapat memberikan izin halaman satu per satu atau mengaktifkan **All pages** (yang otomatis mencakup halaman baru pada versi mendatang).
- **Kunci halaman bersama**: Beberapa halaman yang mendeklarasikan `pageAccess('<key>')` yang sama akan disatukan menjadi satu kotak centang di editor peran.
- **Halaman berbasis aksi**: Dialog atau sub-halaman buat dan sunting memakai ulang `actionAccess('<resource>', '<action>')` secara langsung alih-alih membuat izin halaman tersendiri.
- **Pewarisan dan bawaan tingkat atas**: Rute anak tanpa `authz` mewarisi pemeriksaan milik induknya (setiap leluhur pada cabang rute wajib lolos). Rute tingkat atas tanpa `authz` secara bawaan menggunakan `pageAccess('<name>')`.
- **Halaman terbuka dan array OR**: `authz: 'skip'` membuka halaman bagi siapa pun yang diizinkan masuk ke portal (tetap dijaga sakelar utama, tampil tercentang dan terkunci di editor peran bila terdaftar pada navigasi). Array `[checkA, checkB]` membuka halaman apabila salah satu pemeriksaan lolos.

> [!WARNING]
> Perlakukan kunci `pageAccess('<key>')` yang sudah dipublikasikan sebagai pengenal stabil. Mengganti nama kunci halaman akan menghapus izin yang sudah dimiliki peran yang ada untuk halaman tersebut.

Di dalam komponen halaman, gunakan `useCan(MATERIALS.create)` untuk mengatur visibilitas tombol sambil tetap mengandalkan endpoint server untuk penegakan sebenarnya.

## Mendeklarasikan sumber daya bisnis server dan kebijakan data

### Konstanta akses bersama dan pendaftaran sumber daya

Definisikan sakelar utama portal, surface otorisasi, dan aksi bisnis satu kali di `shared/access.ts` agar client maupun server mengimpor pengenal yang sama:

```ts
// shared/access.ts
import {
  portalAccess,
  portalSurface,
} from '@nocobase/app-plugin-multi-portal/shared';
import { actionAccess } from '@nocobase/authorization/core';
import manifest from '../package.json' with { type: 'json' };

export const PORTAL_ID = manifest.name;
export const INVENTORY_PORTAL = portalAccess(PORTAL_ID);
export const INVENTORY_SURFACE = portalSurface(PORTAL_ID);

export const MATERIALS = {
  view: actionAccess('inventory.materials', 'view'),
  create: actionAccess('inventory.materials', 'create'),
  update: actionAccess('inventory.materials', 'update'),
} as const;
```

Di `server/providers/portal-provider.ts` selama `boot()`, daftarkan portal (yang otomatis membuat `portalSurface(PORTAL_ID)`) dan definisikan sumber daya bisnis pada surface tersebut. Berikan ID halaman portal terkualifikasi (`portal:<portalId>/<key>`) pada `usedOn` agar editor peran dapat menandai celah ketika suatu operasi diaktifkan tanpa halamannya:

```ts
// server/providers/portal-provider.ts
import { authorizationToken } from '@nocobase/app-plugin-authorization/server';
import { portalCenterServiceToken } from '@nocobase/app-plugin-multi-portal/server';
import { portalFromPackage } from '@nocobase/app-plugin-multi-portal/shared';
import { ServiceProvider } from '@nocobase/service-provider';
import manifest from '../../package.json' with { type: 'json' };
import { INVENTORY_SURFACE, PORTAL_ID } from '../../shared/access.js';

export class PortalProvider extends ServiceProvider {
  override async boot(): Promise<void> {
    const portals = this.container.resolve(portalCenterServiceToken);
    const authz = this.container.resolve(authorizationToken);

    portals.register({
      ...portalFromPackage(manifest),
      defaultInstalled: false,
    });

    authz.resources.define({
      id: 'inventory.materials',
      surface: INVENTORY_SURFACE,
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

### Penjaga rute dan kebijakan data tingkat baris

Di dalam `server/routes.ts`, setelah dispatcher menyelesaikan pemeriksaan tingkat portal, jaga setiap endpoint dengan `authz.guard(...)` lalu ikat `c.var.authz.policy(...)` ke repository:

```ts
// server/routes.ts (kutipan)
router.get('/materials', authz.guard(MATERIALS.view), async (c) => {
  const policy = await c.var.authz.policy(MATERIALS.view);
  const repository = db
    .repository<MaterialRow>('invMaterials')
    .withPolicy(policy);
  const [data, total] = await Promise.all([
    repository.findMany({ limit: 50 }),
    repository.count({}),
  ]);
  return c.json({ data, meta: { total } });
});
```

Endpoint server tidak pernah memeriksa `type: 'page'`. Endpoint administratif untuk mengelola siklus hidup portal atau pengaturan sistem harus dideklarasikan pada `surface: 'settings'`, terpisah dari surface operasi bisnis portal.

### Rendering otomatis di Roles and permissions

Setelah terdaftar, **Roles and permissions › Portals** otomatis menampilkan pemilih portal, sakelar utama portal, dan dua sub-tab—**Page access** serta **Business operations**—tanpa memerlukan pendaftaran client untuk operasi bisnis (untuk panduan administrator, lihat [manual Multi-portal](../../manual/platform/multi-portal.md)):

- **Pilihan dipertahankan saat dimatikan**: Mematikan sakelar utama langsung memblokir akses sambil mempertahankan pilihan halaman dan operasi dalam keadaan nonaktif (abu-abu) secara utuh sehingga mengaktifkannya kembali akan memulihkan seluruh pilihan tersebut.
- **Cakupan rekaman per aksi**: Operasi bisnis dirender dalam tata letak tabel yang sama dengan aplikasi utama. Setiap aksi mempertahankan cakupan rekamannya sendiri yang dibatasi oleh kunci dalam `recordAccess` dan dukungan koleksinya; filter kustom yang tersimpan tetap utuh, dan operasi multi-cakupan yang cakupannya berbeda dirender baca-saja serta disimpan tanpa perubahan agar tidak ada satu kontrol pun yang secara tidak sengaja memperluas akses tabel lain.
- **Isolasi status portal yang tidak berjalan**: Portal yang sedang tidak berjalan (nonaktif, belum terpasang, sedang dipasang, sedang di-upgrade, sedang dicopot, atau gagal) muncul di pemilih hanya dengan nama dan status siklus hidupnya—tanpa mengekspos halaman atau sumber daya (`GET /api/portalCenter/module-options` hanya mengembalikan nama dan status ke editor peran maupun editor API key). Izin yang sudah ada tetap dipertahankan, dan izin yang kedaluwarsa yang dilaporkan host tetap tercantum di bagian bawah untuk dihapus.

## API key bercakupan terbatas, Agen dalam aplikasi, dan endpoint di luar awalan

Pemanggil non-manusia mengikuti batas otorisasi portal yang ketat:

- **API key bercakupan terbatas**: Editor API key hanya menampilkan sakelar utama portal dan **Business operations**—tidak pernah izin halaman dan tidak pernah `multiPortal.management` di bawah kebijakan terpadu. Setiap permintaan mengevaluasi irisan waktu nyata dengan izin pembuat saat ini; cakupan rekaman per sumber daya dapat mengikuti pembuat atau memilih secara eksplisit hingga `100` rekaman dari rekaman yang dapat dilihat pembuat.
- **Agen dalam aplikasi**: Agen tidak pernah memegang izin halaman dan tidak pernah mewarisi aksi `surface: 'settings'`. Dalam mode kustom, Agen secara bawaan mendapat aksi bertanda `agentDefault: true`, dan setiap pemanggilan alat tetap melewati hook `beforeAuthorize` pada surface portal yang mewajibkan ketersediaan portal serta sakelar utama.
- **Aksi sensitif dan berisiko tinggi**: Aksi bertanda `risk: 'sensitive'` atau `risk: 'high'` dikecualikan dari kontrol pilih-semua dan wajib diberikan secara eksplisit. Pemasangan dan pencopotan portal (`multiPortal.management`) sepenuhnya terpisah dari `portalAccess`.
- **Endpoint dan alat Agen di luar `/api/portals/<key>`**: Setiap rute atau alat Agen yang memeriksa aksi pada `portalSurface(portalId)` otomatis mewarisi pemeriksaan entitlement, status pemasangan/aktif, dan sakelar utama melalui hook `beforeAuthorize` pada surface—tidak diperlukan middleware portal tambahan. Agar API key bercakupan terbatas dapat memanggil endpoint di luar `/api/portals/<key>`, konfigurasikan secara eksplisit `authenticationToken.required({ scopedKeys: true })`; jika tidak, kunci bercakupan terbatas akan ditolak dengan `403 SCOPED_KEY_FORBIDDEN`.

## Isolasi runtime dan batas keamanan arsitektur

Portal berjalan di dalam satu proses aplikasi NocoBase, berbagi runtime, sistem autentikasi, peran, dan (secara bawaan) koneksi basis data utama (lihat [Kapan membuat portal](start/when-to-write.md) untuk pemilihan arsitektur):

- **Isolasi data di dalam aplikasi**: Tegakkan isolasi baris dan bidang melalui `c.var.authz.policy(...)` dan `.withPolicy(policy)`, serta konfigurasikan koneksi basis data tersendiri bila pemisahan skema atau kredensial diperlukan (lihat [Ekstensi basis data](extensions/database.md) dan [Siklus hidup dan host](lifecycle-and-host.md)).
- **Kebutuhan isolasi keras**: Jika kebutuhan menuntut isolasi proses, direktori pengguna terpisah, deployment independen, atau isolasi tenant ketat, gunakan [Multi-app](../../manual/platform/multi-app.md) atau [Multi-tenant](../../manual/platform/multi-tenant/overview.md) alih-alih Multi-portal.

Sebelum merilis, verifikasi menggunakan peran bisnis biasa (jangan pernah `root`):

1. Saat `portalAccess` mati, portal hilang dari **My portals**, dan akses langsung ke `/portals/<key>` serta `/api/portals/<key>/*` ditolak; menyalakannya kembali memulihkan pilihan halaman dan operasi sebelumnya.
2. Saat `portalAccess` aktif tanpa satu pun halaman yang diizinkan, pembukaan `/portals/<key>` ditolak.
3. Dengan akses halaman saja, halaman dapat dibuka sementara permintaan API mengembalikan `403`; dengan aksi bisnis saja, halaman tidak dapat dibuka sementara permintaan API tetap mematuhi kebijakan tingkat baris.
4. Setelah menonaktifkan atau mencopot portal, setiap permintaan—termasuk dari administrator tanpa batasan dan API key yang ada—langsung ditolak.

## Dokumentasi terkait

- Terapkan penjaga portal dan kebijakan rekaman pada rute API dan layanan: [Ekstensi server](extensions/server.md), [Ekstensi client](extensions/client.md)
- Mesin status instalasi, perilaku aktif/nonaktif, dan integrasi host: [Siklus hidup dan host](lifecycle-and-host.md)
- Bandingkan batas isolasi antara Multi-portal, Multi-app, dan Multi-tenant: [Kapan membuat portal](start/when-to-write.md), [Panduan › Multi-portal](../../manual/platform/multi-portal.md)
