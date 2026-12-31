---
title: Referensi konfigurasi
metaDescription: "Referensi pencarian untuk seluruh bagian konfigurasi server templat bawaan NocoBase 3, kunci penyimpanan dan penguncian config.*, kunci tampilan client.*, variabel lingkungan, matriks kapabilitas runtime, serta kode galat dan peringatan CONFIG_*."
---

Halaman ini adalah referensi pencarian untuk templat bawaan NocoBase 3 (`@nocobase/app-template-default`): bagian konfigurasi bawaan, pengaturan penyimpanan `config.*`, kunci tampilan `client.*`, variabel lingkungan, kapabilitas runtime, serta kode galat dan peringatan. Periksa metadata langsung dari aplikasi terpasang dengan `pnpm nocobase config manifest --json` dan `pnpm nocobase config variables --json`.

| Tujuan Anda | Baca |
| --- | --- |
| Mengedit `config.yml`, variabel lingkungan, dan merotasi kunci untuk deployment | [Panduan > Konfigurasi](../../manual/operations/configuration.md) |
| Mendeklarasikan, membaca, dan mengekspos konfigurasi yang dapat diedit saat runtime di server | [Server > Konfigurasi](../app/server/configuration.md) |
| Mendeklarasikan default `client/config/` dan membaca konfigurasi browser dua kanal | [Klien > Konfigurasi](../app/client/configuration.md) |
| Menyertakan konfigurasi dua sisi tanpa templat, varian dinamis, dan migrasi upgrade di plugin | [Mengembangkan plugin > Ekstensi konfigurasi](../plugins/extensions/configuration.md) |
| Menentukan batasan konfigurasi dan retensi copot pemasangan di portal Enterprise | [Mengembangkan portal > Ekstensi konfigurasi](../portal/extensions/configuration.md) |
| Memahami penggabungan 5 lapis, mesin rekonsiliasi, dan sinkronisasi klaster | [Framework > Pemuatan konfigurasi](../framework/configuration-loading.md) |
| Mencari seluruh 29 bagian templat bawaan, variabel lingkungan, dan kode galat | **Referensi konfigurasi (halaman ini)** |

## Penyimpanan runtime dan penguncian (`config.*`)

Bagian `config` didaftarkan otomatis oleh runtime melalui `defineConfigStoreSettings` (`bootstrap: true`, selalu baca-saja); jangan mendeklarasikannya ulang di `server/config/index.ts`. Default-nya adalah `database` saat `@nocobase/app-plugin-config` terdaftar dan koneksi DB default tersedia, lalu jatuh kembali ke `none` bila tidak.

| Jalur | Default | Variabel lingkungan | Kegunaan |
| --- | --- | --- | --- |
| `config.store.type` | `database` | `APP_CONFIG_STORE` | Backend penyimpanan aktif: `database`, nama store terdaftar lainnya, atau `none` (beralih tetap mempertahankan baris store lama) |
| `config.locked` | `[]` | — | Jalur bertitik atau pola glob yang dibekukan operator; jalur terkunci bersifat baca-saja di UI pengaturan dan penulisan `store` |
| `config.notifier.adapter` | `inProcess` | — | Nama pemberi tahu perubahan lintas instans (`inProcess` hanya bersifat lokal; daftarkan adaptor bersama untuk klaster) |
| `config.sync.pollIntervalMs` | `30000` | `APP_CONFIG_SYNC_POLL_MS` | Interval polling revisi cadangan dalam milidetik (`0` menonaktifkan polling) |
| `config.node.id` | Dihasilkan otomatis | `APP_CONFIG_NODE_ID` | Pengenal instans unik yang ditampilkan di `configNodes` dan `config status` (1–100 karakter cocok dengan `[\w.:-]`) |

## Bagian konfigurasi server bawaan

Templat bawaan mendaftarkan 28 bagian di `server/config/index.ts` (total 29 termasuk `config` yang terdaftar otomatis):

| Bagian | Bootstrap | Cakupan dapat ditulis saat runtime | Kegunaan |
| --- | --- | --- | --- |
| `config` | Ya | Tidak ada | Backend penyimpanan runtime, kunci jalur, pemberi tahu perubahan, dan sinkronisasi multi-instans |
| `server` | Ya | Tidak ada | Alamat bind HTTP `host` (`127.0.0.1`), `port` (`13000`), dan `startLog` (`true`) |
| `database` | Ya | Tidak ada | `default` (`main`) serta dialek `connections.<name>`, kredensial, pool, dan `schemaManagement` (`managed` / `external`) |
| `secrets` | Ya | Tidak ada | `keys` (`version:key` berversi, kunci aktif di urutan pertama) untuk penyegelan AES-256-GCM dan kunci modul turunan |
| `snowflake` | Ya | Tidak ada | `workerId` (`0` hingga `31`) dan `epoch` Snowflake bilangan bulat aman 53-bit |
| `app` | Tidak | Tidak ada | `publicOrigin` (origin sisi browser tanpa jalur mount), `sampleData`, dan `testData` |
| `api` | Tidak | Dapat ditulis (`restart`) | `bodyLimit`, `timeout`, dan `rateLimit` (`max`, `window`) global `/api`, nonaktif secara default |
| `apiKeys` | Tidak | Dapat ditulis (`live`) | `allowSameAsMe`, `personalMaxDays`, `personalDefaultDays`, `idleDisableDays` |
| `auth` | Tidak | Sebagian dapat ditulis | Secret autentikasi, `emailAndPassword.disableSignUp`, `passwordReset.*`, `authenticators.*` dinamis |
| `authorization` | Tidak | Tidak ada | Kumpulan izin peran (`rootSet`, `defaultSet`) dan opsi plugin aturan data |
| `session` | Tidak | Tidak ada | Secret sesi, flag cookie, dan backend sesi (`memory`, `fs`, `redis`, `null`) |
| `users` | Tidak | Tidak ada | `initialAdmin` (`username`, `email`, `password`), hanya diterapkan ketika tabel pengguna kosong |
| `client` | Tidak | Seluruhnya dapat ditulis (`live`) | Tampilan yang disuntikkan ke browser, pintu masuk pengaturan, dan opsi tata letak (lihat bagian berikutnya) |
| `i18n` | Tidak | `defaultLocale` (`live`) | Lokal default aplikasi (`en-US`) dan lokal yang didukung |
| `spa` | Tidak | Tidak ada | `viteDevUrl` (URL proxy Vite dev; `false` atau `0` menyajikan aset ter-build secara langsung) |
| `logging` | Tidak | `level` (`live`); opsi konsol & file (`restart`) | Level log, format konsol, dan rotasi file (`retentionDays`, `maxFileSizeMB`, `maxTotalSizeMB`) |
| `audit` | Tidak | `retentionDays` (`live`) | Transport audit, penyensoran, dan hari retensi audit basis data Enterprise |
| `drive` | Tidak | `default` (`live`); `disks.*` (dinamis, `live`; `local` dilindungi, hanya `maxFileSizeMb` yang dapat diubah) | Disk penyimpanan file (`fs`, `s3`, `oss`, dan tipe dari plugin) serta disk default |
| `caching` | Tidak | Tidak ada | Penyedia default namespace cache (dalam memori atau Redis Enterprise) |
| `concurrency` | Tidak | `default` (`live`) | Backend kunci konkurensi (`mutex` lokal atau Redis Enterprise) |
| `queue` | Tidak | Tidak ada | Backend antrean (`inMemory` atau Redis Enterprise) dan opsi kanal |
| `jobs` | Tidak | Tidak ada | Backend eksekutor tugas latar belakang (`memory` atau Redis Enterprise) dan opsi worker |
| `scheduler` | Tidak | Retensi (`live`); `jobs` / `autoPrune` (`restart`) | Retensi riwayat eksekusi terjadwal, pemangkasan otomatis, dan sakelar eksekutor |
| `messageBroker` | Tidak | Tidak ada | Backend broker, binding logis, polling Outbox / Inbox, dan RabbitMQ Enterprise |
| `realtime` | Tidak | Tidak ada | Backend WebSocket, batas koneksi, heartbeat, dan fan-out Redis Enterprise |
| `mailers` | Tidak | Entri dinamis (`live`) | Pengiriman email bersama (`default` dan mailer bernama yang digunakan notifikasi serta atur ulang kata sandi) |
| `notification` | Tidak | `channels.*` (dinamis, `live`) | Kanal notifikasi (email, SMS, webhook, WeCom, Feishu/DingTalk, dan kanal Pro) |
| `push` | Tidak | Tidak ada | Kunci VAPID dan subjek Web Push |
| `agents` | Tidak | Sebagian dapat ditulis | Batas eksekusi Agen dalam aplikasi, kebijakan percakapan, server MCP, dan eksposur CLI |

> [!NOTE]
> Plugin opsional terpasang bawaan (seperti `mail` dari `@nocobase/app-plugin-mail`) mendaftarkan deklarasi `config` bawaannya secara otomatis saat diaktifkan melalui `pnpm nocobase plugin register`; host hanya perlu membuat `server/config/<name>.ts` saat mengustomisasi nilai default atau aturan. Untuk detail basis data multi-koneksi, lihat [Koneksi dan dialek basis data](../app/database/connections-and-dialects.md).

## Tampilan dan navigasi (`client.*`)

Didefinisikan di `server/config/client.ts`, disuntikkan ke HTML entri, dan sepenuhnya dapat ditulis secara `live` bersama `i18n.defaultLocale` di **System settings › Appearance** (`/settings/appearance`, `/api/config/appearance`). Lihat [Tampilan](../../manual/foundation/appearance.md).

| Kunci | Nilai / format yang diizinkan | Keterangan |
| --- | --- | --- |
| `client.app.title` | String tidak kosong | Judul aplikasi yang ditampilkan pada tab browser dan chrome |
| `client.app.logo` | Jalur gambar / URL atau `{ light, dark, mark, markDark }` | Varian logo merek; relatif terhadap root (`/assets/...`), URL HTTP(S), atau aset unggahan (`/api/config/appearance/assets/<name>`) |
| `client.app.favicon` | Jalur relatif terhadap root, URL HTTP(S), atau gambar inline | Ikon tab browser |
| `client.app.watermark` | Jalur gambar / URL atau `''` (nonaktif); nilai lawas `true` / `false` diterima | Watermark latar belakang; default ke watermark NocoBase jika tidak diatur |
| `client.app.defaultColorScheme` | `light`, `dark`, `system` | Skema warna default saat preferensi pengguna belum diatur |
| `client.app.defaultTheme` | ID preset tema dari `client/theme/theme-presets.ts` (mis. `default`, `compact`) | Preset tema default saat preferensi pengguna belum diatur |
| `client.systemSettings.entry` | `sidebar` (default), `header`, `none` | Lokasi munculnya pintu masuk System settings di shell |
| `client.personalSettings.openMode` | `page` (default), `dialog` | Membuka Personal settings sebagai halaman mandiri atau dialog |
| `client.layout.sidebarVariant` | `sidebar` (default), `floating`, `inset` | Varian container sidebar |
| `client.layout.sidebarFooter` | `default`, `compact`, `false`, atau `{ title, subtitle?, href? }` | Gaya footer sidebar; bidang teks kustom dapat ditulis pada Pro dan Enterprise |

File navigasi tingkat kode (`client/config/app-menu.ts`, `settings-menu.ts`, `header-menu.ts`, `menu-icons.ts`, dan `systemSettings.enabled` di `client/config/shell.ts`) tidak dikendalikan oleh `config.yml`.

## Variabel lingkungan

Jalankan `pnpm nocobase config env` untuk mendaftar setiap variabel yang dikenali oleh aplikasi saat ini dan plugin yang aktif.

### Variabel bagian yang dipetakan

| Variabel | Jalur konfigurasi |
| --- | --- |
| `APP_SERVER_HOST` / `APP_SERVER_PORT` / `APP_SERVER_START_LOG` | `server.host` / `server.port` / `server.startLog` |
| `APP_PUBLIC_ORIGIN` / `APP_SAMPLE_DATA` / `APP_TEST_DATA` | `app.publicOrigin` / `app.sampleData` / `app.testData` |
| `APP_CONFIG_STORE` / `APP_CONFIG_SYNC_POLL_MS` / `APP_CONFIG_NODE_ID` | `config.store.type` / `config.sync.pollIntervalMs` / `config.node.id` |
| `APP_LOG_LEVEL` | `logging.level` |
| `APP_DEFAULT_LOCALE` | `i18n.defaultLocale` |
| `APP_VITE_DEV_URL` | `spa.viteDevUrl` |
| `DB_DIALECT` / `DB_HOST` / `DB_PORT` / `DB_DATABASE` / `DB_FILENAME` / `DB_USERNAME` / `DB_PASSWORD` / `DB_SSL` | `database.connections.main.*` (koneksi tambahan menggunakan `connectionEnvironment()`) |
| `SECRETS_KEYS` | `secrets.keys` (`version:key` dipisahkan koma, kunci aktif di urutan pertama) |
| `AUTH_SECRET` / `SESSION_SECRET` / `CLI_CLIENT_IDS` | `auth.secret` / `session.secret` / daftar klien CLI `auth` |
| `INITIAL_ADMIN_USERNAME` / `INITIAL_ADMIN_EMAIL` / `INITIAL_ADMIN_PASSWORD` | `users.initialAdmin.*` |
| `API_BODY_LIMIT` / `API_TIMEOUT` | `api.bodyLimit` / `api.timeout` |
| `API_KEYS_ALLOW_SAME_AS_ME` / `API_KEYS_PERSONAL_MAX_DAYS` / `API_KEYS_PERSONAL_DEFAULT_DAYS` / `API_KEYS_IDLE_DISABLE_DAYS` | `apiKeys.*` |
| `SNOWFLAKE_WORKER_ID` | `snowflake.workerId` (rentang valid `0` hingga `31`) |
| `MAILERS_DEFAULT` / `MAILERS_SYSTEM_*` | `mailers.default` / `mailers.system.*` |
| `SCHEDULER_JOBS` | `scheduler.jobs` |

### Variabel waktu runtime dan waktu build

Variabel ini dibaca langsung oleh runtime atau toolchain build, bukan dari peta `env` bagian bisnis:

| Variabel | Dibaca pada | Keterangan |
| --- | --- | --- |
| `APP_BASE_PATH` | Runtime server | Jalur dasar mount (mis. `/main` atau `/crm`); satu hasil build `dist/` berjalan di bawah jalur mount mana pun |
| `APP_CONFIG_FILE` | Runtime server | Menimpa jalur `config.yml` relatif terhadap root deployment |
| `NOCOBASE_STRICT_STARTUP` | Runtime server | Jika `true`, menonaktifkan pemantauan file dev dan langsung keluar dengan kode non-nol saat startup gagal |
| `APP_STORAGE_DIR` | Runtime standalone | Menimpa direktori default `storage/` untuk data standalone |
| `NOCOBASE_DEV_ISOLATED` | Runtime dev / tes | Jika `true`, melewati file `.env` dan `.env.local` lokal serta hanya menggunakan lingkungan eksplisit |
| `CDN_BASE_URL` | Waktu build (`pnpm build`) | Prefiks aset HTTPS absolut berakhiran `/` yang ditanamkan ke `base` Vite; mengubahnya memerlukan build ulang |

## Matriks kapabilitas runtime

| Kapabilitas | Server (`app.config`) | Klien (`app.config` / `app.config.public`) | CLI (`pnpm nocobase config`) |
| --- | --- | --- | --- |
| Membaca nilai | `app.config.get(path)` (kredensial tanpa sensor tersedia) | `app.config.get()` (`config` klien plugin dan host ditambah `client.*` shell, bertipe `ClientAppConfig`) dan `app.config.public.get()` (daftar izin `public` server) | `config get <path> [--explain]`, `config list` (tersensor) |
| Memeriksa lapisan dan metadata | `items()`, `layers()`, `provenance()`, `revisions()`, `status()`, `manifest()` | Tidak ada akses ke lapisan atau aturan server | `config manifest`, `config env`, `config variables`, `config status` |
| Mengedit berkas deployment (`config.yml`) | Tidak menulis berkas | Tidak dapat ditulis | `config init`, `config set --target file`, `config unset --target file` |
| Mengedit penyimpanan runtime (`store`) | Rute modul memanggil `sectionSettings()`, `namedEntryConfig()`, atau tingkat rendah `update()` / `planLeafPatch()` | Secara tidak langsung melalui rute terlindungi milik modul (mis. `/api/config/appearance`) | `config set --target store`, `config unset --target store`, `config store export/import/clear` |
| Bereaksi terhadap pembaruan langsung | `subscribe(namespace, listener)` atau `read-on-use` | Muat ulang injeksi HTML halaman atau penyegaran API modul | Per eksekusi perintah (melalui `AppCommand.withApp()`) |
| Memicu orkestrasi restart | `app.config.requestRestart()` (memerlukan `restartOrchestratorToken`) | Melalui endpoint pengaturan modul | Manual atau manajer proses eksternal |

## Kode galat dan peringatan

### Kode galat penulisan, validasi, dan API

Dipetakan oleh `app.config.toApiError()` menjadi respons `ApiError` standar atau dilempar melalui `ConfigStoreError`, `AppConfigInvalidError`, dan `ConfigRestartError`:

| Kode | Status HTTP | Penyebab dan penanganan |
| --- | --- | --- |
| `CONFIG_INVALID` | `400 INVALID_ARGUMENT` | Nilai gagal melewati aturan bidang, pemeriksaan ulang transisi, atau `validate()`; perbaiki jalur yang tercantum di `metadata.paths` |
| `CONFIG_PATH_INVALID` | `400 INVALID_ARGUMENT` | Jalur tidak cocok dengan `/^[A-Za-z0-9_-]+(?:\.[A-Za-z0-9_-]+){0,15}$/u`, melebihi `300` karakter, atau menggunakan nama entri tidak valid |
| `CONFIG_PATH_NOT_WRITABLE` | `400 INVALID_ARGUMENT` | Jalur tidak `writable`, milik bagian `bootstrap`, dibekukan di `config.locked`, atau merupakan diskriminator terproteksi |
| `CONFIG_TYPE_MISMATCH` | `400 INVALID_ARGUMENT` | Tipe nilai tidak sesuai dengan jalur target atau skema bidang |
| `CONFIG_VALUE_NOT_LEAF` | `400 INVALID_ARGUMENT` | Pemetaan objek ditulis ke jalur di luar `dynamicEntries` |
| `CONFIG_VALUE_TOO_LARGE` | `400 INVALID_ARGUMENT` | Nilai JSON terserialisasi melebihi `64 KiB` (65,536 byte) |
| `CONFIG_STORE_FULL` | `400 INVALID_ARGUMENT` | Penyimpanan mencapai batas `2000` entri (`maxConfigStoreEntries`) |
| `CONFIG_SECRET_REQUIRES_SEALED_STORE` | `400 INVALID_ARGUMENT` | Penyegelan diperlukan tanpa `secrets.keys` yang siap, atau store mendeklarasikan `supportsSecrets: false` |
| `CONFIG_STORE_DISABLED` | `412 FAILED_PRECONDITION` | `config.store.type` adalah `none` atau tidak ada plugin store yang terdaftar; edit `config.yml` atau aktifkan store |
| `CONFIG_REVISION_CONFLICT` | `409 ABORTED` | `expectedRevision` usang setelah penulisan atau migrasi bersamaan; baca ulang lalu coba lagi |
| `CONFIG_STORE_UNAVAILABLE` | `503 UNAVAILABLE` | Basis data mendasar atau pusat konfigurasi eksternal tidak dapat dijangkau |
| `CONFIG_RESTART_UNAVAILABLE` | `412 FAILED_PRECONDITION` | Tidak ada `restartOrchestratorToken` yang terdaftar; restart instans melalui manajer proses |
| `CONFIG_RESTART_NOT_NEEDED` | `409 ABORTED` | Tidak ada perubahan tertunda yang memerlukan restart dan `force: true` tidak disetel |

### Kode peringatan startup, rekonsiliasi, dan operator

Dilaporkan oleh `app.config.status().warnings`, `pnpm nocobase config check`, atau `pnpm nocobase config status`:

| Kode peringatan | Arti dan tindakan |
| --- | --- |
| `CONFIG_READ_BEFORE_STORE` | `ServiceProvider.register()` membaca bagian dengan aturan `writable` sebelum store terpasang; pindahkan pembacaan ke `boot()` atau runtime |
| `CONFIG_STORE_ORPHAN` | Entri tersimpan tidak memiliki deklarasi writable yang memenuhi syarat, menargetkan bagian bootstrap, atau mengenai jalur non-daun; dilewati otomatis, bersihkan dengan `config unset --target store` |
| `CONFIG_STORE_UNSEALABLE` | Baris tersegel gagal didekripsi (`keyMismatch`, `corrupted`, atau `plaintext` tak terduga); jatuh kembali ke lapisan bawah, pulihkan `secrets.keys` yang cocok atau timpa |
| `CONFIG_NOTIFIER_LOCAL` | Beberapa node online terdeteksi saat menggunakan pemberi tahu lokal `inProcess`; konfigurasikan pemberi tahu bersama untuk sinkronisasi seketika |
| `CONFIG_STORE_DISABLED` / `CONFIG_STORE_UNAVAILABLE` | `config check` mendapati penyimpanan runtime nonaktif atau tidak dapat dijangkau |
| `CONFIG_SHADOWED` / `CONFIG_MIXED_TARGET` | CLI `config set` mendeteksi penimpaan variabel lingkungan berprioritas lebih tinggi atau pencampuran jalur `file` dan `store` dalam satu perintah |

## Dokumentasi terkait

- Pengaturan `config.yml` sehari-hari dan rotasi kunci: [Panduan › Konfigurasi aplikasi](../../manual/operations/configuration.md)
- Konfigurasi aplikasi kustom dan rute pengaturan terlindungi: [Server › Konfigurasi](../app/server/configuration.md), [Klien › Konfigurasi](../app/client/configuration.md)
- Konfigurasi plugin dua sisi tanpa templat, varian dinamis, dan migrasi upgrade: [Pengembangan plugin › Ekstensi konfigurasi](../plugins/extensions/configuration.md)
- Model lima lapis, mesin rekonsiliasi, dan token ekstensi: [Pemuatan konfigurasi](../framework/configuration-loading.md)
- Opsi CLI lengkap: [Referensi CLI](cli.md)
