---
title: Mengembangkan sumber sinkronisasi pengguna (eksperimental)
metaDescription: "Tulis plugin sumber untuk NocoBase 3 yang membawa pengguna dan departemen dari sistem HR dan sistem eksternal lain ke System settings › User sync: jalankan contoh HR, deklarasikan jenis sumber dan pengaturannya, kembalikan data lengkap, tangani kesalahan, dan lakukan pengujian."
---

Plugin sumber menghubungkan sistem eksternal, seperti sistem HR atau direktori perusahaan, ke [Sinkronisasi pengguna](../../../manual/foundation/user-sync.md). Plugin hanya bertugas terhubung ke sistem eksternal dan mengembalikan pengguna serta departemen. Halaman pengaturan, pencocokan akun, tinjauan, pratinjau, penulisan, dan riwayat ditangani oleh `@nocobase/app-plugin-user-sync`.

> [!WARNING] Antarmuka eksperimental
> Antarmuka sumber masih dapat berubah sampai lebih banyak platform terhubung. Kunci versi yang sudah Anda uji, dan baca log perubahan `@nocobase/app-plugin-user-sync` sebelum memutakhirkannya.

## Menjalankan contoh HR

[Contoh HR](https://github.com/nocobase/nocobase/tree/914da4ef1a5e417119059f67aee44e7455bd9e41/packages/plugins/app-plugin-user-sync/examples/hr) adalah sumber sinkronisasi minimal yang lengkap dengan API HR simulasi. Contoh ini berada di dalam kode sumber plugin sinkronisasi pengguna, tidak termasuk dalam paket npm yang diterbitkan, dan harus dijalankan di repositori kode sumber NocoBase.

1. Pasang dependensi di direktori akar repositori, masuk ke templat bawaan, lalu buat konfigurasinya. Di sini digunakan SQLite sebagai contoh:

   ```bash
   pnpm install
   cd packages/templates/app-template-default
   pnpm nocobase config init --dialect sqlite
   ```

2. Daftarkan plugin sinkronisasi pengguna, lalu salin contoh ke dalam aplikasi:

   ```bash
   pnpm nocobase plugin register user-sync --workspace-root ../../.. --app app-template-default
   cp -R ../../plugins/app-plugin-user-sync/examples/hr server/hr-example
   ```

3. Tambahkan contoh di `server/app.ts`, lalu jalankan aplikasi dengan `pnpm dev`:

   ```ts
   import { addHrExample } from './hr-example/index.js';

   // Di dalam createApp():
   app.addRuntimeContributions(runtime);
   addHrExample(app);
   ```

4. Masuk sebagai administrator, buka **System settings › User sync**, klik **Add source**, lalu pilih jenis sumber **HR system**.
5. Isi **API URL** dengan alamat `Local:` yang ditampilkan saat aplikasi dimulai ditambah `/api/userSyncExample`, misalnya `http://127.0.0.1:13000/main/api/userSyncExample`. Isi **API key** dengan `demo-hr-key`.
6. Klik **Test connection**, lalu **Save and start sync**, dan klik **Confirm and write** di pratinjau.

![Menambahkan sumber sistem HR: isi URL dan kunci API, uji koneksi berhasil (tangkapan layar menampilkan antarmuka berbahasa Mandarin)](/assets/develop/plugins/user-sync-hr-source-zh.webp)

**Selesai jika**: di aplikasi kosong, pratinjau menampilkan 4 departemen dan 7 pengguna yang akan dibuat. Setelah ditulis, sinkronisasi ulang menampilkan "Everything is up to date".

Data contoh mencakup karyawan tanpa email, dengan email bersama, dengan nama pengguna yang tidak sesuai aturan, dan yang sudah keluar. Bandingkan dengan catatan di pratinjau untuk melihat cara setiap kasus ditangani. Langkah-langkah di atas mengubah `package.json` templat, berkas pendaftaran plugin, `server/app.ts`, dan berkas kunci. Kembalikan semuanya dan hapus `server/hr-example` sebelum melakukan commit kode.

## Membuat plugin sumber

Buat dahulu plugin dengan mengikuti [Menulis plugin pertama Anda](../start/first-plugin.md). Tambahkan `@nocobase/app-plugin-user-sync` ke `peerDependencies`, lalu daftarkan plugin sinkronisasi pengguna dan plugin Anda di aplikasi.

Plugin sumber biasanya hanya memerlukan dua berkas server: jenis sumber dan Provider yang mendaftarkannya.

### Mendeklarasikan jenis sumber

Kode berikut mengubah data API HR ke format yang diperlukan sinkronisasi pengguna:

```ts
// server/hr-source.ts
import {
  UserSyncSourceError,
  type UserSyncSettings,
  type UserSyncSourceType,
  type UserSyncText,
} from '@nocobase/app-plugin-user-sync/server';

const text = (key: string, defaultValue: string): UserSyncText => ({
  ns: '@acme/app-plugin-hr-sync', // nama paket plugin
  key,
  defaultValue,
});

interface HrData {
  departments: { id: string; name: string; parentId: string | null }[];
  employees: {
    id: string;
    account: string;
    name: string;
    email?: string;
    departmentId?: string;
    active?: boolean;
  }[];
}

async function request(
  { baseUrl, apiKey }: UserSyncSettings,
  signal: AbortSignal,
): Promise<HrData> {
  const response = await fetch(
    `${String(baseUrl).replace(/\/+$/u, '')}/organization`,
    { headers: { authorization: `Bearer ${String(apiKey)}` }, signal },
  ).catch(() => {
    throw new UserSyncSourceError(
      'UNREACHABLE',
      text('unreachable', 'The HR system cannot be reached.'),
    );
  });
  if (response.status === 401 || response.status === 403)
    throw new UserSyncSourceError(
      'ACCESS_DENIED',
      text('denied', 'The HR system refused the API key.'),
    );
  if (!response.ok) throw new UserSyncSourceError('UNREACHABLE');
  const data = (await response.json().catch(() => undefined)) as
    Partial<HrData> | undefined;
  if (!Array.isArray(data?.departments) || !Array.isArray(data.employees))
    throw new UserSyncSourceError('INVALID_DATA');
  return data as HrData;
}

export const hrSource: UserSyncSourceType = {
  type: 'hr',
  label: text('title', 'HR system'),
  connectionFields: [
    {
      path: 'baseUrl',
      type: 'string',
      label: text('baseUrl', 'API URL'),
      required: true,
      validate: (value) =>
        URL.canParse(String(value)) && /^https?:/iu.test(String(value))
          ? null
          : text('invalidUrl', 'Enter a full http or https address.'),
    },
    {
      path: 'apiKey',
      type: 'string',
      label: text('apiKey', 'API key'),
      required: true,
      secret: true,
    },
  ],
  optionFields: [],
  async test(connection, signal) {
    await request(connection, signal);
  },
  async read(connection, { includeUsers, includeDepartments, signal }) {
    const { departments, employees } = await request(connection, signal);
    return {
      ...(includeDepartments ? { departments } : {}),
      ...(includeUsers
        ? {
            users: employees.map((employee) => ({
              id: employee.id,
              username: employee.account,
              name: employee.name,
              email: employee.email,
              disabled: employee.active === false,
              ...(includeDepartments
                ? {
                    departments: employee.departmentId
                      ? [{ id: employee.departmentId }]
                      : [],
                    primaryDepartmentId: employee.departmentId,
                  }
                : {}),
            })),
          }
        : {}),
      issues: [],
    };
  },
};
```

- `type` hanya boleh berisi huruf kecil, angka, dan tanda hubung, diawali huruf, dan paling panjang 64 karakter. Jangan mengubahnya setelah ada sumber yang memakainya. Jika diubah, sumber tersebut akan menampilkan "The sync source plugin is not enabled".
- Terjemahan untuk `text()` diletakkan di berkas bahasa **server** milik plugin. Lihat [Ekstensi internasionalisasi](i18n.md).
- `test()` dipakai oleh **Test connection**. Lemparkan `UserSyncSourceError` jika gagal.

### Mendaftarkan sumber

Daftarkan di `boot()` pada Provider server dan hapus di `shutdown()`:

```ts
// server/provider.ts
import { userSyncSourceTypesToken } from '@nocobase/app-plugin-user-sync/server';
import type { AppPluginApplication } from '@nocobase/app-server/plugins';
import { ServiceProvider } from '@nocobase/service-provider';

import { hrSource } from './hr-source.js';

export class HrSyncProvider extends ServiceProvider<AppPluginApplication> {
  public readonly name: string = '@acme/app-plugin-hr-sync';
  private release?: () => void;

  public override boot(): Promise<void> {
    this.release = this.app.container
      .resolve(userSyncSourceTypesToken)
      .register(hrSource);
    return Promise.resolve();
  }

  public override shutdown(): Promise<void> {
    this.release?.();
    return Promise.resolve();
  }
}
```

Tambahkan `HrSyncProvider` ke `serviceProviders` pada `defineServerPlugin()`. Lihat [Ekstensi Server](server.md). Setelah aplikasi dimulai ulang, "HR system" muncul di antara jenis sumber pada **Add source**.

## Pengaturan

Formulir pengaturan dibuat otomatis dari deklarasi bidang. `connectionFields` menjelaskan cara terhubung, dan `optionFields` menjelaskan apa yang disinkronkan. Sediakan setidaknya salah satu dari `connectionFields` dan `authenticator`.

Sinkronisasi pengguna menyimpan sumber di `userSyncSources` dan mengenkripsi `connection` serta `options` bersama-sama. Pengaturan tetap tersimpan saat plugin dinonaktifkan. Tidak perlu mendaftarkannya dalam konfigurasi aplikasi.

### Pengaturan koneksi dan rahasia

- Tandai semua kata sandi, token, dan kunci dengan `secret: true`. Nilainya dienkripsi saat disimpan dan tidak pernah dikirim kembali ke halaman. `test()` dan `read()` menerima nilai yang sudah didekripsi.
- Simpan alamat server sebagai satu URL lengkap dengan protokolnya, misalnya `https://hr.example.com/api`. Jangan memisahkannya menjadi host dan port, dan periksa di `validate`. Sinkronisasi pengguna memakai URL untuk mengetahui apakah server berganti, lalu meminta semua rahasia dimasukkan ulang. Jika alamat tidak dapat dikenali, rahasia yang tersimpan berisiko terkirim ke server lain.
- Cantumkan bidang koneksi yang menentukan ID eksternal di `identityFields`. Bidang ini tidak dapat diubah lagi setelah data ditulis.

### Opsi sinkronisasi

`optionFields` cocok untuk pengaturan seperti cakupan dan filter. Baca nilainya dari `context.options` di `read()`:

```ts
optionFields: [
  {
    path: 'employeeType',
    type: 'string',
    label: text('employeeType', 'Employee type'),
    onlyFor: 'users',
  },
],
```

`onlyFor` dapat berisi `'users'` atau `'departments'`. Jika isi tersebut tidak disinkronkan, bidang tidak ditampilkan dan tidak diperiksa. Nilai bawaan disediakan oleh `defaultOptions()`. Fungsi ini berjalan saat formulir diisi dan tidak boleh terhubung ke sistem eksternal.

Jika data sistem eksternal mungkin melebihi batas 10.000 pengguna dan 2.500 departemen per sinkronisasi, sediakan opsi untuk mempersempit cakupan agar administrator dapat membaginya menjadi beberapa sumber.

### Menautkan metode masuk

Sediakan `authenticator` hanya jika pengguna juga masuk melalui sistem ini:

- `type`: jenis metode masuk, misalnya `ldap`.
- `toConnection(entry)`: mengubah pengaturan metode masuk menjadi pengaturan koneksi. Lemparkan `CONFIG_INVALID` jika pengaturan yang diperlukan tidak ada. Fungsi ini berjalan saat formulir diisi dan tidak boleh terhubung ke sistem eksternal.
- `accountPolicy(entry)`: opsional. Mengembalikan apakah nama dan email diperbarui, serta set izin untuk akun baru.

`id` pengguna yang dikembalikan sinkronisasi harus persis sama dengan ID akun eksternal yang disimpan saat masuk. Buat keduanya dengan kode yang sama. Jika tidak, pengguna yang disinkronkan akan mendapat akun lain saat masuk. Untuk implementasi lengkap, lihat [sumber LDAP](https://github.com/nocobase/nocobase/tree/9fe0d7d5a8ae8569c3a360ef163f09f36e359456/packages/plugins/app-plugin-auth-ldap/server/user-sync).

### Formulir koneksi khusus

Jika formulir otomatis tidak memadai, daftarkan formulir Anda sendiri di `boot()` pada Provider klien dan hapus di `shutdown()`:

```ts
import { clientUserSyncSourceTypesToken } from '@nocobase/app-plugin-user-sync/client';

this.release = this.app.container
  .resolve(clientUserSyncSourceTypesToken)
  .register({
    type: 'hr',
    connectionForm: () => import('./connection-form.js'),
  });
```

Komponen diekspor sebagai default dan menerima `UserSyncConnectionFormProps`:

| Properti | Kegunaan |
| --- | --- |
| `value`, `onChange`, `disabled` | Nilai saat ini, callback perubahan, dan status nonaktif |
| `fields` | `connectionFields` yang sudah diterjemahkan |
| `savedSecrets` | Bidang yang rahasianya sudah tersimpan. Nilainya kosong, dan membiarkannya kosong berarti tidak mengubahnya |
| `problems` | Kesalahan setiap bidang. Formulir harus menampilkannya di samping bidang dan menetapkan `aria-invalid` |
| `lockedFields` | Bidang yang tidak dapat diubah lagi beserta alasannya |

## Mengembalikan data

`read()` harus mengembalikan semua data atau melemparkan kesalahan. Jika API memakai halaman, baca semua halaman sebelum mengembalikan hasil dan teruskan `signal` ke setiap permintaan. Jika hanya sebagian yang dikembalikan, orang lainnya akan keliru dilaporkan sebagai "Not found in the source".

Kembalikan `users` hanya jika `includeUsers` bernilai benar, dan `departments` hanya jika `includeDepartments` bernilai benar. Jika data tidak memenuhi aturan berikut, seluruh sinkronisasi berhenti dengan `INVALID_DATA`.

### Pengguna

| Bidang | Persyaratan |
| --- | --- |
| `id` | Wajib. Pengenal unik yang tidak berubah di sistem eksternal, paling panjang 320 karakter. Jangan memakai nama, email, atau nama akun |
| `username`, `email`, `name` | Jangan dikembalikan jika tidak ada. Jangan mengganti nama yang kosong dengan nama pengguna, karena nama memengaruhi penautan otomatis ke akun yang ada |
| `disabled` | Kembalikan `true` untuk orang yang sudah keluar atau nonaktif. Jangan sekadar menghilangkannya |
| `departments` | Wajib saat menyinkronkan departemen. Kembalikan array kosong jika tidak ada. Setiap `id` harus terdapat di antara departemen pada sinkronisasi ini |
| `primaryDepartmentId` | Wajib jika pengguna memiliki departemen, dan harus salah satu dari `departments` |
| `path` | Opsional, hanya untuk pemecahan masalah |

`isLeader` di `departments` saat ini tidak dipakai. Kepala departemen tetap diatur di pengelolaan departemen aplikasi.

### Departemen

| Bidang | Persyaratan |
| --- | --- |
| `id` | Wajib, aturannya sama dengan pengguna |
| `name` | Kembalikan nama aslinya. `/` otomatis diubah menjadi `／`. Departemen yang namanya melebihi 100 karakter atau sama dengan yang lain pada tingkat yang sama dicantumkan sebagai kesalahan, dan departemen itu beserta bawahannya tidak ditulis |
| `parentId` | `null` untuk departemen tingkat teratas. Yang lain menunjuk ke departemen yang dikembalikan pada sinkronisasi ini dan tidak boleh membentuk lingkaran |
| `path` | Opsional, hanya untuk pemecahan masalah |

### Entri yang tidak dapat dibaca

Jika entri tertentu tidak dapat dibaca, masukkan ke `issues` dan kembalikan data lainnya seperti biasa:

```ts
issues: [{ item: 'Litbang / Wang Fang', code: 'UNREADABLE' }];
```

Gunakan `MISSING_ID` jika ID eksternal tidak ada dan `UNREADABLE` untuk kasus lain. Pratinjau mencantumkan entri ini, dan sinkronisasi itu tidak melaporkan pengguna atau departemen mana pun sebagai "Not found in the source".

## Menangani kesalahan

Lemparkan `UserSyncSourceError(code, text)` saat koneksi atau pembacaan gagal. `text` ditampilkan apa adanya kepada administrator, paling panjang 500 karakter. Jelaskan apa yang perlu diperiksa, dan jangan menyertakan rahasia atau respons mentah. Jika tidak diisi, penjelasan bawaan kode tersebut yang ditampilkan.

| Kode | Kapan digunakan |
| --- | --- |
| `CONFIG_INVALID` | Pengaturan tidak lengkap atau tidak dapat dipakai |
| `UNREACHABLE` | Tidak dapat terhubung, atau sistem eksternal mengembalikan kesalahan |
| `ACCESS_DENIED` | Kredensial salah atau izin tidak cukup |
| `INCOMPLETE` | Pembacaan terputus, habis waktu, atau mencapai batas |
| `INVALID_DATA` | Format salah, atau data tidak memenuhi aturan |

Pengecualian lain ditulis ke log server, dan administrator hanya melihat "The connection failed. See the service log."

## Menguji dan memeriksa

Pengujian otomatis dapat menjalankan server HTTP lokal sebagai pengganti sistem eksternal. Lihat [pengujian contoh HR](https://github.com/nocobase/nocobase/blob/914da4ef1a5e417119059f67aee44e7455bd9e41/packages/plugins/app-plugin-user-sync/tests/server/hr-example.test.ts). Cakup setidaknya:

- kunci yang benar dan salah, server yang tidak dapat dijangkau, dan format respons yang salah;
- sinkronisasi pengguna saja dan departemen saja;
- semua halaman terbaca, dan kesalahan dilemparkan jika gagal di tengah jalan;
- permintaan berhenti setelah `signal` dibatalkan.

Lalu periksa di aplikasi:

1. Kunci yang salah menampilkan pesan Anda, dan kunci yang benar menampilkan "Connection succeeded".
2. Saat sumber tersimpan dibuka kembali, rahasia kosong dan ditandai sudah diatur. Setelah alamat diganti ke server lain, penyimpanan maupun pengujian meminta rahasia lagi.
3. Pengguna, departemen, dan departemen utama di pratinjau sesuai dengan sistem eksternal, dan tidak ada data yang ditulis sebelum konfirmasi.
4. Sinkronisasi ulang tepat setelah penulisan menampilkan "Everything is up to date".
5. Setelah nama diubah atau departemen dipindahkan di sistem eksternal, sinkronisasi berikutnya memperbarui akun dan departemen semula tanpa membuat duplikat.
