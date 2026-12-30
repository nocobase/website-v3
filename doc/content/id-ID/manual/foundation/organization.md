---
title: Organisasi
metaDescription: Kelola pohon departemen, keanggotaan utama dan rangkap, kepala departemen, serta jabatan di System settings › Departments, ditambah bagan organisasi Enterprise, jalur pelaporan, impor Excel, log perubahan, dan impor organisasi berbahasa alami bersama agen coding.
---

**Organisasi** memelihara satu direktori bersama untuk departemen, keanggotaan, jabatan, dan jalur pelaporan. Setelah dikelola di sini, bidang formulir departemen pemilik, cakupan "My departments / My departments and subdepartments" di [Peran dan izin](roles-and-permissions.md), serta perutean "Kepala departemen / Atasan" pada persetujuan semuanya tetap sinkron secara otomatis.

- **Akses admin**: **System settings › Departments** (`/main/settings/department/members`)
- **Edisi**: Pohon departemen, keanggotaan, kepala departemen, dan jabatan tersedia di Community ke atas; **Bagan organisasi, jalur pelaporan atasan langsung, impor massal Excel, dan log perubahan** memerlukan Enterprise.

## Departemen, keanggotaan, dan jabatan

Anggota berasal dari [Pengguna](users.md) (akun layanan dan kunci API sistem tidak dapat bergabung ke departemen):

![System settings › Departments: 1 tab termasuk tampilan Enterprise, 2 pohon departemen bertingkat, 3 anggota dan jabatan, 4 impor Excel dan tambah anggota](https://static-docs.nocobase.com/v3/manual/foundation/departments-members-v2.webp)

1. **Tab**: Community menyertakan **Departments & members** dan **Job titles**; Enterprise menambahkan **Org chart**, **Reporting**, dan **Change log**.
2. **Pohon departemen**: Kedalaman tak terbatas dan mendukung banyak departemen tingkat atas (nama tidak boleh mengandung `/`). Setiap simpul menampilkan jumlah anggota unik termasuk subdepartemen, dilengkapi filter cepat untuk pengguna yang belum ditempatkan. Menghapus departemen akan memandu pengalihan anggota dan rekaman historis.
3. **Anggota & jabatan**:
   - **Keanggotaan utama & rangkap**: Seorang anggota dapat tergabung di beberapa departemen, dengan tepat satu **departemen utama** (dipakai sebagai titik awal pencarian atasan).
   - **Kepala departemen**: Nol atau lebih kepala per departemen untuk perutean persetujuan—ditandai sebagai kepala departemen **tidak memberikan izin data tambahan**.
   - **Jabatan**: Katalog jabatan bersama; anggota dapat memegang jabatan berbeda di tiap departemen, dan jabatan yang masih digunakan dapat dinonaktifkan alih-alih dihapus.
4. **Penambahan & impor massal**: Tambahkan anggota lewat UI, impor buku kerja Excel pada edisi Enterprise, atau minta agen coding Anda dengan bahasa alami untuk mengimpor daftar karyawan yang sudah ada maupun menyinkronkannya dari HR / Feishu / DingTalk.

### Cakupan data departemen dan perutean persetujuan

- **Cakupan data**: Setiap tabel bisnis yang memiliki kolom departemen pemilik (`departmentId`) otomatis membuka opsi **My departments** dan **My departments and subdepartments** di [Peran dan izin](roles-and-permissions.md).
- **Menemukan kepala departemen & atasan**: Perutean persetujuan dan alur kerja mencari kepala departemen utama pemohon, lalu menelusuri ke atas pohon ke induk terdekat yang memiliki kepala departemen jika belum ditetapkan secara langsung.

## Kemampuan Enterprise

Mengaktifkan plugin organisasi Enterprise tetap mempertahankan departemen dan izin yang sudah ada sekaligus menambahkan empat kemampuan:

- **Bagan organisasi**: Visualisasi interaktif dari atas ke bawah yang menandai departemen dengan **No head**, dilengkapi fokus cabang dan ekspor PNG/SVG berlatar terang yang bersih.

![Org chart Enterprise memvisualisasikan departemen, kepala departemen, dan jumlah anggota aktif dengan fokus cabang serta ekspor PNG/SVG](https://static-docs.nocobase.com/v3/manual/foundation/departments-org-chart-v2.webp)

- **Jalur pelaporan & atasan langsung**: Di samping **atasan departemen (garis penuh)** yang diturunkan otomatis, tetapkan hingga 10 **atasan langsung (garis putus-putus)** untuk pelaporan matriks atau lintas departemen. Setiap perubahan **memblokir rantai pelaporan melingkar** dengan menampilkan rantai lengkapnya; periksa seluruh rantai ke atas milik siapa pun di tab **Reporting**.

![Bagan Reporting menampilkan garis penuh untuk atasan departemen dan garis putus-putus untuk atasan langsung lintas departemen](https://static-docs.nocobase.com/v3/manual/foundation/departments-reporting-v2.webp)

- **Impor massal Excel**: Memvalidasi seluruh buku kerja sebelum menerapkan perubahan secara atomik—kesalahan mencegah penulisan parsial dan menghasilkan berkas galat beranotasi.
- **Log perubahan & ekspor**: Mencatat secara otomatis setiap perubahan departemen, anggota, kepala departemen, jabatan, jalur pelaporan, dan impor, dapat dicari berdasarkan operator, tanggal, dan jenis dengan dukungan ekspor.

## Izin admin

Di [Peran dan izin](roles-and-permissions.md), `department.read` memberikan akses baca-saja untuk melihat departemen, jabatan, dan rantai pelaporan; `department.manage` memberikan hak ubah struktur, atasan langsung, impor massal, serta melihat dan mengekspor log perubahan.

## Minta Agen Coding Anda mengimpor atau menghubungkan departemen

Selain menyunting lewat UI atau mengunggah Excel, serahkan bagan organisasi, daftar CSV/Excel, atau direktori HR Anda kepada agen coding untuk diimpor langsung maupun dihubungkan ke persetujuan dan izin:

```prompt
Impor org-roster.csv dari direktori proyek ke departemen dan pengguna aplikasi ini:
Buat pohon departemen bertingkat, buat akun anggota, lalu tetapkan departemen utama/rangkap, jabatan, dan kepala departemen. Tampilkan pratinjau ringkasan sebelum diterapkan.
```

```prompt
Tambahkan bidang departemen pemilik pada Pesanan Penjualan dengan nilai bawaan departemen utama pembuatnya.
Manajer penjualan dapat melihat pesanan di departemen dan subdepartemennya; pesanan di atas $500k masuk ke kepala departemen terlebih dahulu, lalu ke manajer langsung.
```

## Dokumentasi terkait

- Kelola akun anggota dan peran: [Pengguna](users.md)
- Menyinkronkan departemen dan departemen utama dari LDAP / Active Directory: [Sinkronisasi pengguna](user-sync.md)
- Konfigurasi cakupan baris berbasis departemen: [Peran dan izin](roles-and-permissions.md)
- Referensi pengembang: [Pengembangan › Service token](../../develop/reference/service-tokens.md)
