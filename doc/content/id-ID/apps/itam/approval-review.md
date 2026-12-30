---
title: "Approval assistant"
description: "Saat pesanan pembelian atau penghapusan diajukan untuk persetujuan, Approval assistant menganalisis permintaan bagi pemberi persetujuan, merekomendasikan keputusan, dan menyusun draf komentar keputusan."
---

Ketika pesanan pembelian atau penghapusan diajukan untuk persetujuan, Approval assistant membaca data terkait sesuai izin pemberi persetujuan, menilai apakah dan bagaimana permintaan tersebut sebaiknya disetujui, serta menyusun draf komentar keputusan. Saran ini hanya ditampilkan kepada pemberi persetujuan; pemohon maupun orang lain tidak dapat melihatnya. Pemberi persetujuan tetap memegang keputusan akhir.

Data yang dibaca:

| Permintaan | Data yang dibaca |
| --- | --- |
| Pesanan pembelian | Alasan, penanggung jawab, departemen, dan catatan; model atau produk software, jumlah, serta harga satuan tiap baris; perangkat di stok dan perangkat tak terpakai dengan model atau kategori yang sama yang dapat langsung ditugaskan; harga satuan model yang sama pada pesanan pembelian lain (tidak dibaca jika pemberi persetujuan tidak memiliki izin melihat harga) |
| Penghapusan | Alasan dan metode; tanggal pembelian, nilai buku, dan riwayat perbaikan tiap perangkat |
| Keduanya | Permintaan sejenis yang baru saja diputuskan beserta komentar keputusannya; [panduan bisnis](agents.md#business-guidance) |

**Waktu berjalan**: otomatis saat permintaan diajukan untuk persetujuan (pemicu **Sent for approval**; untuk pengaturan sakelarnya, lihat [Pemicu otomatis](agents.md#automatic-triggers)). Selama permintaan menunggu persetujuan Anda dan belum ada saran yang tersedia, bagian **Waiting on you** di halaman permintaan menyediakan tombol **Review** agar Anda dapat menjalankannya secara manual; jika peninjauan sebelumnya tidak selesai, kartu menampilkan tombol **Review again**.

**Kartu saran** muncul di [To decide](inbox.md#to-decide) serta di bawah **Waiting on you** pada halaman permintaan:

| Bagian | Isi |
| --- | --- |
| Rekomendasi | **Recommends approving**, **Recommends approving on conditions**, **Recommends rejecting**, atau **Recommends asking for more**, disertai ringkasan satu kalimat |
| **What is asked** | Jumlah, nominal, atau nilai buku, beserta rincian perhitungannya |
| **Conditions** | Untuk persetujuan bersyarat, ketentuan yang perlu disertakan, misalnya "tugaskan dulu 2 unit dari stok dan beli sisanya 3 unit saja" |
| **Basis and details** | Tertutup secara default. Berisi **Basis**, **What could serve instead** dari stok atau perangkat tak terpakai, **Earlier requests of the kind**, **Risks**, dan **To add** |
| **Decision comment** | Draf komentar yang dapat langsung Anda edit |

![Saran Approval assistant di halaman To decide](https://static-docs.nocobase.com/v3/apps/itam/approval-suggestion.webp)

Tombol utama pada kartu mengikuti rekomendasinya: **Approve** jika merekomendasikan setuju (dengan atau tanpa syarat), dan **Reject** jika merekomendasikan tolak atau meminta kelengkapan tambahan. Mengklik tombol tersebut langsung menetapkan keputusan beserta komentar keputusannya. Penolakan wajib disertai komentar. Tidak ada status "dikembalikan untuk melengkapi data", sehingga jika diperlukan informasi tambahan, komentar akan menjelaskan hal yang harus dilengkapi, lalu pemohon memperbarui permintaan dan mengajukannya kembali.

- **Dismiss**: menyisihkan saran ini. Permintaan tetap menunggu persetujuan Anda, dan Anda dapat memutuskannya sendiri di halaman permintaan.
- **Revise**: tuliskan arahan Anda, misalnya "beli 3 unit saja", lalu klik **Adjust**. Approval assistant menyusun ulang saran sesuai keinginan Anda dan menggantikan saran sebelumnya.

Jika permintaan sudah diputuskan atau ditarik di tempat lain, saran akan ditandai **Handled elsewhere**. Menghapus pesanan pembelian atau penghapusan juga menghapus saran yang terkait dengannya.

**Menyesuaikan kriteria penilaiannya**: Approval assistant tidak memiliki ambang batas nominal atau jumlah bawaan. Tuliskan anggaran, perlengkapan standar, dan siklus penggantian perusahaan Anda di [panduan bisnis](agents.md#business-guidance), dan agen ini akan mengikutinya sebagai acuan utama. Metode kerjanya tertulis dalam skill `approval-review`, yang dapat Anda ubah di **System settings › AI › Skills**; model, skill, dan instruksinya diatur pada halamannya di **Agents**; lihat [Model, skill, dan instruksi](agents.md#models-skills-and-instructions). Siapa saja yang berwenang menyetujui diatur di [Pengaturan bisnis](settings.md#who-may-approve).
