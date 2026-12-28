---
title: Multi-portal
metaDescription: "Atur beberapa portal bisnis dalam satu aplikasi NocoBase Enterprise: batas kapabilitas, siklus hidup portal dan pencopotan aman, pengalih My portals, izin peran dan API key 3 tingkat, serta prompt agen coding."
minimumEdition: enterprise
---

Gunakan **Multi-portal** ketika satu aplikasi NocoBase 3 melayani beberapa lini bisnis—seperti Inventaris, Pesanan, dan Aset—yang masing-masing membutuhkan merek, halaman beranda, dan navigasi sendiri, sambil tetap berbagi satu direktori pengguna, runtime, dan jadwal rilis.

## Batas kapabilitas

Saat memasuki suatu portal, bingkai aplikasi beralih ke tata letak, logo, dan menu navigasi portal tersebut, sementara tombol aksi bersama di kanan atas (kotak masuk, Business Agent, dan menu akun) tetap tersedia:

::figure architecture-style+architecture-portals | Beberapa portal bisnis berjalan dalam satu aplikasi dengan autentikasi dan runtime bersama.

- **Identitas dan rilis bersama**: Semua portal berbagi pengguna, peran, konfigurasi, dan runtime, serta di-build, di-deploy, dan di-upgrade bersama-sama sebagai satu aplikasi.
- **Bukan batas isolasi tenant**: Portal menata ruang kerja bisnis di dalam satu aplikasi; akses data tetap dikendalikan oleh izin peran dan cakupan data (aplikasi Anda tetap dapat terhubung ke beberapa [basis data](../foundation/database.md)). Jika Anda membutuhkan basis kode, basis data, dan jadwal rilis yang terpisah, gunakan [Multi-app](multi-app.md) atau [Multi-tenant](multi-tenant/overview.md).

## Mengaktifkan Multi-portal dan mengelola siklus hidup

Multi-portal merupakan kapabilitas Enterprise (dapatkan lisensi komersial melalui NocoBase Customer Portal). Mulailah proyek baru dari templat Multi-portal, atau minta agen coding Anda di dalam aplikasi Enterprise yang sudah ada untuk mengaktifkan Multi-portal dan menyiapkan struktur portal bisnis yang Anda butuhkan.

**Settings › Portals** mengelola setiap portal yang terdaftar di kode sumber aplikasi (portal dibundel bersama aplikasi Anda, bukan diunduh secara dinamis dari toko eksternal):

![Daftar Settings › Portals dengan filter All, Enabled, Disabled, dan Not installed yang menampilkan Inventory dan Orders aktif serta Assets belum terpasang](https://static-docs.nocobase.com/v3/manual/platform/multi-portal-settings.webp)

Gunakan menu aksi di setiap baris untuk mengelola siklus hidup portal:

| Status | Aksi tersedia | Perilaku & jaminan |
| --- | --- | --- |
| **Not installed** | **Install** | Memeriksa dependensi dan menjalankan tugas inisialisasi basis data, lalu mengaktifkan portal secara otomatis |
| **Enabled** | **Open**, **Disable**, **Uninstall** | **Disable** langsung memblokir akses untuk semua anggota, API key, dan agen sambil mempertahankan data serta izin peran agar dapat diaktifkan kembali seketika |
| **Disabled** | **Enable**, **Uninstall** | Memulihkan akses masuk dengan seluruh izin peran dan API key sebelumnya tetap utuh |
| **Failed** | **Retry** | Melanjutkan pemulihan dari langkah yang gagal setelah masalah dependensi atau basis data diperbaiki |

> [!NOTE] Mencopot portal tetap menyimpan data bisnis
> **Mencopot (Uninstall) portal** akan menutup titik masuknya dan menghentikan sumber daya runtime sambil **menyimpan seluruh data bisnis, konfigurasi, dan riwayat migrasi** agar dapat dipasang ulang di kemudian hari. Jika portal lain yang terpasang bergantung padanya, platform akan memblokir pencopotan hingga portal yang bergantung tersebut dihapus lebih dulu.

## Membuka dan berpindah melalui My portals

Anggota yang sudah masuk membuka **My portals** dari bilah samping utama untuk melihat kartu setiap portal aktif yang boleh mereka akses; administrator juga mendapatkan pintasan **Portals** di kanan atas menuju halaman pengelolaan:

![Halaman My portals yang menampilkan kartu portal aktif Inventory dan Orders yang dapat dimasuki anggota yang sedang login](https://static-docs.nocobase.com/v3/manual/platform/multi-portal-my-portals.webp)

Klik kartu mana pun untuk masuk ke ruang kerja khusus portal tersebut:

![Ruang kerja portal Inventory dengan logo sendiri, pengalih portal, halaman bilah samping yang diizinkan, serta kontrol header aplikasi bersama](https://static-docs.nocobase.com/v3/manual/platform/multi-portal-workspace.webp)

- Bagian kiri atas menampilkan merek portal tersebut dan **pengalih portal**, memungkinkan anggota melompat langsung antar-portal yang diizinkan atau kembali ke **My portals**.
- Bilah samping otomatis menyembunyikan halaman yang tidak boleh dibuka anggota. Jika semua halaman yang diizinkan memerlukan parameter rekaman tertentu, portal akan membuka halaman arahan yang membantu anggota menuju tautan rekaman mereka.
- Bagian kanan atas tetap menampilkan notifikasi bersama, email, Business Agent, dan pengaturan pribadi aplikasi.

## Izin portal

Portal menggunakan kembali [Peran & izin](../foundation/roles-and-permissions.md) milik aplikasi—tidak diperlukan akun terpisah. Portal yang baru dipasang **secara default hanya terlihat oleh administrator sistem** hingga izinnya diberikan secara eksplisit.

Di **Settings › Roles & permissions**, pilih peran, buka tab **Portals**, lalu pilih portal di bagian atas untuk mengatur **sakelar utama beserta dua sub-tab**:

1. **Sakelar utama**: Mengatur apakah peran tersebut boleh masuk ke portal ini sama sekali. Mematikannya akan menyembunyikan portal dari **My portals** dan pengalih portal, serta memblokir setiap halaman dan rute API sambil **menyimpan pilihan kotak centang yang ada** jika Anda mengaktifkannya lagi nanti.
2. **Page access** (Akses halaman): Mengatur halaman mana saja yang boleh dibuka peran tersebut. Centang halaman satu per satu atau aktifkan **All pages** (otomatis mencakup halaman baru yang ditambahkan ke portal ini nanti). Mengaktifkan sakelar utama tanpa memberikan minimal satu halaman tetap menolak akses masuk.

![Roles & permissions › Portals › Page access yang menampilkan pilihan portal, sakelar utama Inventory, All pages, dan kotak centang halaman individual](https://static-docs.nocobase.com/v3/manual/platform/multi-portal-role-pages.webp)

3. **Business operations** (Operasi bisnis): Mengatur aksi sumber daya yang dideklarasikan di sisi server (lihat, buat, ubah, hapus, dsb.) serta cakupan data di dalam portal. Jika peran diberi akses ke suatu halaman tanpa aksi lihat (view) yang sesuai, UI akan menandai celah tersebut agar Anda dapat memperbaikinya dengan cepat.

![Roles & permissions › Portals › Business operations yang menampilkan aksi sumber daya di dalam portal Inventory](https://static-docs.nocobase.com/v3/manual/platform/multi-portal-role-operations-v2.webp)

- **Akses admin vs. bisnis**: Izin untuk memasang, menonaktifkan, atau mencopot portal berada di bawah izin **System settings** milik peran dan dibatasi hanya untuk sesi pengguna interaktif.
- **Izin portal untuk API key**: [API key](../foundation/api-keys.md) bercakupan terbatas dapat diberi **sakelar utama** dan **Business operations** milik suatu portal (tidak pernah diberi akses halaman maupun pengelolaan portal). API key tidak pernah melampaui izin pembuatnya dan diverifikasi langsung pada setiap permintaan terhadap status portal serta izin pembuatnya.

## Build dan upgrade bersama aplikasi

Portal dirilis dan di-upgrade sebagai bagian dari aplikasi induk, bukan berversi secara terpisah. Saat melakukan upgrade basis data aplikasi, hanya portal yang berstatus **terpasang** yang menjalankan migrasi inkremental; portal yang belum terpasang tidak disentuh. Pertahankan kode sumber dan migrasi milik portal yang dinonaktifkan atau dicopot agar pemeriksaan dan pemasangan ulang di masa depan berjalan mulus.

## Minta agen coding Anda menambah dan memperluas portal

Jelaskan ruang kerja bisnis Anda dengan bahasa sehari-hari, lalu biarkan agen coding menyiapkan portal, halaman, dan izinnya:

```prompt
Aktifkan Multi-portal di aplikasi Enterprise ini dan tambahkan portal "Inventory":
- Sertakan halaman Overview, Materials, dan Warehouses menggunakan pola tabel dan drawer standar aplikasi kami;
- Pisahkan operasi "View materials", "Create stock-in", dan "Manage warehouses" agar staf gudang dapat melihat dan mencatat barang masuk, sedangkan tim keuangan hanya memiliki akses baca.
```

## Dokumentasi terkait

- Bandingkan Multi-portal, Multi-app, dan Multi-tenant: [Ringkasan platform](overview.md)
- Pisahkan aplikasi independen atau instance pelanggan: [Multi-app](multi-app.md), [Multi-tenant](multi-tenant/overview.md)
- Konfigurasi izin peran dan API key: [Peran & izin](../foundation/roles-and-permissions.md), [API key](../foundation/api-keys.md)
- Referensi pengembangan portal: [Pengembangan › Kapan membuat portal](../../develop/portal/start/when-to-write.md)
