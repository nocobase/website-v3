---
title: Build dan publikasi
metaDescription: "Build dan kirimkan plugin lokal NocoBase 3 bersama aplikasi Anda, patuhi aturan peerDependencies, tarball, dan pengemasan nocobase.ejectable, serta publikasikan plugin bersama ke registry npm privat tim."
---

**Plugin lokal dapat tetap di-build dan dikirimkan di dalam aplikasinya tanpa pernah dipublikasikan ke npm.** Plugin lokal di bawah `packages/` terhubung ke aplikasi melalui dependensi `workspace:*` dan pendaftaran runtime eksplisit; saat Anda menjalankan `pnpm build` dari root aplikasi, alur build akan mengompilasi plugin workspace sesuai urutan dependensi dan mengumpulkan artefak runtime ke dalam `dist/vendor/`.

Publikasikan plugin ke registry npm privat tim atau publik ketika beberapa aplikasi atau tim perlu menggunakannya bersama serta mengelola versi dan jadwal pembaruan secara independen. Setelah dipublikasikan, kode sumbernya dapat tetap berada di workspace aplikasi asal menggunakan `workspace:*` untuk pemeliharaan berkelanjutan sementara aplikasi lain memasang versi yang telah dipublikasikan.

> Perhatikan batas dengan kode sumber UI yang dapat diedit: plugin mendistribusikan layanan runtime, API, dan komponen yang dipelihara secara berkelanjutan; kode sumber UI yang ditujukan untuk disalin dan diedit langsung di dalam aplikasi termasuk dalam UI Library (didistribusikan melalui `shadcn add`), bukan di dalam direktori `registry/` milik plugin sendiri. Lihat [Ekstensi Client](../extensions/client.md).

## Build lokal dan pengiriman terbundel bersama aplikasi

Untuk plugin lokal yang hanya melayani aplikasi saat ini, jalankan pemeriksaan plugin dan build penuh aplikasi dari root aplikasi:

```bash
pnpm --filter @my-company/app-plugin-announcements check
pnpm build
```

Pastikan direktori `dist/` milik plugin berisi ekspor publik yang diharapkan, deklarasi tipe `.d.ts`, migrasi dan seed hasil kompilasi, serta `.manifest.json`. Verifikasi alur kerja inti pada aplikasi yang berjalan, lalu lakukan deployment seperti biasa (lihat [Build](../../app/build.md) dan [Deployment](../../app/deployment.md)).

## Aturan pengemasan sebelum publikasi

Sebelum memublikasikan plugin ke registry npm mana pun (publik maupun privat tim), penuhi tiga kontrak pengemasan berikut.

### `peerDependencies` dan batas dependensi

- **Paket sensitif identitas dan semua impor nilai client wajib berada di `peerDependencies`, bukan di `dependencies`**: termasuk `@nocobase/service-provider`, `@nocobase/db`, `@nocobase/app-server`, `@nocobase/audit`, `@nocobase/app-client`, `@nocobase/app-cli`, `@nocobase/i18n`, `@tanstack/react-query`, `@nocobase/queue`, `@nocobase/message-broker`, `@nocobase/jobs`, `@nocobase/lifecycle`, `@nocobase/concurrency`, `react`, pustaka helper client, serta plugin sejawat `@nocobase/app-plugin-*`. Memasang dua salinan akan memecah identitas `ServiceToken` atau React Context saat runtime.
- **Jangan deklarasikan paket khusus host**: jangan pernah mendeklarasikan `hono-openapi` di field dependensi mana pun; selalu impor `describeRoute`, `apiValidator`, dan helper respons dari `@nocobase/app-server/router`.
- **Pastikan `workspace:` terselesaikan dengan bersih**: `pnpm pack` dan `pnpm publish` menyelesaikan `workspace:^` ke rentang versi aktual paket workspace; periksa `package.json` hasil pengemasan untuk memastikan tidak ada protokol `workspace:` maupun `catalog:` yang tersisa dan bahwa rilis stabil tidak secara tidak sengaja bergantung pada runtime `-beta.*`.

### Isi tarball dan aturan pengemasan `nocobase.ejectable`

| Jenis plugin | `files` di `package.json` | `publishConfig.exports` |
| --- | --- | --- |
| Plugin terkompilasi standar | `dist` (ditambah `skills` jika Skills disediakan); kecualikan `server/`, `database/`, dan `CHANGELOG.md` | `types` dan `import` untuk `./client`, `./server`, dan `./cli` semuanya mengarah ke `dist/` |
| Plugin ejectable (`nocobase.ejectable`) | Sertakan `dist`, `client`, `server` (ditambah `shared` dan `skills` sesuai kebutuhan), kecualikan `dist/client/**/*.js` dan `.map`, serta **selalu kecualikan `database/` dan `CHANGELOG.md`** | Setiap entri `./client*` mempertahankan `types` di bawah `dist/` dan mengarahkan `import` ke kode sumber `.ts`; `./server*` tetap mengarah ke artefak hasil kompilasi di `dist/` |

- Sertakan kode sumber `server/` di dalam paket hanya ketika `nocobase.ejectable` dideklarasikan agar `nocobase plugin eject` dapat menyalinnya; runtime tidak memindai direktori `server/` secara otomatis, sehingga tidak menutupi `dist/server/`.
- **Kode sumber `database/` wajib selalu dikecualikan dari tarball**, memastikan aplikasi pengguna memuat migrasi, seed, dan `.manifest.json` hasil kompilasi secara eksklusif dari `dist/database/`. Lihat [Kustomisasi kode sumber](source-customization.md).

## Memublikasikan ke registry npm privat tim

Menggunakan plugin announcements dari [Menulis plugin pertama Anda](../start/first-plugin.md) sebagai contoh, langkah-langkah berikut memublikasikannya sebagai `@my-company/app-plugin-announcements@0.1.0` ke registry privat tim (seperti Verdaccio, GitHub Packages, atau Nexus) dan memverifikasi pemasangannya di aplikasi lain.

### 1. Konfigurasikan registry dan masuk

Tambahkan URL registry berscope milik organisasi Anda ke `.npmrc` di root aplikasi yang memelihara plugin (pertahankan pengaturan `@nocobase` yang sudah ada; jika tim Anda belum memiliki registry privat, Anda dapat menjalankan registry lokal sementara dengan [Verdaccio](https://www.verdaccio.org/docs/docker/)):

```ini
@my-company:registry=https://npm.example.com/
```

Masuk dengan akun yang memiliki izin publikasi (di CI, suntikkan kredensial melalui secret terproteksi; jangan pernah melakukan commit token ke berkas kode sumber repositori atau `.npmrc`):

```bash
npm login --registry https://npm.example.com/
npm whoami --registry https://npm.example.com/
```

### 2. Siapkan manifest plugin dan nama paket

Pertahankan direktori `packages/app-plugin-announcements/` dan pastikan manifest pra-publikasi konsisten:

| Lokasi | Penyesuaian |
| --- | --- |
| `package.json` plugin | Pastikan `name` adalah `@my-company/app-plugin-announcements`, atur `version` rilis, dan hapus `private: true` |
| `publishConfig` | Tambahkan `"registry": "https://npm.example.com/"` di dalam objek `publishConfig` yang **sudah ada**; jangan pernah menimpa `publishConfig.exports` atau `publishConfig.imports` |
| Deklarasi Client / Server | Perbarui `packageName`, namespace terjemahan, pengujian, dan referensi nama paket di `skills/` |
| Berkas aplikasi host | Jika Anda mengganti nama paket, perbarui `package.json` root (tetap gunakan `workspace:*`) serta jalur impor `plugins.ts` di setiap sisi runtime, lalu jalankan `pnpm install` |

> Saat membuat plugin baru yang ditujukan untuk dibagikan, kirimkan nama paket lengkap secara langsung ke `pnpm create @nocobase/plugin@beta @my-company/app-plugin-announcements ...` agar tidak perlu mengganti nama di kemudian hari. Jika plugin bergantung pada paket workspace lain, publikasikan dependensi tersebut terlebih dahulu.

### 3. Periksa dan inspeksi tarball

Jalankan pemeriksaan penuh dari root aplikasi dan kemas arsipnya untuk memeriksa hasil aktualnya:

```bash
pnpm --filter @my-company/app-plugin-announcements check
pnpm --filter @my-company/app-plugin-announcements pack --pack-destination ./artifacts
tar -tzf artifacts/my-company-app-plugin-announcements-0.1.0.tgz
tar -xOf artifacts/my-company-app-plugin-announcements-0.1.0.tgz package/package.json
```

Daftar periksa verifikasi:

- Entri publik seperti `./client`, `./server`, dan `./cli` mengarah ke berkas yang benar-benar ada di dalam arsip.
- Arsip tidak berisi kode sumber `database/` (hanya `dist/database/` hasil kompilasi dan `.manifest.json`), serta tidak memuat konfigurasi aplikasi, rahasia, atau `CHANGELOG.md`.
- `package.json` yang dikemas tidak mengandung protokol `workspace:` atau `catalog:` yang belum terselesaikan; jangan pernah melakukan commit arsip `.tgz` ke Git.

### 4. Publikasikan dan verifikasi pemasangan di aplikasi lain

Pratinjau dengan dry run sebelum memublikasikan:

```bash
pnpm --filter @my-company/app-plugin-announcements publish --dry-run
pnpm --filter @my-company/app-plugin-announcements publish
npm view @my-company/app-plugin-announcements@0.1.0 version --registry https://npm.example.com/
```

Verifikasi pemasangan dan perilaku runtime dari **root aplikasi target lain yang dibuat dengan `create-app`**:

1. Konfigurasikan `@my-company:registry=https://npm.example.com/` di `.npmrc` aplikasi target dan masuk dengan akun baca-saja.
2. Jika jeda usia rilis (release-age cooldown) pnpm memblokir paket yang baru dipublikasikan, tambahkan scope Anda sendiri ke `pnpm-workspace.yaml` aplikasi target:

```yaml
minimumReleaseAgeExclude:
  - '@my-company/*'
```

3. Lakukan pratinjau, pasang dan daftarkan, lalu verifikasi baik mode dev maupun build produksi:

```bash
pnpm nocobase plugin register @my-company/app-plugin-announcements --version 0.1.0 --dry-run
pnpm nocobase plugin register @my-company/app-plugin-announcements --version 0.1.0
pnpm dev
# Verifikasi build produksi di terminal lain
pnpm build
```

Untuk rilis berikutnya, naikkan `version` dan publikasikan versi baru alih-alih menimpa versi yang sudah dipublikasikan. Aplikasi pengguna melakukan upgrade dengan `pnpm nocobase plugin update`, lalu melakukan build ulang dan deploy ulang (lihat [Referensi CLI](../../reference/cli.md)).

## Dokumentasi terkait

- Jalankan pengujian plugin dan daftar periksa sebelum publikasi: [Pengujian](testing.md)
- Metadata paket, `publishConfig.exports`, dan aturan daftar `files`: [Struktur plugin](../start/plugin-structure.md)
- Sertakan AI Skills di dalam paket plugin yang dipublikasikan: [Plugin Skills](plugin-skills.md)
- Perintah di aplikasi konsumen (`plugin register`, `plugin update`, `plugin inspect`): [Referensi CLI](../../reference/cli.md)
