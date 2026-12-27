---
title: "Pertanyaan umum (FAQ)"
description: "Jawaban atas pertanyaan umum seputar AI, data, dan pengaturan NocoCRM."
---

## Apakah AI mengubah rekaman saya secara otomatis?

Tidak. Agen hanya memberikan saran; manusia yang memutuskan. Saran tindak lanjut, analisis Approval review, dan persiapan tugas menunggu dalam bentuk kartu hingga seseorang menerimanya, dan [Sales Expert](assistant.md) baru melakukan perubahan setelah Anda mengonfirmasi rencananya. Tidak ada pesan apa pun yang dikirim ke pelanggan sebelum manusia mengirimkannya. Lihat [Menangani saran](agents.md#handle-suggestions).

## Model AI apa saja yang dapat saya gunakan?

Model apa pun yang ditambahkan administrator di Model services, seperti OpenAI, Anthropic, Google, DeepSeek, atau Qwen. Setiap Agen dapat menggunakan model yang berbeda. Agen yang menelusuri web memerlukan model yang mendukung pencarian web; lihat [Pencarian web](agents.md#web-search). Lihat [Mulai](get-started.md#set-up-ai-models).

## Apa saja yang tetap berfungsi tanpa model AI?

Semuanya kecuali Agen: rekaman, tugas, persetujuan, laporan, email, dan WhatsApp. Tombol **New** membuka formulir biasa, tombol AI berwarna abu-abu (nonaktif), dan tidak ada tindak lanjut yang dimulai. Kartu yang sudah dibuat sebelumnya tetap dapat ditangani.

## Mengapa tindak lanjut tidak berjalan?

Periksa di **AI › Agents** apakah Agen dan pemicunya sudah diaktifkan; pemeriksaan harian nonaktif secara bawaan. Rekaman yang sudah memiliki kartu menunggu tidak akan ditindaklanjuti lagi, begitu pula peluang yang sudah menang atau kalah maupun prospek di [pool prospek](leads.md#the-lead-pool), dan prospek hasil impor tidak otomatis ditindaklanjuti saat dibuat. Anda selalu dapat memilih **Run Lead follow-up** atau **Run Opportunity follow-up** langsung pada rekaman. Lihat [Agen](agents.md#automatic-triggers).

## Mengapa saya tidak bisa melihat saran yang disebut rekan kerja saya?

Saran hanya menunggu untuk penanggung jawab rekaman tersebut. Analisis Approval review hanya ditampilkan kepada pemberi persetujuan yang menerima permintaan itu, dan persiapan tugas hanya kepada penanggung jawab serta peserta tugas.

## Bagaimana cara menemukan rekaman dengan cepat?

Gunakan tombol pencarian di kiri atas, atau tekan ⌘K (Ctrl+K di Windows), untuk mencari prospek, peluang, perusahaan, kontak, tugas, dan persetujuan sekaligus berdasarkan nama, perusahaan, email, telepon, situs web, atau LinkedIn. Peluang dan kontak juga dapat ditemukan berdasarkan nama perusahaannya. Baris terakhir, **Ask AI**, akan meneruskan pertanyaan Anda ke [Sales Expert](assistant.md).

## Saya menyebut (@mention) rekan kerja di komentar. Mengapa mereka tidak menerima notifikasi?

Hanya orang yang memiliki izin melihat rekaman tersebut yang menerima notifikasi penyebutan.

## Dalam bahasa apa AI menulis?

Agen menulis dalam **AI working language**, yang dapat berupa salah satu dari 12 bahasa yang didukung antarmuka dan diatur di [Pengaturan bisnis](settings.md#defaults). Fitur AI organise mengisi nilai field sesuai bahasa teks yang Anda tempelkan. Sales Expert menjawab dalam bahasa yang Anda gunakan saat bertanya.

## Bagaimana cara mengubah bahasa bawaan?

NocoCRM menggunakan bahasa Inggris secara bawaan. Bahasa bawaan sistem menentukan bahasa antarmuka yang pertama kali dilihat anggota baru, serta bahasa data demo: data Mandarin Sederhana ditambahkan jika bahasa bawaannya Mandarin, dan data bahasa Inggris untuk bahasa lainnya.

Agar bahasa Mandarin Sederhana menjadi bahasa bawaan secara permanen, atur `i18n.defaultLocale: zh-CN` di `config.yml`. Jika Anda hanya menambahkan `APP_DEFAULT_LOCALE=zh-CN` sebelum perintah menjalankan aplikasi, bahasa bawaan akan kembali ke bahasa Inggris saat berikutnya dijalankan tanpa variabel tersebut. Data demo yang sudah ditambahkan tidak berubah mengikuti perubahan bahasa.

Setiap pengguna juga dapat mengganti bahasa antarmukanya sendiri melalui menu akun.

## Bagaimana cara mengajarkan harga dan aturan kami kepada Agen?

Tuliskan di [panduan bisnis](agents.md#business-guidance). Standar persetujuan diatur di dalam skill; lihat [Standar persetujuan](approval-review.md#approval-standards).

## Bisakah saya menambahkan field?

Ya. Administrator dapat menambahkan field ke perusahaan dan kontak di **System settings › Custom fields**; lihat [Field kustom](custom-fields.md). Untuk menambahkan field ke rekaman lain, Anda perlu mengubah kode; lihat [Model data](data-model.md#add-a-field).

## Bisakah saya mengubah NocoCRM itu sendiri?

Ya. NocoCRM adalah aplikasi NocoBase open source, sehingga Anda dapat menambahkan field, halaman, dan aturan di [Studio](../../studio/index.md) atau bersama agen coding. Panduan bisnis dan skill juga dapat mengubah perilaku Agen tanpa menyentuh kode apa pun.

## Mengapa halaman tidak terbuka setelah saya menjalankannya?

Buka alamat pada baris keluaran `pnpm dev` yang diawali dengan `Local:`, termasuk path-nya seperti `/main/`. Jika port 13000 sudah digunakan, port lain akan dipakai. Hanya satu `pnpm dev` yang dapat berjalan dalam satu folder, jadi hentikan proses lain terlebih dahulu.

## Mengapa asisten tidak tersedia?

Pesan "The assistant is not available" berarti belum ada model yang dapat digunakannya. Administrator perlu menambahkan layanan model di **System settings › AI › Model services**, lalu memilih **Available models** pada pengaturan Sales Expert; lihat [Menyiapkan model AI](get-started.md#set-up-ai-models).

## Bagaimana jika saya lupa kata sandi administrator?

Administrator lain dapat meresetnya di **System settings › Users** menggunakan **Reset password** pada menu tindakan akun terkait. Pada salinan lokal tanpa administrator lain, atur kata sandi administrator awal baru di bawah `users.initialAdmin` pada `config.yml`, lalu [mulai ulang dengan basis data kosong](#how-do-i-start-over-with-an-empty-database).

## Mengapa kunci atau kotak surat yang tersimpan berhenti berfungsi?

NocoCRM mengenkripsi kunci model, token kotak surat, dan token WhatsApp yang disimpan menggunakan kunci enkripsi di `config.yml` (`secrets.keys`). Jika `config.yml` hilang atau dibuat ulang, kredensial yang tersimpan tidak lagi dapat dibaca. Pulihkan `config.yml` dari cadangan, atau masukkan ulang kunci model lalu hubungkan kembali kotak surat dan nomor WhatsApp Anda.

<span id="how-do-i-start-over-with-an-empty-database"></span>
## Bagaimana cara memulai ulang dengan basis data kosong?

Hentikan NocoCRM lalu hapus folder `storage/`, yang menyimpan basis data SQLite `storage/crm.sqlite` dan file unggahan; pertahankan `config.yml`. Saat dijalankan berikutnya, sistem akan membuat basis data kosong. Tindakan ini menghapus semua data lokal. Jika menggunakan PostgreSQL atau MySQL, kosongkan juga basis data tersebut.
