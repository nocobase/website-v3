---
title: "FAQ"
description: "Jawaban atas pertanyaan umum seputar AI, MDM, data, dan konfigurasi NocoITAM."
---

## Apakah AI mengubah daftar aset secara otomatis?

Tidak. Agen latar belakang hanya memberikan saran, dan penanggung jawab yang memutuskan; rencana yang diusulkan [Asset Steward](assistant.md) hanya dijalankan setelah Anda mengonfirmasinya, dan formulir yang diisi oleh AI organise baru tersimpan ketika Anda menekan simpan. Mengajukan persetujuan, menyetujui, memesan, mengeksekusi penghapusan, dan menghapus data hanya dapat dilakukan oleh manusia melalui halaman aplikasi. Lihat [Menangani saran](agents.md#handle-suggestions).

## Model AI apa saja yang dapat saya gunakan?

Model apa pun yang ditambahkan administrator di **System settings › AI › Model services**, seperti DeepSeek, OpenAI, Claude, Gemini, atau Qwen. Setiap agen di halaman **Agents** menggunakan model chat default sistem kecuali Anda memilih model lain di halamannya, dan halaman Asset Steward mengatur model mana saja yang boleh dipakai dalam percakapan. Pencarian web memerlukan layanan model DeepSeek, OpenAI, Claude, Gemini, atau Qwen yang menggunakan alamat resmi penyedianya. Lihat [Model, skills, dan instruksi](agents.md#models-skills-and-instructions).

## Apa saja yang tetap berfungsi tanpa model AI?

Semuanya kecuali fitur AI: daftar aset, pembelian, perbaikan, stock opname, penghapusan, sinkronisasi dan tinjauan MDM, **Workbench**, serta laporan. Dialog catatan baru langsung terbuka pada formulir, titik masuk AI di halaman tidak muncul, tombol percakapan di kanan atas tampil sebagai tidak tersedia, dan agen latar belakang tidak dapat memberikan saran.

## Mengapa Approval assistant tidak memberikan saran?

Pertama, periksa di **Agents** apakah **Approval assistant** beserta pemicu **Sent for approval**-nya sudah aktif, dan apakah model tersedia. Saran hanya ditampilkan kepada pemberi persetujuan yang ditunjuk pada permintaan tersebut; orang lain tidak dapat melihatnya. Pemberi persetujuan selalu dapat menjalankannya secara manual dengan tombol **Review** di halaman permintaan. Lihat [Approval assistant](approval-review.md).

## Mengapa saya tidak melihat apa pun tentang MDM?

Grup **Management platform** di halaman perangkat, status sinkronisasi di daftar perangkat, dan **MDM review** hanya muncul setelah Intune atau Jamf Pro terhubung. Hubungkan platform di **System settings › Business settings › MDM**, atau coba platform demo pada sistem dengan [data demo](demo-data.md). Lihat [Menghubungkan Intune dan Jamf](device-sync.md).

## Mengapa dokumen yang diunggah tidak dapat dibaca?

AI membaca teks: file Excel, CSV, Word, PDF berbasis teks, dan teks biasa dapat dibaca. Foto, hasil pindaian (scan), serta file lama `.xls` dan `.doc` tidak memiliki teks yang dapat dibaca, jadi tempelkan saja isinya secara langsung.

## Apakah karyawan dapat masuk ke NocoITAM?

Tidak. Hanya tim TI yang memiliki akun. Karyawan dicatat sebagai orang di daftar aset yang memegang perangkat, aksesori, dan seat, tetapi tidak masuk ke sistem. Saat seseorang keluar, akun pengguna yang tertaut kepadanya dinonaktifkan secara otomatis. Lihat [Peran dan izin](roles-and-permissions.md).

## Bagaimana cara menemukan catatan dengan cepat?

Tekan ⌘K (Ctrl+K di Windows) untuk mencari perangkat, karyawan, pesanan pembelian (PO), dan data referensi berdasarkan nama, nomor, atau nomor seri; mengetik "MacBook" juga akan menemukan perangkat berdasarkan nama modelnya. Hasil dikelompokkan berdasarkan daftar, dan chip di bagian atas menunjukkan jumlah temuan tiap daftar: pilih salah satu untuk melihat lebih banyak dari daftar itu, atau klik **All N in …** untuk membuka daftar yang sudah difilter sesuai kata pencarian Anda. Beralih ke **Ask AI** untuk bertanya dengan kata-kata Anda sendiri agar dijawab oleh Asset Steward.

## Dalam bahasa apa AI menulis?

Hasil kerja latar belakang (diagnosis, AI organise, saran Approval assistant, dan MDM difference follow-up) ditulis dalam **AI working language** yang diatur di **System settings › Business settings › General**. Asset Steward menjawab dalam bahasa yang Anda gunakan saat bertanya.

## Bagaimana cara menjadikan bahasa Mandarin Sederhana sebagai bahasa bawaan?

Jalankan perintah ini sebelum pertama kali memulai aplikasi:

```bash
pnpm nocobase config set i18n.defaultLocale=zh-CN
```

Bahasa bawaan sistem menentukan bahasa antarmuka yang pertama kali dilihat anggota baru. Pengaturan ini juga menentukan bahasa kategori, lokasi, departemen, dan business guidance yang ditulis saat instalasi, serta mata uang dan zona waktu awal (CNY dan waktu Shanghai). Setelah ditulis, data tersebut tidak berubah mengikuti bahasa; Anda dapat mengubah mata uang dan zona waktu nanti di **General**. Setiap pengguna juga dapat mengganti bahasa antarmukanya sendiri melalui menu akun di kanan atas.

## Kunci model atau koneksi MDM yang tersimpan tiba-tiba tidak berfungsi?

File `config.yml` hilang atau dibuat ulang, sehingga `secrets.keys` yang digunakan untuk enkripsi ikut berubah. Pulihkan `config.yml` dari cadangan, atau masukkan ulang kunci model dan hubungkan kembali platform MDM.

## Halaman tidak terbuka setelah aplikasi dijalankan?

Buka alamat pada baris yang diawali `Local:` pada keluaran `pnpm dev`, termasuk jalurnya, misalnya `/main/`. Jika port 13000 sudah terpakai, aplikasi akan menggunakan port lain. Hanya satu proses `pnpm dev` yang boleh berjalan di dalam satu folder; hentikan proses lainnya terlebih dahulu.

## Bagaimana jika saya lupa kata sandi administrator?

Administrator lain dapat meresetnya di **System settings › Users**, melalui **Reset password** di menu aksi akun tersebut. Pada salinan lokal tanpa administrator lain, atur kata sandi administrator awal baru di bawah `users.initialAdmin` pada `config.yml`, lalu [hapus data dan mulai dari awal](#how-do-i-clear-the-data-and-start-over).

<span id="how-do-i-clear-the-data-and-start-over"></span>
## Bagaimana cara menghapus data dan memulai dari awal?

Hentikan NocoITAM lalu hapus folder `storage/`, yang menyimpan basis data SQLite `storage/itam.sqlite`, file yang diunggah, dan file yang pernah dibaca AI; pertahankan `config.yml`. Saat dijalankan kembali, sistem akan membuat basis data kosong dan menuliskan ulang data awal. Langkah ini menghapus semua data lokal. Pada PostgreSQL atau MySQL, kosongkan juga basis data tersebut.

## Bagaimana cara mengajarkan aturan kami kepada agen?

Tuliskan perlengkapan standar, anggaran, siklus penggantian, dan syarat persetujuan Anda di [business guidance](agents.md#business-guidance); metode kerja AI ditulis di [skills](agents.md#models-skills-and-instructions). Ubah keduanya masing-masing melalui **Business guidance** dan **Skills** di **System settings › AI**; instruksi tiap agen juga dapat ditulis ulang di halamannya masing-masing.

## Bisakah saya mengubah NocoITAM itu sendiri?

Bisa. NocoITAM adalah aplikasi NocoBase open source, dan Anda dapat menambahkan bidang, halaman, serta aturan di [Studio](../../studio/index.md) atau bersama agen coding. **Business guidance** dan **Skills** mengubah perilaku agen tanpa perlu menyentuh kode. Lihat [Ringkasan pengembangan](development.md).
