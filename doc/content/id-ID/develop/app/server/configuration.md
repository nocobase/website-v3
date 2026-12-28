---
title: Konfigurasi
metaDescription: "Kuasai konfigurasi server NocoBase 3 langkah demi langkah: pisahkan AppConfig dari tabel basis data bisnis, deklarasikan konfigurasi statis berbasis bidang di bawah server/config/, ekspos kunci yang aman ke browser melalui public, dan aktifkan pembaruan langsung yang dapat ditulis dengan endpoint sectionSettings()."
---

Saat mengembangkan server aplikasi, Anda pasti memiliki parameter yang tidak seharusnya ditulis secara hardcode di dalam kode sumber, tetapi juga tidak perlu menjadi tabel basis data bisnis: batas waktu (timeout) layanan eksternal dan kunci penandatanganan, feature flag modul, ukuran halaman default, URL callback pihak ketiga, dan sebagainya. Membaca `process.env` secara langsung di berbagai bagian kode membuat audit variabel yang hilang sebelum peluncuran menjadi sulit dan mempermudah kebocoran secret ke log atau respons kesalahan.

Sistem konfigurasi NocoBase 3 (`AppConfig`) menyatukan parameter tersebut ke dalam satu deklarasi tunggal: **deklarasikan bagian konfigurasi satu kali** di bawah `server/config/` dan Anda otomatis mendapatkan nilai default, pemetaan eksplisit ke `config.yml` dan variabel lingkungan, validasi pra-startup (`config check`), serta penyensoran rahasia otomatis. Kapan pun dibutuhkan, Anda dapat menambahkan satu properti untuk mengekspos bidang yang aman ke browser atau mengizinkan administrator menyunting nilai secara online dengan sinkronisasi langsung lintas instans.

> [!TIP]
> Jika Anda hanya perlu menyunting `config.yml` dan `.env` saat deployment, lihat [Manual › Konfigurasi](../../../manual/operations/configuration.md). Jika Anda sedang mengembangkan plugin yang dapat digunakan ulang, lihat [Pengembangan plugin › Ekstensi konfigurasi](../../plugins/extensions/configuration.md). Untuk mendalami penggabungan lima lapis, mesin rekonsiliasi, dan detail internal penyimpanan terenkripsi, lihat [Pemuatan konfigurasi](../../framework/configuration-loading.md).

## Pilih lokasi yang tepat terlebih dahulu: apa yang masuk ke AppConfig

Tidak semua pengaturan yang dapat diubah cocok diletakkan di `AppConfig`. Sebelum mendeklarasikan suatu bagian, pilih batas penyimpanan yang tepat berdasarkan karakteristik datanya:

| Karakteristik data | Lokasi yang disarankan | Contoh umum |
| --- | --- | --- |
| Berbeda antar lingkungan, dibutuhkan sebelum terhubung ke basis data, atau dikelola operator di `config.yml` / variabel lingkungan | **Konfigurasi statis (`AppConfig` baca-saja)** | Timeout layanan eksternal, sakelar fitur baca-saja, parameter koneksi deployment |
| Parameter global tingkat aplikasi dengan baseline operator dan penyuntingan online sesekali oleh admin yang tersinkronisasi lintas instans | **Konfigurasi yang dapat ditulis (`AppConfig` `writable`)** | Sakelar modul, ukuran halaman default, kredensial integrasi eksternal, koleksi layanan bernama (`dynamicEntries`) |
| Rekaman yang sering dibuat/dihapus, bercakupan per departemen/pengguna/proyek, atau membutuhkan paginasi dan kunci asing | **Tabel basis data bisnis (`@nocobase/db`)** | Kamus referensi, templat alur persetujuan, paket penagihan, templat ekspor |
| Preferensi pribadi untuk masing-masing pengguna akhir | **Preferensi pengguna (`userPreferences`)** | Bahasa pribadi, skema warna, preset tema, lebar kolom tabel |

Penyimpanan konfigurasi runtime dirancang untuk pengaturan tingkat aplikasi berfrekuensi rendah (dibatasi maksimal `2000` entri total dan `64 KiB` per nilai). Kapan pun data memerlukan pencarian berhalaman, relasi dengan tabel bisnis, atau dapat tumbuh hingga ratusan baris, buatlah tabel basis data bisnis secara langsung.

## Langkah 1: Deklarasikan dan baca konfigurasi statis baca-saja

Menggunakan bagian aplikasi netral bernama **`feature`** sebagai contoh, mari mulai dari konfigurasi statis baca-saja yang paling umum (mendukung `config.yml`, pemetaan variabel lingkungan eksplisit, validasi pra-startup, dan penyensoran otomatis, tanpa penyimpangan saat runtime).

### 1. Buat berkas bagian di bawah `server/config/`

Buat `server/config/feature.ts` dan deklarasikan tipe, nilai default, variabel lingkungan, serta kebijakan sensor masing-masing bidang secara terpadu di dalam `fields`:

```ts
// server/config/feature.ts
import {
  defineAppConfig,
  type AppConfigFactory,
} from '@nocobase/app-server/config';

export interface FeatureConfig {
  readonly timeoutMs?: number;
  readonly enabled?: boolean;
  readonly pageSize?: number;
  readonly apiSecret?: string;
}

const feature: AppConfigFactory<FeatureConfig> = defineAppConfig<FeatureConfig>(
  {
    fields: {
      timeoutMs: {
        type: 'number',
        default: 3_000,
        env: { name: 'FEATURE_TIMEOUT_MS', integer: true },
        description:
          'Batas waktu permintaan dalam milidetik (100-30000). Mengubahnya memerlukan restart.',
        examples: [1500, 3000, 5000],
      },
      enabled: {
        type: 'boolean',
        default: true,
        env: 'FEATURE_ENABLED',
        description: 'Mengaktifkan atau menonaktifkan fitur aplikasi.',
      },
      pageSize: {
        type: 'number',
        default: 20,
        env: { name: 'FEATURE_PAGE_SIZE', integer: true },
        description: 'Jumlah item default yang dikembalikan per halaman (1-100).',
        examples: [10, 20, 50],
      },
      apiSecret: {
        type: 'string',
        secret: true, // Otomatis disensor sebagai [redacted]; pemeriksaan tipe melarang public: true
        env: 'FEATURE_API_SECRET',
        description: 'Rahasia bersama khusus server yang disegel di penyimpanan konfigurasi.',
      },
    },
    // Validasi pra-startup murni (tanpa panggilan jaringan, tanpa akses basis data, jangan sertakan nilai rahasia pada pesan kesalahan)
    validate(value, context) {
      if (
        value.timeoutMs !== undefined &&
        (!Number.isInteger(value.timeoutMs) ||
          value.timeoutMs < 100 ||
          value.timeoutMs > 30_000)
      ) {
        context.error(
          'timeoutMs',
          'harus berupa bilangan bulat antara 100 hingga 30000 milidetik.',
        );
      }
      if (
        value.pageSize !== undefined &&
        (!Number.isInteger(value.pageSize) ||
          value.pageSize < 1 ||
          value.pageSize > 100)
      ) {
        context.error('pageSize', 'harus berupa bilangan bulat dari 1 sampai 100.');
      }
    },
  },
);

export default feature;
```

- Opsi `env` inline otomatis menyimpulkan parser variabel lingkungan dari `type`, mewarisi `secret: true`, dan menandai bidang yang memiliki default sebagai opsional. Untuk bidang numerik yang wajib berupa bilangan bulat ketat, teruskan `{ name: '...', integer: true }` agar angka pecahan ditolak saat penguraian.
- Jangan pernah menulis `${VAR}` di `config.yml` atau `config.example.yml`: YAML tidak mengekspansi variabel lingkungan; deklarasikan pemetaan eksplisit melalui `env` sebagai gantinya.

### 2. Daftarkan di `server/config/index.ts`

Pertahankan seluruh bagian bawaan templat, pasang bagian baru di dalam `defaultAppConfigs({ ... })` (nama properti cocok dengan kunci tingkat atas di `config.yml`), dan tambahkan contoh berkomentar ke `config.example.yml` tanpa rahasia sungguhan:

```ts
// server/config/index.ts
import { defaultAppConfigs } from '@nocobase/app-server/config';
import feature from './feature.js';
// ... pertahankan impor templat yang ada

export default defaultAppConfigs({
  // ... pertahankan bagian templat yang ada
  feature,
});
```

Atur baseline deployment di `config.yml` sesuai kebutuhan:

```yaml
# config.yml
feature:
  timeoutMs: 4500
  pageSize: 30
```

### 3. Baca di server

Baca nilai secara konsisten melalui `app.config.get()` di dalam kelas `ServiceProvider`, layanan domain, dan handler rute alih-alih membaca `process.env` secara langsung:

```ts
import type { FeatureConfig } from '../config/feature.js';

const timeoutMs = app.config.get<number>('feature.timeoutMs') ?? 3_000;
const feature = app.config.get<FeatureConfig>('feature');
```

Bagian statis baca-saja dapat dibaca selama `register()` atau `boot()`. Pengaturan bawaan (seperti `app.publicOrigin` dan `i18n.defaultLocale`) menggunakan API yang persis sama; lihat [Referensi konfigurasi](../../reference/configuration.md). Untuk membaca konfigurasi pada berbagai kedalaman bootstrap di perintah CLI, lihat [Menulis perintah aplikasi](../cli/app-commands.md).

## Langkah 2: Publikasikan bidang secara aman ke browser

Ketika browser perlu membaca bidang konfigurasi server (seperti sakelar `enabled` dan `pageSize` default), cukup tambahkan `public: true` pada bidang tersebut:

```ts
// server/config/feature.ts (hanya menampilkan penambahan bidang secara bertahap)
fields: {
  timeoutMs: { /* Khusus server; jangan tambahkan public */ },
  enabled: {
    type: 'boolean',
    default: true,
    public: true, // Disuntikkan ke app.config.public browser melalui HTML awal
    env: 'FEATURE_ENABLED',
  },
  pageSize: {
    type: 'number',
    default: 20,
    public: true,
    env: { name: 'FEATURE_PAGE_SIZE', integer: true },
  },
  apiSecret: { /* Bertanda secret: true; TypeScript dan validasi startup sama-sama melarang public: true */ },
}
```

Untuk membaca nilai yang dipublikasikan server di browser dan mendeklarasikan hook kode khusus browser, lihat [Klien › Konfigurasi](../client/configuration.md).

## Langkah 3: Aktifkan penyuntingan online dan pembaruan langsung sesuai kebutuhan

Aktifkan mode dapat ditulis (`writable`) hanya ketika administrator perlu menyimpan perubahan langsung dari UI admin dan menyinkronkannya ke seluruh instans klaster secara otomatis. Saat diaktifkan, konfigurasi diresolusi melintasi lima lapisan dari prioritas terendah ke tertinggi: **default kode < `config.yml` < penyimpanan online basis data < variabel lingkungan < override memori dalam proses** (untuk detail lengkap pelapisan dan rekonsiliasi, lihat [Pemuatan konfigurasi](../../framework/configuration-loading.md)).

### Deklarasikan `writable`, `apply`, dan berlangganan pembaruan langsung

Di `server/config/feature.ts`, tambahkan secara bertahap `writable: true` dan `apply: 'live'` pada bidang yang dapat disunting secara online (jika `apply` dihilangkan atau disetel ke `'restart'`, perubahan baru berlaku setelah restart):

```ts
// server/config/feature.ts (mengaktifkan penyuntingan online secara bertahap)
defineAppConfig<FeatureConfig>({
  // liveMode default adalah 'read-on-use'; deklarasikan 'subscribe' hanya jika menyimpan cache koneksi/klien berumur panjang:
  // liveMode: 'subscribe',
  fields: {
    timeoutMs: {
      /* Pertahankan sebagai parameter deployment statis tanpa writable */
      apply: 'restart',
    },
    enabled: { /* ...deklarasi bidang asli */, writable: true, apply: 'live' },
    pageSize: { /* ...deklarasi bidang asli */, writable: true, apply: 'live' },
    apiSecret: {
      /* ...deklarasi bidang asli (termasuk secret: true) */,
      writable: true, // Otomatis dienkripsi saat disimpan menggunakan secrets.keys
      apply: 'live',
    },
  },
  validate(value, context) { /* Pertahankan validasi yang ada */ },
});
```

Ikuti dua aturan saat mengonsumsi konfigurasi yang dapat ditulis:

1. **Jangan pernah membaca bagian `writable` di `ServiceProvider.register()`**: penyimpanan konfigurasi basis data belum terpasang, sehingga memicu peringatan `CONFIG_READ_BEFORE_STORE` dan mengembalikan nilai sebelum penyimpanan. Selalu baca di `boot()` atau saat menangani permintaan.
2. **`liveMode` bernilai default `'read-on-use'`**: selama kode Anda memanggil `app.config.get()` sesuai permintaan, pembaruan langsung berlaku otomatis tanpa kode boilerplate langganan. Deklarasikan `liveMode: 'subscribe'` pada bagian tersebut hanya ketika layanan memegang koneksi dalam memori, instans klien, atau timer, lalu berlangganan di `boot()` dan berhenti berlangganan di `shutdown()` (jangan pernah memanggil `update()` atau `reload()` di dalam callback):

```ts
import type { Application } from '@nocobase/app-server/application';
import { ServiceProvider } from '@nocobase/service-provider';
import type { FeatureConfig } from '../config/feature.js';

export class FeatureClientProvider extends ServiceProvider<Application> {
  readonly name = 'app/feature-client';
  private unsubscribe?: () => void;

  override async boot(): Promise<void> {
    this.applyRuntimeConfig(this.app.config.get<FeatureConfig>('feature'));
    this.unsubscribe = this.app.config.subscribe<FeatureConfig>(
      'feature',
      ({ current }) => {
        this.applyRuntimeConfig(current);
      },
    );
  }

  override async shutdown(): Promise<void> {
    this.unsubscribe?.();
    this.unsubscribe = undefined;
  }

  private applyRuntimeConfig(_config: FeatureConfig | undefined): void {
    // Segarkan klien dalam memori atau kebijakan cache
  }
}
```

> [!NOTE]
> Jangan pernah mendeklarasikan `bootstrap: true` dan `writable` pada bagian yang sama: bagian bootstrap dibaca sebelum terhubung ke basis data dan selalu bersifat baca-saja.

### Bangun endpoint pengaturan terproteksi dengan `sectionSettings()`

NocoBase 3 sengaja tidak menyediakan endpoint tulis `/api/config` generik yang mencampur seluruh pengaturan aplikasi. Pengaturan yang dapat disunting berada di rute milik masing-masing domain (misalnya `/api/feature/settings`) dan halaman System settings, dilindungi dengan autentikasi dan penjaga otorisasi administrator (lihat [Rute](routes.md) dan [Otorisasi](authorization.md)).

Helper `sectionSettings()` dari `@nocobase/app-server/config` menangani pembacaan tersensor, fallback baca-saja saat `config.store.type: none`, daftar izin bidang (allowlist), melewati placeholder rahasia `[redacted]`, mengonversi nilai `null` atau baseline menjadi `unset`, penguncian optimistik melalui `expectedRevision`, serta pemetaan standar `ApiError` (memanggil `app.config.toApiError()` secara internal sehingga Anda tidak memerlukan penerjemahan `onError` manual):

```ts
// server/routes/feature-settings.ts
import type { Application } from '@nocobase/app-server/application';
import { sectionSettings } from '@nocobase/app-server/config';
import { apiValidator, defineApiRoutes } from '@nocobase/app-server/router';
import { authenticationToken } from '@nocobase/app-plugin-authentication/server';
import { authorizationToken } from '@nocobase/app-plugin-authorization/server';
import { Hono } from 'hono';
import { z } from 'zod';

const READ_FIELDS = ['timeoutMs', 'enabled', 'pageSize', 'apiSecret'] as const;
const WRITE_FIELDS = ['enabled', 'pageSize', 'apiSecret'] as const;

const PatchInput = z.object({
  revision: z.string().min(1),
  enabled: z.boolean().optional(),
  pageSize: z.number().int().min(1).max(100).optional(),
  apiSecret: z.string().nullable().optional(),
});

// FEATURE_SETTINGS_READ / FEATURE_SETTINGS_MANAGE adalah aksi izin yang dideklarasikan di modul otorisasi Anda
export const featureSettingsRoutes = defineApiRoutes<Application>((app) => {
  const auth = app.container.resolve(authenticationToken);
  const authz = app.container.resolve(authorizationToken);
  const readFacade = sectionSettings(app.config, 'feature', {
    fields: READ_FIELDS,
  });
  const writeFacade = sectionSettings(app.config, 'feature', {
    fields: WRITE_FIELDS,
  });

  const router = new Hono();

  router.get(
    '/feature/settings',
    auth.required(),
    authz.guard(FEATURE_SETTINGS_READ),
    async (c) => {
      const canManage = await c.var.authz.can(FEATURE_SETTINGS_MANAGE);
      return c.json({ data: readFacade.read({ canUpdate: canManage }) });
    },
  );

  router.patch(
    '/feature/settings',
    auth.required(),
    authz.guard(FEATURE_SETTINGS_MANAGE),
    apiValidator('json', PatchInput),
    async (c) => {
      const { revision, ...values } = c.req.valid('json');
      const result = await writeFacade.update(values, {
        expectedRevision: revision,
        actor: c.var.authz.identity.principal.id,
      });
      return c.json({
        data: {
          ...readFacade.read({ canUpdate: true }),
          takesEffect: result.takesEffect,
          hint: result.hint,
        },
      });
    },
  );

  return router;
});
```

Tambahkan `featureSettingsRoutes` ke array yang diekspor di `server/routes/index.ts` untuk melayani `/api/feature/settings`. Setelah dihubungkan ke halaman **System settings › Feature configuration** dan disimpan, UI otomatis menampilkan sumber aktif setiap bidang (`deployment`, `defaults`, `store`), lencana restart, placeholder rahasia `[redacted]`, serta umpan balik efek langsung:

![System settings › Feature configuration: panel kiri menampilkan parameter statis yang memerlukan restart (source: deployment), sakelar dan ukuran halaman yang dapat diedit langsung (source: store), serta API secret yang disensor ([redacted]); panel kanan membaca app.config.public sekaligus hook client/config/feature.ts](/assets/develop/configuration/app-server-feature-settings-zh.png)

- Ketika penulisan memodifikasi bidang `apply: 'restart'`, frontend dapat memeriksa `takesEffect` (`'restart'` / `'restartAll'`) untuk meminta operator melakukan restart, atau memanggil `app.config.requestRestart({ scope: 'auto', reason, actor })` ketika izin restart dan orkestrator tersedia.
- Untuk orkestrasi penulisan yang lebih terperinci, gunakan primitif tingkat lebih rendah `planLeafPatch()`, `commitNamedEntryChanges()`, dan `app.config.toApiError()` secara langsung.

### Kelola entri bernama dinamis (seperti `providers.*`)

Jika suatu bagian mengelola entri bernama yang ditambahkan dan dihapus secara dinamis (seperti beberapa koneksi layanan eksternal), kombinasikan `dynamicEntries`, `variants`, dan `references` di dalam `defineAppConfig()`, serta gunakan `namedEntryConfig()` dan `findConfigReferences()` di rute Anda. Untuk deklarasi lengkap dan contoh nyata, lihat [Pengembangan plugin › Ekstensi konfigurasi](../../plugins/extensions/configuration.md).

## Validasi pengembangan dan diagnostik CLI

Setelah menambahkan atau memperbarui `server/config/*.ts`, gunakan CLI bawaan untuk memvalidasi deklarasi, memeriksa kunci yang dipublikasikan, meninjau variabel lingkungan, dan melacak penimpaan antar lapisan.

### 1. Validasi deklarasi dan periksa kunci yang dipublikasikan

```bash
pnpm nocobase config check --strict
```

Contoh keluaran (menunjukkan `feature.enabled` dan `feature.pageSize` dipublikasikan secara aman ke `config.public`, sementara `feature.timeoutMs` dan `feature.apiSecret` tetap berada di server):

```text
Checked /path/to/app/config.yml
Published to the browser (config.public):
  auth.emailAndPassword.enabled = true
  feature.enabled = true
  feature.pageSize = 30
No problems found.
```

### 2. Lacak penimpaan lapis demi lapis untuk satu path (`--explain`)

Misalnya, dengan default kode `20`, `config.yml` bernilai `30`, dan penyimpanan online admin bernilai `25`, teruskan `FEATURE_PAGE_SIZE=15` sementara untuk memverifikasi prioritas:

```bash
FEATURE_PAGE_SIZE=15 pnpm nocobase config get feature.pageSize --explain
```

Keluaran menampilkan keempat lapisan sumber, nilai efektif akhir, serta alasan mengapa bidang tersebut baca-saja karena variabel lingkungan (`lockedByEnv`):

```text
feature.pageSize = 15 (FEATURE_PAGE_SIZE)
feature.pageSize:
  defaults: 20
  deployment (config.yml): 30
  store: 25
  env (FEATURE_PAGE_SIZE): 15
  effective: 15 from FEATURE_PAGE_SIZE (lockedByEnv)
  policy: editable=false, apply=live, recommendedTarget=env
Revisions: file=d7b78bebd9c5083c, store=5
```

### 3. Periksa variabel lingkungan yang dideklarasikan dan manifes konfigurasi

```bash
# Daftar seluruh variabel lingkungan yang dideklarasikan aplikasi (entri [secret] otomatis disensor)
pnpm nocobase config env

# Ekspor metadata konfigurasi lengkap untuk satu bagian (writable, public, secret, apply, liveMode, dll.)
pnpm nocobase config manifest --section feature
```

Cuplikan keluaran `config env` untuk `feature`:

```text
○ FEATURE_API_SECRET   feature.apiSecret — Rahasia bersama khusus server yang disegel di penyimpanan konfigurasi.  [secret]
○ FEATURE_ENABLED      feature.enabled — Mengaktifkan atau menonaktifkan fitur aplikasi.
○ FEATURE_PAGE_SIZE    feature.pageSize — Jumlah item default yang dikembalikan per halaman (1-100).
○ FEATURE_TIMEOUT_MS   feature.timeoutMs — Batas waktu permintaan dalam milidetik (100-30000). Mengubahnya memerlukan restart.
```

Menjalankan `pnpm build` otomatis menuliskan `dist/config-manifest.json` dan `dist/variables.json` bagi perkakas deployment tanpa pernah membundel berkas `.env` atau `config.yml` lokal ke dalam artefak build.

### Daftar periksa jebakan

- **Teruskan `null` alih-alih string kosong `""` untuk mereset ke default**: menulis `""` meninggalkan penimpaan di `store` yang terus menutupi `config.yml`. Meneruskan `null` atau baseline deployment memungkinkan `sectionSettings()` / `planLeafPatch()` mengonversi perubahan menjadi `unset` secara otomatis.
- **Jangan pernah melakukan commit `config.yml` atau `.env` ke Git**: commit hanya `config.example.yml`, dan jangan pernah memasukkan kata sandi atau rahasia sungguhan ke dalam berkas contoh tersebut.
- **Deklarasikan setiap variabel lingkungan melalui `defineAppConfig()`**: melewati `app.config.get()` untuk membaca `process.env` secara langsung akan melewatkan `config env`, `dist/variables.json`, penyensoran, dan validasi tipe.

## Dokumentasi terkait

- Pembacaan dua saluran browser dan konfigurasi klien tingkat kode: [Klien › Konfigurasi](../client/configuration.md)
- Panduan operator untuk `config.yml` dan rotasi kunci utama: [Panduan › Konfigurasi aplikasi](../../../manual/operations/configuration.md)
- Konfigurasi plugin dua sisi tanpa templat, varian dinamis, dan migrasi upgrade: [Pengembangan plugin › Ekstensi konfigurasi](../../plugins/extensions/configuration.md)
- Batas konfigurasi portal dan retensi saat pencopotan: [Pengembangan portal › Ekstensi konfigurasi](../../portal/extensions/configuration.md)
- Pemuatan lima lapis, mesin rekonsiliasi, penyimpanan terenkripsi, dan sinkronisasi multi-instans: [Pemuatan konfigurasi](../../framework/configuration-loading.md)
- Bagian bawaan, variabel lingkungan, dan kode kesalahan: [Referensi konfigurasi](../../reference/configuration.md)
- Opsi CLI lengkap: [Referensi CLI](../../reference/cli.md)
