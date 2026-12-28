---
title: Halaman dan menu
metaDescription: Pahami empat area antarmuka bawaan yang disertakan dalam templat awal NocoBase, pasang halaman bisnis atau bilah sisi ruang kerja khusus, susun menu secara bebas, dan minta agen coding menyesuaikan tata letak atau tema.
---

Empat area yang diperkenalkan di [Antarmuka aplikasi](../start/app-interface.md)—**Main menu, Top bar, System settings, dan Personal settings**—merupakan **tata letak bawaan yang disertakan dalam templat awal NocoBase**. Plugin bawaan maupun modul bisnis yang dibuat oleh agen coding Anda terpasang langsung ke area-area ini tanpa perlu mengubah kerangka kerja.

> [!TIP] Tata letak bawaan bebas Anda bentuk ulang
> Rangka empat area ini adalah titik awal, bukan batasan kaku. Jika Anda lebih menyukai navigasi atas, tata letak portal, shell kustom, atau tema yang benar-benar berbeda, cukup beri tahu agen coding Anda.

## Memasang halaman bawaan dan halaman bisnis

Baik plugin bawaan maupun halaman bisnis kustom terpasang pada empat area yang sama:

- **Halaman bisnis standar**: Modul seperti Pelanggan, Pesanan, atau Dasbor dipasang di **Main menu**; layar aturan pendampingnya masuk ke **System settings**; aksi lintas halaman masuk ke **Top bar**; opsi layanan mandiri masuk ke **Personal settings**.
- **Bilah sisi ruang kerja khusus untuk modul kompleks**: Modul kaya fitur seperti **Approvals** atau **Mailboxes** dapat menempati satu slot di menu utama lalu mengalihkan bilah sisi kiri ke navigasi ruang kerja khusus saat dibuka—menjaga menu utama tetap bersih tanpa bilah sisi ganda bertumpuk.

![Bilah sisi ruang kerja khusus Approvals menggantikan bilah sisi utama dengan tampilan spesifik modul dan lencana jumlah](https://static-docs.nocobase.com/v3/manual/foundation/pages-and-menus-workspace-v2.webp)

## Menyusun menu secara bebas

Definisi halaman dan penempatan menu dipisahkan di bawah `client/config/`, sehingga menata ulang menu tidak pernah menyentuh kode halaman maupun mengganggu pembaruan di masa mendatang:

- **Atur ulang menu utama**: Ubah urutan, kelompokkan, buat submenu yang dapat diciutkan, tambahkan pemisah, sesuaikan judul/ikon, atau sembunyikan entri.
- **Pindahkan antar area**: Naikkan halaman admin yang sering dipakai (seperti **Users** atau **Roles & permissions**) langsung ke menu utama, atau tambahkan **My chats** dan **Inbox** ke bilah sisi.
- **Sesuaikan bilah atas dan pengaturan**: Atur ulang urutan **System settings**/**Personal settings**, sembunyikan tombol bahasa/tema bila sudah ditetapkan tetap, atau tambahkan aksi akses cepat di bilah atas.

## Izin halaman dan menu

Navigasi tersinkronisasi otomatis dengan [Peran dan izin](roles-and-permissions.md):

- Admin memberikan visibilitas halaman di **Roles & permissions › Page access** (halaman bisnis dan admin yang belum diberikan izin hanya dapat diakses admin secara bawaan; **Personal settings** selalu tersedia bagi pengguna yang masuk untuk data miliknya sendiri).
- Entri tanpa izin otomatis disembunyikan dari menu, bilah atas, dan breadcrumb, grup kosong diciutkan, serta akses langsung via URL diblokir.
- **Batasan penting**: Menyembunyikan entri menu tidak mencabut izin, dan akses halaman hanya menjaga pembukaan layar—operasi baca, tulis, dan cakupan baris pada API ditegakkan secara independen oleh izin operasi bisnis.

## Minta Agen Coding Anda menyesuaikan halaman, menu, atau tata letak

```prompt
Tempatkan Pelanggan dan Pesanan di dalam submenu "Penjualan" yang dapat diciutkan di menu utama, lalu tambahkan halaman "Aturan penomoran pesanan" di bawah System settings. Izinkan peran Penjualan membuka Pelanggan dan Pesanan, dan jaga agar aturan penomoran hanya untuk admin.
```

```prompt
Naikkan Users dan Roles & permissions ke dalam grup "Tim" di menu utama, sembunyikan pemilih bahasa dan tema dari menu dropdown akun, lalu tambahkan tautan "Pusat bantuan" di bilah atas.
```

```prompt
Ubah tata letak bilah sisi kiri bawaan menjadi bilah navigasi horizontal atas dengan tata letak dasbor lebar dan tampilan korporat biru dongker. Bagikan rencana terlebih dahulu sebelum menyunting.
```

## Dokumentasi terkait

- Jelajahi empat area bawaan: [Antarmuka aplikasi](../start/app-interface.md)
- Branding, tema bawaan, dan gaya bilah sisi: [Tampilan](appearance.md)
- Izin halaman dan operasi bisnis: [Peran dan izin](roles-and-permissions.md)
- Jelajahi blok bisnis, formulir, dan komponen tabel bawaan: [Pustaka komponen UI](ui-components.md)
- Referensi pengembang: [Pengembangan › Halaman dan menu](../../develop/app/client/pages-and-menus.md)
