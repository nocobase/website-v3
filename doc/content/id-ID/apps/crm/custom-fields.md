---
title: "Field kustom"
description: "Tambahkan field Anda sendiri ke perusahaan dan kontak di NocoCRM tanpa menulis kode, lalu gunakan di formulir, filter, impor dan ekspor, serta AI."
---

Jika field bawaan untuk perusahaan dan kontak belum mencukupi, administrator dapat menambahkannya tanpa mengubah kode apa pun—misalnya tingkat pelanggan, tautan pengumuman tender, atau tanggal kontak pertama.

![Halaman Custom fields yang menampilkan daftar field kustom perusahaan](https://static-docs.nocobase.com/v3/apps/crm/custom-fields.webp)

## Menambahkan field

1. Buka **System settings › Custom fields** lalu pilih **Companies** atau **Contacts**.
2. Pilih **Add field**, masukkan **Field name**, lalu pilih **Field type**. Untuk field pilihan tunggal atau pilihan ganda, masukkan juga **Choices**, satu pilihan per baris, maksimal 100 pilihan.
3. Aktifkan **Required** jika formulir wajib memintanya.

Tipe yang tersedia adalah **Text**, **Long text**, **Number**, **Date**, **Single choice**, **Multiple choice**, dan **Link**. Tipe field tidak dapat diubah setelah ditambahkan. Perusahaan dan kontak masing-masing dapat memiliki hingga 30 field kustom.

Seret field untuk mengubah urutannya, atau gunakan **Move up** dan **Move down** di menu tindakan field. Field teks panjang selalu berada di urutan terakhir.

**Required** hanya berlaku untuk formulir dan pengeditan: konversi prospek, penangkapan data dengan AI, dan impor dapat membiarkan field tersebut kosong.

## Tempat field muncul

| Tempat | Yang dapat Anda lakukan |
| --- | --- |
| Perusahaan dan kontak | Mengisinya pada formulir dan halaman rekaman; perubahan dicatat di linimasa |
| Prospek | Prospek membawa field kustom milik perusahaan sekaligus kontak, lalu meneruskannya saat prospek dikonversi |
| Daftar | Memfilter berdasarkan field pilihan tunggal; field kustom tidak ditampilkan sebagai kolom |
| Pencarian | Menemukan rekaman berdasarkan isi field kustom |
| [Impor dan ekspor](import-and-export.md) | Satu kolom per field; pisahkan beberapa pilihan dengan koma atau titik koma |
| AI | Lead follow-up, Opportunity follow-up, Approval review, dan Task preparation membacanya, serta [Sales Expert](assistant.md) dapat mengusulkan pengisiannya berdasarkan informasi yang Anda berikan |

Hak lihat dan edit field kustom mengikuti rekaman tempat field itu berada; field kustom tidak memiliki izin akses terpisah.

## Menonaktifkan atau menghapus field

- **Turn off**: field disembunyikan di semua tempat. Nilainya tetap tersimpan, dan mengaktifkannya kembali akan memunculkan nilainya lagi.
- **Delete**: field beserta nilainya di setiap rekaman dihapus secara permanen. Dialog konfirmasi akan menampilkan jumlah rekaman yang memiliki nilai pada field tersebut.

Field kustom hanya dapat ditambahkan ke perusahaan dan kontak, dan prospek membawanya secara otomatis. Untuk menambahkan field ke peluang, tugas, atau rekaman lain, atau menggunakan tipe seperti formula dan relasi, ubah kode sumbernya; lihat [Model data](data-model.md#changing-the-data-model).
