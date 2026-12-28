---
title: Log audit
metaDescription: "Panduan pengembang sisi server untuk log audit NocoBase 3: instrumentasi rute deklaratif dengan describeAudit() (target tunggal, kunci pasca-pembuatan, relasi multi-target, dan batasan penyensoran), serta mengonfigurasi dan membangun driver audit.transports kustom."
---

Audit bisnis di NocoBase 3 disediakan oleh pustaka inti mandiri `@nocobase/audit` (tidak ada subpath `@nocobase/app-server/audit`) dengan arsitektur server dua tahap yang bersih:

- **Lapisan pengumpulan (instrumentasi)**: middleware rute deklaratif `describeAudit()` bersama cakupan otomatis bawaan mengubah operasi tulis penting menjadi objek `AuditEvent` yang terstruktur dan tersensor (tidak ada pemanggilan manual `audit.log()` di dalam layanan bisnis);
- **Lapisan keluaran (`audit.transports`)**: menyebarkan setiap `AuditEvent` secara paralel ke satu atau beberapa tujuan transport yang dikonfigurasi di `config.yml`, termasuk driver `file` open source bawaan, driver `database` Enterprise, serta implementasi `AuditTransportDriver` kustom Anda.

Templat bawaan merangkai alur runtime audit secara otomatis, **tetapi tidak ada kejadian yang dikumpulkan hingga minimal satu tujuan `audit.transports` dikonfigurasi di `config.yml`**.

> [!TIP]
> Gunakan [Logging](logging.md) untuk pemecahan masalah runtime, keluaran debug, dan jejak permintaan HTTP. Bagi administrator yang mencari rekaman, menyesuaikan masa retensi, dan mengunduh ekspor Excel di **System settings › Audit logs**, lihat [Log audit](../../../manual/foundation/audit-logs.md).

## 1. Menginstrumentasi rute dengan audit deklaratif

### Ketahui apa yang tercakup otomatis dan apa yang perlu diinstrumentasi

Setelah setidaknya satu tujuan transport diaktifkan, framework secara otomatis mencatat operasi berikut tanpa deklarasi tambahan:

- **Endpoint tulis data standar**: `createOne`, `updateOne`, dan `deleteOne` yang dihasilkan oleh `defineRepositoryApiRoutes` (dengan `captureBody: false` diterapkan secara ketat; kueri baca dikecualikan otomatis);
- **Perubahan konfigurasi runtime**: pembaruan konfigurasi dan restart yang dilakukan melalui config store (`resource: 'config'`);
- **Operasi tulis penting pada plugin resmi**: autentikasi, pengguna, izin, API key, tugas terjadwal, dan plugin resmi lainnya sudah menyertakan deklarasi `describeAudit()` bawaan.

Pasang `describeAudit()` pada sisa **rute tulis bisnis kustom** Anda sesuai kebutuhan. Tiga kontrol tambahan juga tersedia:

- **Pengecualian eksplisit (opt-out)**: pasang `describeAudit(false)` pada rute yang tidak boleh diaudit (mengungguli bawaan Repository maupun `autoDetect`).
- **Deteksi global opsional (opt-in)**: `audit.autoDetect` bernilai default `false`; jika diatur `true`, framework juga mengumpulkan secara otomatis semua rute non-tersembunyi `POST`, `PATCH`, `PUT`, dan `DELETE` yang mendeklarasikan `operationId`.
- **Deduplikasi pemutaran ulang idempoten otomatis**: saat dipasangkan dengan `executeIdempotentMutation()` dari [Rute](routes.md), permintaan ulang yang mengembalikan `2xx` atau `3xx` dengan header respons `Idempotency-Replayed: true` dilewati secara otomatis.

### Empat pola instrumentasi umum

#### 1. Kunci utama diketahui sebelum eksekusi: `target(c)`

Untuk operasi yang jalur rutenya sudah memuat kunci utama (seperti pengembalian dana, perubahan status, atau penghapusan), deklarasikan target awal menggunakan `target(c)`:

```ts
// server/routes/orders.ts (berfokus pada deklarasi audit; lihat dokumen Rute dan Otorisasi untuk auth/validasi lengkap)
import { describeAudit } from '@nocobase/audit';

router.post(
  '/orders/:id/refund',
  auth.required({ scopedKeys: true }),
  authz.guard(ORDERS_REFUND),
  describeAudit({
    action: 'orders:refund',
    resource: 'orders',
    operationName: {
      ns: 'my-app',
      key: 'audit.orders.refund',
      defaultValue: 'Refund an order',
    },
    target: (c) => ({ collection: 'orders', key: c.req.param('id') }),
    captureBody: false,
  }),
  async (c) => {
    const record = await refundOrder(c.req.param('id'));
    return c.json({ data: record });
  },
);
```

- **Mengapa penempatannya setelah `authz.guard()` tetap menangkap kunci target saat `403`**: `describeAudit()` menempelkan penanda deklaratif pada rute. Middleware audit terluar memeriksa deklarasi tersebut dan menjalankan `target(c)` sebelum memasuki guard otorisasi, sehingga target awal tetap tercatat meskipun permintaan ditolak atau melempar galat.

#### 2. Kunci utama dibuat saat eksekusi: `resolveTargets(result, c)`

Ketika membuat sumber daya baru atau memulai tugas asinkron yang kunci utamanya baru diketahui setelah eksekusi berhasil, isi target melalui `resolveTargets` (tanda tangan tetap `(result, context) => AuditTarget | AuditTargets | undefined`, mengembalikan objek dan bukan array; jika callback melempar galat, hasilnya kembali mempertahankan nilai `target()`):

```ts
import { auditRecordKey, describeAudit } from '@nocobase/audit';

// Opsi A: saat penangkapan body aktif, ekstrak kunci dari JSON respons lewat auditRecordKey dan sensor bidang sensitif
router.post(
  '/orders',
  auth.required({ scopedKeys: true }),
  authz.guard(ORDERS_CREATE),
  describeAudit({
    action: 'orders:create',
    resource: 'orders',
    operationName: {
      ns: 'my-app',
      key: 'audit.orders.create',
      defaultValue: 'Create an order',
    },
    target: () => ({ collection: 'orders' }),
    captureBody: true,
    redact: { fields: ['customerMobile'] },
    resolveTargets: ({ response }) => {
      const id = auditRecordKey(response, 'data', 'id');
      return id === undefined ? undefined : { collection: 'orders', key: id };
    },
  }),
  async (c) => {
    const record = await createOrder(c);
    return c.json({ data: record }, 201);
  },
);

// Opsi B: saat respons memuat secret (captureBody: false), teruskan kunci lewat variabel konteks Hono
router.post(
  '/tokens',
  auth.required(),
  describeAudit({
    action: 'tokens:create',
    resource: 'tokens',
    captureBody: false,
    target: () => ({ collection: 'tokens' }),
    resolveTargets: (_result, c) => {
      const id = c.get('createdTokenId');
      return id ? { collection: 'tokens', key: id } : undefined;
    },
  }),
  async (c) => {
    const { id, secret } = await issueToken();
    c.set('createdTokenId', id);
    return c.json({ data: { id, secret } }, 201);
  },
);
```

#### 3. Relasi dan operasi multi-rekaman: `{ source, targets }`

Ketika satu operasi memengaruhi beberapa rekaman target di sekitar satu rekaman sumber (seperti merotasi kunci atau menetapkan banyak pengguna ke satu peran sekaligus), kembalikan objek `AuditTargets`:

```ts
describeAudit({
  action: 'roles:assignUsers',
  resource: 'roles',
  target: (c) => ({ collection: 'roles', key: c.req.param('roleId') }),
  resolveTargets: (_result, c) => ({
    source: { collection: 'roles', key: c.req.param('roleId') },
    targets: (c.get('assignedUserIds') ?? []).map((id) => ({
      collection: 'users',
      key: id,
    })),
  }),
});
```

#### 4. Nama operasi terlokalisasi, deklarasi dinamis, dan penggabungan berlapis

- **`operationName` terlokalisasi**: berikan string statis atau `{ ns, key, defaultValue? }` (otomatis dipisah menjadi `operationName` dan `operationNameI18n`). Atur `ns` ke nama paket aplikasi atau plugin Anda, lalu pelihara entrinya di `server/locales/` (untuk terjemahan ekspor) maupun `client/locales/` (untuk tampilan UI); lihat [Internasionalisasi](i18n.md). Jika `action` atau `resource` diabaikan, nilainya jatuh secara berurutan ke aksi izin, `operationId` OpenAPI / tag pertama, atau jalur rute.
- **Deklarasi dinamis dan penggabungan berlapis**: `describeAudit` menerima fungsi `(c) => AuditRouteOptions | false | undefined` untuk memutuskan per permintaan apakah kejadian dikumpulkan atau mengembalikan metadata berbeda. Ketika beberapa panggilan `describeAudit()` dipasang pada rute yang sama, semuanya digabung berurutan: bidang non-`undefined` yang lebih akhir menimpa bidang sebelumnya, sedangkan aturan `redact` terakumulasi lintas lapisan.

### Keamanan, batasan transaksi, dan identifikasi aktor

- **Terpisah dari transaksi bisnis**: kejadian audit dikirim secara asinkron setelah permintaan selesai dan **tidak ikut serta dalam transaksi basis data bisnis**. Operasi bisnis yang di-rollback tetap mencatat upaya gagal atau ditolak, dan kegagalan penulisan audit tidak pernah memperlambat atau membatalkan endpoint utama.
- **Klasifikasi hasil dan `authenticationAttempt: true`**: HTTP `200..399` mencatat `outcome: 'success'`, `401` / `403` mencatat `'denied'`, dan status lainnya atau pengecualian tak tertangani mencatat `'failure'`. Selalu tetapkan **`authenticationAttempt: true`** pada rute verifikasi kredensial (seperti masuk, verifikasi dua faktor, dan atur ulang kata sandi): pemeriksaan gagal secara seragam mencatat `'failure'`, memaksa aktor menjadi `anonymous`, mengosongkan `roles`, menghapus nilai `key` target, serta melewati penangkapan body untuk mencegah kebocoran kata sandi maupun enumerasi akun.
- **Penangkapan body nonaktif secara default dan penyensoran dua tingkat**: body JSON hanya dibaca apabila setidaknya salah satu dari `audit.captureBody` tingkat aplikasi atau `captureBody` tingkat rute bernilai `true` dan **tidak ada satu pun yang bernilai `false` secara eksplisit** (`audit.captureBody: false` tingkat aplikasi bertindak sebagai sakelar mati global). Sebelum ditulis, penyaringan bawaan menyensor kata sandi, token, secret, `authorization`, cookie, OTP, serta token `Bearer` / `Basic` / JWT yang tertanam dalam string, string kueri URL, dan token webhook, ditumpuk bersama `audit.redact` dan `redact: { fields, paths }` tingkat rute (segmen bernama pada `paths` menelusuri array secara otomatis, seperti `members.mobile`). Body mentah melebihi `256 KiB` atau snapshot melebihi `16 KiB` dipotong secara otomatis.
- **Aktor dan IP klien asli**: framework otomatis mengenali empat tipe `AuditActor` (`anonymous`, `user`, `apiKey`, dan `agentRun`), serta mengekstrak IP klien asli menggunakan `auth.advanced.ipAddress.trustedProxies` dan `ipAddressHeaders` dari [Autentikasi](authentication.md). Jika aplikasi Anda menggunakan header autentikasi non-standar kustom, daftarkan resolver aktor tambahan melalui `auditServiceToken` di `ServiceProvider.boot()`:

```ts
const audit = this.app.container.resolve(auditServiceToken);
audit.registerActorResolver((c) => {
  const apiKeyId = c.req.header('x-internal-key-id');
  const userId = c.req.header('x-internal-user-id');
  return apiKeyId && userId ? { type: 'apiKey', userId, apiKeyId } : undefined;
});
```

## 2. Mengonfigurasi dan memperluas `audit.transports`

### Fan-out multi-tujuan dan driver bawaan

`audit.transports` di `config.yml` adalah **peta objek dengan kunci berupa nama tujuan** (bukan array). Ketika beberapa tujuan dikonfigurasi, koordinator mengirimkan salinan independen `structuredClone(event)` ke setiap tujuan secara paralel sehingga Anda dapat menulis secara bersamaan ke file lokal, basis data, dan SIEM eksternal:

```yaml
# config.yml
audit:
  transports:
    localFile:
      driver: file
      options:
        path: logs/audit.jsonl
        maxFileSizeMB: 50
    # Tulis ke basis data secara paralel setelah mengaktifkan plugin Enterprise (jangan pernah menyertakan options)
    history:
      driver: database
```

- **Driver `file` open source bawaan**: menulis file JSON Lines yang dirotasi menurut tanggal UTC dan `maxFileSizeMB` (default `50`) dengan pola `<stem>.<YYYY-MM-DD>.<000000>.jsonl`, serta membersihkan arsip kedaluwarsa secara otomatis berdasarkan `retentionDays` saat startup dan setelah rotasi. Nilai `path` relatif diselesaikan dari `storage/` dan tidak dapat keluar dari root penyimpanan (jalur absolut juga didukung). **Setiap jalur file harus dimiliki secara eksklusif oleh satu instans**; berbagi satu file antar beberapa proses menyebabkan kerusakan data yang saling bertabrakan. Pada deployment klaster, gunakan driver `database` Enterprise atau berikan jalur tersendiri bagi tiap node untuk dikumpulkan oleh pengumpul log eksternal.
- **Driver `database` Enterprise (`@nocobase/app-plugin-audit`)**: pasang plugin sesuai kebutuhan, daftarkan `@nocobase/app-plugin-audit/server` dengan `defineServerPlugins([...])` di `server/plugins.ts` (untuk UI admin, panggil juga ekspor default `audit()` dari `@nocobase/app-plugin-audit/client` di `client/plugins.ts`), jalankan migrasi basis data, lalu konfigurasikan `driver: database` di `config.yml`. Perhatikan empat aturan berikut:
  1. `driver: database` **tidak boleh mengonfigurasi `options`** (menyertakan kunci apa pun melempar galat saat startup), dan tiap aplikasi sebaiknya hanya mengonfigurasi satu tujuan `database`;
  2. Retensi dibaca dari konfigurasi runtime `audit.retentionDays`; plugin membersihkan log dan file ekspor kedaluwarsa setiap hari pukul `03:00` UTC melalui [Tugas latar belakang](jobs.md);
  3. Ekspor Excel asinkron memerlukan disk privat pada [Penyimpanan file](file-storage.md) dengan `visibility: 'private'` dan tanpa `url` publik (klaster multi-instans sebaiknya menggunakan S3 / OSS bersama; lihat [Ringkasan deployment klaster](../../../manual/operations/cluster/overview.md));
  4. Di [Otorisasi](authorization.md), plugin mendaftarkan aksi `audit.logs` berupa `read`, `export` (`risk: 'sensitive'`), dan `manage` (`risk: 'high'`, dapat dipanggil oleh API key berlingkup yang diotorisasi eksplisit, dikecualikan secara default bagi Agen yang mengikuti pemanggil). Ekstensi dapat memanfaatkan `@nocobase/app-plugin-audit/server/tokens` (`auditStoreToken`, `auditExportsToken`) serta `route-kit`, atau menjalankan `pnpm nocobase plugin eject audit --list` untuk melakukan eject dan mengustomisasi halaman maupun endpoint.

### Kontrak `AuditEvent` yang diterima driver

Sebelum mengimplementasikan driver transport kustom untuk SIEM eksternal, Kafka, ClickHouse, penyimpanan objek, atau webhook, tinjau struktur kejadian ternormalisasi yang diteruskan ke `write(event, { signal })` (sudah disensor dan dibatasi ukurannya):

```ts
// Diekspor dari @nocobase/audit
export type AuditActor =
  | { readonly type: 'anonymous' }
  | { readonly type: 'user'; readonly userId: string }
  | { readonly type: 'apiKey'; readonly userId: string; readonly apiKeyId: string }
  | { readonly type: 'agentRun'; readonly userId: string; readonly runId: string };

export interface AuditTarget {
  readonly collection: string;
  readonly key?: unknown; // Kunci utama skalar atau objek kunci utama komposit
}

export interface AuditEvent {
  readonly requestId: string;
  readonly resource: string;
  readonly action: string;
  readonly operationName: string;
  readonly operationNameI18n?: { readonly ns: string; readonly key: string };
  readonly source?: AuditTarget;
  readonly targets: readonly AuditTarget[];
  readonly actor: AuditActor;
  readonly roles: readonly string[];
  readonly ip?: string;
  readonly userAgent?: string;
  readonly outcome: 'success' | 'failure' | 'denied';
  readonly status: number;
  readonly durationMs: number;
  readonly occurredAt: string; // Stempel waktu UTC ISO 8601
  readonly request?: unknown;  // Hanya ada saat captureBody aktif
  readonly response?: unknown; // Hanya ada saat captureBody aktif
  readonly metadata?: unknown; // Dapat dilampirkan oleh kejadian internal seperti perubahan konfigurasi
}
```

### Memperluas `AuditTransportDriver` kustom dalam tiga langkah

#### Langkah 1: Implementasikan pabrik driver

Implementasikan `AuditTransportDriver`, validasi konfigurasi secara sinkron di `createTransport(options, context)`, teruskan `signal` di dalam `write()`, dan laporkan kegagalan menggunakan kode mesin yang sesuai pada `error.code`:

```ts
// server/providers/audit-webhook.ts
import type { Application } from '@nocobase/app-server/application';
import {
  auditServiceToken,
  type AuditEvent,
  type AuditTransportDriver,
} from '@nocobase/audit';
import { ServiceProvider } from '@nocobase/service-provider';

const webhookAuditDriver: AuditTransportDriver = {
  name: 'webhook',
  createTransport(options, context) {
    const endpoint = options.endpoint;
    if (typeof endpoint !== 'string' || !endpoint.startsWith('https://')) {
      throw new Error('webhook audit driver requires an https endpoint.');
    }
    const headers: Record<string, string> = {
      'content-type': 'application/json',
    };
    if (typeof options.token === 'string' && options.token) {
      headers.authorization = `Bearer ${options.token}`;
    }

    const controller = new AbortController();
    return {
      async write(event: AuditEvent, { signal }) {
        const res = await fetch(endpoint, {
          method: 'POST',
          headers,
          body: JSON.stringify({ destination: context.name, event }),
          signal: AbortSignal.any([signal, controller.signal]),
        });
        if (!res.ok) {
          throw Object.assign(new Error('Audit webhook rejected event.'), {
            code: String(res.status),
          });
        }
      },
      close() {
        controller.abort();
      },
    };
  },
};
```

#### Langkah 2: Daftarkan driver sebelum perakitan rute

Resolve `auditServiceToken` di dalam metode siklus hidup `register()` atau `boot()` milik `ServiceProvider` kustom untuk mendaftarkan driver (harus selesai sebelum middleware rute dipasang; nama driver harus diawali karakter alfanumerik, boleh mengandung `_`, `.`, dan `-`, serta maksimal 64 karakter):

```ts
export default class AuditWebhookProvider extends ServiceProvider<Application> {
  readonly name = 'app/audit-webhook';

  override boot(): void {
    const audit = this.app.container.resolve(auditServiceToken);
    audit.registerDriver(webhookAuditDriver);
  }
}
```

#### Langkah 3: Aktifkan di `config.yml`

Referensikan nama driver di bawah `audit.transports`. Driver ini dapat menulis secara paralel bersama driver `file` bawaan atau driver `database` Enterprise:

```yaml
# config.yml
audit:
  transports:
    localFile:
      driver: file
      options:
        path: logs/audit.jsonl
    siem:
      driver: webhook
      options:
        endpoint: https://siem.example.com/ingest/audit
```

### Lima kontrak untuk driver kelas produksi

1. **Validasi secara sinkron, sambungkan secara lazy**: `createTransport(options, context)` harus bersifat sinkron agar opsi yang hilang atau tidak valid langsung melempar galat dan mencegah aplikasi menyala dengan konfigurasi keliru. Tunda pembuatan connection pool atau inisialisasi sesi jarak jauh hingga pemanggilan `write()` pertama dan gunakan ulang singleton Promise. `context` menyediakan `{ name, paths: { storageDir }, report? }`.
2. **Patuhi batas waktu `1` detik per penulisan dan `AbortSignal`**: `AuditCoordinator` menerapkan tenggat **`1` detik** pada setiap pemanggilan `write()` dan membatalkan `signal`. Teruskan `signal` dan segera lepaskan I/O jaringan atau disk saat pembatalan agar tujuan yang lambat tidak menyita slot in-flight.
3. **Tangani tekanan balik (backpressure) konkurensi `64` penulisan per tujuan**: setiap tujuan hanya mengizinkan maksimal **`64`** penulisan in-flight secara bersamaan; kejadian berlebih akan dibuang dan dihitung ke dalam peringatan. Tujuan jarak jauh berthroughput atau berlatensi tinggi (seperti SIEM HTTP, penyimpanan objek, atau Kafka) sebaiknya menerapkan **buffering batch ringan di memori** di dalam driver (`write()` memasukkan ke antrean lalu segera kembali sementara flusher latar belakang mengirim batch berdasarkan jumlah atau jendela waktu) dan mengosongkan sisa buffer secara best-effort di `close()`.
4. **Laporkan galat secara aman tanpa membocorkan payload kejadian**: ketika `write()` melempar galat, koordinator hanya mengekstrak `error.code` yang cocok dengan sintaks kode mesin (pengenal huruf kapital seperti `EACCES` atau `WEBHOOK_TIMEOUT`, atau angka seperti `503`, maksimal 32 karakter); nilai lain dipetakan menjadi `UNKNOWN`. Galat dicatat ke logger `audit` dengan pembatasan frekuensi sekali tiap `60` detik per tujuan, dan **tidak pernah mencetak `error.message`**. Saat memanggil `context.report?.(message)` secara langsung, jangan pernah menyertakan isi kejadian atau kredensial.
5. **Anggaran pengurasan `close()` dan urutan shutdown**: saat aplikasi berhenti, koordinator membatalkan penulisan in-flight terlebih dahulu lalu memberi setiap tujuan anggaran **`1` detik** untuk menjalankan `close()`. Jika Anda merakit `server/app.ts` secara manual pada aplikasi kustom, selalu daftarkan `AuditProvider` **setelah** provider pendaftaran driver, provider basis data, dan `addRuntimeContributions(runtime)` (mengikuti templat bawaan) agar shutdown menguras transport audit sebelum menutup koneksi mendasar.

## Lampiran: referensi konfigurasi `audit`

Untuk lapisan konfigurasi dan penguncian `config.locked`, lihat [Konfigurasi](configuration.md):

| Opsi | Default | Mode penerapan | Keterangan |
| --- | --- | --- | --- |
| `audit.retentionDays` | `180` | Pembaruan langsung (`read-on-use`) | Bilangan bulat `7..3650` hari, dipetakan dari `AUDIT_RETENTION_DAYS`; pembersihan basis data membacanya secara langsung, sedangkan tujuan file hanya mewarisinya saat startup |
| `audit.enabled` | `true` | Perlu restart | Sakelar utama; pengumpulan hanya aktif jika minimal satu tujuan `transports` dikonfigurasi |
| `audit.autoDetect` | `false` | Perlu restart | Jika `true`, secara otomatis turut mengumpulkan rute tulis non-tersembunyi yang mendeklarasikan `operationId` |
| `audit.captureBody` | Tidak diatur (nonaktif) | Perlu restart | Sakelar global penangkapan body; mengatur `false` menimpa seluruh deklarasi `captureBody: true` di tingkat rute |
| `audit.redact` | Tidak ada | Perlu restart | Aturan penyensoran tingkat aplikasi (`{ fields?, paths? }`), digabung dengan aturan bawaan dan tingkat rute |
| `audit.transports` | Tidak ada | Perlu restart | Peta tujuan bernama (`<name>: { driver, options? }`); setiap kejadian dikirim secara paralel ke semua tujuan |

## Dokumentasi terkait

- [Logging](logging.md): log runtime terstruktur, log akses HTTP, dan konfigurasi penyensoran Pino
- [Rute](routes.md): endpoint bisnis kustom, rute data Repository, dan mutasi idempoten
- [Autentikasi](authentication.md): resolusi identitas, API key berlingkup, dan ekstraksi IP proxy tepercaya
- [Otorisasi](authorization.md): izin halaman dan aksi, tingkatan `risk`, serta batasan izin API key / Agen
- [Konfigurasi](configuration.md): pelapisan konfigurasi, variabel lingkungan `AUDIT_RETENTION_DAYS`, dan `config.locked`
- [Tugas latar belakang](jobs.md): worker ekspor asinkron, jadwal pembersihan harian, dan backend Redis Enterprise
- [Penyimpanan file](file-storage.md): mengonfigurasi disk lokal privat atau S3 / OSS untuk ekspor audit
- [Service token](../../reference/service-tokens.md): indeks cepat `auditServiceToken` serta service token inti dan plugin
- [Log audit](../../../manual/foundation/audit-logs.md): panduan administrator untuk mencari, memfilter, mengekspor, dan menyesuaikan retensi di System settings
