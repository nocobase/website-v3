---
title: Ekstensi CLI
metaDescription: "Bangun plugin CLI NocoBase 3 berbasis defineCliPlugin, mencakup commands, devCommands, rootCommand, extendsTopic, hook siklus hidup build dan dev, pengujian, serta pengemasan dist."
---

Plugin mengekspos kapabilitas CLI melalui `./cli` menggunakan **`defineCliPlugin()`**, yang didaftarkan secara eksplisit oleh aplikasi host di `cli/plugins.ts`. CLI adalah permukaan komposisi independen berdampingan dengan `./client` dan `./server`—kode client maupun server tidak diperlukan. Untuk perintah `app` milik aplikasi, lihat [Menulis perintah aplikasi](../../app/cli/app-commands.md); halaman ini membahas **setiap slot `defineCliPlugin()` dan kontrak lintas paket khusus plugin**.

## Ringkasan `defineCliPlugin` dan slot kontribusi

Impor kelas perintah secara statis di `cli/index.ts` lalu teruskan ke `defineCliPlugin()` (tidak diperlukan berkas `cli/plugin.ts` terpisah):

```ts
// cli/index.ts
import { defineCliPlugin, type AppCliPlugin } from '@nocobase/app-cli';

import ArtifactBuild from './artifact-build.js';
import PreviewNotice from './preview.js';

const cliPlugin: AppCliPlugin = defineCliPlugin({
  packageName: '@nocobase/app-plugin-notice',
  description: 'Perintah untuk plugin Notice.',
  topics: {
    artifact: 'Kelola artefak notice yang dihasilkan.',
  },
  commands: {
    preview: PreviewNotice,
  },
  devCommands: {
    'artifact:build': ArtifactBuild,
  },
  buildHooks: {
    afterServerBuild: [
      {
        label: 'Verifikasi artefak notice',
        command: ['node', './scripts/verify-notice.mjs'],
      },
    ],
  },
});

export default cliPlugin;
```

| Field | Tanggung jawab |
| --- | --- |
| `packageName` | Nama paket berscope yang wajib diisi; menurunkan topik default dan menyebutkan paket pada galat bentrokan nama |
| `topic` / `extendsTopic` | Opsional dan saling eksklusif: `topic` harus cocok dengan nama turunan (tidak dapat mengganti nama); `extendsTopic` mengontribusikan subperintah di bawah topik milik plugin lain |
| `description` / `topics` | Deskripsi `--help` untuk topik tingkat atas dan subtopik bersarang (misalnya `artifact` untuk `artifact:build`); kunci tanpa perintah akan ditolak |
| `commands` / `devCommands` | `commands` berjalan baik pada kode sumber maupun `dist/` hasil build; `devCommands` hanya berjalan pada checkout kode sumber dan dihilangkan dari `dist/`; kunci tidak boleh bentrok |
| `rootCommand` / `devRootCommand` | Handler saling eksklusif yang dipanggil oleh `pnpm nocobase <topic>` itu sendiri (subperintah didahulukan, sehingga lebih baik menggunakan flag daripada argumen posisional) |
| `buildHooks` / `devHooks` | Array hook yang dipasang pada `pnpm build` (4 tahap) dan `pnpm dev` (`beforeDev`) |

> [!NOTE]
> `pnpm nocobase --help` mengimpor setiap `cli/index.ts` dan kelas perintah yang terdaftar saat merakit pohon perintah. Batasi impor tingkat atas hanya pada `@nocobase/app-cli`, `@oclif/core`, dan modul bawaan Node, lalu lakukan lazy-load dependensi berat melalui `await import()` di dalam `run()`.

## Menulis perintah dan kontrak keluaran

### Memperluas `AppCommand` dan memilih kedalaman startup

Perintah plugin memperluas `AppCommand` dari `@nocobase/app-cli` (yang menyediakan `--json` dan amplop JSON terpadu; jangan pernah mendeklarasikan ulang `--json` dan jangan memanggil `this.exit()`, `this.logJson()`, `this.error()`, atau `console.log()`):

```ts
// cli/preview.ts
import { AppCommand, CommandError } from '@nocobase/app-cli';
import { Flags, type Command, type Interfaces } from '@oclif/core';

export interface NoticePreviewResult {
  readonly text: string;
  readonly length: number;
}

export default class PreviewNotice extends AppCommand {
  static override summary = 'Pratinjau teks notice yang telah dinormalisasi.';
  static override examples: Command.Example[] = [
    '<%= config.bin %> <%= command.id %> --text "Hello" --json',
  ];
  static override flags: { text: Interfaces.OptionFlag<string> } = {
    text: Flags.string({ description: 'Teks notice yang akan dipratinjau.', required: true }),
  };

  public async run(): Promise<NoticePreviewResult> {
    const { flags } = await this.parse(PreviewNotice);
    const text = flags.text.trim();
    if (!text || text.length > 200) {
      throw new CommandError('Text must be 1 to 200 characters.', {
        code: 'INVALID_TEXT',
        exit: 2,
      });
    }
    const result: NoticePreviewResult = { text, length: Array.from(text).length };
    this.log(`${result.text} (${result.length})`);
    return result;
  }
}
```

Pilih kedalaman startup aplikasi yang paling ringan sesuai kebutuhan (jangan pernah menyalakan seluruh provider hanya untuk memeriksa berkas atau konfigurasi statis):

| Kebutuhan | API |
| --- | --- |
| Hanya berkas di direktori aplikasi | `this.rootDir` (tanpa overhead pemuatan) |
| Konfigurasi statis, env, atau layanan container | `await this.withApp(async ({ app, env }) => ...)`; panggil `app.registerProviders()` jika layanan dibutuhkan |
| Migrasi, penyimpanan konfigurasi, atau siklus hidup lengkap | Panggil `await app.start()` di dalam callback `withApp()` |

### Flag path, pencatatan log, dan galat

- **Gunakan `appPath()` untuk flag path**: `appPath({ description, default })` menyelesaikan masukan pengguna dari direktori saat ini dan nilai default dari root aplikasi, sehingga perintah langsung menerima path absolut tanpa menggunakan `process.cwd()`.
- **Pisahkan kanal keluaran**: gunakan `this.log()` untuk keluaran manusia (disembunyikan di bawah `--json`), `return result` untuk keluaran terprogram, `this.logToStderr()` untuk progres, `this.warn()` untuk peringatan, dan `throw new CommandError(message, { code, suggestions, details, exit })` untuk kegagalan (`exit: 2` untuk penggunaan tidak valid; gunakan `this.cliCommand(['db', 'apply'])` dalam `suggestions` agar perintah menyesuaikan antara kode sumber dan `dist/`). Panggil `this.setStatus('success-noop')` saat dry run atau no-op.
- **Jaga `isolatedDeclarations` tetap bersih**: beri anotasi tipe secara eksplisit pada `args`, `flags`, `examples`, dan tipe hasil agar deklarasi `.d.ts` yang dipublikasikan terbit tanpa galat.

## Penamaan topik, `extendsTopic`, dan perintah dev

### Topik turunan dan `extendsTopic` lintas paket

Plugin berbagi satu namespace topik tingkat atas yang datar:
- **Diturunkan secara otomatis**: nama paket tanpa scope dan tanpa prefiks `app-plugin-` (atau sufiks `-cli` untuk paket non-plugin), misalnya `@nocobase/app-plugin-notice` → `notice`, `@nocobase/audit-cli` → `audit`. Dua paket dengan nama singkat yang sama di bawah scope berbeda akan bentrok dan menggagalkan perakitan, dan topik cadangan bawaan (`build`, `config`, `db`, `plugin`, dan sebagainya) tidak boleh diklaim.
- **Memperluas topik milik plugin lain (`extendsTopic`)**: plugin pendamping atau ekstensi komersial (seperti `@nocobase/app-plugin-approvals-pro` yang memperluas `approvals`) mendeklarasikan `extendsTopic: 'approvals'` dan tidak menyertakan `topic`. Jika paket juga ditemukan melalui `package.json#nocobase.cli.entry`, deklarasikan `nocobase.cli.extendsTopic: "approvals"` yang cocok di `package.json`. Jika plugin target tidak ada, CLI memberi peringatan dan melewati ekstensi tersebut; subperintah duplikat menggagalkan perakitan.

### `commands`, `devCommands`, dan `rootCommand`

- **`commands`**: tersedia baik pada checkout kode sumber (`pnpm nocobase <topic> <cmd>`) maupun `dist/` hasil build (`node dist/cli/index.js <topic> <cmd>`); gunakan titik dua untuk perintah bersarang (`'artifact:build'` → `nocobase notice artifact build`).
- **`devCommands` / `devRootCommand`**: hanya tersedia pada checkout kode sumber (pembuatan kode, pemeriksaan kode sumber) dan dihilangkan dari `dist/` agar bundel produksi bebas dari perkakas dev.
- Plugin khusus hook tanpa perintah tetap didukung; mendeklarasikan tanpa perintah maupun hook akan mencatat peringatan.

## Hook siklus hidup build dan dev

Pasang perintah ke `pnpm build` melalui `buildHooks` dan ke `pnpm dev` melalui `devHooks`:

| Peta hook | Tahap | Kapan dijalankan |
| --- | --- | --- |
| `buildHooks` | `beforeBuild` | Tepat **setelah** `dist/` dibersihkan (berkas yang ditulis di sini tetap bertahan melewati build) |
| `buildHooks` | `afterClientBuild` | Setelah build `dist/client` selesai |
| `buildHooks` | `afterServerBuild` | Setelah build `dist/server` selesai |
| `buildHooks` | `afterBuild` | Tepat sebelum `pnpm build` selesai |
| `devHooks` | `beforeDev` | Sebelum `pnpm dev` menjalankan watcher client dan server secara bersamaan (tidak ada tahap `after*` karena `dev` berjalan terus-menerus) |

Setiap hook berbentuk `{ command: readonly string[], label?: string }`. Perintah dijalankan langsung sebagai array argumen **tanpa shell**—jangan pernah menggunakan `&&`, pipe, pengalihan (redirection), atau prefiks `FOO=1`; deklarasikan beberapa hook untuk langkah berurutan. Setiap kode keluar bukan nol akan menghentikan proses build atau dev.

## Ekspor, pengujian, dan pendaftaran

Pasangkan ekspor kode sumber dan hasil kompilasi `./cli` di `package.json`, dengan mendeklarasikan `@nocobase/app-cli` dan `@oclif/core` di `peerDependencies` (serta `@nocobase/app-testing` di `devDependencies`).

Di `tests/cli/`, gunakan `bindAppCommand()` dan `runAppCommand()` dari `@nocobase/app-testing/cli` (atau `createTestAppConfig()` + `bindTestAppCommand()` saat menguji terhadap aplikasi fixture nyata; jalankan pengujian perintah secara berurutan karena stdio ditangkap):

```ts
import { bindAppCommand, runAppCommand } from '@nocobase/app-testing/cli';
import { describe, expect, it } from 'vitest';

import cliPlugin from '../../cli/index.js';
import PreviewNotice from '../../cli/preview.js';

const Bound = bindAppCommand(PreviewNotice, {
  id: `${cliPlugin.topic}:preview`,
  rootDir: import.meta.dirname,
});

describe('notice preview', () => {
  it('returns structured JSON on success and exit 2 on invalid input', async () => {
    const ok = await runAppCommand(Bound, ['--text', ' Hello ', '--json']);
    expect(ok.exitCode ?? 0).toBe(0);
    expect(ok.json()).toMatchObject({
      ok: true,
      command: 'notice preview',
      result: { text: 'Hello', length: 5 },
    });

    const bad = await runAppCommand(Bound, ['--text', ' ', '--json']);
    expect(bad.exitCode).toBe(2);
    expect(bad.json()).toMatchObject({ ok: false, error: { code: 'INVALID_TEXT' } });
  });
});
```

Daftarkan di root aplikasi lalu verifikasi eksekusi baik dari kode sumber maupun `dist/` hasil build:

```bash
pnpm --filter @nocobase/app-plugin-notice check
pnpm nocobase plugin register @nocobase/app-plugin-notice --no-install
pnpm nocobase notice preview --text "Hello" --json
pnpm build && node dist/cli/index.js notice preview --text "Hello" --json
```

## Dokumentasi terkait

- Perintah `app` milik aplikasi: [Menulis perintah aplikasi](../../app/cli/app-commands.md)
- Referensi CLI bawaan dan amplop JSON: [Referensi CLI](../../reference/cli.md)
- Struktur dan pengujian: [Struktur plugin](../start/plugin-structure.md), [Pengujian plugin](../delivery/testing.md)
