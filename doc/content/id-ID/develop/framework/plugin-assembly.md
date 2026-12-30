---
title: Perakitan plugin
metaDescription: "Penjelasan mendalam mengenai model perakitan statis tiga runtime eksplisit NocoBase 3, React Provider klien tiga lapisan dan override halaman, konfigurasi server serta pipeline penggantian /api di tempat, pemangkasan topik CLI dan hook build, serta rangkaian alat pendaftaran statis, Eject, dan sinkronisasi Skills."
---

NocoBase 3 menggunakan model **perakitan statis eksplisit** alih-alih memindai `node_modules` atau direktori aplikasi secara implisit saat runtime. Masing-masing dari ketiga runtime aplikasi — klien, server, dan CLI — memelihara composition root sendiri yang menggabungkan deklarasi host dan seluruh kontribusi plugin secara deterministik saat build maupun startup.

> [!TIP]
> Halaman ini ditujukan bagi pengembang yang ingin memahami bagaimana plugin dirakit ke dalam ketiga runtime, bagaimana konflik dan override divalidasi, serta bagaimana rangkaian alat orkestrasi kode sumber CLI bekerja. Untuk membangun plugin secara langsung, lihat [Struktur plugin](../plugins/start/plugin-structure.md) dan [Ekstensi konfigurasi](../plugins/extensions/configuration.md). Untuk urutan fase startup dan shutdown, lihat [Siklus hidup startup](startup-lifecycle.md). Untuk pemuatan konfigurasi lima lapisan, lihat [Pemuatan konfigurasi](configuration-loading.md).

## Model perakitan statis tiga runtime eksplisit

Memasang paket tidak otomatis mengaktifkan plugin; sebuah plugin baru berpartisipasi dalam suatu runtime setelah ekspor publiknya ditambahkan ke array composition root milik runtime tersebut.

::figure plugin-assembly-overview | Perakitan statis tiga runtime eksplisit dan alur alat CLI NocoBase 3

### Composition root dan kontrak penamaan paket

Masing-masing dari ketiga runtime memiliki berkas composition root, helper pendaftaran, dan bentuk entri array sendiri:

| Runtime | Composition root aplikasi | Helper pendaftaran | Subpath ekspor plugin | Bentuk entri |
| --- | --- | --- | --- | --- |
| Klien | `client/plugins.ts` | `defineClientPlugins()` | `<package>/client` | Pemanggilan fungsi, misalnya `users()` |
| Server | `server/plugins.ts` | `defineServerPlugins()` | `<package>/server` | Referensi nilai, misalnya `users` |
| CLI | `cli/plugins.ts` | `defineCliPlugins()` | `<package>/cli` | Referensi nilai, misalnya `agents` |

Perakitan dan rangkaian alat mengikuti empat aturan bersama:

- **Konvensi awalan ganda bersama**: mengenali paket `app-plugin-*` berskope maupun paket multi-portal Enterprise `app-portal-*`, dengan aturan penurunan nama pendek dan pengenal impor lokal yang sama.
- **Urutan array adalah urutan kontribusi**: plugin digabungkan secara ketat sesuai urutan kemunculannya di array composition root; menghapus impor dan entri array menonaktifkan plugin pada runtime tersebut.
- **Ekspor hanya permukaan yang diperlukan, deklarasikan depresiasi**: sebuah plugin hanya perlu mengekspor titik masuk runtime yang benar-benar diimplementasikannya (plugin khusus server menghilangkan `./client`, dan paket khusus Skills tidak memerlukan titik masuk runtime sama sekali); entri lawas yang tercantum di `nocobase.deprecatedEntries` dalam `package.json` dilewati otomatis oleh alat pendaftaran.
- **Pembungkusan eksplisit untuk paket non-plugin**: paket biasa yang hanya menyumbangkan locale atau ekstensi ringan (seperti `@nocobase/audit`) tetap dapat dibungkus dengan `defineClientPlugin()` dan didaftarkan secara eksplisit pada composition root.

Mewajibkan impor ES statis memberikan tiga manfaat utama: **batas yang dapat dianalisis saat build** (bundler mengecualikan plugin yang tidak terdaftar dari artefak), **urutan startup yang sepenuhnya deterministik di berbagai lingkungan**, dan **bebas efek samping saat impor** (`define*Plugin()` hanya mengembalikan deklarasi beku atau factory — menyambung ke basis data, memulai timer, atau menyentuh DOM di level teratas modul dilarang).

## Perakitan plugin klien

Di sisi klien, `resolveAppRuntime()` menggabungkan deklarasi host dari `defineAppRuntime()` dengan plugin di `client/plugins.ts` menjadi `AppRuntimeContext` baca-saja:

| Kontribusi klien | Sumber | Aturan penggabungan dan pengurutan |
| --- | --- | --- |
| `config` | Aplikasi, plugin | Bagian konfigurasi default klien tanpa templat; penggantian lintas plugin mendeklarasikan `{ factory, replaces }` secara eksplisit, dan bagian host bernama sama di bawah `client/config/` menimpa secara alami |
| `serviceProviders` | Aplikasi, plugin | Provider aplikasi ditempatkan pertama, diikuti provider plugin sesuai urutan pendaftaran, masing-masing menerima konteks `{ packageName, source, options }` |
| `reactProviders` | Aplikasi, plugin | Dikelompokkan terlebih dahulu ke lapisan `root`, `application`, dan `extension`, lalu diurutkan secara topologis stabil berdasarkan `before` / `after` di dalam setiap lapisan |
| `routes` | Aplikasi, plugin | Digabungkan lintas tiga permukaan: rute utama `/`, pengaturan sistem `/settings`, dan pengaturan pribadi `/me` |
| `routeComponentOverrides` | Aplikasi, plugin, Eject | Digabungkan dengan urutan "plugin → aplikasi → Eject", hanya mengganti loader komponen halaman dan presentasinya |
| `locales` | Aplikasi, plugin | Locale yang didukung ditentukan oleh aplikasi; plugin mendaftarkan namespace dengan `packageName`-nya sendiri |
| `headerActions` / `userMenuItems` | Aplikasi, plugin | Digabungkan berdasarkan `name` unik dan diurutkan berdasarkan `order` (mempertahankan urutan pendaftaran jika sama), lalu disembunyikan atau diganti melalui `Overrides` yang sesuai |
| `layoutExtensions` | Khusus plugin | Dikumpulkan sesuai urutan pendaftaran berdasarkan `name` unik untuk `provider` tata letak pasca-masuk dan laci `aside` sidebar |

### Isolasi React Provider tiga lapisan dan pengurutan topologis dalam lapisan

React Provider klien ditumpuk dari luar ke dalam melalui tiga lapisan tetap: **`root` terluar** (khusus aplikasi, seperti tema global dan error boundary), **`application` tengah** (khusus lapisan default aplikasi), dan **`extension` terdalam** (khusus plugin, selalu bersarang di dalam konteks dasar aplikasi dan tidak dapat mendahului lapisan root). Plugin yang mendeklarasikan lapisan aplikasi atau aplikasi yang mendeklarasikan lapisan ekstensi akan langsung menggagalkan startup.

Setiap provider memperoleh ID unik penuh `<packageName>:<name>`. Batasan `before` / `after` dalam lapisan hanya boleh merujuk ID yang ada pada lapisan yang sama dan diselesaikan dengan pengurutan topologis Kahn yang stabil (node tanpa batasan keluar sesuai urutan pendaftaran asli); referensi lintas lapisan, target yang hilang, atau siklus langsung memblokir startup.

### Penggabungan rute tiga permukaan, pemangkasan, dan validasi override

`defineAppRoutes()` (akar aplikasi), `defineSystemSettingsRoutes()` (default `/settings`, dapat dinonaktifkan oleh aplikasi lewat `systemSettingsRoutes: false`), dan `definePersonalSettingsRoutes()` (default `/me`, dapat dinonaktifkan oleh aplikasi lewat `personalSettingsRoutes: false`) bergabung menjadi satu pohon rute yang berbagi autentikasi, otorisasi, dan lazy loading. Hanya aplikasi yang boleh memanggil `defineSettingsCategories()` untuk menyusun kategori pengaturan; plugin hanya dapat mendeklarasikan kategori baru atau menempelkan halaman ke kategori yang sudah ada.

Setelah digabungkan, pohon rute dan ekstensi UI melewati tiga tahap (ditunjukkan di sisi kiri diagram di bawah):

1. **Pemangkasan rute (`excludedRouteIds` dan `disabled`)**: menghapus ID berkualifikasi paket yang ditargetkan beserta subpohonnya, secara otomatis membersihkan grup non-kategori yang menjadi kosong (sambil mempertahankan kategori pengaturan bersama), dan mencatat item yang dihapus dalam peta pengecualian untuk membedakan pengecualian yang disengaja dari salah ketik.
2. **Override komponen halaman (`routeComponentOverrides`)**: sumber override digabungkan dalam urutan "plugin → aplikasi → Eject", secara otomatis melewati `routeId` yang dikecualikan. Override duplikat untuk `routeId` yang sama ditolak, dan target harus berupa halaman nyata (bukan grup atau rute yang tidak ada); override hanya mengganti loader komponen dan `presentation` opsional sambil mempertahankan path serta metadata akses.
3. **Override header / menu dan validasi pintasan**: `headerActionOverrides` dan `userMenuItemOverrides` langsung gagal jika merujuk `name` yang belum terdaftar; startup juga memvalidasi setiap `routeId` yang dirujuk oleh aksi header, item menu akun, dan pintasan sidebar — target harus berupa halaman nyata, dan referensi ke halaman yang sengaja dikecualikan oleh aplikasi lolos validasi serta disaring secara otomatis.

## Perakitan plugin server

Di sisi server, `resolveAppServerPlugins()`, `resolveAppRuntime()`, dan `Application` bersama-sama menyelesaikan dan merakit plugin. Setiap plugin memanggil `defineServerPlugin()` untuk mendeklarasikan `packageName`, `baseDir` absolut, dan kontribusinya:

| Kontribusi server | Waktu perakitan | Batasan dan perilaku inti |
| --- | --- | --- |
| `config` | `resolveAppRuntime()` (sebelum koneksi DB) | Bagian konfigurasi default tanpa templat; mendukung `{ factory, replaces }` untuk mengganti bagian bernama sama milik plugin lain secara eksplisit, dengan `server/config/` milik host menimpa secara alami; mendeklarasikan bagian bootstrap cadangan (`config`, `database`, `secrets`, `server`, `snowflake`) dilarang |
| `configVariants` | Sebelum pemuatan lingkungan | Digabungkan ke mesin konfigurasi sebelum menyelesaikan lapisan `env` agar pemetaan variabel lingkungan varian dinamis dan aturan penyamaran berlaku; lihat [Pemuatan konfigurasi](configuration-loading.md) |
| `requiredConfigSections` | Definisi plugin atau properti statis pada Provider | Mendeklarasikan bagian konfigurasi wajib secara statis agar `config check` dapat memvalidasi tanpa menginstansiasi provider |
| `serviceProviders` | `Application.addRuntimeContributions()` | Mendaftarkan seluruh provider plugin sesuai urutan terlebih dahulu, diikuti provider milik aplikasi sendiri |
| `routes` | `Application.registerRoutes()` | Memisahkan `scope: 'api'` (dipasang di bawah router `/api` terpadu) dan `scope: 'root'` (dipasang di bawah router root `/`) |
| `locales` | Setelah basis data dan penyimpanan konfigurasi terpasang | Hanya memuat bahasa default saat startup; bahasa lain dimuat secara lazy per permintaan |
| `database` | Fase resolusi tugas basis data | Menyelesaikan direktori migrasi dan seed baik untuk koneksi default maupun koneksi bernama |

> [!NOTE]
> Middleware HTTP global dan middleware API adalah kapabilitas sisi aplikasi yang didaftarkan pada `Application` melalui `addHttpMiddleware()` dan `addApiMiddleware()`; keduanya bukan bidang deklarasi plugin pada `defineServerPlugin()`.

### Path basis data multi-koneksi dan `nocobase-db-manifests`

Resolusi plugin server menegakkan bahwa `baseDir` merupakan path absolut dan setiap subpath basis data dimulai dengan `./` tanpa penelusuran `..`. Plugin dapat mendeklarasikan `migrations` / `seeds` datar untuk koneksi default serta tugas koneksi bernama di bawah `database.connections.<name>` (path yang tidak diisi secara default mengarah ke `./database/<name>/{migrations,seeds}`).

Karena riwayat migrasi dan seed melacak checksum SHA-256 dari teks sumber TypeScript, setiap plugin yang menyertakan tugas basis data harus menjalankan `nocobase-db-manifests` setelah kompilasi untuk menghasilkan `.manifest.json` (mencatat `sourceChecksum` sekaligus `artifactChecksum`) di samping direktori `migrations` dan `seeds` hasil kompilasi. Sebelum mengimpor, loader runtime memverifikasi integritas artefak dan menyelaraskan tabel riwayat melalui `sourceChecksum`, sehingga kode sumber dan hasil build kompilasi memiliki identitas tugas yang sama.

### Deduplikasi rute `/api` dan pipeline override di tempat

Hono mencocokkan rute sesuai urutan pendaftaran, sehingga rute duplikat yang didaftarkan belakangan akan diam-diam menjadi kode mati. Untuk mencegah hal tersebut, `Application.registerRoutes()` menjalankan pipeline deduplikasi dan override di tempat (*in-place*) secara menyeluruh sebelum memasang `/api`. Diagram di bawah membandingkan penjaga perakitan klien dan pipeline override `/api` server secara berdampingan:

::figure plugin-override-pipelines | Penjaga konflik dan pipeline override klien serta server

`assertNoDuplicateApiRoutes()` dan `planApiRouteOverrides()` menegakkan empat jaminan inti:

- **Deduplikasi dengan normalisasi parameter**: mengumpulkan seluruh rute `scope: 'api'`, rute bawaan `/swagger` dan `/cli`, serta `forwardedApiRoutes` yang diteruskan saat runtime pada `boot()`; menormalisasi `/users/:id` dan `/users/:userId` menjadi pola yang sama (hanya memeriksa endpoint, bukan middleware) dan langsung memblokir startup bila terjadi bentrokan.
- **Penggantian di tempat yang mempertahankan urutan dan intersepsi catch-all**: saat menimpa rute reguler, endpoint baru **menggantikan rute asli tepat pada slotnya** (misalnya, menimpa `/users/:userId` tidak pernah mengganggu rute statis `/users/options` yang terdaftar sebelumnya); saat target ditangani oleh rute catch-all (seperti `/auth/*`), override disisipkan tepat sebelum catch-all untuk mengambil alih path spesifik tersebut saja.
- **Penjaga ketat terhadap kegagalan senyap**: startup langsung gagal pada override menggantung yang tidak memiliki target cocok (misalnya ketika upgrade plugin mengganti nama path), menimpa rute milik aplikasi sendiri (edit langsung kode sumber aplikasi), menimpa rute yang diteruskan saat runtime, menimpa endpoint yang sama dua kali, atau menggunakan `use()` maupun wildcard `all()` di dalam router override.
- **Urutan pemasangan selaras dengan dokumentasi dan introspeksi**: memasang router `/api` hasil override dan `apiNotFoundHandler` terlebih dahulu, baru memasang rute berlingkup `root` setelahnya (agar catch-all SPA `/*` tidak pernah menelan path API yang tidak dikenal), dan memanggil `apiDocs.attach()` paling akhir, memastikan `/api/swagger`, `/api/cli/manifest`, dan `inspectApiRoutes(app)` semuanya mencerminkan rute aktif yang sebenarnya.

## Perakitan CLI dan hook build

Plugin CLI dideklarasikan dengan `defineCliPlugin()` dan dihimpun di `cli/plugins.ts` melalui `defineCliPlugins()`, dengan menegakkan tiga kelompok aturan saat perakitan:

- **Penurunan dan perluasan topik**: secara otomatis membuang scope paket serta awalan `app-plugin-` / `app-portal-` (atau akhiran `-cli` untuk paket non-plugin) untuk menurunkan topik level teratas; `topic` eksplisit yang tidak cocok dengan nama hasil penurunan langsung gagal. Plugin pendamping atau ekstensi dapat mendeklarasikan `extendsTopic` (saling eksklusif dengan `topic`) untuk menambahkan subperintah di bawah topik plugin yang sudah ada tanpa mengklaim namespace level teratas baru.
- **Perintah jalur ganda dan pemangkasan waktu pengembangan**: `commands` dan `rootCommand` tetap tersedia baik di ruang kerja kode sumber maupun di artefak hasil build `dist/cli/index.js`; `devCommands` dan `devRootCommand` (saling eksklusif dengan `rootCommand`) hanya ada di ruang kerja kode sumber dan dipangkas secara otomatis saat mem-build `dist/`. Kelas perintah menggunakan validasi *duck-typing* untuk menghindari ketidakcocokan `instanceof` lintas versi serta mendukung subperintah bersarang yang dipisahkan titik dua.
- **Hook pipeline build dan dev**:

| Pipeline | Bidang | Tahap yang tersedia | Semantik pemicuan |
| --- | --- | --- | --- |
| `pnpm build` | `buildHooks` | `beforeBuild`, `afterClientBuild`, `afterServerBuild`, `afterBuild` | Dipicu pada titik kesiapan artefak; `beforeBuild` berjalan **setelah** `dist` dibersihkan agar hook dapat menulis ke dalam `dist` dengan aman |
| `pnpm dev` | `devHooks` | `beforeDev` | Mode dev menjalankan proses klien dan server berumur panjang secara bersamaan, sehingga hanya tersedia tahap pra-mulai |

Setiap hook menetapkan `command: string[]` dan menjalankan proses anak secara langsung tanpa shell, sehingga menghindari masalah escape spasi dan perbedaan lintas platform sekaligus secara sengaja melarang `&&`, pipe, atau awalan variabel lingkungan inline.

## Rangkaian alat orkestrasi kode sumber: pendaftaran, Eject, dan sinkronisasi Skills

Dibangun di atas composition root eksplisit, CLI menyediakan tiga mekanisme orkestrasi kode sumber otomatis untuk memelihara pendaftaran, pengambilalihan kode sumber, dan panduan AI tanpa mengganggu kode tulisan tangan:

- **Penyisipan teks terarah AST sempit untuk `plugin register` / `unregister`**: perintah menggunakan desain dua fase `plan/apply` (mendukung pratinjau `--dry-run` dan rollback snapshot saat gagal), menyisipkan perubahan ke `client/plugins.ts`, `server/plugins.ts`, dan `cli/plugins.ts` berdasarkan offset byte AST agar komentar penulis, baris kosong, dan urutan tetap terjaga sambil memeriksa `exports` dan `nocobase.deprecatedEntries` guna mencegah impor yang tidak valid. Bagian konfigurasi memprioritaskan injeksi tanpa templat melalui `defineServerPlugin({ config })` / `defineClientPlugin({ config })`; untuk plugin templat lawas yang masih mendeklarasikan `nocobase.appConfig`, pendaftaran menyalin dan menyambungkan `server/config/` secara otomatis, sementara pembatalan pendaftaran memeriksa apakah berkas telah dikustomisasi, dirujuk, atau dibagikan — mempertahankannya jika penghapusan tidak aman.
- **Pengambilalihan kode sumber dan regenerasi penuh untuk `plugin eject`**: menyalin unit yang dapat di-eject ke `client/overrides/<package>/...` atau `server/overrides/<package>/...` (override buatan tangan untuk rute non-plugin ditempatkan di direktori cadangan `server/overrides/_app/`), dengan menambahkan header pelacakan versi dan SHA-256 pada baris pertama:

  ```ts
  // Ejected from @nocobase/app-plugin-users@1.0.0: client/pages/users/users.tsx (sha256:a1b2c3d4e5f6) units: users
  ```

  `client/overrides/index.ts` dan `server/overrides/index.ts` tidak pernah ditambal secara inkremental; keduanya selalu dibuat ulang secara penuh dari salinan di disk dan disambungkan ke `routeComponentOverrides` / `apiRouteOverrides`. Setelah meng-upgrade plugin, jalankan `pnpm nocobase plugin eject --status` untuk mendeteksi perubahan dari upstream (lihat [Kustomisasi kode sumber](../plugins/delivery/source-customization.md)).
- **Sinkronisasi dan pencerminan Skills melalui `skills sync`**: membaca direktori `skills/nocobase-*` dari dependensi langsung aplikasi dan plugin yang terdaftar di ketiga runtime, menyinkronkannya ke `.agents/skills/`, mencatat kepemilikan di `.agents/.skills-sync.json` (tanpa menyentuh `.agents/rules/` atau berkas milik aplikasi), lalu mencerminkannya ke `.claude/skills/` sebagai symlink relatif agar berbagai agen coding AI membaca satu salinan terbaru yang sama.

## Dokumentasi terkait

- Penghalang fase dan urutan startup tiga runtime: [Siklus hidup startup](startup-lifecycle.md)
- Mesin status container dan penyelarasan token lintas paket: [Container dependency injection](dependency-injection.md)
- Penggabungan konfigurasi lima lapisan, konfigurasi plugin tanpa templat, dan varian: [Pemuatan konfigurasi](configuration-loading.md)
- Mendeklarasikan konfigurasi plugin, penggantian lintas plugin, dan migrasi: [Pengembangan plugin › Ekstensi konfigurasi](../plugins/extensions/configuration.md)
- Tata letak direktori plugin, permukaan ekspor, dan metadata manifes: [Struktur plugin](../plugins/start/plugin-structure.md)
- Mengambil alih halaman plugin dan rute server dengan `plugin eject`: [Kustomisasi kode sumber](../plugins/delivery/source-customization.md)
- Inventaris paket inti dan plugin bawaan: [Paket inti dan plugin](../reference/packages-and-plugins.md)
