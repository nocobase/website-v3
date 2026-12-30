---
title: "Peran dan izin"
description: "Peran bawaan NocoITAM, hak akses masing-masing peran, aturan bisnis yang berlaku untuk semua orang, serta cara menambah anggota dan menyesuaikan izin peran."
---

NocoITAM hanya memberikan akun kepada tim TI. Karyawan dicatat sebagai orang di daftar aset: mereka dapat memegang perangkat, seat, dan stok, tetapi tidak masuk ke sistem. Apa yang dapat dilihat dan dilakukan seseorang di NocoITAM bergantung pada perannya; satu orang dapat memiliki beberapa peran, dan izinnya bersifat akumulatif.

| Peran | Yang dapat dilakukan |
| --- | --- |
| **System administrator** | Segalanya: seluruh pengaturan, pengguna dan peran, serta layanan model, skills, dan penggunaan di **System settings › AI**. Hanya peran ini yang dapat menghapus perangkat, dan peran ini dapat menghapus catatan apa pun tanpa memandang status bisnisnya (selama tidak ada catatan lain yang masih bergantung padanya). |
| **IT Asset Manager** | Seluruh pekerjaan pada daftar aset, termasuk menyetujui pesanan pembelian (PO) dan penghapusan serta menghapus catatan. |
| **IT Support** | Sama seperti **IT Asset Manager**, tetapi tidak dapat menyetujui atau menghapus. |

**IT Support** dan **IT Asset Manager** dapat membuka halaman yang sama. Keduanya dapat melihat biaya dan product key, mengelola data referensi dan karyawan (termasuk menandai karyawan sebagai keluar), melihat laporan, tugas terjadwal, dan pengaturan bisnis, serta mengedit **Business guidance** dan sakelar agen. Akun administrator yang dibuat saat instalasi (`nocobase`) juga memiliki peran **IT Asset Manager**, agar akun pertama pada sistem baru dapat dipilih sebagai pemberi persetujuan atau penanggung jawab.

Pengguna tanpa peran tetap dapat masuk, tetapi tidak melihat data daftar aset apa pun.

Apa pun perannya, aturan berikut berlaku untuk semua orang:

- Pesanan pembelian (PO), penghapusan, atau perbaikan dijalankan oleh **penanggung jawab**-nya: hanya penanggung jawab yang dapat menyelesaikannya atau menyerahkannya kepada orang lain.
- Hanya pemberi persetujuan yang ditunjuk pada suatu permintaan yang dapat menyetujuinya; saran dari [Approval assistant](approval-review.md) juga hanya ditampilkan kepada para pemberi persetujuan tersebut.
- Saat Anda memilih penanggung jawab atau pemberi persetujuan, hanya akun yang memiliki peran bisnis seperti **IT Asset Manager** atau **IT Support** dan belum berstatus keluar yang ditampilkan.
- Saat seseorang ditandai sebagai karyawan yang keluar, akun pengguna yang tertaut kepadanya dinonaktifkan secara otomatis, dan dipulihkan kembali jika status keluarnya dibatalkan. Administrator sistem terakhir dan akun Anda sendiri tidak pernah dinonaktifkan.

**Menambah anggota dan menetapkan peran**

1. Buka **System settings › Users** lalu klik **New user**; atau klik **Invite users** dan masukkan alamat email. Setiap alamat akan menerima tautan untuk membuat akun yang berlaku selama tujuh hari.
2. Pilih peran orang tersebut di dalam formulir.
3. Jika orang tersebut juga tercatat sebagai karyawan di daftar aset, isi **Linked user account** pada catatan orangnya untuk memasangkan data karyawan dengan akun tersebut.

Pendaftaran mandiri (self-registration) nonaktif secara bawaan.

**Menyesuaikan izin peran**

Buka **System settings › Roles & permissions** lalu edit peran. Untuk setiap peran, Anda dapat mengatur:

- Halaman yang boleh dibuka, disusun berdasarkan struktur menu.
- Operasi bisnis yang boleh dilakukan, disusun berdasarkan objek: misalnya menugaskan, mengembalikan, memindahkan, meminjamkan, mereservasi, mengoreksi status, dan mengekspor perangkat; mengajukan, menyetujui, memesan, dan menerima pesanan pembelian (PO); menetapkan seat dan melihat product key pada lisensi software; serta menandai karyawan sebagai keluar.
- Item konfigurasi yang boleh digunakan, seperti pengaturan bisnis dan tugas terjadwal.

Halaman yang boleh dibuka suatu peran diatur secara terpisah dari apa yang boleh dilakukannya terhadap data. Menyembunyikan halaman tidak mencabut izin operasi: setiap API memeriksa izin secara mandiri.

Kedua peran bisnis tersebut dibuat hanya sekali saat instalasi, dan perubahan Anda terhadap keduanya tetap dipertahankan; saat Anda melakukan upgrade, halaman yang ditambahkan pada versi baru akan ditambahkan ke kedua peran secara otomatis.

> [!NOTE]
> Jangan berikan peran bisnis kepada setiap pengguna yang masuk demi kepraktisan, dan jangan memperluas peran bawaan Member milik platform. Saat seseorang membutuhkan akses, tetapkan perannya secara eksplisit di **Users**.
