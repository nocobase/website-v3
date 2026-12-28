---
title: Siklus hidup startup
metaDescription: "Penjelasan mendalam mengenai siklus hidup lima fase ServiceProvider dan penghalang fase global NocoBase 3, urutan startup di runtime server, klien, dan CLI, slot host, rollback kegagalan, serta graceful shutdown."
---

NocoBase 3 memisahkan aplikasi ke dalam tiga runtime berdasarkan lingkungan eksekusinya — server, klien, dan CLI — serta memisahkan perakitan layanan, startup aplikasi, dan proses listen port host ke dalam batas yang jelas. Baik server maupun klien menggunakan model penghalang fase (*phase barrier*) `@nocobase/service-provider` yang sama, sehingga instans `Application` yang persis sama dapat berjalan sebagai proses mandiri, di dalam host terkelola, melalui perintah CLI, maupun di lingkungan pengujian tanpa port.

> [!TIP]
> Halaman ini ditujukan bagi pengembang yang ingin memahami mekanisme startup dan shutdown di balik layar, menelusuri masalah urutan startup, atau menulis `ServiceProvider` kustom. Untuk panduan langkah demi langkah menulis layanan aplikasi, lihat [Layanan server dan container](../app/server/services-and-container.md) dan [Layanan klien dan container](../app/client/services-and-container.md). Untuk mesin status container dan aturan identitas token, lihat [Container dependency injection](dependency-injection.md). Untuk hosting proses multi-app, lihat [Arsitektur App Host](app-host.md).

## Siklus hidup `ServiceProvider` dan penghalang fase

Sebuah `ServiceProvider` menghubungkan pendaftaran layanan dan manajemen siklus hidup sumber daya ke dalam aplikasi melalui lima metode standar (`register`, `boot`, `start`, `ready`, `shutdown`). `ServiceProviderRegistry` menegakkan **penghalang fase global** di seluruh provider yang terdaftar:

- **Lanjut hanya setelah semua provider melewati fase saat ini**: registry mengeksekusi fase yang sedang berjalan pada **setiap** provider sesuai urutan pendaftaran sebelum beralih ke fase berikutnya, bukan menjalankan keempat metode startup pada satu provider terlebih dahulu sebelum memulai provider berikutnya;
- **Registry dibekukan begitu startup dimulai**: setelah memasuki `registerAll()`, provider tidak dapat lagi ditambahkan secara dinamis, dan nama provider duplikat akan ditolak;
- **Shutdown dan rollback dalam urutan terbalik**: layanan bisnis yang didaftarkan belakangan selalu dimatikan sebelum infrastruktur yang menjadi ketergantungannya (seperti basis data atau penyimpanan konfigurasi), dengan melewati entri yang masih berstatus `new` atau sudah berstatus `shutdown`.

::figure service-provider-lifecycle | Siklus hidup ServiceProvider dan penghalang fase global NocoBase 3

Tanggung jawab dan batasan dari kelima hook siklus hidup adalah sebagai berikut:

| Hook | Mode eksekusi | Waktu pelaksanaan | Tanggung jawab inti | Batasan ketat |
| --- | --- | --- | --- | --- |
| `register()` | Sinkron | Fase pertama startup | Mengikat layanan melalui `instance()` / `singleton()`, serta mendaftarkan titik ekstensi seperti penyimpanan konfigurasi atau notifier | Tidak boleh ada I/O asinkron; jangan pernah membaca bagian konfigurasi writable terlalu dini di server |
| `boot()` | Asinkron | Setelah semua pemanggilan `register()` selesai | Menyelesaikan dependensi, membuka koneksi eksternal, membaca konfigurasi efektif secara penuh, mendaftarkan handler antrean, atau berlangganan event konfigurasi dan domain | Di server, `database` dan pemasangan penyimpanan konfigurasi selesai lebih dahulu sebelum provider bisnis dijalankan |
| `start()` | Asinkron | Setelah slot host (perakitan rute atau pembekuan konfigurasi render) selesai | Memulai consumer antrean, penjadwal, listener berumur panjang, dan sinkronisasi locale dokumen klien | Semua layanan telah menyelesaikan `boot()` dan rute atau konfigurasi render sudah difinalisasi |
| `ready()` | Asinkron | Setelah semua pemanggilan `start()` selesai | Menjalankan hook pasca-start dan finalisasi startup yang mensyaratkan semua layanan sudah aktif | Hanya menandakan kesiapan internal aplikasi, bukan bahwa port jaringan eksternal sudah menerima koneksi |
| `shutdown()` | Asinkron terbalik | Graceful shutdown atau rollback otomatis saat startup gagal | Menghentikan timer, berhenti berlangganan listener, dan menutup koneksi privat yang dibuat oleh provider ini | Gunakan `resolveIfCreated()` agar tidak membuat instans saat teardown, tutup hanya sumber daya milik sendiri, toleransi inisialisasi parsial, dan jangan pernah menelan galat |

Di antara `bootAll()` dan `startAll()`, setiap runtime menyisipkan **slot host**-nya masing-masing: server merakit middleware HTTP dan pohon rute, sementara klien membekukan konfigurasi rendernya serta menjalankan validasi runtime, sehingga kontrak aplikasi terkunci sebelum worker latar belakang atau rendering awal dimulai.

## Tiga runtime dan urutan startup

Setiap runtime memiliki model proses dan strategi startup yang berbeda sambil mempertahankan isolasi ketat antara proses server dan batas browser (setiap runtime memiliki container independen; objek di memori tidak pernah dibagikan lintas jaringan):

| Runtime | Paket inti dan kelas entri | Lingkungan host | Mode startup dan tanggung jawab |
| --- | --- | --- | --- |
| Server | `@nocobase/app-server` (`Application`) | Proses Node.js | Menjalankan penjaga startup, `bootAll` dua tahap (basis data dan penyimpanan konfigurasi lebih dahulu), perakitan rute, startup layanan latar belakang, dan pembuatan data contoh yang toleran terhadap kegagalan |
| Klien | `@nocobase/app-client` (`ClientApplication`) | Halaman browser | Mem-parsing konfigurasi awal yang disuntikkan, menjalankan layanan melalui mesin status, membekukan konfigurasi render, lalu menyerahkan kendali ke React untuk memasang root |
| CLI | `@nocobase/app-cli` (`AppCommand`) | Proses terminal | Menemukan direktori root aplikasi, memangkas pohon perintah sesuai lingkungan eksekusi, dan membuat `Application` server secara lazy hanya ketika perintah memanggil `withApp()` secara eksplisit |

::figure startup-lifecycle | Garis waktu startup server dan batas tiga runtime NocoBase 3

### Server: perakitan berlapis, startup lima langkah, dan batas host

Server membagi pipeline eksekusinya menjadi tiga lapisan: **perakitan runtime** → **startup internal aplikasi** → **listen port host**.

1. **Perakitan runtime**: `server/runtime.ts` memanggil `defineAppRuntime()` untuk mendeklarasikan konfigurasi, plugin, provider aplikasi, rute, dan override; `resolveAppRuntime()` menyelesaikan path, variabel lingkungan, dan sumber deployment ke dalam konteks runtime; `createApp()` menginstansiasi `Application` (konstruktornya sudah mendaftarkan provider bawaan framework untuk factory pengirim email, penyimpanan konfigurasi dan notifier, router root, serta transport realtime default) dan mengumpulkan kontribusi plugin serta aplikasi; terakhir, `startApplicationInScope(scope, app)` mendaftarkan disposer `app.shutdown()` yang terdeduplikasi pada scope host sebelum memanggil `await app.start()`.
2. **Startup internal aplikasi (lima langkah inti)**: pemanggilan pertama `app.start()` melakukan memoisasi `startPromise` dan melangkah secara ketat melalui lima tahap berikut:

| Tahap | Aksi inti | Alasan dan batasan |
| --- | --- | --- |
| 1. Penjaga startup | `validateConfig({ storeIndependent })` dan `enterRunningApplication(paths)` | Saat penyimpanan konfigurasi didukung, hanya aturan `bootstrap` yang divalidasi lebih dulu (`error` langsung memblokir startup; peringatan ditunda). Memeriksa `config.raw()` untuk bagian `drive` atau `database` tanpa memicu pembacaan dini; jika ada, mengambil kunci penyimpanan bersama (*shared storage lock*) dan langsung melempar `RESTORE_IN_PROGRESS` saat pemulihan cadangan sedang berlangsung |
| 2. Pendaftaran sinkron | `registerProviders()` | Memanggil `providerRegistry.registerAll()` untuk membekukan registry; saat menggunakan handler WebSocket default dengan router root yang terikat, mendaftarkan rute realtime secara sinkron. Ketika tidak ada penyimpanan konfigurasi yang dikonfigurasi, langsung menjalankan `registerLocales()` setelahnya |
| 3. `bootAll` dua tahap | `bootAll({ first: '@nocobase/app-server/database', afterFirst })` | Karena penyimpanan konfigurasi default berada di basis data aplikasi, provider basis data harus menjalankan `boot` terlebih dahulu untuk membuka koneksi dan menerapkan migrasi. Berikutnya, `afterFirst` menjalankan `attachConfigStore()` (memasang penyimpanan dan menjalankan validasi konfigurasi penuh) diikuti `registerLocales()` (mengunci bahasa default). Terakhir, semua provider yang tersisa mengeksekusi `boot()` sesuai urutan dan peringatan konfigurasi startup yang ditunda dicatat ke log (lihat [Pemuatan konfigurasi](configuration-loading.md) untuk detail konfigurasi dua fase) |
| 4. Slot perakitan rute | `registerRoutes()` | Dijadwalkan setelah `boot()` dan sebelum `start()` agar factory rute dapat membaca layanan yang sudah di-boot dan konfigurasi lengkap secara aman, sekaligus mengunci tabel perutean sebelum tugas latar belakang atau trafik masuk. Menegakkan pemeriksaan rute duplikat dan perencanaan override sebelum pemasangan, serta memasang `/api` (termasuk `/swagger` dan `/cli`) sebelum rute root agar catch-all SPA tidak pernah menelan path API yang tidak dikenal. Lihat [Perakitan plugin](plugin-assembly.md) dan [Spesifikasi HTTP API](../reference/http-api.md) untuk detail middleware dan override |
| 5. Start, ready, dan data contoh | `startAll()` → `readyAll()` → pemeriksaan langganan → `buildSampleData()` | Memulai antrean, penjadwal, dan listener event, memeriksa peringatan konfigurasi ketika langganan pembaruan langsung dideklarasikan tanpa listener, serta membangun data contoh melalui `sampleDataToken`. Kegagalan data contoh hanya mencatat galat dan tidak pernah memblokir startup; proses ini dapat dijalankan ulang nanti dengan `nocobase db sample` |

3. **Titik masuk permintaan dan batas listen port host**: `Application` mengekspos `app.fetch` dan `app.websocket` yang netral terhadap host, dan keduanya otomatis melakukan `await this.start()` sebelum meneruskan permintaan. Karena keduanya berbagi `startPromise` yang dimemoisasi, permintaan awal yang datang bersamaan menunggu proses startup yang sama hingga selesai. `Application` sendiri tidak membuka port TCP dan tidak mendaftarkan listener sinyal OS — pengikatan port, server HTTP, upgrade WebSocket, dan manajemen proses sepenuhnya menjadi tanggung jawab host (seperti proses mandiri `server/standalone.ts` atau hosting terkelola `@nocobase/app-host`; lihat [Arsitektur App Host](app-host.md) dan [Ringkasan deployment produksi](../../manual/operations/deployment/overview.md)).

### Klien: mesin status, pembekuan konfigurasi, dan batas rendering React

Di browser, klien mem-parsing konfigurasi yang disuntikkan secara terkendali, menjalankan layanan frontend, dan membekukan konfigurasi render, lalu menyerahkan kendali ke React hanya setelah seluruh tahap mencapai `started`:

1. **Parsing konfigurasi awal yang disuntikkan**: `resolveAppRuntime()` membaca payload shell (`config`) dan daftar izin publik (`public`) dari `<script id="nocobase-runtime-config" type="application/json">` di DOM (di-cache per elemen DOM agar tidak diparsing berulang), membangun `AppClientConfig` dan `I18nRuntime`, serta menggabungkan provider, rute, dan ekstensi UI dari aplikasi maupun plugin.
2. **Mesin enam status dan pembekuan konfigurasi**: `ClientApplication` sudah mendaftarkan provider inti bawaannya (menyediakan `apiClientToken`, `realtimeClientToken`, sinkronisasi locale dokumen, dan pemutusan koneksi saat shutdown) serta melacak enam status: `created`, `starting`, `started`, `failed`, `shutting-down`, dan `shutdown`. Memanggil `app.start()` mengeksekusi `registerAll()` → `bootAll()` → `Object.freeze(createRenderConfig(this))` → `runtime.validate?.(this)` → `startAll()` → `readyAll()`, lalu masuk ke `started`. Mengakses `app.renderConfig` sebelum `started` langsung melempar galat.
3. **Batas pemasangan React dan router pengujian**: titik masuk frontend menunggu `await app.start()` berhasil sebelum memasang `<AppClientRoot app={app} />`; jika startup atau pemasangan melempar galat, klien mematikan aplikasi dan menampilkan halaman galat. Di dalam `AppClientRoot`, pohon komponen bersarang dengan urutan `BrowserRouter` → `AppClientProviders` (berisi `ClientApplicationContext`, `NavigationGuardProvider`, `reactProviders` berurutan, dan `QueryClient` terisolasi) → pohon rute. Karena `AppClientRoot` sudah menyertakan `BrowserRouter`, pengujian yang menyediakan router sendiri (seperti `MemoryRouter`) harus memasang `AppClientProviders` secara langsung. Lihat [Halaman dan menu](../app/client/pages-and-menus.md) dan [Pengujian](../plugins/delivery/testing.md) untuk deklarasi halaman dan helper pengujian klien.

### CLI: deteksi root, pemangkasan perintah, dan startup lazy

`@nocobase/app-cli` mengumpulkan perintah bawaan, aplikasi, dan plugin ke dalam satu pohon perintah dengan satu tujuan desain utama: **jangan pernah membayar biaya startup server penuh ketika suatu perintah tidak membutuhkannya**.

- **Deteksi root dan pemangkasan perintah**: `runAppCli()` mencari direktori target sesuai urutan prioritas — `options.root` (artefak hasil build menemukan lokasinya sendiri tanpa CLI global atau `pnpm`) > `NOCOBASE_APP_ROOT` (menetapkan direktori aplikasi secara eksplisit sambil mempertahankan `cwd` pemanggil agar path flag relatif tetap diselesaikan secara akurat) > menelusuri ke atas dari `process.cwd()` hingga `package.json` terdekat — lalu mengklasifikasikannya berdasarkan bidang `nocobase`:

| Kondisi deteksi | Jenis lokasi (`AppLocationKind`) | Cakupan perintah yang dimuat |
| --- | --- | --- |
| `nocobase.buildTarget` ada | `deployment` (artefak `dist/` hasil build) | Hanya memuat perintah runtime dan `commands` runtime plugin; secara otomatis mengecualikan topik pengembangan dan perintah dev plugin |
| `nocobase.templateKind` ada | `source` (ruang kerja kode sumber) | Memuat perintah runtime dan pengembangan sekaligus perintah dev plugin |
| Keduanya tidak ada | `none` (di luar aplikasi) | Mengecualikan topik yang memerlukan konteks aplikasi, hanya mempertahankan perintah mandiri atau perintah yang menerima target eksplisit |

- **Inisialisasi lazy tiga tingkat melalui `AppCommand.withApp()`**: penemuan perintah, daftar perintah, `--help`, dan pembacaan `this.rootDir` memiliki overhead inisialisasi nol dan tidak pernah menginstansiasi `Application` maupun membuka koneksi basis data (karena itu modul perintah harus menghindari efek samping basis data atau jaringan di level teratas modul). Perintah yang membutuhkan aplikasi memanggil `this.withApp(async ({ app, env }) => ...)` untuk membuat `Application` **yang belum distart** secara lazy:
  - Hanya membaca konfigurasi atau menyelesaikan layanan ringan: panggil `app.registerProviders()`, tambahkan `app.attachConfigStore()` saat membaca dari basis data yang sudah dimigrasi;
  - Membutuhkan siklus hidup penuh atau layanan latar belakang: panggil `await app.start()`.
- **Pembersihan otomatis dan perlindungan galat**: baik callback berhasil maupun melempar galat, `withApp()` selalu menjalankan `app.shutdown()` (termasuk instans yang baru terbentuk sebagian akibat kegagalan di tengah pembuatan) diikuti oleh `runtime.scope.destroy()`. Galat yang muncul selama pembersihan dicatat sebagai peringatan melalui `onCleanupFailure`, sehingga tidak pernah mengubah perintah yang berhasil menjadi gagal ataupun menutupi galat bisnis aslinya. Lihat [Menulis perintah aplikasi](../app/cli/app-commands.md), [Ekstensi CLI](../plugins/extensions/cli.md), dan [Referensi CLI](../reference/cli.md) untuk panduan penulisan dan daftar perintah.

## Rollback kegagalan, pembersihan scope, dan graceful shutdown

Ketika startup gagal di tengah jalan atau host menerima sinyal penghentian, registry, scope host, dan instans aplikasi berkoordinasi untuk melepas sumber daya yang telah dialokasikan dalam urutan terbalik.

### Rollback otomatis pada `ServiceProviderRegistry.shutdownAfterFailure`

- **Rollback fase asinkron server**: di dalam `ServiceProviderRegistry`, setiap kali `bootAll()` (termasuk provider `first`, callback `afterFirst`, atau provider lainnya), `startAll()`, atau `readyAll()` melempar galat, registry menandai entri yang gagal dan dirinya sendiri sebagai `failed`, lalu memanggil `shutdownAfterFailure(startupError)` untuk menjalankan `shutdown()` dalam urutan terbalik, melewati entri yang masih berstatus `new` atau sudah `shutdown`. Jika proses rollback itu sendiri melempar galat, sebuah `AggregateError` berisi `[startupError, shutdownError]` akan dilempar; jika rollback selesai tanpa galat, `startupError` asli dilempar kembali.
- **Rollback seluruh fase klien**: `ClientApplication.startApplication()` membungkus seluruh jalur startup — termasuk `registerAll()` dan `createRenderConfig()` — di dalam handler luar yang bertransisi ke `failed` dan menjalankan aturan rollback terbalik serta agregasi `AggregateError` yang persis sama.

### `AppScopeLifecycle` dan pembersihan scope host

Sinyal pembatalan tingkat host dan pembersihan sumber daya eksternal di server dikelola oleh `AppScopeLifecycle`. `scope.destroy()` dideduplikasi menggunakan `onceAsync` sehingga pemanggilan berulang berbagi proses teardown yang sama dan berakhir dalam empat langkah (pendaftaran hook baru ditolak begitu penghancuran dimulai):

1. Memanggil `abortController.abort(abortReason)` untuk memberi tahu seluruh tugas asinkron yang memantau `scope.signal` agar membatalkan eksekusi;
2. Menjalankan handler `onBeforeDestroy` dalam urutan pendaftaran **maju**, mengumpulkan seluruh galat tanpa berhenti pada kegagalan pertama;
3. Menjalankan entri `registerDisposer` dalam urutan pendaftaran **terbalik** (masing-masing dideduplikasi melalui `onceAsync` dan diberi label nama sumber dayanya jika terjadi galat);
4. Mengagregasi galat: melempar ulang satu galat secara langsung, atau menggabungkan beberapa galat ke dalam `AggregateError`.

Karena `startApplicationInScope(scope, app)` mendaftarkan `app.shutdown()` sebagai disposer scope sebelum memanggil `app.start()`, meskipun server gagal pada tahap sinkron `registerAll()` atau `registerRoutes()`, penghancuran scope host tetap menjalankan seluruh rantai pembersihan.

### Konvergensi idempoten dan aturan pembersihan untuk `Application.shutdown()`

`Application.shutdown()` di server menggunakan `shutdownPromise` untuk menjamin idempotensi dan berhenti dengan aman dalam tiga langkah:

1. `await this.startPromise?.catch(() => undefined)`: menunggu startup yang sedang berlangsung hingga tuntas agar shutdown tidak pernah berpacu (*race*) dengan startup;
2. `await this.providerRegistry.shutdown()`: mematikan seluruh provider yang telah diinisialisasi dalam urutan pendaftaran terbalik, menggabungkan beberapa galat ke dalam `AggregateError`;
3. Melepaskan `this.releaseStorage` (kunci penyimpanan bersama) secara tanpa syarat di dalam blok `finally` agar handle kunci tidak pernah bocor meski teardown provider gagal.

Saat mengimplementasikan `ServiceProvider.shutdown()`, selain mengikuti aturan di [Container dependency injection](dependency-injection.md) — menggunakan `resolveIfCreated()` agar tidak memicu instansiasi saat shutdown dan hanya melepaskan sumber daya milik provider ini — Anda juga harus **menoleransi status yang baru terinisialisasi sebagian dan tidak pernah menelan galat secara diam-diam**, agar kegagalan teardown yang sesungguhnya dapat merambat naik sehingga registry dan host dapat menentukan kode keluar yang tepat.

## Dokumentasi terkait

- Mesin status container, identitas token, dan test double: [Container dependency injection](dependency-injection.md)
- Perakitan plugin tiga runtime, konflik rute, dan override: [Perakitan plugin](plugin-assembly.md)
- Penggabungan konfigurasi lima lapisan, pemuatan dua fase, dan pemuatan ulang langsung: [Pemuatan konfigurasi](configuration-loading.md)
- Isolasi multi-app, scope terkelola, dan manajemen proses: [Arsitektur App Host](app-host.md)
- Tanggung jawab paket inti dan daftar plugin templat default: [Paket inti dan plugin](../reference/packages-and-plugins.md)
- Token layanan bawaan framework: [Service token](../reference/service-tokens.md)
- Opsi konfigurasi server default dan variabel lingkungan: [Referensi konfigurasi](../reference/configuration.md)
