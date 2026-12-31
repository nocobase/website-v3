---
title: CLI
metaDescription: "Pemasangan dan pendaftaran plugin persetujuan secara manual, batasan CLI aplikasi, perintah rekayasa lokal pnpm nocobase approvals, sinkronisasi versi, konfigurasi config.yml, dan kode kesalahan pengembangan."
---

Referensi pemasangan dan pendaftaran manual plugin persetujuan, batasan operasi CLI aplikasi, perintah rekayasa lokal `pnpm nocobase approvals`, konfigurasi tingkat rendah di `config.yml`, dan kode kesalahan pengembangan.

## Memasang dan mendaftarkan secara manual

Biasanya Anda cukup meminta Coding Agent mengaktifkan plugin tersebut. Untuk mendaftarkan Community secara manual dari direktori root aplikasi:

```bash
pnpm nocobase plugin register approvals
```

Perintah ini mendaftarkan plugin di `server/plugins.ts`, `client/plugins.ts`, dan `cli/plugins.ts` (pendaftaran CLI menyambungkannya ke `pnpm build` agar artefak build menyertakan definisi persetujuan), membuat dan mendaftarkan `server/config/approvals.ts` (menggunakan `defineApprovalsConfig()`), serta menyinkronkan skill persetujuan.

Untuk kemampuan Pro (desainer, Agen online, halaman formulir kustom, penulisan balik basis data eksternal), konfigurasikan akses registri komersial terlebih dahulu (lihat [Upgrade versi](../../../manual/operations/upgrade.md)), lalu daftarkan kedua plugin bersamaan dengan Community di urutan pertama (mengubah konfigurasi ke `defineApprovalsProConfig()`; desainer tidak lagi memerlukan `@codemirror/*` atau `@lezer/highlight`, sehingga aplikasi yang memasangnya hanya untuk desainer dapat menghapusnya):

```bash
pnpm nocobase plugin register approvals approvals-pro
```

Restart aplikasi setelah pendaftaran. `@nocobase/app-plugin-agents` dan `@nocobase/app-plugin-template-print` adalah peer dependency opsional untuk Pro: tidak menyertakan salah satunya tetap membuat fitur Pro lainnya (desainer, persetujuan paralel, sub-alur, delegasi, penanda tangan tambahan, dan pencetakan dokumen standar) berfungsi normal sambil menyembunyikan entri Agen atau menonaktifkan templat cetak Word. Untuk daftar lengkap service token persetujuan yang publik, lihat [Service token](../../reference/service-tokens.md#agen-persetujuan-dan-pengetahuan).

> [!NOTE]
> `@nocobase/app-plugin-approvals` tidak berbagi tabel, rute, atau pengenal global dengan plugin lawas `@nocobase/app-plugin-approval` maupun `@nocobase/app-plugin-task-center`, serta tidak membaca atau memigrasi datanya.

## Batasan operasi CLI Aplikasi

Administrator operasional atau Agen lokal berwenang yang masuk ke [CLI Aplikasi](../cli/app-cli.md) dapat menanyakan dan mengelola persetujuan pada aplikasi yang sedang berjalan melalui `nocobase-app approvals` (jalankan `nocobase-app approvals --help` untuk melihat perintah yang tersedia bagi akun Anda):

- **Menegakkan izin peran**: setiap perintah berjalan sebagai pengguna yang masuk dengan izin yang sama seperti UI admin (`flows/view`, `flows/manage`, `flows/code`, `flows/publish`, `flows/configure`, dan `flows/delete`).
- **Tindakan berisiko tinggi khusus manusia**: mengimpor persetujuan, mengaktifkan versi (`versions enable` juga membuka pengajuan secara bawaan; berikan `--enable-flow=false` untuk mempertahankan status pengajuan saat ini), mengaktifkan atau menonaktifkan persetujuan, menghapus persetujuan atau versi, melihat atau menangani permohonan pengguna lain, pemulihan sub-alur (`subflows retry / reassign / continue`), mengulang sinkronisasi eksternal, dan menjalankan serah terima tugas menolak panggilan Agen online. Agen berwenang dapat mencari peran (`roles list`), fungsi (`functions list`), pengguna (`people list`), file versi tertentu (`versions get --names-only` / `--paths`), atau mempratinjau serah terima (`preview-handover`).
- **Penggunaan operasional umum**: menyalin versi yang sudah digunakan dan menetapkan penangan di lingkungan target Community (`versions copy` + `versions env set`), memeriksa tugas tertunda pribadi (`tasks list --box pending`), memeriksa `retryId` untuk sinkronisasi eksternal yang gagal, serta mengelola sub-alur Pro dengan `approvals subflows options / issues / source / sources / retry / reassign / continue`.

## Perintah rekayasa lokal dan verifikasi build

Jalankan `pnpm nocobase approvals <command>` dari direktori root repositori aplikasi untuk mengelola direktori persetujuan lokal dan basis data aplikasi lokal tanpa masuk atau memeriksa izin persetujuan (tambahkan `--json` untuk output terstruktur: `result` saat berhasil, `error.code` dan `error.details` saat gagal; bundel deployment hanya menyertakan `check`). Perintah Pro memerlukan kedua plugin persetujuan terdaftar di `cli/plugins.ts`.

| Perintah | Edisi | Tempat dijalankan | Kegunaan |
| --- | --- | --- | --- |
| `check [dir]` | Community | Direktori sumber, deployment | Memvalidasi satu atau semua direktori persetujuan tanpa mengimpor (`--offline` memuat ekstensi terdaftar dan kondisi departemen; `--version <no>` memeriksa terhadap pengguna versi tersimpan). Keluar dengan kode 1 jika ada kesalahan |
| `list` / `versions list <key>` | Community | Direktori sumber | Menampilkan daftar persetujuan dan versi di basis data pengembangan lokal tanpa me-restart |
| `import <dir>` / `enable <key>` / `disable <key>` | Community | Direktori sumber | Mengimpor kandidat (termasuk templat Word) atau mengaktifkan/menonaktifkan persetujuan di pengembangan lokal; mendukung `--dry-run` (khusus pengembangan, melewati izin aplikasi) |
| `test [dir]` | Community | Direktori sumber | Menjalankan kasus `tests/` pada basis data SQLite sementara (`--only <id>`, `--tag <tag>`). Keluar dengan kode 1 jika ada yang gagal |
| `build` | Community | Direktori sumber | Memvalidasi semua persetujuan, menyalinnya ke `dist/approvals/`, dan menghasilkan `manifest.json` (berjalan otomatis saat `pnpm build`) |
| `verify <dir>` | Community | Direktori sumber | Memverifikasi bundel deployment yang diekstrak sesuai dengan sumber saat ini dan `manifest.json` |
| `simulate <key> <no>` | Pro | Direktori sumber | Mensimulasikan jalur, penangan, dan event melalui `--file <json>` atau inline `--applicant` / `--values` / `--action-steps` (`--path-only` melewati transaksi hook), tanpa membuat permohonan |
| `diff <key> <no>` | Pro | Direktori sumber | Membandingkan terhadap induk, versi lain (`--against <no>`), atau direktori lokal (`--dir <path>`); `--summary-only` menghilangkan isi file |
| `sync pull` / `sync status` / `sync push` | Pro | Direktori sumber | Menyinkronkan file lokal dengan versi terikat di basis data lokal |

Di CI atau sebelum merilis secara manual, jalankan dari direktori root aplikasi:

```bash
pnpm nocobase approvals check approvals/expense-claim --offline
pnpm nocobase approvals check approvals/expense-claim
pnpm nocobase approvals test approvals/expense-claim
pnpm build
```

Anda dapat menjalankan `sh .agents/skills/nocobase-app-plugin-approvals/scripts/verify-build.sh` pada checkout bersih untuk memastikan bundel yang diekstrak cocok dengan sumbernya.

## Menyinkronkan file lokal dengan sebuah versi

<span class="edition-badge professional" title="Tersedia di edisi Professional dan Enterprise">Professional+</span>

Perintah berikut hanya bekerja pada file repositori lokal dan basis data pengembangan lokal (bukan produksi) serta tidak pernah menulis file pengguna:

| Perintah | Kegunaan |
| --- | --- |
| `pnpm nocobase approvals sync pull <key> --version <no>` | Menarik sebuah versi ke `approvals/<key>/` dan mengikatnya (`--current` memilih versi saat ini, `--dir <path>` menentukan direktori) |
| `pnpm nocobase approvals sync pull <key> --version <no> --bind` | Mengikat tanpa menimpa file lokal yang sudah ada |
| `pnpm nocobase approvals sync status <key>` | Membandingkan perubahan lokal terhadap versi yang terikat |
| `pnpm nocobase approvals sync push <key>` | Menulis file lokal kembali ke kandidat terikat yang belum digunakan sembari mempertahankan pengguna lingkungan |

Jika kedua sisi sama-sama berubah, cadangkan perubahan lokal, tarik versi target ke direktori sementara untuk menggabungkannya, lalu ikat ulang dengan `sync pull --version <no> --bind`. Untuk mengirimkan versi kandidat baru secara terpisah, jalankan `pnpm nocobase approvals import <dir>`.

## Konfigurasi dan variabel lingkungan

Pengaturan runtime tingkat rendah berada di bawah `approvals` pada `config.yml` dan berlaku setelah aplikasi dimulai ulang. Variabel lingkungan menimpa `config.yml`; **variabel `APPROVALS_*` yang disetel tetapi kosong mencegah aplikasi berjalan**. Opsi bertanda Pro di bawah berlaku setelah `@nocobase/app-plugin-approvals-pro` didaftarkan; hilangkan opsi tersebut jika Pro tidak diaktifkan.

| Pengaturan | Edisi | Nilai | Bawaan | Variabel lingkungan | Keterangan |
| --- | --- | --- | --- | --- | --- |
| `dir` | Community | Jalur | `approvals/` (`dist/approvals/` saat di-deploy) | `APPROVALS_DIR` | Jalur direktori persetujuan, diselesaikan relatif terhadap root aplikasi |
| `timeZone` | Community | Zona waktu IANA | Zona waktu server | `APPROVALS_TIME_ZONE` | Zona waktu yang digunakan untuk menghitung bagian tanggal pada nomor dokumen di seluruh persetujuan (misalnya `Asia/Shanghai`) |
| `agentMaxSteps` | Pro | Bilangan bulat positif | `200` | `APPROVALS_AGENT_MAX_STEPS` | Batas maksimum langkah model per giliran untuk sesi persetujuan online baru |
| `env.file` | Pro | Nama | Tidak disetel (membaca `env.json`) | `APPROVALS_ENV_FILE` | Misalnya `prod` membaca `env.prod.json` dan tidak jatuh kembali ke `env.json` jika file tidak ada |
| `ui.packages` | Pro | Daftar nama paket npm | `[]` | `APPROVALS_UI_PACKAGES` (dipisahkan koma) | Paket pihak ketiga tambahan yang diizinkan di halaman formulir kustom (wajib dipasang di `dependencies` aplikasi) |

`approvals.agent` sudah dipensiunkan dan diabaikan; akses pengeditan Agen online sepenuhnya diatur oleh izin alur persetujuan.

## Kode kesalahan pengembangan dan kompilasi

Kode berikut muncul saat penulisan paket persetujuan, pemeriksaan tipe hook, atau kompilasi halaman formulir kustom:

| Kode kesalahan | Arti dan tindakan |
| --- | --- |
| `LOCALE_KEY_MISSING` | Key lokalisasi yang direferensikan tidak ditemukan di lokal bawaan; tambahkan sebelum mengimpor |
| `DRAFT_HAS_ERRORS` / `DRAFT_CHANGED` | Versi memiliki kesalahan validasi dan tidak dapat disimulasikan atau diaktifkan, atau `revision` sudah usang dan harus dimuat ulang |
| `HOOKS_SHAPE`, `HOOKS_METADATA_REQUIRED`, `HOOKS_DUPLICATE_ID`, `HOOKS_WHEN_INVALID` | Jalur hook, ekspor, metadata (`id`/`title`/`description`/`kind`), atau filter `when` tidak valid |
| `HOOKS_TYPE`, `HOOKS_UNKNOWN_FUNCTION`, `HOOKS_FUNCTION_NOT_READONLY`, `HOOKS_DATA_NOT_ALLOWED` | Kesalahan tipe hook, fungsi belum terdaftar di `register()`, fungsi tulis dipanggil dalam hook intersepsi, atau akses tabel persetujuan yang tidak diizinkan |
| `UI_COMPILE`, `UI_IMPORT` | Kesalahan kompilasi halaman formulir kustom atau impor npm yang tidak diizinkan |
| `PARALLEL_INVALID` / `SUBFLOW_INVALID` / `NUMBERING_INVALID` | Kurang dari dua cabang paralel, target/inisiator/pemetaan sub-alur tidak valid, atau format nomor dokumen tidak valid |
| `PEOPLE_NOT_PORTABLE` / `REFERENCE_NOT_FOUND` | Peringatan saat `flow.json` menyebut ID pengguna/departemen secara langsung (utamakan `env` atau peran); atau departemen/peran tidak ditemukan di lingkungan target sehingga memblokir aktivasi |
| `INVALID_PACKAGE` | Paket ZIP persetujuan yang diunggah memiliki struktur atau format yang tidak valid |
