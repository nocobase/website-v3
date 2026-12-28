---
title: Cache
metaDescription: "Gunakan @nocobase/caching dan cachingToken di server NocoBase 3, mulai dari cache memori bawaan, Cache wrap dan take, Counter jendela tetap, dan pemeriksaan BloomFilter hingga penyetelan config.yml serta cache bersama Redis Enterprise."
---

Ketika server perlu meng-cache hasil kueri yang mahal, menukarkan token status sekali pakai, melacak pembatasan laju jendela tetap, atau memeriksa apakah himpunan item dalam jumlah masif sudah pernah terlihat dengan pemakaian memori minimal, gunakan layanan caching bawaan NocoBase 3 (`@nocobase/caching` dan `@nocobase/app-server/caching`).

Templat default sudah mendaftarkan `CachingProvider` di `server/app.ts` (menyediakan singleton `cachingToken`) dan mengonfigurasi awal provider `memory` satu proses yang siap pakai di `server/config/caching.ts`. **Tidak diperlukan konfigurasi apa pun selama pengembangan: resolusi `cachingToken` dan langsung gunakan.** Untuk deployment multi-instans, ubah konfigurasi ke provider bersama tanpa memodifikasi kode bisnis.

> [!TIP]
> Untuk menserialisasi bagian kritis lintas instans (bukan sekadar meng-cache hasil), lihat [Kunci konkurensi](concurrency.md). Untuk menginvalidasi entri cache setelah penulisan tabel bisnis commit, lihat [Event perubahan data](../database/events.md) atau [Transaksi](../database/transactions.md). Untuk memecahkan masalah status autentikasi bersama lintas banyak instans, lihat [Autentikasi](authentication.md) dan [Deployment](../deployment.md).

## Memilih primitif caching yang tepat

`@nocobase/caching` menyediakan tiga primitif yang terisolasi berdasarkan namespace. Pilih antarmuka yang sesuai dengan semantik bisnis Anda:

| Primitif | Cara memperoleh | Kasus penggunaan umum | Perilaku TTL |
| --- | --- | --- | --- |
| `Cache` | `caching.getCache(...)` | Caching hasil kueri, konfigurasi panas, pertukaran token sekali pakai (`take`) | Mewarisi `defaultTtl` namespace dan provider; dapat ditimpa per penulisan |
| `Counter` | `caching.getCounter(...)` | Pembatasan laju jendela tetap, penghitungan percobaan ulang, pelacakan kuota jangka pendek | **Tidak mewarisi** `defaultTtl`; hanya mendukung TTL jendela tetap yang disetel saat kunci pertama kali dibuat |
| `BloomFilter` | `caching.getBloomFilter(...)` | Pra-pemeriksaan deduplikasi volume tinggi (kupon terklaim, ID terproses, pra-penyaringan daftar blokir) | **Tanpa TTL otomatis**; panggil `delete(key)` secara eksplisit saat siklus hidup bisnis berakhir |

## Mulai cepat: meng-cache kueri dan konsumsi sekali pakai

Sebagian besar skenario bekerja langsung dengan `Cache`, yang menyediakan `get`, `getMany`, `has`, `set`, `setMany`, `delete`, `deleteMany`, `take`, dan `wrap`.

### Opsi 1: pemuatan otomatis dan invalidasi aktif (`wrap` + `delete`)

Resolusi `cachingToken` dan ambil cache bernamespace per modul. Utamakan `wrap()` untuk pembacaan: saat terjadi cache miss, ia menjalankan loader dan menuliskan hasilnya ke cache sambil menggabungkan pemuatan konkuren untuk kunci yang sama di dalam proses saat ini. Panggil `delete()` untuk menginvalidasi secara aktif setelah data dasarnya berubah:

```ts
// Di dalam layanan bisnis atau handler rute
import { cachingToken } from '@nocobase/app-server/caching';

const caching = app.container.resolve(cachingToken);
const pricingCache = caching.getCache({
  namespace: 'orders:pricing',
  defaultTtl: '1m',
});

// Memuat saat miss menggunakan TTL default namespace (1 menit); teruskan argumen ke-3 untuk menimpa TTL per pemanggilan dalam ms
const tier = await pricingCache.wrap(`customer:${customerId}`, () =>
  loadCustomerTier(customerId),
);

// Invalidasi cache secara aktif setelah memperbarui tier pelanggan
await pricingCache.delete(`customer:${customerId}`);
```

### Opsi 2: konsumsi sekali pakai secara atomik (`take`)

Saat menangani state callback OAuth, kode otorisasi sekali pakai, atau pertukaran kredensial berumur pendek, gunakan `take()` untuk membaca dan menghapus entri secara atomik sehingga token yang sama hanya dapat dikonsumsi satu kali:

```ts
const tokenCache = caching.getCache({
  namespace: 'orders:tokens',
  defaultTtl: '5m',
});

await tokenCache.set(tokenKey, { orderId });
// Membaca dan menghapus entri secara atomik; mengembalikan undefined jika tidak ada atau sudah dikonsumsi
const payload = await tokenCache.take<{ orderId: string }>(tokenKey);
```

- **Partisi namespace per modul**: gunakan `<module>:<purpose>` (seperti `orders:pricing`); string kosong akan ditolak. Pusatkan pemanggilan `getCache()` untuk namespace yang sama di satu layanan atau factory (lihat [Layanan dan container](services-and-container.md)) agar lokasi pemanggilan berbeda tidak meneruskan nilai `defaultTtl` yang saling bertentangan.
- **Kapan memperoleh primitif**: `cachingToken` didaftarkan pada awal startup, sedangkan driver eksternal seperti Redis Enterprise terpasang selama `register()` plugin. Ambil handle `Cache`, `Counter`, atau `BloomFilter` di dalam `boot()`, factory singleton container, atau handler permintaan alih-alih memicu pencarian di `register()` sebelum driver eksternal selesai mendaftar.

## Penggunaan lanjutan dan jebakan

### Penghitungan jendela tetap (`Counter`)

`Counter` menyediakan `get(key)` (mengembalikan `0` jika kunci belum ada), `increment(key, amount = 1, ttl?)`, dan `reset(key)`, sehingga ideal untuk pembatasan laju dan pelacakan kuota jangka pendek:

```ts
const exportCounter = caching.getCounter({
  namespace: 'orders:export-limit',
});

// Menyetel jendela 60 detik saat kunci pertama kali dibuat; kenaikan berikutnya tidak mereset masa berlaku
const count = await exportCounter.increment(`user:${userId}`, 1, 60_000);
if (count > 10) {
  throw new Error('Terlalu banyak permintaan ekspor dalam menit ini');
}
```

- **TTL jendela tetap pada penulisan pertama**: `ttl` yang diteruskan ke `increment()` hanya berlaku saat kunci pertama kali dibuat, dan kenaikan berikutnya tidak memperpanjangnya. `Counter` tidak mewarisi `defaultTtl` provider; menghilangkan `ttl` membuat kunci tidak pernah kedaluwarsa.
- **Bukan untuk buku besar keuangan**: `amount` menerima angka positif, negatif, atau pecahan berhingga apa pun, tetapi `Counter` tidak menyediakan transaksi basis data maupun presisi pembukuan. Jangan pernah menggunakannya untuk akuntansi keuangan.

### Pra-pemeriksaan deduplikasi volume tinggi (`BloomFilter`)

`BloomFilter` memeriksa apakah suatu item mungkin sudah pernah terlihat dengan pemakaian memori sangat kecil (mengizinkan sedikit tingkat false-positive dengan nol false-negative):

```ts
const couponBloom = caching.getBloomFilter({
  namespace: 'orders:coupons',
});

// Alokasikan kapasitas dan tingkat galat di awal saat penyiapan kampanye (idempoten untuk opsi identik; tidak perlu dipanggil di setiap permintaan)
await couponBloom.reserve(campaignId, {
  capacity: 100_000,
  errorRate: 0.001,
});

// false menjamin item belum pernah terlihat; true berarti mungkin sudah terlihat dan tetap perlu dicek ke basis data
const maybeUsed = await couponBloom.has(campaignId, couponCode);
if (!maybeUsed) {
  await couponBloom.add(campaignId, couponCode);
}
```

- **Lakukan `reserve` sebelum memakai, hapus setelah selesai**: membaca atau menulis sebelum `reserve()`, atau memanggil `reserve()` lagi dengan opsi berbeda, akan melempar kesalahan. `BloomFilter` tidak pernah kedaluwarsa secara otomatis, jadi panggil `delete(campaignId)` secara eksplisit saat kampanye berakhir untuk membebaskan memori.
- **Siap pakai untuk deployment multi-instans**: driver Redis Enterprise berjalan di Redis standar >= 6.2 tanpa memerlukan modul RedisBloom. Namun, melampaui `capacity` atau mengalami eviction kunci Redis akan meningkatkan laju false-positive dan membatalkan jaminan nol false-negative.

### Empat batasan pengembangan utama

1. **`wrap()` hanya menggabungkan pemuatan konkuren dalam satu proses**: permintaan bersamaan untuk kunci yang sama yang belum ada pada instans `Cache` yang sama hanya menjalankan `loader` satu kali, tetapi instans terpisah dalam klaster multi-instans tetap bisa masing-masing menjalankan `loader` sekali. Pasangkan dengan [Kunci konkurensi](concurrency.md) jika diperlukan serialisasi ketat lintas instans.
2. **`undefined` tidak di-cache, sementara `null` dan nilai falsy lainnya tetap di-cache**: jika `loader` pada `wrap()` mengembalikan `undefined`, tidak ada yang ditulis ke penyimpanan (memanggil `cache.set(key, undefined)` langsung akan melempar kesalahan di Redis Enterprise). `null`, `false`, `0`, dan `''` di-cache secara normal. Kembalikan dan cache `null` secara eksplisit untuk mencegah cache penetration.
3. **Prioritas TTL dan batasan satuan**: urutan prioritas efektif adalah "`ttl` per operasi > `defaultTtl` namespace > `defaultTtl` konfigurasi provider > tanpa kedaluwarsa" (saat driver `memory` mengonfigurasi `maxTtl`, TTL efektif juga dibatasi maksimal `maxTtl`). Bidang konfigurasi dan `getCache({ defaultTtl })` menerima angka milidetik positif atau string durasi huruf kecil (seperti `'500ms'`, `'30s'`, `'5m'`, `'1h'`, `'1d'`). Argumen `ttl` metode runtime wajib berupa angka milidetik positif berhingga (`0`, nilai negatif, `NaN`, dan `Infinity` semuanya melempar kesalahan).
4. **Pilih secara eksplisit di antara banyak provider, tanpa fallback diam-diam**: teruskan `provider` ke `getCache`, `getCounter`, atau `getBloomFilter` untuk memilih provider non-default (misalnya menjaga entri panas lokal di `provider: 'memory'` sambil memakai `redis` default untuk status bersama klaster). Nama provider yang tidak dikonfigurasi atau driver yang tidak terdaftar langsung melempar kesalahan alih-alih diam-diam mundur ke memori.

## Konfigurasi produksi dan cache bersama Redis Enterprise

### Menyetel provider memori lokal (config.yml)

Templat default `server/config/caching.ts` mengonfigurasi awal provider `memory` (default: `default: 'memory'`, `defaultTtl: '5m'`, `maxSize: 2_000`, `useClone: true`) dan tidak mendefinisikan pemetaan variabel lingkungan `CACHING_*` bawaan. Timpa pengaturan sesuai kebutuhan di `config.yml` pada root deployment:

```yaml
# config.yml (di root aplikasi)
caching:
  default: memory
  providers:
    memory:
      driver: memory
      defaultTtl: 10m
      maxTtl: 1h
      maxSize: 5000
      checkInterval: 1m
      useClone: true
```

| Opsi | Default templat | Deskripsi |
| --- | --- | --- |
| `defaultTtl` | `'5m'` | TTL default tingkat provider untuk `Cache` (milidetik positif atau string durasi) |
| `maxTtl` | Tidak ada | Batas maksimum TTL yang diizinkan untuk `Cache` (milidetik positif atau string durasi) |
| `maxSize` | `2000` | Batas entri LRU independen per namespace `Cache` atau `Counter` (bilangan bulat positif) |
| `checkInterval` | Tidak ada | Interval penyapuan latar belakang untuk membersihkan entri `Cache` kedaluwarsa (milidetik positif atau string durasi) |
| `useClone` | `true` | Melakukan deep-clone nilai `Cache` saat baca dan tulis agar mutasi pemanggil tidak merusak data cache |

### Deployment multi-instans: beralih ke provider Redis Enterprise

> [!NOTE]
> Provider cache Redis disediakan oleh plugin Enterprise `@nocobase/app-plugin-caching-redis` dan memerlukan server Redis standar standalone >= 6.2. Templat Community dan Professional tidak menyertakan plugin ini. Templat Enterprise memasangnya tanpa mengaktifkannya; sebelum digunakan, daftarkan `@nocobase/app-plugin-caching-redis/server` secara eksplisit di `server/plugins.ts` pada setiap instans.

Langkah 1: daftarkan plugin di `server/plugins.ts`, idealnya di urutan pertama (setidaknya sebelum autentikasi dan plugin lain yang bergantung pada cache bersama; templat default sudah mendaftarkan `CachingProvider` inti di `server/app.ts` mendahului plugin, memastikan koneksi terbuka pertama kali di `boot()` dan tuntas terkuras sebelum terputus dalam urutan terbalik saat `shutdown()`):

```ts
// server/plugins.ts
import cachingRedis from '@nocobase/app-plugin-caching-redis/server';
import {
  defineServerPlugins,
  type AppServerPlugins,
} from '@nocobase/app-server/plugins';
// ... impor plugin lainnya

const serverPlugins: AppServerPlugins = defineServerPlugins([
  cachingRedis,
  // ... plugin lainnya
]);

export default serverPlugins;
```

Langkah 2: konfigurasikan `driver: redis` di `config.yml` pada root deployment lalu setel `default` ke provider tersebut:

```yaml
# config.yml
caching:
  default: redis
  providers:
    memory:
      driver: memory
      defaultTtl: 5m
    redis:
      driver: redis
      keyPrefix: orders-prod
      defaultTtl: 5m
      connectTimeoutMs: 2000
      commandTimeoutMs: 5000
      shutdownTimeoutMs: 30000
      connection:
        host: 127.0.0.1
        port: 6379
        db: 0
```

> [!WARNING]
> Jangan gunakan placeholder `${VAR}` di `config.yml`: konfigurasi YAML tidak mengekspansi variabel lingkungan secara otomatis, dan plugin caching tidak memiliki pemetaan implisit bawaan `REDIS_PASSWORD` (lihat [Konfigurasi](configuration.md)). Untuk menyuntikkan kata sandi dari variabel lingkungan, tambahkan pemetaan `env` eksplisit dengan `secret: true` di `server/config/caching.ts` aplikasi Anda.

```ts
// server/config/caching.ts (tambahkan pemetaan env di atas konfigurasi templat default)
import { defineAppConfig, envString } from '@nocobase/app-server/config';
import type { CachingConfig } from '@nocobase/caching';

export default defineAppConfig<CachingConfig>({
  env: {
    REDIS_PASSWORD: envString('providers.redis.connection.password', {
      secret: true,
    }),
  },
  // ... pertahankan fields, secret, dan defaults asli templat
});
```

Segmen `redis` pada path harus cocok dengan nama provider di `config.yml`, dan `REDIS_PASSWORD` hanya boleh disetel di lingkungan tempat provider tersebut dideklarasikan (jika tidak, penggabungan konfigurasi menciptakan entri tak valid tanpa `driver` dan memblokir startup). Jika Redis ACL diaktifkan, setel juga `username` di bawah `connection`.

Lima batasan penting saat menggunakan cache Redis di produksi:

1. **Daftar izin ketat dan batas koneksi**: mewajibkan `driver: 'redis'`, `keyPrefix` tidak kosong, dan `connection.host`. `connection` hanya menerima `host`, `port` (default `6379`), `db` (default `0`), `username`, dan `password`; `connection.url`, TLS, Redis Cluster, Sentinel, serta bidang khusus `memory` tidak didukung. Selama `boot()`, plugin memvalidasi dan aktif terhubung ke **semua** provider `driver: 'redis'` di `caching.providers` (meskipun `default` masih `memory`).
2. **Validasi nilai JSON biasa yang ketat**: nilai yang ditulis ke `Cache` hanya boleh `null`, boolean, string, angka berhingga (tidak termasuk `-0`), array rapat, dan objek biasa. `Date`, `Buffer`, `Map` / `Set`, instans kelas kustom, nilai properti `undefined`, properti fungsi, aksesor, dan referensi melingkar semuanya langsung melempar kesalahan. Konversikan tanggal dan objek domain ke JSON biasa sebelum meng-cache (misalnya mengonversi tanggal ke string ISO).
3. **Batas ukuran dan batch keras**: `limits` default merupakan batas atas keras: `1 MiB` per nilai, `4 KiB` per kunci fisik, `1000` item dan `8 MiB` per operasi batch, serta bitmap `8 MiB` dengan `32` fungsi hash untuk Bloom filter. `limits` yang dikonfigurasi hanya dapat diturunkan, tidak pernah dinaikkan. `setMany` tidak bersifat transaksional, sehingga kegagalan di tengah batch tidak melakukan rollback entri yang sudah tertulis.
4. **Fail-fast tanpa sambung ulang otomatis**: antrean offline, percobaan ulang perintah, dan sambung ulang otomatis dinonaktifkan. Kegagalan melempar kesalahan yang disanitasi tanpa membocorkan kredensial atau nilai kunci, dan koneksi TCP yang terputus penuh mengharuskan restart instans aplikasi untuk pulih. Jangan pernah mencoba ulang `take()` atau `increment()` secara membabi buta saat hasilnya tidak diketahui.
5. **Isolasi lingkungan dan diagnostik operasional**: gunakan `keyPrefix` berbeda untuk tiap lingkungan (identik di semua instans dalam lingkungan yang sama, meski awalan bukanlah batas kontrol akses). Konfigurasikan `maxmemory-policy noeviction` pada server Redis yang menyimpan status autentikasi atau counter pembatasan laju, dan jangan pernah menjalankan `FLUSHDB` / `FLUSHALL`. Panggil `caching.describe()` untuk membaca ringkasan berbagi bebas kredensial secara aman (modul seperti [Autentikasi](authentication.md) menggunakannya untuk memverifikasi `sharing === 'shared'`).

### Driver kustom dan isolasi pengujian unit

- **Memperluas dengan driver cache kustom**: di dalam `ServiceProvider.register()` kustom, panggil `app.container.resolve(cachingToken).registerDriver({ name, sharing, createProvider })` untuk mendaftarkan driver tingkat instans. `createProvider` wajib sinkron, dan Anda sebaiknya mendeklarasikan `sharing: 'local' | 'shared'` secara eksplisit (jika tidak `caching.describe()` melaporkan `'unknown'`).
- **Isolasi pengujian unit**: di pengujian unit Vitest, panggil `createCaching()` dari `@nocobase/caching` untuk membuat instans in-memory terisolasi bagi layanan yang diuji, lalu bersihkan di `afterEach`:

```ts
import { afterEach, expect, it } from 'vitest';
import { createCaching, type Caching } from '@nocobase/caching';

let caching: Caching | undefined;

afterEach(async () => {
  await caching?.dispose();
  caching = undefined;
});

it('menggunakan cache in-memory terisolasi', async () => {
  caching = createCaching();
  const cache = caching.getCache({ namespace: 'orders:test' });
  await cache.set('customer:1', { tier: 'gold' });
  expect(await cache.get('customer:1')).toEqual({ tier: 'gold' });
});
```

## Dokumentasi terkait

- [Kunci konkurensi](concurrency.md): eksklusi mutual bagian kritis lintas instans dan executor sinkron
- [Konfigurasi](configuration.md): deklarasi `server/config/`, pemetaan variabel lingkungan eksplisit, dan penyensoran rahasia
- [Autentikasi](authentication.md): berbagi status autentikasi multi-instans dan koordinasi dengan `caching.describe()`
- [Event perubahan data](../database/events.md): invalidasi cache presisi setelah transaksi basis data commit
- [Deployment](../deployment.md): penyiapan produksi satu node dan klaster multi-instans tanpa status Enterprise
- [Ringkasan deployment klaster](../../../manual/operations/cluster/overview.md): pemeriksaan kesiapan klaster Enterprise dan infrastruktur bersama
- [Token layanan](../../reference/service-tokens.md): pencarian cepat jalur impor `ServiceToken` inti dan plugin
- [Pengujian](../testing.md): lapisan pengujian aplikasi, lingkungan Vitest terisolasi, dan verifikasi integrasi
