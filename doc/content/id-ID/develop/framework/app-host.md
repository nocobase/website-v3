---
title: Arsitektur App Host
metaDescription: "Penjelasan mendalam mengenai kontrak pemisahan host NocoBase 3 (AppInstance dan AppScope), empat model hosting dan spektrum isolasinya, pagar pengaman penulisan kode yang aman bagi host, pelapisan penyimpanan App Host dan tata kelola memori sesuai kebutuhan, backend kontainer Docker, serta arsitektur node jarak jauh Enterprise."
---

NocoBase 3 sepenuhnya memisahkan instans bisnis `Application` dari proses listen port jaringan dan pengawasan proses. Tanpa mengubah satu baris kode pun, keluaran `dist/` yang sama dari `pnpm build` dapat berjalan sebagai satu proses mandiri, tertanam di dalam host multi-app open-source `@nocobase/app-host` untuk hosting sesuai kebutuhan, beralih ke backend kontainer Docker, atau diorkestrasi lintas node jarak jauh Enterprise dari control plane terpusat.

> [!TIP]
> Halaman ini ditujukan bagi arsitek sistem dan pengembang yang ingin memahami mekanisme hosting multi-app serta batasan penulisan kode yang aman bagi host. Untuk urutan startup internal aplikasi dan pembersihan scope, lihat [Siklus hidup startup](startup-lifecycle.md). Untuk panduan runtime produksi satu node dan deployment klaster, lihat [Deployment](../app/deployment.md). Untuk operasional platform multi-app dan multi-tenant Enterprise, lihat [Multi-app](../../manual/platform/multi-app.md) dan [Ringkasan multi-tenant](../../manual/platform/multi-tenant/overview.md).

## Kontrak pemisahan host dan empat model hosting

Mengabstraksikan titik masuk permintaan dan hook siklus hidup host ke dalam dua kontrak — `AppInstance` dan `AppScope` — membuat kode aplikasi dapat berfokus murni pada logika runtime bisnis tanpa terikat pada pengikatan port maupun topologi hosting:

::figure app-host-architecture | Kontrak pemisahan host, empat model hosting, dan pelapisan penyimpanan NocoBase 3

### Empat model hosting dan spektrum isolasi

Keempat model menjalankan artefak hasil kompilasi yang persis sama, membentuk spektrum yang jelas antara kekuatan isolasi, latensi cold start, dan kepadatan per mesin:

| Model hosting | Paket inti / titik masuk | Edisi | Tingkat isolasi | Cold start dan kepadatan | Paling cocok untuk |
| --- | --- | --- | --- | --- | --- |
| **Proses tunggal mandiri** | `server/standalone.ts` | Community | Proses OS khusus | Selalu residen (tanpa cold start), satu aplikasi per proses | Produksi satu aplikasi standar, replika horizontal Docker / K8s |
| **Host multi-app dalam proses** | `@nocobase/app-host` | Community | Isolasi kooperatif dalam proses (container dan volume data terpisah, berbagi proses dan cache modul) | Cold start hitungan detik; kepadatan tinggi hingga puluhan sampai ratusan aplikasi bertrafik rendah per mesin | Hosting multi-sistem internal, aplikasi tepercaya berfrekuensi rendah atau diakses berkala |
| **Backend kontainer Docker** | `@nocobase/app-host-docker` | Community | Isolasi kuat tingkat kontainer (proses dan batas hak akses terpisah) | Cold start tingkat kontainer, kepadatan sedang | Aplikasi tidak tepercaya, beban kerja multi-tenant, atau isolasi sumber daya dan kredensial yang ketat |
| **Daemon node jarak jauh** | `@nocobase/app-daemon` | Ekstensi Enterprise | Isolasi fisik / proses lintas server | Penskalaan elastis multi-node | Platform multi-app Enterprise dan orkestrasi multi-tenant lintas host |

### Kontrak dua arah `AppInstance` / `AppScope` dan perutean sempit

Templat aplikasi default menyertakan dua titik masuk server yang berbagi `server/runtime.ts` dan `server/app.ts` yang sama:

- **Titik masuk proses mandiri (`server/standalone.ts`)**: membangun `AppScope` sendiri, memasang path dasar publik (dengan `proxy` tingkat listener opsional), menjalankan server HTTP / WebSocket Node, serta mendengarkan sinyal terminasi OS.
- **Titik masuk host tertanam (`server/embedded.ts`)**: mengekspor factory standar `createServer(scope)`, yang mengeksekusi `resolveAppRuntime()` → `createApp()` → `startApplicationInScope()` (mengikat `app.shutdown()` ke disposer scope host sebelum memulai aplikasi).

Kedua kontrak inti tersebut didefinisikan di `@nocobase/app-server/runtime` (App Host hanya mengimpor deklarasi tipenya dan tidak pernah terikat ke implementasi runtime bisnis):

| Kontrak | Pemilik | Anggota inti dan tanggung jawab |
| --- | --- | --- |
| `AppInstance` | Aplikasi (diimplementasikan oleh `Application`) | Handler Web Fetch `fetch`, pengakses konfigurasi `config`, handler realtime opsional `websocket` (dibagikan antara host dan aplikasi melalui `@nocobase/app-websocket`) |
| `AppScope` | Disediakan oleh Host | `id`, `basePath`, `mode` (`'embedded' \| 'standalone'`); hook siklus hidup `signal`, `onBeforeDestroy()`, dan `registerDisposer()`; `paths`, `env`, `configPath`, `managedConfig`, `logging`, serta `restartOrchestrator` opsional (hanya disuntikkan oleh Host dalam proses satu node) |

Lihat [Siklus hidup startup](startup-lifecycle.md) untuk langkah teardown urutan terbalik saat penghancuran scope. App Host menyempitkan kepemilikan rute yang di-host ke tepat dua aturan:

- `/<app>/assets/*` melayani `dist/client/assets/*` (dapat dilepas langsung ke Nginx, CDN, atau penyimpanan objek);
- `/<app>/*` menghapus awalan `/<app>` dan meneruskannya ke `dist/server/embedded.js` (permintaan eksternal `/demo/api/info` tiba di aplikasi sebagai `/api/info`, dan path WebSocket menghapus awalan dengan cara yang sama; saat `hostname` khusus dikonfigurasi, permintaan di bawah domain tersebut tiba berakar di `/`).

Perlu diingat: `dist/client/index.html` **bukan** berkas fallback host statis. HTML entri SPA memerlukan penyuntikan konfigurasi runtime dinamis dan penulisan ulang `publicBasePath`, sedangkan callback autentikasi dan pengalihan juga ditangani oleh `dist/server/embedded.js`.

### Pagar pengaman penulisan kode bagi pengembang aplikasi dan plugin

Agar kode dapat berjalan mandiri sekaligus tertanam dengan aman di dalam App Host (mendukung cold start, penghentian saat idle, pembaruan konfigurasi langsung, dan rotasi bertahap), ikuti lima pagar pengaman berikut:

1. **Jangan pernah menyimpan status bisnis atau koneksi bersama di level teratas modul**: satu proses menjalankan banyak instans aplikasi (bahkan beberapa revisi dari aplikasi yang sama); isolasi setiap instans layanan dan pool koneksi di dalam `Application.container` alih-alih mengandalkan variabel global tingkat modul.
2. **Jangan pernah mengasumsikan proses selalu residen selamanya**: instans ter-host dapat dimatikan kapan saja saat menganggur dan mengalami cold start pada permintaan berikutnya; simpan status apa pun yang harus bertahan antar-permintaan di basis data atau `paths.storageDir`.
3. **Jangan pernah menyajikan `dist/client/index.html` dari hosting statis**: hanya `assets/` ber-hash yang boleh diletakkan di CDN; titik masuk HTML wajib selalu disajikan oleh server aplikasi.
4. **Jangan pernah mengandalkan pembacaan `.env` implisit dalam mode tertanam**: host tidak memuat berkas `.env` dari direktori kerja; variabel lingkungan disuntikkan secara eksplisit melalui `scope.env`.
5. **Hubungkan setiap sumber daya eksternal ke hook teardown**: selalu lepaskan timer, consumer antrean, langganan, dan koneksi privat di dalam `ServiceProvider.shutdown()` atau `scope.registerDisposer()` agar penghentian idle dan rotasi host tidak pernah membocorkan handle.

## Pelapisan penyimpanan dan dua mode operasi

`@nocobase/app-host` memisahkan kode immutable, volume data yang dapat berubah, dan status control plane ke dalam empat direktori dengan siklus hidup independen (terlihat pada bagian bawah diagram arsitektur di atas) serta menerapkan pemeriksaan keamanan arsip yang ketat:

- **Verifikasi arsip dan ekstraksi aman (`apps/artifacts/`)**: mendukung sistem berkas lokal atau penyimpanan objek S3. Arsip dipindai sebelum diekstrak untuk menolak symlink, berkas khusus, path absolut, penelusuran `..`, dan path metadata cadangan; hashing dan ekstraksi berjalan serial dalam worker dengan timeout idle dan total serta coba ulang baca otomatis.
- **Revisi beralamat konten dan rollback instan (`apps/revisions/`)**: arsip diverifikasi dengan SHA-256 lalu dibongkar ke `<appId>/<sha256>/`, mengalihkan versi aktif melalui penunjuk atomik `.active-revision`. Instans yang sedang berjalan tetap terpaku pada direktori revisi saat peluncurannya tanpa terpengaruh penggantian; 3 revisi terbaru dipertahankan untuk rollback instan sementara revisi lebih lama dipangkas di latar belakang.
- **Isolasi volume data dan cadangan (`apps/volumes/`)**: mengisolasi berkas konfigurasi, `storage/` aplikasi, dan log runtime per `<appId>/`. Direktori `backups/` dalam proses berada di luar `storage/` agar cadangan tidak pernah bersarang di dalam dirinya sendiri, dan tetap utuh meskipun aplikasi masuk ke mode dormant dan membuang kode yang sudah dibongkar.

Host mengunci mode operasinya saat startup melalui `APP_HOST_MODE` (atau `host.mode`) sepanjang masa hidup proses; **Host terkelola tidak pernah diam-diam kembali ke pemindaian direktori lokal jika control plane-nya terputus**:

- **Mode Standalone (default)**: memindai direktori revisi lokal untuk menemukan entri `<appId>` dan menjalankan setiap aplikasi secara lazy pada permintaan pertama.
- **Mode Managed**: dibangun untuk control plane platform. Port HTTP-nya hanya mempertahankan probe liveness dan readiness minimal tanpa API manajemen; seluruh perintah orkestrasi mengalir melalui kanal IPC Node terautentikasi yang dibangun oleh `AppHostSupervisor`, yang secara otomatis me-restart proses anak yang crash dengan backoff eksponensial dan memutar ulang set deployment terbaru.

Mode Managed menyediakan lima kapabilitas control plane inti:

| Kapabilitas control plane | Mekanisme inti |
| --- | --- |
| **Isolasi `HostScope`** | Set deployment dan spesifikasi terikat ke satu scope terisolasi; operasi lintas scope langsung ditolak, dan kredensial pull tidak pernah ditulis ke definisi aplikasi maupun disk |
| **`operationId` idempoten dan jurnal** | Deployment, pencadangan, dan pemulihan dalam satu scope berjalan paling banyak sekali per `operationId`, menyimpan hasil di bawah `control/` agar status tetap dapat diperiksa lintas restart |
| **Pemulihan inkremental dan parsial** | Membangun ulang registry dari revisi yang sudah terpasang secara lokal saat startup tanpa mengunduh atau mengekstrak ulang arsip; mendukung pemulihan parsial untuk mengisolasi satu entri bermasalah tanpa mengganggu aplikasi yang sehat |
| **Publikasi prapemeriksaan konfigurasi online** | Menjalankan `config.preview()` dalam antrean per aplikasi (mendukung publikasi live-only atau penuh), mencadangkan konfigurasi sebelumnya secara otomatis sebelum menulis, dan melakukan rollback otomatis jika pemuatan ulang gagal (lihat [Pemuatan konfigurasi](configuration-loading.md) untuk rekonsiliasi dasarnya) |
| **Pencadangan dan pemulihan terorkestrasi Host** | Memanggil perintah CLI `backup` milik aplikasi sendiri, memverifikasi integritas arsip serta konsistensi konfigurasi secara online sebelum memulihkan, dan mendukung `--files-only` untuk aplikasi dengan basis data eksternal mandiri |

## Aktivasi sesuai kebutuhan, penganggaran memori, dan rotasi bertahap

Untuk menghosting puluhan hingga ratusan aplikasi berfrekuensi rendah secara andal dalam memori terbatas, App Host menyatukan transisi siklus hidup, perlindungan badai cold start, dan tata kelola memori:

::figure app-host-lifecycle-budget | Siklus hidup empat status sesuai kebutuhan dan tata kelola anggaran memori App Host

### Siklus hidup empat status dan perlindungan badai cold start

Loop eviksi latar belakang (setiap 60 detik secara default) menggerakkan aplikasi melintasi empat status: `dormant` (khusus Managed: menghapus kode yang dibongkar sambil mempertahankan volume data; permintaan aset statis membongkar ulang berkas sesuai kebutuhan tanpa menjalankan runtime), `stopped` (menghentikan instans sambil mempertahankan kode yang dibongkar), `starting`, dan `running`. Permintaan HTTP yang sedang diproses, WebSocket yang terbuka, `activation: 'eager'`, atau `idleTtlMs: 0` mengecualikan aplikasi dari penghentian idle.

Tiga perlindungan menjaga jendela cold start:

- **Waktu tunggu browser vs. API yang dibedakan**: navigasi halaman browser menunggu selama `activationHoldMs` (default 1,5 detik) sebelum menerima halaman tunggu 503 yang memuat ulang otomatis; permintaan API dan WebSocket menunggu hingga `activationWaitMs` (default 60 detik) sebelum mengembalikan 503 beserta `Retry-After`.
- **Pemutus sirkuit kegagalan**: setelah aktivasi gagal, respons galat dikembalikan langsung selama 10 detik untuk mencegah lonjakan coba ulang memicu stampede.
- **Penjaga penolakan bangun (*rejected-wake guard*)**: permintaan yang mengembalikan `401` atau `403` tidak menyegarkan stempel waktu aktivitas terakhir. Begitu aplikasi berhenti karena idle, polling latar belakang yang membawa kredensial `Authorization` atau `X-API-Key` yang cocok dengan penolakan sebelumnya langsung menerima 503 beserta `Retry-After` alih-alih membangunkan aplikasi berulang kali. Host hanya menyimpan himpunan sidik jari SHA-256 terbatas di memori dan tidak pernah menggunakannya sebagai cache autentikasi.

### Admisi anggaran memori serial dan tata kelola kapasitas dua lapisan

Cold start dalam proses dieksekusi **secara serial**, mengambil sampel memori aktual sebelum memuat modul dan **tidak pernah memaksa GC**, dikendalikan oleh `host.memoryBudget`:

| Parameter | Default | Peran |
| --- | --- | --- |
| `targetRatio` | `0.7` | Rasio anggaran heap V8, mensyaratkan `heapUsed + appMemoryMb <= heapLimit * targetRatio` |
| `appMemoryMb` | `320` | Ruang cadangan memori per cold start (MiB) |
| `reserveMb` | `0` | Cadangan tambahan untuk OS dan proses utama (menggabungkan memori tersedia sadar cgroup dan `MemAvailable` Linux) |
| `rssBudgetMb` | `0` | Batas atas RSS proses opsional (diperiksa terpisah bila tidak nol) |
| `startupTimeoutMs` | `120000` | Batas waktu untuk satu cold start (ms) |
| `maxPendingStarts` | `32` | Jumlah gabungan maksimum cold start yang sedang berjalan dan mengantre |
| `maxActiveApps` | tidak diatur | Batas opsional jumlah aplikasi aktif bersamaan |

Ketika kapasitas habis, dua lapisan tata kelola aktif secara berurutan:

1. **Eviksi idle aman (`host.evictIdleOnCapacity`, aktif secara default)**: mengeviksi aplikasi idle aman yang paling lama tidak diakses terlebih dahulu (mengecualikan aplikasi yang baru diakses, aplikasi dengan permintaan berjalan atau WebSocket terbuka, aplikasi yang sedang starting, dan aplikasi residen); jika kapasitas masih tidak mencukupi, mengembalikan 503 `APP_CAPACITY_EXCEEDED` beserta `Retry-After`.
2. **Rotasi Host bertahap (`prepareRotation`)**: Node.js tidak dapat membongkar cache modul ESM / CJS yang sudah diimpor, sehingga menghentikan aplikasi saja tidak dapat merebut kembali seluruh memori. Begitu control plane secara konsisten mengamati penolakan memori bersamaan dengan akumulasi revisi tidak aktif yang masih dimuat, control plane menjeda pemuatan revisi baru, memanggil `prepareRotation` untuk mengunci lease ingress secara sinkron dan menguras respons yang sedang berjalan (mengembalikan 503 beserta `Retry-After` untuk permintaan baru), lalu pulih secara inkremental per scope setelah restart, dijaga dengan pembatas laju agar tidak terjadi osilasi.

## Backend aktivasi kontainer Docker

`@nocobase/app-host-docker` mengganti backend aktivasi ke kontainer Docker terisolasi sambil menggunakan kembali seluruh mesin status App Host, start/stop sesuai kebutuhan, mode dormant, dan orkestrasi pencadangan:

- **Hak akses minimum dan isolasi kredensial**: karena backend Docker memegang kredensial Docker Engine lokal, **berbagi proses Host yang sama dengan aplikasi dalam proses yang tidak tepercaya dilarang secara default** — jalankan sebagai proses `app-host-docker` khusus di produksi. Kontainer aplikasi tidak pernah memasang soket Docker, membuang semua Linux Capabilities, berjalan dengan `no-new-privileges`, dan hanya menerima variabel lingkungan yang diperlukan; kredensial pull registry tidak pernah ditulis ke disk maupun definisi aplikasi.
- **Keterjangkauan dua topologi dan deployment tanpa jeda `start-first`**: saat Host berjalan di OS host, kontainer hanya terikat ke `127.0.0.1` pada port efemeral; saat Host berjalan di dalam kontainer pada Engine yang sama, ia otomatis bergabung ke jaringan bersama `nb-apps` untuk menjangkau port kontainer `13000` secara langsung. Deployment menarik image hasil build CI secara ketat berdasarkan digest platform (tidak pernah mem-build di host), meluncurkan kontainer baru berdampingan dengan yang lama, memverifikasi `<basePath>/api/healthz` dan keterjangkauannya, mengalihkan trafik secara atomik, lalu menguras dan menghapus kontainer lama (menyimpan hingga 3 image historis per aplikasi).
- **Ingress terpadu, adopsi pasca-restart, dan cadangan sekali pakai**: Host sendiri bertindak sebagai reverse proxy streaming HTTP dan WebSocket untuk perutean berbasis path maupun subdomain. Saat keluar, Host melakukan `detach` agar kontainer tetap melayani tanpa putus, dan Host berikutnya langsung mengadopsi kontainer yang sehat melalui penamaan deterministik. Pencadangan, pemulihan, dan penghapusan berjalan dalam kontainer sekali pakai menggunakan image rilis yang sesuai lalu dihapus saat selesai (penghapusan cadangan berjalan dengan jaringan nonaktif dan hanya memasang volume cadangan khusus).

## Daemon node jarak jauh Enterprise (App Daemon)

> [!NOTE] Ekstensi Enterprise
> `@nocobase/app-daemon` adalah komponen hosting lintas node untuk platform multi-app dan multi-tenant Enterprise. Komponen ini berjalan pada server Linux atau macOS jarak jauh (memerlukan Node.js 24+), mengawasi App Host dalam proses yang terkelola di setiap server, dan memungkinkan aplikasi Main mengorkestrasi aplikasi anak serta instans tenant lintas mesin.

Jaminan arsitektur intinya mencakup empat bidang:

- **Pendaftaran token sekali pakai dan pemisahan tiga alamat**: installer memverifikasi arsip dan mendaftarkan node menggunakan token sekali pakai (tidak pernah ditulis ke disk). Konfigurasi memisahkan secara bersih alamat listen Host lokal, alamat kontrol internal yang dapat dijangkau oleh Main, dan alamat publik bagi pengguna, dengan trafik manajemen melintas melalui kanal HTTPS / WSS terautentikasi.
- **Kunci volume eksklusif untuk mencegah split-brain saat restart**: proses anak Host terkelola memegang kunci eksklusif pada volume penyimpanan selama seluruh masa hidupnya. Setelah Daemon crash dan restart, ia menunggu kunci dan jurnal operasi bersih — menolak berjalan saat timeout agar dua proses tidak pernah merusak direktori data yang sama secara bersamaan.
- **Koordinasi sumber daya, penyimpanan, dan pencadangan**: secara berkala melaporkan penggunaan CPU host, memori sadar cgroup, disk, dan penyimpanan per instans ke Main, mendeteksi alat klien basis data lokal secara otomatis (PostgreSQL, MySQL, MariaDB), serta mendukung transfer arsip cadangan jarak jauh dan pembaruan langsung kebijakan eviksi kapasitas node.
- **Rotasi terkendali dan pembaruan otomatis aman**: mendukung rotasi Host terorkestrasi control plane saat tidak ada operasi tulis yang berlangsung, dan **terputusnya kanal manajemen secara singkat saja tidak pernah memutus trafik tenant yang sedang berjalan**; mendukung pembaruan versi otomatis terjadwal dengan jitter acak sambil mempertahankan versi sebelumnya, otomatis melakukan rollback ke rilis sebelumnya dan melewati versi bermasalah jika Host baru gagal dimulai.

## Dokumentasi terkait

- Tahap startup internal aplikasi dan urutan pembersihan scope: [Siklus hidup startup](startup-lifecycle.md)
- Penggabungan konfigurasi lima lapisan, `config.preview()`, dan pemuatan ulang langsung: [Pemuatan konfigurasi](configuration-loading.md)
- Kontrak produksi satu node, variabel lingkungan, dan deployment klaster: [Deployment](../app/deployment.md)
- Paket inti dan inventaris plugin komersial: [Paket inti dan plugin](../reference/packages-and-plugins.md)
- Panduan platform multi-app Enterprise: [Panduan › Multi-app](../../manual/platform/multi-app.md)
- Isolasi multi-tenant Enterprise dan operasional node jarak jauh: [Panduan › Multi-tenant](../../manual/platform/multi-tenant/overview.md)
