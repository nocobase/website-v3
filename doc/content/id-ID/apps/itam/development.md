---
title: "Ringkasan pengembangan"
description: "Struktur kode sumber NocoITAM, cara mengembangkannya, perintah umum dan dokumen API, serta kapabilitas yang diperolehnya dari fondasi NocoBase 3."
---

NocoITAM adalah aplikasi NocoBase 3 yang utuh: aplikasi ini dihasilkan dari templat aplikasi NocoBase dan memiliki model data, layanan, API, serta halaman tersendiri di atas fondasi tersebut. Seluruh kode sumbernya tersedia di [repositori GitHub](https://github.com/nocobase/NocoITAM), dan Anda dapat mengubahnya secara langsung untuk menambahkan bidang, halaman, laporan, atau kapabilitas agen sesuai kebutuhan bisnis Anda. Untuk mendapatkan kode dan menjalankannya secara lokal, lihat [Memulai](get-started.md#run-from-the-source-code).

**Kapabilitas fondasi yang digunakan NocoITAM**

Kapabilitas umum seperti izin, agen, notifikasi, dan tugas terjadwal berasal dari NocoBase 3; NocoITAM tidak membangunnya ulang. Sebelum mengubah bagian-bagian tersebut, bacalah dokumentasi plugin di baliknya.

| Dari NocoBase 3 | Kegunaan di NocoITAM |
| --- | --- |
| Server aplikasi, lapisan basis data, dan command line | Server, migrasi dan data awal (seed), konfigurasi, build, serta deployment |
| Templat aplikasi dan pustaka komponen UI | Tata letak, rute, tema, halaman masuk, dan komponen yang digunakan di setiap halaman |
| Autentikasi, pengguna, dan API key | Proses masuk, akun tim TI, dan API key pribadi |
| Otorisasi (set izin, aturan akses catatan) | Kedua peran bisnis, izin catatan dan bidang, izin akses halaman, serta halaman pengaturan peran |
| Plugin Agents | Asset Steward, percakapan, skills, layanan model, penggunaan, dan perintah yang disediakan NocoITAM bagi agen |
| Plugin Approvals | Persetujuan pesanan pembelian (PO) dan penghapusan, serta halaman untuk mengelola persetujuan |
| Plugin Notification | Inbox, kanal notifikasi lainnya, dan pengaturan notifikasi |
| Plugin Table settings | Pengaturan kolom, urutan, dan filter bawaan masing-masing pengguna pada daftar utama |
| Pustaka Lifecycle | Status dan transisi untuk perangkat, pesanan pembelian (PO), perbaikan, stock opname, dan penghapusan |
| Tugas terjadwal | Sinkronisasi MDM malam hari, pembaruan status kepegawaian, pemeliharaan harian, dan penyusutan bulanan |
| Plugin File dan i18n | Lampiran, gambar model, dokumen yang dibaca AI, dan 12 bahasa antarmuka |
| Database Explorer | Penelusuran baca-saja terhadap tabel-tabel aplikasi |

**Mengembangkan bersama agen coding**

Kami menyarankan menggunakan agen coding seperti Claude Code atau Codex untuk mengubah kode. `AGENTS.md` di root repositori adalah panduan pengembangan yang ditulis untuk agen tersebut: letak kode, cara menulis migrasi, aturan API dan izin, serta hal yang perlu diperiksa setelah melakukan perubahan. `.agents/rules/itam-*.md` mencatat konvensi internal NocoITAM beserta keputusan yang telah diambil menurut topiknya—seperti perangkat, pembelian, sinkronisasi MDM, Asset Steward, dan izin; indeks di `AGENTS.md` menunjukkan file mana yang perlu dibaca saat mengubah bagian tertentu. `pnpm install` juga menyinkronkan skills pengembangan NocoBase 3 ke dalam `.agents/skills/`.

Saat memberikan tugas kepada agen, cukup nyatakan tujuan bisnisnya, misalnya "Tambahkan bidang warna label aset pada perangkat, lalu tampilkan di daftar dan di halaman detail." Agen akan mengikuti panduan tersebut untuk menemukan apa saja yang perlu diubah.

**Struktur kode**

Kode milik NocoITAM sendiri sebagian besar berada di sini:

```text
client/
  routes.ts                    Rute dan menu untuk seluruh halaman
  pages/itam/                  Halaman: Workbench, To decide, halaman daftar dan detail tiap jenis catatan, laporan, Agents, business guidance, pengaturan
  components/itam/             Komponen NocoITAM: header halaman, tabel data, halaman detail, formulir, kartu AI, dan lainnya
  components/ui/               Komponen dasar shadcn/ui, hanya ditambahkan melalui CLI
  lib/itam/                    Pemanggilan API, metadata bidang, pemformatan, dan lainnya
  layouts/agent-chat.tsx       Panel percakapan Asset Steward dan tombol header
  locales/                     Teks antarmuka, satu file untuk masing-masing dari 12 bahasa
server/
  providers/itam/              Inti bisnis: layanan untuk pengaturan, penomoran, riwayat, data referensi, perangkat, pembelian, sinkronisasi MDM, AI latar belakang, dan lainnya
  providers/itam/collections.ts  Daftar tabel sebagaimana dilihat otorisasi: aksi, bidang, dan bidang biaya
  providers/itam-agents/       Integrasi NocoITAM dengan plugin Agents: alat, aturan, dan skills Asset Steward, serta agen latar belakang
  routes/itam/                 API /api/itam/*; http.ts memuat autentikasi dan penanganan galat bersama
  routes/itam/agent-commands.ts  Perintah itam yang dipanggil agen (/api/assistant/*)
  lifecycles/                  Definisi transisi status perangkat, pesanan pembelian, perbaikan, stock opname, dan penghapusan
approvals/                     Alur persetujuan pesanan pembelian dan penghapusan
ai/skills/                     SKILL.md untuk tujuh skills metode bawaan
database/main/migrations/      Migrasi basis data
database/main/seeds/           Data awal: pengaturan, kategori, model, produk software, lokasi, departemen, perlengkapan onboarding, dan kedua peran
tests/                         Pengujian logika, pengujian komponen, dan pengujian browser
```

Direktori ini mengikuti struktur umum aplikasi NocoBase 3; lihat [Struktur proyek](../../core/developing-apps/project-structure.md). Untuk cara umum membangun halaman, API, izin, dan pengujian, lihat [Ringkasan pengembangan aplikasi](../../core/developing-apps/overview.md).

**Perintah umum**

| Perintah | Fungsi |
| --- | --- |
| `pnpm dev` | Menjalankan server dan klien dengan hot reload; migrasi yang tertunda berjalan saat mulai |
| `pnpm build` | Mem-build ke `dist/` |
| `pnpm start` | Menjalankan hasil build |
| `pnpm test` | Menjalankan pengujian di `tests/` |
| `pnpm typecheck` | Memeriksa tipe untuk klien dan server |
| `pnpm lint` | Menjalankan linter pada kode |
| `pnpm nocobase db apply` | Menjalankan migrasi dan seed yang tertunda tanpa restart |
| `pnpm --silent data:reset --demo` | Untuk pengembangan lokal: menghapus data NocoITAM, menjalankan ulang seed, dan menghasilkan data demo (tanpa membuat akun demo) |
| `pnpm nocobase --help` | Menampilkan seluruh perintah lainnya |

Untuk perubahan sehari-hari, cukup periksa file yang terdampak, misalnya `pnpm exec vitest run tests/logic/devices.test.ts`. `pnpm check` menjalankan seluruh pemeriksaan dan build, cocok dijalankan sebelum rilis.

**Menjalankan pengujian di PostgreSQL atau MySQL**

Secara bawaan, pengujian dijalankan di SQLite. Untuk menjalankan pengujian basis data di server PostgreSQL atau MySQL, atur `NOCOBASE_TEST_DB_DIALECT`:

| Nilai | Koneksi dibaca dari | Setiap pengujian berjalan di |
| --- | --- | --- |
| `postgres` | `PGHOST`, `PGPORT`, `PGUSER`, `PGPASSWORD`, `PGDATABASE` | Skema tersendiri |
| `mysql` | `MYSQL_HOST`, `MYSQL_PORT`, `MYSQL_ADMIN_USER`, `MYSQL_ADMIN_PASSWORD` | Basis data tersendiri |

Sebagai contoh: `NOCOBASE_TEST_DB_DIALECT=postgres pnpm exec vitest run tests/logic/approver-range.test.ts`.

**Dokumen API dan API key**

Setiap API NocoITAM dideklarasikan dalam dokumen API:

- Dokumen OpenAPI: `<app URL>/api/swagger`
- Halaman Swagger interaktif: `<app URL>/api/swagger/docs`, biasanya `http://127.0.0.1:13000/main/api/swagger/docs` pada pengembangan lokal

Permintaan dapat menggunakan sesi yang sudah masuk atau menyertakan header `x-api-key`. Setiap pengguna mengelola key miliknya sendiri di **System settings › API keys**, dan key tersebut memanggil API dengan identitas serta izin milik pembuatnya.

API NocoITAM berada di bawah `/api/itam/`, misalnya `/api/itam/devices`. Jika berhasil, API mengembalikan `{ data }`; jika gagal, API mengembalikan struktur galat standar.
