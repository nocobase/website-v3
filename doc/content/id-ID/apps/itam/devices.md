---
title: "Perangkat"
description: "Kelola komputer, monitor, ponsel, dan perangkat lainnya satu per satu di NocoITAM: buat datanya, ubah statusnya melalui operasi seperti penugasan, peminjaman, pengembalian, dan pemindahan, serta tindak lanjuti peminjaman yang melewati batas waktu."
---

Perangkat adalah aset yang dikelola satu per satu, dengan satu data untuk tiap unitnya, seperti laptop, monitor, ponsel, dan server. Aksesori, barang habis pakai, dan komponen dikelola berdasarkan jumlah; lihat [Aksesori, barang habis pakai, dan komponen](stock.md).

## Data perangkat

Data perangkat menampilkan identitas perangkat, siapa yang memegangnya, dan nilainya:

| Kelompok | Isi |
| --- | --- |
| **Basic information** | Status dan kepada siapa perangkat ditugaskan, penanggung jawab, nomor aset, nama, nomor seri, dan model; kategori serta produsen mengikuti model |
| **Ownership & location** | Kepemilikan (milik sendiri, sewa, pinjaman, atau milik karyawan), departemen pemilik, lokasi, dan tanggal penugasan |
| **Purchase & finance** | PO, vendor, tanggal dan harga pembelian, tanggal berakhir garansi, rencana tanggal penggantian, metode penyusutan, nilai buku, dan jumlah yang telah disusutkan |
| **Extended fields** | Field lain yang ditetapkan pada kategori, seperti kapasitas memori dan ukuran disk |

Perangkat sewa atau pinjaman juga memerlukan informasi pemberi sewa/pinjaman dan tanggal pengembalian.

**Owner** (penanggung jawab) adalah staf TI yang bertanggung jawab atas perangkat tersebut, bukan karyawan yang menggunakannya: saat peminjaman perangkat melewati batas waktu, penanggung jawab akan menerima notifikasi; dan saat pengguna yang dilaporkan MDM berbeda dengan daftar aset, rencana tindak lanjut dikirimkan ke penanggung jawab.

Nomor seri harus unik; perbandingan mengabaikan huruf besar/kecil serta spasi di awal dan akhir. Saat Anda membuat data perangkat, field tambahan yang sudah diisi pada modelnya akan disalin sebagai nilai default, dan setelah itu masing-masing dapat diubah secara terpisah. Rencana tanggal penggantian dihitung dari tanggal pembelian ditambah siklus penggantian kategori, sedangkan nilai buku disusutkan secara otomatis setiap tanggal 1 setiap bulan mengikuti metode penyusutan kategori. Untuk pengaturan kategori, lihat [Data referensi](master-data.md).

Perangkat yang dibeli melalui PO akan tercatat secara otomatis saat [diterima](purchases.md#receiving) dan langsung tertaut ke PO tersebut. Untuk perangkat lainnya, daftarkan melalui daftar **Devices** dengan tombol **New device**; saat membuatnya, Anda dapat langsung mengatur statusnya menjadi tersedia di stok, sedang digunakan, atau dipinjamkan. Penghapusan data perangkat tersedia di menu **More** pada halaman perangkat dan hanya dapat dilakukan oleh administrator sistem.

Halaman perangkat memiliki tab berikut:

- **History**: setiap operasi pada perangkat dan setiap perubahan field. Anda juga dapat menulis komentar dan melakukan @mention kepada rekan kerja di sini.
- **Related assets**: perangkat lain yang ditugaskan ke perangkat ini, komponen yang terpasang di dalamnya, serta seat lisensi software yang ditugaskan ke perangkat ini.
- **Attachments**: faktur, foto, dan file lainnya.
- **Related work**: PO, perbaikan, dan penghapusan yang terkait dengan perangkat ini.

Jika Intune atau Jamf terhubung, halaman perangkat juga menampilkan informasi yang dilaporkan oleh platform tersebut; lihat [Menghubungkan Intune dan Jamf](device-sync.md).

## Daftar perangkat

![Daftar perangkat](https://static-docs.nocobase.com/v3/apps/itam/devices.webp)

Pada bilah alat daftar, Anda dapat beralih antara tampilan papan dan tabel, menggunakan **Filters**, serta melakukan impor dan ekspor; lihat [Impor dan ekspor](import-and-export.md). Klik judul kolom untuk mengurutkan.

<span id="table-settings"></span>
### Pengaturan tabel

Klik **Table settings** untuk menata tabel sesuai preferensi Anda. Perubahan langsung berlaku, tersimpan secara otomatis, dan hanya berlaku untuk Anda:

| Tab | Yang dapat diubah |
| --- | --- |
| **Columns** | Kolom mana yang ditampilkan, urutan dan nama tampilannya, serta berapa banyak kolom paling kiri yang tetap dibekukan. Seret tepi kolom pada bagian judul untuk mengubah lebarnya |
| **Sort** | Field yang digunakan untuk mengurutkan tabel saat dibuka |
| **Default filter** | Baris yang ditampilkan saat tabel dibuka; filter langsung pada tabel akan menyaringnya lebih lanjut |
| **Display** | Tinggi baris dan jumlah baris per halaman |

**Restore defaults** menghapus pengaturan pribadi Anda. IT Asset Manager juga dapat memilih **Set as default for everyone**, yang kemudian akan dilihat oleh pengguna yang belum memiliki pengaturan sendiri. Daftar stok, lisensi software, pembelian, perbaikan, penghapusan, stock opname, dan daftar utama lainnya memiliki pengaturan tabel yang sama.

## Status dan cara perubahannya

Status perangkat berubah secara otomatis melalui operasi dan tidak dapat diedit secara langsung:

| Status | Cara perangkat masuk ke status ini |
| --- | --- |
| **In stock** | Baru dicatat atau diterima, dikembalikan, reservasi dilepas, ditemukan kembali, atau diaktifkan kembali |
| **In use** | Ditugaskan ke karyawan, lokasi, atau perangkat lain |
| **On loan** | Dipinjamkan kepada seseorang dengan tanggal pengembalian yang disepakati |
| **In repair** | Sebuah [perbaikan](repairs.md) dibuat |
| **Retired** | Perangkat di stok yang untuk sementara tidak digunakan maupun ditugaskan, tetapi tetap tercatat di daftar aset dan ikut dalam stock opname |
| **Pending disposal** | Permintaan [penghapusan](disposals.md) disetujui, atau perbaikan berakhir dengan memindahkannya ke status menunggu penghapusan |
| **Disposed** | Penghapusan telah dieksekusi. Sejak saat itu data perangkat bersifat baca-saja |
| **Lost** | Ditandai hilang. Jika ditemukan kembali, pilih **Restore to stock** untuk mengembalikannya ke stok |

Secara default, daftar ditampilkan sebagai tabel; dalam tampilan papan terdapat satu kolom untuk setiap status, dan setiap kartu menunjukkan siapa pemegang perangkat, di mana perangkat disimpan, serta apakah peminjamannya melewati batas waktu.

Jika terjadi kesalahan pencatatan, pilih **Correct status** di menu **More** pada halaman perangkat, tuliskan alasannya, lalu perbaiki. Koreksi hanya ditujukan untuk membetulkan kesalahan; untuk perubahan operasional sehari-hari, gunakan operasi yang sesuai.

## Penugasan, pengembalian, dan pemindahan

| Operasi | Dari status | Fungsi |
| --- | --- | --- |
| **Assign** | In stock | Menugaskan perangkat ke karyawan, lokasi, atau perangkat lain. Secara default lokasi berubah mengikuti lokasi penerima, dan Anda dapat mengubahnya |
| **Transfer** | In use | Memindahkan perangkat ke karyawan atau lokasi lain; riwayat mencatat dari siapa ke siapa |
| **Return** | In use, on loan | Menerima kembali perangkat. Catat kondisinya dan pilih status setelah dikembalikan: tersedia di stok, dalam perbaikan, menunggu penghapusan, atau dinonaktifkan |
| **Reserve** | In stock | Menyimpan perangkat untuk seseorang hingga tenggat tertentu; selama dipesan, perangkat tidak dihitung sebagai tersedia |
| **Release reservation** | In stock (reserved) | Membuat perangkat tersedia kembali |

Perangkat yang sedang dipesan hanya dapat ditugaskan kepada orang yang memesannya dan tidak dapat dipinjamkan; untuk memberikannya kepada orang lain, lepaskan reservasinya terlebih dahulu. Reservasi yang melewati tenggat akan dilepaskan secara otomatis setiap malam. Perangkat untuk karyawan baru biasanya dipesan sebelum hari pertama mereka masuk dan baru ditugaskan pada hari pertama bekerja; lihat [Karyawan, karyawan masuk & keluar](people.md#onboarding-kits-and-preparing-joiners).

Saat seorang karyawan keluar, seluruh perangkat atas namanya ditarik kembali sekaligus melalui **In their name** di halaman karyawan tersebut; lihat [Offboarding dan serah terima](people.md#offboarding-and-handover).

## Peminjaman dan pengingat lewat waktu

Untuk perangkat yang digunakan sementara, pilih **Loan**. Peminjam dan perkiraan tanggal pengembalian wajib diisi. Saat perangkat dikembalikan, pilih **Return**.

Jika perangkat sudah melewati perkiraan tanggal pengembalian dan belum dikembalikan:

- Perangkat muncul di kolom **Loans overdue** pada [Workbench](workbench-and-reports.md#workbench), dan kartunya menunjukkan siapa peminjamnya serta berapa hari keterlambatannya. Kolom ini terlihat oleh seluruh tim, bukan hanya penanggung jawabnya.
- Pada malam harinya, sistem mengirim notifikasi kepada penanggung jawab perangkat di [Inbox](inbox.md#inbox). Setiap peminjaman hanya dinotifikasikan satu kali.

Peminjam adalah karyawan yang tercatat di daftar aset dan umumnya tidak memiliki akun aplikasi, sehingga penanggung jawablah yang menindaklanjuti pengembaliannya.
