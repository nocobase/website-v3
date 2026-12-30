---
title: "Impor dan ekspor"
description: "Impor prospek, peluang, perusahaan, dan kontak ke NocoCRM dari file CSV, serta ekspor rekaman yang dapat Anda lihat."
---

Prospek, peluang, perusahaan, dan kontak dapat diimpor dan diekspor sebagai file CSV dari masing-masing halaman daftar. Tugas dan persetujuan tidak didukung.

## Mengimpor rekaman

Pengguna yang memiliki izin membuat rekaman akan melihat tombol **Import CSV** pada bilah alat daftar.

1. Pilih **Import CSV**, lalu pilih **Download template**. Judul kolom pada templat adalah nama field yang diharapkan NocoCRM.
2. Isi baris data. Untuk rekaman terkait, seperti perusahaan pada peluang atau penanggung jawab rekaman, masukkan ID-nya. [Field kustom](custom-fields.md) milik perusahaan dan kontak masing-masing memiliki satu kolom; pisahkan beberapa pilihan dengan koma atau titik koma.
3. Pilih file Anda. NocoCRM akan memeriksanya dan menampilkan jumlah baris yang dapat diimpor.

Satu file dapat memuat hingga 500 baris dan berukuran maksimal 5 MB. Semua baris disimpan sekaligus: jika satu baris gagal, tidak ada baris yang disimpan.

Prospek hasil impor tidak ditindaklanjuti secara otomatis oleh AI. Agar prospek tersebut ditinjau, jalankan tindak lanjut pada masing-masing prospek, atau tunggu pemeriksaan harian.

## Mengekspor rekaman

**Export CSV** mengekspor semua rekaman yang sesuai dengan filter daftar saat ini, lengkap dengan field yang boleh Anda lihat. Ekspor memerlukan izin akses **Export records**, yang dimiliki oleh manajer penjualan; lihat [Peran dan izin akses](roles-and-permissions.md).
