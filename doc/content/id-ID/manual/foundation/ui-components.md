---
title: Pustaka komponen UI
metaDescription: "Pahami NocoBase UI Library dan hubungannya dengan templat bawaan: komponen sumber shadcn Registry serta blok bisnis yang secara otomatis ditemukan, dipasang, disusun, dan disesuaikan oleh agen coding."
---

**[NocoBase UI Library](https://ui.nocobase.com/)** menyediakan komponen React dan blok bisnis sumber terbuka untuk aplikasi perusahaan, yang didistribusikan melalui **shadcn Registry**. Alih-alih mengunci Anda dalam paket tertutup, memasang komponen akan menyalin **kode sumber yang mudah dibaca dan dapat diedit** langsung ke aplikasi Anda sehingga agen coding Anda dapat menyusun halaman dengan cepat dan menyesuaikan setiap detail secara leluasa.

- **Pratinjau langsung**: Kunjungi **[ui.nocobase.com](https://ui.nocobase.com/)** untuk menguji setiap komponen dan blok bisnis pada tampilan desktop, tablet, dan seluler dalam tema terang maupun gelap.

![Pratinjau NocoBase UI Library yang menampilkan kategori komponen bisnis di sisi kiri, kanvas komponen langsung, serta perintah instalasi yang dapat disalin dan pengalih viewport di bagian atas](https://static-docs.nocobase.com/v3/manual/foundation/ui-library-overview.webp)

## Hubungannya dengan templat bawaan

Tata letak bawaan yang diperkenalkan di [Antarmuka aplikasi](../start/app-interface.md) dan [Halaman dan menu](pages-and-menus.md) disusun langsung dari pustaka ini. Setiap aplikasi baru sudah dilengkapi dengan:

- **Kerangka aplikasi dan perancah halaman**: Kerangka empat area (menu utama, menu atas, pengaturan sistem, pengaturan pribadi) ditambah kontainer halaman, header, tabel data, dialog, drawer, dan halaman turunan.
- **Blok bisnis umum**: Formulir masuk, tata letak login terpisah, persetujuan perangkat, serta kontrol unggah, daftar, dan pratinjau file.
- **Primitif dan token tema**: Primitif shadcn UI standar yang terhubung ke variabel tema terang dan gelap yang dikelola lewat [Tampilan](appearance.md).
- **Registry dan MCP siap pakai**: Registry resmi `@nocobase`, Skills, dan server MCP shadcn sudah terkonfigurasi sejak awal sehingga agen coding Anda dapat mencari dan memasang blok tambahan secara otomatis.

![Halaman pesanan penjualan yang disusun dengan templat bawaan dan komponen NocoBase UI, menggabungkan navigasi, filter, tabel data, lencana status, dan aksi](https://static-docs.nocobase.com/v3/manual/start/first-feature-orders-v2.webp)

Karena kerangka, perancah, dan blok tersebut tersimpan sebagai file sumber standar di repositori Anda, tata letak bawaan hanyalah titik awal—Anda dapat meminta agen coding kapan saja untuk menyesuaikan gaya, beralih ke navigasi atas, atau membangun ulang layar dari prototipe HTML.

## Komponen dan blok yang disertakan

Selain primitif shadcn standar, [NocoBase UI Library](https://ui.nocobase.com/) menyediakan komponen bisnis tingkat tinggi untuk berbagai skenario inti perusahaan:

| Kategori | Contoh komponen | Penggunaan umum |
| --- | --- | --- |
| **Perancah halaman & tampilan data** | Page container, page header, data table, route dialog, route drawer, record link | Tampilan daftar yang konsisten, bilah filter, editor drawer/modal, dan halaman detail |
| **UI Agen Bisnis** | Agent chat, agent queue, run history, composer, agent picker | Menyematkan panel chat, antrean agen langsung, riwayat eksekusi, atau input kustom ke ruang kerja |
| **Persetujuan & siklus hidup** | Approval progress, timeline, action bar, lifecycle status bars | Menampilkan tahap persetujuan, riwayat transisi, dan bilah aksi pada rekaman bisnis |
| **Autentikasi & otorisasi** | Sign-in forms, auth methods, centered/split login layouts, device approval, permission editor, role list | Menyesuaikan alur masuk atau menggunakan ulang layar peran dan izin di modul domain |
| **File, kotak masuk & pusat tugas** | File upload & preview, in-app inbox, notification logs, task center | Melampirkan pratinjau dokumen pada kontrak atau menampilkan notifikasi dan tugas asinkron di mana saja |

## Cara agen coding Anda menggunakannya

Anda tidak perlu menghafal nama komponen atau menjalankan perintah instalasi secara manual:

1. **Gunakan ulang komponen aplikasi yang ada terlebih dahulu**: Menjaga konsistensi tabel, header, dialog, serta tema terang/gelap di seluruh layar.
2. **Tarik blok resmi sesuai kebutuhan**: Mencari di registry `@nocobase` melalui MCP ketika sebuah fitur membutuhkan blok seperti linimasa persetujuan, pratinjau file, atau antrean agen, lalu menyalin kode sumbernya serta menghubungkan rute dan terjemahan.
3. **Hubungkan ke API nyata dan sesuaikan secara bebas**: Blok UI hanya menangani tampilan dan interaksi (menyembunyikan tombol tidak pernah menggantikan otorisasi server). Agen coding Anda menghubungkannya ke API nyata serta [peran dan izin](roles-and-permissions.md), lalu menyesuaikan kode sumbernya agar cocok dengan alur kerja Anda.

## Minta agen coding Anda menyusun atau menyesuaikan komponen UI

```prompt
Tambahkan bilah progres persetujuan, linimasa persetujuan, serta bagian unggah/pratinjau file ke halaman detail Kontrak Pembelian. Gunakan ulang komponen aplikasi yang ada dan blok persetujuan/file dari NocoBase UI Library, hubungkan ke API persetujuan kontrak dan penyimpanan file kami, serta pastikan mendukung tema terang dan gelap.
```

```prompt
Saya lebih suka tata letak tabel yang lebih padat: perkecil tinggi baris daftar bawaan, buat header tetap menempel saat digulir, dan tambahkan bilah filter atas yang konsisten di seluruh halaman daftar. Perbarui halaman Pesanan terlebih dahulu agar saya bisa meninjaunya.
```

## Dokumentasi terkait

- Kerangka bawaan empat area dan pengelolaan menu: [Halaman dan menu](pages-and-menus.md)
- Branding langsung, tema bawaan, dan gaya sidebar: [Tampilan](appearance.md)
- Buat prototipe layar dalam HTML sebelum implementasi: [Pengembangan berkelanjutan](../agent/workflow.md)
- Referensi pengembang untuk konvensi komponen dan tata letak: [Develop › UI components and interactions](../../core/developing-apps/pages-and-interactions.md) · [Develop › Page layouts](../../core/developing-apps/page-layouts.md)
