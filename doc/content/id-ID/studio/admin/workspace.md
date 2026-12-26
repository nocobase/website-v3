---
title: Pengaturan ruang kerja
metaDescription: Konfigurasikan awalan kunci tugas bawaan, peran bawaan anggota baru, dan label ruang kerja bersama di seluruh proyek Studio.
---

Di bawah **Settings › Workspace**, administrator dan pemilik (Owner) mengelola pengaturan bawaan tingkat ruang kerja, termasuk awalan kunci tugas bawaan, peran yang diberikan kepada anggota baru yang diundang, serta label tugas bersama yang dipakai lintas proyek. Untuk akun anggota dan kebijakan izin, lihat [Anggota dan peran](members-and-roles.md).

## Pengaturan umum

Buka **Settings › Workspace › General** untuk mengonfigurasi pengaturan bawaan global bagi tim Anda:

![Mengonfigurasi awalan kunci tugas bawaan dan peran anggota baru di Settings › Workspace › General](https://static-docs.nocobase.com/v3/studio/workspace-general-en-20261225.webp)

| Pengaturan | Deskripsi |
| --- | --- |
| Awalan kunci tugas | Awalan bawaan yang diterapkan pada proyek baru (misalnya, `NB` menghasilkan `NB-1`, `NB-2`, dan seterusnya). Setiap proyek dapat menimpa awalan ini di [Pengaturan proyek](../project/settings.md). Mengubah awalan global tidak mengganti nama tugas yang sudah ada |
| Peran bawaan anggota baru | Peran yang otomatis diberikan saat anggota menerima undangan dan bergabung ke ruang kerja untuk pertama kalinya (bawaannya **Member**). Peran ini diterapkan sekali saat bergabung dan dapat diubah atau dicabut kemudian di [Anggota dan peran](members-and-roles.md) |

> [!NOTE] Menghapus peran yang ditetapkan sebagai bawaan
> Jika suatu peran kustom sedang dipilih sebagai **Default role for new members**, ganti ke peran bawaan lain di halaman ini terlebih dahulu sebelum menghapusnya dari daftar peran.

## Label global

Buka **Settings › Workspace › Labels** untuk membuat dan mengelola label bersama yang tersedia di setiap proyek guna mengelompokkan tugas, menyaring tampilan, dan memantau metrik pengiriman.

![Membuat dan mengelola label bersama di Settings › Workspace › Labels](https://static-docs.nocobase.com/v3/studio/workspace-labels-en-20261225.webp)

- **Kelompokkan berdasarkan dimensi yang jelas**: Tetapkan sekumpulan label ringkas berdasarkan lini bisnis, modul, tingkat urgensi, atau jenis perubahan dengan warna berbeda agar rekan tim dapat menyaring dengan cepat di [Tugas saya](../use/my-tasks.md) dan **Development › Tasks**.
- **Sinkronisasi otomatis saat diedit**: Mengubah nama atau warna label langsung memperbarui semua tugas yang menggunakan label tersebut. Menghapus label hanya menghapus labelnya saja tanpa menghapus tugas apa pun.
- **Kelola dari CLI**: Anggota yang masuk ke `nb-studio` dengan izin yang sesuai juga dapat melihat dan mengelola label ruang kerja melalui `nb-studio label`. Lihat [Referensi CLI nb-studio](../reference/cli.md).
