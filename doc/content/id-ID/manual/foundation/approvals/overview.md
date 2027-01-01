---
title: Ringkasan
description: Pelajari kegunaan dan cara kerja persetujuan, perbedaan Community dan Pro, langkah memulai, serta panduan bacaan sesuai peran Anda.
---

NocoBase 3 menyediakan fitur persetujuan tingkat enterprise secara bawaan. Setiap persetujuan memiliki formulirnya sendiri dan dapat terhubung dengan data bisnis. Permohonan dirutekan berdasarkan struktur organisasi dan kondisi bisnis, sementara server menegakkan izin field pada setiap langkah. Setiap alur memiliki pengelolaan versi, sehingga merilis versi baru tidak mengganggu permohonan yang sedang berjalan.

Mengonfigurasi kondisi multi-cabang, izin peran, dan tautan data node demi node memakan waktu lama dan rawan kesalahan. NocoBase 3 memadukan persetujuan dengan orkestrasi Agen: jelaskan aturan bisnis dalam bahasa sehari-hari, lalu Agen menghasilkan formulir, alur, izin field, dan pengujian otomatis untuk ditinjau dan diaktifkan oleh administrator.

![Desainer persetujuan, menampilkan versi saat ini, alur yang bercabang berdasarkan nominal, serta pengaturan penyetuju dan metode persetujuan](https://static-docs.nocobase.com/v3/manual/foundation/approvals/designer-flow-20261231.webp)

## Kapan menggunakan persetujuan

Pengajuan cuti, klaim biaya, pembelian, kontrak, dan penggunaan stempel perusahaan semuanya cocok dijalankan melalui persetujuan. Fitur ini tepat digunakan apabila salah satu kondisi berikut terpenuhi:

- Satu orang atau lebih memberikan konfirmasi secara bertahap, dan komentar beserta waktunya harus tersimpan.
- Aturan bergantung pada kondisi tertentu, seperti menambahkan tinjauan keuangan di atas nominal tertentu.
- Setiap langkah melihat atau mengubah konten yang berbeda, misalnya hanya tim keuangan yang boleh mengubah nominal.
- Hasil persetujuan harus memperbarui data bisnis, seperti memotong anggaran saat pembelian disetujui.

Jika hanya satu orang yang menandai sebuah data sebagai terkonfirmasi, cukup gunakan field status pada tabel bisnis.

## Cara kerja persetujuan

- **Satu mesin, dua alur kerja**: Community dan Pro berbagi mesin persetujuan serta format paket persetujuan yang sama. Community menggunakan Agen lokal di dalam repositori aplikasi dengan pengiriman Git; Pro menambahkan desainer alur di browser, Agen online, dan fitur kolaborasi enterprise di atas inti yang sama.
- **Orkestrasi Agen**: jelaskan kebutuhan bisnis dalam bahasa sehari-hari, lalu Agen lokal atau online merancang formulir, alur, penangan, dan izin field, kemudian menjalankan pemeriksaan dan pengujian sebelum menyerahkan hasilnya untuk ditinjau.
- **Versi tidak berubah setelah digunakan**: begitu sebuah versi pernah menerima permohonan, versi tersebut tidak dapat diedit lagi dan perubahan masuk ke versi baru. Permohonan yang sudah berjalan tetap selesai mengikuti aturan aslinya.
- **Event dan data bisnis**: data permohonan disimpan terpisah sehingga tidak memerlukan tabel bisnis terlebih dahulu. Bila diperlukan, event membaca atau menulis data bisnis saat pengajuan, persetujuan, atau pembatalan. Community mendukung penulisan dan eksekusi event dasar pada tabel lokal dan fungsi server sinkron lewat Agen lokal, serta menyertakan tampilan Events hanya-baca di Desain alur; Pro menambahkan penulisan oleh Agen online, penulisan balik basis data eksternal, dan sinkronisasi eksternal asinkron.
- **Manusia yang mengambil keputusan**: Agen dapat membuat, mengubah, dan menguji persetujuan. Mengaktifkan persetujuan, menggunakan versi baru, serta menyetujui atau menolak permohonan selalu dilakukan oleh manusia.

Untuk struktur paket persetujuan, jaminan data dan izin, serta batasan CLI, lihat [Pengembangan › Definisi](../../../develop/app/approvals/definition.md).

## Community dan Pro

Templat aplikasi bawaan sudah menyertakan persetujuan edisi Community. Edisi Pro melengkapinya dengan desainer visual, Agen online, dan fitur kolaborasi lanjutan. Kedua edisi berbagi mesin persetujuan dan format data yang sama, sehingga peningkatan edisi berjalan mulus tanpa memengaruhi persetujuan dan permohonan yang sudah ada.

| Kemampuan | Community | Tambahan di Pro |
| --- | --- | --- |
| Pembangunan alur | Agen lokal | Desainer, Agen online |
| Node alur | Mulai, persetujuan, penanganan, cabang, tembusan | Persetujuan paralel, sub-alur |
| Pengujian | Pemeriksaan dan pengujian lokal | Simulasi, eksekusi pengujian online |
| Penangan | Peran, orang tertentu, pemohon; departemen dan atasan dengan plugin departemen (atasan langsung memerlukan edisi Enterprise) | Orang dari field formulir, pemilihan penangan secara visual |
| Beberapa penyetuju | Salah satu, semua orang, berurutan | Berdasarkan rasio atau jumlah, penggabungan berulang |
| Penangan kosong | Tindakan gagal | Alihkan ke administrator, setujui otomatis |
| Penanganan | Setujui, tolak, kembalikan, komentar | Alihkan, tambah penandatangan, ingatkan, delegasikan |
| Event | Menulis dan menjalankan event dasar, tampilan Events hanya-baca | Penulisan oleh Agen online, penulisan balik DB eksternal, sinkronisasi asinkron |
| Output | Lihat online | Cetak, templat Word, CSV |
| Versi | Riwayat, salin (untuk penangan), beralih, hapus | Bandingkan, impor, ekspor |
| Administrasi | Lihat semua, hentikan | Tugaskan ulang, tugaskan, pemulihan masalah sub-alur, serah terima tugas |
| Notifikasi | Bawaan aplikasi (mengikuti kanal yang aktif) | Penimpaan per alur dan node |

## Langkah memulai

1. **Jelaskan kebutuhan Anda**: beri tahu Agen siapa yang memulai permohonan, siapa yang menyetujui, dan berdasarkan kondisi apa, lalu biarkan Agen [membuat persetujuan](quickstart.md).
2. **Sesuaikan alur**: terus [minta Agen melakukan perubahan](agent.md), atau ubah langsung di [desainer](config.md) Pro.
3. **Tinjau dan aktifkan**: periksa alur, penangan, dan hasil pengujian, lalu [aktifkan persetujuan](config.md#kontrol-versi).
4. **Mulai dan tangani permohonan**: pemohon dan penangan bekerja melalui [pusat persetujuan](center.md).

## Panduan bacaan menurut peran

| Peran | Bacaan yang disarankan |
| --- | --- |
| Baru mengenal persetujuan | [Mulai cepat](quickstart.md) |
| Perancang alur | [Menggunakan Agen](agent.md), [Konfigurasi persetujuan](config.md), [Jenis node](nodes.md) |
| Pengaju dan penangan | [Pusat persetujuan](center.md) |
| Administrator persetujuan | [Manajemen persetujuan](manage.md), [FAQ](faq.md) |
| Developer aplikasi dan plugin | [Pengembangan › Definisi](../../../develop/app/approvals/definition.md), [Pengembangan ekstensi](../../../develop/app/approvals/extensions.md) |
