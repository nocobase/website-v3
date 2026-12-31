---
title: Penyimpanan file
metaDescription: "Gunakan @nocobase/drive (disk lokal, S3, dan Alibaba Cloud OSS) serta @nocobase/app-plugin-file (tabel file bisnis, unggahan streaming, unduhan privat, pembersihan rollback transaksi, dan konfigurasi produksi) di server NocoBase 3."
---

NocoBase 3 membagi penyimpanan file menjadi dua lapisan. Lapisan bawah, `@nocobase/drive` (bersama `@nocobase/app-server/drive`), mengabstraksi perbedaan antara sistem file lokal, penyimpanan objek kompatibel S3, dan Alibaba Cloud OSS, serta menyediakan singleton container `driveManagerToken`. Di atasnya, plugin bawaan `@nocobase/app-plugin-file` menyediakan repository tabel file bisnis, rute unggahan streaming dan unduhan konten, batas unggahan per disk, serta pembersihan saat transaksi di-rollback.

Templat bawaan sudah mendaftarkan `DriveProvider` di `server/app.ts`, mengonfigurasi disk lokal privat `local` (mengarah ke `paths.storage()`) di `server/config/drive.ts`, serta mendaftarkan `@nocobase/app-plugin-file/server` di `server/plugins.ts`. **Dalam pengembangan lokal, Anda dapat langsung membaca dan menulis objek atau memasang endpoint lampiran bisnis tanpa konfigurasi tambahan.**

> [!TIP]
> Untuk menambahkan, mengubah, dan memeriksa disk serta melihat statistik penggunaan di konsol, lihat [Penyimpanan file](../../../manual/foundation/file-storage.md) di panduan pengguna. Untuk memilih antara kolom biner kecil dan tabel file khusus, lihat [Koleksi dan bidang](../database/collections.md). Untuk persyaratan penyimpanan bersama multi-instans, lihat [Deployment](../deployment.md).

## Tanggung jawab dan pemilihan lapisan

| Dimensi | Lapisan driver bawah (`@nocobase/drive`) | Lapisan file bisnis (`@nocobase/app-plugin-file`) |
| --- | --- | --- |
| Paling cocok untuk | Baca dan tulis objek mentah tanpa tabel file khusus, seperti ekspor laporan sementara atau artefak build | Lampiran bisnis, avatar, faktur, dan kontrak yang memerlukan tabel metadata, unggahan HTTP, dan pratinjau frontend |
| Titik masuk utama | `driveManagerToken` | `serverFileRepositoryManagerToken`, `defineFileRepositoryApiRoutes` |
| Metadata dan rute | Tidak menulis rekaman basis data dan tidak mengekspos rute HTTP | Mengelola tabel file independen per domain bisnis dan menghasilkan rute unggah, kueri, serta unduh konten secara otomatis |
| Batas dan konsistensi | Menyediakan `getUploadLimit(disk)` untuk memeriksa batas; penulisan langsung tidak menjalankan penjaga ukuran HTTP | Penjaga ukuran dan jumlah multipart secara streaming, kompensasi kegagalan unggah, serta pembersihan transaksional `afterRollback` |

## Mulai cepat

### Skenario 1: membaca dan menulis objek mentah secara langsung (`@nocobase/drive`)

Ketika Anda hanya perlu membaca dan menulis file mentah tanpa tabel metadata, resolve `driveManagerToken` dari container lalu panggil `drive.use(diskName?)` untuk mendapatkan instans disk:

```ts
// server/services/export-report.ts
import type { Application } from '@nocobase/app-server/application';
import { driveManagerToken } from '@nocobase/app-server/drive';

export async function saveDailyReport(
  app: Application,
  reportDate: string,
  csvContent: string,
): Promise<Uint8Array> {
  const drive = app.container.resolve(driveManagerToken);
  const disk = drive.use(); // Menggunakan drive.default jika diabaikan (local pada templat bawaan)
  const key = `reports/${reportDate}.csv`;

  await disk.put(key, csvContent, { contentType: 'text/csv; charset=utf-8' });
  return disk.getBytes(key);
}
```

- **Kunci objek harus relatif terhadap root disk**: berikan jalur relatif seperti `reports/2026-09-10.csv`, jangan pernah memakai jalur absolut OS, URL lengkap, atau jalur yang sudah di-encode URL sebelumnya.
- **Menggunakan ulang singleton dan melewati plugin file**: `drive.use(name)` membuat instans driver saat pertama kali digunakan dan men-cache-nya hingga pengaturan disk tersebut berubah. Penulisan langsung tidak membuat rekaman metadata file maupun menerapkan batas unggahan dari plugin file.
- **Disk dapat berubah saat aplikasi berjalan**: Panggil `drive.use()` untuk setiap operasi, dan jangan menyimpan instans disk atau nama disk default di dalam field layanan. Catat nama disk bersama kunci objek saat menulis, lalu buka disk yang tercatat dengan `useRecorded()` saat membaca. Jika instans lain baru saja menambahkan disk tersebut, `useRecorded()` akan memuat ulang konfigurasi satu kali terlebih dahulu. Jangan memanggilnya di dalam transaksi basis data.

```ts
const name = app.config.get<AppDriveConfig>('drive')!.default;
await drive.use(name).put(key, content);
// Simpan { disk: name, key } bersama rekaman bisnis Anda

const disk = await drive.useRecorded(record.disk);
const stream = await disk.getStream(record.key);
```

### Skenario 2: mengunggah dan mengunduh lampiran bisnis (`@nocobase/app-plugin-file`)

`@nocobase/app-plugin-file` memelihara tabel file khusus per domain bisnis, alih-alih mencampurkan seluruh lampiran situs ke dalam satu tabel global. Dua langkah berikut melengkapi seluruh alurnya:

#### Langkah 1: buat migrasi untuk tabel file bisnis

Buat file migrasi di bawah `database/main/migrations/` yang secara eksplisit mendeklarasikan 9 kolom standar serta menambahkan indeks sesuai kebutuhan:

```ts
// database/main/migrations/202609100001_create_order_attachments.ts
import { defineMigration, type MigrationDefinition } from '@nocobase/db';

const migration: MigrationDefinition = defineMigration({
  name: '202609100001_create_order_attachments',
  async up({ builder }) {
    await builder.createCollection('orderAttachments', (collection) => {
      collection.uuid('id').primary().notNull();
      collection.string('disk', { length: 255 }).notNull();
      collection.string('key', { length: 512 }).notNull();
      collection.text('filename').notNull();
      collection.string('ext', { length: 32 }).notNull();
      collection.string('mimeType', { length: 255 }).notNull();
      collection.bigInt('size').notNull();
      collection.datetime('createdAt').notNull();
      collection.datetime('updatedAt').notNull();

      collection.index(['disk']);
      collection.index(['disk', 'key']);
    });
  },
  async down({ builder }) {
    await builder.dropCollection('orderAttachments');
  },
});

export default migration;
```

- **Jangan impor `FILE_COLUMNS` di dalam migrasi**: migrasi adalah snapshot historis sehingga setiap kolom harus dideklarasikan secara eksplisit. Saat kueri runtime membutuhkan kumpulan kolom file lengkap, impor `FILE_COLUMNS` dari `@nocobase/app-plugin-file/server` (misalnya `select: (s) => s.fields(...FILE_COLUMNS)`). `contentUrl` diturunkan secara dinamis saat respons dikirim dan tidak pernah disimpan di basis data.
- **Kolom bisnis tambahan harus nullable atau memiliki nilai default**: endpoint unggahan tidak menerima bidang bisnis dari klien. Pada alur formulir, unggah file terlebih dahulu untuk mendapatkan `id` file, lalu hubungkan dengan rekaman bisnis dalam permintaan simpan formulir.

#### Langkah 2: deklarasikan dan pasang rute lampiran yang dilindungi

Gunakan `defineFileRepositoryApiRoutes()` untuk menghasilkan rute metadata, unggahan streaming, dan rute konten, lalu pasang guard autentikasi pada jalur yang diekspos:

```ts
// server/routes/order-attachments.ts
import type { Application } from '@nocobase/app-server/application';
import {
  defineApiRoutes,
  defineRootRoutes,
  type AppRouteContribution,
} from '@nocobase/app-server/router';
import { authenticationToken } from '@nocobase/app-plugin-authentication/server';
import {
  defineFileRepositoryApiRoutes,
  type FileRepositoryApiActions,
} from '@nocobase/app-plugin-file/server';
import { Hono } from 'hono';

const attachmentActions: FileRepositoryApiActions = {
  findMany: { maxLimit: 100 },
  findOne: {},
  deleteOne: {},
  uploadOne: {},
  uploadMany: { maxFiles: 10 },
};

const generatedRoutes = defineFileRepositoryApiRoutes({
  repositories: [
    {
      name: 'orderAttachments',
      collection: 'orderAttachments',
      disk: 'local',
      storagePrefix: 'orders/attachments',
      accessPath: '/uploads/order-attachments',
      accessMode: 'stream',
      policy: {
        read: {
          scope: true,
          fields: [
            'id',
            'filename',
            'ext',
            'mimeType',
            'size',
            'createdAt',
            'updatedAt',
          ],
        },
        // Abaikan fields pada create: menolak metadata klien yang dipalsukan sambil tetap mengizinkan jalur unggah menulis kolom file terkelola
        create: { scope: true },
        update: false,
        delete: { scope: true },
      },
      actions: attachmentActions,
    },
  ],
});

const protectedApiRoutes = defineApiRoutes<Application>(async (app) => {
  const auth = app.container.resolve(authenticationToken);
  const router = new Hono();

  // Pasang guard hanya pada jalur persis aksi yang diekspos; jangan pernah gunakan router.use('*', ...)
  for (const action of Object.keys(attachmentActions)) {
    router.use(`/orderAttachments/${action}`, auth.required());
  }
  for (const contribution of generatedRoutes) {
    if (contribution.scope === 'api') {
      router.route('/', await contribution.createRouter(app));
    }
  }
  return router;
});

// Jika file dapat dilihat anggota ruang kerja yang sudah masuk, lindungi prefiks rute konten;
// jika otorisasi per rekaman diperlukan, abaikan bagian ini dan gunakan endpoint unduhan kustom
const protectedContentRoutes = defineRootRoutes<Application>(async (app) => {
  const auth = app.container.resolve(authenticationToken);
  const router = new Hono();

  router.use('/uploads/order-attachments/*', auth.required());
  for (const contribution of generatedRoutes) {
    if (contribution.scope === 'root') {
      router.route('/', await contribution.createRouter(app));
    }
  }
  return router;
});

export const orderAttachmentRoutes: readonly AppRouteContribution<Application>[] =
  [protectedApiRoutes, protectedContentRoutes];
```

Setelah menyebarkan `...orderAttachmentRoutes` ke dalam `server/routes/index.ts`, rute siap digunakan:

- **Rute unggahan dan konten**: `POST /api/orderAttachments/uploadOne` dan `uploadMany` menerima `multipart/form-data` (nama bidang **wajib `file`**) dan mengembalikan HTTP `201` berisi `contentUrl` berprefiks base path. Konten file disajikan di `GET /uploads/order-attachments/<uuid>.<ext>` (tanpa titik jika tidak ada ekstensi; mengabaikan `accessPath` akan memakai default `/uploads/<name>`, dan bentrokan prefiks melempar galat saat startup).
- **Integrasi frontend dan komponen bawaan**: di sisi klien, resolve `clientFileRepositoryManagerToken` dari `@nocobase/app-plugin-file/client` untuk memanggil `manager.repository('orderAttachments')`, dan gunakan `useFileUploadLimit(disk?)` untuk membaca batas disk aktif. Templat bawaan sudah memasang komponen unggah, daftar, dan pratinjau di `client/extensions/nocobase-file-component-ui/` (mendukung gambar, PDF, teks biasa, Markdown, audio/video, serta rendering lokal DOCX / XLSX / PPTX). Pertahankan 7 bidang tampilan di atas dalam kebijakan baca Anda; `disk` dan `key` tidak perlu diekspos ke klien.

## Tiga batasan pengembangan inti

### Mengotorisasi lampiran privat berdasarkan rekaman bisnis

Rute yang dihasilkan `defineFileRepositoryApiRoutes()` tidak memiliki autentikasi secara default, dan **`entry.policy` hanya berlaku untuk `/api/<name>/<action>`, bukan untuk rute konten `<accessPath>/:file`**.

- **Dibagikan antar anggota yang sudah masuk**: pasang `auth.required()` pada `${accessPath}/*` di kontribusi root seperti contoh di atas (jangan pernah gunakan `router.use('*', ...)`, karena akan mencegat SPA dan rute lain yang tidak terkait).
- **Diotorisasi per rekaman bisnis pemiliknya (seperti kontrak atau faktur)**: **jangan pasang rute konten root yang dihasilkan** (ekspor hanya `protectedApiRoutes`). Sebagai gantinya, buat endpoint unduhan kustom yang memeriksa kepemilikan rekaman terhadap kebijakan data bisnis terlebih dahulu, lalu memprioritaskan redirect `302` ke URL cloud bertanda tangan berdurasi 5 menit melalui `files.getDownloadUrl(record)`, dengan fallback ke streaming untuk disk lokal:

```ts
// Di dalam rute API kustom yang terlindungi (sudah dijaga auth.required({ scopedKeys: true }) dan authz.guard(ORDERS_VIEW))
const orderPolicy = await c.var.authz.policy(ORDERS_VIEW);
const order = await db
  .repository<{ id: string; invoiceFileId?: string | null }>('orders')
  .withPolicy(orderPolicy)
  .findOne({ filter: { id: orderId } });
if (!order || order.invoiceFileId !== fileId) {
  throw new ApiError({ status: 'NOT_FOUND', reason: 'ATTACHMENT_NOT_FOUND', domain: 'orders', message: 'Attachment not found.' });
}

const files = fileManager.repository('orderAttachments', {
  disk: 'local',
  storagePrefix: 'orders/attachments',
  accessPath: '/uploads/order-attachments',
  policy: { read: true, create: false, update: false, delete: false },
});
const record = await files.findOne({ filter: { id: fileId } });
const disk = record ? drive.use(record.disk) : undefined;
if (!record || !disk || !(await disk.exists(record.key))) {
  throw new ApiError({ status: 'NOT_FOUND', reason: 'ATTACHMENT_NOT_FOUND', domain: 'orders', message: 'Attachment not found.' });
}

c.header('Cache-Control', 'private, no-store');
const signedUrl = await files.getDownloadUrl(record);
if (signedUrl) {
  return c.redirect(signedUrl, 302);
}

const encodedName = encodeURIComponent(record.filename).replace(
  /['()*]/g,
  (ch) => `%${ch.charCodeAt(0).toString(16).toUpperCase()}`,
);
const stream = await disk.getStream(record.key);
c.header('Content-Type', record.mimeType || 'application/octet-stream');
c.header('Content-Length', String(record.size));
c.header('X-Content-Type-Options', 'nosniff');
c.header('Content-Security-Policy', "sandbox; default-src 'none'");
c.header('Content-Disposition', `attachment; filename*=UTF-8''${encodedName}`);
return c.body(Readable.toWeb(stream) as ReadableStream<Uint8Array>);
```

Rute konten bawaan juga menyertakan dua penguatan keamanan:

- **Mode `stream` vs `redirect`**: default `accessMode: 'stream'` mengalirkan file dari server dengan header keamanan terpasang. `accessMode: 'redirect'` mengalihkan ke URL bertanda tangan 5 menit hanya untuk disk S3 / OSS yang dapat memaksakan `Content-Disposition: attachment`; disk `fs` lokal dan driver kustom otomatis kembali ke streaming agar file HTML / SVG yang diunggah tidak dapat dieksekusi di bawah origin atau domain penyimpanan Anda.
- **Verifikasi ketat pada prefiks dan rekaman**: `storagePrefix` bernilai default `'objects'` (berikan `''` untuk root disk) dan harus berupa konfigurasi server statis tepercaya; jangan pernah menyusunnya dari parameter permintaan. Rute konten hanya menyajikan rekaman dengan `record.disk === entry.disk` dan `record.key` persis sama dengan `<storagePrefix>/<id>.<ext>`.

### Batasan ukuran, jumlah, dan tipe unggahan

- **Batas per disk dan per aksi**: jika tidak dikonfigurasi, batas default per file adalah **`20` MiB** (`drive.disks.<disk>.maxFileSizeMb`). `uploadOne.maxSize` / `uploadMany.maxSize` tingkat aksi (dalam byte) memiliki prioritas lebih tinggi, dan `uploadMany.maxFiles` bernilai default `20`. Melebihi batas langsung menghentikan streaming dan mengembalikan `413 FILE_TOO_LARGE`, `413 BODY_TOO_LARGE`, atau `400 TOO_MANY_FILES`. Penulisan langsung di sisi server melewati penjaga HTTP, jadi panggil `assertFileUploadSize(file, drive.getUploadLimit(disk))` terlebih dahulu.
- **Kebijakan tulis dijalankan sebelum membaca body permintaan**: jika `policy` berupa fungsi `(principal) => RepositoryPolicy` dan tidak ada principal yang terselesaikan, atau jika `policy.create === false`, rute langsung mengembalikan `403 PRINCIPAL_REQUIRED` / `403 WRITE_FORBIDDEN` sebelum membaca byte unggahan apa pun. Jalur unggah mewarisi `create.scope` dan `create.defaults` (misalnya mengisi otomatis `ownerId`) serta mengganti bidang yang dapat ditulis dengan `FILE_COLUMNS`.
- **Tidak ada daftar izin MIME atau pemindaian antivirus bawaan**: plugin menyaring nama file dan memvalidasi sintaks `MIME` (jatuh kembali ke `application/octet-stream` jika tidak valid), tetapi **tidak menerapkan daftar izin MIME, tidak melakukan pemeriksaan magic-byte, dan tidak memindai virus**. Endpoint yang membatasi jenis file tertentu harus secara eksplisit memvalidasi header dan ekstensi file di titik masuk.
- **Selaraskan batas body reverse proxy**: setelah menaikkan `maxFileSizeMb`, tingkatkan juga `client_max_body_size` pada Nginx / Ingress secara proporsional (sisakan ruang tambahan untuk overhead framing multipart).

### Pembersihan rollback unggahan transaksional dan file yatim

Ketika pengunggahan file dan pembaruan tabel bisnis harus terjadi di dalam transaksi basis data yang sama, berikan handle transaksi **terluar** `tx` ke file repository:

```ts
// server/services/attach-order-invoice.ts
import type { Application } from '@nocobase/app-server/application';
import { driveManagerToken } from '@nocobase/app-server/drive';
import {
  assertFileUploadSize,
  serverFileRepositoryManagerToken,
} from '@nocobase/app-plugin-file/server';
import { databaseManagerToken } from '@nocobase/db';

export async function attachOrderInvoice(
  app: Application,
  orderId: string,
  file: File,
): Promise<string> {
  const db = app.container.resolve(databaseManagerToken);
  const drive = app.container.resolve(driveManagerToken);
  const fileManager = app.container.resolve(serverFileRepositoryManagerToken);

  assertFileUploadSize(file, drive.getUploadLimit('local'));

  return db.transaction(async (tx) => {
    const files = fileManager.repository('orderAttachments', {
      disk: 'local',
      storagePrefix: 'orders/attachments',
      accessPath: '/uploads/order-attachments',
      policy: { read: true, create: true, update: false, delete: false },
      transaction: tx,
    });

    // Jika penulisan DB berikutnya memicu rollback, afterRollback memverifikasi dan menghapus objek yang telanjur diunggah secara otomatis
    const { record } = await files.uploadOne({ file });
    await tx.repository('orders').updateOne({
      filter: { id: orderId },
      values: { invoiceFileId: record.id },
    });
    return record.id;
  });
}
```

- **Rollback transaksional vs kompensasi non-transaksional**: selalu berikan `tx` terluar (jangan berikan savepoint bersarang, dan jangan menangkap galat unggah lalu tetap melakukan commit pada transaksi terluar). Jika pembersihan saat rollback gagal, lapisan transaksi basis data menangkap galat callback dan mencatat peringatan tanpa menutupi galat rollback asli. Sebaliknya, **unggahan non-transaksional** melakukan penghapusan kompensasi secara sinkron ketika penulisan basis data gagal, dan melempar `FileRepositoryError` (`FILE_CLEANUP_FAILED` / `FILE_COMMIT_UNCERTAIN`) jika pembersihan atau verifikasi commit gagal.
- **Menghapus metadata tidak menghapus objek fisik**: memanggil `deleteOne` / `deleteMany` hanya menghapus baris basis data sementara objek fisik tetap dibiarkan utuh. Demikian pula, pengguna yang mengunggah file lalu membatalkan pengiriman formulir meninggalkan file yatim; tangani pembersihan fisik menggunakan tugas latar belakang terjadwal dengan jendela retensi.
- **Mengubah `disk` atau `storagePrefix` tidak memigrasikan objek lama**: perubahan hanya berlaku untuk file yang baru diunggah. Setelah mengubah `storagePrefix`, rute konten bawaan tidak lagi cocok dengan rekaman berprefiks lama, sehingga Anda harus memigrasikan objek sekaligus memperbarui nilai `key` pada rekaman.

## Konfigurasi produksi dan integrasi operasional

### Mengonfigurasi penyimpanan kompatibel S3 dan Alibaba Cloud OSS

Templat bawaan menggunakan `defineDriveConfig()` di `server/config/drive.ts` untuk mendeklarasikan disk `local` yang dilindungi (berlokasi di `paths.storage()`, dapat dialihkan melalui `APP_STORAGE_DIR`) serta menyensor bidang secret secara otomatis. Baik driver Amazon S3 (termasuk layanan kompatibel seperti MinIO, Cloudflare R2, dan Tencent Cloud COS) maupun driver asli Alibaba Cloud OSS sudah terpasang di `@nocobase/drive`, tanpa memerlukan plugin penyimpanan komersial.

> [!IMPORTANT]
> `drive.disks.*` **tidak memiliki pemetaan variabel lingkungan bawaan `DRIVE_*`, `S3_*`, atau `OSS_*`, dan `config.yml` di root aplikasi tidak mengekspansi `${VAR}` secara otomatis**. Perubahan pada `config.yml` atau `server/config/drive.ts` memerlukan restart; perubahan yang disimpan di **System settings › File storage** langsung berlaku. Di lingkungan produksi, utamakan IAM Role atau ECS RAM Role; simpan kredensial statis pada berkas konfigurasi deployment yang terlindungi atau penyimpanan konfigurasi terenkripsi, dan jangan pernah memasukkannya ke kontrol versi.

```yaml
# config.yml (di direktori root aplikasi)
drive:
  default: ordersS3
  disks:
    # local mewarisi konfigurasi server/config/drive.ts; timpa hanya bidang yang diperlukan dan hindari menimpa location dengan jalur relatif
    local:
      maxFileSizeMb: 20

    # AWS S3 (mengabaikan credentials akan otomatis memakai rantai kredensial default AWS SDK / IAM Role)
    ordersS3:
      driver: s3
      bucket: acme-orders-attachments
      region: us-east-1
      visibility: private
      supportsACL: false
      maxFileSizeMb: 50
      # Tambahkan sesuai kebutuhan untuk layanan kompatibel S3 seperti MinIO, Cloudflare R2, atau Tencent Cloud COS:
      # endpoint: https://s3.example.com
      # forcePathStyle: true
      # credentials:
      #   accessKeyId: your-access-key-id
      #   secretAccessKey: your-secret-access-key

    # Alibaba Cloud OSS asli (disarankan ECS RAM Role, atau gunakan kunci statis secara eksklusif)
    ordersOss:
      driver: oss
      region: oss-cn-hangzhou
      bucket: acme-orders-cn
      internal: false
      visibility: private
      supportsACL: false
      timeout: 600000
      maxFileSizeMb: 50
      credentials:
        provider: aliyun-ecs-ram-role
        # roleName: your-ecs-ram-role
      # Mode kunci statis (saling eksklusif dengan provider; tidak boleh digabungkan):
      # credentials:
      #   accessKeyId: your-access-key-id
      #   accessKeySecret: your-access-key-secret
```

Opsi utama dan jebakan pada ketiga driver bawaan:

| Driver | Bidang wajib | Pengaturan umum dan jebakan |
| --- | --- | --- |
| `fs` | `location`, `visibility` | `url` hanya menyusun tautan publik untuk `getUrl()`; opsi ini tidak memasang penyajian file statis dan tidak mendukung `getSignedUrl()`. Disk `fs` yang ditambahkan di halaman pengaturan selalu menggunakan `storage/uploads/<name>` dan tidak boleh tumpang tindih dengan direktori disk lain; konfigurasikan volume terpasang eksternal di `config.yml` atau konfigurasi kode. |
| `s3` | `bucket`, `region`, `visibility` | Bucket dengan ACL objek nonaktif wajib mengatur `supportsACL: false` secara eksplisit. `cdnUrl` hanya memengaruhi URL publik dan tidak mengubah URL bertanda tangan. Mengabaikan `credentials` akan kembali ke rantai kredensial default AWS SDK / IAM Role. |
| `oss` | `region`, `bucket`, `visibility`, `credentials` | `region` harus memakai format `oss-<region>`. `credentials` wajib diisi dan saling eksklusif antara `{ accessKeyId, accessKeySecret }` (perhatikan nama bidangnya) dan `{ provider: 'aliyun-ecs-ram-role', roleName? }`. `domain` kustom harus berupa origin `https://` tanpa jalur (mengungguli `internal`). |

**Catatan klaster multi-instans**: direktori lokal terisolasi antar replika kontainer dan node klaster. Klaster produksi sebaiknya menggunakan `s3`, `oss`, atau volume terpasang bersama, serta memeriksa apakah tabel file bisnis masih menetapkan `disk: 'local'` secara statis (memperbarui `drive.default` tidak menimpa `disk` eksplisit; pertahankan definisi disk lama hingga objek historis dimigrasikan).

### Topik lanjutan opsional: pendaftaran penggunaan, rute manajemen, dan driver kustom

- **Mendaftarkan tabel file kustom di System settings**: tabel file yang diekspos melalui `defineFileRepositoryApiRoutes()` otomatis terdaftar di bawah **System settings › Data & files › File storage**. Daftarkan secara manual di `ServiceProvider.boot()` hanya jika modul bisnis mengelola tabel filenya sendiri:

```ts
// Di dalam ServiceProvider.boot()
if (this.app.container.has(serverFileRepositoryManagerToken)) {
  this.app.container.resolve(serverFileRepositoryManagerToken).registerUsage({
    id: 'orders.invoices',
    title: 'Order invoices',
    collection: 'orderAttachments',
    disk: { default: true }, // Mendukung { name: 'ordersS3' }, { default: true }, atau { config: 'orders.disk' }
    download: 'authenticated', // 'authenticated' | 'public'
  });
}
```

Tabel file memerlukan bidang `disk` yang berisi nama disk dan bidang `size` dalam byte; jika tidak, file-filenya tidak dapat dihitung dan tidak ada disk yang ditambahkan di halaman pengaturan yang bisa dihapus. Setelah terdaftar, disk tidak dapat dihapus di halaman pengaturan selama fitur masih menulis ke sana atau masih ada file di dalamnya. Jika kunci objek tidak berada di bidang `key`, tentukan bidangnya dengan `objectKey: { field, prefix }`.

Jika salah satu pengaturan plugin Anda menyimpan nama disk, deklarasikan referensinya agar disk yang disebut tersebut juga tidak dapat dihapus. Jalur di `fields` bersifat relatif terhadap bagian konfigurasi: tulis `disk` untuk bidang tingkat atas dan `'artifacts.disk'` untuk bidang bersarang, tanpa menyertakan nama bagiannya.

```ts
defineAppConfig({
  fields: { disk: { type: 'string', references: 'drive.disks' } },
  // ...
});
```

- **Menonaktifkan atau melakukan eject rute manajemen**: halaman manajemen penyimpanan bawaan (`/settings/file-storage`) beserta endpoint untuk melihat, memeriksa, dan mengubah disk otomatis terdaftar ketika plugin autentikasi dan otorisasi keduanya aktif (lihat [Penyimpanan file](../../../manual/foundation/file-storage.md) di panduan pengguna untuk detail izin dan pengelolaan). Untuk menonaktifkan endpoint ini, gunakan `createFileServerPlugin({ storageManagementRoutes: false })` di `server/plugins.ts`. Untuk mengustomisasi halaman atau endpoint, jalankan `pnpm nocobase plugin eject file`.
- **Penyimpanan kustom**: Untuk satu disk yang pengaturannya tetap berada di kode, berikan fungsi pabrik sinkron tanpa argumen yang mengembalikan `DriverContract` di bawah `disks` pada `server/config/drive.ts`; halaman pengaturan menampilkannya sebagai baca-saja. Agar administrator dapat menambahkan jenis penyimpanan ini di halaman, definisikan driver di dalam plugin: deklarasikan konfigurasinya dengan `defineDriveDriverVariant()` lalu masukkan ke `configVariants` milik plugin server, kemudian daftarkan driver di `boot()` menggunakan `driveDriversToken`, keduanya dari `@nocobase/app-server/drive`. Halaman akan menyusun formulir dari `fields` driver tersebut. Untuk memakai ikon atau formulir sendiri, daftarkan juga dengan `clientDriveDriversToken` dari `@nocobase/app-plugin-file/client`.

## Dokumentasi terkait

- Panduan admin untuk pengelolaan disk, pelacakan penggunaan, dan pemeriksaan konektivitas: [Panduan › Penyimpanan file](../../../manual/foundation/file-storage.md)
- Amankan rute unggah dan unduh privat dengan penjaga autentikasi serta otorisasi: [Rute](routes.md), [Otorisasi](authorization.md)
- Tulis migrasi tabel berkas bisnis dan pembersihan saat rollback transaksi: [Migrasi basis data](../database/migrations.md), [Transaksi](../database/transactions.md)
- Konfigurasi `drive.disks.*`, penyamaran rahasia, dan persyaratan penyimpanan bersama multi-instans: [Konfigurasi](configuration.md), [Deployment](../deployment.md)
