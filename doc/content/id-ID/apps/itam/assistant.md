---
title: "Berbincang dengan Asset Steward"
description: "Tanyakan apa saja kepada Asset Steward tentang daftar aset Anda, dan minta agen ini menyusun perubahan yang Anda butuhkan menjadi rencana yang dijalankan setelah Anda mengonfirmasinya."
---

**Asset Steward** adalah agen yang dapat Anda ajak berbicara di NocoITAM. Agen ini mencari informasi di daftar aset dan menjawab pertanyaan Anda, lalu ketika ada hal yang perlu diubah, ia mengusulkan rencana yang akan dijalankan setelah Anda mengonfirmasinya. Asset Steward membaca daftar aset tepat sesuai izin akses Anda.

Cara membuka Asset Steward:

- **Header**: tombol percakapan di pojok kanan atas, atau pintasan ⌘J, membuka panel percakapan di sisi kanan. Di ponsel, ini adalah satu-satunya cara untuk membukanya.
- **Kotak tanya**: sebagian besar halaman memiliki kotak tanya di bagian bawah ("Ask anything…"); klik kotak tersebut untuk melihat saran pertanyaan yang relevan dengan halaman yang sedang dibuka. Jika Anda bertanya saat berada di halaman suatu data, Asset Steward memahami bahwa pertanyaan Anda merujuk pada data tersebut. Kotak tanya tidak muncul di Workbench, halaman percakapan, atau di System settings. Administrator dapat mematikan **Ask box at the bottom of pages** untuk semua pengguna di halaman Asset Steward; lihat [Model, skill, dan instruksi](agents.md#models-skills-and-instructions).
- **Pencarian global**: tekan ⌘K (Ctrl+K di Windows) lalu beralih ke **Ask AI**; jawaban Asset Steward langsung muncul di dalam kotak pencarian. Pertanyaan tersebut tersimpan sebagai percakapan seperti biasa; tombol **Keep asking** melanjutkannya di panel percakapan.

![Panel percakapan yang dibuka di halaman Agents](https://static-docs.nocobase.com/v3/apps/itam/chat-panel.webp)

![Jawaban Asset Steward di pencarian global](https://static-docs.nocobase.com/v3/apps/itam/global-search-ai.webp)

Dari panel percakapan, Anda dapat membuka halaman daftar percakapan untuk melihat dan mengarsipkan percakapan. Percakapan kosong akan menyapa Anda sebagai Asset Steward. Percakapan baru dimulai dengan **Default model** yang diatur di halaman Asset Steward, dan Anda dapat beralih ke model lain yang tersedia di dalam percakapan tersebut. Lihat [Model, skill, dan instruksi](agents.md#models-skills-and-instructions).

Ketika tidak ada model yang tersedia, tombol percakapan ditampilkan tidak aktif dengan petunjuk untuk memeriksa **System settings › AI › Model services**. Jika administrator mematikan Asset Steward di [halaman Agents](agents.md#the-agents-page), kotak tanya, tombol percakapan, dan pintasan AI pada halaman akan disembunyikan, serta percakapan baru tidak dapat dimulai. Di situs demo daring, Anda tidak dapat memulai percakapan baru, tetapi dapat membaca contoh percakapan yang sudah tersedia.

## Bertanya tentang aset Anda

Asset Steward dapat membaca perangkat, stok, lisensi software, pesanan pembelian, perbaikan, stock opname, penghapusan, karyawan, dan data referensi. Agen ini juga dapat menghitung dan menjumlahkan angka, memeriksa stok tersedia, serta meninjau perlengkapan onboarding karyawan baru dan selisih MDM. Misalnya:

- "Apakah perangkat ini sebaiknya diperbaiki atau diganti?"
- "Langganan mana yang akan segera diperpanjang?"
- "Apakah ada lisensi software yang kelebihan alokasi?"
- "Aset apa saja yang belum dikembalikan oleh karyawan yang baru keluar?"
- "Siapa di divisi R&D yang belum memiliki monitor?"

Asset Steward hanya melihat data dan kolom yang boleh Anda lihat: jika Anda tidak memiliki izin melihat biaya, agen ini pun tidak dapat melihatnya. Di dalam percakapan, tindakan yang dilakukannya ditampilkan dalam satu baris ringkas, seperti "Searched the register" atau "Counted the figures".

Anda dapat menggunakan **Attach files** untuk bertanya mengenai berkas tertentu. Jika model yang dipakai mendukung pencarian web, Asset Steward juga dapat mencari informasi secara daring dan menautkan halaman sumber yang digunakannya; lihat [Model, skill, dan instruksi](agents.md#models-skills-and-instructions).

Asset Steward menjawab dalam bahasa yang Anda gunakan saat bertanya dan mengikuti aturan perusahaan yang tertulis dalam [panduan bisnis](agents.md#business-guidance).

## Meminta Asset Steward melakukan perubahan

Asset Steward tidak pernah mengubah daftar aset secara sepihak. Ketika ada hal yang perlu diubah, ia mengusulkan sebuah **rencana** (plan) di dalam percakapan. Setiap langkah mewakili satu operasi, misalnya "Assign DE-000012 to Li Na":

1. Periksa apa yang akan dilakukan setiap langkah; klik **Show details** untuk melihat parameternya.
2. Hapus centang pada langkah yang tidak ingin Anda jalankan.
3. Klik **Carry out** untuk menjalankan langkah-langkah yang dicentang, atau **Decline** untuk membatalkan seluruh rencana.

Operasi yang dapat dimasukkan ke dalam rencana:

| Objek | Operasi |
| --- | --- |
| Perangkat | Menugaskan, meminjamkan, mengembalikan, mentransfer, mereservasi, memperbaiki status |
| MDM | Menautkan perangkat platform, memutus tautan, mengecualikannya dari daftar aset, mengabaikan selisih, menandai perangkat tidak memerlukan platform MDM |
| Lisensi software | Menugaskan seat, menarik kembali seat, mengubah jumlah seat, mengubah perpanjangan otomatis |
| Stok | Memasukkan stok, mengeluarkan / memasang, menarik kembali / melepas |
| Dokumen | Membuat draf pesanan pembelian, membuat draf penghapusan, menerima barang |
| Data | Membuat data, memperbarui model atau produk software |

Rencana diperiksa terhadap izin akses Anda baik saat diusulkan maupun saat dijalankan. Setiap langkah dieksekusi satu per satu atas nama Anda; jika satu langkah ditolak, rencana berhenti di titik tersebut, langkah yang sudah dijalankan tetap berlaku, dan kartu menampilkan sejauh mana progresnya. Rencana kedaluwarsa setelah satu hari. Perubahan yang dilakukan melalui rencana ditandai sebagai **Proposed by Asset Steward** dalam riwayat data.

Pengajuan persetujuan, pemberian persetujuan, pemesanan, pembatalan, eksekusi penghapusan, dan penghapusan data tidak pernah muncul dalam rencana; tindakan-tindakan tersebut hanya dapat dilakukan langsung di halaman terkait.

<span id="ai-on-the-pages"></span>
## AI di halaman

Beberapa pekerjaan melibatkan dokumen atau membutuhkan pertimbangan khusus, sehingga AI mengerjakannya langsung di halaman: AI mengisi formulirnya, lalu Anda memeriksa dan menyimpannya. Titik masuk fitur ini tampil sebagai tombol teks berikon ✨ atau sebagai tab terpisah, dan hanya muncul jika tersedia model serta Anda memiliki izin yang sesuai. Titik masuk **AI organise**, **Parse a document**, **Receive from delivery note**, **Refine**, diagnosis, dan **Record quote** merupakan bagian dari [Form capture](form-capture.md), yang dapat dinonaktifkan oleh administrator per kelompok formulir.

| Lokasi | Titik masuk | Tugas AI |
| --- | --- | --- |
| Pesanan pembelian baru | **AI organise** | Mengubah permintaan, email, atau penawaran harga yang ditempel maupun diunggah menjadi pesanan pembelian, serta mencocokkan baris item dengan model dan produk software yang sudah ada. Lihat [AI organise](form-capture.md#ai-organise). |
| Baris pada draf pesanan pembelian | **Parse a document** | Membaca penawaran harga, faktur, dan dokumen serupa lalu menambahkannya ke baris pembelian. |
| Pesanan pembelian yang sudah dipesan | **Receive from delivery note** | Membaca surat jalan lalu mengisi jumlah barang, nomor seri, dan garansi untuk penerimaan. Lihat [Penerimaan dari surat jalan](form-capture.md#receiving-from-delivery-notes). |
| Model, produk software, produsen, atau kategori baru | **AI organise** | Melengkapi sisa kolom berdasarkan namanya, dengan mencari di web bila memungkinkan. |
| Halaman model, produk software, produsen, atau kategori | **Refine** | Memeriksa data, melengkapinya, dan mengoreksinya. |
| Menyetujui pesanan pembelian atau penghapusan | **Review** | Menganalisis permintaan untuk pemberi persetujuan. Lihat [Approval assistant](approval-review.md). |
| Perbaikan baru | **Repair diagnosis** | Menilai jenis kerusakan dan metode perbaikannya, serta menyarankan apakah sebaiknya diperbaiki atau diganti. Lihat [Perbaikan](repairs.md). |
| Halaman perbaikan | **Record quote** | Membaca penawaran harga dari vendor, membandingkannya dengan nilai perangkat, lalu menyarankan apakah sebaiknya diperbaiki atau diganti. |
| Menyelesaikan perbaikan | **AI organise** | Membaca laporan perbaikan atau faktur lalu mengisi hasil, biaya, dan tindakan yang telah dilakukan. |
| Penghapusan baru | **Disposal diagnosis** | Mengisi alasan, metode, dan penghapusan data (data wiping), serta menandai perangkat yang sebaiknya tidak dihapus. Lihat [Penghapusan](disposals.md). |
| Mengeksekusi penghapusan | **AI organise** | Membaca sertifikat daur ulang atau pemusnahan data lalu mengisi penerima, tanggal, nilai, dan metode penghapusan data. |
| Kartu **Onboarding** di halaman karyawan | **Choose** | Memilih perangkat, aksesori, dan lisensi software dari stok untuk karyawan baru beserta alasannya. Lihat [Onboarding suggestions](onboarding-suggestions.md). |
| MDM review | **MDM difference follow-up** | Mengubah selisih data menjadi rencana penanganan. Lihat [MDM difference follow-up](mdm-follow-up.md). |
| Laporan | **Interpret this report** | Menafsirkan laporan yang sedang dibuka di dalam percakapan. Lihat [Workbench dan laporan](workbench-and-reports.md#reports). |
| Item stock opname | **Explain the differences** | Mengelompokkan selisih berdasarkan kemungkinan penyebabnya di dalam percakapan dan menyarankan cara menanganinya. Lihat [Stock opname](audits.md). |

Nilai yang masih diragukan oleh AI ditandai **Check**. Tidak ada data yang disimpan sampai Anda menekan tombol simpan; setelah disimpan, perubahan tersebut ditandai sebagai **AI suggested** dalam riwayat data. Fitur pemilihan perlengkapan untuk karyawan baru dapat dimatikan melalui **Onboarding suggestions** di [halaman Agents](agents.md#the-agents-page).
