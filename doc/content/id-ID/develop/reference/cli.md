---
title: Referensi CLI
metaDescription: "Referensi untuk CLI aplikasi NocoBase 3 (pnpm nocobase), skrip kualitas paket, penyuntingan konfigurasi dan store, operasi basis data dan cadangan, pemeriksaan OpenAPI/otorisasi/lokal, pendaftaran dan eject plugin, sinkronisasi skills, serta otomatisasi JSON."
---

Halaman ini membahas perintah `nocobase` milik aplikasi (`@nocobase/app-cli`), skrip `package.json` pada templat bawaan, serta pembuat kerangka `@nocobase/create-plugin` dan `@nocobase/create-portal`. Untuk pembuatan aplikasi dan deployment produksi, lihat [Membuat dan menjalankan aplikasi](../../manual/start/create-and-start.md) dan [Deployment](../../manual/operations/deployment/overview.md); untuk pengembangan praktis, lihat [Menulis plugin pertama Anda](../plugins/start/first-plugin.md) dan [Menulis portal pertama Anda](../portal/start/first-portal.md).

## Titik masuk

Aplikasi NocoBase 3 memerlukan Node.js 24+ dan pnpm (periksa `packageManager` pada `package.json` proyek Anda). Selalu jalankan `pnpm nocobase` alih-alih `nocobase` saja, agar pnpm menggunakan biner `@nocobase/app-cli` milik aplikasi itu sendiri dan bukan pemasangan global lain yang tidak terkait.

Dari direktori root sumber aplikasi:

```bash
pnpm nocobase commands --json
pnpm nocobase config check --no-connect
pnpm nocobase plugin register --help
```

Hanya `pnpm dev`, `pnpm build`, `pnpm start`, dan skrip kualitas (`pnpm check`, `pnpm check:packages`, `pnpm lint`, `pnpm typecheck`, `pnpm test`, dll.) yang merupakan skrip paket. Setiap operasi lainnya dijalankan melalui `pnpm nocobase <topic> <command>` (alias lama seperti `pnpm db:apply` atau `nocobase app db apply` tidak tersedia). Perintah CLI beroperasi langsung pada file dan basis data serta tidak mengharuskan `pnpm dev` sedang berjalan.

Hasil build deployment menghasilkan `dist/cli/index.js`. Dari root aplikasi yang sudah di-deploy (atau direktori mana pun yang menunjuk ke `dist/`):

```bash
node dist/cli/index.js commands
node dist/cli/index.js config check --no-connect
```

Lingkungan deployment hanya menyertakan topik runtime (`backup`, `collections`, `commands`, `config`, `db`, `info`, `locales`, `openapi`, `secrets`, perintah aplikasi, serta perintah runtime plugin). Topik pengembangan (`authorization`, `build`, `cli`, `dev`, `dist`, `package`, `plugin`, `screenshot`, `skills`, `start`) hanya tersedia di repositori sumber.

## Skrip paket

Skrip `package.json` templat bawaan menyediakan titik masuk pengembangan dan verifikasi standar:

| Skrip | Kegunaan |
| --- | --- |
| `pnpm dev` | Menjalankan server pengembangan dan klien Vite |
| `pnpm build` | Membangun dependensi workspace, server, klien, `dist/cli/index.js`, dan `dist/variables.json` |
| `pnpm start` | Menjalankan aplikasi hasil build |
| `pnpm check` | Menjalankan pipeline verifikasi lengkap: `pnpm check:packages && pnpm nocobase openapi check && pnpm lint && pnpm format:check && pnpm typecheck && pnpm test && pnpm build` |
| `pnpm check:packages` | Memverifikasi bahwa setiap paket workspace internal di bawah `packages/**` mendeklarasikan skrip `check` tidak kosong dan menjalankan seluruhnya |
| `pnpm lint` / `pnpm lint:fix` | Menjalankan Oxlint (berbasis tipe, peringatan ditolak) dan pemeriksaan lint UI |
| `pnpm format` / `pnpm format:check` | Memformat atau memeriksa format kode dengan Prettier |
| `pnpm fix` | Menjalankan `pnpm lint:fix && pnpm format` |
| `pnpm typecheck` | Memeriksa tipe untuk tsconfig klien, perkakas node, dan server (`tsc -b ... --noEmit`) |
| `pnpm test` / `pnpm test:watch` / `pnpm test:coverage` | Menjalankan rangkaian pengujian Vitest |
| `pnpm test:e2e` | Menjalankan pengujian end-to-end Playwright |

Bangun arsip deployment khusus target dengan perintah:

```bash
pnpm build --target linux-x64 --node-version 24 --tar
```

`--target` memilih OS, arsitektur, dan libc server (seperti `linux-x64` atau `linux-arm64-musl`); `--node-version` memilih versi mayor Node target; `--tar` menulis `storage/exports/dist.tar.gz`.

## Indeks perintah bawaan

"Sumber" berarti khusus checkout pengembangan; "Keduanya" berarti tersedia di checkout sumber maupun deployment `dist/` hasil build. Plugin dapat menyumbangkan topik tambahan; jalankan `pnpm nocobase commands --json` untuk memeriksa pohon perintah aktif lengkap beserta argumen, flag, dan kapabilitasnya.

| Perintah | Lingkungan | Kegunaan dan opsi utama |
| --- | --- | --- |
| `commands` / `info` | Keduanya | Memeriksa pohon perintah (`commands --json` menampilkan sumber, argumen, flag, dan kapabilitas) / memeriksa info aplikasi |
| `dev` / `build` / `start` | Sumber | Mengembangkan, membangun, dan menjalankan hasil build |
| `dist check` / `dist retarget` | Sumber | Memvalidasi `dist/` yang ada atau menarget ulang dependensi native-nya ke platform lain |
| `screenshot` | Sumber | Mengambil tangkapan layar browser terhadap aplikasi untuk verifikasi |
| `config init` | Keduanya | Membuat `config.yml` dari `config.example.yml` (`--dialect`, `--config`, `--force`); tidak memasang driver |
| `config get [path...]` | Keduanya | Membaca nilai efektif dan asal konfigurasi (`--explain`, `--json`) |
| `config list` | Keduanya | Mendaftar jalur konfigurasi (`--section`, `--path`, `--editable`, `--status customized`) |
| `config set <key=value...>` | Keduanya | Mengedit konfigurasi (`--from-env`, `--literal`, `--json-value`, `--from-file`, `--stdin`, `--target auto\|file\|store`, `--dry-run`, `--if-revision`, `--fail-on-shadowed`) |
| `config unset <path...>` | Keduanya | Menghapus kunci dari YAML atau mereset penimpaan penyimpanan runtime (`--target auto\|file\|store`, `--entry`, `--dry-run`, `--if-revision`) |
| `config status` | Keduanya | Menampilkan revisi konfigurasi, status online, restart tertunda, dan galat pada setiap instans |
| `config store export` / `import` / `clear` | Keduanya | Mengekspor (dengan secret tersegel), mengimpor, atau menghapus entri penyimpanan runtime |
| `config check` | Keduanya | Memvalidasi konfigurasi dan memeriksa bagian plugin yang hilang (`--no-connect`, `--connect`, `--strict`) |
| `config env` | Keduanya | Mendaftar variabel lingkungan yang dideklarasikan (`--section`, `--missing-required`) |
| `config variables` / `config manifest` | Keduanya | Menghasilkan metadata variabel deployment (`dist/variables.json`) / aturan bagian dan tipe jalur (`dist/config-manifest.json`); mendukung `--out` |
| `db apply` | Keduanya | Menerapkan migrasi dan seed yang tertunda (`--connection`, `--all`, `--dry-run`) |
| `db rollback` / `db redo` | Keduanya | Membatalkan atau membatalkan lalu menerapkan ulang batch migrasi terbaru (memerlukan `--force` pada mode non-interaktif) |
| `db reset` | Keduanya | Menghapus dan membuat ulang tabel terkelola (destruktif; memerlukan `--force` pada mode non-interaktif) |
| `db repair` | Keduanya | Memperbaiki checksum migrasi setelah penyuntingan netral skema yang disengaja (`--dry-run`, `--force`) |
| `db unlock` | Keduanya | Melepaskan kunci migrasi usang (`--force` hanya setelah dipastikan tidak ada proses aktif yang memegangnya) |
| `db sample` | Khusus pengembangan | Memuat seed contoh yang belum dijalankan dan pendaftaran layanan contoh (ditolak di lingkungan deployment) |
| `collections generate` / `collections doctor` | Keduanya | Membuat ulang `database/<connection>/collections/` (`--check`) / mendiagnosis pergeseran skema (`--fix`) |
| `openapi check` | Keduanya | Memvalidasi deklarasi `describeRoute()` rute, skema, dan aturan baca Agen (`--all`, `--json`, `--verbose`) |
| `openapi export` | Keduanya | Mengekspor JSON OpenAPI 3.1 secara lokal tanpa server yang berjalan (`--output`, `--verbose`) |
| `authorization check` | Sumber | Memeriksa deklarasi izin halaman, aksi, dan rekaman secara statis tanpa menjalankan aplikasi (`--dir`, `--json`) |
| `locales check` | Keduanya | Memverifikasi kesesuaian deklarasi sumber daya lokal klien dan server |
| `secrets status` / `secrets rotate` | Keduanya | Memeriksa status keyring / merotasi nilai terenkripsi (`--dry-run`, `--batch-size`) |
| `backup capabilities` / `create` / `verify` / `inspect` / `restore` | Keduanya | Memeriksa dukungan cadangan, membuat cadangan `tar.gz` terverifikasi, memverifikasi integritas, memeriksa manifes, atau memulihkan saat berhenti |
| `plugin inspect <name>` | Sumber | Memeriksa entri plugin dan status integrasi tanpa mengubah file (`--json`) |
| `plugin register <name>` | Sumber | Memasang dan mendaftarkan entri Client, Server, dan CLI milik plugin (`--dry-run`) |
| `plugin unregister <name>` | Sumber | Membatalkan pendaftaran plugin sambil mempertahankannya di `devDependencies` (`--dry-run`); tidak menghapus data bisnis |
| `plugin remove <name>` | Sumber | Membatalkan pendaftaran dan mencopot pemasangan plugin beserta Skills tersinkronisasinya (`--dry-run`) |
| `plugin update [name]` | Sumber | Memperbarui plugin tertentu (atau seluruh plugin terdaftar) dan menyinkronkan Skills (`--dry-run`) |
| `plugin eject` | Sumber | Mengambil alih halaman atau rute API plugin yang dapat di-eject (`--list`, `<package> <unit...>`, `--remove`, `--status`, `--merged`, `--check`, `--sync`, `--dry-run`) |
| `package remove <package>` | Sumber | Menghapus paket non-plugin NocoBase langsung beserta Skills-nya (`--dry-run`) |
| `skills sync` | Sumber | Menyegarkan `.agents/skills/` dan `.claude/skills/` dari paket yang terpasang (`--dry-run`) |
| `cli link` / `cli build` | Sumber | Menautkan CLI bermerek milik aplikasi sendiri (`nocobase.cli`) secara lokal / mengemas tarball CLI atau runner siap distribusi (`--runner`, `--universal`) |

## Perintah konfigurasi dan penyimpanan runtime

Periksa konfigurasi efektif dan tentukan lapisan mana yang mengendalikan sebuah jalur sebelum menulis perubahan:

```bash
pnpm nocobase config get logging.level --explain --json
pnpm nocobase config list --status customized
pnpm nocobase config set --from-env database.connections.main.password=DB_PASSWORD
pnpm nocobase config set logging.level=debug --target store --dry-run
pnpm nocobase config unset logging.level --target store
pnpm nocobase config status --json
pnpm nocobase config check --no-connect --strict
```

- **`config get <path> --explain`:** Melaporkan nilai efektif, sumber aktif (`defaults`, `deployment`, `store`, `env`, atau `runtime`), kebijakan tulis, `recommendedTarget`, nama store aktif, serta `revisions.file` / `revisions.store` untuk konkurensi optimistik (`--if-revision`).
- **`config set --from-env`:** Membaca secret dari variabel lingkungan yang sudah ada ke `config.yml` atau store tanpa menempatkan secret tersebut di baris perintah (atau gunakan `--from-file` / `--stdin` untuk batch JSON dan `--json-value` untuk array/objek seperti `config.locked`). Memberikan nama variabel lingkungan yang ada ke pengaturan sensitif tanpa `--from-env` akan ditolak kecuali `--literal` disertakan.
- **Pemilihan target (`--target auto | file | store`):** `auto` mengirim jalur tidak terkunci yang dapat ditulis ke penyimpanan runtime aktif (`@nocobase/app-plugin-config`) dan jalur bootstrap/offline ke `config.yml`, lalu gagal dengan `CONFIG_MIXED_TARGET` apabila satu batch mencampur keduanya. Tentukan `--target file` atau `--target store` secara eksplisit di skrip dan CI.
- **Migrasi store:** `config store export --file settings.json` mengekspor nilai biasa di bawah `entries` dan menyegel secret menggunakan `secrets.keys` di bawah `sealed`; `config store import settings.json` memulihkannya dalam satu revisi; `config store clear` menghapus penimpaan tersimpan (termasuk entri yang tidak dapat dibuka segelnya atau sudah usang). Lihat [Referensi konfigurasi](configuration.md).

## Perintah basis data dan koleksi

Perintah basis data menerima `--connection <name>` atau `--all` (saling eksklusif); mengabaikan keduanya memilih koneksi default.

```bash
pnpm nocobase db apply --connection main --dry-run
pnpm nocobase db apply --connection main
pnpm nocobase db redo --dry-run
pnpm nocobase db sample
pnpm nocobase collections generate --check
pnpm nocobase collections doctor
```

- **Pratinjau dengan `--dry-run`:** `db apply`, `db rollback`, `db redo`, `db reset`, dan `db repair` mendukung `--dry-run`, yang tidak mengubah apa pun (bahkan tidak membuat file SQLite yang belum ada) dan mengembalikan `result.plan`.
- **Keamanan non-interaktif (`--force`):** `db reset`, `db rollback`, `db redo`, dan `db repair` menolak berjalan tanpa `--force` di luar terminal interaktif (`error.code: FORCE_REQUIRED`, kode keluar `2`), dan mengembalikan rencana persisnya pada `error.details.plan`. Jangan pernah menambahkan `--force` secara sembarangan pada data penting karena `db reset` menghapus semua tabel terkelola.
- **Penanganan kunci migrasi:** Jika kunci migrasi sedang dipegang, perintah gagal dengan `DATABASE_LOCKED` serta melaporkan `lockedBy`, `heartbeatAt`, dan `expired`. Jalankan `db unlock --force` hanya setelah memastikan tidak ada proses migrasi aktif yang sedang berjalan.
- **Data contoh:** `db sample` memuat seed contoh tertunda (`sample: true`) dan pendaftaran `sampleDataToken` pada lingkungan pengembangan; perintah ini ditolak pada deployment produksi. Lihat [Migrasi dan seed](../app/database/migrations.md).

## Pemeriksaan OpenAPI, otorisasi, dan lokal

```bash
pnpm nocobase openapi check
pnpm nocobase openapi check --all --json
pnpm nocobase openapi export --output openapi.json
pnpm nocobase authorization check --json
pnpm nocobase locales check
```

- **`openapi check` / `openapi export`:** Menyalakan aplikasi secara offline dengan basis data SQLite sementara (menggunakan backend antrean, jobs, dan realtime dalam proses), memvalidasi `describeRoute()` setiap rute aplikasi, skema, resolusi `$ref`, serta kebijakan baca Agen bawaan (`runToken` atau `'x-agent-read-opt-out'`), atau menulis dokumen OpenAPI 3.1 ke stdout/`--output`. Sertakan `--all` untuk turut memeriksa rute plugin dan framework, serta `--verbose` untuk menampilkan log aplikasi di stderr. Samakan `APP_SERVER_PORT` dan `APP_BASE_PATH` saat membandingkan ekspor offline dengan `/api/swagger` pada server yang berjalan.
- **`authorization check`:** Menganalisis kode sumber aplikasi dan plugin secara statis tanpa menyalakan aplikasi untuk mendeteksi permukaan otorisasi tercampur, pengikatan halaman/sumber daya yang hilang, masalah label, dan ketidakkonsistenan pemberian izin. Pemeriksaan runtime dinamis tetap memerlukan pengujian otomatis.
- **`locales check`:** Memverifikasi kesesuaian definisi lokal klien dan server. Lihat [Pengujian dan pemeriksaan](../app/testing.md).

## Plugin, `plugin eject`, paket, dan Skills

```bash
pnpm nocobase plugin inspect users --json
pnpm nocobase plugin register @nocobase/app-plugin-approvals --dry-run
pnpm nocobase plugin unregister approvals
pnpm nocobase plugin remove approvals
pnpm nocobase plugin update
pnpm nocobase plugin eject --list users
pnpm nocobase plugin eject users <unit...> --dry-run
pnpm nocobase plugin eject --check
pnpm nocobase skills sync --dry-run
```

- Plugin opsional yang terpasang bawaan berada di `devDependencies` dan menyediakan Agent Skills; `plugin register` memindahkannya ke pendaftaran aktif, `plugin unregister` menonaktifkannya sambil mempertahankan file pengembangan dan Skills, sedangkan `plugin remove` mencopot pemasangan paket dan membersihkan Skills tersinkronisasi.
- **`plugin eject`:** Menerima nama singkat plugin (seperti `users`) dan tidak pernah mengeksekusi kode plugin. Mode yang didukung mencakup `--list`, `<package> <unit...>`, `--remove`, `--status`, `--merged`, `--check`, dan `--sync`, seluruhnya dapat dipratinjau dengan `--dry-run`. File hasil eject ditempatkan di bawah `client/overrides/` dan `server/overrides/` disertai registri `index.ts` yang dibuat otomatis. Lihat [Manajemen plugin](../plugins/delivery/build-and-publish.md) dan [Kustomisasi sumber](../plugins/delivery/source-customization.md).
- **`skills sync`:** Membuat ulang `.agents/skills/` (dan `.claude/skills/`) dari paket serta plugin NocoBase yang terpasang. Jangan pernah mengedit salinan hasil sinkronisasi secara langsung; edit sumber Skills di dalam paket lalu sinkronkan ulang. Lihat [Plugin Skills](../plugins/delivery/plugin-skills.md).

## Pembuat kerangka plugin (`@nocobase/create-plugin`)

Jalankan dari direktori root aplikasi yang sudah ada untuk membuat kerangka plugin lokal di bawah `packages/app-plugin-<name>/` dan menghubungkannya ke workspace pnpm (sertakan minimal satu `--with` atau `--empty`; keduanya tidak dapat digabungkan):

```bash
pnpm create @nocobase/plugin@beta <name> (--with <capability>... | --empty) [options]
```

| Opsi | Kegunaan |
| --- | --- |
| `--with <capability>` | Pemilih kapabilitas yang dapat diulang (`all` memilih seluruh 12 kapabilitas): `database`, `server.service-providers`, `server.routes`, `server.jobs`, `server.locales`, `client.routes`, `client.components`, `client.service-providers`, `client.react-providers`, `client.locales`, `cli`, `skills` |
| `--empty` | Hanya menghasilkan fondasi paket tanpa titik masuk runtime |
| `--dir <directory>` | Menargetkan direktori Aplikasi secara eksplisit (default direktori kerja saat ini) |
| `--display-name <name>` / `--description <text>` | Mengatur nama tampilan paket yang mudah dibaca manusia dan deskripsinya |
| `--no-install` | Menulis perubahan plugin dan root workspace tanpa menjalankan `pnpm install` |
| `--dry-run` / `--json` | Memvalidasi dan mempratinjau tanpa menulis, atau mengeluarkan amplop JSON standar (percabangan pada `error.code`) |

Nama singkat (seperti `audit-log`) secara default menjadi `@nocobase/app-plugin-audit-log`; berikan nama berlingkup penuh (seperti `@my-company/app-plugin-audit-log`) untuk mempertahankan lingkup organisasi Anda. Lihat [Struktur plugin](../plugins/start/plugin-structure.md) untuk pemetaan direktori dan entri tiap kapabilitas.

## Pembuat kerangka portal (`@nocobase/create-portal`)

Jalankan dari direktori root Aplikasi Enterprise tempat `@nocobase/app-plugin-multi-portal` sudah terpasang dan terdaftar pada Client maupun Server untuk membuat kerangka portal lokal di bawah `packages/app-portal-<name>/`, memasang dependensi, serta mendaftarkan entri Client dan Server-nya:

```bash
pnpm create @nocobase/portal@beta <name> [options]
```

| Opsi | Kegunaan |
| --- | --- |
| `--dir <directory>` | Menargetkan direktori Aplikasi secara eksplisit (default direktori kerja saat ini) |
| `--template minimal` | Templat portal (saat ini hanya mendukung `minimal`) |
| `--title <locale=text>` | Judul portal terlokalisasi, dapat diulang (teks polos default ke `en-US`; gunakan `en-US=A=B` jika teks bahasa Inggris mengandung `=`) |
| `--description <locale=text>` | Deskripsi portal terlokalisasi, dapat diulang (boleh kosong) |
| `--key <key>` | Segmen URL kustom untuk `/portals/<key>` dan `/api/portals/<key>` (default nama paket singkat tanpa `app-portal-`; jaga tetap stabil setelah diterbitkan) |
| `--icon <name>` | Nama ikon bawaan yang didukung (12 ikon didukung; default `LayoutGrid`) |
| `--tone <n>` | Nada warna grafik bilangan bulat dari `1` hingga `5` (default `1`) |
| `--no-install` | Hanya menulis file dan mencetak perintah lanjutan `pnpm install` serta `plugin register` |
| `--dry-run` / `--json` | Memvalidasi dan mempratinjau rencana beserta `result.nocobase` tanpa menulis, atau mengeluarkan JSON yang dapat dibaca mesin |

Portal yang baru dihasilkan berstatus belum terpasang; pasang dan aktifkan di bawah **System settings › Portals** setelah inisialisasi basis data. Lihat [Menulis portal pertama Anda](../portal/start/first-portal.md) dan [Struktur portal](../portal/start/portal-structure.md).

## Perintah aplikasi dan CLI bisnis bermerek

- **Perintah aplikasi (topik `app`):** File di bawah `cli/commands/` dipetakan langsung ke `pnpm nocobase app ...` (misalnya, `cli/commands/orders/sync.ts` → `pnpm nocobase app orders sync`). Plugin mendaftarkan perintah di bawah topiknya sendiri (nama paket tanpa scope dan prefiks `app-plugin-`). Lihat [Perintah](../app/cli/app-commands.md) dan [Ekstensi CLI](../plugins/extensions/cli.md).
- **CLI aplikasi bermerek (`nocobase.cli`):** Dikonfigurasi di `package.json` di bawah `nocobase.cli` dan didukung `@nocobase/app-cli-client`, CLI mandiri ini memungkinkan pengguna dan agen coding eksternal masuk melalui otorisasi perangkat browser serta memanggil endpoint yang diterbitkan oleh `GET /api/cli/manifest`. Gunakan `pnpm nocobase cli link` untuk pengujian `pnpm exec <bin>` lokal dan `pnpm nocobase cli build --universal` (atau `--runner`) untuk membangun tarball siap distribusi. Lihat [Klien CLI aplikasi](../app/cli/app-cli.md).

## Keluaran JSON, kode keluar, dan otomatisasi

Berikan `--json` ke perintah mana pun yang mendukungnya (atau atur `NOCOBASE_CONTENT_TYPE=json` untuk satu sesi) guna menerima satu dokumen JSON pada stdout sementara log dan progres dialihkan ke stderr:

```json
{
  "schemaVersion": 1,
  "ok": true,
  "command": "config check",
  "status": "success",
  "result": {},
  "warnings": []
}
```

- **Nilai `status`:** `success`, `success-noop` (pratinjau atau tidak ada yang perlu diubah), `partial-success` (periksa `warnings` dan item tersisa), atau `failure` (periksa `error.code`, `error.suggestions`, dan `error.details`).
- **Kode keluar:** `0` untuk berhasil, `1` untuk kegagalan runtime, `2` untuk penggunaan tidak valid (seperti `INVALID_USAGE`, `FORCE_REQUIRED`, atau `CONFIG_SHADOWED`).
- **Diagnostik:** Atur `NOCOBASE_CLI_DEBUG=1` untuk mencetak detail galat mendasar yang tersensor ke stderr saat memecahkan kegagalan. Periksa `pnpm nocobase commands --json` untuk memastikan perintah mana saja yang mendukung `--json`, `--dry-run`, dan `--force` (perintah passthrough `dev`, `build`, dan `start` tidak mengeluarkan amplop JSON).

## Dokumentasi terkait

- Tulis perintah pemeliharaan kustom aplikasi di bawah `cli/commands/`: [Menulis perintah aplikasi](../app/cli/app-commands.md)
- Ekspos API bisnis sebagai CLI bermerek untuk pengguna akhir: [CLI aplikasi](../app/cli/app-cli.md)
- Sediakan perintah CLI, hook build, dan hook dev dari plugin: [Pengembangan plugin › Ekstensi CLI](../plugins/extensions/cli.md)
- Bagian konfigurasi bawaan, variabel lingkungan, dan kode galat `CONFIG_*`: [Referensi konfigurasi](configuration.md)
