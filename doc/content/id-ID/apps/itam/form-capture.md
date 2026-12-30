---
title: "AI organise dan penerimaan dari surat jalan"
description: "Gunakan AI organise untuk mengisi pesanan pembelian, model, dan formulir lainnya dari teks yang ditempel atau dokumen yang diunggah, serta penerimaan dari surat jalan untuk membaca surat jalan dan mengisi formulir penerimaan; Anda memeriksa semuanya sebelum menyimpan."
---

AI di NocoITAM dapat mengisi formulir untuk Anda: ia merapikan bahan seperti permintaan, penawaran harga, dan surat jalan ke dalam formulir, lalu Anda memeriksa, mengubah, dan menyimpannya. AI tidak pernah menyimpan apa pun sendiri dan tidak pernah membuat data referensi secara sepihak. Tugas ini dijalankan oleh **Form capture**, salah satu agen di [halaman Agents](agents.md#the-agents-page). Fitur ini membutuhkan model yang tersedia. Model, skill, dan instruksinya diatur pada halamannya sendiri; lihat [Model, skill, dan instruksi](agents.md#models-skills-and-instructions).

Anda dapat menempelkan teks, atau mengunggah maupun menyeret berkas—bisa beberapa berkas sekaligus. AI membaca konten berbasis teks: berkas Excel, CSV, Word, PDF berbasis teks, dan teks biasa dapat diproses. Foto, hasil pindaian (scan), serta berkas lama berformat .xls dan .doc tidak memiliki teks yang dapat dibaca, sehingga tempelkan saja isinya secara langsung. Berkas yang diunggah akan disimpan sebagai lampiran pada data yang bersangkutan.

<span id="where-it-is-used"></span>
## Tempat penggunaannya

Pada halaman Form capture di **Agents**, bagian **Where it is used** mencantumkan formulir yang dapat diisinya berdasarkan kelompok. Setiap kelompok memiliki sakelar sendiri dan semuanya aktif secara default:

| Kelompok | Formulir |
| --- | --- |
| **Purchasing** | Pesanan pembelian beserta baris itemnya |
| **Receiving** | Penerimaan berdasarkan dokumen pengiriman |
| **Catalog** | Model, produk software, produsen, kategori, beserta kolomnya |
| **Repairs** | Pencatatan perbaikan, laporan perbaikan, dan penawaran biayanya |
| **Disposals** | Pencatatan penghapusan beserta sertifikatnya |

![Halaman Form capture dengan kelompok formulir di sisi kanan](https://static-docs.nocobase.com/v3/apps/itam/form-capture.webp)

Saat sebuah kelompok dimatikan, formulir di dalamnya tidak lagi menawarkan opsi AI dan Anda mengisinya sendiri. Mematikan Form capture melalui sakelar pada kartunya akan menonaktifkan seluruh kelompok. Mengubah sakelar memerlukan izin untuk mengubah pengaturan bisnis.

<span id="ai-organise"></span>
## AI organise

Saat model tersedia, dialog-dialog di bawah ini terbuka pada tab **AI organise** secara default; tab **Fill in a form** di sebelahnya digunakan jika Anda ingin mengisi formulir secara manual:

| Data baru | Bahan yang Anda berikan | Kolom yang diisi AI |
| --- | --- | --- |
| **Purchase order** | Permintaan pembelian, email, penawaran harga, atau faktur | Alasan, vendor, departemen, tanggal, dan catatan, serta model atau produk software, jumlah, dan harga satuan tiap baris |
| **Model**, **Software product** | Produsen dan nama model, misalnya "Dell OptiPlex 7010 SFF" | Kategori, kode, spesifikasi, durasi garansi (bulan), serta tanggal rilis, akhir masa jual (end-of-sale), dan akhir dukungan (end-of-support), beserta detail lainnya |
| **Manufacturer** | Nama produsen | Situs web, URL dukungan, telepon dukungan, dan email |
| **Category** | Nama kategori, dapat disertai satu kalimat mengenai kegunaannya | Kategori induk, aturan, nilai bawaan, dan kolom tambahan |

![AI organise saat membuat pesanan pembelian](https://static-docs.nocobase.com/v3/apps/itam/purchase-ai-organise.webp)

Setelah terisi, periksa formulirnya:

- Nilai yang ditandai **Check** adalah nilai yang masih diragukan oleh AI; tanda tersebut hilang setelah Anda mengubahnya.
- Model, produk software, vendor, departemen, dan data sejenis hanya dicocokkan dengan data yang sudah ada di daftar aset: berdasarkan kode model atau nama yang persis sama. Baris yang tidak cocok dicantumkan di samping formulir; pilih data yang sudah ada untuk masing-masing baris, atau klik **New model** / **New software product** untuk membuatnya lalu tambahkan baris tersebut. Jika vendor dalam teks belum ada di daftar, petunjuk akan muncul di bawah kolom dan Anda dapat mengklik **New vendor**. AI tidak pernah memaksakan item yang tidak cocok ke data yang sekadar mirip; misalnya, ia tidak akan mencocokkan M4 dengan M3 yang ada di daftar aset.
- Tulis koreksi yang Anda inginkan di **Tell the AI what to change** lalu klik **Adjust**, maka AI akan menyusun ulang bahan asli bersama formulir saat ini.
- Tidak ada data yang disimpan sebelum Anda menyimpannya. Setelah disimpan, perubahan yang diisi AI ditandai sebagai **AI suggested** dalam riwayat data.

Saat Anda membuat model, produk software, atau produsen, AI terlebih dahulu mencarinya di web dan mencantumkan halaman yang dibacanya di bawah **Read from**; AI hanya mengisi tanggal yang memang tertera di halaman tersebut. Jika model yang digunakan tidak dapat mencari di web, AI tidak melakukan pencarian dan isinya berasal dari pengetahuan internal model, sehingga periksa setiap nilainya dengan teliti. Di bagian atas formulir, data dengan kode atau nama yang sama yang berpotensi duplikat akan ditampilkan. Jika produsen dalam teks tidak ada dalam daftar, AI tidak membuatnya otomatis; Anda dapat mengklik **New manufacturer** di samping petunjuknya.

Untuk model, produk software, produsen, atau kategori yang sudah ada, klik **Refine** pada halamannya: AI memeriksa data tersebut, melengkapinya, dan mengoreksinya. Nilai yang berbeda dari nilai semula ditandai **Changed**, dan mengarahkan kursor ke sana akan menampilkan nilai aslinya. Menyimpan akan memperbarui data tersebut.

Pada draf pesanan pembelian atau pesanan pembelian yang ditolak, penanggung jawab atau pembuatnya dapat mengklik **Parse a document** di samping daftar baris lalu memilih berkas penawaran harga, faktur, atau dokumen sejenis; baris yang dibaca AI akan ditambahkan ke baris yang sedang diedit.

Metode kerja AI organise tertulis dalam skill `form-capture`, sedangkan cara pencarian model dan produk software tertulis dalam skill `product-lookup`. Anda dapat mengubah keduanya di **System settings › AI › Skills**, serta memilih skill mana yang diikuti pada halaman Form capture. Perbaikan dan penghapusan juga dapat membaca dokumen: laporan perbaikan atau faktur saat menyelesaikan perbaikan, penawaran biaya saat mencatat penawaran perbaikan, serta sertifikat daur ulang atau pemusnahan data saat mengeksekusi penghapusan; lihat [Perbaikan](repairs.md) dan [Penghapusan](disposals.md).

<span id="receiving-from-delivery-notes"></span>
## Penerimaan dari surat jalan

Ketika pesanan pembelian sudah dipesan atau baru diterima sebagian, kartu baris itemnya menyediakan tombol **Receive from delivery note**. Pilih berkas surat jalan, maka dialog **Receive** terbuka dan langsung mulai membacanya. Anda juga dapat menempelkan isi surat jalan langsung ke dalam dialog, atau menyeret maupun mengunggah berkasnya.

Berdasarkan baris pesanan pembelian, AI mengisi jumlah yang diterima kali ini, nomor seri setiap perangkat, dan tanggal berakhir garansinya. Jika surat jalan mencantumkan garansi (misalnya "36 months' warranty"), tanggal berakhirnya dihitung dari tanggal pengiriman; jika tidak, tanggal tersebut dibiarkan kosong dan sistem menghitungnya dari durasi garansi (bulan) milik model. Setiap nilai yang diisi AI memiliki tanda ✨ di sampingnya; arahkan kursor ke tanda itu untuk melihat bagian surat jalan yang menjadi sumbernya. Tanda akan hilang setelah Anda mengubah nilainya.

Selagi membaca, aturan sistem memeriksa hasil AI dan mencantumkan kendala di bawah **Delivery note checks**:

- Jika kode model di surat jalan cocok dengan kode model pada suatu baris pesanan, kode model yang menentukan pencocokan meskipun AI menilai sebaliknya.
- Jika kode model merujuk pada satu baris tetapi nama barangnya jelas merupakan barang lain, baris tersebut dikosongkan agar Anda periksa.
- Barang yang tidak cocok dengan baris pesanan pembelian mana pun, serta baris lisensi software, hanya dicantumkan tanpa pernah dipaksakan masuk.
- Petunjuk muncul apabila nomor pesanan pada surat jalan berbeda dengan pesanan pembelian ini, apabila jumlah yang datang lebih sedikit dari sisa yang belum diterima, atau apabila jumlah nomor seri tidak sama dengan kuantitas.
- Jumlah yang melebihi sisa pesanan, nomor seri yang berulang dalam pengiriman yang sama, dan nomor seri yang sudah ada di daftar aset dihentikan oleh aturan dan tidak dapat diterima.

Setelah memeriksa semuanya, klik **Receive N items**; baru pada saat itulah data ditulis ke daftar aset. Menutup dialog akan membuang hasil pembacaan ini. Catatan penerimaan dalam riwayat mencatat surat jalan mana yang menjadi dasarnya.

Cara AI membaca surat jalan tertulis dalam skill `delivery-matching`. Bagi administrator, kartu **Receiving from delivery notes** pada halaman Form capture di **Agents** menampilkan batasan tanggung jawab dan kinerjanya:

| Tindakan | Pihak pelaksana |
| --- | --- |
| Membaca surat jalan, mencocokkannya dengan baris pesanan, mengisi formulir | Otomatis |
| Menerima barang (menulis ke daftar aset) | Manusia |
| Menyelesaikan selisih: jumlah kurang, barang salah, atau baris tidak cocok | Manusia |

Bagian **Acceptance** menghitung total pembacaan serta berapa di antaranya yang diterima, dibuang, atau gagal; berapa banyak nilai yang diisi AI yang dipertahankan sesuai usulan, diubah, atau dihapus; serta berapa yang ditambahkan secara manual oleh manusia. Daftar pembacaan terbaru ditampilkan di bawahnya.
