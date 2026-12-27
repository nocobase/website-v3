---
title: "Ringkasan pengembangan"
description: "Struktur kode sumber NocoCRM, cara mengembangkannya, perintah umum dan dokumen API, serta kapabilitas yang diperoleh dari fondasi NocoBase 3."
---

NocoCRM adalah aplikasi NocoBase 3 yang utuh: dibuat dari templat aplikasi NocoBase serta memiliki model data, layanan, API, dan halaman sendiri di atas fondasi tersebut. Seluruh kode sumbernya tersedia di [repositori GitHub](https://github.com/nocobase/NocoCRM), dan Anda dapat mengubahnya langsung untuk menambahkan field, halaman, laporan, atau kapabilitas agen sesuai kebutuhan bisnis Anda.

Bagian ini ditujukan bagi pengembang. Untuk mendapatkan kode sumber dan menjalankannya secara lokal, lihat [Mulai](get-started.md#run-from-the-source-code).

## Kapabilitas fondasi yang digunakan NocoCRM

Kapabilitas umum seperti izin akses, agen, email, notifikasi, dan tugas terjadwal berasal dari NocoBase 3; NocoCRM tidak membangunnya ulang. Sebelum mengubah salah satu bagian ini, baca dokumentasi plugin yang mendasarinya.

| Dari NocoBase 3 | Kegunaannya di NocoCRM |
| --- | --- |
| Server aplikasi, lapisan basis data, dan baris perintah | Server, migrasi dan data awal (seed), konfigurasi, build, dan deployment |
| Templat aplikasi dan pustaka komponen UI | Tata letak, rute, tema, halaman masuk, dan komponen yang dipakai setiap halaman |
| Autentikasi, pengguna, dan kunci API | Masuk akun, akun pengguna, dan kunci API pribadi |
| Otorisasi (set izin akses, aturan akses rekaman) | Tiga peran, hal yang dapat dilihat dan diedit setiap orang pada setiap rekaman, izin halaman, serta halaman pengaturan peran |
| Plugin Agents | Agen, percakapan, skill, layanan model, penggunaan, serta perintah yang diberikan CRM kepada agen |
| Plugin Notification | Kotak masuk, saluran notifikasi lainnya, dan log pengiriman |
| Plugin Approvals | Pengajuan dan penarikan persetujuan peluang, tugas persetujuan beserta notifikasinya, dan halaman Approvals di System settings |
| Tugas terjadwal | Pemeriksaan harian, persiapan tugas, dan pemeriksaan sinyal perusahaan |
| Plugin Mail | Kotak surat setiap anggota: sinkronisasi, membaca, menulis, dan mengirim email |
| Plugin File dan i18n | Lampiran beserta pratinjaunya, serta 12 bahasa antarmuka |
| Database Explorer | Penjelajahan baca-saja untuk tabel aplikasi |

## Mengembangkan dengan agen coding

Kami menyarankan menggunakan agen coding seperti Claude Code atau Codex untuk mengubah kode. `AGENTS.md` di root repositori adalah panduan pengembangan yang ditulis khusus untuk agen coding: lokasi kode, cara menulis migrasi, aturan untuk API dan izin akses, serta hal yang perlu diperiksa setelah melakukan perubahan. `.agents/rules/crm-*.md` mencatat konvensi internal CRM berdasarkan topik, seperti halaman rekaman, persetujuan, agen, dan izin akses; `pnpm install` juga menyinkronkan skill pengembangan NocoBase 3 ke dalam `.agents/skills/`.

Saat memberikan tugas kepada agen, cukup nyatakan tujuan bisnisnya, misalnya "Tambahkan field nomor kontrak ke peluang, lalu tampilkan di daftar dan di halaman detail." Agen akan mengikuti panduan tersebut untuk menemukan semua bagian yang perlu diubah.

## Struktur kode

Kode internal CRM terutama berada di direktori berikut:

```text
client/
  routes.ts                 Rute dan menu untuk semua halaman bisnis
  pages/                    Halaman: ruang kerja, daftar dan detail setiap jenis rekaman, To decide, laporan, Agents, WhatsApp, pengaturan
  components/crm/           Komponen CRM: formulir rekaman, linimasa, kartu AI, impor dan ekspor, grafik laporan, dan lainnya
  components/ui/            Komponen primitif shadcn/ui, hanya ditambahkan melalui CLI
  locales/crm/              Teks antarmuka CRM: index.ts memuat bahasa Inggris dan Mandarin, sedangkan 10 bahasa lainnya masing-masing memiliki file sendiri
server/
  providers/crm/            Inti bisnis CRM: CrmService, definisi field, izin akses, konversi, penggabungan, AI latar belakang, laporan, notifikasi
  providers/crm-agents/     Integrasi CRM dengan plugin Agents: Sales Expert, agen latar belakang, skill, aturan percakapan
  routes/                   API HTTP
  config/                   Konfigurasi plugin
  locales/crm-ai/texts/     Teks yang ditulis AI, satu file untuk masing-masing dari 12 bahasa
approvals/deal/             Alur persetujuan peluang
ai/skills/                  SKILL.md untuk enam skill metode bawaan
database/main/migrations/   Migrasi basis data
database/main/seeds/        Data awal: dua set izin akses penjualan
tests/                      Pengujian logika, pengujian komponen, dan pengujian browser
```

Dua file terpenting:

- `server/providers/crm/schema.ts`: definisi field dari enam objek bisnis. Validasi server, dokumen API, formulir, kolom daftar, impor dan ekspor, serta deskripsi perintah untuk agen semuanya dihasilkan dari file ini; lihat [Model data](data-model.md).
- `server/providers/crm/service.ts`: `CrmService`. Setiap operasi baca dan tulis rekaman melewati layanan ini, yang menangani izin akses rekaman, aturan field, dan field yang dikelola sistem.

Direktori-direktori ini mengikuti struktur umum aplikasi NocoBase 3; lihat [Struktur proyek](../../core/developing-apps/project-structure.md). Untuk cara umum membangun halaman, API, izin akses, dan pengujian, lihat [Ringkasan pengembangan aplikasi](../../core/developing-apps/overview.md).

## Perintah umum

| Perintah | Fungsi |
| --- | --- |
| `pnpm dev` | Menjalankan server dan klien dengan hot reload; migrasi yang tertunda dijalankan saat mulai |
| `pnpm build` | Membangun hasil kompilasi ke `dist/` |
| `pnpm start` | Menjalankan hasil build |
| `pnpm test` | Menjalankan pengujian di `tests/` |
| `pnpm typecheck` | Memeriksa tipe data pada klien dan server |
| `pnpm lint` | Menjalankan linter pada kode |
| `pnpm nocobase db apply` | Menjalankan migrasi dan seed yang tertunda tanpa memulai ulang aplikasi |
| `pnpm nocobase --help` | Menampilkan semua perintah lainnya |

Untuk perubahan sehari-hari, cukup periksa file yang terdampak, misalnya `pnpm exec vitest run tests/logic/crm/records.test.ts`. `pnpm check` menjalankan seluruh pemeriksaan beserta proses build, sehingga cocok digunakan sebelum rilis.

## Menjalankan pengujian pada PostgreSQL atau MySQL

Pengujian secara bawaan berjalan pada SQLite, dan CI repositori juga menjalankannya pada PostgreSQL 16. Untuk menjalankan pengujian basis data pada server PostgreSQL atau MySQL, atur `NOCOBASE_TEST_DB_DIALECT`:

| Nilai | Koneksi dibaca dari | Setiap pengujian berjalan di |
| --- | --- | --- |
| `postgres` | `PGHOST`, `PGPORT`, `PGUSER`, `PGPASSWORD`, `PGDATABASE` | Skema tersendiri |
| `mysql` | `MYSQL_HOST`, `MYSQL_PORT`, `MYSQL_ADMIN_USER`, `MYSQL_ADMIN_PASSWORD` | Basis data tersendiri |

Sebagai contoh: `NOCOBASE_TEST_DB_DIALECT=postgres pnpm exec vitest run tests/logic/crm/records.test.ts`.

## Dokumen API dan kunci API

Setiap API CRM dideklarasikan di dalam dokumen API, dan hal ini diverifikasi oleh pengujian:

- Dokumen OpenAPI: `<app URL>/api/swagger`
- Halaman Swagger interaktif: `<app URL>/api/swagger/docs`, biasanya `http://127.0.0.1:13000/main/api/swagger/docs` saat pengembangan lokal

Permintaan dapat menggunakan sesi yang sudah masuk atau menyertakan header `x-api-key`. Administrator mengelola kunci di **System settings › API keys**, dan setiap anggota juga dapat membuat kunci sendiri di pengaturan pribadi. Kunci API memanggil API dengan identitas dan izin akses milik pembuatnya.

API CRM berada langsung di bawah `/api`, misalnya `/api/leads` dan `/api/opportunities`. Jika berhasil, API mengembalikan `{ data }`, dan endpoint daftar juga menyertakan `meta`; jika gagal, API mengembalikan struktur galat standar.
