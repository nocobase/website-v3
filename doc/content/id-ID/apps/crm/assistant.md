---
title: "Berbicara dengan Sales Expert"
description: "Tanyakan tentang rekaman Anda kepada Sales Expert NocoCRM, minta agen ini menyusun draf dan merencanakan perubahan, lalu konfirmasikan sebelum apa pun dijalankan."
---

**Sales Expert** adalah agen yang dapat Anda ajak berdiskusi langsung di NocoCRM. Agen ini menjawab pertanyaan tentang pelanggan dan penjualan Anda, serta mengusulkan perubahan untuk Anda konfirmasi. Agen ini membaca data CRM dengan izin akses yang sama persis dengan milik Anda.

![Panel Sales Expert yang terbuka di samping sebuah rekaman](https://static-docs.nocobase.com/v3/apps/crm/assistant-panel.webp)

## Membuka Sales Expert

- **Header**: tombol **Open chat** di pojok kanan atas, atau pintasan ⌘J (Ctrl+J di Windows), membuka panel di samping halaman yang sedang Anda buka. Jika Anda sedang membuka sebuah rekaman, rekaman tersebut otomatis terlampir pada percakapan sehingga Anda cukup bertanya "Apa yang sebaiknya saya lakukan selanjutnya?".
- **Ringkasan**: halaman [Overview](overview-and-reports.md#overview) menyediakan kotak pertanyaan dengan hingga tiga saran pertanyaan yang diambil dari data Anda, beserta daftar percakapan terbaru.
- **Pencarian**: pada pencarian global (⌘K), baris terakhir, **Ask AI**, langsung menjawab di dalam dialog pencarian. **Continue asking** menyimpan jawaban tersebut sebagai percakapan.
- **Kartu saran dan laporan**: tombol **Discuss** pada kartu saran membuka percakapan dengan rekaman dan kartu tersebut terlampir. **Analyze sales and make a report** di halaman laporan meminta analisis tertulis.

Di dalam panel, Anda dapat memulai percakapan baru, menelusuri percakapan sebelumnya, atau membukanya dalam layar penuh. Semua percakapan Anda tersimpan di halaman **My conversations**, yang dapat dibuka lewat **View all** di Overview; di sana Anda dapat mencari, memfilter, dan mengarsipkannya.

![Halaman My conversations yang menampilkan percakapan tentang negosiasi diskon](https://static-docs.nocobase.com/v3/apps/crm/conversation.webp)

<span id="ask-and-look-things-up"></span>
## Bertanya dan mencari data

Sales Expert dapat membaca rekaman, email di kotak surat Anda sendiri, laporan, kartu agen, serta skill mereka. Contohnya:

- "Apa yang sebaiknya saya lakukan selanjutnya untuk peluang H World?"
- "Peluang mana saja milik saya yang akan closing bulan ini, dan mana yang terlihat mandek?"
- "Ringkas email terbaru dengan Kevin Liang."

Tambahkan lampiran menggunakan ikon penjepit kertas. Sales Expert dapat melihat isi gambar, sedangkan untuk file jenis lain hanya melihat namanya. Anda dapat mengganti model di kotak pesan di antara model yang diizinkan administrator; lihat [Memilih model percakapan](#choose-the-conversation-models).

Sales Expert menjawab dalam bahasa yang Anda gunakan saat bertanya. Agen ini bekerja berdasarkan data di dalam CRM. Agar agen juga dapat mencari di web, aktifkan **Search the web** (ikon bola dunia) di kotak pesan; tombol ini hanya berfungsi dengan model yang mendukung pencarian web, lihat [Pencarian web](agents.md#web-search).

Untuk menyimpan berita terbaru suatu perusahaan ke dalam CRM, minta Sales Expert memeriksa sinyal perusahaan tersebut. Tidak ada rencana yang perlu dikonfirmasi; Anda hanya memerlukan izin akses untuk mengedit perusahaan itu. Agen [Company signals](company-signals.md) akan mencari di latar belakang, lalu hasilnya kembali ke percakapan dan tersimpan di halaman perusahaan.

Jika pertanyaan Anda meminta penilaian terhadap suatu prospek, peluang, persetujuan, atau tugas—misalnya "Apakah sebaiknya kita tetap mengejar peluang ini?"—Sales Expert akan meneruskannya ke agen kerja yang bertanggung jawab atas rekaman tersebut dan menampilkan kartu agen itu di dalam percakapan.

## Meminta Sales Expert mengubah rekaman

Sales Expert tidak pernah mengubah apa pun secara sepihak. Setiap perubahan tampil sebagai **Suggested changes** pada sebuah kartu di dalam percakapan:

1. Setiap langkah menampilkan nilai lama yang dicoret beserta nilai barunya di sampingnya.
2. Anda dapat menghapus centang pada langkah tertentu atau mengubah nilainya, lalu menjalankan atau mengabaikan kartu tersebut.

Kartu akan kedaluwarsa setelah satu hari. Jika rekaman pada suatu langkah berubah sebelum kartu dijalankan, langkah tersebut tidak akan dieksekusi. Email juga dapat menjadi salah satu langkah: kartu menampilkan keseluruhan isi email, email baru dikirim dari kotak surat Anda saat Anda menjalankan rencana tersebut, dan penerimanya harus berupa alamat yang tercatat di CRM.

Sales Expert tidak pernah menghapus rekaman, mengekspor data, memutus persetujuan di luar rencana yang dikonfirmasi pemberi persetujuan, maupun mengubah pesan asli prospek.

<span id="choose-the-conversation-models"></span>
## Memilih model percakapan

Administrator membuka Sales Expert di **AI › Agents** dan mengatur:

- **Available models**: model yang boleh digunakan pengguna dalam percakapan, minimal satu. Tanpa model yang tersedia, tidak ada yang bisa memulai percakapan.
- **Default model**: model yang digunakan secara default saat percakapan baru dimulai.

## Menonaktifkan Sales Expert

Administrator dapat menonaktifkan Sales Expert melalui sakelar pada kartunya di **AI › Agents**. Setelah dinonaktifkan, tombol di header, kotak pertanyaan di Overview, **Ask AI** pada pencarian, tombol **Discuss** pada kartu saran, serta fitur analisis di laporan akan disembunyikan. Agen latar belakang tidak terpengaruh.
