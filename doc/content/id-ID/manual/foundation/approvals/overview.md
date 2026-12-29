---
title: Ringkasan
description: Pelajari kegunaan dan cara kerja persetujuan, perbedaan Community dan Pro, langkah memulai, serta panduan bacaan sesuai peran Anda.
---

NocoBase 3 menyediakan fitur persetujuan tingkat enterprise secara bawaan. Setiap persetujuan memiliki formulirnya sendiri dan dapat terhubung dengan data bisnis. Permohonan dirutekan berdasarkan struktur organisasi dan kondisi bisnis, sementara server menegakkan izin field pada setiap langkah. Setiap alur memiliki pengelolaan versi, sehingga merilis versi baru tidak mengganggu permohonan yang sedang berjalan.

Mengonfigurasi kondisi multi-cabang, izin peran, dan tautan data node demi node memakan waktu lama dan rawan kesalahan. NocoBase 3 memadukan persetujuan dengan orkestrasi Agen: jelaskan aturan bisnis dalam bahasa sehari-hari, lalu Agen menghasilkan formulir, alur, izin field, dan pengujian otomatis untuk ditinjau dan diaktifkan oleh administrator.

![Desainer persetujuan, menampilkan versi saat ini, alur yang bercabang berdasarkan nominal, serta pengaturan penyetuju dan metode persetujuan](https://static-docs.nocobase.com/v3/manual/foundation/approvals/approvals-designer-20261225.webp)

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
- **Data bisnis dapat ditautkan**: data permohonan disimpan secara terpisah, sehingga tabel bisnis tidak wajib dibuat terlebih dahulu. Saat diperlukan, hook dapat membaca atau menulis data bisnis pada saat pengajuan, persetujuan, pembatalan, dan momen lainnya. Mesin Community menjalankan hook yang dikirimkan bersama repositori kode yang bekerja pada tabel bisnis lokal; tampilan Events online, penulisan hook oleh Agen, serta sinkronisasi dengan sistem eksternal memerlukan Pro.
- **Manusia yang mengambil keputusan**: Agen dapat membuat, mengubah, dan menguji persetujuan. Mengaktifkan persetujuan, menggunakan versi baru, serta menyetujui atau menolak permohonan selalu dilakukan oleh manusia.

Untuk struktur paket persetujuan, jaminan data dan izin, serta batasan CLI, lihat [Referensi developer › File paket persetujuan](reference/files.md).

## Community dan Pro

Templat aplikasi bawaan sudah menyertakan persetujuan edisi Community. Edisi Pro melengkapinya dengan desainer visual, Agen online, dan fitur kolaborasi lanjutan. Kedua edisi berbagi mesin persetujuan dan format data yang sama, sehingga peningkatan edisi berjalan mulus tanpa memengaruhi persetujuan dan permohonan yang sudah ada.

| Kemampuan | Community | Tambahan di Pro |
| --- | --- | --- |
| Pembangunan alur | Agen lokal | Desainer, Agen online |
| Pengujian | Pemeriksaan dan pengujian lokal | Simulasi, eksekusi pengujian online |
| Penangan | Peran, orang tertentu, pemohon | Departemen, atasan, field formulir |
| Beberapa penyetuju | Salah satu, semua orang, berurutan | Berdasarkan rasio atau jumlah, penggabungan berulang |
| Penangan kosong | Tindakan gagal | Alihkan ke administrator, setujui otomatis |
| Penanganan | Setujui, tolak, kembalikan, komentar | Alihkan, tambah penandatangan, ingatkan, delegasikan |
| Data bisnis | Menjalankan hook tabel lokal bawaan kode | Tampilan Events online, skill penulisan hook, sinkronisasi eksternal |
| Output | Lihat online | Cetak, templat Word, CSV |
| Versi | Riwayat, beralih, hapus | Salin, bandingkan, impor, ekspor |
| Administrasi | Lihat semua, hentikan | Tugaskan ulang, tugaskan, serah terima tugas |
| Notifikasi | Bawaan aplikasi | Penimpaan per alur dan node |

## Langkah memulai

1. **Jelaskan kebutuhan Anda**: beri tahu Agen siapa yang memulai permohonan, siapa yang menyetujui, dan berdasarkan kondisi apa, lalu biarkan Agen [membuat persetujuan](quickstart.md).
2. **Sesuaikan alur**: terus [minta Agen melakukan perubahan](design-with-agent.md), atau ubah langsung di [desainer](designer.md) Pro.
3. **Tinjau dan aktifkan**: periksa alur, penangan, dan hasil pengujian, lalu [aktifkan persetujuan](versions.md#enable-an-approval).
4. **Mulai dan tangani permohonan**: pemohon dan penangan bekerja melalui [pusat persetujuan](center.md).

## Panduan bacaan menurut peran

| Peran | Bacaan yang disarankan |
| --- | --- |
| Baru mengenal persetujuan | [Mulai cepat](quickstart.md) |
| Perancang alur | [Merancang dengan Agen](design-with-agent.md), [Desainer alur](designer.md), [Versi dan rilis](versions.md) |
| Administrator persetujuan | [Manajemen persetujuan](manage.md), [Pusat persetujuan](center.md), [FAQ](faq.md) |
| Mekanisme internal dan pemecahan masalah | [Referensi developer › File paket persetujuan](reference/files.md), [FAQ](faq.md) |
| Developer aplikasi dan plugin | [Referensi developer › Pengembangan ekstensi](reference/extensions.md) |
