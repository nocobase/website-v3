---
title: Service token
metaDescription: "Indeks simbol ServiceToken yang diekspor secara publik pada runtime server dan klien NocoBase 3, pustaka inti, serta plugin resmi Community, Professional, dan Enterprise, lengkap dengan subpath impor kanonis dan antarmuka layanannya."
---

Halaman ini mengindeks simbol `ServiceToken` yang diekspor secara publik di seluruh runtime server, runtime klien, pustaka inti, serta plugin resmi Community, Professional, dan Enterprise milik NocoBase 3. Lihat [Container injeksi dependensi](../framework/dependency-injection.md) untuk semantik container dan siklus hidup, serta [Paket inti dan plugin](packages-and-plugins.md) untuk edisi paket dan kebijakan pemasangannya.

## Aturan resolusi dan impor

- **Resolusi server:** Resolve layanan wajib dengan `app.container.resolve(token)` (melempar galat jika belum terikat). Untuk integrasi opsional, periksa `app.container.has(token)` terlebih dahulu, atau gunakan `app.container.resolveIfCreated(token)` untuk membaca instans yang sudah dibuat tanpa memicu instansiasi.
- **Resolusi klien:** Di dalam komponen React, panggil `useService(token)` dari `@nocobase/app-client`. Di dalam kelas `ServiceProvider` klien dan layanan klien biasa, resolve dependensi melalui `app.container.resolve(token)`.
- **Utamakan subpath khusus:** Selalu impor token asli yang diekspor oleh paket pemiliknya. Apabila tersedia ekspor root maupun subpath terfokus (seperti `@nocobase/app-server/logging` atau `<plugin>/server/tokens`), utamakan subpath terfokus agar dependensi tetap ramping.
- **Jangan pernah membuat ulang token:** `createServiceToken()` mencocokkan berdasarkan identitas objek, bukan kesamaan string. Membuat ulang token dengan ID string yang sama tidak akan cocok dengan ikatan container.
- **Deklarasikan paket pemilik sebagai peer:** Simpan paket yang token-nya Anda impor di dalam `peerDependencies` (dan tandai integrasi opsional dengan `optional: true` di `peerDependenciesMeta`) guna mencegah pemasangan duplikat memecah identitas token saat runtime.

```ts
import { loggingToken } from '@nocobase/app-server/logging';
import { databaseManagerToken } from '@nocobase/db';

const logger = app.container.resolve(loggingToken).getLogger('orders');
const db = app.container.resolve(databaseManagerToken);
```

## Token runtime server dan pustaka inti

Banyak token `@nocobase/app-server` juga diekspor ulang dari root paket; utamakan subpath terfokus di bawah ini.

### Basis data dan data contoh

| Subpath impor | Token | Antarmuka layanan | Kegunaan |
| --- | --- | --- | --- |
| `@nocobase/db` | `databaseManagerToken` | `DatabaseManager` | Mengelola koneksi basis data, koleksi, Repository, migrasi, dan transaksi |
| `@nocobase/app-server/database` | `databaseTaskHooksToken` | `DatabaseTaskHooks` | Mendaftarkan hook siklus hidup di sekitar migrasi basis data dan tugas pemeliharaan |
| `@nocobase/app-server/database` | `databaseTaskCoordinatorToken` | `AppDatabaseTaskCoordinator` | Mengoordinasikan eksekusi serial untuk tugas migrasi, penyiapan, dan seeding |
| `@nocobase/app-server/sample-data` | `sampleDataToken` | `SampleDataService` | Mendaftarkan dan menjalankan pemuat data contoh milik aplikasi dan plugin |

### HTTP, OpenAPI, CLI, dan WebSocket

| Subpath impor | Token | Antarmuka layanan | Kegunaan |
| --- | --- | --- | --- |
| `@nocobase/app-server/router` | `routerToken` | `Hono` | Router HTTP server root untuk memasang endpoint dan middleware |
| `@nocobase/app-server/router` | `apiDocsToken` | `ApiDocsService` | Mengumpulkan dan menerbitkan metadata dokumen OpenAPI |
| `@nocobase/app-server/router` | `cliToken` | `CliService` | Mengagregasi dan menerbitkan manifes CLI bisnis jarak jauh (`/api/cli/manifest`) |
| `@nocobase/app-server/router` | `repositoryIdempotencyToken` | `RepositoryIdempotencyConfig` | Mengonfigurasi kunci idempotensi dan penanganan replay untuk penulisan HTTP Repository |
| `@nocobase/app-server/application` | `webSocketRegistryToken` | `AppWebSocketRegistry` | Mendaftarkan rute upgrade WebSocket server dan handler koneksi |

### Konfigurasi dan sinkronisasi klaster

| Subpath impor | Token | Antarmuka layanan | Kegunaan |
| --- | --- | --- | --- |
| `@nocobase/app-server/config` | `configStoreRegistryToken` | `ConfigStoreRegistry` | Mendaftarkan backend penyimpanan konfigurasi runtime persisten |
| `@nocobase/app-server/config` | `configStoreToken` | `ConfigStore` | Membaca dan menulis penyimpanan konfigurasi runtime yang aktif |
| `@nocobase/app-server/config` | `configNotifierRegistryToken` | `ConfigNotifierRegistry` | Mendaftarkan pemberi tahu perubahan konfigurasi lintas instans |
| `@nocobase/app-server/config` | `configNotifierToken` | `ConfigChangeNotifier` | Memublikasikan dan berlangganan event perubahan konfigurasi lintas instans |
| `@nocobase/app-server/config` | `restartOrchestratorToken` | `RestartOrchestrator` | Mengoordinasikan restart atau pemuatan ulang yang diperlukan oleh pembaruan konfigurasi |
| `@nocobase/app-server/config` | `configNodeStatusReaderToken` | `ConfigNodeStatusReader` | Membaca versi konfigurasi dan status sinkronisasi lintas node klaster |

### Infrastruktur dan utilitas

| Subpath impor | Token | Antarmuka layanan | Kegunaan |
| --- | --- | --- | --- |
| `@nocobase/app-server/caching` | `cachingToken` | `Caching` | Layanan cache aplikasi, penghitung, dan Bloom filter |
| `@nocobase/app-server/drive` | `driveManagerToken` | `NocoBaseDriveManager` | Mengelola drive penyimpanan file lokal, S3, OSS, dan kustom |
| `@nocobase/app-server/logging` | `loggingToken` | `Logging` | Memperoleh logger terstruktur berlingkup modul |
| `@nocobase/app-server/i18n` | `i18nToken` | `I18nRuntime` | Pemuatan lokalisasi sisi server, resolusi lokal, dan fungsi terjemahan |
| `@nocobase/app-server/id-generator` | `idGeneratorToken` | `IdGeneratorService` | Menghasilkan ID Snowflake terdistribusi yang unik secara global |
| `@nocobase/app-server/id-generator` | `idGeneratorImplementationToken` | `IdGeneratorImplementation` | Menyediakan atau mengganti alokasi worker Snowflake dan generator ID mendasar |
| `@nocobase/app-server/secrets` | `secretsServiceToken` | `SecretsService` | Menyegel dan membuka segel secret tersimpan dengan AES-256-GCM menggunakan keyring aplikasi |
| `@nocobase/app-server/session` | `sessionManagerToken` | `NocoBaseSessionManager` | Mengelola sesi sisi server dan penyimpan sesi yang dapat diganti-ganti |
| `@nocobase/app-server/mailers` | `mailSenderFactoryToken` | `MailSenderFactory` | Membuat pengirim email SMTP atau Resend yang terkonfigurasi |
| `@nocobase/app-server/runtime-modules` | `runtimeModulesToken` | `RuntimeModuleCompiler` | Mengompilasi dan memuat modul skrip runtime serta kode UI dinamis |
| `@nocobase/audit` | `auditServiceToken` | `AuditService` | Memancarkan event audit permintaan dan bisnis terstruktur |

### Tugas asinkron, antrean, message broker, dan realtime

| Subpath impor | Token | Antarmuka layanan | Kegunaan |
| --- | --- | --- | --- |
| `@nocobase/app-server/queue` | `queueServiceToken` | `QueueService` | Membuat dan mengelola antrean aplikasi asinkron |
| `@nocobase/app-server/message-broker` | `messageBrokerServiceToken` | `MessageBrokerService` | Memublikasikan dan berlangganan kanal pesan netral middleware |
| `@nocobase/app-server/jobs` | `jobExecutorServiceToken` | `JobExecutorService` | Mendaftarkan dan menjadwalkan tugas latar belakang biasa dan berulang |
| `@nocobase/app-server/jobs` | `managedJobExecutorServiceToken` | `ManagedJobExecutorService` | Memperoleh eksekutor tugas terkelola dengan pelacakan siklus hidup terpadu |
| `@nocobase/app-server/realtime` | `realtimeServiceToken` | `RealtimeService` | Mengotorisasi topik realtime dan mendorong event ke klien yang berlangganan |
| `@nocobase/app-server/realtime` | `realtimePrincipalResolverToken` | `RealtimePrincipalResolver` | Menyelesaikan principal terautentikasi untuk koneksi realtime |
| `@nocobase/app-server/realtime` | `realtimeBrokerRegistryToken` | `RealtimeBrokerRegistry` | Mendaftarkan broker fan-out realtime lintas instans (seperti Redis Pub/Sub) |

## Token runtime klien

Seluruh token runtime klien diekspor dari `@nocobase/app-client` untuk komponen browser dan layanan klien.

| Subpath impor | Token | Antarmuka layanan | Kegunaan |
| --- | --- | --- | --- |
| `@nocobase/app-client` | `apiClientToken` | `ApiClient` | Klien permintaan HTTP, streaming, dan Repository jarak jauh di sisi klien |
| `@nocobase/app-client` | `realtimeClientToken` | `RealtimeClient` | Klien koneksi realtime, penyambungan ulang, dan langganan topik di browser |
| `@nocobase/app-client` | `toasterToken` | `Toaster` | Memicu umpan balik toast shadcn standar (utamakan `useToaster()` di komponen) |

## Token plugin resmi Community

Plugin Community mengekspor token layanan dan titik ekstensi server, beserta token klien pada area yang mendukung ekstensibilitas UI.

### Autentikasi, otorisasi, pengguna, dan API key

| Subpath impor | Token | Antarmuka layanan | Kegunaan |
| --- | --- | --- | --- |
| `@nocobase/app-plugin-authentication/server` | `authenticationToken` | `Auth` | Runtime autentikasi dan middleware guard rute (`required()`, `optional()`, dll.) |
| `@nocobase/app-plugin-authentication/server` | `authenticationSettingsServiceToken` | `AuthenticationSettingsService` | Membaca dan memperbarui metode masuk serta pengaturan keamanan akun |
| `@nocobase/app-plugin-authentication/server` | `userAdministrationServiceToken` | `UserAdministrationService` | Membuat, menonaktifkan, dan menghapus pengguna serta mencabut sesi |
| `@nocobase/app-plugin-authentication/server` | `signInMethodsToken` | `SignInMethodRegistry` | Mendaftarkan metode masuk tambahan atau menyembunyikan penyedia bawaan di pengaturan Auth |
| `@nocobase/app-plugin-authentication/server` | `authenticatorTypesToken` | `AuthenticatorTypeRegistry` | Mendaftarkan tipe autentikator server kustom (seperti LDAP atau masuk IM) |
| `@nocobase/app-plugin-authentication/server` | `authenticationAuthorizationToken` | `Authorization` | Jembatan otorisasi inti satu arah opsional yang dipakai Autentikasi |
| `@nocobase/app-plugin-authentication/server` | `authenticationSettingsAccessToken` | `MiddlewareHandler` | Middleware guard yang melindungi akses baca pengaturan autentikasi |
| `@nocobase/app-plugin-authentication/server` | `authenticationSettingsConfigureAccessToken` | `MiddlewareHandler` | Middleware guard yang melindungi pembaruan pengaturan autentikasi |
| `@nocobase/app-plugin-authentication/client` | `authenticationClientToken` | `unknown` | Instans klien Better Auth di browser |
| `@nocobase/app-plugin-authentication/client` | `authenticationPermissionCheckToken` | `AuthenticationPermissionCheck` | Callback pemeriksaan izin klien yang disambungkan oleh Otorisasi untuk halaman Auth |
| `@nocobase/app-plugin-authentication/client` | `clientAuthenticatorTypesToken` | `ClientAuthenticatorTypeRegistry` | Mendaftarkan tombol masuk, formulir, dan panel keamanan di browser |
| `@nocobase/app-plugin-authorization/server` | `authorizationToken` | `AppAuthorization` | Middleware otorisasi server, guard izin, dan resolusi cakupan rekaman |
| `@nocobase/app-plugin-authorization/client` | `authorizationClientToken` | `AuthorizationClient` | Pemuatan snapshot izin klien dan pemeriksaan akses |
| `@nocobase/app-plugin-authorization/client` | `authorizationSettingsToken` | `AuthorizationSettings` | Konfigurasi halaman pengaturan otorisasi (juga dari `/client/settings`) |
| `@nocobase/app-plugin-users/server/tokens` | `userManagementServiceToken` | `UserManagementService` | Daftar pengguna, profil, undangan, penetapan peran, dan manajemen status |
| `@nocobase/app-plugin-users/server/tokens` | `userRoleScopeRegistryToken` | `UserRoleScopeRegistry` | Mendaftarkan aturan visibilitas pengguna berlingkup peran |
| `@nocobase/app-plugin-users/server/tokens` | `userAccountEventsToken` | `UserAccountEvents` | Berlangganan event pembuatan, pembaruan, dan status akun pengguna |
| `@nocobase/app-plugin-users/server/tokens` | `userScopeServiceToken` | `UserScopeService` | Mengevaluasi filter cakupan pengguna dan himpunan anggota yang terlihat |
| `@nocobase/app-plugin-users/server/tokens` | `userPreferencesServiceToken` | `UserPreferencesService` | Membaca dan memperbarui preferensi per pengguna |
| `@nocobase/app-plugin-users/server/tokens` | `setPrimaryDepartmentToken` | `SetPrimaryDepartment` | Hook untuk memperbarui departemen utama anggota |
| `@nocobase/app-plugin-users/client` | `userScopeTypesToken` | `UserScopeTypeRegistry` | Mendaftarkan tipe pemilih cakupan pengguna di sisi klien |
| `@nocobase/app-plugin-api-keys/server` | `apiKeyScopesToken` | `ApiKeyScopes` | Mendaftarkan dan menyelesaikan cakupan izin API key serta sumber objek |
| `@nocobase/app-plugin-api-keys/server` | `memberApiKeysToken` | `MemberKeys` | Mengelola API key anggota pribadi |
| `@nocobase/app-plugin-api-keys/server` | `scopedApiKeysToken` | `ScopedApiKeys` | Memvalidasi dan mengelola API key berlingkup |
| `@nocobase/app-plugin-api-keys/server` | `systemApiKeysToken` | `SystemApiKeys` | Mengelola API key sistem non-manusia |
| `@nocobase/app-plugin-api-keys/server` | `idleApiKeysToken` | `IdleKeys` | Menyapu dan memberi notifikasi untuk API key yang menganggur |
| `@nocobase/app-plugin-auth-ldap/server/tokens` | `authLdapServiceToken` | `AuthLdapService` | Autentikasi LDAP dan Active Directory serta sinkronisasi direktori |
| `@nocobase/app-plugin-auth-ldap/server/tokens` | `ldapDirectoryFactoryToken` | `LdapDirectoryFactory` | Pabrik untuk membuat atau mengganti klien direktori LDAP |
| `@nocobase/app-plugin-verification/server/tokens` | `verificationServiceToken` | `VerificationService` | Menerbitkan dan memverifikasi kode sekali pakai serta kredensial step-up |

### Departemen, file, dan kapabilitas inti

| Subpath impor | Token | Antarmuka layanan | Kegunaan |
| --- | --- | --- | --- |
| `@nocobase/app-plugin-department/server/tokens` | `departmentQueryServiceToken` | `DepartmentQueryService` | Mengkueri anggota departemen, pimpinan, departemen pengguna, dan atasan pelaporan |
| `@nocobase/app-plugin-department/server/tokens` | `departmentScopeServiceToken` | `DepartmentScopeService` | Membangun filter cakupan departemen `mine` dan `mineAndBelow` |
| `@nocobase/app-plugin-department/server/tokens` | `departmentExtensionsToken` | `DepartmentExtensions` | Mendaftarkan sumber garis atasan, editor anggota, hook penghapusan, dan listener perubahan |
| `@nocobase/app-plugin-department/server/tokens` | `departmentSourcesToken` | `DepartmentSourcesRegistry` | Mendaftarkan sumber departemen yang dapat dipilih untuk pemilih terbatas |
| `@nocobase/app-plugin-department/client` | `departmentClientExtensionsToken` | `DepartmentClientExtensions` | Menambahkan aksi kustom dan bagian editor ke halaman anggota departemen |
| `@nocobase/app-plugin-file/server` | `serverFileRepositoryManagerToken` | `ServerFileRepositoryManager` | Mendaftarkan repository file server serta menangani unggahan dan pembacaan konten |
| `@nocobase/app-plugin-file/client` | `clientFileRepositoryManagerToken` | `ClientFileRepositoryManager` | Mengelola unggahan file klien dan pencarian repository file |
| `@nocobase/app-plugin-file/client` | `fileUploadLimitsToken` | `FileUploadLimits` | Membaca batas ukuran unggahan klien efektif per drive penyimpanan |
| `@nocobase/app-plugin-concurrency/server` | `concurrencyServiceToken` | `ConcurrencyService` | Menjalankan bagian kritis terlindungi dengan mutex bisnis dan batas konkurensi |
| `@nocobase/app-plugin-message-broker/server` | `messageBrokerOutboxRelayToken` | `OutboxRelay` | Mengontrol polling outbox transaksional dan pengiriman event |
| `@nocobase/app-plugin-scheduler/server` | `schedulerReadinessToken` | `SchedulerReadiness` | Memeriksa status kesiapan klaster dari backend penjadwal |
| `@nocobase/app-plugin-scheduler/server/tokens` | `schedulerServiceToken` | `SchedulerService` | Titik ekstensi penjadwal lawas (usang; gunakan `jobExecutorServiceToken` dari `@nocobase/app-server/jobs`) |
| `@nocobase/app-plugin-table-views/server/tokens` | `tableViewSourcesToken` | `TableViewSourceRegistry` | Mendaftarkan sumber tabel yang mendukung tampilan tabel pribadi dan bawaan |
| `@nocobase/app-plugin-demo-mode/server/tokens` | `demoModeServiceToken` | `DemoModeService` | Memeriksa status mode demo, akun pengunjung, dan siklus hidup reset |
| `@nocobase/app-plugin-demo-mode/server/tokens` | `demoConfigurationToken` | `DemoConfigurationService` | Membaca dan memperbarui perlindungan tulis demo serta pengaturan reset terjadwal |
| `@nocobase/app-plugin-demo-mode/server/tokens` | `demoDataToken` | `DemoDataService` | Mendaftarkan, melakukan seed, dan mereset dataset demo milik aplikasi |

### Notifikasi dan email

| Subpath impor | Token | Antarmuka layanan | Kegunaan |
| --- | --- | --- | --- |
| `@nocobase/app-plugin-notification/server` | `notificationServiceToken` | `NotificationService` | Mengirim notifikasi bisnis dan mengkueri status pengiriman |
| `@nocobase/app-plugin-notification/server` | `notificationExtensionRegistryToken` | `NotificationExtensionRegistry` | Mendaftarkan tipe notifikasi, kanal, dan perender kustom |
| `@nocobase/app-plugin-notification/server` | `notificationTemplateRegistryToken` | `NotificationTemplateRegistry` | Mendaftarkan dan merender templat notifikasi multi-kanal |
| `@nocobase/app-plugin-notification/server` | `notificationUserLocalesToken` | `NotificationUserLocales` | Menyelesaikan lokal pilihan penerima untuk pengiriman terlokalisasi |
| `@nocobase/app-plugin-notification/client` | `notificationChannelTypesToken` | `NotificationChannelTypeRegistry` | Mendaftarkan formulir konfigurasi kanal di pengaturan Notifikasi |
| `@nocobase/app-plugin-notification/client` | `notificationPreferenceSectionsToken` | `NotificationPreferenceSectionRegistry` | Mendaftarkan bagian kustom pada halaman preferensi notifikasi pengguna |
| `@nocobase/app-plugin-notification-in-app/server` | `inAppNotificationStoreToken` | `InAppStore` | Menyimpan dan mengkueri pesan kotak masuk dalam aplikasi beserta status bacanya |
| `@nocobase/app-plugin-notification-in-app/client` | `inboxRenderersToken` | `InboxRenderers` | Mendaftarkan perender item kotak masuk kustom untuk tipe notifikasi tertentu |
| `@nocobase/app-plugin-notification-in-app/client` | `inboxSourcesToken` | `InboxSources` | Menghubungkan sumber pesan tambahan ke kotak masuk dalam aplikasi |
| `@nocobase/app-plugin-notification-providers/server` | `smsProviderRegistryToken` | `SmsProviderRegistry` | Mendaftarkan adaptor penyedia SMS (juga dari `/sms`) |
| `@nocobase/app-plugin-notification-providers/server` | `userPhoneDirectoryToken` | `UserPhoneDirectory` | Menyelesaikan nomor telepon pengguna untuk pengiriman notifikasi SMS |
| `@nocobase/app-plugin-notification-web-push/server/tokens` | `webPushServiceToken` | `WebPushService` | Mengelola langganan Web Push dan mengirim notifikasi push |
| `@nocobase/app-plugin-mail/server` | `mailServiceToken` | `MailService` | Mengirim pesan, mengkueri kotak surat, dan memicu sinkronisasi kotak surat |
| `@nocobase/app-plugin-mail/server` | `mailProviderRegistryToken` | `MailProviderRegistry` | Mendaftarkan adaptor penyedia sinkronisasi dan pengiriman email kustom |
| `@nocobase/app-plugin-mail/server` | `mailCredentialVaultToken` | `MailCredentialVault` | Menyimpan dan membaca kredensial OAuth serta kata sandi kotak surat terenkripsi |
| `@nocobase/app-plugin-mail/client` | `mailClientToken` | `MailClient` | Akses data kotak surat klien dan koordinasi state |
| `@nocobase/app-plugin-mail/client` | `mailExtensionsToken` | `MailExtensions` | Mendaftarkan aksi kustom dan panel tertaut di UI email |

### Agen, persetujuan, dan pengetahuan

| Subpath impor | Token | Antarmuka layanan | Kegunaan |
| --- | --- | --- | --- |
| `@nocobase/app-plugin-agents/server/tokens` | `agentsToken` | `Agents` | Runtime agen komposit: agen, gateway model, percakapan, eksekusi, runner, dan distribusi |
| `@nocobase/app-plugin-agents/server/tokens` | `agentsAccessToken` | `AgentsAccess` | Menyelesaikan cakupan aksi bisnis pemanggil untuk Agen |
| `@nocobase/app-plugin-agents/server/tokens` | `skillPolicyToken` | `SkillPolicy` | Melindungi skills terproteksi dari penyuntingan, penghapusan, atau pemasangan API admin |
| `@nocobase/app-plugin-agents/server/tokens` | `usagePolicyToken` | `UsagePolicy` | Mengontrol eksekusi agen mana saja yang tampil dalam laporan penggunaan |
| `@nocobase/app-plugin-agents/server/tokens` | `mcpServiceToken` | `McpService` | Mengelola katalog MCP, pemanggilan alat, dan pengaturan |
| `@nocobase/app-plugin-agents/server/tokens` | `cliAccessServiceToken` | `CliAccessService` | Mengelola katalog CLI jarak jauh bermerek, artefak, dan konfigurasi akses |
| `@nocobase/app-plugin-approvals/server/tokens` | `approvalDefinitionsServiceToken` | `ApprovalDefinitionsService` | Mengelola versi definisi persetujuan, aktivasi, dan pencarian versi |
| `@nocobase/app-plugin-approvals/server/tokens` | `approvalEngineToken` | `ApprovalEngine` | Mesin inti yang menggerakkan eksekusi dokumen dan tugas persetujuan |
| `@nocobase/app-plugin-approvals/server/tokens` | `approvalViewsToken` | `ApprovalViews` | Model baca pusat persetujuan: daftar, jumlah, detail, linimasa, dan jalur yang diharapkan |
| `@nocobase/app-plugin-approvals/server/tokens` | `approvalDocumentsToken` | `ApprovalDocuments` | Layanan tulis untuk membuat, menyimpan, mengajukan, dan menarik dokumen |
| `@nocobase/app-plugin-approvals/server/tokens` | `approvalActionsToken` | `ApprovalActions` | Menjalankan aksi tugas persetujuan seperti setujui, tolak, alihkan, dan tambah penyetuju |
| `@nocobase/app-plugin-approvals/server/tokens` | `approvalManagementToken` | `ApprovalManagement` | Mengelola versi, orang lingkungan, pengaturan, dan inisiator |
| `@nocobase/app-plugin-approvals/server/tokens` | `approvalPackagesToken` | `ApprovalPackages` | Impor paket saat startup dan pelacakan pengiriman repository |
| `@nocobase/app-plugin-approvals/server/tokens` | `approvalFunctionsToken` | `ApprovalFunctions` | Mendaftarkan dan memanggil fungsi kode persetujuan kustom (juga dari `/server`) |
| `@nocobase/app-plugin-approvals/server/tokens` | `approvalExtensionsToken` | `ApprovalExtensionRegistry` | Mendaftarkan ekstensi langkah, penanggung jawab, dan runtime persetujuan |
| `@nocobase/app-plugin-approvals/server/tokens` | `approvalAccessRegistryToken` | `ApprovalAccessRegistry` | Mendaftarkan evaluator akses persetujuan kustom |
| `@nocobase/app-plugin-approvals/server/tokens` | `approvalNoticeExtensionsToken` | `ApprovalNoticeExtensions` | Mendaftarkan event notifikasi persetujuan kustom |
| `@nocobase/app-plugin-approvals/server/tokens` | `approvalLifecycleRuntimeToken` | `ApprovalLifecycles` | Runtime siklus hidup rekaman mendasar yang menopang dokumen persetujuan |
| `@nocobase/app-plugin-approvals/server/tokens` | `approvalsConfigToken` | `ApprovalsConfig` | Konfigurasi plugin persetujuan terselesaikan yang divalidasi saat boot |
| `@nocobase/app-plugin-approvals/server/tokens` | `approvalLocalSyncToken` | `boolean` | Penanda mode sinkronisasi lokal tanpa mengimpor direktori kerja server |
| `@nocobase/app-plugin-approvals/server/tokens` | `approvalLockRunnerToken` | `LockRunner` | Runner kunci terdistribusi bersama yang didukung plugin konkurensi |
| `@nocobase/app-plugin-knowledge/server/tokens` | `knowledgeToken` | `Knowledge` | Mengelola ruang pengetahuan, dokumen Markdown berversi, proposal, dan snapshot |
| `@nocobase/app-plugin-knowledge/server/tokens` | `knowledgeIndexingToken` | `KnowledgeIndexing` | Mengelola pemecahan dokumen, tugas pengindeksan vektor, dan pencarian semantik |
| `@nocobase/app-plugin-knowledge/server/tokens` | `knowledgeIndexingExtensionsToken` | `KnowledgeIndexingRegistry` | Mendaftarkan penyedia pengindeksan pengetahuan dan backend embedding kustom |
| `@nocobase/app-plugin-knowledge/server/tokens` | `knowledgeAccessToken` | `KnowledgeAccessResolver` | Menyelesaikan akses baca dan tulis pemanggil terhadap ruang dan dokumen |
| `@nocobase/app-plugin-knowledge/client/indexing` | `knowledgeIndexingFormsToken` | `IndexingFormRegistry` | Mendaftarkan formulir konfigurasi klien untuk penyedia pengindeksan pengetahuan |

## Token plugin komersial (Professional dan Enterprise)

Token publik berikut diekspor oleh plugin komersial di bawah lisensi Professional atau Enterprise.

| Subpath impor | Edisi | Token | Antarmuka layanan | Kegunaan |
| --- | --- | --- | --- | --- |
| `@nocobase/app-plugin-approvals-pro/server/tokens` | `pro` | `approvalProCapabilitiesToken` | `ApprovalProCapabilities` | Melaporkan kapabilitas persetujuan komersial dan kesiapan build frontend (juga dari `/server`) |
| `@nocobase/app-plugin-approvals-pro/server/tokens` | `pro` | `approvalDesignerToken` | `ApprovalDesignerService` | Mengelola draf dan penerbitan desainer visual online |
| `@nocobase/app-plugin-approvals-pro/server/tokens` | `pro` | `approvalDelegationsToken` | `ApprovalDelegations` | Mengelola aturan delegasi persetujuan pribadi |
| `@nocobase/app-plugin-approvals-pro/server/tokens` | `pro` | `approvalCommandsToken` | `ProDocumentCommands` | Menjalankan perintah dokumen persetujuan komersial (serah terima, pemungutan suara, dll.) |
| `@nocobase/app-plugin-approvals-pro/server/tokens` | `pro` | `approvalPrintsToken` | `ApprovalPrints` | Mengelola templat cetak dan ekspor dokumen persetujuan |
| `@nocobase/app-plugin-approvals-pro/server/tokens` | `pro` | `approvalTestRunsToken` | `PackageTestRuns` | Menjalankan dan memeriksa uji coba paket persetujuan |
| `@nocobase/app-plugin-approvals-pro/server/tokens` | `pro` | `approvalUiCodeToken` | `ApprovalUiCode` | Mengompilasi dan mengelola kode UI langkah persetujuan kustom |
| `@nocobase/app-plugin-approvals-pro/server/tokens` | `pro` | `approvalHookOutboxToken` | `HookOutbox` | Mengirimkan koneksi persetujuan eksternal dan webhook keluar |
| `@nocobase/app-plugin-audit/server/tokens` | `enterprise` | `auditStoreToken` | `AuditStore` | Menyimpan, mengkueri, dan memangkas log audit basis data |
| `@nocobase/app-plugin-audit/server/tokens` | `enterprise` | `auditExportsToken` | `AuditExports` | Membuat dan mengalirkan ekspor log audit CSV dan Excel asinkron |
| `@nocobase/app-plugin-cluster-readiness/server` | `enterprise` | `distributedStatusToken` | `DistributedStatusRegistry` | Mendaftarkan probe kesiapan multi-instans subsistem |
| `@nocobase/app-plugin-cluster-readiness/client` | `enterprise` | `distributedStatusSlotsToken` | `DistributedStatusSlots` | Mendaftarkan slot UI diagnostik kustom pada halaman Cluster Readiness |
| `@nocobase/app-plugin-department-pro/server/route-kit` | `enterprise` | `directSuperiorsToken` | `DirectSuperiors` | Mengelola garis atasan langsung dan rekonsiliasi siklus (diekspor melalui `route-kit` untuk rute yang di-eject) |
| `@nocobase/app-plugin-department-pro/server/route-kit` | `enterprise` | `changeLogExportsToken` | `ChangeLogExports` | Mengelola tugas ekspor log perubahan departemen (diekspor melalui `route-kit` untuk rute yang di-eject) |
| `@nocobase/app-plugin-deployment/server/tokens` | `enterprise` | `deploymentServiceToken` | `DeploymentService` | Mengelola paket aplikasi, node runtime, instans, dan pipeline deployment |
| `@nocobase/app-plugin-deployment/server/tokens` | `enterprise` | `deploymentOptionsToken` | `DeploymentOptions` | Membaca opsi runtime plugin deployment yang terselesaikan |
| `@nocobase/app-plugin-deployment/server` | `enterprise` | `daemonConnectionsToken` | `DaemonConnections` | Mengelola koneksi kontrol langsung ke node App Daemon jarak jauh |
| `@nocobase/app-plugin-deployment/server/hosting` | `enterprise` | `mainDeploymentNodesToken` | `MainDeploymentNodes` | Mendaftar node deployment yang tersedia pada mode hosting aplikasi utama |
| `@nocobase/app-plugin-deployment/server/hosting` | `enterprise` | `mainDeploymentHostToken` | `LocalDeploymentHost \| null` | Mengakses host deployment lokal yang terikat pada aplikasi utama |
| `@nocobase/app-plugin-deployment/client/settings` | `enterprise` | `hostingPlatformToken` | `HostingPlatform` | Menyuntikkan akses platform dan komponen integrasi ke halaman instans terkelola |
| `@nocobase/app-plugin-identity-provider/server/tokens` | `enterprise` | `identityProviderServiceToken` | `IdentityProviderService` | Layanan penyedia identitas OpenID Connect inti (juga dari `/server`) |
| `@nocobase/app-plugin-identity-provider/server/tokens` | `enterprise` | `identityApplicationAccessToken` | `IdentityApplicationAccess` | Mengevaluasi akses anggota ke aplikasi klien OIDC terhubung |
| `@nocobase/app-plugin-multi-app/server` | `enterprise` | `platformAccessServiceToken` | `PlatformAccessService` | Mengelola katalog aplikasi anak dan pemberian akses anggota |
| `@nocobase/app-plugin-multi-app/server` | `enterprise` | `platformAccessOptionsToken` | `PlatformAccessOptions` | Membaca konfigurasi akses platform Multi-app |
| `@nocobase/app-plugin-multi-portal/server/tokens` | `enterprise` | `portalCenterServiceToken` | `PortalCenterService` | Mengelola manifes portal, pengiriman perutean, dan direktori portal |
| `@nocobase/app-plugin-snowflake-worker/server/tokens` | `enterprise` | `snowflakeWorkerStoreToken` | `WorkerStore` | Membaca dan memelihara lease worker ID Snowflake klaster |

## Token route-kit untuk rute yang di-eject

Banyak plugin resmi juga mengekspos subpath `/server/route-kit` (atau `/server/route-kit/*`, `/server/picker-kit`) yang mengekspor token internal berlingkup rute (misalnya `authenticatorAdministrationToken` pada `authentication`, `notificationRuntimeToken` pada `notification`, `schedulerAdministrationToken` pada `scheduler`, `mailAssemblyInfoToken` pada `mail`, `demoWriteGuardToken` pada `demo-mode`, `daemonCredentialsToken` pada `deployment`, serta `directSuperiorsToken` dan `changeLogExportsToken` pada `department-pro`).

Subpath ini dicadangkan bagi rute yang di-eject ke dalam aplikasi melalui `pnpm nocobase plugin eject` agar file rute hasil kustomisasi tetap berbagi guard dan layanan internal milik plugin. Kode aplikasi dan plugin umum sebaiknya bergantung pada `/server`, `/server/tokens`, atau `/client`. Lihat [Kustomisasi sumber](../plugins/delivery/source-customization.md) untuk batasan eject dan aturan kompatibilitas.

## Dokumentasi terkait

- Mesin status kontainer, aturan identitas token, dan pendaftaran test double: [Container dependency injection](../framework/dependency-injection.md)
- Daftarkan dan resolusi layanan aplikasi pada server dan klien: [Server › Layanan dan container](../app/server/services-and-container.md), [Klien › Layanan dan kontainer](../app/client/services-and-container.md)
- Aturan penggunaan ulang token `route-kit` pada rute plugin yang di-eject: [Kustomisasi kode sumber](../plugins/delivery/source-customization.md)
