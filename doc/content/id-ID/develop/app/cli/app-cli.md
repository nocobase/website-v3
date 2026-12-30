---
title: CLI aplikasi
metaDescription: "Sediakan CLI bermerek mandiri untuk aplikasi NocoBase 3 menggunakan OpenAPI, cliRoute(), dan @nocobase/app-cli-client, mencakup tata kelola CLI runtime, pengemasan lintas platform, distribusi, serta pemecahan masalah."
---

Setiap aplikasi NocoBase 3 dapat menerbitkan klien CLI bermerek mandiri (misalnya `my-app`) agar pengguna dan agen coding eksternal (seperti Claude Code, Codex, atau T3 Code) dapat masuk secara lokal dan menjalankan aksi bisnis melalui HTTP tanpa memerlukan akses ke kode sumber maupun kredensial basis data.

Berbeda dengan perintah pemeliharaan lokal di bawah `pnpm nocobase app ...` (lihat [Menulis perintah aplikasi](app-commands.md)), CLI aplikasi menurunkan perintah bisnis secara dinamis dari manifes OpenAPI server. Seluruh logika bisnis, validasi masukan, kebijakan tingkat baris, dan kontrol akses dijalankan di server. Untuk panduan antarmuka administrator, lihat [CLI dan MCP](../../../manual/foundation/cli-and-mcp.md).

## Arsitektur dan penurunan perintah

Di server, `CliService` (`cliToken` dari `@nocobase/app-server/router`) menerbitkan katalog perintah; di klien, `@nocobase/app-cli-client` menyertakan perintah autentikasi dan utilitas bawaan serta memasang perintah bisnis secara dinamis dari server.

### Dari OpenAPI ke /api/cli/manifest dan llms.txt

Server memeriksa setiap rute yang didaftarkan dengan `describeRoute()` dan menyajikan dua endpoint penemuan:

- **`GET /api/cli/manifest`**: Mengembalikan manifes perintah versi 4 (`CLI_MANIFEST_VERSION = 4`) dengan caching `ETag` / `304 Not Modified`. Payload mencakup `identity` pemanggil, `commands` yang tersedia, serta entri `withheld` yang dikelompokkan berdasarkan alasan (`identity` atau `action`).
- **`GET /api/cli/llms.txt`**: Merender referensi perintah Markdown ringkas yang dirancang untuk agen coding eksternal, dan dapat diperluas dengan panduan tingkat aplikasi melalui `cli.describe()`.

`@nocobase/app-cli-client` menyertakan subperintah bawaan berikut di samping perintah bisnis yang dipasang secara dinamis:

| Subperintah bawaan | Kegunaan |
| --- | --- |
| `login` / `logout` / `whoami` | Melakukan login otorisasi perangkat, mencabut sesi, atau memeriksa pengguna dan server aktif |
| `profile` | Mengelola beberapa profil server beserta profil bawaan |
| `docs` | Mengambil bantuan perintah dan referensi `llms.txt` server |
| `skills` | Memasang dan memperbarui Agent Skills yang dibundel bersama CLI |
| `completion` / `logs` / `acp` | Menghasilkan pelengkapan otomatis shell, memeriksa log lokal, atau menjalankan integrasi ACP |
| `update` | Memperbarui CLI secara mandiri dan menerapkan pengubahan nama biner langsung yang dikonfigurasi admin |

### Menyesuaikan argumen, readBinding, dan kunci idempotensi dengan cliRoute

Sebarkan `...cliRoute(options)` di dalam `describeRoute()` sebuah rute untuk mengatur bagaimana rute tersebut tampil di CLI, atau berikan `...cliRoute(false)` untuk mengecualikannya dari manifes:

```ts
import {
  apiErrorResponses,
  apiValidator,
  cliRoute,
  dataResponse,
  describeRoute,
} from '@nocobase/app-server/router';

router.post(
  '/orders/:id/approve',
  authz.guard(ORDERS_APPROVE),
  describeRoute({
    tags: ['Orders'],
    operationId: 'approveOrder',
    summary: 'Menyetujui atau mengembalikan pesanan penjualan',
    security: [{ cookieAuth: [] }, { apiKeyAuth: [] }, { runToken: [] }],
    ...cliRoute({
      command: 'orders approve',
      action: 'orders/approve',
      args: [{ name: 'id', from: 'path', param: 'id', description: 'ID pesanan' }],
      flags: {
        decision: { name: 'decision', alias: 'd', description: 'approved atau draft' },
      },
      confirm: 'Setujui pesanan penjualan ini?',
      examples: ['orders approve ord_123 --decision approved'],
    }),
    responses: { 200: dataResponse(OrderSchema), ...apiErrorResponses },
  }),
  apiValidator('json', ApproveBody),
  handler,
);
```

Selain `command`, `args`, `flags` (`alias`, `contentFile`, `contentFileNonEmpty`, `prompt`, `fromEnv`, `env`, `hidden`), `columns`, `confirm`, `identities`, `examples`, `action`, `requiresAll`, `requiresAny`, dan `hidden`, `cliRoute()` mendukung tiga kapabilitas lanjutan:

- **Berkas dan unggahan**: Deklarasikan masukan berkas dan alur unggahan dengan `bodyFile`, `uploads`, `ticketUpload`, dan `changedFiles`.
- **`readBinding` (baca-sebelum-tulis otomatis)**: Untuk mutasi yang dilindungi oleh versi konkurensi optimistik atau header `ETag`, `readBinding` menginstruksikan CLI mengambil sumber daya terkini secara otomatis dan menyuntikkan versinya sebelum melakukan mutasi.
- **Kunci idempotensi otomatis (`x-idempotency: true`)**: Ketika rute non-hanya-baca menandai skema header wajib dengan `x-idempotency: true`, `CliService` menurunkan flag `--operation-key` (berformat `timestamp.UUID` sepanjang 50 karakter). Penanda ini dilarang pada `GET`, `HEAD`, dan `OPTIONS`, serta tidak dapat digabungkan dengan alur multi-permintaan (`readBinding`, `uploads`, `ticketUpload`, atau `changedFiles`).

Lihat [Rute HTTP](../server/routes.md) dan [Autentikasi](../server/authentication.md).

## Mengaktifkan dan mengatur tata kelola akses CLI eksternal

Tata kelola runtime untuk akses CLI eksternal disediakan oleh `@nocobase/app-plugin-agents`. Kelima pengaturan berlaku seketika (`apply: 'live'`, `liveMode: 'read-on-use'`) tanpa memulai ulang server.

### Sakelar, mode hanya-baca, dan modul yang dikecualikan di System settings

> **Nonaktif secara bawaan**: `agents.cli.enabled` bernilai bawaan `false`. Sebelum administrator mengaktifkannya, penemuan manifes dan pengunduhan skrip instalasi ditolak, serta pengguna biasa tidak melihat entri CLI pada menu akun mereka.

Administrator mengonfigurasi akses CLI eksternal di **System settings > AI > CLI** (`/settings/cli`, API `GET / PATCH /api/agents/cli/settings`, izin `agents.cliAccess/read` dan izin berisiko tinggi `agents.cliAccess/manage`):

| Pengaturan | Bawaan | Perilaku |
| --- | --- | --- |
| `agents.cli.enabled` | `false` | Sakelar utama yang mengizinkan login CLI eksternal, unduhan instalasi, dan panggilan API |
| `agents.cli.readOnly` | `false` | Menyembunyikan perintah tulis dari manifes dan memblokir permintaan tulis pada saat runtime |
| `agents.cli.bin` | `''` | Nama perintah kustom langsung yang menimpa nilai bawaan kemasan dari `package.json` |
| `agents.cli.displayName` | `''` | Nama tampilan untuk CLI; jatuh kembali ke `client.app.title` aktif, lalu `displayName` kemasan |
| `agents.cli.excludedModules` | `[]` | Daftar ID modul (kata pertama dari ID perintah, misalnya `users`, `orders`) yang diblokir dari akses CLI |

### Pengubahan nama perintah langsung dan kode penolakan berlapis

- **Validasi nama perintah langsung**: `agents.cli.bin` harus terdiri dari 2 hingga 32 huruf kecil, angka, atau tanda hubung (`/^[a-z][a-z0-9-]{1,31}$/`) dan tidak boleh bertabrakan dengan 37+ nama biner terpesan (seperti `node`, `npm`, `pnpm`, `git`, `sh`, `bash`, `sudo`, atau `nocobase`). Pengubahan nama langsung dinonaktifkan saat memakai mode distribusi npm karena paket yang diterbitkan sudah menentukan nama binernya.
- **Penegakan pertahanan berlapis (defense-in-depth)**: Aturan akses berlaku pada endpoint penemuan (`/api/cli/manifest`, `/api/cli/llms.txt`) sekaligus pada panggilan `/api/*` langsung yang membawa token `Authorization: Bearer` dari login perangkat atau header `X-Nocobase-Client: cli` melalui `createCliAccessMiddleware`. Token runner ter-host, agen online, cookie peramban, trafik MCP, dan kunci API tanpa penanda tidak terpengaruh.

Permintaan yang diblokir menerima galat `403` dengan salah satu kode alasan berikut:

| Kode penolakan | Penyebab |
| --- | --- |
| `CLI_DISABLED` | `agents.cli.enabled` bernilai `false` |
| `CLI_FORBIDDEN` | Pemanggil tidak memiliki izin sensitif `agents.cli/use` |
| `CLI_MODULE_CLOSED` | Modul milik perintah target tercantum di `agents.cli.excludedModules` |
| `CLI_READ_ONLY` | `agents.cli.readOnly` bernilai `true` dan permintaan melakukan mutasi |

Lihat [Otorisasi](../server/authorization.md) dan [Kunci API](../../../manual/foundation/api-keys.md).

## Branding, pengemasan, dan distribusi

Nilai bawaan branding dideklarasikan pada `package.json` root, dikemas saat `cli build` atau `pnpm build`, lalu didistribusikan melalui skrip instalasi server atau paket npm.

### Konfigurasi branding pada nocobase.cli di package.json

Konfigurasikan metadata CLI bawaan di `package.json` root pada bagian `nocobase.cli` dan tambahkan `@nocobase/app-cli-client` ke `devDependencies`:

```json
{
  "nocobase": {
    "cli": {
      "bin": "my-app",
      "displayName": "My App",
      "description": "Command line for My App",
      "stateDir": ".my-app",
      "homeEnv": "MY_APP_HOME",
      "envPrefix": "MY_APP",
      "keychainEnv": "MY_APP_KEYCHAIN",
      "keychainService": "my-app-cli",
      "runCredentialsFile": "credentials.json",
      "exampleServer": "https://app.example.com",
      "auth": {
        "clientId": "my-app-cli",
        "basePath": "/api/auth"
      },
      "manifestPath": "/api/cli/manifest",
      "skills": "ai/skills"
    }
  }
}
```

`stateDir`, `homeEnv`, `envPrefix`, `keychainEnv`, `keychainService`, dan `runCredentialsFile` menjaga kredensial tetap terisolasi ketika pengguna terhubung ke beberapa aplikasi NocoBase. `skills` menunjuk ke direktori `ai/skills/` yang dikemas bersama CLI.

### Membangun bundel lintas platform dengan cli build dan installScript

- **Hook build otomatis**: Selama `pnpm build`, hook `afterServerBuild` milik `@nocobase/app-plugin-agents/cli` membangun artefak CLI universal ke dalam `dist/runners/` beserta `dist/runners/runner-npm.json`. Tetapkan `NOCOBASE_SKIP_CLI_BUILD=1` untuk melewati langkah ini bila artefak distribusi CLI tidak dibutuhkan.
- **Pengemasan manual dan target**: Jalankan `pnpm nocobase cli build` untuk bundel universal atau arsip platform mandiri dengan runtime Node tertanam:

```bash
# Membangun bundel universal ringan yang memerlukan Node.js 24+ di mesin target
pnpm nocobase cli build --universal

# Membangun bundel platform (target bawaan: darwin-arm64,darwin-x64,linux-x64,linux-arm64; Windows native tidak didukung, gunakan WSL)
pnpm nocobase cli build --targets darwin-arm64,linux-x64 --node-version 24
```

Flag tambahan meliputi `--host-node`, `--runner`, `--package <pkg>`, `--out`, `--channel`, `--version`, dan `--skip-build`. Saat runtime, server menyajikan artefak dari `storage/runners/dist/` terlebih dahulu lalu jatuh kembali ke `dist/runners/`.

- **Instalasi satu baris melalui `installScript`**: Endpoint publik `GET /api/agents/dist/installScript` menyajikan penginstal shell lintas platform yang mengekstrak CLI ke `~/.local/share/<cli>`, menautkan `~/.local/bin/<bin>`, dan menulis `brand.json`. Endpoint ini menerima `--token`, `--runner`, `--prefix`, `--bin-dir`, dan `--dry-run`. Ketika `agents.cli.enabled` bernilai `false`, pengunduhan diblokir kecuali `--runner` diminta secara eksplisit untuk runner ter-host.

### Entri menu akun dan mode distribusi npm

- **Visibilitas menu akun**: Helper klien `offersCli()` hanya menampilkan entri instalasi CLI ketika pengguna yang masuk memiliki `agents.cli/use` DAN salah satu dari: (1) `enabled` bernilai `true` dengan artefak tersedia (atau pengguna dapat mengelola pengaturan CLI), atau (2) `enabled` bernilai `false` dan pengguna memiliki `agents.cliAccess/manage` agar admin dapat langsung membuka konfigurasi.
- **Mode distribusi npm**: Alih-alih menghosting tarball langsung di server, Anda dapat mengunci versi paket npm tertentu melalui `agents.dist.npm` (dinegosiasikan dengan `accept=npm`). Pada mode npm, modal instalasi menampilkan perintah instalasi npm dan pengubahan nama `agents.cli.bin` secara langsung dinonaktifkan.

## Verifikasi lokal, pembaruan mandiri, dan pemecahan masalah

Untuk memverifikasi rute yang baru ditambahkan melalui CLI bermerek secara lokal:

1. Jalankan server dev (`pnpm dev`), masuk sebagai administrator, lalu aktifkan akses CLI eksternal di **System settings > AI > CLI** (`agents.cli.enabled = true`).
2. Jalankan `pnpm nocobase openapi check` untuk memastikan setiap rute dengan `{ runToken: [] }` mendeklarasikan `cliRoute({ action: '...' })`.
3. Pastikan bundel sudah tersedia (`pnpm nocobase cli build --universal` atau `pnpm build`), pasang melalui cuplikan di menu akun, lalu uji perintahnya:

```bash
my-app login --server http://127.0.0.1:13000/main
my-app whoami
my-app docs --json
my-app orders approve ord_123 --decision approved --json
```

Ketika administrator mengganti nama `agents.cli.bin` (misalnya dari `my-app` menjadi `sales-cli`) atau menerbitkan build baru, pengguna yang sudah memasangnya cukup menjalankan:

```bash
my-app update
```

`update` membaca `brand.json` lokal, memasang paket terbaru, menautkan ulang biner ke nama perintah baru, serta mempertahankan kredensial login dan profil yang ada.

Pemeriksaan pemecahan masalah yang umum:

| Gejala | Penyebab dan solusi |
| --- | --- |
| `403 CLI_DISABLED` pada `/api/cli/manifest` atau panggilan API | `agents.cli.enabled` bernilai bawaan `false`; aktifkan di **System settings > AI > CLI** |
| Entri instalasi CLI tidak muncul di menu akun | Pastikan pengguna memiliki `agents.cli/use`, akses CLI aktif, serta `dist/runners` atau `storage/runners/dist` berisi artefak hasil build |
| Rute baru tidak muncul di `my-app --help` | Periksa `describeRoute()` dan pastikan `cliRoute(false)` tidak dipasang, verifikasi izin pengguna, serta periksa `excludedModules` dan `readOnly` |
| `pnpm nocobase openapi check` melaporkan aksi CLI tidak ada | Tambahkan `...cliRoute({ action: '<resource>/<action>' })` pada setiap rute yang mendeklarasikan `{ runToken: [] }` |
| Build atau skrip instalasi gagal di Windows native | Target yang didukung adalah macOS dan Linux (`darwin-*`, `linux-*`); jalankan di dalam WSL pada Windows |

## Dokumentasi terkait

- Tulis perintah operasional dan pemeliharaan lokal di bawah `cli/commands/`: [Menulis perintah aplikasi](app-commands.md)
- Deklarasikan `describeRoute`, `cliRoute`, dan `credentialRouteSecurity` pada rute API: [Rute](../server/routes.md), [Autentikasi](../server/authentication.md)
- Kemas artefak runner mandiri selama `pnpm build`: [Build](../build.md)
- Panduan admin untuk mengaktifkan App CLI, akses MCP, dan pengaturan klien: [Panduan › CLI dan MCP](../../../manual/foundation/cli-and-mcp.md)
