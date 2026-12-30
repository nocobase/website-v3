---
title: Mengembangkan aplikasi tenant
metaDescription: "Bangun dan kemas aplikasi tenant NocoBase Enterprise untuk Multi-tenant Platform: aktifkan kapabilitas tenant, pisahkan modul jual dengan Multi-portal, ikuti aturan path dan migrasi, serta jalankan pemeriksaan pra-rilis."
minimumEdition: enterprise
---

Aplikasi tenant adalah aplikasi NocoBase 3 Enterprise standar. Anda cukup memelihara satu basis kode, membangun arsip versi yang tidak dapat diubah (`dist.tar.gz`), lalu mengunggahnya ke Multi-tenant Platform untuk menyediakan instans pelanggan yang terisolasi.

## Mengaktifkan kapabilitas aplikasi tenant

Di folder kosong atau ruang kerja aplikasi Enterprise yang sudah ada, minta agen coding Anda membuat kerangka dari templat enterprise `tenant` atau mengaktifkan `tenant` langsung di proyek—langkah ini menghubungkan Platform SSO, sinkronisasi lisensi tenant, dan deklarasi `NOCOBASE_TENANT_ID` sekaligus (perintah CLI manual tersedia di bagian lipatan di bawah halaman ini).

> [!NOTE] Hindari deklarasi NOCOBASE_TENANT_ID ganda
> Kapabilitas `tenant` mendeklarasikan `NOCOBASE_TENANT_ID` secara otomatis—hapus deklarasi manual sebelumnya agar proses startup tidak gagal. Platform memvalidasi deklarasi ini saat unggah dan menolak arsip yang tidak menyertakannya.

Templat Enterprise standar `tenant` mencakup tenant yang **dihosting platform**: sinkronisasi lisensi online, Platform SSO, pemberian lisensi portal secara langsung, dan peningkatan versi. Fitur platform berikut juga bergantung pada dukungan protokol terkait di versi aplikasi. Templat saat ini belum menyertakannya, jadi implementasikan dan verifikasi sebelum menawarkannya kepada pelanggan:

- **Deployment privat**: mengimpor dan memvalidasi lisensi offline
- **Reset kata sandi admin awal**: menerapkan reset kata sandi admin lokal yang dikirim platform
- **Pemecahan masalah hanya-baca**: menerima akses hanya-baca yang diaudit dari staf platform
- **Pengguna aktif 7 hari**: melaporkan jumlahnya saat sinkronisasi lisensi
- **Isolasi keluar untuk tenant uji**: mendeklarasikan `NOCOBASE_TEST_COPY` dan memblokir pesan keluar serta panggilan eksternal saat variabel itu disetel

## Memisahkan modul jual dengan Multi-portal

Untuk menjual modul bisnis per kontrak dan mengaktifkan modul tambahan secara langsung, minta agen coding Anda mengaktifkan [Multi-portal](../multi-portal.md) **setelah** mengaktifkan `tenant`, lalu tambahkan setiap modul sebagai portal (lihat [Multi-portal](../multi-portal.md) untuk cara membuat dan mengembangkan portal). Ikuti tiga aturan rilis untuk Multi-tenant Platform berikut:

- **Tidak terpasang secara bawaan**: Pertahankan `defaultInstalled: false` pada registrasi server agar platform memasang portal berlisensi secara otomatis; portal yang belum terpasang akan mengembalikan `404` pada `/api/portals/<key>`.
- **Metadata portal, dependensi runtime & kunci stabil**: Deklarasikan `nocobase.portal` pada `package.json` setiap portal dan daftarkan di `dependencies` runtime root agar proses impor otomatis mengisi **Portal catalog**; jangan pernah mengubah `nocobase.portal.key` setelah dipublikasikan.
- **Dependensi antar-portal yang eksplisit**: Deklarasikan `dependencies` ketika satu portal bergantung pada tabel atau layanan milik portal lain.

## Empat aturan pengembangan dan migrasi

Karena satu arsip dijalankan pada banyak instans pelanggan dan basis data yang terisolasi:

- **Netral terhadap path dan origin**: Jangan pernah menulis `/main` atau domain pelanggan secara statis di rute, tautan, panggilan API, atau callback. Gunakan `useApiClient()` (`usePortalApi()` di dalam portal) pada sisi klien, dan susun URL server dari `app.config.get('app.publicOrigin')` serta `app.config.get('app.publicBasePath')`. Jangan pernah menyertakan `config.yml`, `.env`, atau `storage/` ke dalam paket.
- **Pisahkan identitas dari izin & pertahankan pemulihan lokal**: Platform SSO hanya memverifikasi identitas—tetap terapkan pemeriksaan autentikasi dan otorisasi pada setiap endpoint bisnis. Pastikan `<base-path>/login?auth=local` tetap berfungsi untuk pemulihan darurat, dan arahkan proses keluar lokal ke `/login?signedOut=1`.
- **Migrasi yang sudah dirilis tidak boleh diubah**: Jangan pernah menyunting atau mengganti nama berkas migrasi yang sudah dirilis; letakkan perbaikan di migrasi baru dan gunakan pola *expand-and-contract* untuk perubahan kolom yang memecah kompatibilitas. Tempatkan driver basis data yang didukung (PostgreSQL / MySQL) di `dependencies` root, dan hindari referensi lintas skema pada isolasi skema PostgreSQL.
- **Seed idempoten & data demo terisolasi**: Seed reguler hanya menyisipkan data dasar yang esensial tanpa menimpa perubahan pelanggan; tandai seed demo dengan `sample: true` (tenant produksi/yang di-hosting menonaktifkan `APP_SAMPLE_DATA`).

<span id="build-and-pre-release-checks"></span>
## Build dan pemeriksaan pra-rilis

Naikkan `version` di `package.json` sebelum setiap build (versi yang sudah diunggah bersifat tidak dapat diubah), lalu bangun `storage/exports/dist.tar.gz` sesuai OS, arsitektur CPU, dan versi mayor Node.js milik node tujuan. Pastikan tiga pemeriksaan lokal berikut lulus sebelum mengunggah:

1. Pemeriksaan tipe, lint, pengujian, dan pemeriksaan konfigurasi semuanya lulus;
2. Arsip tidak memuat `.env`, `config.yml`, atau `storage/`, dan `dist/variables.json` mendeklarasikan `NOCOBASE_TENANT_ID` (jalankan pemeriksaan arsip portal jika terkonfigurasi; untuk target PostgreSQL, pastikan kapabilitas backup dan pemulihan skema bernilai `true`);
3. Jalankan build dengan `APP_BASE_PATH` selain `/main` untuk memverifikasi rute dan API, serta pastikan migrasi basis data berhasil baik pada basis data kosong maupun pada salinan versi sebelumnya.

Unggah secara manual atau push lewat CI di halaman [Rilis & upgrade](releases.md), lalu validasi SSO nyata dan lisensi portal pada tenant uji.

## Menyesuaikan dan mengemas dengan agen coding

Minta langsung agen coding Anda di dalam ruang kerja aplikasi tenant:

```prompt
Sesuaikan aplikasi enterprise ini untuk Multi-tenant Platform:
- Aktifkan kapabilitas tenant dan pastikan tidak ada deklarasi NOCOBASE_TENANT_ID ganda;
- Aktifkan Multi-portal dan buat kerangka portal Operasional Peralatan dan Suku Cadang dengan defaultInstalled: false;
- Periksa seluruh rute dan callback dari path /main yang ditulis statis dan tandai seed demo dengan sample: true;
- Naikkan versi, bangun dist.tar.gz untuk linux-x64 dan Node.js 24, lalu jalankan pemeriksaan pra-rilis.
```

<details>
<summary>Referensi CLI manual (klik untuk membuka)</summary>

Saat bekerja tanpa agen coding atau menyiapkan pipeline CI:

1. **Membuat atau mengaktifkan kapabilitas `tenant`**:
   ```bash
   # Proyek baru
   pnpm create @nocobase/app@beta my-tenant-app --template tenant --template-tag beta
   cd my-tenant-app && pnpm nocobase config init --dialect sqlite && pnpm nocobase config check

   # Aplikasi Enterprise yang sudah ada
   pnpm app:enable tenant && pnpm app:enable tenant --apply
   pnpm install && pnpm nocobase config init --dialect sqlite && pnpm nocobase config check
   ```

   `--dialect` memilih database target dan memindahkan driver-nya ke `dependencies` root agar ikut dikemas dalam arsip. Contoh ini menggunakan `sqlite`; ganti dengan `postgres`, `mysql`, atau database lain sesuai kebutuhan. Tanpa opsi ini, skrip dan CI berhenti dengan `DIALECT_REQUIRED`. Untuk database selain SQLite, isi `database.connections.main` di `config.yml` sebelum menjalankan `config check`. Jika aplikasi yang ada sudah memiliki `config.yml`, masukkan database yang sedang digunakan.

2. **Mengaktifkan Multi-portal dan membuat kerangka portal**:
   ```bash
   pnpm app:enable multi-portal && pnpm app:enable multi-portal --apply
   pnpm install
   pnpm create @nocobase/portal@beta inventory \
     --title 'en-US=Spare Parts' --title 'zh-CN=备件库存' --icon Warehouse
   ```
3. **Membangun arsip dan menjalankan pemeriksaan pra-rilis**:
   ```bash
   pnpm typecheck && pnpm lint && pnpm test && pnpm nocobase config check --no-connect
   pnpm build --target linux-x64 --node-version 24 --tar
   pnpm check:portal-archive storage/exports/dist.tar.gz   # jika dikonfigurasi di repo Anda
   node dist/cli/index.js backup capabilities --json      # verifikasi schemaBackup/schemaRestore untuk PostgreSQL
   ```

</details>
