---
title: Ekstensi CLI
metaDescription: "Tambahkan perintah dan hook CLI sesuai kebutuhan ke paket portal NocoBase 3, mencakup penurunan topik app-portal-*, penulisan AppCommand, penjaga pemasangan portal, pasangan ekspor ./cli, dan pendaftaran dengan nama paket lengkap."
---

Karena `isPluginPackageName` menerima baik nama paket `app-plugin-*` maupun `app-portal-*`, paket portal mendukung ekstensi CLI NocoBase 3 secara langsung. Templat `minimal` yang dihasilkan oleh `@nocobase/create-portal` tidak menyertakan `cli/` secara bawaan, sehingga Anda dapat menambahkannya sesuai kebutuhan ketika portal memerlukan perintah inspeksi, tugas sinkronisasi, atau hook build dan dev.

Halaman ini berfokus pada kontrak khusus portal untuk penamaan topik, keamanan runtime, dan pendaftaran host. Untuk `devCommands`, `rootCommand`, `extendsTopic`, `buildHooks`, `devHooks`, serta kontrak keluaran `AppCommand` lengkap, lihat [Ekstensi CLI](../../plugins/extensions/cli.md). Untuk perintah `app` milik aplikasi, lihat [Menulis perintah aplikasi](../../app/cli/app-commands.md).

## Topik bawaan dan titik masuk `cli/index.ts`

`pluginTopicFor()` menurunkan topik CLI bawaan portal dengan menghapus scope npm beserta awalan `app-portal-`:

- `@nocobase/app-portal-inventory` dipasang di bawah topik `inventory`, mengekspos subperintah sebagai `pnpm nocobase inventory <command>`.
- Topik turunan terikat pada nama paket: `topic` tidak dapat mengganti namanya, dan topik bawaan yang dicadangkan (`build`, `config`, `db`, `plugin`, serta nama serupa) tidak dapat diklaim.
- `commands` adalah objek record dengan kunci berupa nama subperintah (jangan pernah array). Gunakan tanda titik dua untuk subperintah bersarang (misalnya `'stock:sync'` menjadi `pnpm nocobase inventory stock sync`).

Buat `cli/index.ts` di dalam paket portal lalu ekspor definisi `defineCliPlugin()` sebagai default export:

```ts
// packages/app-portal-inventory/cli/index.ts
import { defineCliPlugin, type AppCliPlugin } from '@nocobase/app-cli';
import InventoryStatus from './status.js';

const cliPlugin: AppCliPlugin = defineCliPlugin({
  packageName: '@nocobase/app-portal-inventory',
  description: 'Perintah untuk portal Inventory.',
  commands: {
    status: InventoryStatus,
  },
});

export default cliPlugin;
```

> [!NOTE]
> `pnpm nocobase --help` mengimpor setiap `cli/index.ts` dan kelas perintah yang terdaftar saat menyusun pohon perintah. Batasi impor tingkat atas hanya pada `@nocobase/app-cli`, `@oclif/core`, dan modul bawaan Node, lalu muat modul server atau basis data yang lebih berat secara lazy di dalam `run()` menggunakan `await import()`.

## Menulis perintah portal dan pemeriksaan pemasangan

### Perintah inspeksi ringan yang memperluas `AppCommand`

Perintah portal memperluas `AppCommand` dari `@nocobase/app-cli`, sehingga mewarisi flag `--json` bawaan dan envelope JSON terpadu. Beri anotasi tipe eksplisit pada `examples`, `flags`, dan antarmuka nilai balik di `cli/status.ts` agar `isolatedDeclarations` menghasilkan berkas `.d.ts` yang bersih:

```ts
// packages/app-portal-inventory/cli/status.ts
import { AppCommand, CommandError } from '@nocobase/app-cli';
import { Flags, type Command, type Interfaces } from '@oclif/core';

export interface InventoryStatusResult {
  readonly portalId: string;
  readonly installed: boolean;
  readonly enabled: boolean;
  readonly status: string;
  readonly unavailableReason: string | null;
}

export default class InventoryStatus extends AppCommand {
  static override summary = 'Periksa pemasangan dan ketersediaan portal Inventory.';
  static override examples: Command.Example[] = [
    '<%= config.bin %> <%= command.id %> --json',
    '<%= config.bin %> <%= command.id %> --require-enabled',
  ];
  static override flags: { 'require-enabled': Interfaces.BooleanFlag<boolean> } = {
    'require-enabled': Flags.boolean({
      description: 'Gagal apabila portal belum terpasang atau sedang dinonaktifkan.',
      default: false,
    }),
  };

  public async run(): Promise<InventoryStatusResult> {
    const { flags } = await this.parse(InventoryStatus);

    return this.withApp(async ({ app }) => {
      await app.start();

      // Muat modul server secara lazy di dalam run() agar --help tetap cepat
      const [{ portalCenterServiceToken }, { PORTAL_ID }] = await Promise.all([
        import('@nocobase/app-plugin-multi-portal/server'),
        import('../server/access.js'),
      ]);

      const portals = app.container.resolve(portalCenterServiceToken);
      const installation = await portals.installation(PORTAL_ID);
      const unavailableReason = (await portals.unavailable(PORTAL_ID)) ?? null;
      const enabled = installation.enabled !== false;

      if (flags['require-enabled'] && (!installation.installed || !enabled || unavailableReason)) {
        throw new CommandError(
          `Portal ${PORTAL_ID} belum siap (${unavailableReason ?? 'unavailable'}).`,
          {
            code: 'PORTAL_UNAVAILABLE',
            suggestions: [
              'Pasang dan aktifkan portal di System settings > Portals sebelum menjalankan perintah ini.',
            ],
          },
        );
      }

      const result: InventoryStatusResult = {
        portalId: PORTAL_ID,
        installed: installation.installed,
        enabled,
        status: installation.status ?? (installation.installed ? 'installed' : 'uninstalled'),
        unavailableReason,
      };

      this.log(
        `${result.portalId}: status=${result.status}, enabled=${String(result.enabled)}`,
      );
      return result;
    });
  }
}
```

### Aturan keamanan runtime portal

Berbeda dari plugin standar yang langsung aktif setiap kali didaftarkan, portal memiliki siklus hidup pemasangan dan pengaktifan tersendiri (lihat [Siklus hidup dan host](../lifecycle-and-host.md)). Saat menulis perintah CLI yang menyentuh tabel portal atau data bisnis, patuhi tiga aturan berikut:

- **Jangan pernah berasumsi portal sudah terpasang di setiap basis data**: periksa status portal melalui `portalCenterServiceToken` sebelum mengkueri tabel portal. Perintah diagnostik baca-saja dapat memeriksa `portals.installation(PORTAL_ID)` (perlu diketahui bahwa `MODULE_NOT_INITIALIZED` akan dilempar jika seed instalasi belum dijalankan). Perintah pemeliharaan atau data wajib memanggil `await portals.requireInstalled(PORTAL_ID)` serta memeriksa `installation.enabled !== false` (atau `await portals.unavailable(PORTAL_ID)`), lalu melempar `CommandError` yang jelas daripada mengkueri tabel yang mungkin belum dimigrasi.
- **Pilih kedalaman startup yang paling ringan**: gunakan `this.rootDir` untuk tugas berkas saja (tanpa biaya boot), `withApp()` tanpa `app.start()` untuk inspeksi konfigurasi statis, dan `await app.start()` hanya saat Anda memerlukan status pemasangan portal, akses basis data, atau penyimpanan konfigurasi runtime.
- **Ikuti kontrak keluaran `AppCommand`**: jangan pernah mendeklarasikan ulang `--json`, dan jangan pernah memanggil `this.exit()`, `this.logJson()`, `this.error()`, atau `console.log()`. Cetak teks manusia dengan `this.log()` dan kembalikan data terstruktur dari `run()`.

## Ekspor, pendaftaran host, dan verifikasi

### Deklarasikan pasangan ekspor `./cli` dan `peerDependencies`

Tambahkan `"./cli"` ke `exports` maupun `publishConfig.exports` di `package.json` milik portal, lalu deklarasikan `@nocobase/app-cli` dan `@oclif/core` pada `peerDependencies`:

```json
{
  "exports": {
    "./cli": {
      "types": "./cli/index.ts",
      "import": "./cli/index.ts"
    }
  },
  "publishConfig": {
    "exports": {
      "./cli": {
        "types": "./dist/cli/index.d.ts",
        "import": "./dist/cli/index.js"
      }
    }
  },
  "peerDependencies": {
    "@nocobase/app-cli": "workspace:^",
    "@oclif/core": "^4.0.0"
  }
}
```

Untuk portal workspace lokal aplikasi, jaga agar rentang dependensi workspace selaras dengan aplikasi induk (seperti `workspace:*` untuk paket workspace lokal) dan jangan menyalin entri `catalog:` dari monorepo sumber NocoBase.

### Daftarkan ke `cli/plugins.ts` host dengan nama paket lengkap

> [!IMPORTANT]
> Selalu berikan **nama paket lengkap beserta scope** (misalnya `@nocobase/app-portal-inventory`) saat menjalankan `plugin register` atau `plugin unregister` terhadap paket portal. Nama pendek seperti `inventory` diperluas menjadi `@nocobase/app-plugin-inventory` dan tidak cocok dengan `app-portal-*`.

Daftarkan portal dari root aplikasi induk untuk menambahkan `@nocobase/app-portal-inventory/cli` ke `cli/plugins.ts`, lalu verifikasi eksekusi dalam mode sumber maupun hasil build `dist/`:

```bash
pnpm --filter @nocobase/app-portal-inventory check
pnpm nocobase plugin register @nocobase/app-portal-inventory --no-install
pnpm nocobase inventory status --json
pnpm build && node dist/cli/index.js inventory status --json
```

Untuk menghapus pendaftaran CLI dari aplikasi induk, berikan nama paket lengkap beserta scope juga: `pnpm nocobase plugin unregister @nocobase/app-portal-inventory`.

## Dokumentasi terkait

- Kapabilitas CLI plugin lengkap (`devCommands`, `rootCommand`, `extendsTopic`, `buildHooks`, `devHooks`): [Pengembangan plugin › Ekstensi CLI](../../plugins/extensions/cli.md)
- Pengujian perintah CLI portal (`bindAppCommand` dan `runAppCommand`) serta verifikasi: [Pengujian](../delivery/testing.md)
- Referensi perintah CLI bawaan dan envelope JSON: [Referensi CLI](../../reference/cli.md)
- Struktur paket portal, pasangan ekspor, dan batas dependensi: [Struktur portal](../start/portal-structure.md)
