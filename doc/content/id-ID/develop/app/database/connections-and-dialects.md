---
title: Koneksi dan dialek basis data
metaDescription: "Konfigurasikan atau ganti basis data utama untuk aplikasi NocoBase 3: ringkasan seluruh 8 basis data open source dan komersial, dependensi driver, pengaturan config.yml dan variabel lingkungan, perbedaan field khusus dialek, batasan versi, serta pemecahan masalah koneksi."
---

Panduan ini menjelaskan basis data apa saja yang didukung NocoBase 3, cara mengonfigurasi atau mengganti **basis data utama** aplikasi (`database.connections.main`), serta dependensi driver, field khusus dialek, dan batasan versi untuk setiap basis data.

Templat aplikasi default menggunakan SQLite lokal sehingga Anda dapat langsung mengembangkan aplikasi tanpa menginstal server basis data terpisah. Saat beralih ke kolaborasi tim atau produksi, Anda dapat berganti kapan saja ke PostgreSQL, MySQL, MariaDB, SQL Server, Oracle, atau basis data komersial yang didukung. Untuk terhubung ke beberapa basis data sekaligus atau membaca tabel bisnis eksternal yang sudah ada, lihat [Menghubungkan basis data eksternal](external-databases.md).

## Basis data yang didukung

Tentukan jenis basis data dalam konfigurasi koneksi menggunakan field `dialect` (seperti `postgres` atau `mysql`). Setelah paket driver yang sesuai terinstal di `dependencies` produksi aplikasi, aplikasi akan otomatis memuat driver saat startup berdasarkan `dialect` tanpa perlu registrasi manual.

### Basis data open source

| Basis data | `dialect` | Paket driver | Port default | Field koneksi utama |
| --- | --- | --- | --- | --- |
| SQLite | `sqlite` | `@nocobase/db-sqlite` | Tidak ada | `database` (path relatif diselesaikan di bawah `storage/`) |
| PostgreSQL | `postgres` | `@nocobase/db-postgres` | 5432 | `database`, `schema` (default `public`), `ssl` |
| MySQL, MariaDB | `mysql` | `@nocobase/db-mysql` | 3306 | `database`, `charset` (default `utf8mb4`), `ssl` atau `socketPath` |
| Microsoft SQL Server | `mssql` | `@nocobase/db-mssql` | 1433 | `database`, `encrypt`, `trustServerCertificate` |
| Oracle Database | `oracle` | `@nocobase/db-oracle` | 1521 | `serviceName` (seperti `FREEPDB1`; objek disimpan di skema milik akun) |

*(MariaDB berbagi paket driver dan `dialect: mysql` yang sama dengan MySQL.)*

### Basis data komersial

| Basis data | `dialect` | Paket driver | Port default | Prasyarat dan field utama |
| --- | --- | --- | --- | --- |
| Dameng<br><span class="edition-badge professional" title="Tersedia di edisi Professional dan Enterprise">Professional+</span> | `dameng` | `@nocobase/db-dameng` | 5236 | Driver eksperimental; verifikasi pada versi target Anda. Menggunakan `schema` (juga mendukung `connectString`) |
| KingbaseES<br><span class="edition-badge professional" title="Tersedia di edisi Professional dan Enterprise">Professional+</span> | `kingbase` | `@nocobase/db-kingbase` | 54321 | Memerlukan mode kompatibel PostgreSQL (`DB_MODE=pg`); menggunakan `database` dan `schema` |
| OceanBase CE<br><span class="edition-badge professional" title="Tersedia di edisi Professional dan Enterprise">Professional+</span> | `oceanbase` | `@nocobase/db-oceanbase` | 2881 | Memerlukan tenant kompatibel MySQL; nama pengguna menyertakan info tenant; mendukung `socketPath` |

Ketiga driver ini merupakan paket komersial. Sebelum menginstalnya, masuk ke **NocoBase Customer Portal** untuk memperoleh lisensi komersial dan mengonfigurasi akses ke registry privat.

## Mengonfigurasi atau mengganti basis data utama

Siapkan basis data atau skema kosong khusus untuk aplikasi, dan pastikan akun memiliki izin untuk terhubung, membaca dan menulis data, serta membuat dan mengubah tabel maupun indeks. Jalankan seluruh perintah di bawah ini dari direktori root aplikasi.

### Langkah 1: Siapkan driver dan inisialisasi konfigurasi

- **Inisialisasi pertama pada proyek baru (basis data open source)**: Templat default sudah menginstal kelima driver open source di `devDependencies`. Jalankan perintah init dan CLI akan otomatis mempromosikan driver yang dipilih ke `dependencies` produksi, memperbarui lockfile, serta menghasilkan `config.yml` bersama kunci enkripsi utama awal di `secrets.keys`:

```bash
# Pilih basis data secara interaktif, isi detail koneksi, dan uji konektivitas
pnpm nocobase config init

# Atau tentukan dialek secara langsung (sqlite / postgres / mysql / mssql / oracle)
pnpm nocobase config init --dialect postgres
```

- **Mengganti basis data saat `config.yml` sudah ada, atau menggunakan basis data komersial**: Pertama, instal driver target ke `dependencies` produksi (`pnpm build` hanya mengemas driver yang tercantum di `dependencies`), lalu edit langsung bagian `database` di `config.yml` Anda sambil **mempertahankan `secrets.keys` yang sudah ada** (mengubah pengaturan koneksi tidak memigrasikan data dari basis data sebelumnya):

```bash
# Misalnya, instal driver komersial atau tambahkan driver lain ke dependencies
pnpm add @nocobase/db-kingbase
```

### Langkah 2: Isi parameter koneksi (`config.yml` atau variabel lingkungan)

Isi `database.connections.main` di `config.yml` sesuai format yang cocok pada bagian berikutnya (pertahankan `secrets` dan bagian lain dalam berkas, jangan menimpa seluruh berkas).

- **Jangan commit `config.yml` ke Git**, dan **jangan menulis `${DB_PASSWORD}` di dalam YAML** (YAML tidak mengekspansi variabel, dan `config check` akan memperingatkan placeholder literal).
- Menimpa parameter koneksi utama melalui variabel lingkungan sangat disarankan: `DB_DIALECT`, `DB_HOST`, `DB_PORT`, `DB_DATABASE`, `DB_USERNAME`, `DB_PASSWORD`, `DB_SSL`, dan `DB_FILENAME` (atau tuliskan nilai secara aman dengan CLI agar kata sandi tidak tercatat di riwayat shell):

```bash
pnpm nocobase config set database.connections.main.host=db.example.com database.connections.main.username=app_user
pnpm nocobase config set --from-env database.connections.main.password=DB_PASSWORD
```

### Langkah 3: Verifikasi konektivitas dan jalankan aplikasi

```bash
pnpm nocobase config check --connect
pnpm dev
```

Secara default, `pnpm nocobase config check` memverifikasi konektivitas untuk basis data non-SQLite; kirimkan `--connect` untuk memeriksa SQLite juga, `--no-connect` untuk memvalidasi format dan dependensi secara offline saja, atau `--strict` untuk memperlakukan peringatan sebagai kegagalan. Menjalankan aplikasi untuk pertama kali pada basis data kosong akan otomatis menjalankan migrasi dan inisialisasi.

## Contoh `config.yml` berdasarkan basis data

Ganti host, port, nama basis data, nama pengguna, dan kata sandi pada contoh di bawah ini dengan nilai aktual di lingkungan Anda.

### SQLite

```yaml
database:
  default: main
  connections:
    main:
      dialect: sqlite
      database: database.sqlite
```

- Di YAML, gunakan `database` untuk path berkas; path relatif diselesaikan di bawah `storage/` (path absolut dan `:memory:` juga didukung). Pastikan `storage/` sudah ada dan dapat ditulisi oleh proses aplikasi sebelum startup, serta pertahankan berkas secara persisten di antara deployment ulang.

### PostgreSQL

```yaml
database:
  default: main
  connections:
    main:
      dialect: postgres
      host: db.example.com
      port: 5432
      database: my_app
      schema: public
      username: app_user
      password: "ganti-dengan-kata-sandi-anda"
      ssl: true
```

- `schema` bernilai default `public`, atau dapat diarahkan ke skema khusus yang memiliki izin. Setel `ssl: false` jika tidak menggunakan TLS. Saat memakai CA kustom, ubah `ssl` menjadi objek dan masukkan **isi sertifikat PEM** (bukan path berkas) di dalam `ssl.ca`.

### MySQL dan MariaDB

```yaml
database:
  default: main
  connections:
    main:
      dialect: mysql
      host: db.example.com
      port: 3306
      database: my_app
      username: app_user
      password: "ganti-dengan-kata-sandi-anda"
      charset: utf8mb4
      ssl: true
```

- MariaDB juga menggunakan `dialect: mysql` (jangan tulis `mariadb`). Setel `ssl: false` tanpa TLS, atau masukkan isi sertifikat PEM pada `ssl.ca` untuk CA kustom. Untuk koneksi Unix socket, gunakan `socketPath` sebagai pengganti `host` dan `port`.

### Microsoft SQL Server

```yaml
database:
  default: main
  connections:
    main:
      dialect: mssql
      host: db.example.com
      port: 1433
      database: my_app
      username: app_user
      password: "ganti-dengan-kata-sandi-anda"
      encrypt: true
      trustServerCertificate: false
```

- Named instance juga memerlukan host dan port TCP yang dapat dijangkau secara langsung. Di lingkungan uji lokal dengan sertifikat self-signed, Anda dapat menyetel `trustServerCertificate` menjadi `true` untuk sementara, tetapi lingkungan produksi harus tetap menjaganya `false` dengan sertifikat tepercaya.

### Oracle Database

```yaml
database:
  default: main
  connections:
    main:
      dialect: oracle
      host: db.example.com
      port: 1521
      serviceName: FREEPDB1
      username: app_user
      password: "ganti-dengan-kata-sandi-anda"
```

- Oracle menggunakan `serviceName` (nama layanan PDB target, bukan SID); **jangan** menyetel field `database`. Pastikan akun telah diberikan kuota tablespace.

### Dameng (Professional+)

```yaml
database:
  default: main
  connections:
    main:
      dialect: dameng
      host: db.example.com
      port: 5236
      schema: APP_USER
      username: APP_USER
      password: "ganti-dengan-kata-sandi-anda"
```

- Pertahankan huruf besar/kecil yang tepat pada nama skema yang ditetapkan di `schema` (Anda juga dapat menggunakan `connectString` sebagai pengganti `host` dan `port`); **jangan** menyetel field `database`. Driver ini bersifat eksperimental, jadi verifikasi secara menyeluruh pada versi Dameng target Anda sebelum meluncurkannya ke produksi.

### KingbaseES (Professional+)

```yaml
database:
  default: main
  connections:
    main:
      dialect: kingbase
      host: db.example.com
      port: 54321
      database: my_app
      schema: public
      username: app_user
      password: "ganti-dengan-kata-sandi-anda"
      ssl: true
```

- Memerlukan mode kompatibel PostgreSQL (`DB_MODE=pg`), namun Anda tetap wajib menginstal `@nocobase/db-kingbase` dan menyetel `dialect: kingbase`. Konfigurasi TLS sama seperti PostgreSQL.

### OceanBase (Professional+)

```yaml
database:
  default: main
  connections:
    main:
      dialect: oceanbase
      host: db.example.com
      port: 2881
      database: my_app
      username: app_user@tenant_name
      password: "ganti-dengan-kata-sandi-anda"
      charset: utf8mb4
      ssl: true
```

- Menggunakan tenant kompatibel MySQL. Saat terhubung melalui proxy (OBProxy), gunakan endpoint proxy yang sebenarnya dan berikan nama pengguna lengkap beserta informasi tenant; `socketPath` juga didukung.

## Batasan versi, dependensi native, dan build lintas platform

- **MySQL dan MariaDB**: Pemfilteran JSON bergantung pada `JSON_OVERLAPS` (memerlukan **MySQL >= 8.0.17** atau **MariaDB >= 10.9**); nilai default ekspresi TEXT memerlukan **MySQL >= 8.0.13** atau **MariaDB >= 10.2.1**.
- **OceanBase**: Tidak mendukung nilai default pada kolom TEXT atau JSON (driver otomatis melewati default JSON dengan peringatan saat pembuatan dan perubahan tabel, sehingga operasi insert harus menyediakan nilainya secara eksplisit). Saat menambahkan kolom `NOT NULL` ke tabel yang sudah ada, tambahkan sebagai nullable terlebih dahulu, isi balik baris yang ada, lalu perketat menjadi `NOT NULL`.
- **Driver native dan deployment lintas platform**:
  - `better-sqlite3` (SQLite) secara default menggunakan biner bawaan (prebuilt) di Linux arus utama (glibc / musl), macOS, dan Windows pada x64 dan arm64 (`allowBuilds` di `pnpm-workspace.yaml` bernilai default `better-sqlite3: false`); pada platform lain, siapkan toolchain C++, ubah pengaturan tersebut menjadi `true`, lalu instal ulang.
  - Jika `oracledb` kehilangan binernya, periksa `allowBuilds` dan jalankan `pnpm rebuild oracledb`.
  - Saat melakukan deployment lintas sistem operasi atau arsitektur CPU, bangun ulang untuk platform target dari direktori sumber (seperti `pnpm build --target linux-x64`) alih-alih menyalin `node_modules` lokal Anda (lihat [Build](../build.md)).
- **Versi referensi pengujian integrasi resmi** (hanya sebagai referensi, bukan daftar lengkap batas bawah kompatibilitas): PostgreSQL 16, MySQL 8.4, MariaDB 10.11, SQL Server 2022, Oracle Free 23, Dameng DM8, KingbaseES V9R1C1B30, dan OceanBase CE 4.4.2-lts.

## Pemecahan masalah koneksi umum

| Gejala | Hal yang perlu diperiksa |
| --- | --- |
| Driver basis data tidak ditemukan | Pastikan paket `@nocobase/db-*` yang sesuai ada di `dependencies` produksi (driver komersial memerlukan autentikasi registry privat terlebih dahulu), lalu jalankan ulang `pnpm build` setelah menambahkan driver |
| Koneksi habis waktu (timed out) atau ditolak | Dari host aplikasi, verifikasi hostname, port, alamat listen basis data, aturan firewall, dan allowlist cloud |
| Nama pengguna atau kata sandi tidak valid | Verifikasi kredensial akun dan host sumber yang diizinkan; untuk OceanBase, verifikasi nama pengguna lengkap beserta informasi tenant |
| Basis data, skema, atau layanan tidak ada | Pastikan basis data target sudah dibuat dan izin skema sudah diberikan; untuk Oracle, verifikasi `serviceName` |
| Galat TLS atau sertifikat | Verifikasi persyaratan enkripsi server, hostname sertifikat, dan kepercayaan CA; `ssl.ca` harus berisi teks PEM, bukan path berkas |
| `config check` lolos tetapi migrasi startup gagal | Periksa galat migrasi pertama dan verifikasi izin untuk membuat atau mengubah tabel dan indeks; untuk Oracle, periksa juga kuota tablespace |
| `config.yml` sudah diedit tetapi masih terhubung ke basis data lama | Periksa apakah `DB_DIALECT`, `DB_HOST`, `DB_PORT`, `DB_DATABASE`, atau variabel lingkungan lain menimpa berkas tersebut (periksa dengan `pnpm nocobase config get database --explain`) |
| SQLite tidak dapat membuka berkas | Pastikan direktori induk `storage/` sudah ada dan pengguna runtime memiliki izin tulis |

## Dokumentasi terkait

- Koneksi multi-basis data dan membaca basis data eksternal yang sudah ada: [Menghubungkan basis data eksternal](external-databases.md)
- Pemodelan, migrasi, dan data awal: [Collection dan field](collections.md), [Migrasi basis data](migrations.md), [Seed dan data sampel](seeds.md)
- Prioritas konfigurasi lengkap, variabel lingkungan, dan rotasi kunci: [Panduan › Konfigurasi aplikasi](../../../manual/operations/configuration.md), [Referensi konfigurasi](../../reference/configuration.md)
- Build lintas platform dan deployment produksi: [Build](../build.md), [Panduan › Ringkasan deployment produksi](../../../manual/operations/deployment/overview.md)
