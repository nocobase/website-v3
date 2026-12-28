---
title: Otorisasi
metaDescription: "Deklarasikan izin sumber daya dan aksi terpadu di NocoBase 3 dengan @nocobase/app-plugin-authorization, ikat kebijakan Repository satu dan banyak tabel, konfigurasikan aturan data empat lapis, kontrol akses kunci API dan Agent, serta perluas peran, subjek, dan pemeriksaan statis."
---

NocoBase 3 memisahkan "boleh masuk ke suatu halaman" dari "boleh memanggil endpoint serta mengoperasikan baris dan bidang tertentu" dalam satu model otorisasi terpadu. Evaluasi izin ditangani oleh `@nocobase/authorization` dan `@nocobase/app-plugin-authorization`, sementara aturan data tingkat baris bekerja secara kolaboratif melalui tiga plugin aturan data yang sudah terpasang bawaan.

> [!TIP]
> Untuk mengelola peran, set izin, dan aturan data melalui UI admin, lihat [Peran dan izin](../../../manual/foundation/roles-and-permissions.md). Untuk verifikasi identitas server dan penjaga masuk empat tingkat, lihat [Autentikasi](authentication.md). Untuk penjaga rute frontend dan visibilitas tombol `useCan()`, lihat [Autentikasi dan otorisasi](../client/auth.md).

## Model inti dan penyambungan konfigurasi

### Akses halaman, akses aksi, dan empat identitas pemanggil

Otorisasi bertumpu pada dua jenis referensi (dari `@nocobase/authorization/core`):

- **Akses halaman (`pageAccess('<key>')`)**: Mengontrol visibilitas menu dan akses masuk rute frontend (`page:<key>/access`), serta **tidak pernah memberikan izin API data backend apa pun**.
- **Akses aksi (`actionAccess('<resource>', '<action>')`)**: Mengontrol aksi bisnis server, tabel data yang dapat dibaca dan ditulis, daftar izin bidang yang diperbolehkan, serta cakupan data tingkat baris.

Setiap deklarasi aksi ditafsirkan menurut tiga dimensi: area kepemilikan (`surface`: `app`, `settings`, atau portal `portalSurface(id)`), pengikatan tabel data (`collection` / `collections`), dan tingkat risiko (`risk`: `normal`, `sensitive`, `high`). Izin efektif untuk keempat identitas pemanggil dievaluasi sebagai berikut:

| Jenis identitas | Aturan evaluasi izin | Batas utama |
| --- | --- | --- |
| **Sesi masuk manusia** | Gabungan seluruh set izin peran yang ditetapkan ditambah aturan data empat lapis | Memegang peran terproteksi `root` melewati empat lapisan aturan data (tetap tunduk pada `surface.beforeAuthorize`) |
| **Kunci API pribadi bercakupan** | Izin pemanggil saat ini ∩ aksi dan cakupan objek yang dipilih pada kunci | Hanya boleh memanggil endpoint yang secara eksplisit membuka `auth.required({ scopedKeys: true })` |
| **Kunci API sistem (akun layanan)** | Set izin yang terikat ke kunci sistem | Hanya mendukung cakupan `allRecords` atau daftar objek `records` eksplisit; tidak mendukung cakupan personal seperti "rekaman milik saya" |
| **Agent dalam aplikasi (`runToken`)** | Mode default mengikuti pemanggil (`caller_business`) atau mode `custom` | Pada mode mengikuti pemanggil, aksi non-`settings` bertingkat `normal` dan **`sensitive`** disertakan secara default; hanya `surface === 'settings'`, `risk === 'high'`, dan `humanOnly` yang dikecualikan. Mode `custom` mengikuti pilihan eksplisit dan `agentDefault` |

### Mengaktifkan plugin aturan data di server/config/authorization.ts

Ketiga plugin aturan data (`app-plugin-authz-default-access`, `app-plugin-authz-sharing-rules`, `app-plugin-authz-restriction-rules`) sudah terpasang bawaan di templat default dan terdaftar di `server/plugins.ts`, tetapi **mendaftarkan plugin saja belum mengaktifkannya**; Anda juga wajib merangkainya ke dalam array `plugins` di `server/config/authorization.ts`:

```ts
// server/config/authorization.ts
import { defaultAccess } from '@nocobase/app-plugin-authz-default-access/server';
import { restrictionRules } from '@nocobase/app-plugin-authz-restriction-rules/server';
import { sharingRules } from '@nocobase/app-plugin-authz-sharing-rules/server';
import { type AuthorizationConfig } from '@nocobase/app-plugin-authorization/server';
import {
  defineAppConfig,
  type AppConfigFactory,
} from '@nocobase/app-server/config';

const authorization: AppConfigFactory<AuthorizationConfig> = defineAppConfig(
  (_runtime) => ({
    permissionSets: { rootSet: 'root', defaultSet: 'member' },
    plugins: [defaultAccess(), sharingRules(), restrictionRules()],
  }),
);

export default authorization;
```

- `rootSet: 'root'` menunjuk set izin super-administrator yang dilindungi (tidak dapat disetel ke `'member'`).
- Ketika `defaultSet` bernilai `'member'`, sistem tidak memperlakukannya sebagai fallback implisit global; melainkan `auth.addUserInitializer` secara otomatis menetapkan peran `member` ke setiap pengguna manusia yang baru dibuat (melewati akun layanan dengan `user.kind === 'service'`).

## Mendeklarasikan sumber daya, aksi, dan aturan relasi

### Konstanta akses bersama dan migrasi izin lama

Buat modul bersama tanpa efek samping di aplikasi Anda (seperti `shared/access.ts`) untuk mengekspor konstanta halaman dan aksi secara terpusat bagi rute frontend dan backend, penjaga, serta Seed:

```ts
// shared/access.ts
import { actionAccess, pageAccess } from '@nocobase/authorization/core';

export const ORDERS_PAGE = pageAccess('sales.orders');
export const ORDERS_VIEW = actionAccess('orders', 'view');
export const ORDERS_CREATE = actionAccess('orders', 'create');
export const ORDERS_UPDATE = actionAccess('orders', 'update');
export const ORDERS_APPROVE = actionAccess('orders', 'approve');
export const QUOTES_SUBMIT = actionAccess('sales.quotes', 'submit');
```

Saat mengganti nama aksi lama atau meningkatkan izin versi terdahulu, deklarasikan `legacyAliases` pada definisi sumber daya lalu pasangkan dengan `defineAuthorizationMigrationV1` yang diekspor dari `@nocobase/app-plugin-authorization/server` untuk memigrasikan hibah peran tersimpan tanpa mencabut peran yang sudah ada.

### Tiga tingkat deklarasi sumber daya

Resolusi `authorizationToken` (`@nocobase/app-plugin-authorization/server`) di dalam `boot()` provider server dan pilih salah satu dari tiga tingkat deklarasi pada `authz.resources.define(...)` sesuai kompleksitas pengikatan data:

| Tingkat deklarasi | Sintaks pengikatan | Paling cocok untuk dan batasannya |
| --- | --- | --- |
| **Sakelar kapabilitas tanpa tabel** | Hilangkan `collection` dan `collections`; deklarasikan `actions` saja | Perintah murni, pembangunan ulang indeks, atau sakelar konfigurasi global |
| **Ringkas satu Collection** | `collection: '<tableName>'` tingkat atas; aksi dipetakan otomatis menurut nama atau ditimpa dengan `on` | Sumber daya satu tabel sederhana; default mencakup semua bidang (`fields: '*'`) dan menonaktifkan penulisan relasi bersarang (`relations: false`); **tidak dapat** menuliskan `fields`, `relations`, atau `scopes` langsung pada aksi |
| **Slot bernama dan kontrol terperinci** | `collections: { <slot>: '<tableName>' }` tingkat atas, dengan array `scopes: [...]` tingkat aksi | Aksi kolaboratif banyak tabel, **atau aksi satu tabel yang membutuhkan daftar izin `fields` eksplisit dan penulisan bersarang `relations`**; tidak dapat dicampur dengan `collection` |

**Contoh ringkas satu Collection** (`view` / `read` otomatis dipetakan ke `read`, `create` / `delete` dipetakan ke operasi yang sesuai, dan kata kerja domain lainnya default ke `update`, atau dapat ditentukan eksplisit melalui `on`):

```ts
// server/providers/sales-authorization.ts
import type { Application } from '@nocobase/app-server/application';
import { authorizationToken } from '@nocobase/app-plugin-authorization/server';
import { ServiceProvider } from '@nocobase/service-provider';

const label = (key: string) => ({ key, ns: 'sales' });

export class SalesAuthorizationProvider extends ServiceProvider<Application> {
  readonly name = 'sales-authorization';

  boot(): void {
    const authz = this.app.container.resolve(authorizationToken);

    authz.resources.define({
      id: 'orders',
      title: label('authz.orders.title'),
      surface: 'app',
      usedOn: ['sales.orders'],
      collection: 'orders',
      recordAccess: ['recordsIOwn', 'allRecords', 'customFilter'],
      actions: {
        view: {
          title: label('authz.orders.view'),
          defaultFor: ['sales.orders'],
          agentDefault: true,
        },
        create: {
          title: label('authz.orders.create'),
          requires: ['view'], // String nama aksi di dalam sumber daya yang sama; jangan teruskan objek AccessCheck
        },
        update: {
          title: label('authz.orders.update'),
          requires: ['view'],
        },
        approve: {
          title: label('authz.orders.approve'),
          on: 'update',
          risk: 'sensitive',
          requires: ['view'],
        },
      },
    });
  }
}
```

**Contoh slot bernama dan penulisan bidang / relasi terperinci** (saat satu operasi menjangkau beberapa tabel atau membutuhkan pembatasan bidang yang boleh ditulis serta relasi bersarang, gunakan `collections` + `objectSlot` tingkat atas + array `scopes` tingkat aksi):

```ts
authz.resources.define({
  id: 'sales.quotes',
  title: label('authz.quotes.title'),
  surface: 'app',
  collections: {
    quote: 'quotes',
    order: 'orders',
  },
  objectSlot: 'quote', // Deklarasi tingkat atas untuk menentukan slot rekaman utama bagi cakupan rekaman kunci API
  actions: {
    submit: {
      title: label('authz.quotes.submit'),
      risk: 'sensitive',
      scopes: [
        { slot: 'quote', on: 'update', fields: ['status'] },
        {
          slot: 'order',
          on: 'create',
          fields: ['quoteId', 'customerId', 'amount'],
          relations: {
            items: { create: { fields: ['sku', 'quantity'] } },
          },
        },
      ],
    },
  },
});
```

Saat mengaktifkan penulisan bersarang `relations` di dalam `scopes`, izinkan hanya operasi yang dibutuhkan (misalnya `create` atau `connect: { through: { fields: ['note'] } }`) dan hindari mengekspos kolom kunci asing mentah di `fields` yang dapat melewati pemeriksaan relasi.

### Surface, tingkat risiko, aksi prasyarat, dan konvensi penamaan

- **`requires` ditegakkan saat runtime**: `requires` menerima array string nama aksi di dalam sumber daya yang sama (seperti `['view']`, tanpa siklus), dan baik pemeriksaan pemberian izin maupun otorisasi runtime menegakkan aksi prasyarat. `usedOn` dan `defaultFor` hanyalah petunjuk pengelompokan UI admin serta pilihan default dan tidak memberikan izin apa pun.
- **`risk` dan `humanOnly`**: Tandai operasi sensitif atau berisiko tinggi dengan `risk: 'sensitive'` atau `risk: 'high'` (keduanya tidak ikut dipilih oleh "Select all" atau default templat, dan `risk: 'high'` juga memerlukan konfirmasi serta dikecualikan pada mode Agent mengikuti pemanggil). `humanOnly` hanya digunakan untuk akses halaman (`page:*`) dan tidak pernah dimiliki oleh kunci API maupun Agent mana pun.
- **`agentDefault` dan penamaan aksi**: `agentDefault` menentukan aksi rekomendasi default bagi Agent mode `custom`. Gunakan kata kerja yang jelas dan konsisten lintas modul seperti `view`, `create`, `update`, `delete`, `approve`, `export`, dan `manage`.

## Otorisasi endpoint dan kebijakan data Repository

### Penjaga rute dan batas metode konteks

Pasang `authz.guard(action)` tepat setelah middleware autentikasi (meneruskan array dievaluasi sebagai OR; pasang beberapa guard berurutan untuk AND) guna menolak pemanggil tak berizin sebelum validasi sekaligus mengekspos konteks otorisasi lengkap pada `c.var.authz` (rute tanpa `guard` wajib memasang `authz.middleware()` terlebih dahulu):

| Metode konteks | Skenario penggunaan dan nilai kembalian | Batas penting |
| --- | --- | --- |
| `c.var.authz.can(check)` | Memeriksa apakah suatu aksi diizinkan dan mengembalikan `boolean` | Berguna untuk percabangan kondisional atau menyusun flag kapabilitas respons; tidak menggantikan pemeriksaan data tingkat baris |
| `c.var.authz.require(check)` | Hanya untuk **sakelar kapabilitas tanpa tabel**; melempar `403` jika ditolak | **Selalu melempar `403`** pada aksi apa pun yang terikat ke `collection` / `collections` (karena keputusannya bersifat `conditional`, bukan `permit` tanpa syarat) |
| `c.var.authz.policy(check)` | Aksi satu Collection (`collection`); mengembalikan `RepositoryPolicy` | Melempar `403 SINGLE_COLLECTION_REQUIRED` pada `collections` multi-tabel; `on: 'update'` / `'delete'` otomatis menyelaraskan `read` ke cakupan baris dan **daftar `fields` yang persis sama**; **`on: 'create'` mengembalikan `read: false`** |
| `c.var.authz.policies(check)` | Aksi multi-Collection atau slot bernama (`collections`); mengembalikan peta kebijakan berindeks slot | Setiap slot mengikuti aturan penyelarasan `read` yang sama dengan `policy()` |
| `c.var.authz.snapshot()` | Mengembalikan snapshot izin pemanggil saat ini | Ditujukan untuk perenderan menu dan tombol frontend; jangan pernah digunakan sebagai penegakan tingkat baris di backend |
| `authz.for(identity)` | Tugas latar belakang, CLI, atau konteks non-HTTP | **Tidak** mengisi `authenticated:*` secara otomatis maupun memanggil `subjects.resolveFor(principal)`; pemanggil wajib meneruskan `subjects` secara eksplisit |

### Pengikatan kebijakan satu tabel dan banyak tabel

Untuk **pembacaan atau pembaruan satu tabel tanpa penyempitan bidang**, teruskan `c.var.authz.policy(...)` langsung ke `repository.withPolicy(policy)`:

```ts
// Di dalam handler Hono yang dipasangi auth.required(...) dan authz.guard(ORDERS_VIEW)
const policy = await c.var.authz.policy(ORDERS_VIEW);
const rows = await database
  .repository('orders')
  .withPolicy(policy)
  .findMany({ limit: 20 });
```

**Jebakan kritis pada pembaruan berbidang terbatas dan transisi status multi-tabel**: Ketika suatu slot hanya mengizinkan penulisan beberapa kolom (seperti `{ slot: 'quote', on: 'update', fields: ['status'] }`), `policies.quote.read.fields` yang dihasilkan `c.var.authz.policies()` juga hanya berisi `['status']` (dengan `relations: false`). Membaca `draft.customerId` atau `draft.amount` secara langsung melalui `policies.quote` akan segera melempar **`FIELD_READ_FORBIDDEN`**.

Pola yang benar adalah **menyusun kebijakan baca-saja yang dibatasi oleh `write.scope` khusus untuk validasi transisi internal di server** (jangan pernah mengembalikan proyeksi tersebut secara mentah ke klien), sambil tetap mengikat penulisan sebenarnya secara ketat ke `policies.quote` dan `policies.order` asli. Untuk `on: 'create'` (yang `read`-nya bernilai `false`), jika `createOne()` perlu membaca kembali rekaman yang baru dibuat, susun proyeksi bidang yang sah secara eksplisit:

```ts
// Di dalam handler yang dipasangi auth.required({ scopedKeys: true }) dan authz.guard(QUOTES_SUBMIT)
const policies = await c.var.authz.policies(QUOTES_SUBMIT);
const quoteWrite = policies.quote.update;
if (!quoteWrite) {
  throw new ApiError({
    status: 'PERMISSION_DENIED',
    reason: 'FORBIDDEN',
    domain: 'quotes',
    message: 'Pengajuan penawaran tidak diizinkan.',
  });
}

await database.transaction(async (tx) => {
  // 1. Baca hanya bidang yang dibutuhkan untuk validasi transisi internal dalam cakupan baris update (jangan kembalikan mentah ke pemanggil)
  const quoteCheckRepo = tx.repository('quotes').withPolicy({
    read: {
      scope: quoteWrite === true ? true : quoteWrite.scope,
      fields: ['id', 'status', 'customerId', 'amount'],
      relations: false,
    },
    create: false,
    update: false,
    delete: false,
  });

  const draft = await quoteCheckRepo.findOne({
    filter: { id: quoteId, status: 'draft' },
  });
  if (!draft) {
    throw new ApiError({
      status: 'FAILED_PRECONDITION',
      reason: 'STATE_CONFLICT',
      domain: 'quotes',
      message: 'Penawaran tidak ditemukan, di luar cakupan, atau bukan berstatus draf.',
    });
  }

  // 2. Ikat kebijakan aksi asli secara ketat untuk penulisan dan verifikasi ulang status yang diharapkan di filter
  await tx
    .repository('quotes')
    .withPolicy(policies.quote)
    .updateMany({
      filter: { id: quoteId, status: 'draft' },
      values: { status: 'submitted' },
    });

  // 3. Kebijakan create default-nya read: false; lampirkan proyeksi baca terkontrol secara eksplisit saat mengembalikan rekaman baru
  const orderCreatePolicy = {
    ...policies.order,
    read: { scope: true, fields: ['id', 'quoteId', 'customerId', 'amount'] },
  };
  await tx.repository('orders').withPolicy(orderCreatePolicy).createOne({
    values: {
      quoteId: String(draft.id),
      customerId: String(draft.customerId),
      amount: draft.amount,
    },
  });
});
```

### Otorisasi endpoint Repository

Ketika rute mengekspos `POST /api/{name}/{action}` melalui `defineRepositoryApiRoutes()`, pasang middleware autentikasi terlebih dahulu pada sub-router terisolasi, lalu `authz.database.authorizeRepository(...)`, dan terakhir router Repository yang dihasilkan:

```ts
// Di dalam defineApiRoutes<Application>(async (app) => { ... })
const routes = new Hono<AuthEnv & AuthorizationEnv>();
routes.use('*', auth.required({ scopedKeys: true }));
routes.use(
  '*',
  authz.database.authorizeRepository({
    repository: 'orders',
    resource: ORDERS_VIEW.resource, // Setara dengan { type: 'resource', id: 'orders' }
    actions: {
      findMany: 'view',
      findOne: 'view',
      count: 'view',
      exists: 'view',
      updateOne: 'update',
      deleteOne: 'delete',
    },
  }),
);
routes.route('/', await orderRepositoryRoutes.createRouter(app));
```

- `authorizeRepository()` mensyaratkan sumber daya target berupa satu Collection (`collection`) dan setiap aksi mencakup operasi basis data yang cocok; endpoint yang tidak dicantumkan dalam `actions` mengembalikan `403 AUTHORIZATION_DENIED`.
- **Catatan penting untuk `createOne`**: `authorizeRepository()` memanggil `c.var.authz.policy(...)` secara langsung untuk setiap aksi. Karena `on: 'create'` menghasilkan kebijakan dengan `read: false`, sementara `DefaultRepository.createOne()` memeriksa izin `read` saat membaca kembali bidang kembalian, mengikat `createOne` langsung ke aksi `create` biasa akan melempar **`403 READ_FORBIDDEN`** saat runtime (dan replay idempoten memicu `403 REPLAY_FORBIDDEN`). Untuk endpoint pembuatan dengan validasi kompleks atau payload kembalian kustom, pilih rute kustom `POST /orders` tersendiri (lihat [Rute](routes.md#penulisan-idempoten-dengan-executeidempotentmutation)).

### Batas isolasi pada tujuh entrypoint backend

| Entrypoint backend | Persyaratan otorisasi dan kebijakan |
| --- | --- |
| API bisnis kustom | `auth.required({ scopedKeys: true })` + `authz.guard(...)` + `policy()` / `policies()` |
| API data Repository | Middleware autentikasi + `authz.database.authorizeRepository(...)` (ekspos hanya tabel bisnis; jangan pernah ekspos tabel sistem) |
| Topik Realtime (`@nocobase/realtime`) | Evaluasi akses per pelanggan di dalam `authorize()` topik atau keluarga topik; lihat [Realtime](realtime.md) |
| Unggahan berkas dan unduhan privat | Otorisasi rute metadata dan rute konten `<accessPath>/*` secara independen; lihat [Penyimpanan berkas](file-storage.md) |
| Perintah CLI aplikasi | Perkakas operasional server lokal tepercaya secara default; gunakan `authz.for(identity)` secara eksplisit saat bertindak atas nama pengguna |
| Tugas latar belakang dan terjadwal | Tidak ada sesi HTTP; panggil `authz.for(identity)` secara eksplisit beserta `subjects` saat bertindak atas nama pengguna |
| Migrasi dan Seed | Inisialisasi skema dan baseline berjalan pada konteks basis data terbatas di luar pipeline otorisasi pengguna |

## Cakupan tingkat baris dan aturan data empat lapis

### Komposisi aturan empat lapis dan semantik cakupan kosong

Untuk aksi yang terikat ke tabel data, cakupan baca dan tulis tingkat baris akhir bagi setiap cabang cakupan dihitung sebagai:

**Cakupan efektif = (Cakupan peran ∪ Default access ∪ Sharing rules) ∩ Restriction rules ∩ Cakupan objek kunci yang berlaku**

- Memegang set izin `root` melewati empat lapisan aturan data secara langsung (tetap dibatasi oleh `surface.beforeAuthorize`).
- **Perbedaan antara `NO_RECORD_ACCESS` (`403`) dan cakupan hasil evaluasi kosong (daftar kosong / `404`)**: Jika tidak ada satu pun dari tiga lapisan positif yang mengonfigurasi cakupan rekaman, otorisasi melempar `403 NO_RECORD_ACCESS`. Jika cakupan telah dikonfigurasi tetapi hasil evaluasinya kosong bagi subjek saat ini (misalnya pengguna tidak tergabung dalam departemen mana pun), otorisasi lolos dengan `noRowsScope`: daftar mengembalikan `[]`, `count` mengembalikan `0`, dan kueri berdasarkan ID mengembalikan `404` tanpa membocorkan keberadaan rekaman.

### Cakupan rekaman bawaan dan kustom

Tersedia empat cakupan rekaman bawaan: **`allRecords`**, **`recordsIOwn`** (berdasarkan `ownerId`), **`recordsICreated`** (berdasarkan `createdById`), dan **`customFilter`** (predikat skalar satu tabel). Modul bisnis dapat mendaftarkan cakupan kustom di dalam `boot()` provider menggunakan `defineRecordAccess` dari `@nocobase/authorization/core` bersama pembangun kondisi dari `@nocobase/app-plugin-authorization/server`:

```ts
import { defineRecordAccess } from '@nocobase/authorization/core';
import {
  anyScope,
  condition,
} from '@nocobase/app-plugin-authorization/server';

authz.recordAccess.define(
  defineRecordAccess('sales.myTeamOrders', (access) =>
    access
      .title({ key: 'authz.scopes.myTeamOrders', ns: 'sales' })
      .personal()
      .collections('orders')
      .resolver(async ({ principal }) => {
        if (principal.type !== 'user') return false;
        const deptIds = await departmentsFor(principal.id);
        return anyScope([
          condition('ownerId', '$eq', principal.id),
          ...(deptIds.length
            ? [condition('departmentId', '$in', deptIds)]
            : []),
        ]);
      }),
  ),
);
```

- Setelah pendaftaran, jika suatu sumber daya mendeklarasikan daftar izin `recordAccess` eksplisit, Anda juga harus menambahkan `'sales.myTeamOrders'` ke array `recordAccess` sumber daya tersebut.
- Kombinasikan `condition(field, op, value)`, `anyScope([...])`, dan `idsScope(ids)` untuk menyusun pohon filter.
- **Pembatasan kolom skalar langsung (`assertDatabaseScope`)**: Cakupan rekaman kustom dan `customFilter` hanya boleh merujuk **kolom skalar langsung** pada Collection saat ini (`path.length === 1`), tanpa penelusuran lintas relasi maupun operator JSON. Payload `customFilter` yang dikirim via HTTP juga dibatasi maksimal 100 node dan kedalaman 8.
- Cakupan yang ditandai `.personal()` bergantung pada identitas manusia, sehingga kunci API sistem (akun layanan) tidak memperoleh akses baris darinya.

### Default access, sharing rules, dan restriction rules

Ketiga plugin aturan data yang dirangkai di `server/config/authorization.ts` masing-masing menegakkan invarian ketat, dan setiap aturan dapat menargetkan `{ type: 'resource', id }` (dengan `scopeKey` menunjuk cabang aksi tertentu) atau `{ type: 'database.collection', id }` (tanpa `scopeKey`, mencakup seluruh cabang aksi pada tabel tersebut):

| Plugin | Komposisi | Invarian utama |
| --- | --- | --- |
| `@nocobase/app-plugin-authz-default-access` | Gabungan positif (`expand`) | Tidak per subjek (`bySubject: false`), mengizinkan `allRecords`; **maksimal satu aturan per target** (duplikat mengembalikan `409 DEFAULT_ACCESS_CONFLICT`) |
| `@nocobase/app-plugin-authz-sharing-rules` | Gabungan positif (`expand`) | Per subjek (`bySubject: true`), **melarang `allRecords`** (`allowAll: false`); pembuatan via HTTP mewajibkan minimal satu subjek yang lolos validasi `SubjectType.filterShareable` |
| `@nocobase/app-plugin-authz-restriction-rules` | Irisan ketat (`restrict`) | Per subjek (`bySubject: true`), mengizinkan `allRecords`; ekspresi aturan menyatakan **daftar positif rekaman yang tetap diizinkan** (bukan filter pengecualian) |

## Kunci API dan Agent dalam aplikasi

### Kunci bercakupan, cakupan tingkat objek, dan templat

- **Opt-in rute**: Endpoint yang dibuka untuk kunci bercakupan atau Agent wajib menggunakan `auth.required({ scopedKeys: true })`; endpoint keamanan dan preferensi pribadi tetap menumpuk `requireSignInSession()`.
- **Cakupan tingkat objek (`authz.credentials.objectSources.add`)**: Untuk mempersempit cakupan ke rekaman tertentu di dalam editor kunci API, daftarkan `CredentialObjectSource` berdasarkan ID sumber daya. Metode `list({ identity, search?, ids? })` menyaring kandidat yang terlihat oleh penerbit menggunakan `await authz.for(identity).policy(ORDERS_VIEW)` dan mengembalikan array minimal `{ id, title, description? }` (**tanpa parameter paginasi dan tanpa `total`**). Sumber daya multi-tabel wajib mendeklarasikan `objectSlot` tingkat atas; jika tidak, cakupan tingkat objek akan gagal tertutup (fail closed).
- **Templat izin (`authz.credentials.templates.add`)**: Definisikan terlebih dahulu templat baca-saja atau beraksi terbatas untuk skenario integrasi umum guna memudahkan administrator membuat kunci.

### Akses Agent dalam aplikasi dan deklarasi OpenAPI

Endpoint bisnis `GET` baca-saja sebaiknya mengombinasikan `auth.required({ scopedKeys: true })`, `authz.guard(...)`, `security: credentialRouteSecurity`, dan `...cliRoute({ action })` (untuk contoh rute lengkap, lihat [Autentikasi](authentication.md) dan [Rute](routes.md)) agar lolos `pnpm nocobase openapi check` sekaligus menerima kredensial `runToken` Agent secara akurat saat runtime:

- Setiap endpoint `GET` milik aplikasi yang tidak dibuka bagi Agent (termasuk `hide: true`) wajib mendeklarasikan `'x-agent-read-opt-out': '<reason>'` yang tidak kosong di `describeRoute()`.
- Endpoint penulisan tidak menerima `runToken` secara default; jika suatu penulisan berisiko tinggi benar-benar membutuhkan akses Agent, tandai aksi sumber dayanya dengan `risk: 'high'` lalu pilih secara eksplisit di konfigurasi izin Agent.
- Izin efektif Agent sama dengan "izin pemanggil saat ini ∩ cakupan kunci pemanggil (jika ada) ∩ daftar izin Agent". Hitung ulang kebijakan tingkat baris per sesi untuk identitas saat ini; jangan pernah meng-cache kebijakan lintas pengguna.

## Inisialisasi peran dan ekstensi lanjutan

### Definisi peran, konkurensi revisi, dan peran terproteksi

Gunakan `definePermissionSet()` dari `@nocobase/authorization/permission-sets` di dalam Seed inisialisasi untuk menyisipkan peran default hanya jika belum ada (sehingga restart tidak pernah menimpa suntingan UI admin):

```ts
import {
  actionAccess,
  pageAccess,
  selection,
} from '@nocobase/authorization/core';
import { definePermissionSet } from '@nocobase/authorization/permission-sets';
import { buildFilter } from '@nocobase/repository-input';

const northOnly = selection.recordAccess('customFilter', {
  filter: buildFilter((f) => f.string('branch').eq('north')).root,
});

const northManager = definePermissionSet('north-sales-manager')
  .title('Manajer penjualan utara')
  .grant(pageAccess('sales.orders'))
  .grant(actionAccess('orders', 'view'), { scope: northOnly })
  .grant(actionAccess('orders', 'approve'), { scope: northOnly })
  .build();
```

Untuk sumber daya dengan beberapa slot `scopes` (seperti `submit` pada `sales.quotes`), bentuk ringkas satu slot `{ scope }` tidak dapat menyatakan beberapa cakupan independen; teruskan objek hibah lengkap `{ resource: { type: 'resource', id: 'sales.quotes' }, actions: [{ action: 'submit', policy: { type: 'composite', scopes: { quote: 'recordsIOwn', order: northOnly } } }] }` sebagai gantinya.

Aturan keamanan runtime untuk memelihara peran dan penetapan:

- **Jangan pernah memperluas izin default untuk semua orang**: Jangan berikan izin bisnis ke `authenticated:*` atau memasukkannya ke peran default `member`; tetapkan secara eksplisit melalui manajemen pengguna atau `authz.permissionSets.assign(...)` / `replaceSubjectAssignments(...)`.
- **Revisi konkurensi optimistik**: Lapisan layanan `permissionSets.update(key, fullInput, expectedRevision)` menerima definisi lengkap, sedangkan HTTP `PATCH /api/authorization/permissionSets/:key` mendukung pembaruan parsial (mengganti `grants` secara utuh ketika `grants` disediakan). Keduanya mewajibkan `expectedRevision` dan mengembalikan `409 PERMISSION_SET_CONFLICT` saat tidak cocok.
- **Peran terproteksi dan koordinasi transaksi**: Peran kritis seperti `root` dijaga oleh `authz.permissionSets.protect(...)` (memastikan minimal satu administrator aktif tetap tersisa). Saat menonaktifkan atau menghapus akun, panggil `assertSubjectRemovable(subject)` dan `notifyAssignmentsChanged(subject)` melalui `authz.permissionSets.withTransaction(tx)` di dalam transaksi yang sama.

### Subjek dan surface otorisasi kustom

- **Subjek otorisasi kustom (tim / departemen)**: Di dalam `boot()` provider, panggil `authz.subjects.add('org.team', { resolveFor, filterActive, filterShareable, administration })`, lalu panggil fungsi disposer yang dikembalikan di `shutdown()` (`filterActive(ids, tx?)` menerima koneksi transaksi opsional; panggil `notifyAssignmentsChanged` di dalam transaksi yang sama saat keanggotaan berubah).
- **Surface kustom (`surface`)**: Sebelum mendeklarasikan sumber daya untuk subsistem independen atau portal, panggil `authz.surfaces.register({ id, agentDefaultVisible, beforeAuthorize })`. Perhatikan bahwa `beforeAuthorize` mencegat seluruh pipeline melintasi `authorize`, `can`, `policy`, `policies`, dan `snapshot` **termasuk `root`**, dan memasuki ulang surface yang sama di dalam callback akan melempar `Circular surface check`.

## Pemeriksaan statis dan diagnostik izin

Setelah memperbarui deklarasi izin, penjaga rute, atau Seed peran, jalankan pemeriksaan statis bawaan dan pengujian keamanan baseline templat default:

```bash
pnpm nocobase authorization check
pnpm nocobase openapi check
pnpm exec vitest run tests/server/authorization-assignment-safety.test.ts tests/server/authorization-rule-audit.test.ts
```

- **Pemeriksaan statis**: `authorization check` memindai rute halaman, deklarasi sumber daya, label terlokalisasi, dan pengikatan guard; `openapi check` memverifikasi keselarasan `runToken` dan `cliRoute`.
- **Pemeriksaan startup pengembangan ketat**: Ketika `NODE_ENV !== 'production'`, `AuthorizationProvider.start()` langsung melempar kesalahan dan membatalkan startup saat ditemukan hibah tersimpan yang tidak valid atau kesalahan penempatan ruang kerja (mencatat peringatan di produksi).
- **API diagnostik izin**: Administrator dapat mengkueri `/api/authorization/inspector/*` untuk memeriksa sumber keputusan sebenarnya dan aturan efektif bagi subjek, aksi, dan rekaman tertentu.

## Dokumentasi terkait

- [Autentikasi](authentication.md): Penjaga autentikasi rute empat tingkat, autentikator deklaratif, kunci API, dan manajemen pengguna
- [Rute](routes.md): API kustom, pemasangan rute Repository, dan penulisan idempoten
- [Autentikasi dan otorisasi](../client/auth.md): Hook sesi frontend, penjaga rute `pageAccess` / `actionAccess`, dan `useCan()`
- [Peran dan izin](../../../manual/foundation/roles-and-permissions.md): Panduan administrator untuk mengelola peran dan aturan data di UI
- [Token layanan](../../reference/service-tokens.md): Referensi cepat jalur impor token layanan inti dan plugin
- [Pengujian](../testing.md): Mengatur lingkungan pengujian terisolasi dan pengujian keamanan aplikasi
