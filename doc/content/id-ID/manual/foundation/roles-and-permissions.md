---
title: Peran dan izin
metaDescription: Pahami model otorisasi terpadu NocoBase—akses halaman, operasi bisnis, cakupan tingkat baris, izin baca/tulis tingkat bidang, aturan bawaan/berbagi/pembatasan, tinjauan perubahan sebelum simpan, dan pemeriksaan izin yang berlaku bersama untuk manusia, kunci API, dan agen bisnis.
---

**Peran dan izin** menyediakan satu model otorisasi terpadu yang mencakup menu dan halaman, operasi bisnis, **cakupan data tingkat baris**, **izin baca/tulis tingkat bidang**, serta konfirmasi manusia untuk aksi berisiko tinggi. Permintaan dari browser, [agen bisnis](business-agents.md), [CLI aplikasi](cli-and-mcp.md), dan [kunci API](api-keys.md) semuanya melewati pemeriksaan sisi server yang sama, dengan aturan baris dan bidang ditegakkan langsung pada lapisan kueri basis data.

- **Akses admin**: **System settings › Roles & permissions** (`/main/settings/roles`)

## Model izin terpadu

| Subjek | Sumber izin | Akses halaman | Cakupan data tingkat baris | Aksi `humanOnly` |
| --- | --- | --- | --- | --- |
| **Peran (manusia)** | Satu atau lebih peran yang diberikan (**gabungan** antar peran) | **Ya** | Cakupan peran digabungkan dengan aturan data | **Diizinkan** (sesi browser) |
| **Kunci API** | Kunci pribadi = izin pengguna ∩ cakupan terpilih; Kunci sistem = set izin khusus | Tidak | Kunci pribadi mengikuti pengguna dan dapat dipersempit lagi; kunci sistem mengabaikan cakupan "milik saya" namun tetap mematuhi aturan pembatasan | **Diblokir** |
| **Agen bisnis** | Mengikuti operasi bisnis pengguna yang memanggilnya secara bawaan (kecuali System settings), opsional dibatasi oleh batas atas kustom | Tidak | Selalu mewarisi cakupan anggota yang memanggil | **Diblokir** |

Operasi berisiko tinggi seperti menyunting peran, mengelola kunci API, menghapus pengguna, atau membatalkan pesanan penting ditandai sebagai **`humanOnly`** sehingga hanya manusia yang masuk di browser yang dapat menjalankannya—tidak pernah oleh kunci API maupun agen bisnis.

## Peran dan dimensi izin

![System settings › Roles & permissions: 1 tab tingkat atas, 2 daftar peran, 3 empat dimensi izin, 4 operasi bisnis dan cakupan tingkat baris](https://static-docs.nocobase.com/v3/manual/foundation/roles-editor-v2.webp)

Cocokkan setiap area pada tangkapan layar di atas:

1. **Roles / Data rules / Permission check**: Mengonfigurasi izin dasar peran, menambahkan lapisan berbagi lintas tim atau batas atas, serta mendiagnosis akses efektif untuk anggota atau kunci API mana pun.
2. **Daftar peran**: Peran bawaan **System administrator (`root`)** memegang akses penuh (minimal satu anggota harus tetap ditetapkan) dan **Member (`member`)** memegang izin dasar—berikan operasi bisnis sensitif pada peran bisnis khusus (seperti perwakilan penjualan, manajer penjualan, keuangan).
3. **Empat dimensi**:
   - **Page access**: Mengontrol visibilitas menu dan akses URL langsung (khusus peran); menyembunyikan halaman yang tidak dicentang dan memblokir kunjungan langsung tanpa membatasi data API.
   - **Business operations**: Menegakkan akses API sisi server dan basis data.
   - **System settings**: Mendelegasikan modul admin tertentu (misalnya hanya Notifikasi dan Tugas terjadwal).
   - **Members**: Mengelola keanggotaan peran (berbagi data dengan [Pengguna](users.md), berlaku seketika); perubahan pada tiga tab lainnya membuka **Review & save** terlebih dahulu, menampilkan setiap izin yang ditambahkan, dihapus, atau diperluas serta menandai perubahan berisiko tinggi sebelum diterapkan.
4. **Operasi, cakupan baris, dan izin bidang**:
   - **Cakupan tingkat baris**: Pilih cakupan baris langsung pada setiap operasi—tersedia bawaan: **All records, Records I own, Records I created, My departments, My departments and subdepartments, Custom filter, Specific records**, atau tautkan aksi ke cakupan tampilan (**Same as view**). Pada tangkapan layar untuk `sales_rep`, Orders dan Customers dibatasi ke **Records I own**, Edit ditautkan ke **Same as view**, dan **Approve** ditandai **Sensitive** serta dibiarkan tidak dicentang.
   - **Izin tingkat bidang**: Mengatur **bidang yang boleh dibaca dan ditulis secara terpisah untuk tiap operasi** (lihat, buat, sunting, ekspor)—misalnya menyembunyikan `costPrice` dan `margin` saat perwakilan penjualan melihat pesanan, atau hanya mengizinkan penyuntingan catatan sambil mengunci harga akhir. Aturan bidang dipangkas atau diblokir di server sehingga UI, API, ekspor, dan agen berperilaku identik.

## Aturan data

Ketika cakupan peran saja belum cukup untuk menyatakan akses dasar, berbagi lintas tim berbasis kondisi atau rekaman tertentu, maupun batas atas ketat, beralihlah ke **Data rules**:

> **Baris efektif = (Default access + Cakupan peran + Sharing rules) ∩ Restriction rules**

Prasyarat: **Aturan data tidak pernah memberikan izin aksi**—pengguna tetap harus sudah memiliki operasi terkait (seperti `Orders › View`).

![System settings › Roles & permissions › Data rules menampilkan Default access, Sharing rules, dan Restriction rules](https://static-docs.nocobase.com/v3/manual/foundation/roles-data-rules-v2.webp)

- **Default access (baris dasar)**: Misalnya, siapa pun yang memiliki `Orders › View` dapat melihat pesanannya sendiri, atau semua orang dapat membaca pengumuman yang dipublikasikan—cukup dikonfigurasi sekali alih-alih per peran. Karena digabungkan dengan cakupan peran, menyetelnya ke "All records" tidak dapat dipersempit lagi hanya melalui peran.
- **Sharing rules (berbagi berbasis kondisi atau rekaman tertentu)**: Bagikan rekaman yang memenuhi **kondisi filter** (seperti semua pesanan wilayah Timur di atas `$500k` dibagikan secara berkelanjutan kepada direktur enterprise) atau **rekaman tertentu** (seperti tiga pesanan utama yang dibagikan kepada pimpinan purnajual selama pengiriman akhir bulan) kepada pengguna atau peran terpilih tanpa membuka seluruh tabel (tidak dapat membagikan "All records").
- **Restriction rules (batas atas mutlak, prioritas tertinggi)**: Misalnya, peserta magang yang diberi peran Penjualan tidak boleh melihat kontrak yang diarsipkan atau rahasia—tambahkan aturan pembatasan yang **menetapkan apa yang tetap diizinkan** (seperti `status ≠ archived`); apa pun di luar itu ditolak oleh server, mengesampingkan semua peran dan aturan berbagi.

## Pemeriksaan izin

Saat seseorang melaporkan rekaman yang tidak muncul—atau ketika mengaudit kunci API maupun modul baru—buka **Permission check** (khusus administrator sistem):

![System settings › Roles & permissions › Permission check memeriksa akses efektif dan konsistensi halaman/operasi](https://static-docs.nocobase.com/v3/manual/foundation/roles-permission-check-v2.webp)

- **Check access**: Pilih anggota, kunci sistem, atau kunci pribadi mana pun untuk memeriksa izin efektif serta konsistensi halaman dan operasi (misalnya halaman diizinkan tanpa operasi lihatnya). Klik **Why?** pada item mana pun untuk melacak peran, aturan data, atau blokir `humanOnly` yang berlaku.
- **Configuration health**: Memindai izin usang, sumber daya yang tidak terpasang, atau rute tanpa judul.

## Minta Agen Coding Anda mendeklarasikan izin bisnis

Halaman tanpa izin yang dideklarasikan secara bawaan hanya dapat diakses administrator sistem, cakupan baris dikompilasi ke dalam kueri basis data, dan `pnpm nocobase authorization check` secara statis menangkap penjaga izin yang terlewat:

```prompt
Bangun modul Kontrak:
Spesialis hukum hanya dapat melihat dan menyunting kontrak miliknya sendiri; manajer hukum dapat melihat seluruh kontrak di departemen dan subdepartemennya.
Tandai "Batalkan kontrak" sebagai berisiko tinggi dan khusus manusia untuk manajer hukum (diblokir untuk kunci API dan agen bisnis), serta jangan kaitkan izin kontrak ke peran bawaan Member.
```

## Dokumentasi terkait

- Kelola akun dan penetapan peran: [Pengguna](users.md)
- Cakupan baris berbasis departemen: [Organisasi](organization.md)
- Kredensial pribadi dan sistem: [Kunci API](api-keys.md)
- Menyembunyikan menu vs. mencabut akses: [Halaman dan menu](pages-and-menus.md)
- Referensi pengembang: [Develop › Permissions](../../core/using-plugins/authorization/permissions.md)
