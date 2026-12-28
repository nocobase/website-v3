---
title: Realtime
metaDescription: "Panduan langkah demi langkah @nocobase/realtime dan realtimeServiceToken di server NocoBase 3: deklarasikan topik dan publikasikan setelah commit transaksi dalam dua langkah, terapkan otorisasi ulang sumber daya dinamis dan pemutusan sesi, jaga proxy Nginx tetap aktif, serta konfigurasikan batas config.yml dan siaran lintas instans Redis Enterprise."
---

Ketika data backend berubah dan halaman browser yang sedang terbuka perlu segera diperbarui, gunakan `@nocobase/realtime` untuk mendorong sinyal invalidasi ringan (atau snapshot yang dapat digantikan) ke koneksi yang berlangganan agar frontend mengambil ulang data terbaru melalui endpoint HTTP yang terotorisasi.

Saat `options.websocket` tidak dikustomisasi, templat bawaan secara otomatis merangkai `RealtimeProvider` (dengan broker satu proses `inMemory` bawaan) dan endpoint upgrade `/ws`. **Selama pengembangan, tidak diperlukan konfigurasi tambahan: cukup resolve `realtimeServiceToken` dan langsung gunakan.**

> [!TIP]
> Pesan realtime secara sengaja bersifat **satu arah dari server ke klien, best-effort, dan tidak persisten**. Jangan pernah memasukkan bidang sensitif atau agregat domain lengkap ke dalam payload push. Untuk event domain tahan lama yang terikat secara atomik dengan transaksi basis data, lihat [Message broker](message-broker.md); untuk eksekusi asinkron atau jadwal berulang, lihat [Tugas latar belakang](jobs.md) dan [Antrean](queues.md); untuk langganan browser dan pengambilan ulang berjeda (debounced refetching), lihat [Langganan realtime](../client/realtime.md).

## Mulai cepat: Selesaikan siklus push dalam dua langkah

Di NocoBase 3, klien tidak dapat berlangganan topik yang belum dideklarasikan dan dilarang mengirim frame `publish` (protokol menolaknya dengan `PUBLISH_FORBIDDEN`). Di sisi server, hanya dua langkah yang diperlukan untuk melengkapi siklusnya.

### Langkah 1: Deklarasikan topik di `ServiceProvider.boot()`

Resolve `realtimeServiceToken` dari `@nocobase/app-server/realtime`, deklarasikan topik Anda saat aplikasi `boot()`, lalu tutup handle-nya di `shutdown()`:

```ts
import type { Application } from '@nocobase/app-server/application';
import {
  realtimeServiceToken,
  type RealtimePublicTopic,
  type RealtimeUserTopic,
} from '@nocobase/app-server/realtime';
import { ServiceProvider } from '@nocobase/service-provider';

export default class OrdersRealtimeProvider extends ServiceProvider<Application> {
  public readonly name = 'app/orders-realtime';
  public orderListTopic!: RealtimePublicTopic<{ changed: true }>;
  public inboxBadgeTopic!: RealtimeUserTopic<{ unreadCount: number }>;

  public override async boot(): Promise<void> {
    const realtime = this.app.container.resolve(realtimeServiceToken);

    // Topik siaran: mengembalikan publish(payload), mengirim ke seluruh pelanggan terotorisasi pada topik ini
    this.orderListTopic = realtime.defineTopic<{ changed: true }, 'public'>(
      'orders:list',
      {
        audience: 'public',
        authenticated: true,
        delivery: 'latest',
      },
    );

    // Topik per pengguna: mewajibkan principal terautentikasi dan mengembalikan publishFor(userId, payload)
    this.inboxBadgeTopic = realtime.defineTopic<{ unreadCount: number }, 'user'>(
      'notifications:inbox',
      {
        audience: 'user',
        delivery: 'latest',
      },
    );
  }

  public override async shutdown(): Promise<void> {
    this.orderListTopic?.close();
    this.inboxBadgeTopic?.close();
  }
}
```

- **Aturan penamaan dan konflik**: Nama topik harus diawali huruf kecil, panjang maksimal 128 karakter, dan hanya boleh berisi huruf kecil, angka, titik dua `:`, dan tanda hubung `-` (`/^[a-z][a-z0-9:-]{0,127}$/`; huruf kapital atau garis bawah melempar `INVALID_TOPIC`). Setiap pola yang tumpang tindih dengan topik atau keluarga topik yang sudah ada melempar `TOPIC_ALREADY_REGISTERED`.
- **Menutup handle**: Memanggil `close()` membatalkan pendaftaran definisi dan mengirim frame `unsubscribed` ke pelanggan aktif. Publikasi berikutnya melalui handle tersebut melempar `TOPIC_CLOSED`.

### Langkah 2: Publikasikan sinyal setelah transaksi basis data di-commit

Sinyal penyegaran realtime wajib dikirim **setelah** transaksi basis data di-commit. Jika tidak, browser yang langsung mengambil ulang data bisa membaca data lama yang belum di-commit, atau memicu penyegaran yang tidak perlu setelah rollback.

Publikasikan di dalam callback `tx.afterCommit(...)` milik koneksi transaksi dan tangkap galat broker di dalam callback agar kegagalan push tambahan tidak pernah merusak operasi bisnis yang sudah di-commit:

```ts
import { databaseManagerToken } from '@nocobase/db';

const database = app.container.resolve(databaseManagerToken);

await database.transaction(async (tx) => {
  const { record: order } = await tx.repository('orders').updateOne({
    filter: { id: orderId },
    values: { status: 'paid', version: currentVersion + 1 },
  });

  tx.afterCommit(async () => {
    try {
      await orderListTopic.publish({ changed: true });
      await inboxBadgeTopic.publishFor(String(order.buyerId), { unreadCount });
    } catch (err) {
      logger.error({ err, orderId }, 'Failed to publish realtime invalidation');
    }
  });
});
```

Perhatikan tiga batasan saat memublikasikan:

1. **Gunakan `afterCommit` hanya pada koneksi transaksi**: Mendaftarkannya pada koneksi root akan langsung dijalankan tanpa ditunggu (awaited). Kapan pun pekerjaan harus menunggu transaksi terluar selesai di-commit, daftarkan pada handle transaksi `tx.afterCommit(...)` (lihat [Transaksi](../database/transactions.md)).
2. **Validasi JSON ketat secara sinkron dan batas 64 KiB**: `publish()` dan `publishFor()` memvalidasi payload secara sinkron sebelum batas asinkron pertama (langsung menolak meskipun tidak ada pelanggan). Nilai seperti `undefined`, `NaN`, `Infinity`, instans `Date`, referensi melingkar, dan sparse array melempar `INVALID_PAYLOAD`, dan satu frame terenkode tidak boleh melebihi `65,536` byte (`REALTIME_MAX_MESSAGE_BYTES`). Berikan `parsePayload` saat Anda memerlukan penguraian atau validasi domain.
3. **Jangan pernah melewati publikasi berdasarkan jumlah pelanggan lokal**: `realtime.subscriptionCount(topic)` hanya menghitung koneksi pada **proses saat ini** dan tidak boleh digunakan untuk melewati publikasi pada deployment multi-instans.

## Lebih lanjut: Otorisasi sumber daya dinamis, penggabungan pesan, dan pemutusan sesi

### Topik dinamis berdasarkan ID sumber daya dan otorisasi ulang (`defineTopicFamily`)

Ketika setiap rekaman bisnis membutuhkan kanalnya sendiri (misalnya `orders:detail:ord-1001`), gunakan `defineTopicFamily(pattern, options)`:

```ts
const orderDetailFamily = realtime.defineTopicFamily<
  { orderId: string },
  { version: number }
>('orders:detail:{orderId}', {
  audience: 'public',
  authenticated: true,
  delivery: 'latest',
  async authorize({ principal, params, signal }) {
    if (!principal) return false;
    return orderAccessService.canReadOrder(
      principal.userId,
      params.orderId,
      { signal },
    );
  },
});

// Format nama topik konkret: 'orders:detail:ord-1001'
const topicName = orderDetailFamily.topic({ orderId: 'ord-1001' });

// Publikasikan sinyal invalidasi ke kanal pesanan tersebut setelah commit
await orderDetailFamily.publish({ orderId: 'ord-1001' }, { version: 4 });
```

- **Batasan pola dan audiens**: `defineTopicFamily` hanya mendukung `audience: 'public'`. Setiap placeholder `{paramName}` harus menempati satu segmen penuh yang dipisahkan titik dua dan tidak boleh berada pada segmen `0` (`{domain}:list` dan `orders:detail-{orderId}` keduanya tidak valid). Nilai parameter runtime harus cocok dengan `/^[a-z0-9-]+$/`.
- **Otorisasi dua tahap saat berlangganan dan pengiriman**: `authorize` berjalan bukan hanya ketika klien berlangganan, tetapi juga **sebelum setiap pengiriman event** ke langganan tersebut (gunakan ulang kebijakan izin yang sama dengan endpoint detail HTTP terkait). Jika mengembalikan `false`, melempar galat, atau melebihi batas waktu, server menolak pengiriman dan menghapus langganan secara otomatis.
- **Selalu teruskan `signal`**: Saat `authorize` melampaui batas waktu (default 5 detik), upaya saat ini langsung ditolak, tetapi Promise mendasar yang belum selesai tetap menahan slot konkurensi global (`maxConcurrentAuthorizations`) hingga selesai. Kueri hilir harus menghormati `signal` yang diteruskan.

### Memilih antara `delivery: 'all'` dan `'latest'`

- **`delivery: 'all'` (default)**: Mengirimkan setiap event secara berurutan. Pertahankan default `'all'` saat klien mengandalkan ID per rekaman di dalam payload untuk penyegaran terarah, atau ketika pesan merepresentasikan log maupun delta inkremental.
- **`delivery: 'latest'`**: Ketika event sebelumnya untuk sebuah langganan belum terkirim, payload yang lebih baru menimpa payload lama di antrean, meringankan tekanan balik pada koneksi lambat. Gunakan opsi ini hanya untuk sinyal invalidasi seluruh daftar (seperti `{ changed: true }`) atau snapshot lengkap satu sumber daya yang dapat digantikan.

### Memutus koneksi pengguna atau sesi secara proaktif

Saat logika bisnis perlu mencabut koneksi online secara langsung, panggil metode kontrol sesi pada `RealtimeService`:

```ts
const realtime = app.container.resolve(realtimeServiceToken);

// Putus semua socket milik pengguna ini di proses saat ini, dan siarkan ke instans lain pada mode Redis Enterprise
const localUserSockets = await realtime.disconnectUser(userId);

// Putus hanya socket online yang terkait dengan sessionId tertentu
const localSessionSockets = await realtime.disconnectSession(sessionId);
```

- Plugin autentikasi dan pengguna sudah otomatis memanggil `disconnectUser` saat menonaktifkan akun, menghapus pengguna, atau mengatur ulang kata sandi. Untuk menghentikan satu sesi masuk tertentu secara langsung, panggil `disconnectSession(sessionId)` secara eksplisit (atau andalkan validasi ulang sesi berkala sebagai cadangan).
- Socket yang cocok ditutup dengan kode status WebSocket `1001`. Nilai kembaliannya selalu berupa jumlah socket yang ditutup pada **proses saat ini**. Pada mode multi-instans, jika penyiaran pesan kontrol gagal, pemanggilan akan reject setelah menyelesaikan pemutusan lokal, dan node yang tidak terjangkau tetap memutus koneksi melalui validasi ulang sesi persisten.

## Deployment produksi, batas konfigurasi, dan penskalaan Redis Enterprise

### Reverse proxy, pemeriksaan same-origin, dan keepalive

Endpoint upgrade bawaan adalah `/ws` (`REALTIME_WEBSOCKET_PATH`). Saat memproksikan `/ws` melalui Nginx, Caddy, atau load balancer cloud, Anda wajib mengaktifkan HTTP/1.1 serta meneruskan header upgrade dan origin asli; jika tidak, permintaan gagal dengan `403` atau koneksi terputus sebelum waktunya:

```nginx
location /ws {
  proxy_pass http://127.0.0.1:13000;
  proxy_http_version 1.1;
  proxy_set_header Upgrade $http_upgrade;
  proxy_set_header Connection "upgrade";
  proxy_set_header Host $host;
  proxy_set_header X-Forwarded-Proto $scheme;
  proxy_read_timeout 3600s;
}
```

- **Handshake dan perlindungan same-origin**: Permintaan HTTP biasa `GET /ws` mengembalikan `426 Upgrade Required`. Header `Origin` browser harus cocok dengan origin yang diselesaikan dari `Host` dan `X-Forwarded-Proto`; ketidakcocokan mengembalikan `403`.
- **Heartbeat bawaan dan validasi ulang sesi bertahap**: Lapisan transport mengirimkan frame `ping` WebSocket asli setiap 30 detik untuk mendeteksi peer yang mati, sehingga tidak diperlukan heartbeat tingkat aplikasi. Koneksi terautentikasi memvalidasi ulang sesi server persistennya secara bertahap dalam rentang `sessionCheckIntervalMs` (default 30 detik) dan ditutup dengan kode status `1008` jika sesi kedaluwarsa, dicabut, atau gagal validasi.
- **Batasan kredensial**: Resolver principal bawaan tidak memperbarui sesi, melewati cache cookie, dan secara eksplisit mengecualikan kredensial terbitan seperti API key dan token `runToken` Agen, karena tidak merepresentasikan sesi realtime browser.

### Konfigurasi dan batas inti (`config.yml`)

Templat bawaan mendaftarkan `defineRealtimeConfig()` di `server/config/realtime.ts` (tidak memiliki variabel lingkungan khusus bawaan dan dikonfigurasi lewat `config.yml` di root aplikasi; kunci lawas `realtime.adapter`, `realtime.redis`, dan `realtime.broker.namespace` langsung gagal validasi). Opsi yang umum disetel meliputi:

| Jalur konfigurasi | Default | Keterangan |
| --- | --- | --- |
| `realtime.namespace` | Nama aplikasi (default `default`) | Namespace logis untuk mengisolasi kanal siaran antar beberapa aplikasi pada klaster bersama |
| `realtime.broker.adapter` | `'inMemory'` jika `broker` diabaikan | Nama adaptor broker; wajib diisi setiap kali `broker` dideklarasikan secara eksplisit |
| `realtime.broker.setupTimeoutMs` | `5000` | Batas waktu koneksi broker awal (ms) |
| `realtime.authorizationTimeoutMs` | `5000` | Batas waktu per callback `authorize` (ms) |
| `realtime.sessionCheckIntervalMs` | `30000` | Jendela validasi ulang sesi bertahap untuk koneksi terautentikasi (ms) |
| `realtime.limits.maxConnections` | `10000` | Jumlah maksimum koneksi WebSocket bersamaan per instans |
| `realtime.limits.maxSubscriptionsPerConnection` | `64` | Jumlah maksimum langganan bersamaan per koneksi (termasuk otorisasi tertunda) |

Batas keamanan koneksi lainnya sudah dilengkapi nilai default yang aman sejak awal (ukuran maksimum satu frame `65,536` byte yang tidak boleh melampaui batas protokol; `64` pesan tertunda per koneksi; buffer kirim `1 MiB` per koneksi; `256` otorisasi bersamaan global; antrean otorisasi tertunda `2,048`; jendela deduplikasi `10,000` event terbaru) dan dapat diperketat di bawah `realtime.limits` sesuai kebutuhan.

### Deployment multi-instans: Beralih ke siaran lintas instans Redis Enterprise

> [!NOTE]
> Penyiaran Redis Pub/Sub lintas instans disediakan oleh plugin Enterprise `@nocobase/app-plugin-realtime-redis`. Templat Community dan Professional tidak menyertakan plugin ini; templat Enterprise memasangnya secara bawaan tanpa mengaktifkannya, sehingga Anda wajib mendaftarkannya secara eksplisit di `server/plugins.ts` pada setiap instans sebelum digunakan.

Langkah 1: Daftarkan plugin di `server/plugins.ts`:

```ts
// server/plugins.ts
import realtimeRedis from '@nocobase/app-plugin-realtime-redis/server';
import {
  defineServerPlugins,
  type AppServerPlugins,
} from '@nocobase/app-server/plugins';

const serverPlugins: AppServerPlugins = defineServerPlugins([
  realtimeRedis,
  // ...plugin lainnya
]);

export default serverPlugins;
```

Langkah 2: Aktifkan `adapter: redis` di `config.yml` pada root aplikasi (string YAML bersifat literal dan tidak mengekspansi `${...}` secara otomatis; suntikkan secret melalui izin file terbatas, config store, atau pemetaan variabel lingkungan aplikasi kustom, dan jangan pernah memasukkan kata sandi asli ke kontrol versi):

```yaml
# config.yml
realtime:
  namespace: orders-prod
  broker:
    adapter: redis
    setupTimeoutMs: 5000
    connection:
      host: 127.0.0.1
      port: 6379
      db: 0
      password: replace-with-your-redis-password
      connectTimeout: 5000
      commandTimeout: 5000
```

Empat batasan utama berlaku saat menjalankan broker Redis di produksi:

- **Hanya Redis standalone**: Memberikan `connection.sentinels` atau `connection.cluster` akan melempar `TypeError`.
- **Parameter keamanan tidak dapat ditimpa, tanpa fallback diam-diam**: Plugin memberlakukan `lazyConnect: true`, `enableOfflineQueue: false`, `maxRetriesPerRequest: 0`, `autoResubscribe: false`, dan `autoResendUnfulfilledCommands: false`. Nilai yang bertentangan atau kegagalan koneksi langsung melempar galat dan tidak pernah beralih diam-diam ke `inMemory`.
- **Isolasi kanal dan batas payload**: Semua instans dari aplikasi yang sama berbagi satu kanal Pub/Sub `nocobase:realtime:${namespace}`, dengan batas amplop `128 KiB`. Karena nomor `db` Redis tidak mengisolasi Pub/Sub, lingkungan berbeda yang berbagi satu server Redis wajib mengonfigurasi nilai `realtime.namespace` yang berbeda (didukung ACL Redis dan isolasi jaringan).
- **Penyambungan ulang dan pemulihan `resync`**: Setelah Redis terputus, tersambung kembali, dan berhasil berlangganan ulang, server mengirimkan frame `{ type: 'resync' }` ke seluruh klien yang terhubung. Klien secara aktif memutus koneksi, menyambung ulang dengan jitter, mengotorisasi ulang langganan, dan mengambil ulang data otoritatif melalui HTTP di dalam `onReady` guna menutup sinyal yang terlewat selama jendela gangguan.

### Pemecahan masalah, pengujian unit, dan jalur WebSocket kustom

- **Diagnostik runtime dan pengurasan antrean**: Panggil `realtime.diagnostics()` untuk memeriksa jumlah koneksi, jumlah langganan, penggunaan otorisasi bersamaan, jumlah penggabungan dan pengiriman, serta `brokerState` (tanpa mengekspos data pengguna atau payload). Panggil `realtime.flush()` untuk menunggu antrean pengiriman lokal proses saat ini terkuras (tidak menunggu konfirmasi dari browser).
- **Pengujian unit murni**: Tanpa menyalakan server socket nyata, impor `createRealtimeService({ namespace: 'test' })` langsung dari `@nocobase/realtime/server`, panggil `setup()`, lalu pasangkan dengan stub `ws` dalam memori untuk menjalankan `connect()`, `subscribe()`, `publish()`, dan `flush()` guna memverifikasi penolakan otorisasi, penggabungan pesan, dan kode tutup `disconnectUser()`.
- **Jalur WebSocket kustom**: Saat Anda memerlukan protokol independen di luar `/ws`, resolve `webSocketRegistryToken` dari `@nocobase/app-server/application` untuk mendaftarkan jalur persis (klien non-browser tanpa header `Origin` menerima `401` apabila tidak menyertakan header `Authorization`). Memberikan `options.websocket` secara eksplisit ke `Application` untuk mengambil alih upgrade tingkat rendah akan menonaktifkan `RealtimeProvider` bawaan, rute `/ws`, dan `webSocketRegistryToken` secara bersamaan.

## Dokumentasi terkait

- [Langganan realtime](../client/realtime.md): `useRealtimeRefresh`, `refreshRealtimeQueries`, dan pemulihan putus koneksi di sisi browser
- [Transaksi](../database/transactions.md): callback pasca-commit `tx.afterCommit` dan batasan transaksi
- [Message broker](message-broker.md): event domain tahan lama yang terikat secara atomik dengan transaksi basis data disertai konsumsi idempoten
- [Tugas latar belakang](jobs.md): tugas asinkron sekali jalan dan eksekusi tugas berulang
- [Antrean](queues.md): perataan beban berthroughput tinggi dan konsumsi berbatas laju lintas klaster
- [Konfigurasi](configuration.md): model konfigurasi `config.yml` dan manajemen secret
- [Service token](../../reference/service-tokens.md): referensi cepat jalur impor service token inti dan plugin
- [Ringkasan deployment klaster](../../../manual/operations/cluster/overview.md): pemeriksaan kesiapan multi-instans Enterprise dan infrastruktur bersama
