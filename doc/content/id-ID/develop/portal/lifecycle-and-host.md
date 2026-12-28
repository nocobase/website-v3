---
title: Siklus hidup dan host
metaDescription: "Kuasai status dan kunci siklus hidup portal NocoBase 3, pembersihan sumber daya berumur panjang melalui start(onStop), PortalPolicy host dan kontrol terprogram, serta kustomisasi halaman dan API Portal Center dengan plugin eject."
---

Portal di-build dan di-deploy bersama aplikasi induknya; operasi pemasangan, upgrade, pengaktifan/penonaktifan, dan pencopotan bekerja pada paket portal yang sudah terdaftar di dalam build yang berjalan. Untuk langkah UI administrator, lihat [panduan pengguna Multi-portal](../../manual/platform/multi-portal.md). Panduan ini membahas mesin status runtime, pembersihan sumber daya, kebijakan host (`PortalPolicy`), kontrol terprogram, serta kustomisasi kode sumber Portal Center.

## Mesin status pemasangan, status akses, dan kunci siklus hidup

### Enam status siklus hidup dan flag `enabled` yang independen

Setiap portal yang terdaftar melacak enam status siklus hidup pemasangan berdampingan dengan flag akses `enabled` yang independen dari `installed`:

| Status / bidang | Arti dan perilaku |
| --- | --- |
| `uninstalled` | Belum terpasang atau sudah dicopot; titik masuk UI maupun API bisnis tidak tersedia |
| `installing` | Pemasangan diterima; sedang memeriksa dependensi, menjalankan migrasi dan seed tertunda, atau memulai sumber daya |
| `installed` | Pemasangan selesai; dapat diakses pemanggil berizin selama entitlement host terpenuhi dan `enabled !== false` |
| `upgrading` | Portal yang sudah terpasang sedang menerapkan migrasi atau seed baru saat aplikasi dimulai ulang |
| `uninstalling` | Menghentikan sumber daya runtime terdaftar dan menutup akses portal |
| `failed` | Operasi siklus hidup terakhir gagal; portal tetap tidak tersedia dan mencatat `errorStep` |
| `enabled` (flag akses) | Independen dari `installed`: penonaktifan langsung memblokir seluruh titik masuk dan aksi bisnis sambil mempertahankan status pemasangan, sumber daya yang berjalan, izin, data bisnis, dan riwayat migrasi |

Hanya portal yang telah menyelesaikan pemasangan, tetap aktif, dan lolos entitlement host yang tersedia. Pemasangan yang tidak tuntas atau gagal tidak pernah menjadi aktif.

### Pemasangan, upgrade, pencopotan, dan pemulihan kegagalan

Semua transisi siklus hidup portal berjalan secara serial di bawah `withLifecycleLock(...)` pada `portalCenterServiceToken`:

- **Pasang (Install)**: memverifikasi bahwa setiap prasyarat di `dependencies` sudah terpasang, menjalankan migrasi dan seed tertunda milik portal di seluruh koneksi bernama yang dideklarasikan (lihat [Ekstensi basis data](extensions/database.md)), lalu memanggil `start(onStop)` untuk mengaktifkan sumber daya runtime.
- **Upgrade saat restart**: ketika aplikasi dimulai ulang, migrasi dan seed tertunda hanya berjalan untuk portal yang sudah berstatus `installed`, dan operasi tidak tuntas yang sebelumnya diterima akan dipulihkan. Menambahkan paket portal baru dalam sebuah upgrade tidak otomatis memasangnya.
- **Copot (Uninstall)**: memanggil callback `onStop` terdaftar dalam urutan terbalik untuk melepaskan sumber daya runtime, menandai `installed` menjadi `false`, dan menutup akses sambil **mempertahankan seluruh data bisnis, rekaman konfigurasi, dan riwayat tugas basis data**. Proses ini tidak menghapus kode paket maupun melakukan rollback skema. Portal dependen yang masih terpasang memblokir pencopotan prasyaratnya.
- **Pencatatan kegagalan dan percobaan ulang aman**: setiap kegagalan menyetel `status` ke `failed` dan mencatat fase yang gagal di `errorStep` (`dependencies`, `stop`, `database`, atau `start`). Setelah memperbaiki dependensi yang kurang, koneksi basis data, kesalahan tugas, atau kegagalan startup, jalankan jalur percobaan ulang (retry) yang didukung agar eksekusi dilanjutkan dari riwayat tugas tercatat di masing-masing koneksi. **Jangan pernah menyunting tabel internal `portal*` secara manual, menghapus riwayat eksekusi, atau menulis ulang checksum.**

## Kelola sumber daya runtime berumur panjang dengan `start(onStop)`

Ambil timer, subscription, listener, atau koneksi persisten milik portal di dalam callback opsional `start(onStop)` milik `portalCenterService.register(...)`. Jangan pernah memulai loop latar belakang secara langsung di dalam `register()`:

```ts
// server/providers/portal-provider.ts
import { ServiceProvider } from '@nocobase/service-provider';
import type { AppPluginApplication } from '@nocobase/app-server/plugins';
import { portalCenterServiceToken } from '@nocobase/app-plugin-multi-portal/server';
import { portalFromPackage } from '@nocobase/app-plugin-multi-portal/shared';
import manifest from '../../package.json' with { type: 'json' };

export class PortalProvider extends ServiceProvider<AppPluginApplication> {
  public readonly name = manifest.name;

  public override register(): void {
    this.app.container.resolve(portalCenterServiceToken).register({
      ...portalFromPackage(manifest),
      defaultInstalled: false,
      async start(onStop) {
        let timer: ReturnType<typeof setInterval> | undefined;
        let client: { close(): Promise<void> } | undefined;

        // Daftarkan pembersihan SEBELUM mengambil sumber daya agar kegagalan parsial terlepas dengan bersih
        onStop(async () => {
          if (timer) clearInterval(timer);
          if (client) await client.close();
        });

        client = await connectInventoryStream();
        timer = setInterval(() => {
          void syncStockSnapshots();
        }, 60_000);
      },
    });
  }
}
```

- **Daftarkan `onStop` sebelum akuisisi**: apabila `start()` melempar kesalahan di tengah jalan, ketika portal dicopot, atau saat server dimatikan secara halus (graceful shutdown), handler pembersihan yang terdaftar dijalankan dalam urutan LIFO untuk melepaskan sumber daya yang telah dialokasikan.
- **Jaga `register()` bebas dari efek samping runtime**: `register()` berjalan saat boot untuk setiap portal terdaftar, termasuk yang belum terpasang. Menempatkan akuisisi sumber daya di dalam `start(onStop)` memastikan sumber daya hanya mulai setelah pemasangan tuntas dan berhenti dengan bersih saat dicopot.

### Kunci siklus hidup dan sumber daya per proses pada deployment multi-proses

- **Status bersama lintas proses**: kunci siklus hidup (didukung oleh tabel lock pada basis data default), status pemasangan, dan riwayat migrasi dibagikan di seluruh proses yang terhubung ke basis data default yang sama, sehingga mencegah pemasangan bersamaan atau eksekusi tugas ganda.
- **Cakupan sumber daya per proses**: `start(onStop)` hanya mengelola sumber daya di dalam proses tempat ia dijalankan. Aplikasi yang menjalankan beberapa replika atau proses worker terpisah dan memerlukan aktivasi listener per proses bagi portal yang baru dipasang harus mengoordinasikan aktivasi melalui alur deployment atau restart worker-nya.

## Kebijakan host (`PortalPolicy`) dan kontrol siklus hidup terprogram

Ketika aplikasi induk mengontrol visibilitas portal, kelayakan pemasangan, atau penulisan manajemen berdasarkan langganan, lisensi, atau status penagihan, daftarkan `PortalPolicy` dan gunakan API siklus hidup terprogram.

### Daftarkan `PortalPolicy` baca-saja

Daftarkan satu `PortalPolicy` pada `portalCenterServiceToken` di dalam pemanggilan `ServiceProvider.register()` milik host—setelah Multi-portal mendaftarkan layanannya dan sebelum tugas basis data berjalan (mendaftarkan kebijakan kedua akan melempar kesalahan; lihat [Layanan dan container](../app/server/services-and-container.md)):

```ts
// Host App server/providers/portal-policy.ts
import { ServiceProvider } from '@nocobase/service-provider';
import type { AppPluginApplication } from '@nocobase/app-server/plugins';
import {
  portalCenterServiceToken,
  type PortalPolicy,
} from '@nocobase/app-plugin-multi-portal/server';

const hostPortalPolicy: PortalPolicy = async ({ portal, connection }) => {
  const state = await hostEntitlements.forPortal(connection, portal.id);
  return {
    entitled: state === 'active' || state === 'grace',
    canInstall: state === 'active',
    canManage: state === 'active',
    canUninstall: state === 'active' && !isLockedByHost(portal.id),
  };
};

export class HostPortalPolicyProvider extends ServiceProvider<AppPluginApplication> {
  public readonly name = 'host-portal-policy';

  public override register(): void {
    this.app.container
      .resolve(portalCenterServiceToken)
      .registerPolicy(hostPortalPolicy);
  }
}
```

Pastikan callback **sepenuhnya baca-saja** dan tersedia selama startup basis data. Selalu gunakan `connection` yang diberikan untuk pembacaan lokal agar callback ikut serta dalam transaksi aktif milik pemanggil ketika transaksi sedang terbuka.

| Flag keputusan | Bawaan | Efek |
| --- | --- | --- |
| `entitled` | Wajib | Mengontrol apakah portal tampil di katalog manajemen serta editor peran / API key; akses anggota juga mensyaratkan pemasangan, `enabled !== false`, dan izin pemanggil |
| `canInstall` | Bawaannya mengikuti `entitled` | Mengontrol apakah **pemasangan baru** diizinkan melalui API manajemen, tugas basis data, atau sinkronisasi host (hanya berlaku bila `entitled` bernilai `true`) |
| `canManage` | Bawaannya mengikuti `entitled` | Mengontrol penulisan interaktif pada pemasangan, status akses, dan pengaturan portal; pemasangan interaktif membutuhkan `canInstall` sekaligus `canManage` |
| `canUninstall` | Mengikuti `canManage` bila diabaikan | Ketika disetel eksplisit `false`, memblokir pencopotan interaktif meskipun penulisan manajemen lainnya diizinkan |

Tanpa `PortalPolicy` yang terdaftar, aplikasi menggunakan perilaku katalog dan pemasangan bawaan. Titik masuk server—termasuk dispatcher `/api/portals/<key>/*` dan surface otorisasi portal—mengevaluasi ulang keputusan kebijakan pada setiap operasi (lihat [Izin dan batasan](permissions-and-isolation.md) dan [Ekstensi server](extensions/server.md)).

### Terapkan masa tenggang baca-saja dan pencabutan

Untuk menerapkan masa tenggang (grace period) baca-saja sebelum entitlement berakhir:

- **Selama masa tenggang**: kembalikan `entitled: true`, `canInstall: false`, dan `canManage: false`. Anggota berizin tetap dapat melihat portal dan administrator dengan izin pengelolaan peran tetap dapat menyunting izin peran untuk portal yang berhak diakses. Pemasangan baru dan penulisan manajemen interaktif diblokir, sementara pemasangan yang sudah selesai sebelumnya tetap dapat pulih saat restart atau melalui `ensureInstalled`. Tegakkan aturan baca-saja milik host di dalam setiap perintah tulis bisnis yang dilindungi (serta titik masuk tugas latar belakang yang setara).
- **Saat pencabutan atau kedaluwarsa**: kembalikan `entitled: false`. Portal segera dihilangkan dari katalog dan titik masuk anggota, serta pemanggilan API bisnis langsung ditolak oleh surface portal maupun dispatcher. Izin peran yang tersimpan dan status `enabled` tetap utuh sehingga pembaruan lisensi memulihkan akses dengan mulus.

### Sinkronisasi pemasangan terprogram, endpoint status akses, dan prapemasangan basis data baru

Integrasi host memiliki empat titik masuk yang didukung untuk orkestrasi otomatis dan penyiapan deployment:

- **Sinkronisasi pemasangan setelah pemberian hak (`ensureInstalled`)**: pada host terkelola, biarkan portal terdaftar dengan `defaultInstalled: false`. Setelah host melakukan commit pemberian hak, panggil `await portals.ensureInstalled(portalId)` **di luar transaksi atau kunci siklus hidup mana pun yang sedang terbuka**. Metode ini mengambil kunci siklus hidup bersama, segera kembali jika sudah terpasang, atau memverifikasi kelayakan lalu menjalankan migrasi, seed, dan aktivasi. Periksa `status` dan `errorStep` yang dikembalikan, lalu coba lagi setelah menyelesaikan kegagalan atau perebutan kunci.
- **Ubah status akses secara terprogram (`setEnabled`)**: ambil `withLifecycleLock` lalu perbarui di dalam transaksi basis data melalui `portals.setEnabled(id, { enabled, revision }, tx, subject)`:

```ts
await portals.withLifecycleLock(() =>
  connection.transaction((tx) =>
    portals.setEnabled(
      portalId,
      { enabled: false, revision },
      tx,
      operatorUserId,
    ),
  ),
);
```

- **Endpoint pengelolaan status akses**: panggil `PUT /api/portalCenter/portals/{id}/accessState` (dengan `{id}` di-encode URL melalui `encodeURIComponent`), mengirimkan `{ enabled, revision }` di body JSON serta header `Idempotency-Key`. Endpoint ini memerlukan aksi `install` pada `multiPortal.management` dan persetujuan `canManage` dari host. Tanda terima idempotensi bergantung pada tabel `mutationReceipts` milik templat host—pertahankan migrasi tersebut tetap utuh. Menonaktifkan memblokir seluruh akses anggota, API key, dan agen sambil mempertahankan status pemasangan, sumber daya yang berjalan, izin, data bisnis, serta riwayat migrasi; sinkronisasi tetap menjaga nilai `enabled` yang tersimpan.
- **Prapemasangan basis data baru di host mandiri**: jika deployment mandiri ingin memasang serangkaian portal dasar pada basis data yang benar-benar baru, panggil `seedPortalInstallation(context, portalId, true)` di dalam seed inisialisasi milik host sambil menjaga setiap paket portal tetap `defaultInstalled: false`. Pada basis data yang sudah diinisialisasi, seed tersebut tidak dijalankan ulang sehingga portal baru yang hadir di upgrade berikutnya tetap belum terpasang hingga dipasang secara eksplisit (lihat [Seed dan data contoh](../app/database/seeds.md)).

## Kustomisasi halaman dan API Portal Center (`plugin eject`)

Ketika aplikasi induk perlu mengkustomisasi halaman bawaan atau endpoint manajemen Portal Center, gunakan `nocobase plugin eject` untuk mengambil alih unit tertentu saja sementara bagian lain `@nocobase/app-plugin-multi-portal` tetap dikelola oleh paket (lihat [Kustomisasi kode sumber](../plugins/delivery/source-customization.md)).

Tampilkan seluruh unit yang dapat di-eject yang dideklarasikan oleh Multi-portal:

```bash
pnpm nocobase plugin eject multi-portal --list
```

Plugin ini mendeklarasikan 3 halaman client dan 5 operasi server yang dapat di-eject:

| Sisi | Kunci unit yang dapat di-eject | Fungsi |
| --- | --- | --- |
| Halaman client | `myPortals` | Halaman My portals untuk anggota |
| Halaman client | `workbenchRedirect` | Pengalihan kompatibilitas ke My portals |
| Halaman client | `portalCatalog` | Halaman katalog Settings › Portals untuk administrator |
| Operasi server | `portalsCatalogue` | Menampilkan daftar portal pada katalog manajemen |
| Operasi server | `portalRoleModuleOptions` | Menampilkan opsi portal untuk editor peran dan API key |
| Operasi server | `portalsListMyPortals` | Menampilkan portal aktif yang dapat diakses anggota yang masuk |
| Operasi server | `portalsInstallation` | Memasang atau mencopot portal |
| Operasi server | `portalsUpdateAccessState` | Mengaktifkan atau menonaktifkan portal |

Sebagai contoh, eject halaman daftar portal anggota sekaligus endpoint pendukungnya:

```bash
pnpm nocobase plugin eject multi-portal myPortals portalsListMyPortals
```

Ikuti dua aturan saat menyunting berkas hasil eject agar upgrade di masa depan tetap mudah dirawat:

- **Gunakan ulang ekspor publik plugin daripada menduplikasi kode internal**:
  - Halaman client menggunakan ulang `MyPortalsView`, `useMyPortals`, `PortalCatalog`, dan `MY_PORTALS_PATH` dari `@nocobase/app-plugin-multi-portal/client/pages`.
  - Endpoint server menggunakan ulang `portalCenterServiceToken`, `info`, `mutation`, `requirePermission`, `requestPortalLocale`, serta skema (`ModuleOptionsQuery`, `PortalParams`, `enabledInput`, `installationInput`, `installationView`) dari `@nocobase/app-plugin-multi-portal/server/route-kit`.
- **Pertahankan kontrak publik dan verifikasi**: jaga metode HTTP rute, jalur, `operationId`, serta penjaga autentikasi/otorisasi tetap sama, lalu jalankan pemeriksaan override dan pengujian aplikasi sebelum pengiriman (lihat [Pengujian](delivery/testing.md)):

```bash
pnpm nocobase plugin eject --check
```

## Dokumentasi terkait

- Sakelar akses portal, kebijakan rekaman, dan pemblokiran saat portal nonaktif: [Izin dan batasan](permissions-and-isolation.md)
- Migrasi basis data dalam siklus hidup, pemulihan galat, dan retensi data: [Ekstensi basis data](extensions/database.md)
- Kontrak umum `nocobase plugin eject` dan pemeriksaan kompatibilitas upgrade: [Kustomisasi kode sumber](../plugins/delivery/source-customization.md)
- Daftar periksa verifikasi end-to-end siklus hidup portal: [Pengujian](delivery/testing.md)
