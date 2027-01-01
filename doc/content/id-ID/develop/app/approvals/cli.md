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

- **Diperiksa berdasarkan izin Anda**: setiap perintah berjalan sebagai pengguna yang masuk, dengan izin yang sama seperti UI admin. Agen diperiksa dengan cara yang sama: dengan `documents/view`, misalnya, Agen dapat membaca permohonan yang diajukan orang lain.
- **Perintah yang memerlukan konfirmasi**: perintah bertanda ✓ pada kolom "Konfirmasi" akan bertanya dahulu di komputer Anda, dan memerlukan `--yes` jika dijalankan secara noninteraktif. Agen online tidak dapat menjalankannya: Agen menerima `CONFIRMATION_REQUIRED` meskipun memakai `--yes`, dan manusia harus menyelesaikan tindakan tersebut.
- **Penggunaan operasional umum**: menyalin versi yang sudah digunakan dan menetapkan penangan di lingkungan target Community (`versions copy` + `versions env set`), memeriksa tugas tertunda pribadi (`tasks list --box pending`), memeriksa `retryId` untuk sinkronisasi eksternal yang gagal, serta mengelola sub-alur Pro dengan `approvals subflows options / issues / source / sources / retry / reassign / continue`.

### Perintah jarak jauh

Akses CLI nonaktif secara bawaan; administrator perlu [mengaktifkannya](../../../manual/foundation/cli-and-mcp.md) terlebih dahulu. Semua perintah di bawah diawali dengan `nocobase-app approvals`, dan hanya opsi wajib yang dicantumkan. Jalankan `nocobase-app approvals <perintah> --help` untuk daftar lengkap.

Kolom izin menghilangkan awalan `approvalFlows.`; jika izin dipisahkan dengan `/`, salah satunya sudah cukup. `versions copy` dan perintah yang memerlukan izin kelola, konfigurasi, publikasi, hapus, atau serah terima juga memerlukan izin lihat dari grup yang sama (`flows/view` atau `documents/view`).

| Perintah | Edisi | Izin | Konfirmasi | Kegunaan |
| --- | --- | --- | --- | --- |
| `list` | Community | `flows/view` | | Menampilkan daftar persetujuan |
| `get <key>` | Community | `flows/view` | | Menampilkan ringkasan persetujuan, termasuk `settingsRevision` dan versi saat ini |
| `functions list` | Community | `flows/view` | | Menampilkan fungsi terdaftar yang dapat dipanggil hook |
| `roles list` | Community | `flows/view` | | Menampilkan peran yang dapat dipilih sebagai pemohon atau penangan |
| `people list` | Community | `flows/configure` / `documents/manage` / `documents/handover` | | Mencari orang beserta ID penggunanya |
| `deliveries list <key>` | Community | `flows/view` | | Menampilkan catatan impor dan pengiriman persetujuan |
| `settings update <key> --revision --enabled` | Community | `flows/publish` | ✓ | Membuka atau menutup pengajuan |
| `delete <key>` | Community | `flows/delete` | ✓ | Menghapus persetujuan yang tidak memiliki permohonan |
| `versions list <key>` | Community | `flows/view` | | Menampilkan daftar versi |
| `versions get <key> <no>` | Community | `flows/view` | | Menampilkan orang, item yang belum lengkap, dan file suatu versi |
| `versions copy <key> <no>` | Community | `flows/configure` / `flows/manage` | | Menyalin versi beserta orangnya menjadi kandidat baru |
| `versions env set <key> <no>` | Community | `flows/configure` | | Menetapkan penangan di lingkungan ini |
| `versions enable <key> <no> --revision` | Community | `flows/publish` | ✓ | Menggunakan suatu versi |
| `versions delete <key> <no>` | Community | `flows/delete` | ✓ | Menghapus versi yang belum digunakan |
| `tasks list` | Community | — | | Menampilkan tugas Anda yang tertunda, selesai, dan tembusan |
| `documents list` | Community | `documents/view` | | Menampilkan semua permohonan |
| `documents get <id>` | Community | `documents/view` | | Menampilkan detail permohonan |
| `documents events list <id>` | Community | `documents/view` | | Menampilkan aktivitas permohonan |
| `documents terminate <id> --request-id --reason` | Community | `documents/manage` | ✓ | Menghentikan permohonan |
| `options` | Pro | `flows/view` | | Menampilkan node, tindakan, peran, dan tabel yang tersedia saat merancang |
| `data options` | Pro | `flows/view` | | Menampilkan koneksi, tabel, dan field yang dapat diakses hook |
| `create` | Pro | `flows/manage` | | Membuat persetujuan |
| `import` | Pro | `flows/manage` | ✓ | Mengimpor paket persetujuan sebagai versi kandidat |
| `export <key> --version` | Pro | `flows/view` | | Mengekspor suatu versi sebagai file ZIP |
| `versions create <key>` | Pro | `flows/manage` | | Membuat versi kandidat yang dapat diedit |
| `versions editor <key> <no>` | Pro | `flows/view` | | Menampilkan file, diagnostik, dan pengubah suatu versi |
| `versions edit <key> <no>` | Pro | `flows/manage` | | Mengubah beberapa file dalam suatu versi |
| `versions file get <key> <no> <path>` | Pro | `flows/view` | | Membaca satu file |
| `versions file put <key> <no> <path>` | Pro | `flows/manage` | | Menulis satu file |
| `versions file delete <key> <no> <path> --revision` | Pro | `flows/manage` | | Menghapus satu file |
| `check <key> <no>` | Pro | `flows/view` | | Memeriksa suatu versi |
| `diff <key> <no>` | Pro | `flows/view` | | Membandingkan dua versi |
| `simulate <key> <no>` | Pro | `flows/view` | | Menyimulasikan jalur untuk sekumpulan nilai |
| `test run <key>` | Pro | `flows/manage` | | Menjalankan kasus uji |
| `test get <runId>` | Pro | `flows/view` | | Menampilkan hasil pengujian |
| `test cancel <runId>` | Pro | `flows/manage` | | Membatalkan pengujian |
| `preview-handover` | Pro | `documents/handover` | | Melihat pratinjau tugas yang akan diserahterimakan |
| `handover` | Pro | `documents/handover` | ✓ | Menjalankan serah terima tugas |
| `documents retry-external-sync <id> <effectId>` | Pro | `documents/manage` | ✓ | Mengulang sinkronisasi eksternal yang gagal |
| `subflows options` | Pro | `flows/view` | | Menampilkan persetujuan yang dapat menjadi sub-alur beserta field-nya |
| `subflows issues` | Pro | `documents/view` | | Menampilkan masalah sub-alur yang perlu ditangani |
| `subflows source <id>` | Pro | `documents/view` | | Menampilkan asal permohonan sub-alur |
| `subflows sources --document-ids` | Pro | `documents/view` | | Menampilkan asal beberapa permohonan sub-alur yang menunggu Anda ajukan |
| `subflows retry <nodeRunId> --attempt` | Pro | `documents/manage` | ✓ | Mengulang langkah sub-alur yang gagal |
| `subflows reassign <nodeRunId> --attempt --initiator-id` | Pro | `documents/manage` | ✓ | Mengganti pemohon sub-alur |
| `subflows continue <nodeRunId> --attempt` | Pro | `documents/manage` | ✓ | Melanjutkan tanpa menyimpan hasil |

Catatan penggunaan:

- **`settings update`**: buka atau tutup pengajuan dengan `--enabled=true` atau `--enabled=false`. Isi `--revision` dengan `settingsRevision` yang dikembalikan oleh `approvals get <key>`. Jika pengaturan telah diubah orang lain, Anda menerima `SETTINGS_CHANGED`; baca ulang lalu coba lagi.
- **`versions enable`**: secara bawaan juga membuka pengajuan; berikan `--enable-flow=false` untuk mempertahankan status saat ini.
- **`test run`**: secara bawaan langsung memberikan respons sementara pengujian berlanjut di latar belakang. Berikan `--wait-ms <milidetik>` (maksimal 6000) untuk menunggu hasilnya; jika belum selesai, gunakan `test get <runId>`.
- **`diff`**: dengan `--summary-only`, setiap file hanya menampilkan jalur dan jenis perubahan, tanpa isi.
- **`versions get`**: `--names-only` hanya menampilkan jalur file; `--paths` memilih file yang akan dibaca.
- **`check`**: mengembalikan `valid`, `errors` (jumlah kesalahan), `warnings` (jumlah peringatan), dan `problems` (rincian). Perintah tetap berhasil meskipun menemukan kesalahan, jadi periksa `valid` dalam skrip.
- **File kode**: mengimpor atau mengubah kode seperti hook dan halaman formulir kustom juga memerlukan `flows/code`; mengubah versi yang sedang digunakan juga memerlukan `flows/publish`.
- **Cakupan penggunaan**: `tasks list` memerlukan login pribadi atau kunci API pribadi; `export` mengunduh file sehingga tidak dapat digunakan Agen online.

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
