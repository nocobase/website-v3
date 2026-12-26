---
title: "Pembelian"
description: "Buat PO di NocoITAM dan ajukan untuk persetujuan, lalu terima barang yang benar-benar datang setelah pemesanan. Perangkat, stok, dan lisensi software tercatat secara otomatis saat penerimaan."
---

Pesanan pembelian (PO) mencatat apa yang akan dibeli, alasannya, dan untuk departemen mana, serta melacaknya mulai dari persetujuan hingga barang diterima. Secara default, daftar **Purchases** ditampilkan sebagai papan dengan satu kolom untuk setiap status, dan Anda dapat beralih ke tampilan tabel.

![Tampilan papan pada daftar Purchases](https://static-docs.nocobase.com/v3/apps/itam/purchases.webp)

## Pesanan pembelian (PO)

Di daftar **Purchases**, pilih **New purchase order**. Anda dapat mengisinya sendiri di **Fill in a form**, atau beralih ke **AI organise** lalu menempelkan permintaan pembelian, email, atau penawaran harga, atau mengunggah dokumen: AI akan merapikannya menjadi PO dan mencocokkan setiap baris dengan model atau produk software di daftar aset, lalu Anda memeriksanya sebelum menyimpan; lihat [AI organise](form-capture.md).

| Bagian | Isi |
| --- | --- |
| **Basic information** | Penanggung jawab, alasan (New hire, Batch replacement, Stock replenishment, Project, Fault replacement, atau Other), deskripsi, departemen, tanggal dibutuhkan, vendor, dan mata uang |
| **Purchase lines** | Setiap baris berisi satu model atau produk software beserta jumlah dan harga satuannya. Jenis barang mengikuti kategori model: perangkat, aksesori, barang habis pakai, komponen, atau lisensi software (permanen atau langganan) |

Model atau produk software yang belum ada di daftar aset harus dibuat terlebih dahulu di [Data referensi](master-data.md) sebelum dapat ditambahkan sebagai baris pembelian. Pada draf, **Parse a document** dapat menambahkan baris pembelian dari penawaran harga, faktur, atau surat jalan.

**Owner** (penanggung jawab) adalah staf TI yang menindaklanjuti PO tersebut, secara default orang yang membuatnya. Hanya penanggung jawab yang dapat mengedit, mengajukan, dan menarik kembali PO. Saat penanggung jawab sedang cuti atau sudah keluar, siapa pun yang memiliki izin mengedit PO dapat mengalihkannya kepada orang lain selama PO masih terbuka.

<span id="approval"></span>
## Persetujuan

Saat PO sudah siap, pilih **Submit for approval** dan tentukan satu penyetuju dari daftar pihak yang berwenang; menyimpan sebagai draf tidak memerlukan penyetuju. Jika ada orang lain yang berwenang menyetujui, Anda tidak dapat memilih diri sendiri. Pihak yang berwenang menyetujui diatur di [Pengaturan bisnis](settings.md#who-may-approve), secara default adalah IT Asset Manager.

Setelah diajukan:

- Penyetuju menerima notifikasi di [Inbox](inbox.md#inbox), PO muncul di kolom **To approve** pada [Workbench](workbench-and-reports.md#workbench) mereka, dan filter **Waiting for me** pada daftar **Purchases** juga menampilkannya.
- [Approval assistant](approval-review.md) mulai meninjaunya: agen memeriksa apakah stok atau perangkat tak terpakai bisa menutupinya, membandingkan harga sebelumnya dan permintaan serupa, lalu memberikan rekomendasi beserta draf komentar. Hasilnya muncul di [To decide](inbox.md#to-decide) milik penyetuju dan pada halaman PO; penyetuju dapat memakainya atau memutuskan sendiri.
- Penyetuju memilih **Approve** atau **Reject** pada halaman PO. Penolakan wajib disertai komentar. Penanggung jawab akan diberi tahu mengenai hasilnya.

PO yang sedang menunggu persetujuan tidak dapat diedit; untuk mengubahnya, tarik kembali terlebih dahulu dengan **Withdraw** agar kembali menjadi draf. PO yang ditolak dapat diedit lalu diajukan ulang melalui **Resubmit for approval**.

Setelah disetujui, alasan, deskripsi, departemen, tanggal dibutuhkan, vendor, mata uang, dan baris pembelian pada PO tidak dapat lagi diubah karena persetujuan diberikan atas isi pada saat itu. Jika ada kesalahan, batalkan PO dan ajukan permintaan baru. PO berstatus menunggu persetujuan, disetujui, atau dipesan dapat dibatalkan menggunakan **Cancel order** oleh pengaju maupun penyetuju; sedangkan draf cukup dihapus.

<span id="manage-approvals"></span>
### Mengelola persetujuan

Persetujuan untuk PO dan penghapusan berjalan di atas plugin Approvals. Di **System settings › Approvals**, administrator sistem dapat:

- menonaktifkan alur persetujuan pembelian atau penghapusan pada **Flows**. Selama alur nonaktif, pengajuan baru tidak dapat dibuat, sementara persetujuan yang sedang berjalan tetap diselesaikan seperti biasa; aktifkan kembali untuk melanjutkan.
- melihat semua persetujuan pada **Items**, dan menghentikan persetujuan yang macet. PO atau permintaan penghapusan tersebut akan kembali menjadi draf.

Menyetujui, menolak, dan menarik kembali hanya dilakukan pada halaman PO atau penghapusan itu sendiri.

<span id="receiving"></span>
## Penerimaan barang

Setelah Anda memesan ke vendor, pilih **Mark as ordered** lalu masukkan tanggal pemesanan dan perkiraan tanggal pengiriman. Jika belum semua barang tiba melewati perkiraan tanggal pengiriman, kartu PO menampilkan "Delivery N days overdue" dan naik ke bagian teratas kolom **Purchasing** di Workbench.

Saat barang tiba, pilih **Receive** pada **Purchase lines** dan masukkan barang yang benar-benar diterima kali ini dalam satu formulir, tanpa memasukkan yang belum datang:

| Jenis barang | Yang perlu diisi |
| --- | --- |
| **Devices** | Satu baris per perangkat beserta nomor serinya. Anda dapat menempelkan satu kolom nomor seri sekaligus dari spreadsheet, atau memindainya satu per satu dengan pemindai kode batang. Lokasi, departemen pemilik, tanggal berakhir garansi, dan penanggung jawab cukup diisi sekali per baris pembelian |
| **Accessories, consumables, components** | Jumlah yang diterima, serta apakah masuk ke **An existing record** (data stok dengan model yang sama) atau **A new record** (masukkan nama, lokasi, dan penanggung jawab) |
| **Entitlements** | Jumlah seat yang diterima, serta apakah masuk ke **An existing entitlement** atau **A new entitlement**. Lisensi yang sudah ada mempertahankan ketentuannya; untuk lisensi baru, masukkan model lisensi, skema penagihan, tanggal perpanjangan, dan lainnya |

Saat Anda memproses penerimaan, sistem memeriksa seluruh formulir: jika jumlah melebihi sisa pesanan, nomor seri yang sama muncul dua kali atau sudah ada di daftar aset, atau nomor seri kosong pada kategori yang mewajibkannya, tidak ada satu pun barang dalam batch tersebut yang diterima, dan masalahnya akan ditandai. Begitu pemeriksaan lolos, perangkat tercatat sebagai "In stock", jumlah stok dan seat bertambah, dan semuanya tertaut ke PO. PO yang dikirim bertahap dapat diterima beberapa kali, dan berubah menjadi "Completed" setelah kiriman terakhir masuk.

Saat vendor mengirimkan surat jalan, Anda dapat memilih **Receive from delivery note**: tempel isi surat jalan, atau unggah file Excel, CSV, Word, atau PDF berbasis teks. AI akan mencocokkan barang dengan baris pembelian dan mengisi formulirnya, sekaligus menandai pengiriman yang kurang, nomor seri yang tidak cocok jumlahnya, serta nomor pesanan yang berbeda; Anda tinggal memeriksanya lalu menerima barang. AI tidak pernah menyimpan sendiri. Riwayat penggunaannya tampil di halaman form capture pada **Agents**; lihat [Menerima barang dari surat jalan](form-capture.md#receiving-from-delivery-notes).

Tab **Received records** pada PO menampilkan seluruh perangkat, data stok, dan lisensi software yang diterima melalui PO tersebut.
