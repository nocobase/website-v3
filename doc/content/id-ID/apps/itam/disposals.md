---
title: "Penghapusan"
description: "Ajukan penghapusan satu atau beberapa perangkat di NocoITAM, eksekusi setelah disetujui, serta catat penerima, hasil penjualan dan biaya, serta penghapusan data."
---

Penghapusan mengeluarkan perangkat dari daftar aset setelah mendapat persetujuan: dimusnahkan, dijual, didonasikan, dikembalikan ke pemberi sewa, atau dihapus buku karena hilang. Penghapusan hanya mencakup perangkat; komponen yang terpasang di dalam perangkat dan seat lisensi software yang ditugaskan kepadanya akan ditarik kembali secara otomatis saat penghapusan disetujui. Secara default, daftar **Disposals** ditampilkan sebagai papan dengan satu kolom untuk setiap status: Draft, Pending approval, Approved, Rejected, dan Executed.

**Membuat permintaan penghapusan.** Pada halaman perangkat, pilih **Request disposal** untuk menghapus perangkat itu saja; untuk menghapus beberapa perangkat sekaligus, pilih **New disposal request** di daftar **Disposals** lalu tambahkan perangkatnya. Saat sebuah [perbaikan](repairs.md) berakhir dengan keputusan untuk tidak diperbaiki, Anda juga dapat langsung melanjutkan dari sana ke penghapusan.

| Field | Isi |
| --- | --- |
| **Owner** | Staf TI yang menindaklanjuti penghapusan; secara default orang yang membuatnya |
| **Reason** | End of life, Damaged beyond repair, Uneconomical to repair, Insufficient performance, Lost, Lease ended, Other |
| **Devices to dispose of** | Perangkat yang akan dihapus, minimal satu |
| **Method** | Scrap, Sale, Donation, Return to lessor, Loss write-off, Other |
| **Recipient** | Pilih vendor, atau masukkan nama penerima lainnya |
| **Data wipe** | Wiped, Not wiped, atau Not required; jika Wiped, pilih juga metodenya: Format, Secure erase, atau Physical destruction |

Pilih **Disposal diagnosis**, maka Asset Steward akan merapikan deskripsi Anda, mengisi alasan, metode, dan penghapusan data, serta menandai perangkat yang sebaiknya belum dihapus—seperti perangkat yang masih bergaransi, masih memiliki nilai buku tinggi, atau berstatus sewa. Jika perangkat masih dikelola oleh Intune atau Jamf, formulir akan mengingatkan Anda untuk menghapus data atau menguncinya dari jarak jauh melalui MDM terlebih dahulu.

**Persetujuan.** Anda dapat menyimpan permintaan penghapusan sebagai draf, atau langsung memilih penyetuju lalu klik **Submit for approval**. Alur persetujuannya sama seperti pada PO: Anda memilih satu penyetuju, [Approval assistant](approval-review.md) menyiapkan rekomendasi dan draf komentar untuknya, lalu penyetuju memilih **Approve** atau **Reject** (penolakan wajib disertai komentar); lihat [Persetujuan PO](purchases.md#approval). Permintaan penghapusan yang menunggu persetujuan harus ditarik kembali dengan **Withdraw** agar kembali ke draf sebelum dapat diedit; permintaan yang ditolak dapat diedit lalu diajukan ulang melalui **Resubmit for approval**.

Setelah disetujui, perangkat dalam daftar berubah status menjadi **Pending disposal** sehingga tidak dapat lagi ditugaskan, dan komponen serta seat miliknya ditarik kembali secara otomatis. Pada tahap ini hanya penerima dan penghapusan data yang masih dapat diubah, sedangkan informasi lainnya tidak.

**Mengeksekusi penghapusan.** Saat perangkat benar-benar telah diserahkan, pilih **Execute disposal**, lalu masukkan tanggal penghapusan, hasil penjualan, biaya pengeluaran, pelaksana eksekusi (secara default Anda sendiri), serta cara akhir penanganan datanya. Anda dapat mengunggah sertifikat daur ulang atau sertifikat pemusnahan data, lalu AI akan mengisi penerima, tanggal, nominal, dan metode penghapusan data, sekaligus memeriksa kecocokan nomor seri pada sertifikat dengan perangkat dalam permintaan penghapusan. Setelah dieksekusi, status perangkat berubah menjadi **Disposed** dan bersifat baca-saja seterusnya.

Pengaju atau penyetuju dapat mengeksekusi penghapusan. Permintaan penghapusan yang menunggu persetujuan dan menunggu dieksekusi muncul di kolom **To approve** dan **Disposing** pada [Workbench](workbench-and-reports.md#workbench).
