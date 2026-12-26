---
title: "Prospek"
description: "Buat dan tindak lanjuti prospek di NocoCRM, mulai dari New hingga Working, Nurturing, Invalid, atau Converted, bagikan melalui pool prospek, serta gabungkan duplikat."
---

Prospek adalah calon peluang penjualan yang belum terverifikasi. Tindak lanjuti hingga Anda mengonversinya menjadi perusahaan, kontak, dan peluang, atau memutuskan bahwa prospek tersebut tidak valid maupun perlu dibina lebih lanjut.

![Papan prospek dengan kolom New, Working, Nurturing, dan Converted](https://static-docs.nocobase.com/v3/apps/crm/leads.webp)

## Membuat prospek

Saat membuat prospek, Anda dapat menempelkan email, pesan chat, atau catatan lalu membiarkan AI mengisi formulirnya (lihat [Form capture](form-capture.md#new-lead)), atau mengisinya sendiri. Pertahankan kalimat asli pelanggan di field **Original message**: tindak lanjut akan didasarkan pada isi tersebut.

Prospek juga memuat [field kustom](custom-fields.md) yang ditambahkan administrator pada perusahaan dan kontak. Untuk menetapkan orang lain sebagai penanggung jawab, Anda memerlukan izin akses **Assign records to others**; lihat [Peran dan izin akses](roles-and-permissions.md).

## Menindaklanjuti prospek

| Status | Arti |
| --- | --- |
| **New** | Belum ada yang menghubungi prospek ini. |
| **Working** | Sedang dihubungi. Prospek otomatis berubah menjadi Working ketika ada tugas yang diselesaikan, komentar yang ditambahkan, atau pertukaran email maupun pesan WhatsApp; sekadar menjadwalkan tugas tidak dihitung. |
| **Nurturing** | Belum ada kebutuhan saat ini; periksa kembali di lain waktu. |
| **Converted** | Sudah dikonversi menjadi perusahaan, kontak, dan peluang. Hanya bisa dicapai dengan [mengonversi prospek](#convert-a-lead). |
| **Invalid** | Tidak lagi ditindaklanjuti, disertai **Invalid reason**. |

Catat setiap perkembangan dengan pelanggan sebagai komentar atau tugas yang selesai, dan Agen [Lead follow-up](lead-follow-up.md) akan menyarankan langkah berikutnya dari catatan tersebut.

Saat Anda menerima saran **Nurture** dari tindak lanjut, sebuah tugas peninjauan akan dijadwalkan bersamaan dengannya: sesuai waktu yang disebut pelanggan, atau setelah jumlah hari yang diatur di [Batas waktu](settings.md#time-limits) (default 90 hari). Saat jatuh tempo, pemindaian harian akan menindaklanjuti prospek tersebut kembali. Mengubah status prospek ke Nurturing secara manual tidak menjadwalkan peninjauan apa pun.

<span id="the-lead-pool"></span>
## Pool prospek

Prospek tanpa penanggung jawab berada di pool prospek, tempat siapa saja di tim penjualan dapat mengklaimnya. Pilih **Pool** di bagian atas daftar prospek untuk melihat prospek-prospek ini saja.

![Tab Pool pada daftar prospek, tempat setiap prospek dapat diklaim](https://static-docs.nocobase.com/v3/apps/crm/lead-pool.webp)

- **Klaim**: klik **Claim** di daftar atau di halaman prospek, dan prospek tersebut menjadi milik Anda. Tidak ada batas jumlah klaim. Anda dapat mengedit dan menindaklanjuti prospek setelah mengklaimnya.
- **Lepas ke pool**: lepaskan prospek yang tidak bisa Anda tindak lanjuti dengan **Release to pool** dan cantumkan alasannya; alasan tersebut akan tercatat di linimasa. Pengguna dengan izin akses **Assign records to others** dapat melepaskan prospek milik siapa pun, dan penanggung jawab sebelumnya akan diberi notifikasi. Prospek berstatus Converted dan Invalid tidak dapat dilepaskan.
- **Tugaskan**: pengguna dengan izin akses **Assign records to others** dapat menetapkan penanggung jawab langsung pada prospek di pool, atau membuat prospek baru tanpa penanggung jawab.

Ketika prospek masuk ke pool, saran AI yang sedang menunggunya tidak lagi berlaku, dan Agen tidak menindaklanjutinya hingga ada yang mengklaimnya.

### Mengembalikan prospek yang mandek secara otomatis

Ketika administrator mengaktifkan **Stalled leads return to the lead pool** di [Pengaturan bisnis](settings.md#defaults), sistem akan memeriksa setiap hari pukul 08.30 dan mengembalikan ke pool prospek yang tidak pernah dihubungi melebihi batas mandek (default 7 hari) serta tidak memiliki rencana tindak lanjut. Penanggung jawab akan diberi tahu sehari sebelumnya: menghubungi pelanggan atau menjadwalkan tugas pada hari itu akan mempertahankan prospek tersebut. Fitur ini nonaktif secara default.

<span id="duplicate-leads-and-merging"></span>
## Prospek duplikat dan penggabungan

Prospek yang masih aktif berpotensi duplikat jika memiliki alamat email, nomor telepon, atau profil LinkedIn yang sama, atau memiliki nama yang sama dengan nama perusahaan yang mirip. Kartu **Possible duplicate leads** akan muncul di bagian atas halaman prospek, menjelaskan alasannya dan menawarkan tombol **Merge**.

Saat menggabungkan, Anda memilih prospek mana yang dipertahankan serta nilai mana yang dipakai untuk setiap field yang berbeda; AI akan menyarankan satu pilihan beserta alasannya. Tugas, komentar, dan lampiran dari prospek lainnya akan dipindahkan ke prospek yang dipertahankan, lalu prospek lainnya dihapus, dan nilai lamanya dicatat pada linimasa prospek yang dipertahankan. Penggabungan memerlukan izin akses edit pada kedua prospek.

Ketika Anda membuat prospek menggunakan fitur perapian AI dan prospek untuk orang yang sama sudah ada, Anda dapat langsung menggabungkan kontennya ke prospek tersebut alih-alih membuat data baru.

<span id="convert-a-lead"></span>
## Konversi prospek

Prospek memerlukan penanggung jawab agar bisa dikonversi, jadi klaim terlebih dahulu jika masih berada di pool. Begitu Anda yakin ada peluang yang nyata, pilih **Convert** pada halaman prospek. Perusahaan, kontak, dan peluang masing-masing dapat dibuat baru atau dihubungkan ke data yang sudah ada: NocoCRM mencocokkan perusahaan berdasarkan nama atau domain situs web, dan kontak berdasarkan email, telepon, atau nama yang sama, lalu secara otomatis menghubungkannya jika hanya ada satu kecocokan. Menghubungkan ke data yang sudah ada hanya mengisi field yang kosong, kecuali Anda mencentang field tertentu untuk ditimpa.

![Dialog konversi prospek dengan bagian perusahaan dan kontak](https://static-docs.nocobase.com/v3/apps/crm/lead-convert.webp)

Perusahaan baru dimulai dengan status **Qualified**, dan peluang baru dimulai pada tahap **Qualification**. Prospek yang telah dikonversi menjadi baca-saja, dan tugas-tugasnya dipindahkan ke perusahaan serta peluang terkait.
