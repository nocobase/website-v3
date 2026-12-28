---
title: Konfigurasi aplikasi
metaDescription: "Pelajari parameter deployment NocoBase 3 yang wajib diatur di config.yml atau variabel lingkungan, pengaturan harian yang dapat diedit langsung di System settings, serta cara menggunakan kunci operasional, perintah CLI umum, dan rotasi kunci utama secrets.keys."
---

NocoBase 3 mengaktifkan penyimpanan konfigurasi basis data secara default (`config.store.type: database`). Saat melakukan deployment atau menyesuaikan infrastruktur dasar, Anda hanya perlu mengatur parameter startup dan infrastruktur penting di `config.yml` (atau variabel lingkungan) pada direktori deployment. Pengaturan operasional sehari-hari (tampilan, metode masuk, notifikasi, email, dan lainnya) dapat **diedit langsung di System settings pada UI** tanpa menyentuh berkas konfigurasi.

## Pengaturan yang wajib dikonfigurasi di `config.yml` (atau variabel lingkungan)

Pengaturan di bawah ini harus siap sebelum aplikasi dijalankan atau termasuk bagian dari infrastruktur dasar. Pengaturan ini tidak dapat diubah dari UI admin; tuliskan di `config.yml` (atau suntikkan melalui variabel lingkungan) lalu **restart aplikasi** agar perubahan berlaku.

### 1. Wajib diisi untuk peluncuran produksi pertama

| Pengaturan | Kegunaan | Variabel lingkungan |
| --- | --- | --- |
| `server` | Alamat bind HTTP (`host`, default `127.0.0.1`) dan port (`port`, default `13000`) | `APP_SERVER_HOST`, `APP_SERVER_PORT` |
| `app.publicOrigin` | Skema, host, dan port yang diakses browser (**tanpa path mount seperti `/main`**), digunakan untuk callback autentikasi dan pemeriksaan origin; ketidakcocokan mengembalikan `403 INVALID_ORIGIN` saat masuk | `APP_PUBLIC_ORIGIN` (gunakan `APP_BASE_PATH` untuk path mount) |
| `database` | Koneksi dan dialek basis data default (SQLite, PostgreSQL, MySQL, SQL Server, Oracle) | `DB_DIALECT`, `DB_HOST`, `DB_PORT`, `DB_DATABASE`, `DB_USERNAME`, `DB_PASSWORD`, `DB_SSL` |
| `secrets.keys` | Daftar kunci enkripsi utama berversi (kunci aktif di urutan pertama), digunakan untuk menurunkan kunci sesi masuk dan menyegel kredensial tersimpan | `SECRETS_KEYS` |
| `users.initialAdmin` | Akun administrator awal yang dibuat saat pertama kali dijalankan ketika tabel pengguna masih kosong (mengeditnya kemudian tidak mereset akun yang sudah ada) | `INITIAL_ADMIN_USERNAME`, `INITIAL_ADMIN_EMAIL`, `INITIAL_ADMIN_PASSWORD` |

Cuplikan inti `config.yml` produksi minimal yang umum terlihat seperti berikut (suntikkan kata sandi melalui variabel lingkungan alih-alih menyimpannya dalam teks biasa):

```yaml
server:
  host: 127.0.0.1
  port: 13000

app:
  publicOrigin: https://apps.example.com

database:
  default: main
  connections:
    main:
      dialect: postgres
      host: 127.0.0.1
      port: 5432
      database: nocobase
      username: nocobase
      # Suntikkan kata sandi melalui variabel lingkungan DB_PASSWORD

secrets:
  keys:
    - version: 1
      key: "<kunci heksadesimal 64 karakter yang dibuat dengan openssl rand -hex 32>"

users:
  initialAdmin:
    username: nocobase
    email: admin@example.com
    # Suntikkan kata sandi awal melalui variabel lingkungan INITIAL_ADMIN_PASSWORD
```

> [!CAUTION] Bedakan sintaks `secrets.keys` antara YAML dan variabel lingkungan
> Di `config.yml`, `secrets.keys` harus ditulis sebagai array objek (`- version` / `key`) seperti di atas, bukan string `version:key`. Hanya variabel lingkungan `SECRETS_KEYS` yang menggunakan pasangan `version:key` yang dipisahkan koma (misalnya `SECRETS_KEYS=2:<kunci-baru>,1:<kunci-lama>`).

### 2. Konfigurasi infrastruktur opsional

Deployment satu node langsung berfungsi dengan nilai default. Tambahkan bagian berikut di `config.yml` sesuai kebutuhan produksi:

| Bagian | Kapan perlu dikonfigurasi | Catatan |
| --- | --- | --- |
| `drive` | Menyimpan lampiran di S3 atau Alibaba Cloud OSS | Menggunakan disk lokal `storage/` secara default; halaman admin [Penyimpanan berkas](../foundation/file-storage.md) menyediakan inspeksi baca-saja dan uji konektivitas, sedangkan definisi disk diedit di `config.yml` |
| `logging` | Menyesuaikan masa simpan berkas log, ukuran berkas maksimum, atau format konsol | `logging.level` dapat diubah secara langsung lewat CLI; rotasi berkas dan format keluaran memerlukan pengeditan `config.yml` serta restart |
| `api` | Menerapkan batas ukuran body permintaan global, timeout, atau rate limit API | Mengatur `bodyLimit`, `timeout`, dan `rateLimit` (variabel lingkungan `API_BODY_LIMIT`, `API_TIMEOUT`) |
| `audit.transports` | Mengaktifkan pengumpulan event audit | Nonaktif secara default; konfigurasikan berkas `.jsonl` lokal (`driver: file`) atau penyimpanan audit basis data Enterprise (`driver: database`, lihat [Log audit](../foundation/audit-logs.md)) |
| **Backend klaster bersama** | Menjalankan deployment ketersediaan tinggi multi-instans | Mencakup penetapan `snowflake.workerId` per node serta backend bersama Redis / RabbitMQ Enterprise (`caching`, `concurrency`, `jobs`, `queue`, `realtime`, `messageBroker`); lihat [Deployment klaster](cluster/overview.md) |

## Inisialisasi dan pengeditan `config.yml`

Membuat dan menginisialisasi aplikasi akan menghasilkan `config.yml` bersama template rujukan beranotasi `config.example.yml` di direktori root. Jika direktori deployment belum memiliki berkas konfigurasi, jalankan wizard inisialisasi:

```bash
# Pilih dialek basis data secara interaktif, uji konektivitas, dan buat kunci utama secrets.keys pertama
pnpm nocobase config init

# Lingkungan non-interaktif (kontainer atau skrip): tentukan dialek secara langsung
pnpm nocobase config init --dialect sqlite
pnpm nocobase config init --dialect postgres
```

Ingat empat aturan berikut saat mengelola berkas konfigurasi:

- **Jangan pernah commit `config.yml` atau `.env` ke Git**: keduanya biasanya berisi kata sandi basis data dan kunci utama. Simpan hanya di direktori deployment masing-masing lingkungan dan commit hanya `config.example.yml`.
- **YAML tidak mengekspansi `${VAR}`**: menulis `${DB_PASSWORD}` di `config.yml` dibaca sebagai string literal (`config check` menampilkan peringatan). Untuk menyuntikkan nilai dari lingkungan, letakkan di `.env` / `.env.local` pada direktori deployment atau teruskan variabel lingkungan proses secara langsung (dimuat dengan urutan `.env < .env.local < variabel lingkungan proses`; `.env` mendukung ekspansi `$VAR` / `${VAR}`).
- **Path berkas kustom didukung**: atur `APP_CONFIG_FILE` untuk memuat berkas konfigurasi dari path lain (path relatif dihitung dari direktori root deployment). Jika tidak diatur, NocoBase memeriksa `config.yml`, `config.yaml`, `config.toml`, dan `config.json` secara berurutan. Pada penyiapan kontainer minimal atau PaaS, Anda dapat meniadakan `config.yml` sepenuhnya dan mengonfigurasi semuanya melalui variabel lingkungan.
- **Perubahan berkas memerlukan restart**: restart aplikasi setelah mengedit `config.yml`, `.env`, atau variabel lingkungan.

## Pengaturan yang dapat diedit langsung di UI (tanpa menyentuh `config.yml`)

Setelah aplikasi berjalan, pengaturan harian untuk modul berikut disimpan ke penyimpanan konfigurasi basis data secara default. Administrator dapat mengeditnya langsung di **System settings**. Kredensial dienkripsi otomatis, masing-masing bidang mendukung **Reset to default**, dan perubahan tersinkronisasi otomatis ke seluruh klaster multi-instans (polling setiap 30 detik secara default, tanpa perlu mengedit berkas per server):

| Halaman System settings | Pengaturan yang dapat diedit daring | Cara penerapan perubahan |
| --- | --- | --- |
| [Tampilan](../foundation/appearance.md) (`/settings/appearance`) | Judul aplikasi, bahasa default, logo / favicon / watermark, skema warna dan tema default, varian sidebar dan footer | Langsung |
| [Autentikasi](../foundation/authentication.md) (`/settings/authentication`) | Pendaftaran mandiri, kebijakan kata sandi dan reset via email, kebijakan sesi, metode masuk OAuth / SSO / LDAP | Opsi umum berlaku langsung; opsi tingkat rendah memerlukan restart |
| [Kunci API](../foundation/api-keys.md) (`/settings/api-keys`) | Masa berlaku maksimum dan default kunci pribadi, izin opsi "Same as my permissions", batas hari nonaktif otomatis saat idle | Langsung |
| [Notifikasi](../foundation/notifications.md) (`/settings/notifications`) | Notifikasi dalam aplikasi, kanal email dan mailer bersama, webhook, SMS, kanal web push | Langsung |
| [Email](../foundation/mail.md) (`/settings/mail`) | Penyedia Gmail / Microsoft 365 / IMAP / SMTP, kebijakan sinkronisasi, dan pengaturan akun | Langsung |
| [Tugas terjadwal](../foundation/schedules.md) (`/settings/automation/schedules`) | Masa simpan riwayat eksekusi, batas maksimum eksekusi yang disimpan per tugas, dan kebijakan terkait | Langsung (mengganti backend penjadwal memerlukan restart) |
| [CLI dan MCP](../foundation/cli-and-mcp.md) (`/settings/mcp`) | Tombol global MCP Server, mode baca-saja global, dan cakupan modul yang diekspos | Langsung |
| [Log audit](../foundation/audit-logs.md) (`/settings/system/audit-logs`, Enterprise) | Masa simpan log audit basis data | Langsung |

## Kontrol lanjutan, perintah umum, dan perlindungan kunci utama

### Urutan prioritas dan kunci operasional

Ketika pengaturan yang sama didefinisikan di beberapa tempat, urutan prioritas selalu berjalan dari terendah ke tertinggi:

```text
Default kode  <  config.yml  <  Pengeditan daring admin (basis data)  <  Variabel lingkungan
```

Ingat tiga aturan berikut untuk operasional harian:

- **Variabel lingkungan mengunci kontrol UI**: saat kontainer atau `.env` menyuntikkan variabel lingkungan yang dideklarasikan, nilainya menimpa baik `config.yml` maupun pengeditan daring, dan kolom terkait di System settings otomatis menjadi baca-saja.
- **Kunci item tertentu atau nonaktifkan seluruh pengeditan UI**: tambahkan path ke `config.locked` di `config.yml` untuk mencegah administrator mengubah garis dasar kepatuhan di UI. Untuk deployment GitOps ketat yang melarang seluruh pengeditan daring, atur `config.store.type` ke `none` (atau `APP_CONFIG_STORE=none`):

```yaml
config:
  store:
    type: database # Ubah ke none untuk menonaktifkan seluruh pengeditan daring di UI (baris store yang ada tetap dipertahankan)
  locked:
    - audit.retentionDays
    - apiKeys.personalMaxDays
```

*(Menonaktifkan `store` tidak menghapus override yang tersimpan di basis data; mengembalikannya ke `database` akan mengaktifkannya lagi. Untuk menghapusnya sepenuhnya, jalankan `pnpm nocobase config store clear`.)*

- **Jaga konsistensi berkas statis di seluruh instans**: semua node dalam klaster harus berbagi `config.yml` yang sama (atau variabel lingkungan statis yang sama) serta `secrets.keys` yang persis sama, dan hanya menyuntikkan `APP_CONFIG_NODE_ID` (serta `SNOWFLAKE_WORKER_ID` pada mode manual) per node.

### Perintah operasional umum

Jalankan `pnpm nocobase ...` di direktori kode sumber; pada direktori hasil build produksi (`dist/`), ganti awalannya dengan `node dist/cli/index.js ...`.

```bash
# 1. Pemeriksaan kesehatan sebelum restart (memvalidasi sintaks, kunci wajib, secret, dan konektivitas DB non-SQLite)
pnpm nocobase config check
pnpm nocobase config check --connect      # Juga memverifikasi konektivitas SQLite
pnpm nocobase config check --no-connect   # Pemeriksaan statis luring tanpa koneksi DB
pnpm nocobase config check --strict       # Keluar dengan kode non-nol jika ada peringatan

# 2. Menelusuri penyebab "edit config.yml tidak berlaku" dan memverifikasi variabel lingkungan
pnpm nocobase config get logging.level --explain
pnpm nocobase config list --status customized     # Daftar seluruh item yang diubah secara daring
pnpm nocobase config env --missing-required       # Periksa variabel lingkungan wajib yang belum diatur

# 3. Menetapkan nilai dengan aman atau menghapus override daring agar kembali ke garis dasar config.yml
pnpm nocobase config set --from-env database.connections.main.password=DB_PASSWORD
pnpm nocobase config unset logging.level --target store

# 4. Inspeksi sinkronisasi konfigurasi multi-instans dan drift
pnpm nocobase config status

# 5. Ekspor, impor, atau bersihkan penyimpanan konfigurasi basis data (disarankan dibersihkan setelah mengkloning DB ke lingkungan lain)
pnpm nocobase config store export --file config-store.json
pnpm nocobase config store import config-store.json --dry-run
pnpm nocobase config store clear
```

### Melindungi dan merotasi `secrets.keys`

> [!IMPORTANT] Selalu pertahankan kunci utama yang ada selama upgrade dan migrasi
> Saat melakukan upgrade versi atau migrasi server, selalu pertahankan `secrets.keys` yang sudah ada dan jangan pernah menimpanya dengan `config init --force`. Ikuti empat langkah berikut secara ketat saat merotasi kunci utama:
>
> 1. Buat kunci heksadesimal 32-byte baru (`openssl rand -hex 32`), letakkan di posisi **pertama** pada `secrets.keys` dengan nomor versi yang lebih tinggi, dan **tetap simpan kunci lama di belakangnya**;
> 2. Jalankan `pnpm nocobase secrets rotate --dry-run` untuk melihat pratinjau entri yang perlu dienkripsi ulang;
> 3. Jalankan `pnpm nocobase secrets rotate` untuk mengenkripsi ulang secret yang tersimpan menggunakan kunci baru (aman dijalankan saat aplikasi sedang aktif; dapat dilanjutkan jika terhenti);
> 4. Jalankan `pnpm nocobase secrets status` untuk memastikan tidak ada lagi entri yang memakai kunci lama, lalu hapus kunci lama tersebut.
>
> Mengubah kunci utama aktif akan membatalkan sesi masuk yang sedang berjalan, sehingga pengguna perlu masuk kembali.

Jika pemulihan cadangan basis data ke lingkungan baru mencatat galat `CONFIG_STORE_UNSEALABLE` saat startup, artinya `secrets.keys` pada lingkungan baru tidak dapat mendekripsi pengaturan daring tersegel dari lingkungan asal:

- **Untuk mempertahankan pengaturan terenkripsi asli**: tambahkan kunci lama dari lingkungan asal ke `secrets.keys` lalu lakukan rotasi dengan empat langkah di atas;
- **Untuk membuang override daring asli**: jalankan `pnpm nocobase config store clear` guna menghapus override lama, atau simpan ulang pengaturan terkait di System settings.

## Gunakan agen coding untuk pemeriksaan dan perubahan konfigurasi

Di dalam direktori kode sumber atau deployment aplikasi, Anda dapat meminta agen coding lokal melakukan audit baca-saja atau menyusun draf perubahan konfigurasi (selalu suntikkan kata sandi dan secret melalui variabel lingkungan; jangan pernah menempelkannya ke dalam prompt):

```prompt
Tolong jalankan pemeriksaan baca-saja terhadap konfigurasi aplikasi saat ini: jalankan config check, config list --status customized, dan config env --missing-required, lalu ringkas semua peringatan, variabel yang kurang, atau item yang menunggu restart tanpa memodifikasi config.yml maupun basis data.
```

```prompt
Saya ingin mengalihkan basis data produksi ke PostgreSQL serta mengunci audit.retentionDays dan apiKeys.personalMaxDays agar tidak bisa diedit secara daring di UI. Berikan diff config.yml minimal dan langkah verifikasinya, dengan menyuntikkan kata sandi lewat variabel lingkungan alih-alih menulis kata sandi teks biasa ke berkas mana pun.
```

## Dokumentasi terkait

- Kelola merek, tampilan, dan bahasa default di UI: [Tampilan](../foundation/appearance.md)
- Konfigurasikan penyimpanan objek dan jalankan pemeriksaan konektivitas UI: [Penyimpanan berkas](../foundation/file-storage.md)
- Peluncuran produksi dan backend klaster bersama: [Ringkasan deployment produksi](deployment/overview.md), [Ringkasan deployment klaster](cluster/overview.md)
- Seluruh 29 bagian bawaan, variabel lingkungan, dan kamus kode galat: [Pengembangan › Referensi konfigurasi](../../develop/reference/configuration.md), [Referensi CLI](../../develop/reference/cli.md)
- Penjelasan mendalam tentang model pemuatan 5 lapisan dan pengembangan konfigurasi kustom: [Pengembangan › Pemuatan konfigurasi](../../develop/framework/configuration-loading.md), [Konfigurasi](../../develop/app/server/configuration.md)
