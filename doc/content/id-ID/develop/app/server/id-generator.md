---
title: Generator ID
metaDescription: "Panduan langkah demi langkah @nocobase/snowflake dan idGeneratorToken di server NocoBase 3 untuk ID terdistribusi bilangan bulat aman 53-bit JavaScript: penggunaan langsung, pemakaian ulang di migrasi dan penguraian, batasan luapan dan mundurnya jam sistem, pengaturan multi-instans manual, serta alokasi worker ID otomatis Enterprise."
---

NocoBase 3 menggunakan `@nocobase/snowflake` untuk menghasilkan ID terdistribusi bilangan bulat aman 53-bit JavaScript yang meningkat secara tren (dalam batas `Number.MAX_SAFE_INTEGER`), menyeimbangkan lokalitas indeks kunci utama basis data, pengiriman JSON tanpa kehilangan presisi, serta pembuatan ID multi-instans tanpa koordinator.

Templat bawaan sudah mendaftarkan `IdGeneratorProvider` di `server/app.ts` dan mengonfigurasi `workerId: 0` di `server/config/snowflake.ts`. **Untuk pengembangan satu instans, tidak diperlukan konfigurasi tambahan: cukup resolve `idGeneratorToken` dan langsung mulai membuat ID.**

> [!TIP]
> Deployment multi-instans wajib memberikan `workerId` unik (`0..31`) bagi setiap instans yang berjalan bersamaan: tetapkan replika statis secara manual melalui `SNOWFLAKE_WORKER_ID`, atau gunakan plugin alokasi otomatis Enterprise di bawah untuk orkestrasi kontainer dan autoscaling. Untuk arsitektur multi-instans, lihat [Ringkasan deployment klaster](../../../manual/operations/cluster/overview.md) dan [Klaster PM2 dan Docker Compose](../../../manual/operations/cluster/pm2-and-docker.md).

## Mulai cepat: Membuat dan menguraikan ID

### Membuat ID di layanan dan rute

Resolve `idGeneratorToken` dari `@nocobase/app-server/id-generator`, lalu panggil `generate()` secara sinkron (mengembalikan `number` bilangan bulat aman 53-bit) atau `generateString()` (mengembalikan representasi string desimalnya):

```ts
// Di dalam handler rute atau metode layanan bisnis
import { idGeneratorToken } from '@nocobase/app-server/id-generator';

const idGenerator = app.container.resolve(idGeneratorToken);

const orderId = idGenerator.generate(); // number bilangan bulat aman 53-bit
const orderIdStr = idGenerator.generateString(); // bentuk string desimal
```

Saat menyimpan ID Snowflake numerik di basis data, tipe kolom wajib berupa `bigInt` (`integer` 32-bit akan langsung meluap; lihat [Koleksi dan bidang](../database/collections.md)). Gunakan kolom `string` apabila menyimpan nilai dari `generateString()`.

### Menggunakan ulang generator di migrasi dan seed basis data

`container` yang diteruskan ke callback migrasi dan seed basis data adalah resolver berdaftar izin yang secara otomatis menjembatani `idGeneratorToken` lapisan aplikasi (lihat [Migrasi basis data](../database/migrations.md)). Bahkan ketika alokasi slot otomatis Enterprise diaktifkan, framework memperoleh worker ID sebelum menjalankan tugas migrasi, sehingga kode bisnis dan migrasi selalu berbagi generator yang sama:

```ts
import { idGeneratorToken } from '@nocobase/app-server/id-generator';
import { defineMigration } from '@nocobase/db';

export default defineMigration({
  name: '202612100001_backfill_order_numbers',
  async up({ query, container }) {
    const idGenerator = container.resolve(idGeneratorToken);
    const rows = await query
      .selectFrom('orders')
      .select(['id'])
      .where('orderNumber', 'is', null)
      .execute();

    for (const row of rows) {
      await query
        .updateTable('orders')
        .set({ orderNumber: idGenerator.generateString() })
        .where('id', '=', row.id)
        .execute();
    }
  },
  irreversible: true,
});
```

### Menguraikan komponen ID untuk pemecahan masalah

`IdGeneratorService` hanya mengekspos `generate()` dan `generateString()`. Untuk memeriksa stempel waktu, worker ID, dan urutan yang tertanam di dalam suatu ID saat pemecahan masalah atau audit, buat instans `SnowflakeIdGenerator` dengan `epoch` yang sama lalu panggil metode instans `parse()` (bukan metode statis, dan menerima masukan `number` maupun `string` desimal):

```ts
import {
  SNOWFLAKE_EPOCH_SECONDS,
  SnowflakeIdGenerator,
} from '@nocobase/snowflake';

// Hanya untuk penguraian; epoch wajib sama dengan konfigurasi saat ID dibuat (default SNOWFLAKE_EPOCH_SECONDS)
const parser = new SnowflakeIdGenerator({
  workerId: 0,
  epoch: SNOWFLAKE_EPOCH_SECONDS,
});

const parts = parser.parse(orderId);
// -> { id: number, timestamp: number (detik Unix), workerId: number, sequence: number }
```

> [!IMPORTANT]
> **Waktu pemanggilan siklus hidup**: Memanggil `resolve(idGeneratorToken)` saat `ServiceProvider.register()` bersifat aman (host mengembalikan wrapper penerus yang stabil), tetapi **jangan pernah memanggil `generate()` atau `generateString()` di dalam `register()`**. Pembuatan ID pertama langsung mengunci implementasi mendasarnya; jika terpicu sebelum plugin ekstensi terdaftar, aplikasi akan secara permanen jatuh ke generator manual bawaan. Memanggilnya di `boot()` (setelah `IdGeneratorProvider`), handler rute, tugas latar belakang, dan migrasi basis data selalu aman.

## Struktur, kasus tepi, dan konfigurasi multi-instans manual

### Tata letak bilangan bulat aman 53-bit

Berbeda dari Snowflake 64-bit beresolusi milidetik yang umum, `@nocobase/snowflake` menggunakan **stempel waktu tingkat detik** yang dikodekan sebagai `timestampOffset * 32 * 65536 + workerId * 65536 + sequence`, sehingga setiap ID muat secara alami dalam `number` JavaScript standar tanpa kehilangan presisi bit rendah saat serialisasi JSON:

| Segmen | Lebar dan rentang | Keterangan |
| --- | --- | --- |
| `timestampOffset` | Bit tinggi (hingga 32 bit) | **Detik Unix** yang telah berlalu sejak `epoch`; default `SNOWFLAKE_EPOCH_SECONDS = 1_605_024_000` (`2020-11-10T16:00:00Z`). Nilai milidetik lebih besar dari `1e12` otomatis dibagi `1000` |
| `workerId` | 5 bit (`0..31`) | ID node unik per instans bersamaan, dibatasi oleh `SNOWFLAKE_MAX_WORKER_ID = 31` (maksimal 32 worker bersamaan) |
| `sequence` | 16 bit (`0..65535`) | Penghitung naik per detik yang memungkinkan hingga `65,536` ID per detik per worker |

### Perilaku luapan dan mundurnya jam sistem

`@nocobase/snowflake` menerapkan strategi **fail-fast tanpa busy-wait** pada kondisi tidak normal agar tidak pernah memblokir event loop Node.js:

- **Kehabisan urutan per detik**: Membuat lebih dari `65,536` ID dalam satu detik Unix yang sama pada satu worker akan langsung melempar `'Snowflake sequence exhausted for the current second.'` alih-alih menunggu aktif hingga detik berikutnya.
- **Jam sistem mundur**: Jika jam sistem mundur 1 detik atau lebih dibandingkan pembuatan terakhir (`timestamp < lastTimestamp`), `generate()` langsung melempar galat untuk mencegah ID duplikat. Deployment multi-node di produksi wajib mengaktifkan sinkronisasi jam NTP.

### Konfigurasi multi-instans manual (`workerId` `0..31`)

`server/config/snowflake.ts` pada templat bawaan mendeklarasikan konfigurasi khusus bootstrap yang baca-saja (`bootstrap: true`, memerlukan restart saat diubah) dengan nilai default `workerId: 0` dan `epoch: 1605024000`, serta dapat ditimpa melalui variabel lingkungan **`SNOWFLAKE_WORKER_ID`**:

```yaml
# config.yml (di direktori root aplikasi)
snowflake:
  workerId: 1
  epoch: 1605024000
```

- **`workerId` dibatasi secara ketat pada bilangan bulat `0..31`**: Abaikan komentar `0 to 1023` yang mungkin muncul di templat; validator menolak tegas nilai `32` ke atas, dan generator bawaan dibangun serta divalidasi secara lazy saat pembuatan ID pertama.
- **Deployment multi-instans manual**: Tetapkan `workerId` (`0..31`) yang tidak saling tumpang tindih pada setiap instans yang berjalan bersamaan melalui `SNOWFLAKE_WORKER_ID` atau `config.yml` masing-masing instans.
- **Jangan pernah mengubah `epoch` di tengah jalan**: Pertahankan epoch bawaan pada aplikasi yang sudah memiliki data; mengubahnya di tengah jalan menyebabkan tabrakan ID atau hasil penguraian stempel waktu yang melenceng.

## Alokasi worker ID otomatis Enterprise

> [!NOTE]
> Alokasi worker ID otomatis disediakan oleh plugin Enterprise `@nocobase/app-plugin-snowflake-worker`. Templat Community dan Professional tidak menyertakan plugin ini; templat Enterprise memasangnya secara bawaan tanpa mengaktifkannya, sehingga Anda wajib mengganti pabrik konfigurasi, mendaftarkan plugin, dan menyetel `mode: auto` di `config.yml` secara eksplisit.

Pada lingkungan berorkestrasi kontainer atau autoscaling, mengelola `SNOWFLAKE_WORKER_ID` secara manual rawan menimbulkan bentrokan. Dengan `@nocobase/app-plugin-snowflake-worker` aktif, instans secara otomatis memperoleh dan melepaskan slot `0..31` melalui basis data relasional bersama default milik aplikasi, sementara kode bisnis tetap memanggil `idGeneratorToken` secara sinkron tanpa perubahan apa pun.

### Aktifkan alokasi otomatis dalam tiga langkah

Langkah 1: **Ganti** `server/config/snowflake.ts` pada aplikasi Anda (ganti isi file tersebut alih-alih menumpuk beberapa pabrik konfigurasi; biarkan posisi `IdGeneratorProvider` setelah `DatabaseProvider` di `server/app.ts` tidak berubah):

```ts
// server/config/snowflake.ts
import { defineSnowflakeWorkerConfig } from '@nocobase/app-plugin-snowflake-worker/config';

export default defineSnowflakeWorkerConfig();
```

Langkah 2: Daftarkan entri plugin server dan CLI secara eksplisit di `server/plugins.ts` dan `cli/plugins.ts`:

```ts
// server/plugins.ts
import snowflakeWorker from '@nocobase/app-plugin-snowflake-worker/server';
import {
  defineServerPlugins,
  type AppServerPlugins,
} from '@nocobase/app-server/plugins';

const serverPlugins: AppServerPlugins = defineServerPlugins([
  // ...plugin lainnya
  snowflakeWorker,
]);

export default serverPlugins;
```

```ts
// cli/plugins.ts
import snowflakeWorkerCli from '@nocobase/app-plugin-snowflake-worker/cli';
import { defineCliPlugins, type AppCliPlugins } from '@nocobase/app-cli';

const cliPlugins: AppCliPlugins = defineCliPlugins([
  // ...plugin CLI lainnya
  snowflakeWorkerCli,
]);

export default cliPlugins;
```

Untuk melihat **Running instances** dan melepas slot yang macet secara aman lewat antarmuka di **System settings › System › Cluster readiness**, impor juga `@nocobase/app-plugin-snowflake-worker/client` di `client/plugins.ts` lalu tambahkan `snowflakeWorker()` ke `defineClientPlugins([...])` (tetap menyala bersih meskipun plugin cluster readiness tidak terpasang).

Langkah 3: Aktifkan `mode: auto` secara eksplisit di `config.yml` pada root aplikasi (jika diabaikan atau diatur `mode: manual`, mode manual host tetap aktif tanpa beban basis data; beralih mode memerlukan restart):

```yaml
# config.yml (di direktori root aplikasi)
snowflake:
  mode: auto
  # Opsional: batasi slot yang dapat dialokasikan ke subset 1..32 bilangan bulat unik dalam 0..31 (default seluruh 32 slot;
  # berguna saat migrasi bertahap dari mode manual ke auto agar menghindari ID yang masih dipakai node manual)
  workerIds: [0, 1, 2, 3, 4, 5, 6, 7]
  releasePolicy:
    # Strategi default yang aman; beralih ke heartbeat-timeout wajib menentukan timeoutSeconds secara eksplisit (>= 86400)
    strategy: manual
```

### Empat batasan runtime dan risiko untuk produksi

1. **Persyaratan basis data dan cakupan konfigurasi**: Alokasi otomatis mendukung basis data relasional bersama default (tidak terbatas pada PostgreSQL atau MySQL), otomatis menyiapkan tabel koordinasinya saat startup, serta memperoleh worker ID sebelum migrasi dan seed dijalankan. Pada **SQLite**, meskipun `mode: auto` diatur, sistem otomatis kembali ke mode manual host dan mencatat peringatan. Mode auto non-SQLite selalu menggunakan epoch standar dan mengabaikan `workerId`, `epoch`, serta `SNOWFLAKE_WORKER_ID`.
2. **Diagnostik heartbeat terisolasi dari pembuatan lokal**: Setiap instans melaporkan heartbeat tiap `30` detik melalui pool satu koneksi khusus (dengan backoff eksponensial hingga `300` detik saat gagal) dan menjalankan penyapuan daur ulang kira-kira tiap `5` menit. Gangguan sesaat atau timeout basis data hanya mencatat peringatan diagnostik dan **tidak pernah memblokir atau menginterupsi** pembuatan ID lokal pada node yang sudah memegang slot.
3. **Pelepasan teratur, cooldown, dan risiko kebijakan pelepasan**:
   - Saat shutdown teratur (graceful shutdown), instans terlebih dahulu menonaktifkan pembuatan ID lokal secara sinkron dan permanen, baru melepaskan slotnya. **Baik pelepasan teratur maupun pelepasan manual secara default tidak menambahkan cooldown ekstra (`0` detik)**, hanya memajukan batas pemakaian ulang slot ke detik tertinggi yang sudah dihasilkan proses tersebut untuk mencegah pemakaian ulang pada detik yang sama.
   - Default `strategy: manual` tidak pernah mengambil ulang otomatis slot yang dipegang instans yang mati secara tidak normal. `strategy: heartbeat-timeout` mewajibkan `timeoutSeconds` eksplisit (`86400..2147483647` detik, minimal 24 jam) dan menambahkan cooldown tetap `60` detik saat pengambilan ulang karena timeout (jika pool slot penuh saat startup, penyapuan kompensasi juga berjalan mengikuti kebijakan tersimpan masing-masing slot). Kebijakan disimpan pada tiap rekaman alokasi slot, sehingga **mengubah `releasePolicy` hanya berlaku untuk slot yang baru dialokasikan** dan tidak pernah mengambil ulang slot lama secara surut. Selain itu, **baik daur ulang timeout maupun cooldown bukanlah mekanisme fencing**: jika proses lama yang tidak terjangkau ternyata masih hidup dan membuat ID, mengalokasikan ulang worker ID yang sama akan menyebabkan ID duplikat. Pertahankan strategi default `manual` apabila keamanan ketat diutamakan.
4. **Persyaratan sinkronisasi jam host lokal**: Alokasi slot, pemeriksaan cooldown, dan evaluasi timeout semuanya mengandalkan **jam lokal node aplikasi dan CLI** (bukan waktu basis data), dan pemilik baru memeriksa pada setiap pembuatan ID bahwa jam lokalnya secara ketat lebih besar daripada batas pemakaian ulang yang diwarisi. Aktifkan sinkronisasi jam NTP di setiap node aplikasi dan host operasional.

### Pemecahan masalah operasional, perintah CLI, dan endpoint HTTP

Saat mendeteksi instans yang hilang, gunakan 4 perintah CLI yang terdaftar di `cli/plugins.ts` untuk inspeksi offline dan pelepasan aman (perintah admin tidak menyalakan aplikasi maupun memakai slot; `list`, `inspect`, dan `release` tidak membuat tabel otomatis, sehingga jalankan `prepare` terlebih dahulu jika aplikasi belum pernah boot dalam `mode: auto`; slot yang masih mengirim heartbeat dalam 120 detik terakhir ditolak tanpa pengambilalihan paksa):

```sh
pnpm nocobase snowflake-worker prepare --json             # Otomatis dibuat pada boot mode: auto pertama; jalankan dulu untuk penyiapan offline
pnpm nocobase snowflake-worker list --status suspect --json
pnpm nocobase snowflake-worker inspect 7 --json
# Setelah memastikan proses lama berhenti permanen dan tidak akan restart otomatis, pratinjau dulu lalu sertakan --apply (opsional --cooldown-seconds)
pnpm nocobase snowflake-worker release 7 --expect-owner '<owner>' --confirmed-stopped --reason 'Pod terminated' --json
pnpm nocobase snowflake-worker release 7 --expect-owner '<owner>' --confirmed-stopped --reason 'Pod terminated' --apply --json
```

`@nocobase/app-plugin-snowflake-worker/server` (dan `@nocobase/app-plugin-snowflake-worker/server/tokens`) mengekspor `snowflakeWorkerStoreToken`, dan plugin ini menyediakan 3 endpoint HTTP yang dapat di-eject (seluruh respons membawa `Cache-Control: no-store` dan menerima API key dengan izin yang disyaratkan):

| Endpoint HTTP | `operationId` | Izin dan perilaku |
| --- | --- | --- |
| `GET /api/snowflakeWorker/workers` | `snowflakeWorkerListWorkers` | `resource:cluster.readiness` `read`; mengembalikan slot yang terpakai dan dalam masa cooldown (tidak termasuk slot kosong; kapasitas total adalah `capacity: 32`); pada mode manual atau SQLite mengembalikan `workerId` tetap dan daftar kosong |
| `GET /api/snowflakeWorker/workers/:workerId` | `snowflakeWorkerGetWorker` | `resource:cluster.readiness` `read` (khusus mode auto non-SQLite); memeriksa status satu slot beserta 20 entri audit pelepasan terbarunya |
| `POST /api/snowflakeWorker/workers/:workerId/release` | `snowflakeWorkerReleaseWorker` | Memerlukan keduanya: `resource:cluster.readiness` `read` dan `resource:snowflakeWorker` `release` (risiko tinggi); `apply: false` hanya mempratinjau, sedangkan `apply: true` mewajibkan header `Idempotency-Key` (format ketat `<stempel waktu ms 13 digit>.<UUIDv4>`, menggunakan ulang kunci dan body yang sama saat percobaan ulang), `expectOwner`, `confirmedStopped: true`, dan `reason` (opsional `cooldownSeconds`) |

## Implementasi kustom dan pengujian unit

Untuk mengganti algoritma Snowflake bawaan atau mengintegrasikan layanan segmen ID eksternal, daftarkan satu implementasi pada `idGeneratorImplementationToken` (dari `@nocobase/app-server/id-generator`, mengimplementasikan `IdGeneratorImplementation`, yang memperluas `IdGeneratorService` dengan `initialize(): Promise<void>`) di dalam `ServiceProvider.register()` milik plugin kustom:

- `IdGeneratorProvider.boot()` otomatis menunggu `initialize()` milik implementasi tersebut; mendaftarkan lebih dari satu implementasi langsung melempar galat sesuai aturan container.
- Host tidak menyediakan hook pembersihan ekstensi, sehingga plugin harus **menonaktifkan pembuatan ID secara sinkron sebelum melepaskan sumber daya secara asinkron** di `shutdown()` miliknya sendiri. Baik kegagalan inisialisasi maupun shutdown tidak pernah jatuh diam-diam ke generator manual bawaan.

Pengujian unit dapat langsung membuat instans `SnowflakeIdGenerator` dengan `clock` yang dapat disuntikkan untuk memverifikasi bilangan bulat aman, penguraian bolak-balik, penolakan `workerId` tidak valid, dan perlindungan mundurnya jam sistem:

```ts
import { describe, expect, it } from 'vitest';
import {
  SNOWFLAKE_EPOCH_SECONDS,
  SnowflakeIdGenerator,
} from '@nocobase/snowflake';

describe('snowflake id generator', () => {
  it('generates JS-safe IDs, parses parts, and rejects invalid inputs', () => {
    let now = (SNOWFLAKE_EPOCH_SECONDS + 100) * 1_000;
    const gen = new SnowflakeIdGenerator({
      workerId: 7,
      clock: () => now,
    });

    const id = gen.generate();
    expect(Number.isSafeInteger(id)).toBe(true);
    expect(gen.parse(id)).toEqual({
      id,
      timestamp: SNOWFLAKE_EPOCH_SECONDS + 100,
      workerId: 7,
      sequence: 0,
    });

    // Tolak workerId di luar rentang dan jam sistem yang mundur
    expect(() => new SnowflakeIdGenerator({ workerId: 32 })).toThrow();
    now -= 1_000;
    expect(() => gen.generate()).toThrow('clock moved backwards');
  });
});
```

## Dokumentasi terkait

- [Migrasi basis data](../database/migrations.md): Menggunakan ulang `idGeneratorToken` melalui container terbatas di migrasi dan backfill
- [Konfigurasi](configuration.md): Konfigurasi baca-saja khusus bootstrap (`bootstrap: true`), `config.yml`, dan pemetaan variabel lingkungan
- [Layanan dan container](services-and-container.md): Fase siklus hidup `ServiceProvider` serta pendaftaran dan resolusi token container
- [Service token](../../reference/service-tokens.md): Referensi cepat jalur impor service token inti dan plugin
- [Ringkasan deployment klaster](../../../manual/operations/cluster/overview.md): Halaman kesiapan klaster Enterprise dan diagnostik instans aktif
- [Klaster PM2 dan Docker Compose](../../../manual/operations/cluster/pm2-and-docker.md): Penetapan `workerId` multi-replika dan praktik rollout
