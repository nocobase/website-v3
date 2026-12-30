---
title: Autentikasi dan otorisasi
metaDescription: "Baca state sesi, hook kapabilitas autentikasi, dan aksi headless di klien NocoBase 3, deklarasikan penjaga rute dengan pageAccess dan actionAccess, kendalikan visibilitas UI dengan useCan, serta perluas editor peran dan API key."
---

Autentikasi dan otorisasi klien disediakan oleh `@nocobase/app-plugin-authentication/client` dan `@nocobase/app-plugin-authorization/client`. Penjaga frontend dan kontrol kondisional meningkatkan pengalaman pengguna serta merapikan menu, sementara setiap pembacaan dan mutasi data tetap wajib ditegakkan secara independen di server; lihat [Autentikasi server](../server/authentication.md) dan [Otorisasi server](../server/authorization.md).

## State sesi, kapabilitas, dan hook autentikasi headless

### useAuthentication, signedOut, dan identitas sesi

Baca state sesi dan picu keluar melalui hook dari `@nocobase/app-plugin-authentication/client`:

```tsx
import {
  useAuthentication,
  useAuthenticationClient,
  useSessionIdentity,
} from '@nocobase/app-plugin-authentication/client';

export function AccountMenuFooter() {
  const { session, isPending, refresh, signedOut } = useAuthentication();
  const authClient = useAuthenticationClient();
  // Mengembalikan "${userId}:${sessionId}" atau null (kunci string, bukan objek)
  const sessionKey = useSessionIdentity();

  const handleSignOut = async () => {
    await authClient.signOut();
    // Selalu panggil signedOut() setelah keluar terkonfirmasi, jangan refresh()
    signedOut();
  };

  if (isPending || !session) return null;
  return (
    <button type="button" data-session={sessionKey ?? ''} onClick={handleSignOut}>
      Keluar ({session.user.name})
    </button>
  );
}
```

Tiga perilaku penting yang perlu diperhatikan:

1. **`signedOut()` vs `refresh()`**: `refresh()` hanya menghapus `session` saat menerima `401` atau `data: null`. Pada `5xx`, `429`, atau kegagalan jaringan, `refresh()` **mempertahankan `session` yang ada** dan melempar `SessionReadError`. Setelah mengonfirmasi keluar, selalu panggil `signedOut()`.
2. **`useSessionIdentity()` mengembalikan string gabungan**: berformat `${session.user.id}:${session.session.id}` atau `null`, cocok dipakai sebagai kunci cache atau `key` React, bukan objek terstruktur.
3. **`adoptSession(token)`**: mengadopsi token sesi tertunda (berpasangan dengan `pendingSessionToken`) pada alur masuk multi-langkah atau persetujuan perangkat.

### Ketersediaan pendaftaran, kapabilitas reset kata sandi, dan hook aksi

Hook aksi diekspor dari `@nocobase/app-plugin-authentication/client` maupun `@nocobase/app-plugin-authentication/client/actions`:

```tsx
import {
  usePasswordResetCapability,
  usePasswordSignInAvailable,
  useSignUpAvailable,
} from '@nocobase/app-plugin-authentication/client';
import {
  useAuthenticationErrorResolver,
  usePasswordLogin,
} from '@nocobase/app-plugin-authentication/client/actions';

const passwordSignInAvailable = usePasswordSignInAvailable(); // boolean, mengikuti sakelar online
const signUpAvailable = useSignUpAvailable(); // boolean dari config.public
const resetCapability = usePasswordResetCapability(); // objek query, BUKAN boolean!
const canResetPassword = resetCapability.data?.passwordResetAvailable === true;

const login = usePasswordLogin(); // mengarahkan '@' ke signIn.email, selain itu ke signIn.username
const resolveAuthError = useAuthenticationErrorResolver();
```

- **Jangan perlakukan `usePasswordResetCapability()` sebagai boolean**: hook ini meminta `GET authentication/capabilities` (cache WeakMap 60 detik per `ApiClient`) dan mengembalikan `{ data?: { passwordResetAvailable: boolean }, isPending, isError, refetch }`. Selalu periksa `resetCapability.data?.passwordResetAvailable === true`.
- Saat login dengan kata sandi dinonaktifkan secara online, `usePasswordSignInAvailable()` mengembalikan `false`, dan halaman login kustom sebaiknya menyembunyikan formulir kata sandi. Status tantangan dua faktor bawaan dapat dibaca dengan `useTwoFactorChallenge()`. Hook aksi tambahan mencakup `usePasswordRegistration()`, `usePasswordResetRequest()`, dan `usePasswordReset()`.

### Metode masuk dinamis, autentikator, dan ekstensi plugin

Halaman login bawaan (`client/pages/auth/login.tsx`) menggunakan `useAuthenticatorSignInMethods()` dan `useAuthenticatorSignInButtons()` untuk mengambil autentikator server yang aktif (`GET authentication/signIn`), menampilkan toast galat callback OAuth `?error=...`, serta memicu SSO dalam aplikasi (`inApp.match()` / `inApp.signIn()`).

- **Kapan meneruskan `authentication({ signInButtons, signInMethods })`**: biarkan keduanya tidak diisi saat menggunakan hook login dinamis agar autentikator yang diaktifkan di System settings muncul otomatis. Teruskan hanya bila aplikasi menetapkan daftar halaman login statis secara eksplisit.
- **Mendaftarkan autentikator kustom, placeholder, dan plugin klien Better Auth**: plugin mendaftarkan tipe autentikator ke `clientAuthenticatorTypesToken` pada tahap `boot()` (`clientPlugin`, `signInForm`, `onSignInClick`, `inApp`, `accountSecurityPanel`, `settingsForm`) dan memperluas tipe `AuthClient`. Untuk plugin autentikator yang sudah terpasang tetapi belum didaftarkan secara default, seperti passkey dan plugin platform kerja Professional, `authenticatorPlaceholdersToken` dapat menampilkan satu baris perintah aktivasi yang bisa disalin di menu `+` pada **System settings › Authentication**; setelah plugin server didaftarkan, formulir lengkap akan menggantikannya:

```ts
declare module '@nocobase/app-plugin-authentication/client' {
  interface AuthClientPluginRegistry {
    customSso: ReturnType<typeof customSsoClientPlugin>;
  }
}
```

`<AuthenticatorSecurityPanels />` merender panel penautan autentikator pada halaman Account & security, sedangkan `AuthenticationGuard`, `RequiredAuthentication`, dan `GuestAuthentication` menangani navigasi balik `/login?redirect=<encodedPath>`.

## Penjaga rute frontend dan izin halaman

### Enam kategori rute dan path khusus

`pageAccess` dan `actionAccess` diekspor dari **`@nocobase/app-client/plugins`** (bukan root `@nocobase/app-client`). `definePortalRoutes` berasal dari plugin Enterprise **`@nocobase/app-plugin-multi-portal/client/routes`**.

| Kategori rute | Helper | `auth` | `authz` yang disarankan |
| --- | --- | --- | --- |
| Halaman tamu (login, register, reset) | `defineAppRoutes` | `'guest'` (wajib untuk path khusus) | Kosongkan (default `'skip'`) |
| Halaman publik / semi-publik (misalnya `/device`) | `defineAppRoutes` | `'optional'` | Kosongkan (default `'skip'`) |
| Halaman ruang kerja utama | `defineAppRoutes` | `'required'` | `pageAccess('orders')` |
| Halaman pengaturan sistem | `defineSystemSettingsRoutes` | `'required'` | `pageAccess('settings.orders')` |
| Halaman pengaturan pribadi (`/me/*`) | `definePersonalSettingsRoutes` | `'required'` | Kosongkan (default `'skip'`) |
| Halaman portal (Enterprise) | `definePortalRoutes` | Tetap `'required'` (ditegakkan oleh root portal; dikosongkan pada halaman turunan) | Aturan izin portal (`pageAccess('<key>')`, `actionAccess(...)`, atau `'skip'`) |

Validasi startup menegakkan tiga aturan: path khusus `/login`, `/register`, `/forgot-password`, dan `/reset-password` mewajibkan `auth: 'guest'`; rute turunan tidak boleh mengubah `auth` yang diwarisi; dan field `access` yang telah dihapus langsung melempar galat.

### Sub-rute aksi, array OR, dan nilai default fallback

- Gunakan `actionAccess('orders', 'create')` pada dialog aksi, drawer, atau halaman turunan, atau teruskan array tidak kosong `[actionAccess('orders', 'update'), actionAccess('orders', 'approve')]` untuk pencocokan OR.
- Rute turunan mewarisi `authz` dari leluhur terdekat bila dikosongkan. Pada rute tingkat atas dengan `auth: 'required'`, mengosongkan `authz` memakai default `'unrestricted'` (disertai peringatan di mode pengembangan) pada `defineAppRoutes` dan `defineSystemSettingsRoutes`, tetapi memakai default **`'skip'`** pada `definePersonalSettingsRoutes`.

### Reset cache sesi dan invalidasi izin secara realtime

- **Urutan topologis dan reset query**: `AuthorizationProvider` mendeklarasikan `after: ['@nocobase/app-plugin-authentication:authentication']`. Setiap kali `sessionKey` berubah, provider ini memanggil `authz.resetSession()` dan memasang ulang `<Fragment key={sessionKey}>`, sehingga mereset cache TanStack Query pada `RoutesQueryClientProvider` terdalam agar tidak ada kebocoran data antar akun.
- **Invalidasi realtime dengan penyimpanan draf**: `AuthorizationServiceProvider` berlangganan melalui [Langganan realtime](realtime.md) ke `authorization:permissions-changed` dan `authorization:permissions-changed:global`. Selama pemeriksaan ulang langsung, `ClientRoute` menyembunyikan halaman yang terpasang di dalam React 19 `<Activity mode="hidden">` agar draf formulir yang belum disimpan tetap selamat jika akses masih diizinkan, dan baru melepasnya ke tampilan akses ditolak ketika akses dicabut.

## Visibilitas tombol dan kapabilitas tingkat baris

### Menggunakan useCan, useRolePermission, dan AuthorizationClient

Gunakan hook dari `@nocobase/app-plugin-authorization/client` untuk menjaga kontrol interaktif:

```tsx
import { actionAccess } from '@nocobase/app-client/plugins';
import {
  useAuthorizationClient,
  useCan,
  useRolePermission,
} from '@nocobase/app-plugin-authorization/client';

export function OrderToolbar({ orderId }: { orderId: string }) {
  // Fail-closed: can bernilai false saat tertunda atau galat; mendukung { enabled } dan retry()
  const { can: canApprove, isPending } = useCan(
    actionAccess('orders', 'approve'),
    { enabled: Boolean(orderId) },
  );
  const { can: canEditRoles } = useRolePermission('edit');
  const authzClient = useAuthorizationClient();

  if (isPending) return null;
  return (
    <div>
      {canApprove && <button type="button">Setujui</button>}
      {canEditRoles && (
        <button type="button" onClick={() => void authzClient.invalidate()}>
          Segarkan izin
        </button>
      )}
    </div>
  );
}
```

- `useCan(check, { enabled? })` membandingkan `check` menggunakan `JSON.stringify`, bersifat fail-closed, dan mengembalikan `{ can, isPending, error, retry }`.
- `useAuthorizationRevision()` melacak revisi snapshot; layanan non-React me-resolve `authorizationClientToken` (`can`, `snapshot`, `revision`, `invalidate`, `onInvalidated`).

### Menggabungkan kapabilitas tingkat baris hasil perhitungan server

`useCan()` hanya memeriksa pemberian izin halaman atau aksi tingkat kasar, bukan kepemilikan rekaman, aturan berbagi, atau batasan state machine. Kendalikan tombol per baris dari flag kapabilitas yang dikembalikan server (seperti `record.permissions?.canEdit` atau `availableTransitions` siklus hidup) yang diiriskan dengan `useCan()`.

## Memperluas editor peran dan API key

### Pemetaan judul halaman dan pengurutan menu pengaturan

- **Format dan cakupan `pageTitles`**: `authorization({ pageTitles })` di `client/plugins.ts` (didukung oleh `client/pages/settings/page-permission-titles.ts`) menerima `Readonly<Record<string, string>>` yang memetakan **`name` rute aplikasi** (hanya `route.source === 'application'`, tidak pernah rute plugin) ke **kunci terjemahan i18n aplikasi** (bukan objek `{ en-US, zh-CN }`).
- **Pengurutan menu dan pemuatan lazy `loadSettingsMenuSlots()`**: `client/pages/settings/permission-catalog.ts` menyelaraskan bagian editor dengan sidebar melalui `permissionSettingsMenu(resolveSettingsMenu(...))`. Editor kustom yang membutuhkan slot menu harus memuat lazy **`loadSettingsMenuSlots()`** dari `@nocobase/app-plugin-authorization/client/settings`; `useSettingsMenuSlots` tidak diekspor secara langsung.
- `client/pages/settings/permission-workspace.ts` berstatus `@deprecated` karena `authz.resources.define` sisi server kini menggerakkan editor peran secara langsung.

### Memperluas tab peran, aturan data, dan subjek pemeriksaan

`authorizationSettingsToken` (`@nocobase/app-plugin-authorization/client/settings`) mengekspos empat registry:

| Registry | Kegunaan |
| --- | --- |
| `pageTabs` | Tab izin tingkat atas (`roles`, `dataRules`, `permissionCheck`) |
| `ruleTabs` | Tab aturan data (akses default, aturan pembatasan, aturan berbagi) |
| `roleTabs` | Tab kustom di dalam editor peran dan API key |
| `checkSubjects` | Pemilih subjek pada Permission check (pengguna, API key sistem, API key pribadi) |

**Field wajib bagi `roleTabs` yang menargetkan `'apiKey'`**: saat mendaftarkan tab dengan `targets: ['role', 'apiKey']`, Anda **wajib menyertakan `resourceTypes` atau `surfaces` yang tidak kosong** (ditambah `ownsResource` opsional); jika tidak, `tabsFor(tabs, 'apiKey')` akan menyembunyikan tab tersebut secara diam-diam dari editor API key. Komponen tab menerima `AuthorizationRoleTabProps` (`value`, `onChange`, `ceiling`, `lapsed`, `unrestricted`, `onSummary`, `onRisky`).

### Mengintegrasikan plugin API key klien

Plugin bawaan `@nocobase/app-plugin-api-keys/client` terdaftar secara otomatis melalui `ApiKeysServiceProvider`:

- Menambahkan `'api-key'` (`apiKeyClient()`) ke `clientAuthenticatorTypesToken`, mengaktifkan `authClient.apiKey.*`.
- Menambahkan `'systemKey'` dan `'personalKey'` ke `authorizationSettingsToken.checkSubjects` untuk simulasi Permission check.
- Memasang `/me/api-keys` dan `/settings/api-keys` (`pageAccess('settings.apiKeys')`; pembuatan menggunakan `actionAccess('apiKeys', 'manage')`) serta mengekspor `API_KEY_ROUTES` dan helper kedaluwarsa.

## Dokumentasi terkait

- Penjaga autentikasi, autentikator, kunci API, dan manajemen pengguna di server: [Autentikasi](../server/authentication.md)
- Deklarasi izin, penjaga rute, dan aturan data empat lapis di server: [Otorisasi](../server/authorization.md)
- Pasang opsi `auth` dan `authz` pada rute halaman dan tab pengaturan: [Halaman dan menu](pages-and-menus.md)
- Tangani respons `401` / `403` dan galat klien API secara konsisten: [Permintaan API](api-requests.md)
