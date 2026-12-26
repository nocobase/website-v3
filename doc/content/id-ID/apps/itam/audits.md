---
title: "Stock opname"
description: "Buat tugas stock opname di NocoITAM berdasarkan lokasi, departemen, atau kategori, periksa perangkat satu per satu, lalu selesaikan setiap perangkat yang memiliki selisih, tidak ditemukan, atau belum terdaftar."
---

Tugas stock opname memeriksa apakah perangkat di daftar aset sesuai dengan kondisi fisik di lapangan. Stock opname hanya mencakup perangkat; selisih jumlah pada aksesori, barang habis pakai, dan komponen dikoreksi melalui [Adjust quantity](stock.md#stock-and-locations) pada data stoknya. Secara default, daftar **Audits** ditampilkan sebagai papan dengan satu kolom untuk setiap status: Not started, In progress, To handle, Completed, dan Cancelled.

**Membuat tugas stock opname.** Di daftar **Audits**, pilih **New audit task**, masukkan nama, penanggung jawab, pelaksana (minimal satu orang), dan tanggal rencana, lalu tentukan **Scope**: saring berdasarkan lokasi, departemen, kategori, atau perangkat tertentu dengan minimal satu kondisi. Dialog menampilkan berapa banyak perangkat yang masuk dalam cakupan. Penanggung jawab memikul tanggung jawab atas keseluruhan tugas (secara default orang yang membuatnya), sedangkan pelaksana adalah orang-orang yang benar-benar melakukan penghitungan.

**Memulai stock opname.** Saat dimulai, sistem membuat daftar item stock opname berdasarkan cakupan pada saat itu, dan cakupannya tidak dapat diubah lagi. Para pelaksana menerima notifikasi di [Inbox](inbox.md#inbox), dan tugas muncul di kolom **Auditing** pada [Workbench](workbench-and-reports.md#workbench) milik pelaksana maupun penanggung jawab.

**Melakukan penghitungan.** Di **Audit items**, periksa perangkat satu per satu—temukan berdasarkan nomor aset, nama, atau nomor seri—lalu pilih hasil untuk masing-masing:

| Hasil | Kapan memilihnya |
| --- | --- |
| **Matched** | Perangkat ada di tempat, dan lokasi, penugasan, serta statusnya cocok dengan daftar aset |
| **Difference** | Perangkat ada di tempat, tetapi lokasi, penugasan, atau statusnya berbeda dengan daftar aset. Catat kondisi aktual yang ditemukan; minimal satu nilai harus berbeda dari daftar aset |
| **Not found** | Perangkat tidak ditemukan di lapangan |

Jika Anda menemukan perangkat di lapangan yang belum masuk daftar aset, catat menggunakan **Add unregistered device**. Progres penghitungan ditampilkan di bagian atas daftar item, dan Anda dapat menyaring berdasarkan yang sudah dihitung, belum dihitung, serta masing-masing hasil.

**Menyelesaikan stock opname.** Tombol **Finish count** baru muncul setelah seluruh perangkat selesai dihitung. Jika tidak ada selisih, tugas langsung selesai; jika ada selisih, statusnya berpindah ke "To handle" dan Anda menyelesaikannya satu per satu:

| Selisih | Cara menyelesaikannya |
| --- | --- |
| **Difference** | **Update to what was counted**: memperbarui lokasi, penugasan, dan status perangkat sesuai hasil penghitungan |
| **Not found** | **Mark lost**: perangkat ditandai hilang, dan dapat dipulihkan jika nanti ditemukan |
| **Unregistered** | **Register**: membuat data perangkat baru untuknya |

Anda juga dapat memilih **Leave as is** untuk jenis selisih mana pun. Jika selisihnya banyak, pilih **Explain the differences**: Asset Steward akan mengelompokkannya berdasarkan penyebab paling mungkin (pindah meja, salah catat pengguna, sedang diperbaiki, belum dikembalikan oleh karyawan yang keluar, benar-benar hilang, dan sebagainya) lalu menyarankan cara penanganan masing-masing. Setelah semua selisih diselesaikan, tugas selesai dan setiap perangkat yang dihitung mencatat waktu stock opname ini.

Perangkat yang belum melalui stock opname selama sejumlah hari tertentu akan muncul di peringatan "Devices not audited for N days" pada **Needs attention**; jumlah harinya diatur di [ambang batas pengingat](settings.md#reminder-thresholds). Cakupan dan selisih dari setiap stock opname tersedia di laporan **Audit results** pada [Laporan](workbench-and-reports.md#reports).
