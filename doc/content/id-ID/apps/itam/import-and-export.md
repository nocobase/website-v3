---
title: "Impor dan ekspor"
description: "Impor daftar aset dan data referensi Anda yang sudah ada ke NocoITAM dari file CSV, serta ekspor catatan yang terlihat di dalam daftar."
---

Seluruh daftar aset, pembelian, perbaikan, penghapusan, stock opname, dan data referensi dapat diekspor sebagai CSV, dan data berikut dapat diimpor:

| Grup | Dapat diimpor |
| --- | --- |
| Aset | Perangkat, aksesori, bahan habis pakai, komponen, lisensi software |
| Operasional | Pesanan pembelian (PO) |
| Data referensi | Kategori, model, produk software, produsen, vendor, lokasi, departemen, karyawan |

Perbaikan, penghapusan, dan stock opname hanya dapat diekspor, tidak dapat diimpor.

**Mengimpor catatan**

**Import / export** pada bilah alat daftar memuat kedua fungsi tersebut. Pengguna yang diizinkan membuat suatu jenis catatan akan melihat **Import CSV** di dalamnya. Daftar yang tidak mendukung impor hanya menampilkan tombol **Export CSV**.

1. Pilih **Import CSV**, lalu klik area drop zone untuk memilih file CSV, atau seret file ke atasnya. Baris pertama file berisi nama-nama kolom.
2. Di bawah **Column mapping**, setiap bidang tercantum di sebelah kiri beserta kolom file yang dibacanya di sebelah kanan; bidang yang tidak memiliki pasangan kolom tampak berwarna abu-abu dengan label **Not mapped**. Kolom yang namanya cocok dengan bidang akan dipasangkan secara otomatis, termasuk nama kolom dari file yang diekspor dari NocoITAM dalam bahasa Anda, sehingga file hasil ekspor dapat diimpor kembali tanpa pemetaan ulang. Untuk catatan terkait, seperti model, lokasi, dan departemen perangkat, masukkan namanya; pencocokan dilakukan berdasarkan nama.
3. Pilih **Validate**. NocoITAM menampilkan berapa banyak catatan yang akan dibuat, berapa yang diperbarui, serta baris mana yang memiliki kesalahan; belum ada data yang ditulis pada tahap ini. Tanggal harus berupa tanggal kalender yang valid dalam format YYYY-MM-DD. Jika Anda mengubah pemetaan setelahnya, lakukan validasi ulang.
4. Pilih **Import N records**. Baris yang bermasalah akan dilewati dan sisanya ditulis ke sistem; Anda dapat memilih **Download error rows**, memperbaikinya, lalu mengimpornya kembali.

Proses impor menentukan apakah akan membuat catatan baru atau memperbarui catatan yang ada berdasarkan bidang unik: perangkat berdasarkan nomor perangkat atau nomor seri, karyawan berdasarkan nomor pegawai atau email, dan catatan lainnya berdasarkan nama. Catatan yang sudah ada akan diperbarui, tetapi model dan nomor perangkat, jenis dan jumlah catatan stok, serta jenis lisensi software tidak diubah. Perangkat yang diimpor masuk ke daftar aset dengan status **In stock**, lalu ditugaskan ke penggunanya setelahnya. Perangkat sewaan atau pinjaman memerlukan pemberi pinjaman dan tanggal pengembalian di dalam file.

Untuk pesanan pembelian (PO), setiap baris adalah satu item baris, dan baris-baris dengan nomor pesanan yang sama membentuk satu pesanan pembelian: baris pertama mengisi data pesanan itu sendiri, dan setiap baris menjadi satu item baris. Nomor pesanan di dalam file hanya digunakan untuk pengelompokan; NocoITAM menetapkan nomornya sendiri. Tanpa kolom nomor pesanan, setiap baris menjadi satu pesanan pembelian tersendiri. Pesanan pembelian hanya dapat dibuat baru dan tidak pernah diperbarui; jika ada satu baris saja dalam satu pesanan pembelian yang bermasalah, seluruh pesanan pembelian tersebut tidak diimpor, dan **Import N records** menghitung jumlah pesanan pembelian, bukan jumlah baris.

Catatan yang diimpor ditandai **through a data import** di dalam riwayatnya.

**Mengekspor catatan**

Klik **Import / export** lalu pilih jenis ekspor yang diinginkan; sistem akan mengekspor catatan yang cocok dengan filter daftar saat ini, hingga 5.000 catatan. Pilih **Visible columns** untuk mengekspor kolom yang sedang tampil di daftar, atau **All fields** untuk seluruh bidang. Pesanan pembelian juga dapat diekspor **By line**, yaitu satu baris per item baris dengan kolom pesanan diulang, sesuai tata letak yang dibaca oleh impor pesanan pembelian. Nama kolom dan nilai opsi di dalam file mengikuti bahasa Anda. Ekspor hanya menyertakan bidang yang boleh Anda lihat; misalnya, pengguna yang tidak berhak melihat biaya tidak akan mendapatkan kolom biaya di dalam file. Catatan terkait seperti model, lokasi, dan karyawan diekspor sebagai nama, sehingga Anda dapat mengedit file hasil ekspor lalu mengimpornya kembali. Saat daftar perangkat difilter berdasarkan **Sync status**, hasil ekspor juga hanya memuat perangkat yang terfilter.

Tabel pada [Laporan](workbench-and-reports.md) juga dapat diekspor sebagai CSV.
