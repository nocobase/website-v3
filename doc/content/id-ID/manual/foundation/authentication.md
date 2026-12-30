---
title: Autentikasi
metaDescription: "Pelajari metode masuk yang didukung NocoBase (kata sandi, 2FA bawaan, login sosial, OIDC, Feishu/DingTalk/WeCom di edisi Professional, passkey, dan LDAP), serta cara mengelolanya secara online, mengatur kebijakan sesi, dan mengamankan akun pribadi."
---

**Autentikasi** memastikan siapa yang mengakses aplikasi Anda. Metode yang didukung meliputi kata sandi, autentikasi dua faktor (2FA) bawaan, login sosial, single sign-on perusahaan (OIDC), masuk lewat platform kerja (Feishu / Lark, DingTalk, dan WeCom, mulai edisi Professional), passkey, dan LDAP. Tersedia juga pendaftaran mandiri, pemulihan kata sandi lewat email, dan pengelolaan sesi di berbagai perangkat. Apa yang dapat dilihat dan dilakukan setelah masuk diatur di [Peran dan izin](roles-and-permissions.md), sedangkan akun anggota dikelola di [Pengguna](users.md).

- **Akses admin**: **System settings › Authentication** (`/main/settings/authentication`)
- **Akses pribadi**: **Personal settings › Account & security** (`/main/me/security`)
- **Edisi**: Kata sandi, autentikasi dua faktor (2FA), login sosial, single sign-on (OIDC), passkey, LDAP, masuk lewat baris perintah, dan API key tersedia mulai edisi Community. Masuk dengan **Feishu / Lark, DingTalk, dan WeCom**, serta notifikasi lewat aplikasi yang sama, memerlukan edisi Professional atau lebih tinggi.

## Metode masuk yang didukung

| Kategori | Metode yang tersedia | Cara mengaktifkan |
| --- | --- | --- |
| **Aktif secara default** | **Email dan kata sandi** (email atau nama pengguna), **Masuk lewat baris perintah** (disetujui di `/device` untuk [CLI aplikasi](cli-and-mcp.md)), **[API key](api-keys.md)** | Siap pakai sejak awal dan dapat diaktifkan atau dinonaktifkan secara online (minimal satu metode yang bisa dipakai sendiri harus tetap aktif) |
| **Bawaan, diatur online** | **Autentikasi dua faktor (2FA)** (aplikasi autentikator + kode cadangan sekali pakai), **Login sosial** (GitHub, Google, Microsoft, Apple, GitLab, Discord, Slack, WeChat, LINE), **Single sign-on (OIDC)** (Okta, Microsoft Entra ID, dan lainnya) | Aktifkan atau tambahkan dengan **`+`** di tab **Authenticators**; langsung berlaku setelah disimpan, tanpa mulai ulang |
| **Plugin terpasang** | **Passkey** (sudah terpasang di edisi Community), **Feishu / Lark**, **DingTalk**, **WeCom** (sudah terpasang mulai edisi Professional) | Aktifkan plugin dan mulai ulang aplikasi, lalu atur secara online di tab **Authenticators** |
| **Sesuai kebutuhan** | **LDAP / Active Directory** (pemetaan grup direktori ke peran, uji koneksi), **Verifikasi ulang untuk tindakan sensitif** (kode SMS dan konfirmasi kedua) | Pasang plugin saat dibutuhkan dan minta agen coding menyiapkannya |

## Mengelola metode masuk secara online

**System settings › Authentication** memiliki dua tab: **Authenticators** dan **Sessions & security**. Tab **Authenticators** mengumpulkan semua metode masuk di satu tempat, dengan daftar di kiri dan pengaturan di kanan. Perubahan dan sakelar langsung berlaku tanpa memengaruhi anggota yang sedang masuk.

![System settings › Authentication: 1 tab metode masuk dan sesi, 2 daftar metode dan tombol tambah, 3 pengaturan dengan sakelar yang langsung berlaku, 4 tab kata sandi, pendaftaran, dan pemulihan](https://static-docs.nocobase.com/v3/manual/foundation/authentication-two-pane-20261229-en.webp)

1. **Tab metode masuk dan sesi**: **Authenticators** mengelola semua metode masuk; **Sessions & security** mengatur lama masuk, penyimpanan sesi, dan batas percobaan masuk.
2. **Daftar metode dan tombol `+`**: Titik di samping setiap item menunjukkan apakah metode itu aktif. Klik **`+`** di atas daftar untuk menambahkan login sosial, OIDC, passkey, atau platform kerja. Jika plugin yang sudah terpasang belum diaktifkan, halaman menampilkan satu baris perintah yang bisa disalin. Metode yang Anda tambahkan sendiri dapat dihapus lewat menu di sampingnya (jika sedang dipakai kanal notifikasi, lepaskan dulu kaitannya).
3. **Pengaturan dan sakelar**: Sakelar di bagian atas langsung berlaku. Agar tidak ada yang terkunci, metode terakhir yang bisa dipakai sendiri tidak dapat dinonaktifkan atau dihapus. Untuk OIDC dan platform kerja, Anda dapat mengklik **Test connection** sebelum menyimpan, dan halaman menyediakan URL callback yang siap disalin.
4. **Kebijakan email dan kata sandi**: Pilih **Email & password** untuk mengatur tiga tab: **Sign-in & password** (masuk dengan nama pengguna, panjang kata sandi), **Registration & invitations** (pendaftaran mandiri, langsung masuk setelah mendaftar, verifikasi email), dan **Password recovery** (pemulihan lewat email dan layanan pengirimnya). Pengaturan yang dikunci oleh deployment hanya dapat dibaca.

- **Mengaktifkan autentikasi dua faktor (2FA)**: Pilih **Two-factor authentication** di daftar, lalu aktifkan. Sesuaikan **Name in the authenticator app** dan **Trust devices for (days)** (`0–365`, default `30`) bila perlu, tanpa mulai ulang. Fitur ini tidak diwajibkan untuk semua orang: anggota menyiapkannya sendiri di **Account & security**. Masuk dengan SSO, login sosial, LDAP, atau passkey tidak melalui langkah ini.
- **Halaman masuk selalu sesuai**: Penyedia pihak ketiga dan passkey yang aktif otomatis muncul di halaman masuk. Jika ada metode lain dan **Email & password** dinonaktifkan, formulir kata sandi disembunyikan.

## Masuk dengan Feishu, DingTalk, dan WeCom

<span class="edition-badge professional" title="Tersedia di edisi Professional dan Enterprise">Professional+</span>

Plugin Feishu / Lark, DingTalk, dan WeCom sudah terpasang di edisi Professional dan Enterprise, tetapi belum aktif secara default.

### Mengaktifkan dan mengatur secara online

1. Jalankan perintah untuk platform Anda di direktori aplikasi (atau klik **`+`** di **System settings › Authentication** dan salin perintahnya untuk agen coding Anda):

```bash
pnpm nocobase plugin register feishu    # Feishu / Lark
pnpm nocobase plugin register dingtalk  # DingTalk
pnpm nocobase plugin register wecom     # WeCom
```

2. Mulai ulang aplikasi.
3. Kembali ke **System settings › Authentication**, klik **`+`**, lalu pilih platformnya. Isi kredensial dan daftarkan URL callback sesuai petunjuk di halaman. Setelah **Test connection** berhasil, klik **Add and turn on**. Metode ini langsung berlaku.

![Mengatur Feishu / Lark di System settings › Authentication: 1 uji koneksi dan sakelar, 2 URL callback, 3 platform dan kredensial aplikasi, 4 masuk otomatis di dalam klien](https://static-docs.nocobase.com/v3/manual/foundation/authentication-im-platform-20261229-en.webp)

### Izin yang perlu diminta di setiap platform

**Feishu / Lark**

Buka aplikasi Anda di konsol pengembang Feishu / Lark, masuk ke **Permissions & Scopes**, lalu aktifkan izin pengguna dan izin aplikasi secara terpisah (kedua jenis izin ini tidak saling terkait). Setelah ada perubahan, terbitkan versi baru dan atur siapa yang dapat memakai aplikasi:

| Izin | Kode izin | Wajib | Kegunaan |
| --- | --- | --- | --- |
| Membaca alamat email pengguna | `contact:user.email:readonly` | Ya | Izin pengguna; menyimpan alamat email asli saat masuk |
| Membaca user ID | `contact:user.employee_id:readonly` | Jika pengenal pengguna memakai `user_id` | Izin pengguna; membaca `user_id` |
| Mengirim pesan sebagai aplikasi | `im:message:send_as_bot` | Untuk notifikasi pesan langsung | Izin aplikasi; fitur bot juga harus aktif |
| Mencari user ID lewat nomor telepon atau email | `contact:user.id:readonly` | Opsional | Izin aplikasi; saat mengirim notifikasi, menemukan anggota yang belum menautkan akun lewat nomor telepon |

**DingTalk**

Buka aplikasi Anda di konsol pengembang DingTalk dan aktifkan izin berikut di halaman pengelolaan izin. Atur juga cakupan akses kontak dan siapa yang dapat melihat aplikasi, lalu terbitkan versi baru setelah ada perubahan:

| Izin | Kode izin | Wajib | Kegunaan |
| --- | --- | --- | --- |
| Membaca informasi pribadi di kontak | `Contact.User.Read` | Ya | Mengambil nama, foto, dan email saat masuk lewat browser |
| Membaca informasi anggota | `qyapi_get_member` | Untuk masuk lewat aplikasi mikro atau notifikasi | Mengambil detail anggota di aplikasi mikro dan mengirim notifikasi ke akun yang tertaut |
| Informasi pribadi seperti email | `fieldEmail` | Opsional | Mengambil alamat email asli pengguna baru saat masuk lewat aplikasi mikro |
| Mencari anggota lewat nomor telepon | `qyapi_get_member_by_mobile` | Opsional | Saat mengirim notifikasi kerja, menemukan anggota yang belum menautkan akun lewat nomor telepon |
| Nomor telepon karyawan | `fieldMobile` | Opsional | Melengkapi izin di atas untuk pencarian lewat nomor telepon |

**WeCom**

Di konsol admin WeCom, buka aplikasi buatan Anda di **App Management › Apps**, lalu lengkapi pengaturan berikut:

| Pengaturan / izin | Wajib | Kegunaan |
| --- | --- | --- |
| Cakupan visibilitas | Ya | Menentukan anggota dan departemen yang dapat masuk dan menerima pesan aplikasi |
| Alamat IP tepercaya | Ya | Mengizinkan IP keluar server (atau proksi) Anda; tanpanya, WeCom menampilkan galat `60020` |
| Kolom sensitif (email, email perusahaan, foto) | Opsional | Menyimpan email dan foto asli setelah anggota menyetujui saat masuk di dalam klien |
| Izin membaca kontak | Opsional | Saat mengirim notifikasi, menemukan anggota yang belum menautkan akun lewat nomor telepon atau email terverifikasi |

### Aturan umum

- **Beberapa aplikasi dan masuk otomatis**: Anda dapat menambahkan beberapa metode untuk platform yang sama, tetapi hanya satu per platform yang boleh memasukkan pengguna secara otomatis di dalam klien.
- **Pengguna baru dan penautan akun**: Di **New users**, pilih **Create a user** (default; DingTalk juga memerlukan **CorpId** agar hanya anggota organisasi Anda yang dapat masuk) atau **Only linked users may sign in**. Akun tidak pernah digabungkan berdasarkan alamat email: anggota lama perlu masuk dengan cara lain terlebih dahulu, lalu menautkan akunnya di **Account & security**. Mengubah nama metode atau kolom identitas utamanya akan memutus tautan yang ada.
- **Memakai ulang kredensial untuk notifikasi**: Setelah metode ini diatur, Anda dapat menambahkan kanal pesan langsung Feishu, notifikasi kerja DingTalk, atau pesan WeCom di [Notifikasi](notifications.md). Kanal itu memakai kredensial yang sama, jadi secret tidak perlu diisi lagi.

## Passkey

Masuk dengan sidik jari, wajah, atau kunci keamanan perangkat keras tanpa kata sandi. Fitur ini tidak aktif secara default, jadi aktifkan plugin-nya terlebih dahulu:

1. Jalankan di direktori aplikasi:

```bash
pnpm nocobase plugin register auth-passkey
```

2. Mulai ulang aplikasi.
3. Di **System settings › Authentication**, klik **`+`**, tambahkan **Passkey**, lalu aktifkan.

![Mengatur passkey di System settings › Authentication: 1 metode Passkey, 2 sakelar, 3 nama yang ditampilkan browser](https://static-docs.nocobase.com/v3/manual/foundation/authentication-passkey-20261229-en.webp)

- Browser hanya mendukung passkey melalui HTTPS atau di `localhost` (bukan alamat IP). Masuk dengan passkey tidak meminta kode dua faktor.
- Setelah diaktifkan, anggota dapat menambah, mengganti nama, atau menghapus passkey miliknya di **Personal settings › Account & security**. Minimal satu metode masuk lain harus tetap tersedia; passkey tidak bisa menjadi satu-satunya.

Halaman masuk otomatis menampilkan semua metode yang aktif (jika pilihan pihak ketiga dan passkey berjumlah tiga atau lebih, hanya ikonnya yang ditampilkan):

![Halaman masuk: 1 formulir akun dan kata sandi, 2 tombol Feishu, DingTalk, dan WeCom, 3 masuk dengan passkey](https://static-docs.nocobase.com/v3/manual/foundation/authentication-login-20261229-en.webp)

## Kebijakan sesi dan keamanan

Kelola sesi dan perlindungan proses masuk di **System settings › Authentication › Sessions & security**:

- **Sesi**: Atur **Stay signed in for** (lama tetap masuk), **Refresh interval** (interval penyegaran), **Stored in** (basis data atau hanya cache), dan **Cookie cache**.
- **Batas percobaan masuk**: Aktifkan atau nonaktifkan pembatasan, lalu tentukan **Time window** (jendela waktu) dan **Requests per window** (permintaan per jendela).
- **Kunci, cookie, dan akun yang tidak dapat masuk**: Periksa status kunci penandatanganan, keamanan cookie, dan enkripsi token pihak ketiga, serta jumlah **Disabled users** (pengguna nonaktif) dan **Service accounts** (akun layanan).
- **Verifikasi ulang untuk tindakan sensitif**: Dengan plugin verifikasi aktif, anggota dapat diminta membuktikan identitasnya lagi sebelum tindakan berisiko, misalnya mengekspor data sensitif atau menonaktifkan akun penting.

## Keamanan pribadi dan perangkat yang sedang masuk

Anggota mengelola keamanannya sendiri di **Personal settings › Account & security** (`/main/me/security`):

- **Profil dan kata sandi**: Mengubah nama tampilan dan kata sandi, dengan opsi sekaligus keluar dari perangkat lain.
- **Akun tertaut**: Melihat akun SSO perusahaan, Feishu / DingTalk / WeCom, dan media sosial yang tersedia, lalu menautkan atau melepasnya (satu-satunya cara masuk yang tersisa tidak dapat dilepas).
- **Autentikasi dua faktor dan passkey**: Muncul setelah admin mengaktifkannya. Anggota memindai kode QR dengan aplikasi autentikator, lalu menyimpan atau membuat ulang kode cadangan. Atau klik **Add passkey** dan ikuti petunjuk untuk sidik jari, wajah, kunci layar, atau kunci keamanan.
- **Perangkat yang sedang masuk**: Melihat semua sesi aktif di browser dan baris perintah, mengeluarkan salah satunya, atau memakai **Sign out of all other devices** untuk keluar dari semua perangkat lain.

![Personal settings › Account & security: 1 penautan akun pihak ketiga, 2 autentikasi dua faktor, 3 pengelolaan passkey, 4 perangkat yang sedang masuk](https://static-docs.nocobase.com/v3/manual/foundation/authentication-security-20261229-en.webp)

## Izin admin

Di [Peran dan izin](roles-and-permissions.md), akses ke halaman autentikasi terpisah dari izin **View** dan **Configure** (sensitif) untuk pengaturannya. Keduanya hanya berlaku dalam sesi browser yang sudah masuk; API key ditolak.

## Minta agen coding menyiapkan autentikasi

```prompt
Aktifkan plugin Feishu dan passkey yang sudah terpasang, lalu beri tahu saya apa yang perlu diatur berikutnya di halaman admin.
```

```prompt
Hubungkan Active Directory perusahaan kami untuk login, petakan grup Sales-East ke peran perwakilan penjualan, dan pertahankan login dengan kata sandi sebagai cadangan.
```

## Dokumentasi terkait

- Mengelola akun anggota, mengirim undangan, dan mencabut sesi sebagai admin: [Pengguna](users.md)
- Mengatur pengiriman email serta kanal notifikasi Feishu, DingTalk, dan WeCom: [Notifikasi](notifications.md)
- Menerbitkan kredensial untuk skrip dan integrasi: [API key](api-keys.md)
- Panduan konfigurasi dan perluasan autentikasi untuk pengembang: [Pengembangan › Autentikasi](../../develop/app/server/authentication.md)
