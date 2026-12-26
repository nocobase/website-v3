---
title: "Aksesori, barang habis pakai, dan komponen"
description: "Kelola aksesori, barang habis pakai, dan komponen berdasarkan jumlah di NocoITAM: catat stok beserta lokasinya, keluarkan ke karyawan atau lokasi, pasang ke perangkat, dan dapatkan pengingat saat stok turun di bawah batas minimum."
---

Barang seperti mouse, kartrid toner, dan modul memori tidak dicatat satu per satu, melainkan dikelola berdasarkan jumlah. Ketiga jenisnya memiliki alur yang berbeda:

| Jenis | Contoh | Pengeluaran | Dapat dikembalikan |
| --- | --- | --- | --- |
| **Accessories** | Mouse, keyboard, dock, lengan monitor | **Issue** ke karyawan atau lokasi | Ya, **Return** mengembalikannya ke stok |
| **Consumables** | Toner, kertas, baterai | **Consume**, dengan mencatat siapa yang mengambil | Tidak, setelah dipakai langsung habis |
| **Components** | Modul memori, disk, kartu grafis | **Install** ke dalam perangkat | Ya, **Remove** mengembalikannya ke stok |

Barang apa pun yang nomor seri, garansi, dan penggunanya perlu dilacak satu per satu sebaiknya dikelola sebagai [perangkat](devices.md).

<span id="stock-and-locations"></span>
## Stok dan lokasi

Satu data stok mewakili barang dari satu model di satu lokasi, misalnya "Logitech MX Master 3S di kantor Shanghai". Model yang sama yang disimpan di dua lokasi dibuat sebagai dua data terpisah. Saat membuatnya, pilih model sehingga nama, kategori, dan produsen terisi otomatis; kemudian pilih lokasi dan penanggung jawab, lalu masukkan jumlah stok serta **Minimum stock**. Jika batas minimum dikosongkan, sistem akan menerapkan **Default stock minimum** dari [ambang batas pengingat](settings.md#reminder-thresholds).

Halaman data stok menampilkan tiga angka jumlah:

- **In stock**: jumlah yang masih bisa dikeluarkan, dikonsumsi, atau dipasang.
- **Out**: jumlah yang telah dikeluarkan atau dipasang dan belum dikembalikan, beserta siapa yang memegangnya; untuk barang habis pakai, menunjukkan total yang telah dikonsumsi.
- **Stocked total**: total keseluruhan barang yang pernah dimasukkan ke stok.

Jumlah hanya berubah melalui operasi, dan setiap perubahan tercatat di **Movements**:

- **Stock in**: menambah jumlah secara manual, misalnya stok yang sudah Anda miliki sebelum penghitungan pertama. Barang yang dibeli melalui PO akan ditambahkan ke data stok yang sudah ada atau ke data baru saat pesanan [diterima](purchases.md#receiving), lalu ditautkan ke PO tersebut; tab **Purchases** pada data stok menampilkan daftar PO beserta harga satuannya.
- **Adjust quantity**: mengoreksi jumlah saat penghitungan menemukan kelebihan, atau ketika barang ditemukan, hilang, rusak, atau dihapus buku. Pilih alasannya; jika alasannya Other, catatan wajib diisi. Pengurangan tidak boleh melebihi jumlah di stok; tarik kembali barang yang sedang keluar terlebih dahulu.

Saat jumlah di stok turun di bawah batas minimum, peringatan "Accessories below minimum", "Consumables below minimum", atau "Components below minimum" akan muncul di **Needs attention** pada halaman [Workbench](workbench-and-reports.md#needs-attention). Bagian atas daftar juga menghitung jumlah data yang berada di bawah minimum, yang habis stok, dan jumlah barang yang keluar bulan ini.

## Mengeluarkan dan menarik kembali

Pada halaman data stok, pilih **Issue** (untuk aksesori) atau **Consume** (untuk barang habis pakai), pilih karyawan atau lokasi, lalu masukkan jumlah yang tidak melebihi stok tersedia. Karyawan yang sudah keluar tidak dapat diberikan barang apa pun.

Untuk menarik kembali aksesori, buka **Movements**, beralih ke **Out**, lalu pilih **Return** pada baris pemegangnya; barang akan kembali masuk ke stok. Saat seorang karyawan keluar, aksesori yang ia pegang juga tercantum di **In their name** pada halaman karyawannya dan dapat ditarik kembali bersamaan dengan perangkatnya; lihat [Offboarding dan serah terima](people.md#offboarding-and-handover).

## Memasang ke perangkat

Komponen hanya dapat dipasang ke perangkat. Pada halaman data komponen, pilih **Install**, lalu pilih perangkat dan jumlahnya; tab **Related assets** pada halaman perangkat akan menampilkan komponen yang terpasang di dalamnya.

Untuk melepas komponen, temukan perangkat tersebut di tab **Out** pada **Movements** lalu pilih **Remove**; komponen akan kembali ke stok. Saat perangkat dihapus dari daftar aset, komponen yang terpasang di dalamnya akan kembali ke stok secara otomatis begitu permintaan penghapusan disetujui.
