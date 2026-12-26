---
title: Referensi konfigurasi
metaDescription: "Referensi skema config.yml Studio dan penimpaan variabel lingkungan yang mencakup pengaturan aplikasi, basis data, autentikasi, email, Web Push, penyimpanan, pratinjau hosted, sandbox HTML, dan pekerjaan pemeliharaan."
---

Studio mengatur URL publik, koneksi basis data, kunci enkripsi, notifikasi, penyimpanan berkas, pratinjau lampiran HTML dalam sandbox, dan kebijakan pemeliharaan latar belakang melalui `config.yml` di direktori deployment serta variabel lingkungan opsional. Gunakan halaman ini sebagai referensi utama untuk deployment produksi dan pemecahan masalah.

## Berkas konfigurasi dan variabel lingkungan

Deployment Docker memasang (mount) `config.yml` dari direktori deployment host Anda ke `/app/config.yml` di dalam kontainer. Lihat [Deployment produksi](../setup/install.md) untuk mengekstrak templat konfigurasi terbaru dari image Studio.

- **Gabungkan ke bagian yang sudah ada**: Tambahkan kunci baru di bawah blok tingkat atas yang sesuai, bukan mendeklarasikan kunci duplikat di berkas yang sama.
- **Tanpa interpolasi variabel**: Nilai di dalam `config.yml` diperlakukan sebagai string literal—sintaksis `${NAME}` tidak diperluas. Suntikkan kredensial sensitif melalui variabel lingkungan yang terlindungi atau batasi izin baca pada `config.yml`.
- **Menerapkan perubahan**: Buat ulang kontainer Studio setelah mengubah konfigurasi (misalnya dengan Docker Compose):

```bash
docker compose up -d --force-recreate studio
```

### Penimpaan variabel lingkungan

Variabel lingkungan yang didukung dan disuntikkan oleh platform deployment Anda akan menimpa bidang terkait di `config.yml`. Bidang yang tidak memiliki pemetaan variabel lingkungan tetap dikonfigurasi melalui `config.yml`. Perlu diperhatikan bahwa berkas `.env` milik Docker Compose hanya menginterpolasi nilai di dalam berkas Compose itu sendiri—teruskan variabel ke kontainer secara eksplisit melalui `services.studio.environment` atau `env_file`.

| Variabel lingkungan | Bidang `config.yml` terkait atau fungsinya |
| --- | --- |
| `APP_CONFIG_FILE` | Jalur ke berkas konfigurasi (default image: `/app/config.yml`) |
| `APP_BASE_PATH` | Jalur mount aplikasi (default image: `/main`) |
| `APP_SERVER_HOST` / `APP_SERVER_PORT` | Host dan port bind (default image: `0.0.0.0` / `13000`) |
| `APP_PUBLIC_ORIGIN` | `app.publicOrigin` |
| `APP_SAMPLE_DATA` | `app.sampleData` |
| `INITIAL_ADMIN_USERNAME` / `INITIAL_ADMIN_EMAIL` / `INITIAL_ADMIN_PASSWORD` | `users.initialAdmin.username` / `email` / `password` |
| `SECRETS_KEYS` | `secrets.keys`, dengan format `2:<new-key>,1:<old-key>` |
| `DB_DIALECT` / `DB_HOST` / `DB_PORT` / `DB_DATABASE` / `DB_USERNAME` / `DB_PASSWORD` / `DB_SSL` / `DB_FILENAME` | Pengaturan basis data utama `database.connections.main.*` |
| `MAILERS_DEFAULT` | `mailers.default` |
| `MAILERS_SYSTEM_PROVIDER` / `MAILERS_SYSTEM_HOST` / `MAILERS_SYSTEM_PORT` / `MAILERS_SYSTEM_SECURE` | `mailers.system.provider` / `host` / `port` / `secure` |
| `MAILERS_SYSTEM_USER` / `MAILERS_SYSTEM_PASSWORD` / `MAILERS_SYSTEM_API_KEY` | `mailers.system.auth.user` / `auth.pass` / `apiKey` |
| `MAILERS_SYSTEM_FROM` / `MAILERS_SYSTEM_REPLY_TO` / `MAILERS_SYSTEM_ENABLED` | `mailers.system.from` / `replyTo` / `enabled` |
| `WEB_PUSH_PRIVATE_KEY` / `WEB_PUSH_CONTACT` / `WEB_PUSH_PROXY_URL` | `push.privateKey` / `push.contact` / `push.proxyUrl` |
| `API_BODY_LIMIT` / `API_TIMEOUT` | `api.bodyLimit` / `api.timeout` |
| `STUDIO_HTML_PREVIEW_ORIGIN` / `STUDIO_HTML_PREVIEW_ALLOW_EXTERNAL` | `studio.htmlPreview.origin` / `studio.htmlPreview.allowExternalResources` |
| `STUDIO_MANAGER_IDLE_MINUTES` / `STUDIO_MANAGER_IDLE_SWEEP_MINUTES` | `studio.agents.managerIdleMinutes` / `managerIdleSweepMinutes` |
| `RELEASES_HOST_ENABLED` / `RELEASES_HOST_ARTIFACT_EXTRACT_TIMEOUT_MS` | `releases.host.enabled` / `releases.host.artifactWorker.timeoutMs` |
| `LOG_LEVEL` / `LOG_RETENTION_DAYS` / `LOG_MAX_TOTAL_MB` | `logging.level` / `logging.file.retentionDays` / `logging.file.maxTotalSizeMB` |

## Aplikasi dan basis data

### URL aplikasi, UI, dan perlindungan permintaan

| Bidang | Deskripsi |
| --- | --- |
| `app.publicOrigin` | Origin browser eksternal tanpa `/main` (seperti `https://studio.example.com`); digunakan untuk callback, tautan email, Web Push, dan kebijakan framing pratinjau HTML |
| `app.sampleData` | Mengisi data contoh saat penyiapan awal; atur ke `false` untuk deployment produksi yang bersih |
| `client.app.title` | Judul aplikasi yang ditampilkan di UI; semua yang berada di bawah `client` dikirim ke browser, jadi jangan pernah menyimpan rahasia di sini |
| `client.app.defaultColorScheme` / `defaultTheme` | Skema warna default (`light` / `dark` / `system`) dan preset tema saat belum ada preferensi browser yang tersimpan |
| `i18n.defaultLocale` | Bahasa antarmuka default (seperti `zh-CN`); default ke bahasa Inggris jika tidak diisi |
| `api.bodyLimit` | Batas ukuran body permintaan API global (seperti `60mb`); nonaktif secara default, meskipun rute tertentu dapat memberlakukan batas lebih rendah |
| `api.timeout` | Batas waktu handler API (seperti `30s`); nonaktif secara default, dan tidak pernah memutus respons streaming yang sedang berjalan |
| `api.rateLimit` | Pembatasan laju permintaan (`max` dan `window`, misalnya `600` permintaan per `1m`; `/api/healthz` dikecualikan). Dihitung per proses dan IP klien—perhitungkan IP proxy bersama di belakang reverse proxy |
| `snowflake.workerId` | ID worker bilangan bulat unik per instans saat menjalankan beberapa instans Studio secara bersamaan (default: `0`) |

### Koneksi basis data

**PostgreSQL** direkomendasikan untuk produksi (menonaktifkan JIT di sisi server sangat disarankan; lihat [Deployment produksi](../setup/install.md)). Uji coba lokal cepat dapat menggunakan **SQLite** bawaan templat. Studio juga mendukung **KingbaseES** (harus berjalan dalam mode kompatibilitas PostgreSQL `DB_MODE=pg`, bukan mode Oracle, dengan `dialect: kingbase`), **Oracle** (`dialect: oracle` dengan `serviceName`), dan **SQL Server** (`dialect: mssql`).

| Bidang | Deskripsi |
| --- | --- |
| `database.default` | Nama koneksi default, biasanya `main` |
| `database.connections.main.dialect` | Dialek basis data: `postgres`, `sqlite`, `kingbase`, `oracle`, atau `mssql` |
| `database.connections.main` | Parameter koneksi per dialek: `host`, `port`, `database`, `schema`, `username`, `password`, dan `ssl` |
| `database.connections.main.schemaManagement` | Harus tetap `managed` untuk basis data utama Studio |
| `database.connections.main.migrations.autoRun` | Atur ke `true` agar migrasi basis data berjalan otomatis saat startup |
| `database.connections.main.seeds.autoRun` | Atur ke `true` agar seed basis data awal berjalan otomatis saat startup |

### Kunci enkripsi master dan rotasi

| Bidang | Deskripsi |
| --- | --- |
| `secrets.keys` | Daftar entri `{ version, key }` yang diurutkan dari versi tertinggi ke terendah; entri pertama adalah kunci utama aktif untuk enkripsi baru dan derivasi sesi, sedangkan entri lama digunakan untuk mendekripsi catatan yang sudah ada |

Buat kunci heksadesimal 64 karakter dengan `openssl rand -hex 32`. Selalu cadangkan seluruh daftar `secrets.keys`—kehilangan kunci membuat kredensial Git terenkripsi, variabel runtime, dan langganan push tidak dapat dipulihkan.

**Untuk merotasi kunci**: tambahkan kunci baru dengan nomor versi lebih tinggi di urutan paling atas `secrets.keys` sambil mempertahankan kunci lama di bawahnya, jalankan `pnpm nocobase secrets rotate` untuk mengenkripsi ulang data lama, lalu hapus kunci lama hanya setelah rotasi selesai. Perlu diperhatikan bahwa mengganti kunci utama aktif akan membatalkan semua sesi masuk yang sedang aktif, sehingga anggota perlu masuk kembali.

## Autentikasi, email, dan push

| Bidang | Deskripsi |
| --- | --- |
| `users.initialAdmin` | `username`, `email`, dan `password` administrator awal; hanya diterapkan saat tabel pengguna masih kosong—perubahan setelahnya tidak mereset akun yang sudah ada |
| `users.invitations.mailer` | Nama mailer untuk email undangan; menggunakan `mailers.default` jika dikosongkan |
| `auth.emailAndPassword` | Atur `enabled: true` untuk login dengan email/kata sandi; untuk deployment tim, atur `disableSignUp: true` dan `autoSignIn: false` |
| `auth.passwordReset` | Atur `enabled: true` untuk pemulihan kata sandi, dengan `mailer` opsional; memerlukan `app.publicOrigin` dan entri `mailers` yang berfungsi |
| `auth.session.storeSessionInDatabase` | Atur ke `true` untuk menyimpan sesi masuk di basis data |
| `mailers.default` / `mailers.<name>` | Konfigurasi SMTP (`provider: smtp`, `host`, `port`, `secure`, `auth.user`, `auth.pass`, `from`) atau Resend (`provider: resend`, `apiKey`, `from`) |
| `notification.channels` | Deklarasi kanal notifikasi: bawaan `type: in-app`, serta opsional `type: email`, `feishu-webhook`, dan `dingtalk-webhook`. Mengonfigurasi `mailers` saja tidak otomatis membuat kanal notifikasi email |
| `push.privateKey` / `push.contact` / `push.proxyUrl` | Kunci privat VAPID P-256 32-byte, kontak operasional (`mailto:` atau `https://`), dan proxy HTTP/HTTPS/SOCKS5 opsional untuk Web Push |

Untuk contoh konfigurasi SMTP, Resend, dan Web Push yang siap dijalankan beserta langkah verifikasinya, lihat [Notifikasi](../admin/notifications.md).

<span id="previews-and-release-artifacts"></span>

## Penyimpanan berkas dan lingkungan hosted

### Penyimpanan berkas dan artefak

| Bidang | Deskripsi |
| --- | --- |
| `drive.default` / `drive.disks.<name>` | Disk unggahan default (default: `local`) dan driver disk (`fs`, `s3`, `oss`) |
| `drive.disks.<name>.maxFileSizeMb` | Batas unggahan satu berkas per disk dalam MiB (bilangan bulat positif; default: `20`), berlaku untuk lampiran tugas, komentar, dan percakapan |
| `agents.skills.disk` | Disk yang menyimpan berkas skill (default: `drive.default`); salin `skills/blobs/` secara manual sebelum mengganti disk |
| `releases.artifact` | Penyimpanan untuk artefak build rilis (default: `/app/storage/releases/artifacts`, terpisah dari `drive.default`); mendukung referensi ke disk privat `fs` atau `s3` |
| `releases.maxArtifactSizeMB` | Ukuran maksimum satu artefak build rilis dalam MiB (default: `256`) |

Lihat [Konfigurasi penyimpanan](storage.md) untuk contoh driver dan langkah migrasi penyimpanan objek.

### Pratinjau dan lingkungan hosted

| Bidang | Deskripsi |
| --- | --- |
| `releases.host.enabled` | Mengaktifkan layanan pratinjau hosted lokal |
| `releases.host.memoryBudget` | Anggaran memori penerimaan dan cold-start: `targetRatio` (default `0.85`), `appMemoryMb` (default `320`), `reserveMb` (default `0`); `restartHeapRatio` mengontrol daur ulang proaktif (default `0.7`) |
| `releases.host.artifactRead` | Batas waktu unduhan artefak: `idleTimeoutMs` (default `60000` md) dan `timeoutMs` (default `600000` md) |
| `releases.host.artifactWorker.timeoutMs` | Batas waktu untuk worker verifikasi dan ekstraksi arsip (default `120000` md) |
| `releases.host.maxActiveApps` | Batas opsional jumlah aplikasi yang berjalan bersamaan (tetap dibatasi oleh anggaran memori) |
| `releases.host.launchPrefix` | Awalan perintah untuk proses pratinjau, misalnya beralih ke pengguna OS terisolasi yang tidak dapat membaca berkas konfigurasi Studio |
| `releases.docker` | Atur `enabled: true` untuk lingkungan hosted berbasis Docker jika Anda memerlukan port masuk tetap dan isolasi kontainer |
| `studio.releases.previewPublicUrl` | Templat domain khusus untuk aplikasi pratinjau, seperti `https://studio-preview.example.com/{appId}/` |
| `studio.releases.previewEnvironment` | Atur ke `false` untuk melewati pembuatan otomatis lingkungan pratinjau default saat inisialisasi |

Untuk praktik operasional terkait pratinjau hosted dan lingkungan Docker, lihat [Lingkungan hosted](../admin/environments.md).

<span id="html-file-previews"></span>

## Pratinjau lampiran HTML dalam sandbox

Berkas `.html` dan `.htm` yang diunggah ke tugas, komentar, percakapan, atau basis pengetahuan dapat dilihat secara langsung dalam tampilan **Page** maupun **Source** (berkas di atas 10 MB hanya dapat diunduh).

- **Fallback statis default**: Saat `studio.htmlPreview.origin` tidak diatur, Studio merender HTML dalam **mode statis**—semua skrip dinonaktifkan, hanya gaya inline dan media `data:`/`blob:` yang diizinkan, serta navigasi tautan diblokir.
- **Origin sandbox khusus untuk skrip**: Agar prototipe interaktif atau laporan HTML dapat menjalankan skrip inline secara aman sembari mengisolasi sepenuhnya cookie masuk, local storage, dan akses API Studio, tetapkan origin pratinjau khusus dengan hostname berbeda dari `app.publicOrigin` (domain akar terpisah seperti `https://preview.studio-usercontent.com` direkomendasikan; subdomain terpisah di bawah domain akar yang sama hanya aman jika tidak ada wildcard cookie yang berlaku di domain induk):

```yaml
studio:
  htmlPreview:
    origin: https://preview.studio-usercontent.com   # Ditimpa melalui STUDIO_HTML_PREVIEW_ORIGIN
    ticketTtlSeconds: 300                            # Masa berlaku tiket pratinjau dalam detik (default: 300)
    allowExternalResources: false                    # Ditimpa melalui STUDIO_HTML_PREVIEW_ALLOW_EXTERNAL
```

| Bidang | Default | Deskripsi |
| --- | --- | --- |
| `studio.htmlPreview.origin` | Kosong (fallback statis) | Origin pratinjau sandbox khusus (skema, hostname, port opsional); hostname harus berbeda dari `app.publicOrigin` |
| `studio.htmlPreview.ticketTtlSeconds` | `300` | Masa berlaku dalam detik untuk tiket pratinjau bertanda tangan sekali pakai. **Open in new tab** dan **Copy link** membagikan URL berkas Studio, yang menerbitkan ulang tiket sesuai izin pemirsa setiap kali dibuka |
| `studio.htmlPreview.allowExternalResources` | `false` | Jika `true`, halaman sandbox diizinkan memuat skrip, stylesheet, gambar, font, dan media CDN eksternal melalui `https:`. Aset `http:` biasa, permintaan jaringan (`fetch`/XHR/WebSocket), dan pengiriman formulir tetap diblokir |

### Persyaratan reverse proxy

Arahkan domain pratinjau khusus ke proses server Studio yang sama dengan mengikuti dua aturan berikut:

1. **Pertahankan header `Host` asli** agar Studio dapat membedakan permintaan pratinjau dari lalu lintas situs utama di lapisan terdepan.
2. **Proxy jalur root dan seluruh subjalur**—URL pratinjau selalu disajikan pada root `GET /preview/<ticket>` tanpa awalan `/main`. Pada hostname pratinjau, Studio **hanya merespons `GET /preview/<ticket>`**; semua jalur lain dan permintaan upgrade WebSocket mengembalikan `404` dan tidak pernah menyetel cookie.

Contoh Nginx (dengan asumsi Studio berjalan di `127.0.0.1:13000`):

```nginx
server {
  listen 443 ssl;
  server_name preview.studio-usercontent.com;
  # ssl_certificate ...;
  location / {
    proxy_pass http://127.0.0.1:13000;
    proxy_set_header Host $host;
    proxy_set_header X-Forwarded-Proto $scheme;
  }
}
```

## Pemeliharaan terjadwal dan layanan latar belakang

### Eksekusi Agen, penugasan, dan penimpaan Git

| Bidang | Deskripsi |
| --- | --- |
| `studio.agents.queuedExpiryHours` | Jendela kedaluwarsa untuk tugas yang antre (default `24` jam; `0` menunggu tanpa batas) |
| `studio.agents.managerIdleMinutes` | Ambang pemulihan diam (idle) untuk Lead Agent (default `15` menit; `0` menonaktifkan pemulihan otomatis) |
| `studio.agents.managerIdleSweepMinutes` | Interval pemeriksaan Lead Agent yang diam (default `5` menit; harus positif) |
| `agents.runs.retentionDays` | Masa retensi event eksekusi yang telah selesai dan snapshot prompt (default `14` hari; `0` menyimpan tanpa batas) |
| `agents.conversations.archivedRetentionDays` | Masa retensi percakapan yang diarsipkan (default `30` hari; `0` menyimpan tanpa batas) |
| `studio.git.apiBaseUrls` | Menimpa base URL REST API per hostname untuk platform Git self-hosted; kosongkan jika jalur default sudah berfungsi |

### Pekerjaan latar belakang, event realtime, dan pencatatan log

- **Pekerjaan latar belakang internal (`jobs`)**: Default menggunakan backend in-memory satu proses (`memory`) yang disinkronkan dengan `storage/jobs` saat startup dan shutdown. Deployment multi-instans wajib beralih ke Redis (`jobs.default: redis`, dengan mengonfigurasi `adapter: redis`, detail koneksi, dan `namespace` di bawah `jobs.backends.redis`, serta mengaktifkan persistensi Redis AOF/RDB dan mengatur `maxmemory-policy` ke `noeviction`).
- **Siaran event realtime (`realtime`)**: Default menggunakan siaran dalam satu proses untuk instans tunggal. Deployment multi-instans wajib mengonfigurasi `realtime.broker` (`adapter: redis`) dengan `namespace` yang sama di seluruh instans.
- **Pencatatan log server (`logging`)**: Mengontrol persistensi log dan cakupan ekspor diagnostik melalui `logging.level` (default `info`), `logging.file` (`enabled: true`, `retentionDays: 7`, `maxFileSizeMB: 10`, `maxTotalSizeMB: 500`), `logging.loggers.request.file.name` (default `request`), dan `logging.console` (`enabled`, `pretty`). Lihat [Log diagnostik](../admin/logs.md) untuk detail ekspor dan penyensoran log.
