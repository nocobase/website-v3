---
title: Artikel
description: Edit langsung artikel dari agen saat meninjaunya, minta AI menulis ulang teks yang dipilih, kelola versi dan terjemahan, lalu terbitkan ke CMS atau repositori.
---

Pada tugas menulis artikel blog, menulis dokumentasi, atau mengubah artikel yang ada, agen menyerahkan draf pertama, lalu Anda mengedit, menerjemahkan, dan menerbitkannya di halaman tugas, tanpa menyalin antar alat.

![Tugas artikel, dengan draf yang tersimpan di CMS dan pratinjau artikel](https://static-docs.nocobase.com/v3/apps/reach/en/article-cms.webp)

## Mengedit dan menulis ulang dengan AI

Setelah tugas masuk tahap tinjauan, Anda dapat langsung mengedit judul, ringkasan, alamat, dan isi artikel, dan perubahan Anda tersimpan otomatis. Anda dapat menyisipkan gambar, tabel, dan tautan. Hanya satu orang yang mengedit pada satu waktu; yang lain dapat membaca.

Untuk mengubah satu bagian, pilih teksnya, klik **Tulis ulang dengan AI**, dan jelaskan caranya, misalnya “lebih ringkas”. AI hanya menulis ulang bagian yang dipilih, dan Anda dapat memakai hasilnya, terus menyesuaikannya, atau membuangnya.

Untuk menyasar pembaca yang berbeda atau menata ulang artikel, klik **Minta perubahan** dan serahkan seluruhnya ke agen. Suntingan Anda sendiri disimpan dahulu sebagai versi, dan agen melanjutkan dari sana.

## Riwayat versi

Sebuah versi disimpan setiap kali agen menyerahkan hasil dan setiap kali Anda meminta perubahan. Klik **Lihat semua versi** untuk melihat masing-masing dan memulihkan yang mana pun. Pemulihan membuat versi baru, dan versi sebelumnya tetap ada dalam riwayat, sehingga Anda dapat kembali.

## Terjemahan

Artikel pertama kali ditulis dalam bahasa utamanya. Setelah versi itu disetujui, agen menerjemahkannya ke bahasa lain yang Anda centang, lalu Anda meninjau dan menerbitkannya bersamaan. Bahasa utama dapat diubah sampai artikel disetujui.

Saat artikel yang ada diubah, agen memperbarui terjemahannya sesuai perubahan pada bahasa utama dan membiarkan sisanya. Bahasa yang belum dimiliki artikel diterjemahkan secara lengkap.

Jika Anda hanya memerlukan terjemahan, buat tugas dengan panduan kerja **Terjemahkan ke bahasa lain**, lalu pilih artikel dan bahasanya. Agen hanya menulis bahasa yang Anda centang dan tidak mengubah aslinya.

## Terbitkan

Setelah disetujui, artikel diterbitkan sesuai [tujuan penerbitan](publishing-targets.md)-nya:

- **Artikel baru**: disimpan sebagai draf di CMS, belum dipublikasikan. Anda mengatur sampul, memeriksa tata letak, dan menerbitkannya di CMS. NocoReach memeriksa setiap 30 menit, dan begitu artikel diketahui sudah terbit, pencatatan hasil dimulai.
- **Artikel yang sudah ada**: diperbarui langsung di CMS.
- **File Git**: di-commit ke repositori, lalu ditayangkan oleh proses situs web Anda sendiri.

Sebelum menulis, NocoReach membaca artikel di tujuan sekali lagi. Jika seseorang sudah mengubahnya, NocoReach berhenti dan menampilkan perbedaan kedua sisi, dan Anda memutuskan versi mana yang dipertahankan.
