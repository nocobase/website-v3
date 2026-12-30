---
title: Eksekusi dan tinjauan
description: Pilih panduan kerja dan mulai agen, tinjau hasilnya, minta perubahan, dan lanjutkan setelah eksekusi atau penerbitan gagal.
---

Agen mengikuti langkah yang ditetapkan panduan kerja dan berhenti di setiap langkah yang perlu ditinjau. Perubahan situs web dan artikel hanya diterbitkan setelah Anda menyetujuinya.

## Pilih panduan kerja

Buka tugas yang belum dimulai, periksa penjelasan yang akan diterima agen, dan pastikan:

- **Panduan kerja**: NocoReach merekomendasikan satu berdasarkan isi tugas, dan Anda dapat memilih yang lain dari daftar. Klik **Lihat langkah** untuk mengetahui apa yang akan dilakukan agen dan di mana Anda meninjau; lihat [Panduan kerja](playbooks.md).
- **Halaman yang diubah**: dipilih dari konten situs web Anda. Satu tugas dapat mencakup beberapa halaman.
- **Perubahan ke**: repositori kode sumber situs web, atau [tujuan penerbitan](publishing-targets.md) seperti CMS blog Anda.
- **Agen**: agen default proyek, kecuali Anda memilih yang lain untuk tugas ini di **Properti**.

![Tugas sebelum dimulai, dengan penjelasan, panduan kerja, dan halaman yang diubah](https://static-docs.nocobase.com/v3/apps/reach/en/task-start.webp)

Untuk menambahkan permintaan, tinggalkan pesan bagi agen di **Aktivitas**, misalnya “Ubah versi bahasa Inggris saja.”

## Mulai dan hentikan

Klik **Mulai**, dan tugas berpindah ke **Sedang berlangsung**. Jika tidak ada [lingkungan eksekusi](agents.md#runtimes) yang online, tugas menunggu dalam antrean dan dimulai saat ada yang tersedia.

Selama berjalan, Anda dapat mengikuti kemajuan agen dan menghentikannya kapan saja. Setelah dihentikan, mulai lagi langkah tersebut, atau **Ganti panduan kerja** dan jalankan dari awal. Panduan kerja tidak dapat diganti lagi setelah tugas diterbitkan.

Langkah-langkah tersebut adalah urutan yang disarankan. Jika ada langkah yang tidak dapat dikerjakan agen, selesaikan sendiri, isi hasilnya, dan lanjutkan.

## Tinjau hasil

Saat tugas berpindah ke **Perlu tindakan Anda**, penanggung jawabnya diberi tahu. Buka tugas dan tinjau sesuai jenis hasilnya:

- **Dokumen**: laporan riset, kerangka, draf balasan komunitas, dan sebagainya. Klik **Edit langsung** untuk mengubahnya sendiri, lalu **Terima**.
- **Perubahan situs web**: isi setiap halaman sebelum dan sesudah, dengan tautan ke pratinjau dan PR. Setelah Anda setujui, NocoReach menggabungkan PR dan memeriksa apakah perubahannya sudah muncul di situs yang tayang.
- **Artikel**: diedit langsung di kartu tinjauan; lihat [Artikel](articles.md).

![Meninjau perubahan situs web, dengan isi sebelum dan sesudah serta hasil pemeriksaan otomatis](https://static-docs.nocobase.com/v3/apps/reach/en/review-page.webp)

![Meninjau dokumen, yang dapat Anda terima, kembalikan dengan permintaan, atau edit langsung](https://static-docs.nocobase.com/v3/apps/reach/en/review-document.webp)

Draf balasan komunitas ditampilkan terpisah untuk setiap kiriman. Salin draf dan balas di utas aslinya.

## Minta perubahan

Klik **Minta perubahan** dan jelaskan apa yang kurang tepat serta apa yang Anda inginkan, lalu agen menyerahkan versi baru. Versi dan permintaan sebelumnya tetap disimpan, sehingga Anda dapat membandingkan atau memulihkannya.

Jika Anda menemukan masalah setelah perubahan situs web tayang, Anda dapat membatalkannya di halaman tugas, dan NocoReach membuka PR yang mengembalikannya.

<span id="retry-after-a-failure"></span>
## Coba lagi setelah gagal

Jika eksekusi atau penerbitan gagal, halaman tugas menampilkan alasannya dan apa yang harus dilakukan. Kasus yang umum:

| Alasan | Yang harus dilakukan |
| --- | --- |
| Lingkungan eksekusi offline | Jalankan Runner di komputer tersebut |
| Alat coding belum masuk, atau kuotanya habis | Masuk, tunggu kuota pulih, atau gunakan agen lain |
| Tidak ada izin untuk repositori | Masuk ke GitHub di komputer tersebut dengan akun yang memiliki akses |
| PR tidak dapat digabungkan | Selesaikan konflik atau pemeriksaan yang gagal lalu coba lagi, atau minta agen memperbarui perubahannya |
| Orang lain mengubah artikel di CMS | Bandingkan perbedaannya, pilih versi yang dipertahankan, dan tinjau lagi |

![Tugas yang gagal diterbitkan, dengan alasan serta opsi untuk mencoba lagi atau menandainya sudah diterbitkan manual](https://static-docs.nocobase.com/v3/apps/reach/en/task-failure.webp)

Kemudian klik **Coba lagi**. Tugas dilanjutkan dari langkah yang gagal, dan langkah yang sudah selesai tidak diulang. Anda juga dapat meninggalkan pesan bagi agen tentang apa yang terjadi, atau mengerjakan langkah itu sendiri dan menandainya selesai secara manual.
