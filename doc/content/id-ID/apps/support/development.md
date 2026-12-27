---
title: "Ringkasan pengembangan"
description: "Struktur kode sumber NocoSupport, cara mengembangkannya, perintah umum dan dokumen API, serta kapabilitas yang diperoleh dari platform NocoBase 3."
---

NocoSupport adalah aplikasi NocoBase 3 yang utuh: dibuat dari templat aplikasi NocoBase, dan di atas platform tersebut ia memiliki model data, layanan, API, serta halamannya sendiri. Seluruh kode sumbernya tersedia di [repositori GitHub](https://github.com/nocobase/NocoSupport), dan Anda dapat mengubahnya secara langsung untuk menambahkan field, halaman, saluran, atau kapabilitas Agen sesuai kebutuhan bisnis Anda. Untuk mendapatkan kode sumber dan menjalankannya secara lokal, lihat [Mulai](get-started.md#run-from-the-source-code).

**Kapabilitas platform yang digunakan NocoSupport**

Kapabilitas umum seperti izin akses, agen, basis pengetahuan, notifikasi, dan tugas terjadwal semuanya berasal dari NocoBase 3; NocoSupport tidak membangunnya ulang. Sebelum mengubah bagian-bagian ini, baca dokumentasi plugin yang bersangkutan.

| Dari NocoBase 3 | Kegunaannya di NocoSupport |
| --- | --- |
| Server aplikasi, lapisan basis data, dan baris perintah | Server, migrasi dan data awal (seed), konfigurasi, build, dan deployment |
| Templat aplikasi dan pustaka komponen UI | Tata letak, rute, tema, halaman masuk, dan komponen yang dipakai setiap halaman |
| Autentikasi, pengguna, dan kunci API | Masuk akun untuk tim Anda dan pelanggan, akun anggota, serta akun layanan di balik akses API |
| Otorisasi (set izin akses, aturan akses rekaman) | Peran Agent dan Supervisor, izin rekaman dan field, izin halaman, serta halaman pengaturan peran |
| Plugin Agents | Setiap kapabilitas Agen pada tiket, asisten tiket, pustaka skill, layanan model, dan penggunaan |
| Plugin Knowledge | Help center dan ruang internal, serta dokumen eksternal |
| Plugin Mail | Mengirim dan menerima email melalui kotak surat dukungan |
| Plugin Notification | Inbox dan Ticket push |
| Pustaka lifecycle | Status dan transisi status tiket serta tugas |
| Plugin Approvals | Alur persetujuan, rekaman, serta notifikasinya |
| Tugas terjadwal | Pemeriksaan email, pengingat SLA, tiket menunggu pelanggan, sinkronisasi dokumen eksternal, wawasan mingguan |
| Plugin File dan i18n | Lampiran, serta 12 bahasa antarmuka |
| Plugin mode demo | Membuat, mengatur ulang, dan melindungi data situs demo publik dari penulisan |

**Plugin lokal di repositori ini**

`packages/` menyimpan plugin lokal yang disertakan bersama NocoSupport. Plugin-plugin ini hanya menyediakan kapabilitas umum; logika bisnis dukungannya sendiri ditulis di dalam aplikasi:

| Plugin | Fungsinya |
| --- | --- |
| `app-plugin-connections` | Halaman Connections dan bagian yang digunakan bersama oleh setiap koneksi platform |
| `app-plugin-messaging` | Bagian yang digunakan bersama untuk perpesanan dua arah dengan platform chat |
| `app-plugin-slack`, `-discord`, `-teams`, `-feishu`, `-whatsapp`, `-wechat` | Koneksi, perpesanan, dan notifikasi untuk masing-masing platform chat |
| `app-plugin-issue-tracking` | Bagian yang digunakan bersama untuk memantau issue eksternal |
| `app-plugin-github`, `-linear`, `-jira`, `-nocobase-studio` | Koneksi, pembacaan, dan penulisan untuk masing-masing platform issue |

**Mengembangkan dengan agen coding**

Kami menyarankan agar perubahan kode dilakukan oleh agen coding seperti Claude Code atau Codex. `AGENTS.md` di root repositori adalah panduan pengembangan yang ditulis untuk agen coding: lokasi kode, cara menulis migrasi, aturan untuk API dan izin akses, serta pemeriksaan yang harus dijalankan setelah perubahan. `.agents/rules/` mencatat konvensi dan keputusan NocoSupport sendiri berdasarkan topik, seperti penanganan tiket, eksekusi Agen, saluran, issue eksternal, siklus hidup, dan data demo, sementara `AGENTS.md` memuat indeks file mana yang perlu dibaca saat mengubah bagian tertentu. `pnpm install` juga menyinkronkan skill pengembangan NocoBase 3 ke dalam `.agents/skills/`.

Saat memberikan permintaan kepada agen, cukup nyatakan tujuan bisnisnya dengan jelas, misalnya "Tambahkan field 'Versi terdampak' ke tiket, tampilkan di halaman tiket dan daftar tiket, lalu buat pemilahan turut mempertimbangkannya." Agen akan mengikuti panduan tersebut untuk menemukan apa yang perlu diubah.

**Struktur kode**

Kode milik NocoSupport sendiri terutama berada di lokasi berikut:

```text
client/
  routes.ts                    Rute dan menu untuk setiap halaman
  pages/support/               Halaman bisnis: tiket, pelanggan, tugas, persetujuan, saluran, pengetahuan, Insights, Agent, pengaturan
  pages/portal/                Portal pelanggan
  pages/help/                  Help center publik
  components/                  Komponen aplikasi; components/ui/ menyimpan primitif shadcn/ui, hanya ditambahkan melalui CLI
  locales/                     Teks antarmuka, satu file untuk masing-masing dari 12 bahasa
server/
  support/                     Inti bisnis: tiket, SLA, penugasan, saluran, portal, laporan, data demo, dan lainnya
  providers/support*.ts        Layanan beserta siklus hidupnya, dan bagian yang terhubung ke setiap plugin
  providers/support-agents/    Kapabilitas Agen: pemilahan, menemukan masalah yang sama, investigasi, ringkasan, draf, balasan otomatis, terjemahan, Insights, asisten tiket
  routes/support/              Endpoint bisnis di bawah /api; integration.ts adalah API untuk sistem pelanggan
  lifecycles/                  Definisi transisi status untuk tiket dan tugas
approvals/support-request/     Alur persetujuan: field, tahapan, izin akses, dan tindakan setelah keputusan
ai/skills/                     SKILL.md untuk skill bawaan
ai/evals/                      Set evaluasi untuk setiap skill
cli/commands/                  Perintah milik aplikasi: evaluasi dan pemutaran ulang demo
database/main/migrations/      Migrasi basis data
database/main/seeds/           Data awal: status tiket, layanan, peran dan izin akses, dan lainnya
packages/                      Plugin lokal
tests/                         Pengujian logika, pengujian komponen, dan pengujian peramban
```

Direktori-direktori ini mengikuti struktur umum aplikasi NocoBase 3; lihat [Struktur proyek](../../core/developing-apps/project-structure.md). Untuk cara umum membuat halaman, API, izin akses, dan pengujian, lihat [Ringkasan pengembangan aplikasi](../../core/developing-apps/overview.md).

**Perintah umum**

| Perintah | Fungsinya |
| --- | --- |
| `pnpm dev` | Menjalankan server dan klien dengan hot reload; menjalankan migrasi yang tertunda saat mulai |
| `pnpm build` | Membangun hasil kompilasi ke `dist/`; `--tar` juga mengemas tarball untuk deployment |
| `pnpm start` | Menjalankan hasil build |
| `pnpm test` | Menjalankan pengujian di `tests/` |
| `pnpm typecheck` | Memeriksa tipe data klien dan server |
| `pnpm lint` | Menjalankan linter pada kode |
| `pnpm nocobase db apply` | Menjalankan migrasi dan data awal yang tertunda tanpa memulai ulang |
| `pnpm nocobase db sample` | Menambahkan data demo ke sistem yang sudah ada |
| `pnpm nocobase app eval-triage --runs 3` | Menjalankan evaluasi suatu skill (memanggil model sesungguhnya); lihat [Evaluations](evaluations.md) |
| `pnpm nocobase --help` | Menampilkan daftar semua perintah lainnya |

Untuk perubahan sehari-hari, cukup periksa file yang terdampak, misalnya `pnpm exec vitest run tests/server/support-github.test.ts`. `pnpm check` menjalankan seluruh pemeriksaan dan proses build, cocok dilakukan menjelang rilis.

**Menjalankan pengujian pada PostgreSQL atau MySQL**

Secara bawaan, pengujian berjalan pada SQLite, dan pengujian server lulus di ketiga jenis basis data. Untuk menjalankan pengujian basis data pada server PostgreSQL atau MySQL, atur `NOCOBASE_TEST_DB_DIALECT` ke `postgres` atau `mysql`. Koneksi dibaca dari `PGHOST`, `PGPORT`, `PGUSER`, `PGPASSWORD`, dan `PGDATABASE`, atau dari `MYSQL_HOST`, `MYSQL_PORT`, `MYSQL_ADMIN_USER`, dan `MYSQL_ADMIN_PASSWORD`.

**Dokumen API dan kunci API**

Setiap endpoint NocoSupport dideklarasikan dalam dokumen API:

- Dokumen OpenAPI: `<alamat aplikasi>/api/swagger`
- Halaman Swagger interaktif: `<alamat aplikasi>/api/swagger/docs`, biasanya `http://127.0.0.1:13000/main/api/swagger/docs` saat pengembangan lokal

Permintaan dapat menggunakan sesi yang sudah masuk, atau menyertakan `x-api-key` pada header permintaan. Setiap orang mengelola kuncinya sendiri di **System settings › API keys**, dan kunci tersebut memanggil API dengan identitas serta izin akses milik pembuatnya. API untuk sistem pelanggan bersifat terpisah; lihat [Akses API](api.md).

Respons berhasil mengembalikan `{ data }`, dan galat mengembalikan struktur galat yang seragam.
