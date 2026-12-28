---
title: Autentikasi
metaDescription: "Pelajari metode masuk yang didukung NocoBase (kata sandi, SSO Enterprise, login sosial, 2FA, passkey, CLI, API key), serta pendaftaran, pemulihan kata sandi, keamanan sesi, dan pengelolaan perangkat."
---

**Autentikasi** memverifikasi identitas pengunjung dan dapat berkembang mulus dari login kata sandi bawaan hingga SSO Enterprise, login sosial, autentikasi dua faktor (2FA), dan passkey—dilengkapi pendaftaran mandiri, reset kata sandi lewat email, serta kontrol sesi multi-perangkat. Akses setelah login diatur oleh [Peran dan izin](roles-and-permissions.md), sedangkan pengelolaan akun ditangani oleh [Pengguna](users.md).

- **Akses admin**: **System settings › Authentication** (`/main/settings/authentication`)
- **Akses pribadi**: **Personal settings › Account & security** (`/main/me/security`)

## Metode masuk yang didukung

| Kategori | Metode yang tersedia | Cara mengaktifkan |
| --- | --- | --- |
| **Bawaan** | **Email/nama pengguna & kata sandi**, **Login perangkat CLI** (persetujuan lewat browser di `/device` untuk [CLI aplikasi](cli-and-mcp.md)), **[API key](api-keys.md)** | Siap pakai sejak awal |
| **Sesuai kebutuhan** | **SSO Enterprise** (Feishu, DingTalk, WeCom, Okta, Microsoft Entra ID, dan penyedia OIDC / SAML lainnya), **LDAP / Active Directory** (pemetaan peran dan uji koneksi bawaan), **Login sosial** (Google, GitHub, Microsoft), **Autentikasi dua faktor (2FA)** (aplikasi autentikator + kode pemulihan sekali pakai), **Passkeys** (sidik jari, wajah, dan kunci keamanan perangkat keras) | Minta agen coding Anda menambahkan konfigurasi/kode lalu deploy ulang (2FA dan passkey juga menjalankan migrasi) |

![System settings › Authentication: 1 tab metode dan kebijakan, 2 metode bawaan dan sesuai kebutuhan, 3 ringkasan halaman login aktif](https://static-docs.nocobase.com/v3/manual/foundation/authentication-methods-v2.webp)

1. **Tab metode & kebijakan**: Tinjau status metode masuk di **Sign-in methods**, lalu sesuaikan **Registration**, **Password & recovery**, serta **Sessions & security** secara online (item yang dikunci variabel lingkungan atau konfigurasi deployment ditampilkan hanya-baca).
2. **Metode bawaan & sesuai kebutuhan**: Menampilkan status dan sumber setiap metode; klik **How to enable** atau **Add provider** untuk menyalin prompt siap pakai bagi agen coding Anda.
3. **Ringkasan halaman login aktif**: Menampilkan pratinjau formulir dan tombol login pihak ketiga yang benar-benar akan tampil di layar masuk sebelum dipublikasikan.

## Kebijakan pendaftaran, pemulihan kata sandi, dan sesi

- **Pendaftaran**: Aktifkan atau nonaktifkan pendaftaran mandiri, login otomatis setelah mendaftar, serta verifikasi email, lalu pilih saluran email [Notifikasi](notifications.md) untuk undangan dan verifikasi.
- **Kata sandi & pemulihan**: Tetapkan panjang minimum/maksimum kata sandi dan aktifkan **Reset password by email** dengan layanan email pilihan.
- **Sesi & keamanan**: Atur masa berlaku sesi, interval pembaruan, penyimpanan sesi (basis data atau cache saja), dan pembatasan laju login, serta pantau jumlah pengguna nonaktif dan akun layanan. Tersedia juga **autentikasi ulang untuk tindakan sensitif**, yang meminta pengguna memverifikasi identitasnya lagi sebelum ekspor data, penonaktifan akun, atau perubahan keamanan berisiko tinggi.

## Keamanan pribadi dan perangkat yang sedang masuk

Di **Personal settings › Account & security** (`/main/me/security`), anggota dapat mengganti kata sandi (dengan opsi keluar dari perangkat lain), memeriksa dan mencabut sesi browser atau CLI yang aktif, serta menautkan atau melepas akun SSO/sosial bila diaktifkan.

![Personal settings › Account & security menampilkan ubah kata sandi dan daftar perangkat aktif yang sedang masuk](https://static-docs.nocobase.com/v3/manual/foundation/authentication-security-v2.webp)

## Izin admin

Di [Peran dan izin](roles-and-permissions.md), administrasi autentikasi memisahkan akses halaman dari `authentication.settings` **View** dan **Configure** (sensitif); keduanya mewajibkan sesi login browser dan menolak API key.

## Minta agen coding Anda menyiapkan SSO atau 2FA

```prompt
Tambahkan login SSO Feishu ke aplikasi ini. Hanya izinkan anggota yang sudah diundang di Users untuk menautkan akun dan masuk (jangan buat akun secara otomatis), lalu tampilkan tombol masuk Feishu di halaman login.
```

## Dokumentasi terkait

- Mengelola akun, undangan, dan pencabutan sesi oleh admin: [Pengguna](users.md)
- Mengonfigurasi pengiriman email untuk undangan dan reset kata sandi: [Notifikasi](notifications.md)
- Menerbitkan kredensial dengan cakupan terbatas untuk skrip dan integrasi: [API key](api-keys.md)
- Atur akses halaman, aksi bisnis, dan cakupan data tingkat baris setelah masuk: [Peran dan izin](roles-and-permissions.md)
- Referensi pengembang: [Pengembangan › Autentikasi](../../develop/app/server/authentication.md)
