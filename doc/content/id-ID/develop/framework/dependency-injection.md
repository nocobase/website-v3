---
title: Container dependency injection
metaDescription: "Penjelasan mendalam tentang arsitektur @nocobase/service-provider: mesin status empat tahap ServiceContainer, identitas objek ServiceToken dan pemisahan salinan ganda, batas kolaborasi ServiceProvider, batasan runtime klien dan server, serta test double."
---

`@nocobase/service-provider` menyediakan model container layanan dan kontrak token yang seragam untuk server NocoBase 3 (`Application.container`) maupun klien (`ClientApplication.container` / `services`).

Berbeda dari framework yang bergantung pada dekorator (`@Injectable`), `reflect-metadata`, atau pemindaian otomatis implisit, NocoBase 3 secara sengaja memilih **desain yang eksplisit, ringan, dan bebas keajaiban build**: objek `ServiceToken` bertipe kuat berfungsi sebagai kunci pencarian, setiap instans aplikasi memiliki `ServiceContainer` lazy-singleton yang independen, dan `ServiceProvider` menghubungkan pendaftaran layanan ke dalam siklus hidup aplikasi. Server dan browser masing-masing memelihara container dan siklus hidup yang sepenuhnya terisolasi; objek di memori tidak pernah dibagikan lintas jaringan.

> [!TIP]
> Halaman ini ditujukan bagi pengembang yang ingin memahami mekanisme internal container atau mendiagnosis masalah dependensi lintas paket. Untuk panduan langkah demi langkah menulis layanan aplikasi, lihat [Layanan server dan container](../app/server/services-and-container.md) dan [Layanan klien dan container](../app/client/services-and-container.md). Untuk penghalang fase lengkap dan urutan startup tiga runtime, lihat [Siklus hidup startup](startup-lifecycle.md). Untuk token bawaan, lihat [Token layanan](../reference/service-tokens.md).

::figure di-container | Model container dependency injection dan identitas token NocoBase 3

## Mesin status `ServiceContainer` dan jaminan inti

Pada tingkat tipe, container dipisahkan menjadi tampilan pencarian baca-saja `ServiceResolver` (untuk factory bisnis dan konteks terbatas) serta antarmuka pengikatan penuh `ServiceContainer` (untuk pendaftaran di dalam `ServiceProvider.register()`):

| Metode | Antarmuka | Perilaku dan batasan |
| --- | --- | --- |
| `instance(token, value)` | `ServiceContainer` | Mengikat objek yang sudah ada dan langsung memasuki status `created`; melempar galat pada pengikatan duplikat |
| `singleton(token, factory)` | `ServiceContainer` | Mendaftarkan factory lazy sinkron dalam status `pending`; membangun dan meng-cache singleton pada pemanggilan `resolve()` pertama |
| `has(token)` | `ServiceResolver` | Memeriksa apakah sebuah token terdaftar tanpa menjalankan factory-nya |
| `resolve(token)` | `ServiceResolver` | Mengembalikan instans; langsung melempar galat jika belum terdaftar, terjadi dependensi siklik, atau sebelumnya pernah gagal |
| `resolveIfCreated(token)` | `ServiceResolver` | Mengembalikan instans hanya ketika ikatan berstatus `created`, jika tidak mengembalikan `undefined` (tidak pernah memicu konstruksi atau melempar ulang kegagalan) |

Setiap ikatan (*binding*) berpindah melalui empat status yang ditampilkan pada diagram (`pending` → `creating` → `created` / `failed`), menegakkan empat jaminan runtime:

- **Menolak pengikatan duplikat**: memanggil `instance()` atau `singleton()` lagi untuk token yang sama akan melempar `Service "<name>" is already registered.`, mencegah pendaftaran yang datang belakangan menimpa pendaftaran sebelumnya secara diam-diam.
- **Deteksi dependensi siklik**: saat factory sedang berjalan, tokennya bertahan di status `creating` pada tumpukan resolusi; jika resolusi bersarang menyentuh token mana pun yang sudah berada di tumpukan, container langsung melempar galat lengkap dengan rantai siklusnya (`A -> B -> A`).
- **Caching kegagalan permanen**: jika sebuah factory melempar galat, ikatan berpindah ke status `failed` dan meng-cache galat aslinya; pemanggilan `resolve()` berikutnya melempar ulang galat yang persis sama tanpa mencoba ulang konstruksi secara diam-diam. Mekanisme koneksi ulang atau pemulihan fallback adalah tanggung jawab layanan itu sendiri.
- **Factory wajib sinkron secara ketat**: factory `singleton` harus mengembalikan instans layanannya secara sinkron dan tidak boleh melakukan I/O basis data atau jaringan; tempatkan inisialisasi asinkron di `ServiceProvider.boot()` atau `start()`.

Selalu gunakan `app.container` yang disediakan host dalam kode aplikasi dan plugin; jangan pernah membuat container global terpisah per permintaan, halaman, atau plugin.

## Identitas objek `ServiceToken` dan pemisahan salinan ganda lintas paket

`createServiceToken<T>(name)` memvalidasi bahwa `name` tidak kosong dan mengembalikan objek beku `Object.freeze({ name })`. Secara internal, `ServiceContainer` menyimpan ikatan dalam `Map<ServiceToken<unknown>, ServiceBinding>`, mencocokkan kunci berdasarkan **kesetaraan referensi objek (`===`)** alih-alih string `name`:

- Memanggil `createServiceToken('orders.service')` dua kali menghasilkan dua objek berbeda yang tidak akan pernah cocok di dalam container;
- `name` digunakan semata-mata untuk pesan galat dan diagnostik dependensi siklik.

Pada skenario multi-paket atau plugin, jika instalasi dependensi atau bundling menghasilkan dua salinan fisik dari sebuah modul, `tokenA` yang didaftarkan oleh provider dan `tokenB` yang diimpor oleh consumer gagal pada pemeriksaan kesetaraan referensi dan melempar `Service "..." is not registered.` (bandingkan bagian bawah diagram). Framework mencegah hal ini melalui tiga aturan rekayasa (lihat [Konvensi proyek](../reference/project-conventions.md) dan [Ekstensi server](../plugins/extensions/server.md)):

1. **Ekspor kontrak tunggal**: paket penyedia mendefinisikan antarmuka dan token dalam modul kontrak khusus dan mengekspornya ulang melalui subpath publiknya; consumer hanya mengimpor dari ekspor publik tersebut dan tidak pernah membuat ulang token atau mengimpor langsung berkas sumber internal.
2. **Menyelaraskan instans dengan `peerDependencies`**: plugin wajib mendeklarasikan `@nocobase/service-provider` serta plugin penyedia token mana pun di `peerDependencies` agar diselesaikan ke satu instans modul runtime bersama milik host.
3. **Eksternalisasi impor runtime saat build**: build plugin wajib menandai subpath dependensi runtime sebagai eksternal agar tidak pernah di-bundle secara inline menjadi salinan privat.

## Batas kolaborasi antara `ServiceProvider` dan container

`ServiceProvider` adalah titik masuk terpadu untuk menulis ikatan container dan mengaitkan ke startup maupun shutdown aplikasi. Untuk orkestrasi penghalang fase secara penuh, boot prioritas, dan urutan startup tiga runtime, lihat [Siklus hidup startup](startup-lifecycle.md). Saat bekerja dengan container, patuhi tiga aturan berikut:

- **Daftarkan semua ikatan secara sinkron di `register()`**: setiap ikatan `instance()` dan `singleton()` harus didaftarkan sebelum fase sinkron selesai; begitu startup dimulai, registry membeku dan tidak ada lagi provider yang dapat ditambahkan secara dinamis.
- **Selalu gunakan `resolveIfCreated()` saat shutdown**: jika startup gagal di tengah jalan, runtime memanggil `shutdown()` dalam urutan terbalik pada setiap provider yang sudah tercapai. Memanggil `resolveIfCreated()` memastikan Anda hanya menghentikan singleton yang benar-benar sudah diinstansiasi, menghindari pemicuan konstruksi lazy secara tidak sengaja hanya untuk menutupnya.
- **Lepaskan hanya sumber daya milik sendiri**: jangan pernah menutup layanan framework bersama yang dipinjam dari container (seperti `DatabaseManager` atau layanan logging) di dalam `shutdown()`.

## Batas klien/server dan test double

### Batasan runtime klien vs. server

Kedua runtime menggunakan implementasi container yang persis sama, tetapi masing-masing dibatasi oleh model rendering browser React dan model permintaan konkuren Node.js:

| Dimensi | Klien (`ClientApplication`) | Server (`Application`) |
| --- | --- | --- |
| **Peran container** | `ServiceProvider` berjalan di luar pohon render React untuk mengelola layanan tingkat aplikasi lintas halaman dan teardown sumber daya; `React Provider` menyediakan konteks UI di dalam pohon komponen, menjaga kedua tanggung jawab tetap terpisah | `ServiceProvider` merakit layanan singleton tingkat proses yang dibagikan oleh rute HTTP, perintah CLI, dan tugas latar belakang |
| **Batas status dan konkurensi** | `useService(token)` hanya mengembalikan referensi layanan secara sinkron; ia tidak berlangganan mutasi bidang maupun memicu render ulang. Status berubah yang menggerakkan UI harus dijembatani melalui `useSyncExternalStore` dengan snapshot yang stabil secara referensi | Singleton dibagikan di seluruh permintaan yang berjalan bersamaan; **jangan pernah menyimpan data lingkup permintaan pada properti instans** (pengguna saat ini, transaksi aktif `tx`, `RepositoryPolicy`, `AbortSignal`). Selalu teruskan semuanya secara eksplisit sebagai argumen metode |
| **Propagasi identitas dan otorisasi** | Dibawa secara konsisten oleh layanan frontend bersama sesi browser | Perintah CLI dan tugas latar belakang tidak memiliki sesi browser; setiap titik masuk wajib membangun aktor dan kebijakan data secara eksplisit saat memanggil layanan bisnis (lihat [Membaca dan menulis dengan Repository](../app/database/repositories.md)) |

### Test double di bawah batasan tidak dapat ditimpa

Karena `ServiceContainer` menolak pengikatan token yang sama dua kali, test double harus disuntikkan pada saat **perakitan** alih-alih memutasi ikatan yang ada setelah startup. Dalam praktiknya, pengujian terbagi menjadi tiga tingkat berdasarkan granularitasnya:

1. **Pengujian unit murni (melewati container)**: teruskan dependensi tiruan secara langsung ke konstruktor kelas bisnis dengan overhead container atau siklus hidup nol.
2. **Pengujian container terisolasi**: instansiasi `new ServiceContainer()` mandiri, ikat terlebih dahulu dependensi tiruan dengan `instance()`, lalu panggil `register()` / `shutdown()` milik provider target untuk memverifikasi instansiasi lazy, penggunaan ulang singleton, dan teardown.
3. **Pengujian integrasi perakitan**: jalankan container asli dan pipeline pendaftaran plugin melalui test harness aplikasi agar pemisahan salinan ganda token atau pendaftaran yang terlewat tidak lolos dari pengujian unit terisolasi (lihat [Pengujian](../plugins/delivery/testing.md)).

## Dokumentasi terkait

- Urutan startup tiga runtime, penghalang fase global, dan rollback kegagalan: [Siklus hidup startup](startup-lifecycle.md)
- Perakitan plugin tiga runtime dan urutan React Provider: [Perakitan plugin](plugin-assembly.md)
- Token layanan bawaan framework: [Service token](../reference/service-tokens.md)
- Panduan praktis aplikasi: [Server › Layanan dan container](../app/server/services-and-container.md), [Klien › Layanan dan kontainer](../app/client/services-and-container.md)
- Panduan ekstensi plugin: [Pengembangan plugin › Ekstensi Server](../plugins/extensions/server.md), [Pengembangan plugin › Ekstensi Client](../plugins/extensions/client.md)
