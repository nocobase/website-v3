---
title: Build dan publikasi
metaDescription: "Build, kemas, dan upgrade portal lokal NocoBase 3 bersama aplikasi Enterprise induknya, publikasikan portal bersama ke registri npm privat dengan kontrak identitas, peerDependencies, dan tarball yang ketat, serta kelola Skills portal dan kustomisasi kode sumber opsional."
---

**Sebagian besar portal berada sebagai paket workspace lokal aplikasi yang di-build, di-deploy, dan di-upgrade bersama aplikasi Enterprise induknya—tanpa perlu dipublikasikan ke npm.** Portal lokal di bawah `packages/app-portal-<name>/` terhubung melalui dependensi `workspace:*` dan pendaftaran Client/Server eksplisit; menjalankan `pnpm build` dari root aplikasi mengompilasi paket workspace sesuai urutan dependensi dan mengumpulkan artefak runtime ke dalam `dist/vendor/`.

Ketika beberapa aplikasi Enterprise perlu menggunakan ulang portal bisnis yang sama dan mengelola pembaruan versinya secara independen, kemas dan publikasikan ke registri npm privat tim sebagai paket portal ber-scope (seperti `@my-company/app-portal-<name>`). Setelah dipublikasikan, kode sumbernya dapat tetap berada di workspace aplikasi pembuatnya sementara aplikasi Enterprise lain memasang versi yang telah dipublikasikan. Untuk pengujian pra-rilis, lihat [Pengujian](testing.md).

## Build lokal, pengemasan, dan upgrade bersama aplikasi induk

### Periksa, build, dan hasilkan artefak deployment

Untuk portal yang dimiliki oleh satu aplikasi induk, jalankan pemeriksaan paket dan build penuh aplikasi dari root aplikasi induk (lihat [Build](../../app/build.md) dan [Deployment](../../app/deployment.md)):

```bash
pnpm --filter @nocobase/app-portal-inventory check
pnpm build         # menghasilkan artefak dist/ yang berdiri sendiri
pnpm build --tar   # mengemas arsip tarball yang siap di-deploy
```

Pastikan direktori `dist/` milik portal memuat ekspor publik client dan server, deklarasi `.d.ts`, serta `dist/database/` hasil kompilasi yang berisi migrasi, seed, dan berkas checksum `.manifest.json`, lalu deploy aplikasi induk seperti biasa.

### Semantik upgrade dan aturan manifes basis data

Ikuti tiga aturan terverifikasi setiap kali melakukan upgrade atau deployment aplikasi induk yang berisi portal:

- **Migrasi inkremental hanya berjalan untuk portal yang sudah terpasang**: saat aplikasi dimulai ulang setelah upgrade, migrasi dan seed tertunda hanya dijalankan untuk portal yang sudah berada dalam status `installed`. Portal yang baru ditambahkan tetap belum terpasang hingga administrator memasangnya atau sinkronisasi kebijakan host memicu pemasangan (lihat [Siklus hidup dan host](../lifecycle-and-host.md)).
- **Pertahankan seluruh kode sumber portal dan berkas migrasi**: jangan pernah menghapus kode sumber paket, migrasi, atau seed milik portal yang dinonaktifkan atau dicopot, karena validasi riwayat startup dan checksum SHA-256 sumber tetap memeriksanya (lihat [Ekstensi basis data](../extensions/database.md)).
- **Jangan pernah menghapus `nocobase-db-manifests` dari `scripts.build`**: perintah hasil scaffold `"build": "tsc -p tsconfig.json && nocobase-db-manifests"` menulis identitas tugas dan checksum sumber ke `.manifest.json` di dalam `dist/database/`. Menghapusnya akan menggagalkan verifikasi checksum migrasi dan seed pada build produksi hasil kompilasi.

## Kemas dan publikasikan portal bersama ke registri npm privat

Ketika beberapa aplikasi Enterprise berbagi satu portal, publikasikan sebagai paket ber-scope ke registri npm privat (untuk penyiapan registri privat dan Verdaccio lokal, ikuti [Build dan publikasi plugin](../../plugins/delivery/build-and-publish.md)). Portal bersama menerapkan empat kontrak pengemasan khusus portal.

### Kontrak identitas stabil (`name` dan `nocobase.portal.key`)

Setelah portal dipublikasikan ke aplikasi konsumen, perlakukan kedua bidang identitas berikut sebagai nilai yang tidak dapat diubah (lihat [Struktur portal](../start/portal-structure.md) untuk aturan validasi metadata):

- **`nocobase.portal.key`**: menentukan titik masuk halaman `/portals/<key>`, awalan API `/api/portals/<key>`, dan awalan `operationId` camelCase. Mengubah `key` setelah rilis akan merusak URL marka buku dan client API yang sudah ada.
- **`package.json#name`**: berfungsi sebagai ID portal (`PORTAL_ID`), surface otorisasi (`portalSurface(PORTAL_ID)`), namespace i18n client, serta kunci penyimpanan bagi `portalInstallations`, izin peran, dan izin API key. Mengganti namanya mengubah identitas portal dan membuat izin yang tersimpan kehilangan pemiliknya.

> [!TIP]
> Jika sebuah portal berawal secara lokal sebagai `@nocobase/app-portal-<name>`, ubah namanya ke scope organisasi Anda (misalnya `@my-company/app-portal-inventory`) **sebelum rilis pertamanya**, tetapkan `nocobase.portal.key` secara eksplisit, lalu perbarui `packageName`, `client/plugins.ts` dan `server/plugins.ts` host, namespace terjemahan, serta pengujian secara bersamaan.

### `peerDependencies` dan batas dependensi

Portal bersama berjalan di dalam runtime aplikasi Enterprise konsumen dan wajib berbagi singleton milik host:

- **Paket bersama host dan seluruh impor nilai Client WAJIB tetap berada di `peerDependencies`, tidak pernah di `dependencies`**: sertakan `@nocobase/app-plugin-multi-portal`, `@nocobase/app-plugin-authorization`, `@nocobase/authorization`, `@nocobase/app-server`, `@nocobase/app-client`, `@nocobase/db`, `@nocobase/i18n`, `@nocobase/service-provider`, `react`, `react-router`, `@tanstack/react-query`, `lucide-react`, `@nocobase/app-cli` dan `@oclif/core` bila menambahkan `./cli`, serta paket `@nocobase/app-plugin-*` lain atau paket portal prasyarat yang diimpor saat runtime. Memasang salinan kedua akan memecah identitas `ServiceToken` atau konteks React saat runtime.
- **Pertahankan pustaka server non-singleton di `dependencies`**: simpan `hono`, `zod`, dan pustaka server milik portal di `dependencies`. Jangan pernah mendeklarasikan `hono-openapi` milik host pada bidang dependensi mana pun; impor helper rute dari `@nocobase/app-server/router`.
- **Jangan pernah merilis protokol `workspace:` atau `catalog:` yang belum teresolusi**: `pnpm pack` dan `pnpm publish` meresolusi `workspace:^` menjadi rentang versi nyata. Periksa `package.json` hasil kemas untuk memastikan tidak ada lagi entri `workspace:` atau `catalog:` serta rentang yang teresolusi sesuai dengan lini rilis Enterprise target.
- **Tetap mandiri dari aplikasi pembuat**: resolusi `#components/*`, `#hooks/*`, dan `#lib/*` semata-mata melalui `imports` dan `publishConfig.imports` milik portal sendiri, bukan mengimpor berkas privat host.

### Isi tarball, `files`, dan `publishConfig.exports`

| Jenis portal | `files` di `package.json` | `publishConfig.exports` |
| --- | --- | --- |
| Portal terkompilasi standar | `dist` (ditambah `skills` jika menyertakan Skills, dan `templates` jika menyertakan `nocobase.appConfig`); **selalu kecualikan `database/` dan `CHANGELOG.md`** | `./client`, `./server` (dan opsional `./cli`) mengarahkan `types` maupun `import` ke dalam `dist/` |
| Portal yang dapat di-eject (`nocobase.ejectable`) | Sertakan `dist`, `client`, `server` (serta `shared`, `skills`, `templates` sesuai kebutuhan), kecualikan `dist/client/**/*.js` dan `.map`, serta **selalu kecualikan `database/` dan `CHANGELOG.md`** | Setiap entri `./client*` mempertahankan `types` di `dist/` dan mengarahkan `import` ke kode sumber `.ts`; `./server*` mengarah ke `dist/` |

- **Selalu kecualikan kode sumber `database/` dari tarball**, bahkan untuk portal yang dapat di-eject, agar aplikasi konsumen selalu memuat migrasi, seed, dan `.manifest.json` hasil kompilasi dari `dist/database/`.
- Sebelum mengemas, hapus `private: true`, tetapkan `version`, dan tambahkan `"registry": "https://npm.example.com/"` di dalam objek `publishConfig` **yang sudah ada**—jangan pernah menimpa `publishConfig` hingga menghapus `publishConfig.exports` atau `publishConfig.imports`.

### Inspeksi paket, publikasi, dan pemasangan di aplikasi Enterprise lain

Setelah mengonfigurasi `.npmrc` dan masuk (login) dari root aplikasi pembuat, verifikasi, kemas, periksa isi tarball, lalu publikasikan:

```bash
pnpm --filter @my-company/app-portal-inventory check
pnpm --filter @my-company/app-portal-inventory pack --pack-destination ./artifacts
tar -tzf artifacts/my-company-app-portal-inventory-0.1.0.tgz
tar -xOf artifacts/my-company-app-portal-inventory-0.1.0.tgz package/package.json
pnpm --filter @my-company/app-portal-inventory publish --dry-run
pnpm --filter @my-company/app-portal-inventory publish
```

Pastikan arsip tidak menyertakan sumber `database/`, `CHANGELOG.md`, kredensial, maupun protokol `workspace:` atau `catalog:` yang belum teresolusi, dan jangan memasukkan berkas `.tgz` hasil kemas ke dalam Git.

Di direktori root **aplikasi Enterprise lain yang sudah mendaftarkan `@nocobase/app-plugin-multi-portal`**, konfigurasikan `.npmrc` ber-scope (dan tambahkan `'@my-company/*'` ke `minimumReleaseAgeExclude` di `pnpm-workspace.yaml` bila diperlukan), lalu daftarkan menggunakan nama paket lengkap beserta scope dan verifikasi:

```bash
pnpm nocobase plugin register @my-company/app-portal-inventory --version 0.1.0 --dry-run
pnpm nocobase plugin register @my-company/app-portal-inventory --version 0.1.0
pnpm dev
# Di terminal lain, verifikasi build produksi:
pnpm build
```

> [!IMPORTANT]
> Selalu berikan **nama paket lengkap beserta scope** (misalnya `@my-company/app-portal-inventory`) ke `plugin register`, `plugin update`, `plugin unregister`, dan `plugin eject`. Nama pendek diperluas ke `@nocobase/app-plugin-<name>` dan tidak pernah cocok dengan paket `app-portal-*`. Pastikan portal didaftarkan setelah `@nocobase/app-plugin-multi-portal` di `client/plugins.ts` maupun `server/plugins.ts`, lalu pasang di **System settings › Portals** (atau melalui sinkronisasi host).

Untuk langkah lengkap penyiapan registri privat (termasuk Verdaccio), lihat [Build dan publikasi plugin](../../plugins/delivery/build-and-publish.md); untuk memperbarui paket terpasang dengan `pnpm nocobase plugin update`, lihat [Referensi CLI](../../reference/cli.md).

## Skills portal dan kustomisasi kode sumber opsional

### Sinkronkan Skill pengembangan Multi-portal resmi

`@nocobase/app-plugin-multi-portal` menyertakan Skill pengembangan Multi-portal resmi (`nocobase-app-plugin-multi-portal-development`). Jalankan perintah berikut dari root aplikasi Enterprise mana pun untuk menyinkronkannya ke `.agents/skills/` dan `.claude/skills/`:

```bash
pnpm nocobase skills sync --package @nocobase/app-plugin-multi-portal
```

- Baca Skill ini berdampingan dengan `nocobase-app-plugin-development` sebagai pelengkap khusus portal, bukan pengganti yang berdiri sendiri.
- Berkas di bawah `.agents/skills/` dan `.claude/skills/` merupakan keluaran sinkronisasi—**jangan pernah menyunting salinan hasil sinkronisasi secara manual**; jalankan ulang perintah sinkronisasi setelah memperbarui `@nocobase/app-plugin-multi-portal`.

### Skills milik portal dan eject kode sumber untuk portal bersama (opsional)

Portal bersama yang dikonsumsi lintas beberapa aplikasi Enterprise secara opsional dapat mengekspos dua kapabilitas pengiriman plugin tambahan:

- **Skills milik portal**: `skills sync` mendukung paket `app-portal-*` secara bawaan. Beri nama direktori skill dengan awalan `<scope>-app-portal-<name>`, seperti `skills/my-company-app-portal-inventory/SKILL.md` (atau `skills/my-company-app-portal-inventory-<suffix>/SKILL.md`), sertakan `"skills"` di `package.json#files`, lalu biarkan aplikasi konsumen menyinkronkannya melalui `pnpm nocobase skills sync` (lihat [Skills plugin](../../plugins/delivery/plugin-skills.md)).
- **Kustomisasi kode sumber `nocobase.ejectable` opsional**: apabila portal bersama mengizinkan aplikasi konsumen mengambil alih halaman portal atau endpoint API tertentu, deklarasikan `nocobase.ejectable` di `package.json` dan kemas kode sumber `client/` serta `server/` seperti ditunjukkan di atas (tetap kecualikan `database/`). Konsumen melakukan eject dengan memberikan nama paket lengkap beserta scope lalu memverifikasi override setelahnya:

```bash
pnpm nocobase plugin eject @my-company/app-portal-inventory --list
pnpm nocobase plugin eject @my-company/app-portal-inventory <unit>
pnpm nocobase plugin eject --check
```

Bedakan antara melakukan eject unit **milik portal bisnis sendiri** (`@my-company/app-portal-<name>`) dan melakukan eject halaman Portal Center serta endpoint manajemen milik `@nocobase/app-plugin-multi-portal` **host** (`pnpm nocobase plugin eject multi-portal --list`, didokumentasikan di [Siklus hidup dan host](../lifecycle-and-host.md)). Untuk kontrak eject secara umum, lihat [Kustomisasi kode sumber](../../plugins/delivery/source-customization.md).

## Dokumentasi terkait

- Jalankan pengujian otomatis dan daftar periksa siklus hidup sebelum rilis: [Pengujian](testing.md)
- Tata letak direktori portal, metadata manifes `nocobase`, dan aturan dependensi: [Struktur portal](../start/portal-structure.md)
- Tulis Skills paket yang dapat digunakan ulang dan unit `nocobase.ejectable` opsional: [Plugin Skills](../../plugins/delivery/plugin-skills.md), [Kustomisasi kode sumber](../../plugins/delivery/source-customization.md)
- Kemas bundel portal ke dalam rilis aplikasi multi-tenant untuk pelanggan: [Panduan › Mengembangkan aplikasi tenant](../../../manual/platform/multi-tenant/tenant-app.md)
