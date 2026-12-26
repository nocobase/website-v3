---
title: "Karyawan, karyawan masuk, dan karyawan keluar"
description: "Lihat perangkat, aksesori, dan seat lisensi software yang tercatat atas nama setiap karyawan di NocoITAM, siapkan perangkat karyawan baru dari perlengkapan onboarding, serta tarik kembali aset dan serah terimakan data saat karyawan keluar."
---

Karyawan adalah pegawai yang tercatat dalam daftar aset, dikelola di **Reference data › People**. Karyawan tidak memiliki akun NocoITAM; hanya tim TI yang masuk ke sistem, dan data karyawan milik anggota tim TI terhubung dengan akunnya melalui **Linked user account**.

**Status** karyawan mengikuti tanggalnya: **Joining** sebelum tanggal masuk kerja, **Left** setelah tanggal keluar tiba, dan **Active** di luar kondisi tersebut. **Position** dipilih dari jabatan yang tersedia di departemennya, dan perlengkapan onboarding dicocokkan berdasarkan departemen serta jabatan.

## Aset yang dipegang karyawan

Tab **In their name** pada halaman karyawan mencantumkan semua aset yang tercatat atas namanya:

- **Devices**: perangkat yang ditugaskan atau dipinjamkan kepadanya, serta perangkat yang direservasi untuknya.
- **Accessories, consumables and components**: aksesori yang diberikan kepadanya, serta barang habis pakai yang telah diambilnya.
- **Entitlement seats**: seat lisensi software yang diberikan kepadanya.

Setiap baris dapat ditarik kembali secara langsung, misalnya **Return** untuk perangkat atau **Reclaim** untuk seat. Centang beberapa baris untuk menjalankan **Take back** sekaligus; status dan lokasi tujuan pengembalian perangkat cukup dimasukkan satu kali. Perangkat yang sedang dalam perbaikan baru dapat dikembalikan setelah perbaikannya selesai.

<span id="onboarding-kits-and-preparing-joiners"></span>
## Perlengkapan onboarding dan persiapan karyawan baru

**Perlengkapan onboarding** (onboarding kit) menetapkan apa saja yang harus diterima oleh karyawan baru. Pengaturannya ada di tab **Onboarding kits** pada **Reference data › Departments**:

- Setiap departemen memiliki **Department default kit**. Departemen yang tidak memiliki perlengkapan sendiri akan menggunakan perlengkapan milik departemen induknya.
- Setiap jabatan di suatu departemen dapat menggunakan perlengkapan bawaan departemen, atau mengaktifkan **Own kit**, yang menyalin perlengkapan bawaan tersebut agar dapat Anda sesuaikan.
- Setiap item dalam perlengkapan memiliki jenis aset, diikuti model spesifik, kategori (model apa saja dalam kategori tersebut), atau produk software, beserta jumlahnya.

Buat data karyawan di **Reference data › People** lengkap dengan departemen, jabatan, dan tanggal masuk kerja di masa mendatang agar ia tercatat sebagai karyawan baru. Ia akan muncul di kolom **Staff changes** pada [Workbench](workbench-and-reports.md#workbench) hingga seluruh perlengkapannya siap. **Onboarding owner** karyawan baru adalah anggota tim TI yang menyiapkan perangkatnya, yang secara default adalah orang yang menginput datanya. Karyawan yang tanggal masuk kerjanya lebih dari 30 hari sebelum datanya dimasukkan dicatat sebagai karyawan lama dan tidak disiapkan melalui perlengkapan onboarding.

Di bagian atas tab **In their name** milik karyawan baru terdapat kartu **Onboarding**, yang mencantumkan setiap item perlengkapan onboarding dan menampilkan progres "N of M prepared":

- **Dipilih dari stok**: untuk perangkat, perangkat di lokasi kantor karyawan baru dengan sisa garansi terlama diprioritaskan terlebih dahulu; untuk aksesori dan barang habis pakai, dipilih stok dengan jumlah yang mencukupi; untuk lisensi software, dipilih lisensi dengan seat kosong. Seat untuk lisensi per perangkat diberikan ke komputer karyawan baru tersebut. Jika Anda kurang cocok dengan perangkat yang dipilih, pilih **Change**.
- **Satu per satu**: sebelum karyawan baru mulai bekerja, pilih **Reserve** untuk mereservasi perangkat hingga hari pertamanya; setelah ia mulai bekerja, pilih **Assign**. Untuk aksesori, pilih **Issue**, dan untuk lisensi software, pilih **Assign a seat**. **Do all** menjalankan seluruh saran secara berurutan; jika ada satu yang gagal, proses tetap dilanjutkan untuk item lainnya beserta penjelasan alasannya.
- **Item yang tidak diperlukan**: jika karyawan baru membawa monitor sendiri atau tidak memerlukan komputer kedua, pilih **Mark as not needed** pada item tersebut agar tidak lagi dihitung dalam progres.

Saat stok tidak mencukupi, kartu ini akan mencari sumber lain terlebih dahulu: pesanan pembelian yang sudah dibuat dan dapat tiba sebelum tanggal masuk kerja, serta perangkat yang dikembalikan oleh rekan kerja yang keluar sebelum tanggal tersebut, lengkap dengan tanggal ketersediaannya. Item yang masih kurang ditampilkan sebagai "N missing" beserta batas hari terakhir pemesanan, yaitu tanggal masuk kerja dikurangi hari persiapan perangkat karyawan baru dan waktu tunggu pembelian (secara default 3 dan 7 hari, diatur di [batas pengingat](settings.md#reminder-thresholds)). Item yang kurang dibeli melalui [pesanan pembelian](purchases.md) biasa dengan alasan New hire serta departemen dan tanggal masuk kerja karyawan baru; jika belum dipesan melewati batas hari terakhir pemesanan, peringatan "Joiner items past their last order day" akan muncul di **Needs attention**.

Item pada kartu ini dipilih menggunakan aturan yang hanya mempertimbangkan stok, lokasi, dan garansi. Penanggung jawab onboarding dapat memilih **Choose** agar AI juga mempertimbangkan jumlah perbaikan, rencana penggantian, dan faktor lainnya, lalu menjelaskan alasan tiap pilihan; lihat [Onboarding suggestions](onboarding-suggestions.md).

<span id="offboarding-and-handover"></span>
## Offboarding dan serah terima

Pada halaman karyawan, pilih **Mark as left** untuk mencatat tanggal keluarnya sebagai hari ini; Anda juga dapat memasukkan tanggal keluar lebih awal, dan statusnya akan berubah menjadi Left pada malam harinya. Saat seorang karyawan berstatus Left:

- Sistem mencatat seluruh aset atas namanya pada saat itu serta data yang menjadi tanggung jawabnya sebagai daftar yang harus ditarik kembali.
- Jika ia memiliki akun NocoITAM, akun tersebut dinonaktifkan secara otomatis dan seluruh sesinya diakhiri. Jika tidak dapat dinonaktifkan otomatis (misalnya, ia adalah administrator terakhir atau itu akun Anda sendiri), tab **In their name** akan mengingatkan Anda untuk menonaktifkannya secara manual di **System settings › Users**. Jika status keluar dibatalkan, akun yang sempat dinonaktifkan karenanya akan dipulihkan kembali.
- Pada malam harinya, sistem memberi tahu penanggung jawab dari masing-masing aset atas namanya agar setiap penanggung jawab menangani bagiannya sendiri.

Karyawan yang keluar muncul di kolom **Staff changes** pada Workbench, dan kartunya menampilkan progres "N of M settled". Pada tab **In their name** miliknya:

- **Menarik kembali aset**: tarik kembali perangkat, aksesori, dan seat satu per satu, atau centang beberapa sekaligus lalu pilih **Take back**. Item yang sudah dikembalikan, ditransfer, dihapus, atau ditandai hilang akan berstatus "Settled".
- **Serah terima data**: jika karyawan yang keluar adalah anggota tim TI, seluruh perangkat, data stok, dan lisensi software yang menjadi tanggung jawabnya—beserta pesanan pembelian, penghapusan, perbaikan, dan tugas stock opname yang masih berjalan, serta karyawan baru yang ia tangani sebagai onboarding owner—harus dialihkan ke rekan kerja yang masih aktif. Pilih **Hand over** untuk menentukan penanggung jawab baru, atau centang beberapa sekaligus lalu pilih **Hand over** secara bersamaan.

Setelah semuanya beres, karyawan yang keluar tersebut akan hilang dari Workbench. Karyawan yang sudah keluar tidak dapat diberikan aset lagi dan tidak muncul dalam daftar pilihan penanggung jawab.
