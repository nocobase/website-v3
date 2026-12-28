---
title: Autentikasi
metaDescription: "Integrasikan penjaga autentikasi rute empat tingkat, auth.authenticators deklaratif dengan muat ulang langsung (termasuk autentikasi dua faktor bawaan), kunci API dan akun layanan, manajemen pengguna serta pemilih cakupan pengguna, plus LDAP, kode verifikasi, dan SSO platform Enterprise di NocoBase 3."
---

Templat default NocoBase 3 membagi autentikasi, kunci API, dan manajemen anggota ke dalam tiga plugin inti yang sudah terpasang dan aktif untuk menjawab "siapa yang mengirim permintaan" serta "kredensial apa yang mereka gunakan". Setelah masuk, akses halaman, aksi, dan batasan data tingkat baris ditangani oleh [Otorisasi](authorization.md).

> [!TIP]
> Untuk alur kerja UI administrator dalam mengonfigurasi metode autentikasi dan mengelola anggota, lihat [Autentikasi](../../../manual/foundation/authentication.md) dan [Pengguna](../../../manual/foundation/users.md). Untuk membaca sesi, memanggil hook aksi masuk, dan mengonfigurasi penjaga rute klien di frontend, lihat [Autentikasi dan otorisasi](../client/auth.md).

## Plugin inti dan batas tanggung jawab

| Plugin terpasang bawaan | Tanggung jawab plugin | Tanggung jawab aplikasi |
| --- | --- | --- |
| `@nocobase/app-plugin-authentication` | Runtime Better Auth; migrasi `user`, `session`, `account`, `verification`, `deviceCode`, dan `twoFactor`; `/api/auth/*` dan `/api/authentication/*`; halaman yang dapat di-eject `/settings/authentication` dan `/me/security`; hook sesi dan masuk klien | `server/config/auth.ts`, `client/config/auth.ts`, halaman tamu (`/login`, `/register`, `/forgot-password`, `/reset-password`, `/device`), `secrets.keys`, dan migrasi untuk plugin Better Auth tambahan |
| `@nocobase/app-plugin-api-keys` | Migrasi tabel `apikey`, endpoint kunci API pribadi dan sistem, `/settings/api-keys` dan panel kunci pribadi, `requireSignInSession()`, serta token layanan kunci | `server/config/api-keys.ts`, penyetelan kebijakan kedaluwarsa dan penonaktifan saat tidak aktif, serta pembersihan kunci terkait saat menghapus pengguna secara fisik |
| `@nocobase/app-plugin-users` | `/api/users/*`, `/api/users/invitations/*`, `/api/users/me/preferences/*`, `/api/users/scopes/*`, halaman yang dapat di-eject `/settings/users` dan `/invite/:token`, serta cakupan peran `app` default | `server/config/users.ts`, `UserRoleScope` kustom (termasuk pembersihan penghapusan), tabel profil bisnis yang ditautkan dengan `userId`, dan akun demo |

## Melindungi rute dan membaca sesi

### Penjaga autentikasi empat tingkat

Memasang rute di bawah `/api` tidak mengautentikasi permintaan secara otomatis, dan penjaga rute frontend hanya ditujukan untuk UX navigasi. Setiap endpoint server yang terproteksi wajib memasang tingkat middleware autentikasi yang sesuai secara eksplisit:

| Kombinasi penjaga | Jenis kredensial yang diizinkan | Kode status penolakan dan skenario penggunaan |
| --- | --- | --- |
| `auth.required({ scopedKeys: true })` | Cookie browser, CLI Bearer, kunci API bercakupan/sistem yang sah, `runToken` Agent | API bisnis standar; menghilangkan `scopedKeys` mengembalikan `403 SCOPED_KEY_FORBIDDEN` |
| `auth.required()` | Cookie browser, CLI Bearer, kunci pribadi tanpa cakupan (hanya jika `allowSameAsMe` diaktifkan) | Menolak semua kunci bercakupan, semua kunci akun layanan, dan `runToken` Agent (`403 SCOPED_KEY_FORBIDDEN`) |
| `auth.required()` + `requireSignInSession()` (`@nocobase/app-plugin-api-keys/server`) | Cookie browser, CLI Bearer | Menolak semua kunci API (termasuk kunci pribadi tanpa cakupan, mengembalikan `403 API_KEY_SESSION_FORBIDDEN`); cocok untuk endpoint preferensi pribadi dan pengaturan keamanan |
| `auth.required()` + `requireBrowserSession(auth)` (`@nocobase/app-plugin-authentication/server/route-kit`) | Hanya sesi cookie browser | Menolak kunci API, token Bearer, dan kredensial terbitan (`403 AUTHENTICATION_BROWSER_SESSION_REQUIRED`); cocok untuk langkah protokol browser interaktif |

Ketika suatu endpoint dibuka untuk kunci bercakupan atau CLI melalui `auth.required({ scopedKeys: true })`, pasangkan dengan `authz.guard(...)` lalu deklarasikan `security: credentialRouteSecurity` dan `cliRoute({ action })` di `describeRoute()` (deklarasi skema kredensial yang hilang mengembalikan `403 CREDENTIAL_NOT_ACCEPTED`):

```ts
// server/routes/orders.ts
import type { Application } from '@nocobase/app-server/application';
import {
  authenticationToken,
  credentialRouteSecurity,
  type AuthEnv,
} from '@nocobase/app-plugin-authentication/server';
import {
  authorizationToken,
  type AuthorizationEnv,
} from '@nocobase/app-plugin-authorization/server';
import {
  apiErrorResponses,
  cliRoute,
  defineApiRoutes,
  describeRoute,
  listResponse,
} from '@nocobase/app-server/router';
import { actionAccess } from '@nocobase/authorization/core';
import { Hono } from 'hono';
import { z } from 'zod';

const ORDERS_VIEW = actionAccess('orders', 'view');

const OrderSummarySchema = z.object({
  id: z.string(),
  viewerId: z.string(),
});

export const orderRoutes = defineApiRoutes<Application>((app) => {
  const auth = app.container.resolve(authenticationToken);
  const authz = app.container.resolve(authorizationToken);
  const router = new Hono<AuthEnv & AuthorizationEnv>();

  router.get(
    '/orders',
    auth.required({ scopedKeys: true }),
    authz.guard(ORDERS_VIEW),
    describeRoute({
      tags: ['Orders'],
      operationId: 'listOrders',
      summary: 'Daftar pesanan',
      security: credentialRouteSecurity,
      ...cliRoute({ action: 'orders/view' }),
      responses: {
        200: listResponse(OrderSummarySchema),
        ...apiErrorResponses,
      },
    }),
    async (c) => {
      const { user } = c.get('auth')!;
      return c.json({
        data: [{ id: 'ord_001', viewerId: user.id }],
        meta: { page: 1, pageSize: 20, total: 1 },
      });
    },
  );

  return router;
});
```

### Batas keamanan runtime dan operasi server tepercaya

Perhatikan dua aturan runtime saat menulis rute terkait autentikasi atau tugas latar belakang:

- **Validasi CSRF penulisan cookie**: Baik `auth.required()` maupun `auth.optional()` menegakkan validasi `Origin` pada setiap metode HTTP tidak aman yang membawa cookie (bahkan sebelum mengevaluasi `skip`), mengembalikan `403 INVALID_CSRF_ORIGIN` saat tidak cocok.
- **Status akun langsung dan pemeriksaan aksi dinamis**: `Auth.getSession()` selalu melewati cache cookie dan memeriksa `disabledAt` / `deletedAt` secara langsung; begitu suatu akun dinonaktifkan, sesi HTTP, kunci API, dan koneksi realtime langsung dibatalkan. Untuk memeriksa kredensial terbitan terhadap suatu aksi dinamis, panggil `credentialHolds(auth, action)`.

`@nocobase/app-plugin-authentication/server` juga mengekspor entrypoint server tepercaya berikut:

- `userAdministrationServiceToken`: Operasi siklus hidup akun tingkat rendah (`create`, `disable`, `enable`, `resetPassword`, `revokeSessions`, `remove`, `findPeopleByIds`).
- `beforeUserRemovalToken`: Mendaftarkan hook pembersihan yang dijalankan di dalam transaksi basis data yang sama sebelum penghapusan pengguna tingkat rendah.
- `signInMethodsToken`: Memungkinkan plugin mendaftarkan baris metode masuk tambahan pada halaman pengaturan autentikasi atau menyembunyikan entri bawaan.
- `Auth.withTransaction(tx, work)`, `Auth.pluginApi(pluginId)`, dan `Auth.signInUser(...)`: Menjalankan operasi akun bertipe kuat atau masuk tepercaya di dalam transaksi yang dikelola pemanggil.

Status sesi frontend, pemeriksaan kapabilitas pendaftaran dan reset kata sandi, serta hook aksi masuk headless berada di bawah `@nocobase/app-plugin-authentication/client` dan `@nocobase/app-plugin-authentication/client/actions`; lihat [Autentikasi dan otorisasi](../client/auth.md) untuk penggunaan dan jebakan umum.

## Mengonfigurasi metode autentikasi dan batas keamanan

### `auth.authenticators` deklaratif dan muat ulang langsung

Templat default `server/config/auth.ts` menggunakan `defineAuthConfig()` untuk mendeklarasikan `defaults.authenticators` sebagai data biasa, sedangkan `client/config/auth.ts` tetap berupa objek kosong `defineAppConfig((_runtime) => ({}))` karena plugin mendaftarkan kapabilitas autentikator klien secara otomatis tanpa perlu memelihara array `plugins` secara manual:

```ts
// server/config/auth.ts
import type { AppConfigFactory } from '@nocobase/app-server/config';
import {
  defineAuthConfig,
  type AuthConfig,
} from '@nocobase/app-plugin-authentication/server';

const auth: AppConfigFactory<AuthConfig> = defineAuthConfig({
  fields: {
    'passwordReset.mailer': {
      type: 'string',
      references: 'mailers',
      description: 'Nama mailer aplikasi.',
    },
  },
  defaults: {
    authenticators: {
      username: { type: 'username', enabled: true, displayUsername: false },
      'two-factor': {
        type: 'two-factor',
        enabled: false,
        issuer: 'NocoBase',
        trustDeviceDays: 30,
      },
      'api-key': { type: 'api-key', enabled: true },
      device: {
        type: 'device-authorization',
        enabled: true,
        verificationUri: '/device',
        expiresIn: '10m',
        interval: '5s',
        clientIds: ['nocobase-cli'], // Templat default juga menggabungkan nocobase.cli.auth.clientId dari package.json
      },
      bearer: { type: 'bearer', enabled: true },
    },
    emailAndPassword: { enabled: true, autoSignIn: true },
    session: { storeSessionInDatabase: true },
    account: { encryptOAuthTokens: true },
  },
});

export default auth;
```

Perilaku inti autentikator deklaratif:

- **Tipe bawaan dan muat ulang langsung**: Dukungan bawaan mencakup `username`, `two-factor` (autentikasi dua faktor TOTP, hadir dengan migrasi tabel `twoFactor`, nonaktif secara default, dapat diaktifkan di **System settings › Authentication**), `device-authorization` (untuk masuk CLI melalui `/device`, aktif secara default beserta migrasinya), `bearer`, `social` (`github`, `google`, `microsoft`, `apple`, `gitlab`, `discord`, `slack`, `wechat`, `line`), `oidc`, dan `api-key` yang didaftarkan oleh `@nocobase/app-plugin-api-keys`. Menyunting `auth.authenticators.*` di `config.yml`, variabel lingkungan, atau **System settings › Authentication** memicu `Auth.reconfigure()` secara langsung tanpa restart.
- **Prioritas dan isolasi kesalahan**: `auth.plugins` dan `auth.socialProviders` tingkat kode selalu lebih diprioritaskan daripada entri deklaratif dengan ID yang sama. Jika satu autentikator deklaratif memiliki konfigurasi yang tidak valid, entri yang bermasalah tersebut diisolasi dan dilewati tanpa mengganggu login kata sandi.
- **Penautan akun terkelola**: Autentikator sosial dan OIDC terkelola tidak pernah menggabungkan akun yang sudah ada secara otomatis hanya berdasarkan email saat masuk; penautan hanya dibuat ketika pengguna yang sudah masuk menghubungkan akunnya secara eksplisit di `/me/security`.

### Konfigurasi deployment utama dan caching sesi multi-instans

| Path konfigurasi / variabel lingkungan | Kegunaan dan hal yang perlu diperhatikan |
| --- | --- |
| `secrets.keys` / `SECRETS_KEYS` | Rangkaian kunci persisten yang digunakan Better Auth untuk menurunkan kunci penandatanganan berversi (`auth.secret` hanyalah fallback lama); selalu simpan secara persisten di produksi agar restart tidak membatalkan seluruh sesi |
| `app.publicOrigin` / `APP_PUBLIC_ORIGIN` | Origin publik lengkap (skema dan port, **tanpa base path**), digunakan untuk tautan reset kata sandi, callback OAuth, dan validasi Origin |
| `auth.emailAndPassword.enabled` / `disableSignUp` | Mengontrol login email/kata sandi dan apakah pendaftaran mandiri dinonaktifkan (setel `disableSignUp` ke `true` untuk aplikasi khusus undangan) |
| `auth.passwordReset.enabled` / `mailer` / `template` | Mengaktifkan reset kata sandi otomatis, memilih nama mailer aplikasi bersama (merujuk bagian `mailers`), dan menyetel templat; callback pengiriman kustom ditempatkan pada `auth.emailAndPassword.sendResetPassword` |
| `users.initialAdmin` | Akun administrator awal yang dikonfigurasi sebelum Seed pertama; wajib dikonfigurasi secara eksplisit di produksi tanpa kata sandi placeholder |

Pada deployment multi-instans, setiap kali [Cache](cache.md) dikonfigurasi dengan driver bersama (seperti Redis Enterprise dengan `caching.describe().sharing === 'shared'`), `AuthenticationProvider` otomatis memasang `secondaryStorage` ke Better Auth, dan awalan cookie otomatis diisolasi berdasarkan nama aplikasi, base path, dan port. Jangan pernah memasang plugin `openAPI()` milik Better Auth di server, karena plugin tersebut mengekspos `/api/auth/reference` tanpa autentikasi.

### Memperluas dengan autentikator kustom dan plugin Better Auth asli

- **Disarankan: daftarkan tipe autentikator deklaratif kustom**: Plugin mendeklarasikan varian konfigurasi melalui `defineAuthenticatorVariant()` (dari `@nocobase/app-plugin-authentication/server`), mendaftarkan builder server di `boot()` dengan `authenticatorTypesToken.register(...)`, dan mendaftarkan adaptor klien melalui `clientAuthenticatorTypesToken` agar terintegrasi mulus dengan muat ulang langsung dan halaman pengaturan autentikasi.
- **Mengintegrasikan plugin Better Auth asli yang belum bawaan**: Ketika mengaktifkan plugin resmi Better Auth yang belum tersedia sebagai tipe deklaratif bawaan (seperti `passkey()`), konfigurasikan secara berpasangan di `server/config/auth.ts` (`auth.plugins`) dan `client/config/auth.ts`, lalu tulis migrasi tabel atau kolom secara eksplisit di `database/main/migrations/`. Jangan pernah memodifikasi migrasi milik plugin atau membiarkan Better Auth mengubah tabel secara otomatis (autentikasi dua faktor sudah bawaan sebagai `type: 'two-factor'`, sehingga Anda tidak perlu lagi merangkai `twoFactor()` secara manual maupun menulis migrasinya).

## Kunci API dan akun layanan

### Kunci pribadi dan akun layanan

`@nocobase/app-plugin-api-keys` membedakan dua kelas kunci dan dua jenis akun:

- **Kunci pribadi bercakupan**: Diterbitkan oleh pengguna manusia di `/me/security` atau halaman kunci API dan dikirim melalui header `x-api-key`; akses efektifnya merupakan irisan antara peran pengguna saat ini dan cakupan yang dipilih pada kunci tersebut.
- **Kunci API sistem dan akun layanan (`user.kind === 'service'`)**: Dibangun untuk integrasi server-ke-server dan skrip otomatisasi, diidentifikasi dengan `isServiceAccount(user)`. Akun layanan tidak dapat masuk secara interaktif (percobaan masuk mengembalikan `403 SERVICE_ACCOUNT_NO_LOGIN`), tidak memiliki kata sandi maupun tautan OAuth, diautentikasi semata-mata melalui kunci API sistem, dan hanya mendukung cakupan data seluruh tabel atau daftar objek eksplisit.

### Konfigurasi kebijakan, catatan keamanan, dan pembersihan

Templat default `server/config/api-keys.ts` memanggil `defineApiKeysConfig()` (dari `@nocobase/app-plugin-api-keys/config`). Aturan yang mendukung muat ulang langsung meliputi:

| Pengaturan | Default | Deskripsi |
| --- | --- | --- |
| `apiKeys.allowSameAsMe` | `false` | Apakah mengizinkan penerbitan kunci pribadi tanpa cakupan dengan "izin sama seperti saya" (pertahankan `false` di produksi) |
| `apiKeys.personalMaxDays` | `0` (tak terbatas) | Masa berlaku maksimum kunci pribadi (`1..365` hari; `0` maupun `null` pada konfigurasi berarti tak terbatas, ditampilkan sebagai `null` di API dan UI) |
| `apiKeys.personalDefaultDays` | `90` | Masa berlaku default saat membuat kunci pribadi (tidak boleh melebihi `personalMaxDays`) |
| `apiKeys.idleDisableDays` | `0` (nonaktif) | Jumlah hari tidak aktif sebelum penonaktifan otomatis (`8..365` hari; `0` atau `null` menonaktifkan aturan) |

Perubahan pada sakelar rute seperti `systemApiKeyRoutes`, `keyAdministrationRoutes`, dan `inboxChannel` memerlukan restart.

> [!WARNING]
> **Jangan sembarangan mengaktifkan `allowSameAsMe: true`**: Kunci API diautentikasi melalui `x-api-key`, sedangkan sesi CLI `/device` menggunakan `Authorization: Bearer`. Jika kunci pribadi tanpa cakupan diaktifkan, kunci semacam itu dapat memanggil `GET /api/auth/list-sessions` untuk membaca token sesi mentah dan menaikkan hak aksesnya menjadi sesi masuk penuh via `Authorization: Bearer`.

Kode server dapat meresolusi `scopedApiKeysToken`, `systemApiKeysToken`, `memberApiKeysToken`, dan `idleApiKeysToken` dari `@nocobase/app-plugin-api-keys/server`. Menonaktifkan pengguna langsung membatalkan kunci API miliknya melalui pemeriksaan status langsung; saat menghapus pengguna secara fisik melalui `userAdministrationService.remove()` tingkat rendah, panggil `removeUserApiKeys(connection, userId, configIds)` di dalam `beforeUserRemovalToken` untuk ikut membersihkan rekaman kunci.

## Manajemen pengguna, undangan, dan cakupan pengguna

### Pemeliharaan akun, undangan, dan batasan

`@nocobase/app-plugin-users` didaftarkan setelah Authentication, Authorization, dan API Keys di `server/plugins.ts` serta `client/plugins.ts`, menyediakan halaman yang dapat di-eject `/settings/users`, `/settings/users/create`, `/settings/users/:userId/edit`, dan halaman publik `/invite/:token`.

| Kapabilitas | Rute HTTP dan syarat akses | Entrypoint server |
| --- | --- | --- |
| Direktori dan pemeliharaan akun | `/api/users/*` (memerlukan autentikasi dan izin sumber daya `users` yang sesuai; `Idempotency-Key` **wajib** saat menulis) | `userManagementServiceToken` (`@nocobase/app-plugin-users/server/tokens`) |
| Penyimpanan profil dan peran atomik | `PATCH /api/users/:userId` (`Idempotency-Key` wajib) | Memperbarui profil dan peran multi-cakupan dalam satu transaksi |
| Pembuatan, pengiriman ulang, dan pencabutan undangan | `POST /api/users/invitations`, `POST /api/users/invitations/:invitationId/resend`, `DELETE /api/users/invitations/:invitationId` | `UserManagementService.invite(...)`, `defineUsersConfig()` (`invitations.mailer`) |
| Pencarian dan penerimaan undangan | `POST /api/users/invitations/lookup` (publik), `POST /api/users/invitations/accept` (`auth.optional()`) | Menggabungkan pengguna baru atau lama melalui token undangan dan menetapkan peran |
| Cakupan peran kustom | `GET /api/users/options`, `PUT /api/users/:userId/roleScopes/:scope` | `userRoleScopeRegistryToken` (`assertCanAdminister`, `assertCanDelete`, `onDelete`) |
| Event status akun | Notifikasi pasca-commit best-effort | `userAccountEventsToken.subscribe(listener)` dengan tipe event `'disabled' \| 'enabled' \| 'deleted'` |
| Preferensi pribadi | `/api/users/me/preferences/*` (`auth.required()` + `requireSignInSession()`, tidak memerlukan izin `users`) | `userPreferencesServiceToken`, `resolveUserLocale(...)` |

Tiga batasan utama dalam praktik:

- **`Idempotency-Key` wajib**: Ketika `repositoryIdempotencyToken` aktif pada templat default, endpoint penulisan pengguna standar (buat, sunting, hapus, nonaktifkan, aktifkan, ganti peran, reset kata sandi, cabut sesi) menolak permintaan tanpa `Idempotency-Key` dengan `400 OPERATION_KEY_REQUIRED`. Endpoint undangan dan preferensi pribadi tidak mewajibkan header ini.
- **Prasyarat penghapusan akun**: Cakupan peran `app` bawaan hanya mengimplementasikan `assertCanDelete`, bukan `onDelete` untuk pembersihan tabel bisnis. Akibatnya, pemanggilan `DELETE /api/users/:userId?confirm=true` mengembalikan `400 USER_DELETION_NOT_CONFIGURED` sampai cakupan peran aplikasi mengimplementasikan keduanya. Penghapusan oleh admin mempertahankan identitas tombstone yang dinonaktifkan untuk menjaga kunci asing bisnis, dan email serta nama pengguna asli tidak dapat dipakai ulang.
- **Pengiriman ulang undangan dan pengembalian tautan**: Email undangan memprioritaskan `mailers` aplikasi bersama; saat memanggil `resend`, hanya pengundang asli yang menerima `inviteUrl` yang dapat dibagikan, dan hanya jika `invitation.data` kosong.

> [!IMPORTANT]
> **Jangan pernah mengubah skema tabel milik plugin autentikasi secara langsung**: Kapan pun logika bisnis Anda memerlukan atribut anggota tambahan (seperti ID karyawan, jabatan, atau preferensi persetujuan), buatlah tabel bisnis terpisah yang ditautkan melalui `userId`. Untuk mengkustomisasi halaman manajemen anggota atau perilaku endpoint, lakukan eject pada unit terkait melalui [Kustomisasi kode sumber](../../plugins/delivery/source-customization.md).

### Menginisialisasi akun demo pada data contoh

Akun demo dan penetapan peran langsung sebaiknya didaftarkan ke `sampleDataToken` di dalam `boot()` provider server (Seed biasa berjalan di konteks basis data terbatas dan tidak dapat memanggil layanan bisnis penuh):

```ts
// server/providers/demo-users.ts
import type { Application } from '@nocobase/app-server/application';
import { sampleDataToken } from '@nocobase/app-server/sample-data';
import { userManagementServiceToken } from '@nocobase/app-plugin-users/server/tokens';
import { ServiceProvider } from '@nocobase/service-provider';

export class DemoUsersProvider extends ServiceProvider<Application> {
  readonly name = 'demo-users';

  boot(): void {
    const container = this.app.container;

    container.resolve(sampleDataToken).register({
      name: 'sales/demo-users',
      packageName: 'my-app', // Nama paket dari package.json aplikasi
      async run() {
        const users = container.resolve(userManagementServiceToken);
        await users.create({
          name: 'Alice Chen',
          username: 'alice',
          email: 'alice@example.com',
          password: 'demo12345',
          roleScopes: { app: ['sales-engineer'] },
        });
      },
    });
  }
}
```

### Pemilih cakupan pengguna dan preferensi pribadi

Ketika alur kerja bisnis membutuhkan penyetuju, penerima notifikasi, atau aturan kolaborator yang dapat dikonfigurasi, simpan array JSON standar `[{ type, params }]` secara langsung dan gunakan ulang kapabilitas cakupan pengguna:

- **Resolusi dan ekstensi server**: Resolusi `userScopeServiceToken` dari `@nocobase/app-plugin-users/server/tokens`, panggil `resolve()`, `validate()`, atau `explain()` untuk menghitung ID anggota efektif, atau panggil `register()` di plugin organisasi untuk menambahkan tipe kondisi (bawaan: `users` dan `role`):

```ts
import { userScopeServiceToken } from '@nocobase/app-plugin-users/server/tokens';

// Resolusi cakupan pengguna di dalam layanan server atau handler rute
const userIds = await container
  .resolve(userScopeServiceToken)
  .resolve(record.approvers, {
    connection: transaction,
    subjectId: requesterId,
  });
```

- **Preferensi pribadi dan pasangan frontend**: Ketika tugas latar belakang mengirim notifikasi atau email, baca bahasa pilihan penerima melalui `resolveUserLocale(...)` yang diekspor dari `@nocobase/app-plugin-users/server`. Di frontend, gunakan `<UserScopePicker />` dari `@nocobase/app-plugin-users/client` dan `useUserPreference(key, { defaultValue })` dari `@nocobase/app-plugin-users/client/preferences`.

## Ekstensi autentikasi opsional dan Enterprise

### LDAP dan Active Directory

Untuk menghubungkan OpenLDAP atau Active Directory, daftarkan `@nocobase/app-plugin-auth-ldap`, tambahkan `defineLdapConfig()` di `server/config/ldap.ts`, dan ubah `defaults` di `server/config/auth.ts` menjadi fungsi agar Anda dapat menyuntikkan `ldap(runtime)`:

```ts
// server/config/auth.ts
import { defineAuthConfig } from '@nocobase/app-plugin-authentication/server';
import { ldap } from '@nocobase/app-plugin-auth-ldap/server';

export default defineAuthConfig({
  defaults: (runtime) => ({
    authenticators: {
      username: { type: 'username', enabled: true, displayUsername: false },
      'api-key': { type: 'api-key', enabled: true },
      bearer: { type: 'bearer', enabled: true },
    },
    plugins: [ldap(runtime)],
  }),
});
```

- Di klien, teruskan `authentication({ signInMethods: ['ldap'] })` di `client/plugins.ts` serta hubungkan `useLdapSignInMethod()` dan `useLdapLogin()` ke halaman login Anda.
- `ldap://` teks biasa ditolak secara default (gunakan `ldaps://` atau StartTLS kecuali `allowInsecureTransport: true` disetel secara eksplisit). Mengekspos `authLdapServiceToken` (`testConnection`, `onBeforeSignIn`, `onSignIn`) dan mendukung pemetaan DN grup direktori ke set izin saat masuk.

### Kode verifikasi dan verifikasi lanjutan (step-up)

Untuk kode verifikasi SMS, penautan nomor telepon (`userPhones`), dan verifikasi lanjutan (step-up) pada operasi sensitif, daftarkan `@nocobase/app-plugin-verification` setelah plugin autentikasi, kunci API, dan notifikasi:

- Konfigurasikan saluran SMS dan pembatasan laju dengan `defineVerificationConfig(...)` (pasangkan dengan [Cache](cache.md) bersama untuk penghitungan pada deployment multi-instans).
- Resolusi `verificationServiceToken` untuk mendaftarkan skenario bisnis (`registerScene`), memverifikasi kode (`verify`), atau mengonsumsi header `X-Verification-Token` melalui `registerStepUpPurpose` dan `consumeStepUp`.
- Plugin ini menyediakan empat API dan hook klien, tanpa halaman UI lengkap maupun rute masuk SMS / reset kata sandi bawaan; kode verifikasi selalu dikirim via `sendTransient()` dan tidak pernah disimpan ke basis data.

### SSO platform Enterprise dan penyedia identitas

Pada deployment multi-aplikasi Enterprise, aplikasi utama dapat mengaktifkan `@nocobase/app-plugin-identity-provider` (`defineSsoConfig`, `identityAuthPlugins`) sebagai penyedia identitas OIDC internal, sementara aplikasi anak mengaktifkan `@nocobase/app-plugin-platform-sso` (`platformAuthOptions`, `signInMethodsToken.hideProvider`) untuk menerima single sign-on platform secara bersih. Keduanya menangani login platform utama/anak terpadu dan terpisah dari autentikator deklaratif `oidc` generik yang digunakan untuk IdP eksternal.

## Dokumentasi terkait

- [Otorisasi](authorization.md): Deklarasi izin halaman dan aksi, aturan data empat lapis, serta penjaga otorisasi endpoint
- [Rute](routes.md): API kustom, validasi permintaan, `executeIdempotentMutation`, dan kontrak OpenAPI
- [Autentikasi dan otorisasi](../client/auth.md): Hook sesi frontend, aksi masuk headless, dan penjaga rute klien
- [Kustomisasi kode sumber](../../plugins/delivery/source-customization.md): Melakukan eject halaman dan rute autentikasi atau manajemen pengguna untuk kustomisasi kode sumber
- [Token layanan](../../reference/service-tokens.md): Referensi cepat jalur impor untuk token layanan inti dan plugin
- [Autentikasi](../../../manual/foundation/authentication.md) dan [Pengguna](../../../manual/foundation/users.md): Panduan konfigurasi UI dan operasional bagi administrator
