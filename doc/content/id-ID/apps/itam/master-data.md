---
title: "Data referensi"
description: "Kelola kategori, model, produk software, produsen, vendor, lokasi, departemen, dan karyawan di NocoITAM. Data ini menentukan jenis aset, lokasi penyimpanannya, dan pemiliknya."
---

Data referensi merupakan fondasi dari daftar aset: setiap perangkat, data stok, dan lisensi software merujuk padanya. Menu **Reference data** memiliki halaman-halaman berikut, dan **Overview** menampilkan keterkaitan antardata tersebut dalam satu diagram.

| Halaman | Data yang dicatat |
| --- | --- |
| **Categories** | Jenis aset beserta aturannya dalam struktur pohon yang dikelompokkan menurut tipe aset, seperti "Computers › Laptops" |
| **Models** | Model spesifik perangkat, aksesori, barang habis pakai, dan komponen, seperti "Dell Latitude 5440" |
| **Software products** | Software yang menjadi objek lisensi software, seperti "Figma Professional" |
| **Manufacturers** | Pembuat model dan produk software, lengkap dengan situs web dan informasi dukungannya |
| **Vendors** | Pihak tempat Anda membeli, atau yang menyediakan layanan perbaikan, sewa, maupun daur ulang; satu vendor dapat memiliki beberapa jenis |
| **Locations** | Struktur pohon perusahaan, kampus, gedung, lantai, ruangan, rak, dan gudang |
| **Departments** | Struktur pohon departemen, lengkap dengan manajer, jabatan, dan perlengkapan onboarding |
| **People** | Karyawan dan aset yang tercatat atas namanya; lihat [Karyawan, karyawan masuk, dan karyawan keluar](people.md) |

**Kategori.** Kategori tingkat teratas menentukan tipe aset: perangkat, aksesori, barang habis pakai, komponen, atau lisensi software, dan seluruh subkategorinya mengikuti tipe tersebut. Aturan dan nilai bawaan pada suatu kategori berlaku bagi seluruh aset di bawahnya:

- **Aturan**: apakah nomor seri wajib diisi, dan apakah aset dapat ditugaskan kepada karyawan. Setiap perangkat yang mewajibkan nomor seri harus memiliki nomor seri saat diterima.
- **Nilai bawaan**: metode penyusutan (tanpa penyusutan, atau garis lurus dengan masa manfaat dan nilai residu), durasi garansi dalam bulan, siklus penggantian, dan siklus stock opname. Tanggal rencana penggantian perangkat adalah tanggal pembelian ditambah siklus penggantian, dan nilai bukunya dihitung setiap bulan berdasarkan metode penyusutan.
- **Kolom tambahan (extended fields)**: informasi di luar kolom standar, seperti kapasitas memori dan ukuran layar laptop. Kolom dapat bertipe teks, angka, tanggal, pilihan tunggal, atau ya / tidak. Kolom yang datanya sudah terisi pada rekaman hanya dapat disembunyikan, tidak dapat dihapus.

Saat membuat kategori baru, tuliskan nama dan kegunaannya—misalnya "Projectors, for meeting rooms"—dan AI akan mengisi kategori induk, aturan, nilai bawaan, serta kolom tambahannya; untuk kategori yang sudah ada, pilih **Refine**.

**Model dan produk software.** Sebuah model berada di bawah suatu kategori dan mencatat produsen, kode model, spesifikasi, durasi garansi (bulan), serta tanggal akhir masa jual (end-of-life) dan akhir dukungan (end-of-support); Anda juga dapat mengunggah gambarnya. Jika kategori mendefinisikan kolom tambahan, nilai yang diisi pada model menjadi nilai bawaan bagi perangkat baru. Saat membuat model atau produk software, cukup tuliskan vendor dan namanya agar AI mengisi sisanya; jika layanan model yang mendukung pencarian web terhubung, AI akan mencari informasinya secara daring dan mencantumkan sumbernya agar Anda periksa sebelum menyimpan. Untuk data yang sudah ada, pilih **Refine** untuk memeriksa dan melengkapinya. Ketika AI merapikan data yang namanya sama atau mirip dengan data yang sudah ada, sistem akan memberi peringatan agar tidak terjadi duplikasi. Halaman model menampilkan daftar perangkat atau stoknya, sedangkan halaman produk software menampilkan daftar lisensi software-nya.

**Produsen dan vendor.** Untuk produsen, Anda cukup menuliskan namanya; AI akan mengisi situs web dan detail dukungan dari web. Jenis vendor meliputi Equipment vendor, Software reseller, Service provider, Repair provider, Lessor, Recycler, dan Other; halaman vendor mencantumkan pesanan pembelian, perbaikan, dan penghapusan yang melibatkannya.

**Lokasi dan departemen.** Keduanya berbentuk struktur pohon: pohon berada di sebelah kiri, detail simpul yang dipilih berada di sebelah kanan, dan Anda dapat menyeret simpul untuk mengubah hierarkinya. Halaman lokasi menampilkan perangkat dan stok yang disimpan di sana serta karyawan yang bekerja di sana; halaman departemen menampilkan karyawannya, perangkat yang dimilikinya, dan subdepartemennya. Tab **Onboarding kits** pada departemen mengatur perlengkapan bawaan departemen serta perlengkapan tiap jabatan; lihat [Perlengkapan onboarding dan persiapan karyawan baru](people.md#onboarding-kits-and-preparing-joiners).

Sistem baru sudah dilengkapi seperangkat awal kategori, lokasi, departemen, dan perlengkapan onboarding untuk tiap departemen dalam bahasa bawaannya yang dapat langsung Anda kembangkan. Data yang sudah ada juga dapat diimpor dari CSV; lihat [Impor dan ekspor](import-and-export.md).
