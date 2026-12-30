---
title: Paket inti dan plugin
metaDescription: "Indeks lengkap runtime, pustaka inti, dialek basis data open source dan komersial, alat agen dan CLI, templat, plugin resmi Community, Professional, dan Enterprise beserta pluginPolicy-nya, serta plugin usang di NocoBase 3."
---

Halaman ini mengindeks seluruh runtime, pustaka, dialek basis data, perkakas, templat aplikasi, dan plugin resmi NocoBase 3 di repositori open source maupun komersial. Daftar ini berfungsi sebagai direktori kapabilitas, bukan daftar dependensi wajib; `package.json` dan `pnpm-lock.yaml` tiap aplikasi menentukan paket apa saja yang terpasang. Lihat [Spesifikasi HTTP API](http-api.md) untuk antarmuka publik dan [Manajemen plugin](../plugins/delivery/build-and-publish.md) untuk mengaktifkan, menonaktifkan, dan memperbarui plugin.

## Edisi dan kebijakan plugin

Setiap plugin resmi mendeklarasikan edisi (`nocobase.edition`) dan kebijakan pemasangannya (`nocobase.pluginPolicy`) di `package.json`:

- **Edisi:**
  - `community` (bidang diabaikan): tersedia di templat Community, Professional, dan Enterprise.
  - `pro`: memerlukan edisi Professional atau Enterprise.
  - `enterprise`: memerlukan edisi Enterprise.
- **Kebijakan pemasangan (`pluginPolicy`):**
  - `preinstall-and-enable`: dideklarasikan di `dependencies` dengan entri plugin Client, Server, dan CLI yang diekspor terdaftar di templat edisi terkait.
  - `preinstall-only`: dipasang bawaan di `devDependencies` (tidak terdaftar secara default) agar Agent Skills-nya langsung tersedia; aktifkan dengan `pnpm nocobase plugin register <name>`.
  - `do-not-preinstall`: tidak disertakan di templat; pasang dan daftarkan sesuai kebutuhan.
  - `deprecated`: dipertahankan hanya untuk aplikasi yang sudah ada; tidak disarankan untuk aplikasi baru.

Impor hanya dari root paket atau subpath publik yang dideklarasikan di `package.json`, jangan pernah dari jalur privat `src/` atau `dist/`. Jauhkan paket server dari bundle klien.

## Runtime aplikasi, host, dan templat

| Paket | Edisi | Kegunaan |
| --- | --- | --- |
| `@nocobase/app-client` | Community | Runtime React, rute, menu, layanan, pengontrol pengiriman, dan ekstensi klien |
| `@nocobase/app-server` | Community | Runtime server, router HTTP, OpenAPI, konfigurasi, mailer, idempotensi, dan sumber daya |
| `@nocobase/app-cli` | Community | CLI aplikasi (`pnpm nocobase`), perintah runtime, manajemen plugin, serta perkakas pengembangan dan build |
| `@nocobase/app-websocket` | Community | Kontrak WebSocket dan adaptor server Node |
| `@nocobase/app-host` | Community | Host runtime mandiri untuk aplikasi NocoBase |
| `@nocobase/app-host-docker` | Community | Backend aktivasi Docker untuk App Host |
| `@nocobase/app-daemon` | Enterprise | NocoBase App Daemon mandiri untuk App Host terkelola |
| `@nocobase/app-template-default` | Community | Templat aplikasi bawaan dengan kapabilitas standar Community |
| `@nocobase/app-template-pro` | Professional | Templat aplikasi yang menggabungkan Default dengan paket Professional |
| `@nocobase/app-template-enterprise` | Enterprise | Templat aplikasi yang menggabungkan Default dengan paket Professional dan Enterprise |

## Pustaka inti

| Paket | Edisi | Kegunaan |
| --- | --- | --- |
| `@nocobase/api-client` | Community | Klien HTTP berbasis fetch, streaming, dan Repository jarak jauh |
| `@nocobase/audit` | Community | Event audit permintaan deklaratif, transport terkonfigurasi, dan keluaran file JSON Lines |
| `@nocobase/authorization` | Community | Model otorisasi, kumpulan izin, akses rekaman, dan cakupan data |
| `@nocobase/backup` | Community | Pencadangan dan pemulihan basis data aplikasi serta file lokal |
| `@nocobase/caching` | Community | Antarmuka dan adaptor caching |
| `@nocobase/concurrency` | Community | Antarmuka konkurensi bisnis, kontrak mutex, dan konstruktor galat bersama |
| `@nocobase/config` | Community | Provider konfigurasi komposabel, parser, dan penggabungan |
| `@nocobase/db` | Community | Model data, kueri, Repository, migrasi, seed, transaksi, dan kebijakan |
| `@nocobase/document-extractor` | Community | Ekstraksi teks dokumen lokal yang terisolasi dalam worker |
| `@nocobase/drive` | Community | Manajer penyimpanan file dan driver penyimpanan (`fs`, `s3`, `oss`, kustom) |
| `@nocobase/i18n` | Community | Runtime lokalisasi bersama untuk klien dan server |
| `@nocobase/jobs` | Community | Penjadwalan tugas latar belakang dan tugas berulang |
| `@nocobase/lifecycle` | Community | Status rekaman, transisi deklaratif, dan efek pasca-commit |
| `@nocobase/logging` | Community | Antarmuka logging terstruktur, formatter, dan rotasi file |
| `@nocobase/mailer` | Community | Pengiriman email SMTP dan Resend berbatas |
| `@nocobase/markdown-mermaid` | Community | Rendering Mermaid lazy-loaded dan adaptif tema pada React Markdown |
| `@nocobase/message-broker` | Community | Publikasi dan langganan pesan yang netral terhadap middleware |
| `@nocobase/queue` | Community | Antrean aplikasi, produser, dan konsumen |
| `@nocobase/realtime` | Community | Protokol realtime, klien browser, dan topik server terotorisasi |
| `@nocobase/repository-input` | Community | Pembangun filter dan input kueri Repository portabel yang dipakai bersama klien dan server |
| `@nocobase/secrets` | Community | Keyring berversi, derivasi kunci per tujuan, dan penyegelan AES-256-GCM |
| `@nocobase/service-provider` | Community | Container layanan, token bertipe, DI, dan siklus hidup provider |
| `@nocobase/session` | Community | Sesi dan penyimpan sesi yang dapat diganti-ganti |
| `@nocobase/snowflake` | Community | Pembuatan ID Snowflake terdistribusi |
| `@nocobase/tar` | Community | Pembuatan, inspeksi, dan ekstraksi arsip tar secara aman |
| `@nocobase/worker-thread` | Community | Eksekusi tugas tunggal terisolasi di dalam worker thread Node.js |
| `@nocobase/app-daemon-protocol` | Enterprise | Protokol komunikasi untuk NocoBase App Daemon |
| `@nocobase/im-platform` | Professional | Blok penyusun bersama untuk plugin platform pesan instan: masuk dalam aplikasi, identitas akun, token akses, permintaan HTTP, dan pencarian penerima |
| `@nocobase/portal-metadata` | Enterprise | Validasi manifes portal dan metadata terlokalisasi yang dipakai bersama oleh Multi-portal dan Deployment |

## Dialek basis data

`@nocobase/db` terintegrasi dengan basis data melalui delapan paket dialek resmi: lima open source dan tiga komersial. Dialek adalah adaptor basis data yang dimuat saat dikonfigurasi (bukan plugin aplikasi). Lihat [Koneksi dan dialek basis data](../app/database/connections-and-dialects.md).

| Paket | Basis data | Edisi | Catatan |
| --- | --- | --- | --- |
| `@nocobase/db-sqlite` | SQLite | Community | Dialek pengembangan lokal bawaan |
| `@nocobase/db-postgres` | PostgreSQL | Community | Open source |
| `@nocobase/db-mysql` | MySQL dan MariaDB | Community | Open source |
| `@nocobase/db-mssql` | Microsoft SQL Server | Community | Open source |
| `@nocobase/db-oracle` | Oracle Database | Community | Open source |
| `@nocobase/db-dameng` | Dameng (DM) | Professional / Enterprise | Didistribusikan melalui Pro registry; bersifat eksperimental hingga tervalidasi pada versi server Dameng target |
| `@nocobase/db-kingbase` | KingbaseES | Professional / Enterprise | Didistribusikan melalui Pro registry; mode kompatibel PostgreSQL |
| `@nocobase/db-oceanbase` | OceanBase CE | Professional / Enterprise | Didistribusikan melalui Pro registry; tenant kompatibel MySQL |

## Paket agen dan CLI jarak jauh

| Paket | Kegunaan |
| --- | --- |
| `@nocobase/acp-bridge` | Menghubungkan agen coding lokal melalui Agent Client Protocol (ACP) |
| `@nocobase/agent-protocol` | Skema protokol komunikasi dan kode galat bersama untuk aplikasi, runner, dan CLI jarak jauh |
| `@nocobase/agent-runner` | Mendaftarkan mesin ke aplikasi, mengambil eksekusi agen dari antrean, dan menggerakkan agen coding lokal |
| `@nocobase/app-cli-client` | CLI bisnis bermerek yang masuk melalui autentikasi perangkat browser dan menjalankan perintah `/api/cli/manifest` |
| `@nocobase/app-cli-distribution` | Pembantu distribusi dan pemasangan artefak CLI di sisi server |
| `@nocobase/cli-envelope` | Kontrak amplop keluaran `--json` CLI bersama dan penjaga versi Node |

## Perkakas pengembangan, pengujian, dan deployment

| Paket | Edisi | Kegunaan |
| --- | --- | --- |
| `@nocobase/app-skills` | Community | Agent Skills resmi untuk pengembangan aplikasi, pengembangan plugin, upgrade, dan deployment |
| `@nocobase/app-testing` | Community | Fixture pengujian aplikasi, CLI, dan halaman klien lintas dialek DB yang didukung |
| `@nocobase/db-testing` | Community | Fixture basis data terisolasi portabel untuk pengujian unit dan integrasi |
| `@nocobase/db-testkit` | Community | Kontrak pengujian integrasi bersama untuk dialek `@nocobase/db` |
| `@nocobase/dev-config` | Community | Konfigurasi bersama TypeScript, Oxlint, ESLint, Prettier, Vitest, dan Vite |
| `@nocobase/create-app` | Community | Pembuat kerangka aplikasi (`pnpm create @nocobase/app@beta`) |
| `@nocobase/create-plugin` | Community | Pembuat kerangka plugin (`pnpm create @nocobase/plugin@beta`) |
| `@nocobase/app-installer` | Community | Memasang, meningkatkan versi, dan melakukan rollback arsip aplikasi ter-build di server |
| `@nocobase/typescript7` | Community | Perkakas kompilator TypeScript asli untuk pengembangan aplikasi |
| `@nocobase/create-portal` | Enterprise | Membuat kerangka portal bisnis di dalam aplikasi Multi-portal |
| `@nocobase/deploy-cli` | Enterprise | Perintah publikasi paket lokal proyek dan deployment aplikasi |

## Plugin resmi Community

Repositori open source menyediakan 29 plugin aplikasi aktif (berurutan secara alfabetis):

| Paket | Kebijakan (`pluginPolicy`) | Kegunaan |
| --- | --- | --- |
| `@nocobase/app-plugin-agents` | `preinstall-and-enable` | Agen, layanan model, percakapan, runner, serta penyajian artefak CLI dan runner |
| `@nocobase/app-plugin-api-keys` | `preinstall-and-enable` | API key sistem dan pribadi dengan izin berlingkup serta kebijakan kedaluwarsa |
| `@nocobase/app-plugin-approvals` | `preinstall-only` | Alur persetujuan dengan bidang formulir kustom, definisi berversi, pusat persetujuan, dan pengiriman repository |
| `@nocobase/app-plugin-auth-ldap` | `do-not-preinstall` | Masuk menggunakan direktori LDAP atau akun Microsoft Active Directory |
| `@nocobase/app-plugin-authentication` | `preinstall-and-enable` | Metode masuk, sesi, pemulihan kata sandi, dan keamanan akun |
| `@nocobase/app-plugin-authorization` | `preinstall-and-enable` | Peran, izin bisnis, pemeriksaan akses, dan UI manajemen izin |
| `@nocobase/app-plugin-authz-default-access` | `preinstall-and-enable` | Cakupan akses rekaman bawaan untuk sumber daya bisnis |
| `@nocobase/app-plugin-authz-restriction-rules` | `preinstall-and-enable` | Aturan pembatasan bersyarat yang mempersempit visibilitas rekaman |
| `@nocobase/app-plugin-authz-sharing-rules` | `preinstall-and-enable` | Aturan berbagi rekaman yang memperluas visibilitas antar anggota |
| `@nocobase/app-plugin-concurrency` | `preinstall-and-enable` | Layanan konkurensi milik aplikasi dan mutex lokal proses |
| `@nocobase/app-plugin-config` | `preinstall-and-enable` | Penyimpanan konfigurasi runtime basis data, sinkronisasi instans, dan pengaturan Tampilan |
| `@nocobase/app-plugin-database-explorer` | `preinstall-and-enable` | Penjelajah baca-saja untuk koneksi basis data, koleksi, bidang, indeks, dan batasan |
| `@nocobase/app-plugin-demo-mode` | `do-not-preinstall` | Dataset demo terisolasi, akun pengunjung, perlindungan tulis, reset terjadwal, dan simulasi model agen |
| `@nocobase/app-plugin-department` | `preinstall-and-enable` | Layanan direktori departemen bersama, manajemen keanggotaan, dan titik ekstensi |
| `@nocobase/app-plugin-file` | `preinstall-and-enable` | Repository file, endpoint unggahan, dan URL konten yang stabil |
| `@nocobase/app-plugin-foundation` | `preinstall-and-enable` | Inventaris plugin yang menampilkan plugin terpasang dan terdaftar, versi, serta perintah manajemen |
| `@nocobase/app-plugin-i18n` | `preinstall-and-enable` | Integrasi lokalisasi aplikasi dan pengalih bahasa antarmuka |
| `@nocobase/app-plugin-knowledge` | `preinstall-only` | Ruang dokumen Markdown berversi dengan pencarian, pengindeksan vektor, proposal, peninjauan, dan ekspor snapshot |
| `@nocobase/app-plugin-mail` | `preinstall-only` | Kotak surat tim dan pribadi, pengiriman, sinkronisasi yang dapat dilanjutkan, dan penyedia yang dapat diperluas |
| `@nocobase/app-plugin-message-broker` | `preinstall-and-enable` | Outbox transaksional, inbox, dan relay untuk publikasi event serta konsumsi idempoten |
| `@nocobase/app-plugin-notification` | `preinstall-and-enable` | Tipe notifikasi, penyimpanan, runtime pengiriman, log, dan preferensi pengiriman pribadi |
| `@nocobase/app-plugin-notification-in-app` | `preinstall-and-enable` | Kanal kotak masuk dalam aplikasi terautentikasi, halaman inbox, dan pintasan notifikasi header |
| `@nocobase/app-plugin-notification-providers` | `preinstall-and-enable` | Kanal dan penyedia notifikasi bawaan (email, bot Feishu dan DingTalk, SMS) |
| `@nocobase/app-plugin-notification-web-push` | `preinstall-and-enable` | Langganan dan pengiriman Web Push browser serta seluler |
| `@nocobase/app-plugin-scheduler` | `preinstall-and-enable` | Tugas terjadwal berbasis kode, riwayat eksekusi, dan kontrol aktif/nonaktif |
| `@nocobase/app-plugin-table-views` | `preinstall-only` | Visibilitas kolom tabel pribadi, lebar, pengurutan, filter bawaan, dan ekspor, lengkap dengan default bersama |
| `@nocobase/app-plugin-template-print` | `preinstall-and-enable` | Rendering DOCX sisi server dan inspeksi templat untuk plugin NocoBase |
| `@nocobase/app-plugin-users` | `preinstall-and-enable` | Administrasi pengguna, profil, undangan, penetapan peran, dan pencabutan sesi |
| `@nocobase/app-plugin-verification` | `do-not-preinstall` | Kode verifikasi sekali pakai, nomor telepon terverifikasi, dan verifikasi identitas bertingkat |

## Plugin resmi komersial (Professional dan Enterprise)

Repositori komersial menyediakan 19 plugin aplikasi aktif (berurutan secara alfabetis). Distribusi dilakukan melalui Pro npm registry dan tunduk pada lisensi komersial yang berlaku.

| Paket | Edisi minimum | Kebijakan (`pluginPolicy`) | Kegunaan |
| --- | --- | --- | --- |
| `@nocobase/app-plugin-approvals-pro` | `pro` | `preinstall-only` | Desainer online, UI langkah kustom, koneksi eksternal, delegasi pribadi, serah terima, pemungutan suara, dan Agen online untuk Persetujuan |
| `@nocobase/app-plugin-audit` | `enterprise` | `do-not-preinstall` | Transport audit basis data, halaman manajemen log audit, ekspor Excel, dan retensi |
| `@nocobase/app-plugin-caching-redis` | `enterprise` | `preinstall-only` | Berbagi nilai cache, penghitung, dan Bloom filter lintas instans dengan Redis |
| `@nocobase/app-plugin-cluster-readiness` | `enterprise` | `preinstall-and-enable` | Diagnostik kesiapan multi-instans dan Agent Skills untuk konfigurasi klaster |
| `@nocobase/app-plugin-concurrency-redis` | `enterprise` | `preinstall-only` | Backend Redis Mutex yang mengoordinasikan kunci dan batas konkurensi lintas instans |
| `@nocobase/app-plugin-department-pro` | `enterprise` | `preinstall-only` | Ekstensi Enterprise untuk direktori departemen (`@nocobase/app-plugin-department`) |
| `@nocobase/app-plugin-deployment` | `enterprise` | `preinstall-only` | Mengelola node runtime dan instans aplikasi, men-deploy paket aplikasi, dan melihat riwayat |
| `@nocobase/app-plugin-feishu` | `pro` | `preinstall-only` | Masuk dengan Feishu atau Lark di browser dan di dalam kliennya, serta mengirim notifikasi sebagai pesan langsung |
| `@nocobase/app-plugin-identity-provider` | `enterprise` | `preinstall-only` | Penyedia identitas OpenID Connect yang memungkinkan aplikasi utama mengautentikasi anggota untuk aplikasi terhubung |
| `@nocobase/app-plugin-jobs-redis` | `enterprise` | `preinstall-only` | Backend Redis untuk tugas latar belakang biasa dan berulang lintas instans |
| `@nocobase/app-plugin-lifecycle-coordination` | `pro` | `preinstall-only` | Mengoordinasikan siklus hidup rekaman induk yang menunggu cabang bersyarat dan proses anak |
| `@nocobase/app-plugin-message-broker-rabbitmq` | `enterprise` | `preinstall-only` | Memublikasikan dan mengonsumsi pesan melalui exchange dan antrean RabbitMQ yang telah disiapkan |
| `@nocobase/app-plugin-multi-app` | `enterprise` | `preinstall-only` | Mengelola aplikasi anak mana saja yang dapat dibuka anggota dari ruang kerja utama |
| `@nocobase/app-plugin-multi-portal` | `enterprise` | `preinstall-only` | Mengelola portal bisnis terisolasi dan perpindahan portal di dalam satu aplikasi |
| `@nocobase/app-plugin-platform-sso` | `enterprise` | `preinstall-only` | Single sign-on yang memungkinkan anggota masuk ke aplikasi anak menggunakan akun platform mereka |
| `@nocobase/app-plugin-queue-redis` | `enterprise` | `preinstall-only` | Backend antrean Redis dan BullMQ lintas instans aplikasi |
| `@nocobase/app-plugin-realtime-redis` | `enterprise` | `preinstall-only` | Pengiriman event realtime Redis Pub/Sub lintas instans aplikasi |
| `@nocobase/app-plugin-snowflake-worker` | `enterprise` | `preinstall-only` | Alokasi otomatis worker ID Snowflake lintas instans beserta diagnostiknya |
| `@nocobase/app-plugin-tenant-license` | `enterprise` | `preinstall-only` | Menyinkronkan lisensi tenant dan menegakkan akses portal |

## Plugin usang (deprecated)

Plugin berikut memiliki `nocobase.pluginPolicy: "deprecated"`. Aplikasi yang sudah ada tetap dapat menggunakannya, tetapi aplikasi baru sebaiknya menggunakan pengganti yang tercantum:

| Paket | Edisi | Status dan pengganti yang disarankan |
| --- | --- | --- |
| `@nocobase/app-plugin-organization` | `community` | Usang; gunakan `@nocobase/app-plugin-department` untuk aplikasi baru |
| `@nocobase/app-plugin-organization-pro` | `enterprise` | Usang; gunakan `@nocobase/app-plugin-department` dengan opsional `@nocobase/app-plugin-department-pro` untuk aplikasi baru |
| `@nocobase/app-plugin-approval` | `pro` | Plugin persetujuan lawas terikat siklus hidup yang sudah usang; gunakan `@nocobase/app-plugin-approvals` (dan opsional `@nocobase/app-plugin-approvals-pro`) untuk aplikasi baru |
| `@nocobase/app-plugin-task-center` | `pro` | Usang; tidak disarankan untuk aplikasi baru (aplikasi yang sudah ada tetap dapat menggunakannya) |

## Pembuatan versi dan scaffolding

- Setiap paket diberi versi secara independen; nomor versi mayor paket saja tidak menunjukkan NocoBase 2 vs 3. Selalu reproduksi pemasangan dari `pnpm-lock.yaml`, dan periksa peer dependencies bersamaan saat melakukan upgrade.
- Buat aplikasi baru dengan `pnpm create @nocobase/app@beta` (`@nocobase/create-app`) dan plugin baru dengan `pnpm create @nocobase/plugin@beta` (`@nocobase/create-plugin`); aplikasi Multi-portal Enterprise juga dapat membuat kerangka portal bisnis dengan `@nocobase/create-portal`.
- Lihat [Referensi CLI](cli.md) untuk `plugin register`, `plugin unregister`, `plugin remove`, `plugin update`, `plugin inspect`, dan `plugin eject`, serta [Deployment](../app/deployment.md) untuk menggabungkan Redis, RabbitMQ, Snowflake Worker, dan Cluster Readiness pada deployment multi-instans.

## Dokumentasi terkait

- Daftarkan, perbarui, periksa, dan eject plugin melalui perintah `pnpm nocobase`: [Referensi CLI](cli.md)
- Cara plugin dirakit lintas titik masuk klien, server, basis data, dan CLI: [Perakitan plugin](../framework/plugin-assembly.md)
- Kombinasikan plugin terdistribusi Enterprise untuk deployment multi-instans: [Deployment](../app/deployment.md)
