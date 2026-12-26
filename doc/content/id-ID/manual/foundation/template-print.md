---
title: Cetak templat
metaDescription: "Rancang templat Word, Excel, atau PowerPoint dan hasilkan kontrak, konfirmasi pesanan, serta laporan yang terverifikasi izin dalam format file Office asli atau PDF di NocoBase."
---

**Cetak templat** memungkinkan Anda merancang kontrak, konfirmasi pesanan, surat jalan, dan laporan langsung di **Word (`.docx`)**, **Excel (`.xlsx`)**, atau **PowerPoint (`.pptx`)**, lalu mengisinya dengan data bisnis langsung di server Anda sendiri untuk diekspor sebagai file Office yang dapat diedit atau PDF siap kirim ke pelanggan.

## Kemampuan inti

| Kemampuan | Manfaat yang disediakan |
| --- | --- |
| **Templat Office asli** | Tim bisnis mengedit tata letak, header, dan gaya langsung di Word, Excel, atau PowerPoint tanpa menulis kode HTML cetak secara manual |
| **Baris item berulang** | Tabel otomatis melebar sesuai jumlah baris item pada rekaman, lengkap dengan total dan bagian bersyarat |
| **Gambar, stempel, dan kode QR** | Sisipkan foto produk, stempel perusahaan, tanda tangan, dan kode QR secara dinamis dari data rekaman |
| **File asli atau PDF** | Ekspor format Office yang dapat diedit untuk revisi lanjutan, atau PDF untuk pengiriman resmi dan pengarsipan |
| **Ekspor tunggal atau massal** | Unduh satu dokumen dari halaman detail atau pilih beberapa rekaman di daftar untuk membuat ekspor massal |
| **Terverifikasi izin & self-hosted** | Setiap proses cetak memeriksa ulang izin rekaman dan bidang pengguna saat ini; seluruh perenderan berjalan di server Anda sendiri tanpa mengunggah data sensitif ke layanan pihak ketiga |

## Alur kerja dalam aplikasi dan hasil cetak

Cetak templat tidak menggunakan halaman admin kosong terpisah—agen coding Anda mengikuti Skills proyek untuk memasang pemilih templat, pemeriksaan otorisasi, penyusunan data, dan riwayat cetak langsung ke halaman bisnis Anda.

Sebagai contoh, pada halaman detail Pesanan, mengeklik **Print** memungkinkan pengguna memilih **Order confirmation (PDF)**, **Purchase agreement (Word)**, **Delivery note (PDF)**, **Customer statement (Excel)**, atau **Delivery plan (PPT)**, dengan hasil cetak sebelumnya tersimpan di **Print history**:

![Menu cetak templat pada halaman detail Pesanan yang menampilkan templat PDF, Word, Excel, dan PPT beserta Print history](https://static-docs.nocobase.com/v3/manual/foundation/template-print-order.webp)

Setelah memilih templat, server mengisi bidang pesanan, memperluas setiap baris item, menghitung total pesanan, dan mengisi bagian tanda tangan/stempel—siap untuk dipratinjau, diunduh sebagai Word yang dapat diedit, atau diekspor sebagai PDF:

![Konfirmasi pesanan yang dihasilkan dari templat Word dengan baris item yang diperluas, total pesanan, serta aksi Download Word / Export PDF](https://static-docs.nocobase.com/v3/manual/foundation/template-print-pdf.webp)

Perhatikan dua persyaratan deployment berikut:

- **Lingkungan konversi PDF**: Mengekspor format Office asli (seperti `.docx`) tidak memerlukan paket sistem tambahan. Mengekspor **PDF** memerlukan dependensi konversi lokal di lingkungan deployment Anda (seperti LibreOffice dan font yang dibutuhkan); selalu uji font dan pemotongan halaman pada server target.
- **Pemeriksaan izin di sisi server**: Endpoint unduhan memverifikasi ulang akses rekaman dan bidang bagi pengguna yang sedang masuk sehingga data terbatas tidak dapat dicetak dengan melewati UI.

## Minta agen coding Anda menambahkan cetak templat

Letakkan templat Office Anda di repositori proyek lalu jelaskan alur kerjanya dalam bahasa sehari-hari:

```prompt
Tambahkan tombol "Unduh konfirmasi pesanan" di halaman detail Pesanan menggunakan templat Word di templates/order-confirmation.docx. Isi detail pesanan, info pelanggan, baris item, dan total dengan tetap mematuhi izin pesanan dan bidang milik pengguna saat ini.
Dukung unduhan DOCX dan PDF, serta ekspor massal untuk pesanan yang dipilih pada tampilan daftar.
```

Lakukan verifikasi dengan membuka langsung file yang dihasilkan—periksa baris berulang, total, gambar, font, dan pemotongan halaman—serta pastikan pengguna tanpa akses ke pesanan milik tenaga penjualan lain menerima galat akses ditolak.

## Dokumentasi terkait

- Simpan file yang dihasilkan atau lampiran: [Penyimpanan file](file-storage.md)
- Terapkan akses tingkat rekaman dan bidang: [Peran dan izin](roles-and-permissions.md)
- Referensi pengembang: [Develop › Template printing](../../core/using-plugins/automation/template-print.md)
