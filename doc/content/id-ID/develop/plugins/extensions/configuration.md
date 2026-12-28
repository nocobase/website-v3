---
title: Ekstensi konfigurasi
metaDescription: "Kuasai siklus hidup lengkap konfigurasi plugin NocoBase 3: pilih titik masuk yang tepat berdasarkan tiga batas fisik, kirimkan konfigurasi server dan client tanpa templat melalui defineServerPlugin({ config }) dan defineClientPlugin({ config }), dukung override host, pengambilalihan replaces, varian dinamis, serta migrasi penyimpanan konfigurasi."
---

Saat membangun plugin yang dapat digunakan ulang, Anda menghadapi dilema praktis: kode plugin tidak dapat mengetahui kredensial eksternal, batas waktu (timeout), atau kebutuhan kustomisasi UI tiap aplikasi host sejak awal; pada saat yang sama, plugin tidak boleh membaca atau menulis `config.yml` milik host secara langsung, maupun memaksa host memelihara berkas konfigurasi boilerplate untuk setiap plugin yang dipasang.

Untuk menyelesaikannya, NocoBase 3 merancang konfigurasi plugin berdasarkan model **tanpa templat (zero-template)** yang simetris di kedua sisi—**plugin menyertakan nilai default bawaan, dan host hanya melakukan override bila diperlukan**:

- Plugin mendeklarasikan bagian konfigurasi server-nya langsung di dalam `defineServerPlugin({ config })` (dan secara simetris di dalam `defineClientPlugin({ config })` saat hook kode khusus browser dibutuhkan), **tanpa menyalin berkas templat apa pun ke repositori host**.
- Host cukup mendaftarkan plugin di `server/plugins.ts` dan `client/plugins.ts` agar langsung siap dipakai—`config check`, `config env`, dan `config manifest` mengenalinya secara otomatis.
- Hanya ketika host benar-benar perlu menyesuaikan default, mengubah aturan, atau menukar callback frontend, barulah ia menimpa bagian bernama sama di bawah `server/config/` atau `client/config/` miliknya.

Untuk dasar `defineAppConfig()`, `writable`, `sectionSettings()`, dan kanal ganda browser di sisi aplikasi, lihat [Konfigurasi server](../../app/server/configuration.md) dan [Konfigurasi client](../../app/client/configuration.md). Di bawah ini, kita menggunakan plugin referensi resmi yang netral **`@nocobase/app-plugin-config-example` (bagian `example`)** untuk memandu langkah demi langkah ekstensi konfigurasi dua sisi yang dapat dijalankan, integrasi tanpa templat, varian dinamis, pengambilalihan komersial, serta migrasi upgrade.

## Memilih titik masuk yang tepat dengan tiga batas

Sebelum menambahkan parameter atau hook kustomisasi ke plugin, tentukan tempat yang tepat menggunakan tiga batas yang tidak saling tumpang tindih berikut:

| Kebutuhan | Pemilik tunggal | Cara host mengubah / membacanya saat runtime |
| --- | --- | --- |
| **Pengaturan yang diubah oleh operator atau admin** (memerlukan `config.yml`, variabel lingkungan, `secret`, validasi, atau penyimpanan online—baik dipakai di server maupun client) | `defineServerPlugin({ config })` (tandai field yang boleh dibaca browser dengan `public: true`) | Host mengonfigurasi melalui `config.yml` / `.env` / UI Pengaturan, atau menimpa `server/config/<name>.ts` sesuai kebutuhan; server membaca `app.config.get()`, client membaca `app.config.public.get()` |
| **Default runtime khusus browser atau hook non-serializable** (callback, instans kelas, array plugin client) | `defineClientPlugin({ config })` (opsional; hilangkan jika tidak digunakan) | Host menimpa `client/config/<name>.ts` sesuai kebutuhan; client membaca `app.config.get()` |
| **Sakelar struktural saat komposisi** (mengendalikan rute atau provider mana yang didaftarkan plugin) | Parameter `options` pada `defineClientPlugin<TOptions>()` | Host meneruskan opsi di `client/plugins.ts`, misalnya `configExample({ ... })` |

*(Jika Anda perlu menyimpan banyak rekaman bisnis, melakukan paginasi/penyaringan query, atau mengisolasi data per departemen/peran, buat tabel bisnis di `database/migrations/`—hal tersebut bukan bagian dari `AppConfig`.)*

Patuhi tiga aturan tegas berikut:

- **Jangan pernah membaca atau menulis `config.yml` secara langsung maupun membaca `process.env` secara ad hoc**: deklarasikan `env` di dalam `fields` `defineAppConfig()` pada server, dan baca nilai akhirnya hanya melalui `app.config`.
- **Jangan pernah memasukkan rahasia ke dalam `public`**: nilai sensitif tetap berada di server; baik tipe TypeScript maupun validasi startup menolak deklarasi `public: true` dan `secret: true` pada field yang sama.
- **Jangan pernah berasumsi penyimpanan konfigurasi basis data runtime selalu aktif**: host dapat berjalan dengan `config.store.type: none`.

## Langkah 1: Menyertakan konfigurasi server bawaan (tanpa templat)

### Menulis factory konfigurasi bebas efek samping

Tempatkan factory konfigurasi Anda di modul mandiri `server/config.ts` lalu ekspor dari `./config` dan `./server`. Mengimpor berkas ini tidak boleh membuka koneksi, mengakses basis data, atau membaca `process.env` secara langsung:

```ts
// packages/app-plugin-config-example/server/config.ts
import {
  defineAppConfig,
  type AppConfigDefinition,
  type AppConfigFactory,
} from '@nocobase/app-server/config';

export interface ExampleConfig {
  readonly timeoutMs?: number;
  readonly enabled?: boolean;
  readonly pageSize?: number;
  readonly apiSecret?: string;
  readonly defaultProvider?: string;
  readonly providers?: Readonly<Record<string, ExampleProviderConfig>>;
}

export function defineExampleConfig(
  overrides: Partial<AppConfigDefinition<ExampleConfig>> = {},
): AppConfigFactory<ExampleConfig> {
  return defineAppConfig<ExampleConfig>({
    ...overrides,
    fields: {
      timeoutMs: {
        type: 'number',
        default: 3_000,
        apply: 'restart', // Parameter deployment statis; memerlukan restart dan tidak dapat diedit di UI
        env: { name: 'EXAMPLE_TIMEOUT_MS', integer: true },
        description:
          'Batas waktu permintaan dalam milidetik (100-30000). Mengubahnya memerlukan restart.',
        examples: [1500, 3000, 5000],
      },
      enabled: {
        type: 'boolean',
        default: true,
        writable: true,
        apply: 'live',
        public: true,
        env: 'EXAMPLE_ENABLED',
        description: 'Aktifkan atau nonaktifkan fitur contoh.',
      },
      pageSize: {
        type: 'number',
        default: 20,
        writable: true,
        apply: 'live',
        public: true,
        env: { name: 'EXAMPLE_PAGE_SIZE', integer: true },
        description: 'Jumlah maksimum item yang dikembalikan per permintaan (1-100).',
        examples: [10, 20, 50],
      },
      apiSecret: {
        type: 'string',
        secret: true, // Otomatis disensor dan dienkripsi saat disimpan; env mewarisi secret: true dan sifat opsionalnya
        writable: true,
        apply: 'live',
        env: 'EXAMPLE_API_SECRET',
        description: 'Rahasia bersama khusus server yang disegel di penyimpanan.',
      },
      defaultProvider: {
        type: 'string',
        writable: true,
        apply: 'live',
        references: 'example.providers',
        description: 'Nama penyedia default di bawah example.providers.',
      },
      ...overrides.fields,
    },
    validate: [validateExample, ...extraValidators],
  });
}

export const exampleConfig: AppConfigFactory<ExampleConfig> =
  defineExampleConfig();
```

### Memasang ke `defineServerPlugin({ config })`

Deklarasikan bagian bawaan plugin (bersama varian dinamis bawaannya di `configVariants`) langsung di `server/plugin.ts`. Anda tidak memerlukan folder `templates/`, `tsconfig.templates.json`, atau manifest konfigurasi tambahan apa pun di `package.json`:

```ts
// packages/app-plugin-config-example/server/plugin.ts
import path from 'node:path';
import {
  defineServerPlugin,
  type AppServerPlugin,
} from '@nocobase/app-server/plugins';
import {
  exampleConfig,
  httpProviderVariant,
  localProviderVariant,
} from './config.js';
import { ExampleServiceProvider } from './provider.js';
import { settingsRoutes } from './routes.js';

const exampleServerPlugin: AppServerPlugin = defineServerPlugin({
  packageName: '@nocobase/app-plugin-config-example',
  baseDir: path.resolve(import.meta.dirname, '..'),
  // Aktif otomatis setelah didaftarkan host; dikenali oleh config check, config env, dan config manifest
  config: {
    example: exampleConfig,
  },
  configVariants: [localProviderVariant, httpProviderVariant],
  serviceProviders: [ExampleServiceProvider],
  routes: [settingsRoutes],
  database: {
    migrations: './database/migrations',
  },
});

export default exampleServerPlugin;
```

- Kelas `ServiceProvider` server tidak boleh membaca bagian `writable` di dalam `register()` (melakukannya akan memicu `CONFIG_READ_BEFORE_STORE`); baca melalui `this.app.config.get<ExampleConfig>('example')` di `boot()` atau saat digunakan. `liveMode` secara default bernilai `'read-on-use'` dan tidak memerlukan kode langganan; deklarasikan `liveMode: 'subscribe'` lalu berlangganan di `boot()` / berhenti berlangganan di `shutdown()` hanya bila koneksi atau cache dalam memori harus dibangun ulang secara proaktif.
- Gunakan `requiredConfigSections` ketika **bergantung pada bagian yang sudah ada milik plugin lain atau framework** (misalnya plugin ekstensi yang bergantung pada `example` atau `notification`); bagian yang dideklarasikan melalui `config` milik plugin sendiri sudah terdaftar secara otomatis.

## Langkah 2: Pembacaan client dan konfigurasi kode khusus browser

### Membaca konfigurasi yang dipublikasikan server (`app.config.public`)

Perluas antarmuka `PublicAppConfig` di modul client (lalu impor dari `client/plugin.ts`) agar host dan plugin hilir memperoleh petunjuk tipe lengkap:

```ts
// packages/app-plugin-config-example/client/public-config.ts
import type { ClientApplication } from '@nocobase/app-client';

declare module '@nocobase/app-client' {
  interface PublicAppConfig {
    example: {
      enabled?: boolean;
      pageSize?: number;
    };
  }
}

export function readExamplePublic(app: Pick<ClientApplication, 'config'>) {
  return {
    enabled: app.config.public.get('example.enabled', true),
    pageSize: app.config.public.get('example.pageSize', 20),
  };
}
```

### Mendeklarasikan hook kode khusus browser sesuai kebutuhan (`defineClientPlugin({ config })`)

Jika plugin Anda tidak memiliki hook callback khusus browser atau array plugin client, lewati langkah ini sepenuhnya. Ketika Anda membutuhkan default dan callback khusus browser yang dapat ditimpa host sesuai kebutuhan, pasang secara simetris ke `defineClientPlugin({ config })`:

```ts
// packages/app-plugin-config-example/client/config.ts
import { defineAppConfig, type AppConfigFactory } from '@nocobase/app-client';

export interface ExampleClientItem {
  readonly id: string;
  readonly category: string;
  readonly title: string;
  readonly summary: string;
}

export interface ExampleClientConfig {
  readonly labelPrefix?: string;
  readonly minQueryLength?: number;
  readonly formatTitle?: (item: ExampleClientItem) => string;
}

declare module '@nocobase/app-client' {
  interface ClientAppConfig {
    example: ExampleClientConfig;
  }
}

export function defaultFormatTitle(item: ExampleClientItem): string {
  return item.title.trim();
}

export const defaultExampleClientConfig: AppConfigFactory<ExampleClientConfig> =
  defineAppConfig<ExampleClientConfig>(() => ({
    labelPrefix: 'Example',
    minQueryLength: 2,
    formatTitle: defaultFormatTitle,
  }));

export function defineExampleClientConfig(
  factory: AppConfigFactory<ExampleClientConfig> = defaultExampleClientConfig,
): AppConfigFactory<ExampleClientConfig> {
  return defineAppConfig(factory);
}
```

Daftarkan konfigurasi client default melalui `config` di `client/plugin.ts` dan pasang halaman pengaturan di bawah kategori **System settings › Application**:

```ts
// packages/app-plugin-config-example/client/plugin.ts
import {
  defineClientPlugin,
  defineSystemSettingsRoutes,
  SYSTEM_SETTINGS_CATEGORIES,
  type AppClientPluginFactory,
} from '@nocobase/app-client/plugins';
import { SlidersHorizontal } from 'lucide-react';
import { exampleSettingsPageAccess } from '../shared/access.js';
import { defaultExampleClientConfig } from './config.js';
import locales from './locales/index.js';
import './public-config.js';
import serviceProviders from './service-provider.js';

const exampleClientPlugin: AppClientPluginFactory = defineClientPlugin({
  packageName: '@nocobase/app-plugin-config-example',
  locales,
  // Konfigurasi default tanpa templat, prioritas lebih rendah daripada client/config/index.ts host dan client.* server
  config: {
    example: defaultExampleClientConfig,
  },
  serviceProviders,
  routes: defineSystemSettingsRoutes([
    {
      name: 'exampleSettings',
      parent: SYSTEM_SETTINGS_CATEGORIES.application,
      path: '/example',
      auth: 'required',
      authz: exampleSettingsPageAccess,
      navigation: {
        title: 'navigation.title',
        description: 'navigation.description',
        icon: SlidersHorizontal,
        order: 250,
      },
      breadcrumb: { title: 'navigation.title' },
      componentLoader: () => import('./pages/settings-page.js'),
    },
  ]),
});

export default exampleClientPlugin;
```

## Langkah 3: Memverifikasi penyambungan tanpa templat, override host, dan pengambilalihan komersial

### Integrasi host tanpa templat dan hasil langsung

Di aplikasi host, mendaftarkan entrypoint plugin sudah mencukupi (**tidak perlu menambahkan berkas templat `example.ts`** di bawah `server/config/` maupun `client/config/`):

```bash
pnpm nocobase plugin register @nocobase/app-plugin-config-example --no-install
pnpm nocobase config check --strict
pnpm nocobase config manifest --section example
pnpm nocobase config env
```

Jalankan aplikasi lalu buka **System settings › Config example** untuk langsung menggunakan parameter statis baca-saja, pembaruan live online, rotasi rahasia `[redacted]`, pengikatan penyedia default, serta panel pratinjau langsung di sebelah kanan:

![System settings › Config example (Pengaturan dasar): berjalan sepenuhnya tanpa berkas templat konfigurasi host; panel kiri menampilkan pengaturan server baca-saja dan yang dapat diedit langsung sementara panel kanan menampilkan pratinjau konfigurasi publik server dan hook konfigurasi client](/assets/develop/configuration/plugin-example-basic-zh.png)

Menjalankan `pnpm nocobase config manifest --section example` memastikan sistem konfigurasi secara otomatis mengenali setiap field, entri kanal publik, rahasia, dan varian dinamis yang dideklarasikan oleh plugin:

```json
{
  "schemaVersion": 1,
  "sections": {
    "example": {
      "bootstrap": false,
      "writable": ["providers.*.type", "enabled", "pageSize", "apiSecret", "defaultProvider"],
      "liveMode": "read-on-use",
      "secret": ["apiSecret"],
      "public": ["enabled", "pageSize"],
      "variants": {
        "providers.*": {
          "by": "type",
          "fields": {
            "local": ["enabled", "prefix"],
            "http": ["enabled", "endpoint", "apiKey"]
          }
        }
      },
      "dynamicEntries": {
        "providers.*": {
          "keyPattern": "^[a-z][a-z0-9-]*$",
          "reserved": ["default"],
          "isolated": true
        }
      }
    }
  }
}
```

`pnpm nocobase config env` juga mencantumkan seluruh variabel lingkungan yang dideklarasikan oleh plugin secara otomatis:

```text
○ EXAMPLE_API_SECRET   example.apiSecret — Server-only shared secret sealed in the store.  [secret]
○ EXAMPLE_ENABLED      example.enabled — Enable or disable the example feature.
○ EXAMPLE_PAGE_SIZE    example.pageSize — Maximum number of items returned per request (1-100).
○ EXAMPLE_TIMEOUT_MS   example.timeoutMs — Request timeout in milliseconds (100-30000). Changing it requires a restart.
```

### Override host sesuai kebutuhan dan prioritas penggabungan

Hanya ketika host benar-benar perlu menyesuaikan default, aturan, atau hook frontend, barulah ia membuat berkas bagian bernama sama secara manual lalu mendaftarkannya di `index.ts`:

- **Menimpa hook kode client (`client/config/example.ts` host)**: ekspor `defineExampleClientConfig(() => ({ formatTitle: (item) => \`[\${item.id}] \${item.title}\` }))`; field apa pun yang tidak ditimpa secara otomatis mempertahankan default milik plugin.
- **Menimpa bagian server (`server/config/example.ts` host)**:
  - Mengekspor factory ringan tanpa `.rules`, seperti `defineAppConfig(() => ({ pageSize: 50 }))`, akan menggabungkan secara mendalam (deep-merge) nilai default override sambil mempertahankan seluruh aturan `fields`, `env`, `public`, `secret`, `writable`, dan `validate` milik plugin;
  - Mengekspor factory penuh dengan `.rules`, seperti `defineExampleConfig({ ... })`, menyerahkan kepemilikan penuh aturan dan validator bagian tersebut kepada host (tanpa menjalankan validasi ganda).

Prioritas penggabungan (dari terendah ke tertinggi):
- **Server**: `konfigurasi plugin < server/config/ host < config.yml < penyimpanan online basis data < variabel lingkungan < override memori dalam proses`
- **Client**: `konfigurasi plugin < client/config/ host < client.* server (kunci shell yang dideklarasikan)`

### Perlindungan konflik dan pengambilalihan komersial (`replaces`)

Dua plugin biasa yang mendeklarasikan nama bagian yang sama akan langsung gagal (fail fast) saat startup. Ketika plugin turunan atau komersial perlu mengambil alih bagian milik plugin dasar (misalnya untuk menambahkan field dan validator komersial), deklarasikan `replaces` secara eksplisit di dalam `defineServerPlugin({ config })` (atau secara simetris di dalam `defineClientPlugin({ config })`) tanpa menyentuh berkas host mana pun:

```ts
// packages/app-plugin-config-example-pro/server/plugin.ts
export default defineServerPlugin({
  packageName: '@acme/app-plugin-config-example-pro',
  baseDir: path.resolve(import.meta.dirname, '..'),
  config: {
    example: {
      factory: defineExampleProConfig(),
      replaces: '@nocobase/app-plugin-config-example',
    },
  },
  serviceProviders,
  routes,
});
```

Terlepas dari urutan pendaftaran antara plugin dasar dan plugin ekstensi, plugin pengganti selalu menang secara deterministik. Mencopot ekstensi secara otomatis mengembalikan bagian milik plugin dasar, sementara override milik host selalu mempertahankan prioritas tertinggi.

## Halaman pengaturan plugin dan batasan API

Ketika plugin menyediakan pengeditan online bagi administrator, gunakan ulang `sectionSettings()` dari [Konfigurasi server](../../app/server/configuration.md) (yang menangani penyensoran, fallback baca-saja saat `config.store.type: none`, daftar izin field, pelewatan `[redacted]`, penguncian optimistik, dan pemetaan `ApiError`) serta ikuti tiga batas plugin berikut:

- **System settings vs. Personal settings**: pasang pengaturan writable tingkat aplikasi di bawah System settings menggunakan `defineSystemSettingsRoutes()` (lihat [Ekstensi Client](client.md)) dan daftarkan izinnya melalui `authz.resources.define()` di `boot()` server; simpan preferensi pribadi melalui `definePersonalSettingsRoutes()` di preferensi pengguna, bukan di `AppConfig`.
- **Umpan balik dan audit**: laporkan hasil aksi frontend melalui `useToaster()` (dipasangkan dengan `errorToastOptions(error)` saat gagal); beri anotasi pada rute tulis menggunakan `describeAudit(false)` (`@nocobase/audit`) agar tidak menduplikasi log audit tersensor milik layanan konfigurasi sendiri, dan secara opsional tandai rute baca dengan `'x-agent-read-opt-out'` di `describeRoute()`.
- **Jangan pernah membocorkan rahasia teks biasa**: payload respons harus selalu berasal dari `settings.read()` / `config.items()` yang telah disensor; jangan pernah mengirim `layers({ redacted: false })` ke client.

## Entri bernama dinamis dan ekstensi varian lintas plugin

### Grup entri dinamis dan perlindungan referensi lintas field

Ketika plugin mengelola beberapa entri bernama homogen atau heterogen (seperti `example.providers.*` pada `@nocobase/app-plugin-config-example` yang mendukung varian `local` dan `http`), kombinasikan `dynamicEntries`, `variants`, `defineConfigVariant()`, dan `references`, lalu pasangkan dengan `namedEntryConfig()` dan `findConfigReferences()` di rute Anda:

```ts
// packages/app-plugin-config-example/server/config.ts
import {
  defineConfigVariant,
  type NormalizedConfigVariant,
} from '@nocobase/app-server/config';

export const localProviderVariant: NormalizedConfigVariant =
  defineConfigVariant({
    section: 'example',
    group: 'providers.*',
    variant: 'local',
    fields: {
      enabled: { type: 'boolean', writable: true },
      prefix: {
        type: 'string',
        writable: true,
        description: 'Prefiks kunci opsional yang digunakan oleh penyedia lokal.',
        examples: ['app_', 'demo_'],
      },
    },
  });

export const httpProviderVariant: NormalizedConfigVariant = defineConfigVariant(
  {
    section: 'example',
    group: 'providers.*',
    variant: 'http',
    fields: {
      enabled: { type: 'boolean', writable: true },
      endpoint: {
        type: 'string',
        required: true,
        writable: true,
        description: 'URL endpoint penyedia HTTP jarak jauh.',
      },
      apiKey: {
        type: 'string',
        secret: true,
        writable: true,
        description: 'API key yang dikirim ke penyedia HTTP jarak jauh.',
      },
    },
    validate(entry, context) {
      if (
        typeof entry.endpoint !== 'string' ||
        !/^https?:\/\/\S+$/u.test(entry.endpoint.trim())
      ) {
        context.error('endpoint', 'harus berupa URL http:// atau https://.');
      }
    },
  },
);
```

Setelah mengaktifkan `dynamicEntries`, `variants`, dan `defaultProvider.references: 'example.providers'` di dalam `defineExampleConfig()`, administrator dapat membuat entri secara online, berpindah antar formulir varian, serta menghapus entri secara aman dengan perlindungan referensi pada tab **Named providers**:

![System settings › Config example (Named providers): membuat penyedia bernama heterogen local (primary) dan http (remote, rahasia terkonfigurasi) secara online, dengan findConfigReferences() mencegah penghapusan tidak sengaja terhadap penyedia default yang aktif](/assets/develop/configuration/plugin-example-providers-zh.png)

> [!TIP]
> Pada plugin produksi bawaan, manajemen multi-penyedia seperti **System settings › Mail** dibangun di atas mekanisme `dynamicEntries` dan `variants` yang persis sama:
>
> ![Contoh multi-varian bawaan: System settings › Mail mengelola beberapa penyedia email menggunakan mekanisme grup dinamis dan validasi varian yang sama](https://static-docs.nocobase.com/v3/manual/foundation/mail-settings-v2.webp)

### Memperluas grup dinamis host lintas plugin (`configVariants`)

Untuk menambahkan varian baru ke grup dinamis yang sudah ada milik framework atau plugin lain (seperti `example.providers.*`, `auth.authenticators.*`, atau `notification.channels.*`), jangan pernah menduplikasi bagian milik host—ekspor variannya lalu pasang melalui `defineServerPlugin({ configVariants })`:

```ts
// packages/app-plugin-config-example-webhook/server/plugin.ts
import path from 'node:path';
import { defineConfigVariant } from '@nocobase/app-server/config';
import { defineServerPlugin } from '@nocobase/app-server/plugins';

export const webhookProviderVariant = defineConfigVariant({
  section: 'example',
  group: 'providers.*',
  variant: 'webhook',
  fields: {
    enabled: { type: 'boolean', default: true, writable: true },
    url: { type: 'string', required: true, writable: true },
    signingSecret: { type: 'string', secret: true, writable: true },
  },
});

export default defineServerPlugin({
  packageName: '@acme/app-plugin-config-example-webhook',
  baseDir: path.resolve(import.meta.dirname, '..'),
  requiredConfigSections: ['example'],
  configVariants: [webhookProviderVariant],
  serviceProviders: [],
});
```

`resolveAppRuntime()` menggabungkan seluruh `configVariants` dari semua plugin secara otomatis sebelum memuat variabel lingkungan dan membuka penyimpanan konfigurasi. Untuk menambahkan metode autentikasi, gunakan ulang `defineAuthenticatorVariant()` dari `@nocobase/app-plugin-authentication/server`.

## Migrasi upgrade untuk konfigurasi writable dan rahasia

Nilai writable yang disimpan secara online oleh administrator disimpan berdasarkan path lengkapnya (seperti `example.pageSize`) pada tabel `configEntries`. Ketika rilis berikutnya mengganti nama atau menghapus path writable, atau memigrasikan pengaturan lama dari tabel bisnis warisan ke penyimpanan runtime, gunakan helper migrasi dari `@nocobase/app-plugin-config/server/migration` (dan deklarasikan `@nocobase/app-plugin-config` di `peerDependencies`).

**Selalu pertahankan transaksi migrasi default (jangan atur `transaction: false`)** agar pembaruan data dan `configMeta.revision` di-commit secara atomik; pada basis data baru di mana tabel belum ada, helper mengembalikan `'missing'` secara aman:

```ts
// packages/app-plugin-config-example/database/migrations/202702010001_migrate_example_store.ts
import {
  removeConfigStoreEntry,
  renameConfigStoreEntry,
  seedConfigStoreEntries,
} from '@nocobase/app-plugin-config/server/migration';
import { defineMigration, type MigrationDefinition } from '@nocobase/db';

const migration: MigrationDefinition = defineMigration({
  name: '202702010001_migrate_example_store',
  async up(context) {
    // 1. Ganti nama path lama (nilai tersegel dibuka di bawah path lama lalu disegel ulang di bawah path baru; mengembalikan 'skipped' jika target sudah ada)
    if (
      (await renameConfigStoreEntry(
        context,
        'example.limit',
        'example.pageSize',
      )) === 'skipped'
    ) {
      await removeConfigStoreEntry(context, 'example.limit');
    }

    // 2. Hapus path yang sudah ditinggalkan
    await removeConfigStoreEntry(context, 'example.legacyFlag');

    // 3. Saat melakukan seed nilai lama dari tabel warisan, selalu tandai path sensitif dengan secret: true
    await seedConfigStoreEntries(context, [
      { path: 'example.apiSecret', value: legacySecret, secret: true, updatedBy: 'migration' },
    ]);
  },
  irreversible: true,
});

export default migration;
```

- Jangan pernah mengganti nama path teks biasa secara langsung menjadi path rahasia (startup akan gagal dengan `CONFIG_STORE_UNSEALABLE`). `seedConfigStoreEntries()` mengabaikan nilai `null` / `undefined`, bersifat idempoten secara default (melewati kunci yang sudah ada kecuali `{ overwrite: true }` dikirimkan), dan membatalkan eksekusi dengan `CONFIG_SECRET_REQUIRES_SEALED_STORE` jika `secret: true` digunakan saat `secrets.keys` belum siap.

## Daftar periksa verifikasi

Sebelum memublikasikan plugin, cakup tiga kategori pengujian berikut:

1. **Pengujian server tanpa templat dan penyimpanan**: verifikasi `config check` / `manifest` / `env` bekerja otomatis tanpa templat host, prioritas (`env > penyimpanan runtime > berkas konfigurasi > default`), tidak ada rahasia di `publicValues()`, fallback baca-saja `sectionSettings()` di bawah `config.store.type: none`, penanganan multi-varian dan penjaga penghapusan `findConfigReferences()`, serta migrasi penyimpanan konfigurasi.
2. **Pengujian penggabungan client dan keamanan tipe**: verifikasi prioritas `konfigurasi plugin < client/config/ host < client.* server`, override hook `formatTitle`, pelengkapan otomatis path `ClientAppConfig`, serta isolasi `app.config.public`.
3. **Pengujian konflik dan pengambilalihan**: verifikasi startup gagal ketika dua plugin mengklaim bagian yang sama tanpa `replaces`, pengambilalihan deterministik dengan `replaces` terlepas dari urutan pendaftaran, dan `server/config/` milik host selalu mempertahankan prioritas override tertinggi.

## Dokumentasi terkait

- Panduan konfigurasi server dan klien di tingkat aplikasi: [Server › Konfigurasi](../../app/server/configuration.md), [Klien › Konfigurasi](../../app/client/configuration.md)
- Titik masuk server dan klien untuk plugin: [Ekstensi Server](server.md), [Ekstensi Client](client.md)
- Model lima lapis, mesin rekonsiliasi, dan referensi bagian bawaan: [Pemuatan konfigurasi](../../framework/configuration-loading.md), [Referensi konfigurasi](../../reference/configuration.md)
- Batas konfigurasi khusus portal dan semantik retensi saat pencopotan: [Pengembangan portal › Ekstensi konfigurasi](../../portal/extensions/configuration.md)
