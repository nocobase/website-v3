---
title: "Workbench dan laporan"
description: "Pantau risiko yang perlu perhatian dan pekerjaan tim yang tertunda di Workbench NocoITAM, serta lihat data aset, biaya, kepatuhan software, dan operasional dalam laporan."
---

<span id="workbench"></span>
## Workbench

**Workbench** adalah halaman pertama yang Anda lihat setelah masuk, dan menjawab pertanyaan "apa yang perlu ditangani sekarang". Bagian [Perlu perhatian](#needs-attention) berada di bagian atas halaman, diikuti daftar pekerjaan Anda di bawahnya dalam kolom-kolom berdasarkan jenis pekerjaan:

![Workbench dengan bagian Needs attention di atas dan daftar pekerjaan dalam kolom berdasarkan jenis di bawahnya](https://static-docs.nocobase.com/v3/apps/itam/workbench.webp)

| Kolom | Isi |
| --- | --- |
| **To approve** | Pesanan pembelian dan penghapusan yang menunggu persetujuan |
| **Staff changes** | Karyawan baru yang perlengkapannya belum lengkap, dan karyawan yang keluar yang proses penyelesaiannya belum tuntas |
| **Loans overdue** | Perangkat yang melewati tanggal pengembalian yang dijadwalkan dan belum dikembalikan |
| **MDM review** | Perangkat yang datanya berbeda dengan Intune atau Jamf, serta perangkat yang hanya tercatat di salah satu sisi |
| **Purchasing** | Pesanan pembelian yang sudah disetujui dan menunggu dipesan, atau sudah dipesan dan menunggu pengiriman, dengan pengiriman yang terlambat di urutan teratas |
| **In repair** | Perbaikan yang sedang berlangsung |
| **Disposing** | Penghapusan yang sudah disetujui dan menunggu dieksekusi |
| **Auditing** | Tugas stock opname yang sedang berlangsung |

Sakelar **All / Mine** di halaman ini menentukan pekerjaan siapa yang ditampilkan; pengaturan default-nya adalah **Mine**:

- Kolom To approve, Purchasing, In repair, Disposing, dan Auditing hanya menampilkan data yang Anda tangani, yang menunggu persetujuan Anda, atau yang sedang Anda hitung.
- Karyawan baru di Staff changes hanya menampilkan mereka yang Anda tangani sebagai onboarding owner.
- Serah terima karyawan yang keluar dan pinjaman yang terlambat merupakan urusan seluruh tim, sehingga semua orang melihat seluruh daftarnya, dengan tanda khusus pada kartu untuk bagian yang Anda tangani.

Pilih **All** untuk melihat daftar pekerjaan seluruh tim, misalnya untuk mengambil alih tugas rekan kerja yang sedang cuti. Deretan angka di atas kolom menunjukkan jumlah item pada masing-masing kolom; klik angkanya untuk langsung menuju kolom tersebut. Anda dapat beralih antara tampilan papan (board) dan daftar (list). Mengklik kartu akan membuka datanya, dan kartu akan hilang dengan sendirinya dari Workbench setelah ditangani. Angka di sebelah **Workbench** pada menu menunjukkan total pekerjaan milik Anda sendiri.

<span id="needs-attention"></span>
## Perlu perhatian

**Needs attention** mencantumkan berbagai risiko pada aset Anda, yang dihitung ulang dari data terkini setiap kali halaman dibuka. Setiap entri menampilkan jumlah temuan, aturan yang memicunya, dan data pertama yang ditemukan; buka entri tersebut untuk melihat semuanya. Aturan yang tidak menemukan masalah tidak akan ditampilkan.

| Aturan | Keterangan |
| --- | --- |
| **Device warranty ends within N days** | Perangkat yang sedang digunakan |
| **Subscriptions auto-renewing within N days** | Anda akan ditagih secara otomatis; jika tidak ingin memperpanjang, batalkan sekarang (perpanjangan bulanan dikecualikan) |
| **Subscriptions ending within N days** | Perpanjangan otomatis mati, sehingga layanan berhenti pada tanggal tersebut; jika masih ingin digunakan, perpanjang sekarang |
| **Perpetual maintenance ending within N days** | Lisensinya sendiri tidak kedaluwarsa; yang berakhir adalah dukungan dan pembaruan |
| **Subscriptions ended but still holding seats** | Tidak lagi diperpanjang dan sudah melewati tanggal berakhir, tetapi seat masih terpasang |
| **Entitlements over-allocated** | Jumlah seat yang diberikan melebihi jumlah yang dimiliki |
| **Subscriptions over N% idle seats** | Anda dapat mengurangi jumlah seat sebelum perpanjangan |
| **Devices in stock over N days** | Perangkat tersedia yang sudah lama tidak digunakan siapa pun |
| **Devices not audited for N days** | Perangkat yang belum dihapus |
| **Device department differs from the holder’s** | Departemen pemilik perangkat berbeda dengan departemen pemegangnya saat ini |
| **Accessories / Consumables / Components below minimum** | Jumlah tersedia berada di bawah stok minimum, dihitung terpisah untuk setiap jenis |
| **Joiner items past their last order day** | Item yang harus dibeli sebelum karyawan baru mulai bekerja tetapi sudah melewati batas hari terakhir pemesanan |

Jumlah hari dan rasio pada aturan-aturan tersebut diatur di bawah **Reminder thresholds** pada [pengaturan bisnis](settings.md#reminder-thresholds).

<span id="reports"></span>
## Laporan

**Reports** menyediakan sepuluh laporan bawaan dalam empat kelompok:

| Kelompok | Laporan |
| --- | --- |
| **Assets** | **Overview** (angka-angka utama), **Asset ledger** (setiap perangkat, data stok, dan lisensi software, beserta pemegang dan biayanya), **Distribution** (berdasarkan status, kategori, lokasi, departemen, dan usia) |
| **Cost** | **Costs & depreciation** (belanja pembelian, nilai buku, penyusutan pada periode terkait, dan biaya langganan), **IT cost per person** (penyusutan, aksesori, seat, dan biaya langganan yang dialokasikan ke karyawan dan departemen) |
| **Software and expiry** | **Warranty & expiry** (garansi dan lisensi software yang berakhir dalam 12 bulan ke depan), **Software compliance** (seat dan penugasannya, termasuk yang kelebihan alokasi dan tak terpakai) |
| **Operations** | **Repairs** (tingkat kerusakan berdasarkan model dan kinerja vendor), **Audit results** (cakupan dan selisih dari setiap stock opname), **Changes** (perangkat yang ditambahkan, dihapus, ditransfer, dan berubah status pada periode terkait) |

Semua laporan berbagi satu rangkaian filter yang sama: periode (bulan ini, kuartal ini, tahun ini, atau kustom), lokasi, departemen, dan kategori. Setiap bagian ditampilkan dalam bentuk grafik dan tabelnya dapat diperluas; setiap tabel dapat diekspor dengan **Export CSV**. Tombol **Interpret this report** meminta Asset Steward menafsirkan laporan berdasarkan filter yang sedang aktif: angka dan perubahan terpenting, hal yang tidak biasa, serta satu rekomendasi.
