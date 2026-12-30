---
title: Anggota, peran, dan kunci API
description: Undang anggota ke proyek, tentukan apa yang dapat dilakukan masing-masing dengan peran, buat peran kustom, serta kelola kunci API pribadi dan organisasi.
---

Anggota memperoleh izin dari peran, yang menentukan proyek mana yang dapat dilihat dan apa yang dapat dilakukan. Agen percakapan dan kunci API mengikuti izin yang sama.

## Undang anggota

Di **Pengaturan › Anggota & peran**, klik **Undang anggota**, masukkan hingga 50 alamat email sekaligus, dipisahkan baris baru, koma, atau spasi, dan pilih proyek yang diikuti. Tautan undangan berlaku 7 hari. Jika email belum disiapkan, salin tautannya dan kirim sendiri.

![Halaman anggota, mencantumkan anggota beserta peran dan proyeknya](https://static-docs.nocobase.com/v3/apps/reach/en/members.webp)

Orang yang menerima undangan bergabung dengan peran **Anggota**. Setelah itu Anda dapat mengubah peran dan proyeknya, mengatur ulang kata sandi, atau mengeluarkannya. Undangan yang belum diterima ada di tab **Undangan tertunda**.

<span id="roles-and-what-they-can-do"></span>
## Peran dan apa yang dapat dilakukan

Ada tiga peran bawaan:

| Peran | Proyek | Yang dapat dilakukan |
| --- | --- | --- |
| **Administrator sistem** | Semua | Semuanya, termasuk pengaturan sistem |
| **Administrator bisnis** | Semua | Semua fitur bisnis NocoReach dan administrasinya |
| **Anggota** | Yang diikuti | Melihat data, menjalankan riset dan analisis, membuat dan mengerjakan tugas, serta memakai dan mengonfigurasi sumber data |

Satu orang dapat memiliki beberapa peran, dan izinnya dijumlahkan.

<span id="custom-roles"></span>
## Peran kustom

Di tab **Peran**, buat peran, pilih proyek yang dicakup, dan centang apa yang dapat dilakukan:

- **Aktivitas proyek**: melihat data, menjalankan riset dan analisis, membuat dan mengerjakan tugas, serta mengedit pengaturan proyek;
- **Sumber data**: apakah setiap sumber data dapat dipakai dan apakah dapat dikonfigurasi, diatur terpisah;
- **Administrasi**: membuat proyek, serta mengelola anggota dan peran, kunci API organisasi, skill, tim AI, jaringan, dan lainnya.

![Formulir peran baru, dengan cakupan proyek dan kemampuannya](https://static-docs.nocobase.com/v3/apps/reach/en/role-form.webp)

Misalnya, beri konsultan luar peran yang hanya dapat melihat data, atau beri editor konten peran yang dapat mengerjakan tugas tetapi tidak dapat mengubah sumber data. Peran yang masih dimiliki anggota tidak dapat dihapus.

<span id="personal-and-organization-keys"></span>
## Kunci pribadi dan organisasi

Sistem lain dan agen coding mengakses NocoReach dengan kunci API, yang dikirim dalam header permintaan `x-api-key`. Buat kunci di **Pengaturan › Kunci API**:

- **Kunci pribadi**: mewakili Anda, dengan izin yang tidak melebihi peran Anda;
- **Kunci organisasi**: mewakili tim dan cocok untuk otomatisasi. Kunci ini tetap berlaku setelah pembuatnya keluar, dan dikelola oleh administrator yang memiliki izin tersebut.

![Formulir kunci API baru, dengan cakupan proyek, izin, dan masa berlakunya](https://static-docs.nocobase.com/v3/apps/reach/en/api-key.webp)

Saat membuat kunci, pilih cakupan proyek, izin (baca, baca dan tulis, atau administrasi bisnis), dan masa berlakunya: 1–365 hari, defaultnya 90. Kunci hanya ditampilkan sekali, jadi segera simpan. Saat Anda merotasi kunci, kunci lama langsung tidak berlaku.
