---
title: "Perbaikan"
description: "Buat catatan perbaikan perangkat di NocoITAM, catat penawaran vendor untuk menimbang perbaikan vs. penggantian, dan setelah selesai, kembalikan perangkat ke status sebelumnya atau pindahkan ke menunggu penghapusan."
---

Catatan perbaikan melacak perjalanan perangkat sejak dikirim untuk diperbaiki hingga selesai diperbaiki, atau hingga diputuskan untuk tidak diperbaiki. Hanya perangkat yang dapat diperbaiki; aksesori, barang habis pakai, dan komponen tidak memiliki proses perbaikan.

**Membuat catatan perbaikan.** Pada halaman perangkat atau di daftar **Repairs**, pilih **New repair**. Perangkat berstatus sedang digunakan, dipinjamkan, atau di stok dapat dikirim untuk perbaikan, dan begitu catatan perbaikan dibuat, status perangkat berubah menjadi **In repair**. Bagian atas formulir menampilkan garansi, usia, nilai buku, dan riwayat jumlah perbaikan perangkat tersebut; perangkat yang masih bergaransi secara default diarahkan kembali ke vendornya dengan metode **Vendor warranty**.

Jelaskan kerusakannya terlebih dahulu, lalu pilih **Repair diagnosis**: Asset Steward akan merapikan deskripsi kerusakan, mengisi jenis kerusakan dan metode perbaikan, lalu menyarankan apakah perangkat sebaiknya diperbaiki, diperiksa dulu, atau langsung diganti. Jika disarankan untuk diganti, Anda dapat memilih **Request disposal instead** untuk langsung mengisi formulir [penghapusan](disposals.md). Fitur diagnosis memerlukan model AI; Anda juga dapat melewatinya dan mengisi formulir secara manual:

| Field | Isi |
| --- | --- |
| **Kind of fault** | Screen, Keyboard / touchpad, Battery, Power / start-up, Storage, Network, System / software, Ports / peripherals, Physical damage, Other |
| **Repair method** | Vendor warranty, Sent out, Internal |
| **Vendor, Sent on, Expected back** | Tujuan pengiriman dan perkiraan tanggal kembali |
| **Owner** | Staf TI yang menindaklanjuti perbaikan; secara default orang yang membuatnya, dan dapat diubah |

**Mencatat penawaran harga.** Saat vendor memberikan penawaran, pilih **Record quote** pada catatan perbaikan lalu tempel atau unggah penawarannya; AI akan mengisi nominal biaya dan pekerjaan yang diusulkan. Asset Steward membandingkan penawaran tersebut dengan nilai buku, usia, dan jumlah perbaikan perangkat, lalu merekomendasikan untuk tetap memperbaiki, mengganti, atau memeriksa ulang penawarannya terlebih dahulu beserta alasannya. Setelah itu Anda memilih:

- **Keep repairing**: perbaikan tetap dilanjutkan.
- **Dispose instead**: perbaikan berakhir dengan status "Disposed instead", perangkat berpindah ke menunggu penghapusan, lalu Anda membuat permintaan penghapusan untuknya.

**Menyelesaikan perbaikan.** Saat perangkat sudah kembali, pilih **Complete repair**, catat hasilnya (Repaired, Unrepairable, Replaced, atau Cancelled), biaya, dan catatan, lalu tentukan status perangkat setelahnya: kembali ke status sebelum diperbaiki (pengguna sebelumnya, peminjam, atau stok), atau ke menunggu penghapusan. Anda dapat mengunggah laporan perbaikan atau faktur, lalu AI akan mengisi hasil, biaya, dan catatan; AI juga akan memperingatkan Anda jika dokumen tersebut ternyata milik perangkat lain.

Penanggung jawab perbaikan yang menyelesaikannya. Jika penanggung jawab sedang tidak masuk atau sudah keluar, IT Asset Manager dan administrator juga dapat menyelesaikannya. Perbaikan yang sedang berjalan tampil di kolom **In repair** pada halaman [Workbench](workbench-and-reports.md#workbench), serta menampilkan jumlah hari keterlambatan apabila melewati perkiraan tanggal kembali.

Catatan perbaikan yang dibuat karena kesalahan dapat dihapus, dan perangkat akan kembali ke status sebelum perbaikan; hanya IT Asset Manager dan administrator yang dapat menghapus catatan perbaikan. Data perbaikan dirangkum pada laporan **Repairs** di [Laporan](workbench-and-reports.md#reports), lengkap dengan tingkat kerusakan per model dan performa per vendor.
