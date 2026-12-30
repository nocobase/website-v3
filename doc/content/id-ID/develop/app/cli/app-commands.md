---
title: Menulis perintah aplikasi
metaDescription: "Tulis perintah AppCommand yang ditemukan otomatis di cli/commands/, daftarkan kontribusi CLI plugin di cli/plugins.ts, ikuti kontrak amplop JSON dan penjaga runtime, serta verifikasi perintah dist/cli/index.js hasil build."
---

Aplikasi NocoBase 3 menjalankan pemeliharaan lokal, diagnostik, migrasi basis data, dan pekerjaan ekspor melalui `pnpm nocobase <topic> <command>`. Anda dapat menambahkan perintah milik aplikasi di bawah `cli/commands/`, mengaktifkan kontribusi CLI plugin di `cli/plugins.ts`, serta menjalankan perintah runtime produksi dari `node dist/cli/index.js` setelah proses build.

Selalu jalankan `pnpm nocobase ...` alih-alih biner global `nocobase` agar pnpm me-resolve versi `@nocobase/app-cli` milik aplikasi itu sendiri. Hanya `pnpm dev`, `pnpm build`, `pnpm start`, dan skrip kualitas (`pnpm test`, `pnpm lint`, `pnpm typecheck`, `pnpm check`) yang ditempatkan di skrip `package.json` root; seluruh perintah operasional maupun pengembang lainnya dijalankan melalui `pnpm nocobase`.

Halaman ini ditujukan bagi pengembang dan operator yang memiliki akses ke direktori dan konfigurasi aplikasi. Untuk mendistribusikan CLI bermerek mandiri yang berkomunikasi dengan aplikasi berjalan melalui HTTP, lihat [CLI aplikasi](app-cli.md). Untuk menulis dan memublikasikan entri `./cli` milik plugin, lihat [Ekstensi CLI](../../plugins/extensions/cli.md).

## Taksonomi perintah dan aturan penemuan

Saat `pnpm nocobase` dijalankan, CLI merakit perintah dari empat sumber: topik bawaan, paket CLI mandiri, CLI plugin yang terdaftar di `cli/plugins.ts`, dan perintah aplikasi yang ditemukan otomatis di bawah `cli/commands/`.

### Penemuan otomatis dan aturan penamaan di bawah cli/commands

```text
cli/
├── commands/
│   └── statuses/
│       ├── export.ts       # pnpm nocobase app statuses export
│       └── _helpers.ts     # Diawali garis bawah: dilewati oleh penemuan otomatis
└── plugins.ts              # Entri pendaftaran CLI plugin
```

Setiap berkas di bawah `cli/commands/` yang melakukan default-export atas subkelas `AppCommand` akan otomatis didaftarkan pada topik `app` sesuai path relatifnya tanpa perlu berkas indeks manual (misalnya, `cli/commands/sync-orders.ts` menjadi `pnpm nocobase app sync-orders`, dan `cli/commands/statuses/export.ts` menjadi `pnpm nocobase app statuses export`).

Ikuti aturan tata letak dan pengemasan berikut:

- **Tidak ada peruntuhan `index.ts`**: `cli/commands/orders/index.ts` terdaftar sebagai `pnpm nocobase app orders index`, bukan `pnpm nocobase app orders`. Untuk mengekspos `app orders`, beri nama berkasnya `cli/commands/orders.ts`.
- **Path helper yang dilewati**: Berkas atau direktori yang diawali `_` atau `.`, serta direktori bernama `lib`, dilewati oleh pemindai sehingga modul helper dapat diletakkan berdampingan dengan perintah.
- **Hindari nama direktori build terpesan**: Jangan menamai subdirektori di bawah `cli/commands/` dengan `dist`, `build`, `coverage`, atau `generated`, karena aturan Git, pemformatan, dan build mengabaikannya.
- **Jaga impor tingkat atas tetap ringan**: Modul perintah diimpor selama penemuan `--help` dan `pnpm nocobase commands --json`. Batasi impor tingkat atas pada `@nocobase/app-cli`, `@oclif/core`, dan modul bawaan Node; muat dependensi runtime berat secara dinamis di dalam `run()` melalui `await import(...)`, dan jangan pernah membuka koneksi basis data saat pemuatan modul.
- **Deklarasikan dependensi runtime di `dependencies`**: Setiap berkas di bawah `cli/commands/` dikompilasi ke `dist/cli/` dan ikut dikirim dalam bundel produksi, sehingga impor runtime-nya wajib dideklarasikan pada `dependencies` di `package.json` root. Skrip khusus kode sumber ditempatkan di `scripts/` atau `devCommands` milik plugin.

### Perintah bawaan vs. khusus pengembangan di dist/cli/index.js

Pada mode pengembangan (`pnpm nocobase`), semua topik bawaan tersedia. Pada entri produksi hasil kompilasi (`node dist/cli/index.js`), hanya topik runtime yang disertakan sedangkan topik khusus pengembangan dihapus:

| Tingkat | Topik bawaan | Kontribusi plugin |
| --- | --- | --- |
| **Disertakan di `dist/cli/index.js`** | `backup`, `collections`, `commands`, `config`, `db`, `info`, `locales`, `openapi`, `secrets`, ditambah seluruh perintah `app` | `commands` dan `rootCommand` plugin |
| **Khusus pengembangan (dikecualikan dari build)** | `authorization`, `build`, `cli`, `dev`, `dist`, `package`, `plugin`, `screenshot`, `skills`, `start` | `devCommands` dan `devRootCommand` plugin |

Jalankan `pnpm nocobase commands --json` saat pengembangan—atau `node dist/cli/index.js commands --json` pada build produksi—untuk memeriksa katalog perintah, flag, dan sumbernya secara akurat. Lihat [Referensi CLI](../../reference/cli.md) untuk daftar topik bawaan.

## Menulis perintah aplikasi AppCommand

Perintah aplikasi mewarisi `AppCommand` dari `@nocobase/app-cli`, yang dibangun di atas `@oclif/core` dengan resolusi root aplikasi, siklus hidup `withApp()` terkelola, amplop `--json` standar, serta galat terstruktur.

### Argumen, flag, withApp, dan kontrak JSON

Perintah berikut pada `cli/commands/orders/summary.ts` mengekspos `pnpm nocobase app orders summary`:

```ts
// cli/commands/orders/summary.ts
import { AppCommand, CommandError, appPath } from '@nocobase/app-cli';
import { databaseManagerToken } from '@nocobase/db';
import { Flags } from '@oclif/core';

export default class OrdersSummaryCommand extends AppCommand {
  static override description = 'Mengekspor jumlah pesanan penjualan yang dikelompokkan berdasarkan status.';

  static override flags = {
    status: Flags.string({
      description: 'Menyaring pesanan berdasarkan status.',
      options: ['draft', 'pending', 'approved', 'shipped', 'completed'],
    }),
    output: appPath({
      description: 'Menulis ringkasan JSON ke berkas relatif terhadap root aplikasi.',
    }),
  };

  override async run() {
    const { flags } = await this.parse(OrdersSummaryCommand);

    const summary = await this.withApp(async ({ app }) => {
      const db = app.container.resolve(databaseManagerToken);
      const repo = db.repository('orders');
      const total = await repo.count(flags.status ? { filter: { status: flags.status } } : {});
      return {
        status: flags.status ?? 'all',
        total,
      };
    });

    if (summary.total === 0) {
      this.setStatus('success-noop');
      this.warn('Tidak ditemukan pesanan yang cocok.');
    }

    if (flags.output) {
      const { writeFile } = await import('node:fs/promises');
      await writeFile(flags.output, `${JSON.stringify(summary, null, 2)}\n`, 'utf8');
    }

    if (!this.jsonEnabled()) {
      this.log(`Pesanan (${summary.status}): ${summary.total}`);
      this.log(`Jalankan ${this.cliCommand(['orders', 'summary', '--json'])} untuk keluaran terstruktur.`);
    }

    return summary;
  }
}
```

Fitur utama `AppCommand` yang diperlihatkan di atas:

- **`enableJsonFlag = true` secara bawaan**: Setiap perintah menerima `--json`, atau dapat dialihkan secara global melalui `NOCOBASE_CONTENT_TYPE=json`. Dalam mode JSON, `AppCommand` membungkus nilai kembalian `run()` ke dalam amplop skema versi 1 (`COMMAND_JSON_SCHEMA_VERSION = 1`) pada `stdout` dan mengirim pesan `warn()` ke `stderr`:

```json
{
  "ok": true,
  "command": "app orders summary",
  "status": "success",
  "result": { "status": "all", "total": 42 },
  "warnings": []
}
```

- **`withApp(({ app, env }) => ...)`**: Membuat aplikasi server berdasarkan konfigurasi yang telah di-resolve lalu mematikannya dengan andal setelah callback selesai atau melempar galat, sehingga koneksi basis data dan handle dilepaskan. Hindari membuka runtime di luar `withApp()`—jika sebuah perintah membiarkan runtime tetap terbuka, runner CLI akan memberi peringatan ke `stderr` dan menutupnya otomatis sebelum keluar. Di dalam callback, pilih salah satu dari tiga kedalaman startup saat membaca konfigurasi (lihat [Server > Konfigurasi](../server/configuration.md)):
  - **Konfigurasi statis saja (tercepat, tanpa koneksi basis data)**: panggil `app.config.get(...)` langsung untuk `defaults` + `config.yml` + `env` (tidak menyertakan penimpaan `store` basis data);
  - **Layanan terdaftar tanpa boot siklus hidup**: panggil `app.registerProviders()` terlebih dahulu (`store` basis data tetap belum terpasang);
  - **Konfigurasi runtime penuh dan layanan lengkap**: panggil `await app.start()` terlebih dahulu untuk memuat migrasi, penimpaan `store` runtime, dan seluruh layanan yang sudah boot.
- **Helper flag `appPath()`**: Me-resolve path berkas relatif terhadap `this.rootDir` secara konsisten, baik dipanggil dari subdirektori maupun dari `dist/cli/index.js`.
- **`cliCommand(args)`**: Memformat perintah lanjutan yang siap disalin sesuai titik masuk yang sedang aktif (`pnpm nocobase ...` saat pengembangan, `node dist/cli/index.js ...` pada build produksi).

### Status keluar, CommandError, dan penjaga runtime

Gunakan `setStatus()` dan `CommandError` agar skrip dan pekerjaan CI dapat membedakan no-op yang bersih, penyelesaian sebagian, dan galat yang dapat ditindaklanjuti:

- **`setStatus(status)`**: Menerima `'success'` (bawaan), `'success-noop'`, atau `'partial-success'`, yang dicatat pada kolom `status` di dalam amplop JSON.
- **`CommandError`**: Membawa `code` yang stabil dan mudah dibaca mesin, `message` yang mudah dibaca manusia, `exitCode` opsional (bawaan `1`), `details`, dan `suggestions`. Pada mode `--json`, galat ini ditampilkan sebagai `{ ok: false, command, error: { code, message, details, suggestions }, warnings }`. Tetapkan `NOCOBASE_CLI_DEBUG=1` untuk mencetak rantai penyebab galat dan stack trace di baliknya:

```ts
throw new CommandError('ORDER_EXPORT_EMPTY', 'Tidak ada pesanan yang cocok dengan filter status yang diberikan.', {
  exitCode: 2,
  details: { status: flags.status },
  suggestions: [{ command: this.cliCommand(['app', 'orders', 'summary']), summary: 'Jalankan tanpa filter status' }],
});
```

- **Penjaga runtime dan lint ketat**:
  - Memanggil `this.exit()` atau `this.logJson()` di dalam `AppCommand` akan melempar galat runtime untuk mencegah pintasan amplop JSON atau kebocoran koneksi terbuka. Lempar `CommandError` untuk membatalkan eksekusi, dan kembalikan objek biasa untuk keluaran terstruktur.
  - Lindungi keluaran yang ditujukan untuk manusia di balik `if (!this.jsonEnabled())` dan kirim pesan diagnostik melalui `this.logToStderr()` atau `this.warn()`. Aturan ESLint dari `@nocobase/dev-config` juga melarang penulisan langsung ke `process.stdout` serta pemanggilan `process.exit()` di dalam `cli/`.

## Mendaftarkan CLI plugin di dalam aplikasi

Plugin dapat menyumbangkan perintah pemeliharaan, perintah pengembangan, dan hook siklus hidup melalui ekspor subpath `./cli` miliknya.

### Mengonfigurasi cli/plugins.ts dan memperluas topik yang ada

`cli/plugins.ts` adalah berkas pendaftaran eksplisit untuk CLI plugin. Templat bawaan hanya mendaftarkan `@nocobase/app-plugin-agents/cli` (jangan mengimpor `@nocobase/app-plugin-foundation/cli` karena paket tersebut tidak ada):

```ts
// cli/plugins.ts
import { defineCliPlugins } from '@nocobase/app-cli';
import agents from '@nocobase/app-plugin-agents/cli';
import approvals from '@nocobase/app-plugin-approvals/cli';

export default defineCliPlugins([agents, approvals]);
```

Plugin bawaan yang mengekspor `./cli` di seluruh edisi OSS dan komersial meliputi:

- **Community**: `@nocobase/app-plugin-agents/cli`, `@nocobase/app-plugin-approvals/cli`, `@nocobase/app-plugin-demo-mode/cli`, `@nocobase/app-plugin-scheduler/cli`.
- **Komersial**: `@nocobase/app-plugin-approvals-pro/cli` (menggunakan `extendsTopic` untuk memperluas topik `approvals`), `@nocobase/app-plugin-snowflake-worker/cli` (topik pengelolaan `snowflake-worker` pada Enterprise).

Saat ditulis dengan `defineCliPlugin()`, plugin menurunkan topik bawaannya dari `pluginTopicFor(packageName)` (misalnya, `@nocobase/app-plugin-scheduler` menjadi `scheduler`), dapat memperluas topik yang ada melalui `extendsTopic`, dapat mendefinisikan `rootCommand` atau `devRootCommand` bawaan, serta memisahkan `commands` produksi dari `devCommands` khusus pengembangan.

Untuk mengaktifkan CLI plugin kustom seperti `@nocobase/app-plugin-orders-cli`, impor default export-nya di `cli/plugins.ts` lalu masukkan ke `defineCliPlugins([...])`. Daftar `commands` miliknya otomatis dikompilasi dan dicatat di `dist/cli/plugins.json` saat `pnpm build`.

### Paket CLI mandiri dan hook build atau dev

Di luar `cli/plugins.ts`, `@nocobase/app-cli` mendukung dua titik ekstensi tambahan:

- **Paket CLI mandiri yang ditemukan otomatis**: Paket `@nocobase/*-cli` khusus yang tercantum di dependensi aplikasi dapat ditemukan otomatis dari metadata paket tanpa pendaftaran manual.
- **Hook siklus hidup build dan dev**: Definisi CLI plugin dapat mendeklarasikan `buildHooks` (`beforeBuild`, `afterClientBuild`, `afterServerBuild`, `afterBuild`) dan `devHooks` (`beforeDev`). Misalnya, `@nocobase/app-plugin-agents/cli` mengaitkan diri ke `afterServerBuild` untuk mengompilasi artefak CLI universal yang siap didistribusikan selama `pnpm build`. Lihat [Build](../build.md) dan [Ekstensi CLI](../../plugins/extensions/cli.md).

## Pengujian unit dan verifikasi perintah

Tempatkan pengujian unit perintah di bawah `tests/cli/` menggunakan `createTestAppConfig()`, `bindTestAppCommand()`, dan `runAppCommand()` dari `@nocobase/app-testing/cli`. Helper ini menyiapkan berkas konfigurasi terisolasi, direktori penyimpanan, dan aliran log `stderr` secara otomatis:

```ts
// tests/cli/orders-summary.test.ts
import {
  bindTestAppCommand,
  createTestAppConfig,
  runAppCommand,
} from '@nocobase/app-testing/cli';
import { afterEach, describe, expect, it } from 'vitest';
import OrdersSummaryCommand from '../../cli/commands/orders/summary.js';

describe('app orders summary', () => {
  const cleanups: Array<() => Promise<void>> = [];

  afterEach(async () => {
    while (cleanups.length > 0) {
      await cleanups.pop()?.();
    }
  });

  it('mengembalikan ringkasan JSON terstruktur pada basis data terisolasi', async () => {
    const config = await createTestAppConfig({ rootDir: process.cwd() });
    cleanups.push(config.cleanup);

    const Command = bindTestAppCommand(OrdersSummaryCommand, { config });
    const result = await runAppCommand(Command, ['--json']);

    expect(result.exitCode).toBe(0);
    const envelope = JSON.parse(result.stdout);
    expect(envelope.ok).toBe(true);
    expect(envelope.status).toBe('success-noop');
    expect(envelope.result).toEqual({ status: 'all', total: 0 });
  });
});
```

Verifikasi eksekusi pengembangan maupun bundel produksi hasil kompilasi sebelum melakukan commit:

```bash
pnpm nocobase commands --json                  # Pastikan penemuan di bawah topik app
pnpm nocobase app orders summary --json        # Verifikasi eksekusi dev dan amplop JSON
pnpm test tests/cli/orders-summary.test.ts     # Jalankan pengujian unit
pnpm build && node dist/cli/index.js app orders summary --json  # Verifikasi artefak CLI hasil build
```

Lihat [Pengujian](../testing.md) untuk helper pengujian lainnya.

## Dokumentasi terkait

- Bangun CLI khusus aplikasi bagi pengguna akhir dari endpoint OpenAPI: [CLI aplikasi](app-cli.md)
- Daftar lengkap perintah `pnpm nocobase` dan kontrak amplop `--json`: [Referensi CLI](../../reference/cli.md)
- Perluas topik CLI, perintah dev, dan hook build dari plugin yang dapat digunakan ulang: [Pengembangan plugin › Ekstensi CLI](../../plugins/extensions/cli.md)
- Penyiapan pengujian terisolasi untuk CLI, server, dan basis data: [Pengujian](../testing.md)
