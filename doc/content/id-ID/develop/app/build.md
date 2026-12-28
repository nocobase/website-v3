---
title: Build
metaDescription: "Pahami pipeline pnpm build NocoBase 3, tata letak dist mandiri, verifikasi dependensi dist check, penargetan ulang lintas platform dist retarget, arsip --tar, mode source vs. prebuilt pada Dockerfile, hook build, dan upgrade templat."
---

Panduan ini membahas sisi pengembang dari build produksi NocoBase 3: pipeline `pnpm build`, kontrak artefak `dist/` mandiri, penargetan ulang modul native lintas platform, build image container, dan upgrade templat. Untuk penyediaan server dan runbook operasional, lihat [Ringkasan deployment produksi](../../manual/operations/deployment/overview.md) dan [Upgrade versi](../../manual/operations/upgrade.md).

## Pipeline build dan tata letak artefak

Menjalankan `pnpm build` di root aplikasi (`scripts/build.mjs` yang memanggil `build` dari `@nocobase/app-cli`) akan mengompilasi aset klien, kode server, perintah CLI, metadata basis data, dan dependensi produksi ke dalam direktori `dist/` mandiri yang terpisah dari pohon kode sumber.

### Tahapan penuh pnpm build dan pemeriksaan pra-build

Proses build lengkap berjalan melalui delapan tahap berurutan:

1. **Pemeriksaan driver basis data (`assertDatabaseDrivers`)**: Memverifikasi bahwa driver yang dibutuhkan oleh dialek terkonfigurasi sudah terpasang di dependensi produksi sebelum kompilasi dimulai.
2. **Build paket workspace**: Membangun paket internal di bawah `./packages/**`. Tetapkan `NOCOBASE_SKIP_WORKSPACE_DEPENDENCY_BUILD=1` jika CI sudah membangunnya sebelumnya.
3. **Kompilasi tipe klien dan perkakas**: Menjalankan `tsc` untuk target klien dan perkakas pembantu.
4. **Bundel klien Vite**: Memuat `.env` dan `.env.local` dengan prioritas tertinggi pada `process.env` (**mengabaikan** `.env.production`), menetapkan `base: env.CDN_BASE_URL?.trim() || './'`, serta menghasilkan aset klien yang dapat direlokasi beserta `dist/client/runtime-modules/manifest.json` dan `shared/*`.
5. **Kompilasi server dan CLI**: Mengompilasi dengan `tsconfig.server.json` dan menulis ulang alias melalui `tsc-alias`; menghasilkan titik masuk CLI produksi `dist/cli/index.js` dan `dist/cli/plugins.json`.
6. **Metadata dan manifes basis data**: Menyalin `database/<conn>/metadata/*.json` serta manifes basis data ke `dist/database/`, lalu menghasilkan `dist/variables.json` dan `dist/config-manifest.json`.
7. **Manifes produksi dan pemasangan dependensi**: Menghasilkan `dist/package.json` hanya dari `dependencies` di root, mengeluarkan `dist/pnpm-workspace.yaml` (`nodeLinker: hoisted`, `autoInstallPeers: false`, menyalin `allowBuilds`, `overrides`, dan `patches/`) serta `dist/.npmrc` yang disanitasi (hanya `registry=`, menghapus token autentikasi), memasang paket produksi, mematerialisasi symlink, dan menghapus `.bin`.
8. **Penargetan ulang modul native, pemangkasan, dan verifikasi**: Menargetkan ulang addon native `.node` (mencatat `nocobase.buildTarget`), memangkas berkas `.d.ts`, `.map` pihak ketiga, dan `.md`, lalu menjalankan `verify-server-deps`.

### Tata letak direktori dist dan aset klien yang dapat direlokasi

```text
dist/
├── client/
│   ├── index.html                  # URL aset relatif, dapat direlokasi ke APP_BASE_PATH mana pun
│   ├── assets/                     # Bundel keluaran Vite
│   └── runtime-modules/            # manifest.json dan modul bersama untuk ekstensi runtime
├── server/
│   ├── standalone.js               # Titik masuk proses mandiri (standalone)
│   └── embedded.js                 # Titik masuk tertanam (embedded) untuk App Host
├── cli/
│   ├── index.js                    # CLI runtime produksi (topik pengembangan tidak disertakan)
│   └── plugins.json                # Manifes CLI runtime plugin yang dibundel
├── database/                       # Migrasi, seed, dan metadata/*.json hasil kompilasi
├── runners/                        # Opsional: bundel CLI universal yang dibangun oleh afterServerBuild
├── vendor/                         # Paket workspace internal hasil kompilasi yang dirujuk melalui file:
├── node_modules/                   # Dependensi produksi hoisted dengan symlink yang dimaterialisasi
├── package.json                    # Mendeklarasikan exports (. / ./embedded / ./standalone) dan metadata nocobase
├── pnpm-workspace.yaml             # Pengaturan instalasi terisolasi, allowBuilds, overrides, dan patches
├── .npmrc                          # Konfigurasi tersanitasi yang hanya memuat registry
├── variables.json                  # Variabel lingkungan yang dibaca oleh aplikasi
└── config-manifest.json            # Metadata skema konfigurasi aplikasi yang dideklarasikan
```

`dist/package.json` mendeklarasikan `main: './server/embedded.js'`, `exports` (`.`, `./embedded`, `./standalone`), serta metadata build (`nocobase.relocatable: true`, `nocobase.buildTarget`, `builtAt`, `developmentPlugins`, `pluginSources`). Karena aset klien secara bawaan dibangun menggunakan path relatif `./`, artefak `dist/` yang sama dapat dipasang di `/`, `/main`, atau subpath mana pun tanpa membangun ulang; injeksi HTML runtime menulis ulang URL secara langsung saat disajikan (lihat [Deployment](deployment.md)).

## Verifikasi dependensi, modul native, dan pengemasan

### Pemeriksaan dependensi server dan pnpm nocobase dist check

Kode klien dibundel ke dalam `dist/client/` oleh Vite, sedangkan `dist/server/`, `dist/database/`, dan `dist/cli/` mempertahankan impor ESM telanjang yang di-resolve terhadap `dist/package.json` (yang dihasilkan dari `dependencies` di root):

- Impor nilai runtime yang digunakan oleh `server/`, `database/`, atau `cli/` wajib dideklarasikan pada `dependencies` di root.
- Pustaka khusus klien, perkakas pengujian, dan perkakas build harus ditempatkan di `devDependencies`.
- Paket internal di bawah `./packages/**` wajib mendefinisikan skrip `check` tidak kosong yang diverifikasi oleh `pnpm check:packages`.

`pnpm build` menjalankan `verify-server-deps` secara otomatis; untuk memverifikasi ulang `dist/` yang sudah ada tanpa membangun ulang, jalankan:

```bash
pnpm nocobase dist check
```

### Penargetan ulang modul native lintas platform dan dist retarget

Ketika host build dan host deployment berbeda sistem operasi, arsitektur CPU, atau versi mayor Node (misalnya membangun di macOS ARM64 dan men-deploy ke Linux x64), addon native `.node` harus sesuai dengan ABI target.

Anda dapat menargetkan ulang `dist/` yang sudah dibangun tanpa mengompilasi ulang kode klien atau TypeScript:

```bash
pnpm nocobase dist retarget --target linux-x64 --node-version 24
```

Versi mayor `--node-version` yang didukung adalah `20`, `22`, `24` (bawaan), dan `26`. **Memberikan `--node-version current` akan menimbulkan galat**—gunakan `--target current` untuk mencocokkan arsitektur host lokal dan ABI Node setempat. Penargetan ulang akan memperbarui `nocobase.buildTarget` di `dist/package.json`.

### Pemangkasan bundel, arsip --tar, dan cli build

- **Pemangkasan artefak**: Proses build otomatis menghapus `.bin`, deklarasi `.d.ts`, berkas `.map` pihak ketiga, dan dokumentasi `.md` di dalam `dist/node_modules/`.
- **Tarball deployment (`--tar`)**: `pnpm nocobase build --tar` mengarsipkan `dist/`, `config.example.yml`, serta opsional `Dockerfile` dan `Dockerfile.dockerignore` (bukan `.dockerignore`) ke dalam `storage/exports/dist.tar.gz`, sekaligus menghapus `.bin`, `dist/.env*`, `dist/config.yml`, `dist/config.yaml`, dan `dist/storage`.
- **Bundel CLI & runner mandiri (`cli build`)**: `@nocobase/app-plugin-agents/cli` membangun CLI universal ke dalam `dist/runners/` selama `afterServerBuild` (lewati dengan `NOCOBASE_SKIP_CLI_BUILD=1`); untuk arsip mandiri multi-platform, jalankan `pnpm nocobase cli build --targets ...` (lihat [CLI aplikasi](cli/app-cli.md)).

## Image container dan hook build plugin

### Mode source vs. prebuilt pada Dockerfile

Templat `Dockerfile` mendukung dua mode melalui `ARG DIST`:

| Mode | Argumen build | Perilaku dan skenario penggunaan |
| --- | --- | --- |
| **Build dari sumber (bawaan)** | `--build-arg DIST=source` | Mengompilasi secara native di `$BUILDPLATFORM` lalu menargetkan ulang modul native untuk `$TARGETARCH`, menghindari emulasi QEMU yang lambat |
| **Salinan prebuilt** | `--build-arg DIST=prebuilt` | Menyalin langsung `dist/` yang dibangun di host, memastikan bahwa `nocobase.buildTarget` cocok dengan `linux/<arch> glibc Node <major>` dan `nocobase.relocatable === true` |

Menjalankan `pnpm build` dan `pnpm nocobase dist retarget` di CI sebelum membangun image dengan `DIST=prebuilt` menghindari pemasangan ulang `devDependencies` di dalam Docker.

### CDN_BASE_URL, runtime-modules, dan hook build

- **`CDN_BASE_URL`**: Tetapkan `CDN_BASE_URL=https://cdn.example.com/my-app/` pada saat build untuk menyajikan bundel statis dari CDN; biarkan tidak diatur agar path relatif `./` yang dapat direlokasi tetap dipertahankan.
- **`runtime-modules`**: Build klien menghasilkan `dist/client/runtime-modules/manifest.json` dan modul bersama agar ekstensi runtime berbagi satu instans React dan runtime framework yang sama.
- **Hook build plugin**: Plugin yang terdaftar di `cli/plugins.ts` dapat mengaitkan hook ke `beforeBuild`, `afterClientBuild`, `afterServerBuild`, dan `afterBuild`. Lihat [Ekstensi CLI](../plugins/extensions/cli.md) dan [Build, registrasi, dan publikasi](../plugins/delivery/build-and-publish.md).

## Upgrade templat dan pemeriksaan kompatibilitas

Meng-upgrade templat aplikasi sambil mempertahankan kode bisnis, migrasi, tema, dan izin mengandalkan metadata versi templat untuk penggabungan tiga arah (three-way merge) yang bersih, diikuti pemeriksaan eject dan dry-run migrasi. Untuk prosedur upgrade bagi operator, lihat [Upgrade versi](../../manual/operations/upgrade.md).

### Metadata versi dan alur penggabungan tiga arah

Berkas `package.json` di root mencatat `nocobase.edition`, `templatePackage`, `upstreamTemplateVersion`, dan `upstreamTemplateCommit` (ditambah `presets` pada Enterprise). Saat mengambil paket templat komersial (Pro atau Enterprise) secara manual, selalu sertakan flag registry komersial pada `npm view` maupun `npm pack --json`:

```bash
# Menampilkan daftar versi yang tersedia (hapus --@nocobase:registry untuk edisi Community)
npm view @nocobase/app-template-pro versions --json \
  --@nocobase:registry=https://pkg-v3.nocobase.com/

# Mengunduh tarball dasar dan target untuk penggabungan tiga arah (gunakan --json untuk nama berkas tarball yang tepat)
npm pack @nocobase/app-template-pro@<target-version> --json \
  --@nocobase:registry=https://pkg-v3.nocobase.com/
```

Setelah menggabungkan perubahan struktural templat (`Dockerfile`, `vitest.config.ts`, `pnpm-workspace.yaml`, `scripts/`, `client/config/`, dan lainnya), perbarui `nocobase.edition`, `templatePackage` (saat berpindah edisi), `upstreamTemplateVersion`, dan `upstreamTemplateCommit`—serta salin `nocobase.presets` yang diperbarui pada Enterprise—lalu jalankan `pnpm install`.

### Pemeriksaan unit hasil eject dan dry-run basis data

Setelah memasang dependensi hasil upgrade, verifikasi kompatibilitas dan jalankan gerbang kualitas lengkap sebelum merilis:

```bash
pnpm nocobase plugin eject --status          # Periksa halaman dan rute API yang di-eject
pnpm nocobase plugin eject --check           # Deteksi penyimpangan terhadap plugin hasil upgrade
pnpm nocobase db apply --dry-run             # Pratinjau migrasi basis data yang tertunda
pnpm nocobase db repair --dry-run            # Pratinjau tindakan perbaikan skema
pnpm check                                   # Jalankan gerbang statis, pengujian, dan build secara penuh
```

Lihat [Kustomisasi kode sumber](../plugins/delivery/source-customization.md) untuk memelihara unit yang di-eject.

## Dokumentasi terkait

- Kontrak deployment runtime, variabel lingkungan, dan penskalaan multi-instans: [Deployment](deployment.md)
- Jalankan pengujian unit, integrasi, kontrak, dan E2E sebelum membangun rilis: [Pengujian](testing.md)
- Periksa dan selaraskan unit plugin yang di-eject saat upgrade templat: [Kustomisasi kode sumber](../plugins/delivery/source-customization.md)
- Panduan operasional untuk upgrade versi dan perpindahan edisi: [Panduan › Upgrade versi](../../manual/operations/upgrade.md)
