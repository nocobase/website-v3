---
title: Tampilan
metaDescription: "White-label aplikasi NocoBase Anda dengan nama merek, logo, bahasa default, tema, dan tata letak sidebar sendiri secara online, atau minta agen coding Anda menyesuaikan warna merek, tata letak, dan tema kustom."
---

**Tampilan** memungkinkan Anda melakukan white-label pada aplikasi dengan aset merek sendiri (nama aplikasi, logo, favicon, watermark, dan tampilan halaman masuk), mengatur bahasa default serta tema terang/gelap untuk seluruh situs, dan mengonfigurasi gaya sidebar serta penempatan menu. Pembaruan branding harian langsung diterapkan dari System settings tanpa perlu restart; sedangkan penyesuaian warna merek, tata letak, atau preset tema kustom yang lebih mendalam dapat diatur langsung oleh agen coding Anda.

- **Akses admin**: **System settings › Appearance** (`/main/settings/appearance`)

## Aset merek dan pengaturan default seluruh situs

![System settings › Appearance: 1 nama aplikasi dan bahasa default, 2 logo, favicon, dan watermark, 3 pratinjau langsung](https://static-docs.nocobase.com/v3/manual/foundation/appearance-settings-v2.webp)

1. **Nama aplikasi & bahasa default**: Nama aplikasi tampil di tab browser, layar masuk, dan header sidebar; bahasa default menentukan bahasa awal bagi pengunjung baru dan anggota yang belum mengatur preferensi pribadi.
2. **Logo, favicon & watermark**: Unggah logo mode terang/gelap dalam kondisi terbuka dan diciutkan sesuai kebutuhan (varian yang tidak diunggah otomatis menggunakan fallback); **mengonfigurasi logo kustom secara otomatis menyembunyikan panel promo NocoBase di halaman masuk**. Anda juga dapat mengganti favicon dan watermark (hingga 2 MB pada disk default [Penyimpanan file](file-storage.md), atau melalui path `public/` / URL HTTPS).
3. **Pratinjau langsung**: Tinjau mode terang/gelap serta sidebar terbuka/diciutkan secara langsung sebelum menyimpan, tanpa mengubah kode atau melakukan restart. Di bawahnya, atur skema warna default (Light / Dark / System) dan preset tema (**Compact** / **Spacious** bawaan ditambah tema kustom apa pun yang ditambahkan agen coding Anda).

> [!NOTE] Preferensi pribadi tetap diprioritaskan
> Mengubah pengaturan default seluruh situs tidak akan menimpa pilihan bahasa, skema warna, atau tema yang telah disimpan anggota di **Personal settings › Preferences**.

## Gaya sidebar, penempatan menu, dan footer

- **Gaya sidebar**: Pilih **Inset**, **Floating**, atau **Flush** di desktop (di perangkat seluler selalu menggunakan drawer).
- **Penempatan menu**: Letakkan System settings di kiri bawah sidebar, bilah kanan atas, atau sembunyikan (catat `/main/settings` sebelum menyembunyikannya); buka Personal settings sebagai halaman penuh atau dialog overlay.
- **Footer sidebar**: Edisi Community menampilkan footer default NocoBase; **Professional dan Enterprise** dapat mengatur judul, subjudul, dan teks tautan kustom.

Setiap perubahan yang dilakukan secara online mendukung **Reset to default** sekali klik untuk kembali ke `config.yml` atau nilai bawaan, dan penyuntingan bersamaan akan memunculkan konfirmasi sebelum menimpa data. Bidang yang hanya bisa dibaca menandakan izin lihat saja, penyimpanan konfigurasi basis data yang dinonaktifkan, kunci dari variabel lingkungan / `config.locked`, atau sintaks ringkas di `config.yml` (seperti satu baris `logo: /logo.svg`).

## Minta agen coding Anda menyesuaikan warna, tata letak, atau tema

Saat Anda ingin **mengubah warna utama merek, menyesuaikan tipografi atau radius sudut, merombak tata letak default, atau menambahkan preset tema kustom**, cukup sampaikan langsung ke agen coding Anda:

```prompt
Ubah warna utama merek menjadi hijau hutan tua untuk mode terang dan gelap, pastikan kontrasnya tajam pada tombol dan item navigasi aktif.
```

```prompt
Tambahkan preset tema kustom bernama "Warm Slate" dengan radius sudut lebih besar serta palet terang/gelap agar bisa dipilih di Appearance dan Personal preferences.
```

## Dokumentasi terkait

- Mengatur menu dan menyesuaikan tata letak: [Halaman dan menu](pages-and-menus.md)
- Disk default untuk aset merek yang diunggah: [Penyimpanan file](file-storage.md)
- Prioritas dan penguncian konfigurasi: [Konfigurasi](../operations/configuration.md)
- Referensi pengembang: [Develop › Themes and styles](../../core/developing-apps/themes-and-styles.md)
