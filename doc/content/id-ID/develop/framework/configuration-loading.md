---
title: Pemuatan konfigurasi
metaDescription: "Pahami arsitektur konfigurasi NocoBase 3: penggabungan berlapis dan mode operasi, startup dua fase dan batasan pembacaan dini, pembaruan langsung yang aman dan penyimpanan terenkripsi, sinkronisasi multi-instans, isolasi browser dua kanal, serta titik ekstensi penyimpanan dan notifier kustom."
---

Sistem konfigurasi NocoBase 3 terdiri atas empat lapisan yang saling berkolaborasi: `@nocobase/config` (penggabungan lapisan inti, pemuatan sumber, dan abstraksi penyimpanan), `@nocobase/app-server/config` (aturan deklarasi, mesin rekonsiliasi, penyamaran otomatis, dan titik ekstensi), `@nocobase/app-plugin-config` (penyimpanan basis data default dan sinkronisasi multi-instans), serta `@nocobase/app-client` (isolasi browser dua kanal).

> [!TIP]
> Halaman ini ditujukan bagi pengembang yang ingin memahami mekanisme internal atau membangun penyimpanan konfigurasi dan adaptor notifier kustom. Untuk mendeklarasikan konfigurasi pada aplikasi atau plugin, lihat [Konfigurasi server](../app/server/configuration.md) dan [Ekstensi konfigurasi](../plugins/extensions/configuration.md). Untuk operasional saat deployment, lihat [Konfigurasi aplikasi](../../manual/operations/configuration.md). Untuk bagian bawaan, batas kapasitas, dan kode galat, lihat [Referensi konfigurasi](../reference/configuration.md).

## Model berlapis dan mode operasi

Sistem konfigurasi memisahkan aturan kode, garis dasar deployment, override runtime, dan pengambilalihan oleh variabel lingkungan ke dalam lapisan tersendiri, dengan deklarasi kode menetapkan batas izin untuk setiap path sejak awal (operator dapat memperketat batasan melalui variabel lingkungan atau `config.locked`, tetapi tidak pernah dapat melonggarkannya):

::figure config-layers | Lapisan konfigurasi dan kepemilikan NocoBase 3

### Tiga tingkat izin path dan dua mode operasi

- **Tiga tingkat izin path** (kartu di sisi kiri diagram):
  - **Bootstrap (`bootstrap: true`)**: pengaturan mendasar yang diperlukan sebelum terhubung ke basis data (`config`, `database`, `secrets`, `server`, `snowflake`); **selalu read-only**, hanya dipasok melalui berkas deployment atau variabel lingkungan;
  - **Standar (read-only secara default)**: pengaturan deployment biasa yang tidak pernah masuk ke penyimpanan runtime;
  - **Writable (`writable`)**: pengaturan yang dapat diubah administrator secara online melalui UI admin atau CLI dan disimpan ke penyimpanan runtime.
- **Dua mode operasi** (bagian bawah diagram):
  - **Pemisahan dinamis/statis (default `config.store.type: database`)**: operator mengelola garis dasar dan pengaturan bootstrap melalui `config.yml` dan variabel lingkungan, sedangkan pengaturan writable yang diedit secara online oleh administrator disimpan di basis data dan disinkronkan lintas instans; mereset ke default atau menjalankan `unset` secara otomatis kembali ke lapisan di bawahnya;
  - **Mode statis saja (`config.store.type: none`)**: menonaktifkan penyimpanan runtime dan membuat seluruh halaman pengaturan admin menjadi read-only, menjaga setiap nilai konfigurasi tetap berada di berkas deployment dan variabel lingkungan (ideal untuk GitOps ketat).

### Urutan dan aturan penggabungan lima lapisan

Selain empat lapisan deployment standar yang ditampilkan pada diagram, framework menyediakan lapisan kelima `runtime` dalam proses (`overrideRuntimeValues()`) yang dikhususkan untuk host tertanam dan pengujian. Kelima lapisan digabungkan dari prioritas terendah ke tertinggi, dengan lapisan lebih tinggi menimpa lapisan di bawahnya:

| Lapisan | Sumber | Cakupan |
| --- | --- | --- |
| **1. `defaults`** | `defineServerPlugin({ config })` milik plugin dan `server/config/*.ts` milik host | Nilai default bawaan dan aturan di dalam kode |
| **2. `deployment`** | `config.{yml,yaml,toml,json}`, `APP_CONFIG_FILE`, dan sumber `loadDeployment` kustom | Garis dasar deployment statis |
| **3. `store`** | Penyimpanan konfigurasi runtime (default `database`, dapat diganti dengan pusat konfigurasi eksternal) | Override writable yang disimpan secara online |
| **4. `env`** | Variabel lingkungan yang dipetakan secara eksplisit pada opsi `env` tiap bagian | Prioritas persisten tertinggi; UI menjadi read-only saat diambil alih |
| **5. `runtime`** | Nilai dalam memori yang disuntikkan melalui `app.config.overrideRuntimeValues()` sebelum startup | Berlaku di proses saat ini saja; tidak pernah ditulis ke disk |

Penggabungan mematuhi tiga aturan inti:

- **Objek biasa digabung secara rekursif; skalar dan array diganti seluruhnya**: menimpa kunci bersarang di dalam objek mempertahankan nilai default saudaranya, sedangkan menimpa array mengganti keseluruhan array tersebut.
- **Variabel lingkungan hanya berlaku jika dipetakan secara eksplisit**: hanya variabel yang dideklarasikan dalam peta `env` suatu bagian yang dibaca; `${VAR}` di dalam berkas YAML, TOML, atau JSON selalu diperlakukan sebagai string literal tanpa interpolasi otomatis (`config check` mengeluarkan peringatan).
- **Pencarian berkas dan `.env` otomatis**: pada mode mandiri, variabel lingkungan dimuat otomatis dengan urutan `.env < .env.local < process.env` (dengan ekspansi `${VAR}` internal di dalam `.env`), dan berkas konfigurasi dicari melalui `APP_CONFIG_FILE` atau `config.yml`, `config.yaml`, `config.toml`, `config.json` secara berurutan; host tertanam hanya mengonsumsi `env` dan sumber deployment yang dipasok secara eksplisit oleh host.

## Startup dua fase dan batas pembacaan dini

Karena penyimpanan konfigurasi default berada di basis data aplikasi, pemuatan konfigurasi berkoordinasi dengan penghalang fase di [Siklus hidup startup](startup-lifecycle.md) dalam dua fase:

1. **Fase 1 (pra-basis data, konfigurasi bootstrap siap)**: memuat lapisan `deployment` dan mendaftarkan bagian `bootstrap` `config` secara otomatis → menyelesaikan `config` plugin (termasuk `replaces`), override `server/config` host, dan `configVariants` → menyelesaikan lapisan `env` dari pemetaan eksplisit → menjalankan validasi bootstrap (hanya galat bagian `bootstrap` yang memblokir startup) → menjalankan seluruh hook `ServiceProvider.register()`.
2. **Fase 2 (pasca-migrasi, pemasangan penyimpanan dan rekonsiliasi penuh)**: provider basis data menjalankan `boot()` terlebih dahulu dan menyelesaikan migrasi (memastikan tabel `configEntries` / `configMeta` / `configNodes` tersedia) → slot `afterFirst` memasang penyimpanan konfigurasi runtime, memuat snapshot penuh, dan menjalankan validasi penuh → mengeluarkan peringatan pembacaan dini jika `register()` membaca bagian writable → menjalankan boot seluruh provider lainnya, merakit rute, dan menyelesaikan pemeriksaan langganan.

Pengembang yang mengonsumsi konfigurasi wajib mengingat dua garis merah berikut:

1. **Jangan pernah membaca bagian writable di dalam `ServiceProvider.register()`**: penyimpanan basis data belum terpasang, sehingga pembacaan dini menghasilkan nilai usang tanpa override online dan memicu peringatan `CONFIG_READ_BEFORE_STORE` saat pemasangan; selalu baca konfigurasi writable di `boot()` atau saat menangani permintaan.
2. **`liveMode` bernilai default `'read-on-use'`**: ketika kode bisnis membaca `app.config.get()` sesuai kebutuhan, pembaruan langsung berlaku secara otomatis tanpa kode boilerplate langganan. Hanya deklarasikan `liveMode: 'subscribe'` — berlangganan di `boot()` dan berhenti berlangganan di `shutdown()` — apabila sebuah layanan meng-cache koneksi berumur panjang, instans klien, atau timer di memori; pemeriksaan startup hanya memperingatkan bagian yang secara eksplisit mendeklarasikan `'subscribe'` tanpa listener terdaftar.

## Pembaruan langsung, keamanan penyimpanan, dan sinkronisasi multi-instans

### Rekonsiliasi tiga langkah dan perlindungan crash

Seluruh penulisan runtime dan pemuatan ulang jarak jauh berjalan melalui antrean serial lewat pipeline atomik **Compose → Diff → Reconcile**:

1. **Compose (membangun tampilan kandidat)**: menggabungkan kelima lapisan menjadi tampilan kandidat. Jika penyimpanan menyimpan path usang atau entri yang tidak dapat didekripsi akibat perubahan kunci, mesin tidak pernah memblokir startup; mesin mencatat `CONFIG_STORE_ORPHAN` / `CONFIG_STORE_UNSEALABLE` lalu kembali ke lapisan di bawahnya dengan aman.
2. **Diff (mengelompokkan berdasarkan kebijakan penerapan)**: mengklasifikasikan perubahan sesuai aturan `apply` tiap path menjadi `applied` yang berlaku seketika, `pendingRestart` yang memerlukan restart node, dan `pendingRestartAll` tingkat klaster (path `bootstrap`, drift env pasca-startup, atau perubahan struktur antara objek dan skalar selalu dipaksa masuk ke status menunggu restart).
3. **Reconcile (pertukaran atomik dan notifikasi)**: menukar snapshot aktif secara atomik dan memicu listener `subscribe()` hanya untuk namespace yang berubah (listener dilarang memanggil `update()` atau `reload()` secara re-entran untuk mencegah deadlock).

Dua pengaman melindungi instans yang sedang berjalan dari pengeditan online yang rusak:

- **Pemeriksaan ganda transisional**: sebelum meng-commit penulisan, mesin tidak hanya memvalidasi tampilan target akhir, tetapi juga status transisional yang menggabungkan pengeditan `live` yang langsung diterapkan dengan nilai `restart` lama yang belum di-restart, mencegah status setengah diterapkan yang tidak valid.
- **Isolasi entri dinamis yang rusak**: ketika kelompok entri bernama mengaktifkan `dynamicEntries.isolated: true` (seperti beberapa autentikator atau pengirim email), galat validasi pada rekaman yang sudah rusak diturunkan menjadi peringatan sehingga startup maupun perbaikan entri sehat lainnya tidak terblokir, sementara penulisan baru yang tidak valid tetap ditolak secara ketat.

### Penyamaran otomatis dan penyimpanan terenkripsi

- **Penyamaran berlapis (*defense-in-depth redaction*)**: di seluruh respons API, keluaran CLI, dan galat validasi, sistem menyamarkan tiga kategori data sensitif secara otomatis — bidang yang ditandai `secret: true` secara eksplisit, path yang cocok dengan nama sensitif (seperti `password`, `secret`, `token`, `apiKey`, dengan pengecualian otomatis untuk `publicKey`, `*Tokens`, dan path bertanda `secret: false`), serta kredensial string koneksi basis data / URL — sekaligus membersihkan nilai sensitif dari pesan galat validator.
- **Enkripsi basis data dan penguncian optimistis**: `@nocobase/app-plugin-config` menyimpan konfigurasi runtime pada tiga tabel internal:

| Tabel | Peran |
| --- | --- |
| `configEntries` | Menyimpan override daun berdasarkan path bertitik (teks biasa di `value`, teks sandi di `sealedValue`) beserta pengubahnya |
| `configMeta` | Satu baris yang memelihara `revision` monotonik global, dikunci tingkat baris di dalam transaksi untuk menserialisasi penulisan |
| `configNodes` | Melacak heartbeat multi-instans, `storeRevision` yang diterapkan, hash konfigurasi statis, serta item yang menunggu restart |

Sebelum masuk ke basis data, path sensitif dienkripsi dengan kunci utama aplikasi (`secrets.keys`) menggunakan **AES-256-GCM yang terikat pada path konfigurasi penuh**, mencegah pemindahan teks sandi lintas path. Setiap penulisan memerlukan kunci optimistis `expectedRevision`, dan mengembalikan `CONFIG_REVISION_CONFLICT` saat terjadi konflik bersamaan. Lihat [Referensi konfigurasi](../reference/configuration.md) untuk batas kapasitas keras dan daftar lengkap kode galat.

### Sinkronisasi multi-instans dan koordinasi restart

- **Siaran ringan dengan polling cadangan**: setelah meng-commit penulisan, sebuah node hanya menerbitkan event ringan `{ revision, nodeId }` melalui notifier (**tanpa membawa nilai konfigurasi**), memicu node rekan untuk memanggil `reload()` dan mengambil snapshot terbaru. Secara default, notifier lokal bawaan `inProcess` dipasangkan dengan polling cadangan setiap 30 detik (`config.sync.pollIntervalMs`); deployment klaster dapat memasang adaptor notifier bersama untuk propagasi hitungan detik.
- **Deteksi drift dan orkestrasi restart**: node melaporkan heartbeat secara berkala beserta hash `deployment` / `env` (tidak termasuk pengenal node) sehingga operator dapat mendeteksi drift berkas statis atau lingkungan secara sekilas melalui `pnpm nocobase config status`. Ketika orkestrator restart terpasang, `app.config.requestRestart({ scope: 'auto' })` memilih secara otomatis antara rolling restart dan full restart berdasarkan status node yang aktif.

## Isolasi browser dan titik ekstensi kustom

### Penyuntikan runtime browser dan isolasi dua kanal

Saat menyajikan HTML entri SPA, server menulis konfigurasi runtime yang telah di-escape terhadap XSS ke dalam `<script id="nocobase-runtime-config" type="application/json">` (tidak pernah menempelkan objek global pada `window`), yang dipisahkan secara ketat ke dalam dua kanal:

- **Kanal `config` (konfigurasi shell)**: membawa override tata letak dan tampilan dari `server/config/client.ts` ditambah `app.basePath` dan `api.baseURL` hasil penurunan runtime — memungkinkan **hasil build `dist/` yang persis sama di-deploy pada `APP_BASE_PATH` mana pun tanpa perlu build ulang**. Di browser, `app.config.get()` menggabungkan `konfigurasi klien plugin < client/config/ host < client.* server` (dengan keamanan tipe `ClientAppConfig`).
- **Kanal `public` (daftar izin publik server)**: hanya berisi path aman yang secara eksplisit dimasukkan ke daftar izin dengan `public: true` pada bidang server (atau daftar `public` tingkat teratas), ditambah `i18n.defaultLocale`, `app.displayName`, dan `app.version`; saling eksklusif dengan `secret: true` baik saat kompilasi maupun runtime. Browser hanya dapat membacanya melalui `app.config.public.get(path, defaultValue?)`; kekeliruan menanyakan path publik melalui `app.config.get()` langsung melempar galat pada mode pengembangan.

Lihat [Konfigurasi klien](../app/client/configuration.md) untuk format JSON lengkap yang disuntikkan dan penggunaannya di frontend.

### Penyimpanan, notifier, dan orkestrator restart kustom

Saat mengintegrasikan pusat konfigurasi eksternal (seperti Nacos atau Consul) atau orkestrator restart milik platform hosting, aturan lapisan atas, penyamaran, dan mesin rekonsiliasi tidak perlu diubah — cukup daftarkan implementasi Anda di `ServiceProvider.register()` pada plugin server menggunakan token container berikut:

| Token container | Peran ekstensi | Kunci konfigurasi terkait |
| --- | --- | --- |
| `configStoreRegistryToken` | Mendaftarkan factory backend `ConfigStore` kustom (`read` / `write` / `supportsSecrets` / `shutdown`) | `config.store.type` |
| `configNotifierRegistryToken` | Mendaftarkan adaptor notifier perubahan lintas instans (mendeklarasikan `{ sharing: 'shared' }`) | `config.notifier.adapter` |
| `restartOrchestratorToken` | Mengintegrasikan pengelola proses atau orkestrasi restart Kubernetes | Dipanggil oleh `app.config.requestRestart()` |
| `configNodeStatusReaderToken` | Diikat otomatis bersama penyimpanan aktif untuk kueri `config status` luring | Mengikuti `config.store.type` |

Kerangka minimal untuk mendaftarkan penyimpanan kustom dan notifier bersama:

```ts
import {
  configNotifierRegistryToken,
  configStoreRegistryToken,
} from '@nocobase/app-server/config';
import { ServiceProvider } from '@nocobase/service-provider';

export class ExternalConfigProvider extends ServiceProvider {
  override register(): void {
    this.app.container.resolve(configStoreRegistryToken).register(
      'nacos',
      ({ settings }) => createNacosStore(settings.store), // Mengimplementasikan ConfigStore
      { requiresDatabase: false },
    );

    this.app.container.resolve(configNotifierRegistryToken).register(
      'nacos',
      ({ namespace, config }) => createNacosNotifier(namespace, config),
      { sharing: 'shared' },
    );
  }
}
```

Selanjutnya atur `config.store.type` dan `config.notifier.adapter` ke `'nacos'` di `config.yml` untuk beralih.

## Dokumentasi terkait

- Mendeklarasikan dan membaca konfigurasi di aplikasi: [Server › Konfigurasi](../app/server/configuration.md), [Klien › Konfigurasi](../app/client/configuration.md)
- Konfigurasi plugin tanpa templat, varian dinamis, dan migrasi: [Pengembangan plugin › Ekstensi konfigurasi](../plugins/extensions/configuration.md)
- Penyiapan `config.yml` produksi dan rotasi kunci utama: [Panduan › Konfigurasi aplikasi](../../manual/operations/configuration.md)
- Seluruh 29 bagian templat default, batas kapasitas, dan kode galat: [Referensi konfigurasi](../reference/configuration.md)
- Startup server dua tahap dan penghalang fase: [Siklus hidup startup](startup-lifecycle.md)
- Konfigurasi plugin tiga runtime dan perakitan kontribusi: [Perakitan plugin](plugin-assembly.md)
- Publikasi prapemeriksaan konfigurasi online pada hosting terkelola: [Arsitektur App Host](app-host.md)
