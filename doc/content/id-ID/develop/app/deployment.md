---
title: Deployment
metaDescription: "Kuasai kontrak runtime produksi NocoBase 3 (entri standalone vs. embedded, pemeriksaan kesehatan, penghentian bertahap, injeksi HTML, jebakan PM2), klaster stateless Enterprise, serta control plane hosting multi-app."
---

Halaman ini menjelaskan kontrak runtime produksi NocoBase 3 dari sudut pandang pengembang dan arsitek: perilaku runtime instans tunggal Community, klasterisasi multi-instans stateless Enterprise, serta hosting multi-app open-source maupun Enterprise. Untuk penyiapan infrastruktur, reverse proxy, Docker Compose, PM2, dan runbook Kubernetes, lihat [Ringkasan deployment produksi](../../manual/operations/deployment/overview.md) dan [Ringkasan deployment klaster](../../manual/operations/cluster/overview.md).

## Runtime produksi dan kontrak deployment instans tunggal

Direktori `dist/` yang dihasilkan oleh `pnpm build` mendukung eksekusi proses mandiri (standalone) maupun hosting tertanam (embedded) di bawah satu kontrak siklus hidup runtime yang konsisten.

### Entri standalone vs. embedded dan pemeriksaan kesehatan

`dist/package.json` mengekspos tiga titik masuk pada `exports`: `.` dan `./embedded` mengarah ke `dist/server/embedded.js`, sedangkan `./standalone` mengarah ke `dist/server/standalone.js`.

| Titik masuk | Ekspor & pemicu | Skenario penggunaan |
| --- | --- | --- |
| `dist/server/standalone.js` | Dikompilasi dari `server/standalone.ts` (`defineStandaloneServer()`), memanggil `startServer()` secara otomatis hanya ketika `if (import.meta.main)` bernilai true | Eksekusi langsung `node dist/server/standalone.js`, container Docker, PM2 |
| `dist/server/embedded.js` | Mengekspor `createServer(scope)` tanpa mengikat port sendiri | Di-host dan dirutekan sesuai permintaan oleh `@nocobase/app-host` |

Endpoint pemeriksaan kesehatan bawaan `GET <APP_BASE_PATH>/api/healthz` mengikuti kontrak tetap:

- Tanpa autentikasi, dikecualikan dari pembatasan laju (rate limiting) dan pencatatan log permintaan `info` standar.
- Mengembalikan payload JSON datar (**tidak** dibungkus di dalam `{ data: ... }`):

```json
{
  "ok": true,
  "app": { "name": "my-app", "basePath": "/main" },
  "basePath": "/main"
}
```

### Penghentian bertahap, penjaga sinyal startup, dan kunci pemulihan

- **Anggaran pengosongan (drain) dan batas waktu**: Server produksi secara bawaan menggunakan `30_000` ms untuk drain HTTP, timer pengaman penghentian paksa `35_000` ms, dan batas waktu permintaan `600_000` ms, yang dibatasi oleh `APP_SHUTDOWN_TIMEOUT_MS`.
- **Penjaga sinyal startup (`watchStartupShutdownSignals`)**: Menangkap `SIGINT` dan `SIGTERM` saat proses boot masih berlangsung (misalnya selama migrasi atau seed) agar kunci dan koneksi basis data dilepaskan secara bersih sebelum keluar. Tetapkan `NOCOBASE_STRICT_STARTUP=true` bila orkestrator atau CI harus langsung gagal saat terjadi galat startup.
- **Kunci pemulihan cadangan (restore lock)**: Perintah backup dan restore mengambil kunci bersama pada `storage/.nocobase-backup/application.sqlite`. Menjalankan server ketika proses pemulihan sedang berlangsung akan gagal dengan `RESTORE_IN_PROGRESS` alih-alih menyajikan data yang tidak utuh.

### Injeksi HTML runtime, variabel lingkungan, dan jebakan PM2

Saat menyajikan HTML SPA, `runtime-html.ts` menulis ulang path aset relatif `./` menjadi `publicBasePath` serta menyuntikkan branding `client.app` aktif (`title`, `favicon`, `og:image` yang di-resolve dengan `APP_PUBLIC_ORIGIN`), `<html lang>`, dan `<script id="nocobase-runtime-config">`.

Variabel lingkungan produksi yang umum digunakan (lihat [Konfigurasi server](server/configuration.md) untuk model pelapisan konfigurasi lengkap):

| Variabel | Nilai bawaan & peran |
| --- | --- |
| `APP_BASE_PATH` | Prefiks path mount publik (misalnya `/` atau `/main`) |
| `APP_CONFIG_FILE` | Path menuju berkas YAML konfigurasi produksi (seperti `/app/config.yml`) |
| `APP_STORAGE_DIR` | Direktori kerja/penyimpanan lokal (bersifat efemeral per replika pada klaster) |
| `APP_PUBLIC_ORIGIN` | Origin publik eksternal (`https://app.example.com`) untuk callback autentikasi, pemeriksaan origin, dan tautan absolut |
| `APP_SERVER_HOST` / `APP_SERVER_PORT` | Host dan port pengikatan (bawaan runtime `127.0.0.1:13000`; bawaan Dockerfile `0.0.0.0:13000`) |
| `APP_SHUTDOWN_TIMEOUT_MS` | Anggaran penghentian bertahap dalam milidetik |
| `DB_*` / `SESSION_SECRET` / `SNOWFLAKE_WORKER_ID` | Koneksi basis data, secret sesi, dan penimpaan manual ID worker |

> **Jebakan kritis startup PM2**: `dist/server/standalone.js` mengandalkan `if (import.meta.main)` untuk mulai mendengarkan koneksi. Jika `ecosystem.config.js` mengarahkan `script` langsung ke `./dist/server/standalone.js` di bawah pembungkus JS milik PM2, `import.meta.main` akan bernilai `false` sehingga proses diam-diam keluar dalam siklus restart berulang. Selalu jalankan `node` sebagai `script` dengan `interpreter: 'none'`:

```js
// ecosystem.config.js
export default {
  apps: [
    {
      name: 'my-app',
      script: 'node',
      args: './dist/server/standalone.js',
      interpreter: 'none',
      env: {
        NODE_ENV: 'production',
        APP_SERVER_HOST: '127.0.0.1',
        APP_SERVER_PORT: '13000',
      },
    },
  ],
};
```

### Eksekusi image Docker dan perkakas backup bawaan

Templat `Dockerfile` dibangun di atas `node:24.15.0-bookworm-slim`, berjalan sebagai pengguna non-root `USER node`, menyiapkan `/app/storage` serta `/app/backups`, dan mendefinisikan `HEALTHCHECK` bawaan terhadap `<APP_BASE_PATH>/api/healthz`. Image ini juga menyertakan perkakas klien PostgreSQL 17 (`pg_dump`, `pg_restore`, `psql`), MySQL 8.4 (`mysql`, `mysqldump`), `mariadb-dump`, dan `pigz` agar `node dist/cli/index.js backup ...` dapat langsung berjalan di dalam container.

## Klaster multi-instans stateless Enterprise

Menjalankan beberapa replika di balik load balancer mengharuskan penghapusan state di dalam proses serta penopangan setiap subsistem lintas instans dengan infrastruktur bersama.

### Menilai dependensi lokal dengan Cluster readiness

Templat Enterprise sudah memasang dan mengaktifkan `@nocobase/app-plugin-cluster-readiness` (`preinstall-and-enable`). Administrator dapat meninjau kesiapan melalui **System settings > System > Cluster readiness** (`/settings/distributed`, `pageAccess('settings.distributed')`, unit yang dapat di-eject `distributedStatus` dan `distributedGetStatus`) atau melalui `GET /api/distributed/status` (memerlukan `actionAccess('cluster.readiness', 'read')`, `scopedKeys: true`, `Cache-Control: no-store`).

Laporan kesiapan mengelompokkan setiap layanan terdaftar sebagai `sharing: 'local' | 'shared' | 'unknown'`, menandai backend khusus lokal maupun layanan yang belum dideklarasikan (`sharing: 'unknown'` melaporkan `service.undeclared`). Tidak ada blok tingkat atas `distributed:` di dalam `config.yml`; Cluster readiness memeriksa pendaftaran layanan aktif secara langsung.

### Mengaktifkan plugin backend terdistribusi dan penyimpanan bersama

Sebelum melakukan penskalaan melebihi satu replika, penuhi empat prasyarat infrastruktur bersama berikut:

1. **Basis data server bersama dengan migrasi otomatis nonaktif**: Arahkan seluruh replika ke satu basis data PostgreSQL, MySQL, atau MariaDB (lihat [Koneksi dan dialek](database/connections-and-dialects.md)) serta tetapkan `database.connections.main.migrations.autoRun: false` dan `seeds.autoRun: false` pada konfigurasi produksi, lalu jalankan `node dist/cli/index.js db apply` satu kali per rilis.
2. **Penyimpanan berkas bersama**: Konfigurasikan object storage atau sistem berkas bersama untuk setiap koleksi berkas, termasuk memeriksa tabel yang secara eksplisit mengikat nama disk tertentu (lihat [Penyimpanan berkas](server/file-storage.md)).
3. **Secret, penyimpan konfigurasi, dan penyimpan sesi yang selaras**: Bagikan `secrets.keys`, secret autentikasi, `APP_PUBLIC_ORIGIN`, dan `APP_BASE_PATH` yang identik di seluruh replika. Topang penyimpan konfigurasi runtime dengan basis data server bersama (sinkronisasi konfigurasi lintas replika saat ini mengandalkan polling basis data ~30 detik; belum tersedia adaptor notifier bersama). Jika aplikasi Anda menggunakan `@nocobase/session` secara langsung, `session.stores.redis` sudah **tersedia bawaan di edisi open-source Community** (terpisah dari plugin Caching) dan tidak memerlukan plugin komersial.
4. **Daftarkan plugin backend terdistribusi Enterprise**: Ketujuh plugin backend terdistribusi disertakan pada templat Enterprise sebagai `preinstall-only` (sudah berada di `devDependencies`). Aktifkan sesuai kebutuhan melalui `pnpm nocobase plugin register <package>`:

| Plugin Enterprise | Menggantikan backend lokal | Referensi |
| --- | --- | --- |
| `@nocobase/app-plugin-caching-redis` | Cache dalam memori (status autentikasi, caching aplikasi) | [Cache](server/cache.md) |
| `@nocobase/app-plugin-concurrency-redis` | Kunci dalam proses dan mutual exclusion | [Konkurensi](server/concurrency.md) |
| `@nocobase/app-plugin-jobs-redis` | Pekerjaan latar belakang & jadwal dalam proses (BullMQ) | [Jobs](server/jobs.md) |
| `@nocobase/app-plugin-queue-redis` | Backend antrean umum (BullMQ) | [Antrean](server/queues.md) |
| `@nocobase/app-plugin-realtime-redis` | Room WebSocket dan fan-out node tunggal | [Realtime](server/realtime.md) |
| `@nocobase/app-plugin-message-broker-rabbitmq` | Event bus dalam proses dan pengiriman pesan lintas node | [Message broker](server/message-broker.md) |
| `@nocobase/app-plugin-snowflake-worker` | Penetapan manual `SNOWFLAKE_WORKER_ID` | [Generator ID](server/id-generator.md) |

### Aturan topologi dan konfigurasi untuk adaptor Redis dan RabbitMQ

Setiap adaptor terdistribusi memvalidasi konfigurasinya secara ketat saat startup:

- **`realtime-redis`**: **Hanya Redis standalone**—menolak `sentinels` dan `cluster`, menolak kunci lama `realtime.adapter` / `realtime.redis`, melarang `realtime.broker.namespace`, serta menolak penimpaan terhadap lima flag keamanan internal.
- **`caching-redis`**: Daftar putih kunci yang ketat, hanya mengizinkan `host`, `port`, `db`, `username`, dan `password` (**tanpa `url` atau `tls`**); `keyPrefix` wajib diisi.
- **`concurrency-redis`**: Hanya Redis standalone (`host`, `port`, `db`, `username`, `password`, `tls`, `connectTimeout`, `commandTimeout`—tanpa `url`, Cluster, atau Sentinel); `namespace` wajib diisi.
- **`jobs-redis` dan `queue-redis`**: Koneksi Redis BullMQ; tinjau penimpaan modul eksplisit (`scheduler.jobs`, `notification.jobs`, `mail.jobs`, `knowledge.jobs`) agar tidak ada yang tetap terikat ke eksekutor lokal.
- **`message-broker-rabbitmq`**: Discriminated union yang ketat—konfigurasikan `{ url, tls? }` ATAU `{ host, port, username, password, vhost, ... }`, tidak pernah keduanya bersamaan. Ketika `maxAttempts > 1`, **perutean `retry` wajib diatur**. `queue`, `retry.queue`, dan `deadLetter.queue` harus memiliki nama yang berbeda. Exchange dan antrean tidak pernah dibuat otomatis oleh adaptor. Gunakan `rabbitmqPasswordEnvironment()` untuk pengikatan variabel lingkungan.

### ID worker Snowflake otomatis, pembuatan awal tabel, dan izin pelepasan

Pada klaster dengan penskalaan otomatis (autoscaling), `@nocobase/app-plugin-snowflake-worker` menyewakan ID worker Snowflake unik dari basis data bersama secara otomatis alih-alih mengelola nilai `SNOWFLAKE_WORKER_ID` per replika:

- **Buat tabel sewa (lease table) sebelum boot**: Karena klaster produksi menetapkan `migrations.autoRun: false`, jalankan langkah persiapan CLI sebelum meluncurkan replika agar tabel sewa worker sudah tersedia:

```bash
node dist/cli/index.js snowflake-worker prepare   # Buat tabel sewa worker sebelum startup
node dist/cli/index.js snowflake-worker list      # Tampilkan daftar sewa aktif
node dist/cli/index.js snowflake-worker inspect <workerId>
node dist/cli/index.js snowflake-worker release <workerId>
```

- **Subset dan kebijakan pelepasan**: Batasi ID yang dapat dialokasikan melalui `workerIds`; `releasePolicy` mendukung `manual` (bawaan) atau `heartbeat-timeout` (memerlukan batas waktu minimal `86400` detik untuk melindungi dari pergeseran jam dan jeda panjang).
- **Izin API pelepasan**: `POST /api/snowflakeWorker/workers/:workerId/release` ditandai `risk: 'high'` (**bukan** `humanOnly`; menerima API key `{ scopedKeys: true }` dan run token) serta memerlukan **keduanya**: `cluster.readiness/read` dan `snowflakeWorker/release`. Menyertakan `apply: false` akan menampilkan pratinjau pelepasan; `Idempotency-Key` hanya wajib ketika `apply: true`.

## Ringkasan hosting multi-app dan control plane platform

Selain menskalakan satu aplikasi secara horizontal, NocoBase 3 menyediakan primitif hosting open-source maupun plugin platform Enterprise untuk mengoperasikan banyak aplikasi independen secara bersamaan.

### App Host open-source dan backend hosting Docker

- **`@nocobase/app-host`**: Host multi-app open-source yang mendukung `APP_HOST_MODE=standalone` dan `managed`. Memuat aplikasi melalui kontrak `dist/server/embedded.js`, melayani probe `/__health`, `/__live`, dan `/__ready`, mengelola aktivasi dingin serta eviksi saat menganggur, dan mendukung panggilan `trustedApps`. Lihat [App Host](../framework/app-host.md).
- **`@nocobase/app-host-docker`**: Backend hosting container Docker yang menggunakan prefiks container `nb-`, port internal `13000`, serta mount standar di `/app/storage`, `/app/config.yml`, dan `/app/backups`.

### Plugin deployment Enterprise, multi-app, dan preset kapabilitas

Enterprise melapisi host dengan plugin control plane penuh dan mengaktifkannya melalui `pnpm run app:enable <preset>` (`multi-app`, `sub-app`, `multi-portal`, `tenant`, serta kombinasinya):

- **`@nocobase/app-plugin-deployment`**: Katalog paket aplikasi, build versi immutable, node Daemon lokal/jarak jauh, kontrol siklus hidup instans, cadangan, dan pemindahan online.
- **`@nocobase/app-plugin-multi-app`**: Ruang kerja pengguna **My apps** (`/multiApp/myApps`) dan SSO bawaan di seluruh aplikasi utama serta aplikasi anak yang di-deploy secara independen.

Lihat [Manajemen multi-app](../../manual/platform/multi-app.md) untuk arsitektur dan operasional platform.

## Dokumentasi terkait

- Bangun artefak `dist/` relocatable, sesuaikan modul native, dan kemas image Docker: [Build](build.md)
- Mesin hosting multi-aplikasi, aktivasi dingin, dan kontrak runtime tertanam: [Arsitektur App Host](../framework/app-host.md)
- Panduan operasional untuk deployment satu instans dan klaster Enterprise: [Panduan › Ringkasan deployment produksi](../../manual/operations/deployment/overview.md), [Panduan › Ringkasan deployment klaster](../../manual/operations/cluster/overview.md)
- Pengaturan platform Multi-app Enterprise dan pengelolaan SSO terpadu: [Panduan › Multi-app](../../manual/platform/multi-app.md)
