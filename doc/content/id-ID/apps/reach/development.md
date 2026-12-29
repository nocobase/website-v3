---
title: Pengembangan
description: Susunan kode sumber NocoReach, model data, perintah umum, tempat yang biasa dikustomisasi, dan dokumen API-nya.
---

NocoReach adalah aplikasi NocoBase 3 yang lengkap, dengan tabel, layanan, API, dan halamannya sendiri di atas template aplikasi. Seluruh kode sumbernya ada di [repositori GitHub](https://github.com/nocobase/NocoReach), dan Anda dapat menambahkan sumber data, halaman, aturan, dan laporan.

Kami menyarankan agar perubahan kode dikerjakan oleh agen coding seperti Claude Code atau Codex. `AGENTS.md` di root repositori memuat konvensi pengembangan, dan `pnpm install` juga menyinkronkan skill pengembangan NocoBase 3 ke `.agents/skills/`. Untuk mendapatkan kode dan menjalankannya secara lokal, lihat [Mulai](get-started.md#run-from-the-source-code).

## Struktur kode

Kode milik NocoReach sendiri terutama ada di tempat berikut:

```text
client/
  nocoreach-routes.ts          Rute dan menu halaman bisnis
  pages/                       Halaman bisnis: wawasan, peluang, tugas, halaman data, dan pengaturan
server/
  nocoreach/                   Inti bisnis: sumber data, analisis harian, kata kunci, eksekusi tugas, dan penerbitan
  nocoreach/demo-data/         Data demo
  providers/                   Menghubungkan layanan bisnis ke NocoBase
  routes/                      API HTTP
  access/                      Peran, kemampuan, undangan, dan kunci API
shared/                        Kode yang dipakai bersama oleh klien dan server
  playbook-catalog.ts          Panduan kerja bawaan
  analysis-rule-categories.ts  Kategori aturan analisis
  event-taxonomy.ts            Cara peristiwa GA4 dikelompokkan ke dalam tingkat
  i18n/                        Terjemahan antarmuka dan teks AI
database/main/migrations/      Migrasi database
collectors/                    Pengumpul untuk Bilibili dan Xiaohongshu
tests/                         Pengujian
```

Direktori lainnya mengikuti struktur umum aplikasi NocoBase 3; lihat [Struktur proyek](../../develop/app/start/project-structure.md).

## Model data

Tabel bisnis diawali `nr` di kode dan `nr_` di database. Yang utama:

| Tabel | Isinya |
| --- | --- |
| `nrTasks` | Tugas |
| `nrSnapshots` | Data yang disinkronkan dari setiap sumber data, dan hasil analisis |
| `nrSyncJobs`, `nrSyncPartitions` | Pekerjaan sinkronisasi dan kemajuannya |
| `nrKeywordRuns`, `nrKeywordCandidates` | Riset kata kunci dan hasilnya |
| `nrPageDays` | Data trafik dan pencarian setiap halaman per hari |
| `nrProjectMembers`, `nrMemberInvitations` | Anggota proyek dan undangan |
| `nrVariables` | Pengaturan dan kredensial terenkripsi |

Untuk mengubah tabel, tambahkan migrasi dan biarkan yang sudah dipublikasikan apa adanya; lihat [Migrasi database](../../develop/app/database/migrations.md). Data dalam tabel ini memiliki struktur dan validasinya sendiri, jadi tulislah melalui layanan atau API, bukan langsung ke database.

## Perintah umum

| Perintah | Fungsinya |
| --- | --- |
| `pnpm dev` | Menjalankan server dan klien dengan hot reload; migrasi yang tertunda dijalankan saat start |
| `pnpm build` | Build ke `dist/` |
| `pnpm start` | Menjalankan hasil build |
| `pnpm test` | Menjalankan pengujian di `tests/` |
| `pnpm typecheck` | Memeriksa tipe klien dan server |
| `pnpm lint` | Memeriksa kode dengan linter |
| `pnpm check` | Menjalankan semua pemeriksaan, pengujian, dan build; cocok sebelum rilis |
| `pnpm nocobase db apply` | Menjalankan migrasi dan seed yang tertunda tanpa menjalankan aplikasi |

Untuk perubahan sehari-hari, jalankan pengujian terkait saja, misalnya `pnpm exec vitest related --run server/nocoreach/signals.ts`.

## Kustomisasi umum

Banyak penyesuaian tidak memerlukan kode: [aturan analisis](daily-analysis.md), [panduan kerja](playbooks.md), [skill](skills.md), [pengetahuan proyek](project-knowledge.md), [peran](members-and-keys.md#custom-roles), dan [tujuan penerbitan](publishing-targets.md) semuanya diubah di antarmuka.

Jika memang perlu mengubah kode, mulailah dari sini:

| Untuk | Mulai dari |
| --- | --- |
| Menambah halaman | Buat di `client/pages/` dan deklarasikan rute serta menunya di `client/nocoreach-routes.ts`; lihat [Halaman dan menu](../../develop/app/client/pages-and-menus.md) |
| Menambah sumber data | Ikuti `*-source.ts` yang ada di `server/nocoreach/`, seperti `hackernews-source.ts` |
| Menambah aturan analisis bawaan | Kode sinyal di `server/nocoreach/`, dan `shared/analysis-rule-categories.ts` |
| Mengubah panduan kerja bawaan | `shared/playbook-catalog.ts` |
| Mengubah cara peristiwa dikelompokkan ke dalam tingkat | `shared/event-taxonomy.ts` |
| Menambah API | `server/routes/`, dengan memeriksa sendiri status masuk dan izin; lihat [Rute](../../develop/app/server/routes.md) dan [Otorisasi](../../develop/app/server/authorization.md) |
| Mengubah teks antarmuka | `shared/i18n/`; lihat [Internasionalisasi](../../develop/app/client/i18n.md) |

Untuk konvensi lainnya, lihat [`docs/DEVELOPMENT.md`](https://github.com/nocobase/NocoReach/blob/main/docs/DEVELOPMENT.md) di repositori.

## Dokumen API

Setelah masuk, Anda dapat membaca dokumen API di dalam aplikasi:

- Dokumen OpenAPI: `<URL aplikasi>/api/swagger`
- Halaman Swagger interaktif: `<URL aplikasi>/api/swagger/docs`, biasanya `http://127.0.0.1:13000/main/api/swagger/docs` pada pengembangan lokal

API bisnis ada di `/api/nocoreach/<resource>/<action>`. Permintaan menggunakan sesi yang sudah masuk atau menyertakan header `x-api-key`; lihat [Kunci pribadi dan organisasi](members-and-keys.md#personal-and-organization-keys).
