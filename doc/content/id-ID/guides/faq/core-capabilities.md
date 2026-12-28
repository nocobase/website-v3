---
title: "Apakah NocoBase 3 hanya berupa Skills? Apakah saya harus membangun pengguna, organisasi, dan izin sendiri?"
deprecated: true
---

NocoBase Core menyediakan runtime aplikasi, pustaka fondasi seperti lapisan basis data, serta plugin untuk autentikasi, pengguna, otorisasi, file, dan notifikasi. Skills memandu agen dalam memanfaatkan kapabilitas tersebut. Aplikasi yang berjalan tetap bergantung pada Core; NocoBase 3 bukan sekadar kumpulan prompt.

Templat bawaan mendaftarkan plugin autentikasi, pengguna, dan otorisasi serta menyertakan modul administrasi pengguna dan peran yang siap pakai. Hubungkan halaman administrasi tersebut seiring Anda mengembangkan aplikasi. Anda tidak perlu membangun ulang login atau otorisasi, tetapi Anda tetap perlu mendefinisikan operasi bisnis serta cakupan data lalu menegakkannya pada API Anda. Misalnya, aturan "perwakilan penjualan hanya dapat menyunting pelanggannya sendiri" harus membatasi akses data di sisi server, bukan sekadar menyembunyikan tombol. Lihat [Autentikasi, izin, dan cakupan data](../../core/developing-apps/authentication-and-permissions.md).

Pengguna dan peran bukanlah struktur organisasi yang lengkap. Rancang model departemen, jabatan, kolaborasi lintas departemen, serta cakupan datanya sesuai bisnis Anda, atau integrasikan sistem organisasi yang sudah ada. Jangan berasumsi aplikasi baru otomatis menyertakan fitur manajemen departemen yang sama seperti NocoBase 2.

Lihat [indeks plugin](../../core/reference/plugins.md) dan [Kelola plugin](../../core/developing-apps/manage-plugins.md) untuk melihat kapabilitas yang tersedia dan cara mengaktifkannya.
