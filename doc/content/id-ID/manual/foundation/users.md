---
title: Pengguna
metaDescription: "Kelola akun anggota, kirim undangan, tetapkan peran, atur ulang kata sandi, cabut sesi aktif, dan nonaktifkan akun di System settings › Users."
---

**Pengguna** mengelola siklus hidup akun anggota, undangan, penetapan peran, serta kontrol sesi. Metode masuk dan kebijakan sesi dikelola di [Autentikasi](authentication.md), sedangkan izin halaman dan data diatur di [Peran dan izin](roles-and-permissions.md).

- **Akses admin**: **System settings › Users** (`/main/settings/users`)
- **Penerimaan undangan**: `/invite/:token` (mendukung pendaftaran akun baru maupun akun yang sudah ada)

## Menambahkan anggota dan menetapkan peran

![System settings › Users yang menampilkan daftar akun anggota, status, peran yang ditetapkan, serta aksi New user / Invite](https://static-docs.nocobase.com/v3/manual/foundation/users-list-v2.webp)

Ada dua cara untuk menambahkan anggota:

- **New user**: Buat akun secara langsung dengan nama, nama pengguna, email, kata sandi awal, dan peran—cocok untuk pengaturan awal atau akun pengujian.
- **Invite users**: Buat undangan secara massal lewat email beserta peran yang ditetapkan. Jika kanal email sudah dikonfigurasi, email undangan terkirim otomatis; jika belum, undangan tetap dibuat dan admin yang berwenang dapat menyalin tautan undangan secara langsung (membuat ulang tautan akan membatalkan tautan sebelumnya).

> [!TIP] Undangan tidak memerlukan Mail
> Email undangan menggunakan pengirim email sistem yang dikonfigurasi di [Notifikasi](notifications.md); Anda tidak perlu mengaktifkan plugin [Email](mail.md) dua arah.

Pembaruan profil dan penetapan peran disimpan secara atomik dalam satu transaksi, dan admin hanya dapat menetapkan peran dalam cakupan wewenangnya. Peran bisnis baru tidak pernah terpasang secara otomatis ke seluruh pengguna yang sudah masuk.

## Perbandingan aksi akun

| Aksi | Dampak | Kapan digunakan |
| --- | --- | --- |
| **Reset password** | Menetapkan kata sandi baru secara langsung | Anggota lupa kata sandi dan fitur reset lewat email tidak aktif |
| **Revoke sessions** | Langsung mengeluarkan pengguna dari seluruh browser dan perangkat CLI; mereka dapat masuk kembali | Dugaan perangkat hilang atau token bocor |
| **Disable** | Memblokir proses masuk dan menonaktifkan [Kunci API](api-keys.md) pribadi; dapat diaktifkan kembali kapan saja | Karyawan keluar, jeda kontraktor, atau pembekuan sementara |
| **Delete** | Memerlukan konfirmasi eksplisit; mempertahankan kepemilikan rekaman historis serta menjaga email/nama pengguna tetap dicadangkan (mencegah penghapusan akun sendiri atau root admin terakhir) | Penghapusan akun secara permanen |

Saat aplikasi dijalankan pertama kali dengan basis data kosong, NocoBase membuat administrator awal dari `users.initialAdmin` di `config.yml`; ubah kata sandi bawaan tersebut sebelum mulai digunakan di produksi.

## Minta agen coding Anda menggunakan ulang Pengguna di modul bisnis

```prompt
Tambahkan bidang "Penanggung jawab" pada tiket dukungan yang menggunakan ulang pengguna sistem dan hanya menampilkan anggota aktif dengan peran Support agent serta Support lead. Tambahkan juga dua akun contoh pada peran tersebut untuk pengujian penerimaan.
```

Untuk menambahkan kolom tambahan seperti ID Karyawan atau tanggal bergabung ke layar Users, minta agen coding Anda melakukan eject hanya pada unit UI Users agar modul bawaan lainnya tetap dapat diperbarui secara normal.

## Dokumentasi terkait

- Kelola departemen, jabatan, dan jalur pelaporan: [Organisasi](organization.md)
- Menyinkronkan akun dan departemen dari LDAP / Active Directory: [Sinkronisasi pengguna](user-sync.md)
- Konfigurasi izin halaman, aksi, dan tingkat baris: [Peran dan izin](roles-and-permissions.md)
- Konfigurasi metode masuk, pendaftaran mandiri, dan pengelolaan perangkat: [Autentikasi](authentication.md)
- Referensi pengembang: [Pengembangan › Autentikasi](../../develop/app/server/authentication.md)
