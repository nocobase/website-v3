---
title: "FAQ"
description: "Jawaban atas pertanyaan yang sering diajukan mengenai AI, saluran, akun pelanggan, data, dan penyiapan NocoSupport."
---

## Apakah Agen membalas pelanggan secara mandiri?

Tidak secara bawaan. Pemilahan, menemukan masalah yang sama, investigasi, dan ringkasan hanya menyiapkan tiket untuk tim Anda, dan draf balasan hanya terkirim jika seseorang mengeklik kirim. Agen baru membalas pelanggan secara langsung apabila [balasan otomatis](auto-reply.md) diatur ke **Send directly**, dan hal itu terlebih dahulu memerlukan pemenuhan standar selama masa uji coba. Meski sudah aktif, Agen hanya menjawab pertanyaan yang didukung materi publik, sapaan ringan, dan satu kali permintaan informasi, lalu meneruskan sisanya ke staf dukungan.

## Model AI apa saja yang dapat saya gunakan?

Model apa pun yang ditambahkan administrator di **System settings › AI › Models**, seperti DeepSeek, OpenAI, Claude, Gemini, atau Qwen, dan Anda juga dapat menggunakan model yang Anda host sendiri. Pilih model yang digunakan Agen di [halaman Agent](agents.md#basics).

## Apa saja yang tetap berfungsi tanpa model AI?

Semuanya kecuali AI: tiket, saluran, SLA, penugasan otomatis, tugas, persetujuan, basis pengetahuan, Help center, dan laporan semuanya tetap berjalan seperti biasa. Agen aktif secara bawaan, tetapi tidak melakukan apa pun hingga model yang berfungsi dipilih, dan tidak ada konten AI yang muncul pada tiket sampai saat itu.

## Mengapa tiket baru tidak dipilah?

Pertama, di **Agent** pada bilah sisi, periksa apakah **Turn on the agent** aktif dan sebuah model sudah dipilih, apakah bagian atas halaman menampilkan **The chosen model is not available** (layanan model tersebut dinonaktifkan atau dihapus), serta sakelar untuk **Ticket triage**. Kemudian buka daftar eksekusi pemilahan tiket untuk melihat apakah ada eksekusi yang gagal beserta penyebabnya, misalnya layanan model menolak kunci API atau kuotanya habis.

## Mengapa pesan di grup tidak berubah menjadi tiket?

Grup atau pelanggan baru harus ditautkan ke suatu perusahaan terlebih dahulu. Di **Support › Channels › <platform>** pada bilah sisi, cari grup bertanda **Not bound** lalu klik **Bind**; lihat [Menautkan grup dan obrolan](channels.md#bind-groups-and-chats). Di Slack, Discord, dan Teams, pelanggan juga harus me-@mention bot untuk memulai tiket.

## Mengapa email pelanggan tidak berubah menjadi tiket?

Jika sistem tidak dapat mengenali pengirim, kontak sudah tidak lagi bekerja di sana, perusahaan tidak aktif, atau tiket awal sudah melewati jangka waktu pembukaan kembali, email tersebut tetap berada di **Support › Channels › Mail** pada bilah sisi agar staf dukungan dapat mengubahnya menjadi tiket atau mengabaikannya. Lihat [Email menunggu](mail.md#waiting-mail).

## Apakah pelanggan dapat mendaftar sendiri ke portal?

Tidak. Tim Anda yang membuka akun portal pada kontak; sistem membuatkan kata sandi awal, lalu Anda menyampaikannya kepada pelanggan. Pelanggan yang tidak menginginkan akun dapat mengirim pertanyaan melalui [formulir web](web-form.md). Lihat [Portal pelanggan](customer-portal.md).

## Bagaimana tenggat waktu tiket dihitung?

Dari layanan yang digunakan tiket tersebut: target respons pertama, respons berikutnya, dan penyelesaian sesuai prioritasnya, dihitung dalam jam kerja layanan. Jika perusahaan tidak memiliki layanan aktif, layanan bawaan yang digunakan. Lihat [Layanan dan SLA](services-and-sla.md).

## Mengapa saya tidak dapat menghapus tiket?

Hanya tiket yang dimasukkan staf dan tidak memiliki persetujuan yang dapat dihapus, dan secara bawaan hanya supervisor yang dapat menghapusnya. Tiket dari pelanggan merupakan catatan atas apa yang telah disampaikan; jika tidak lagi diperlukan, ubah statusnya menjadi **Closed**.

## Mengapa tautan Help center di dalam balasan tidak bisa dibuka?

Tautan tersebut menggunakan [alamat publik](deploy-from-source.md#configure-before-going-live) `app.publicOrigin`. Sistem untuk penggunaan nyata harus mengaturnya ke alamat yang dapat dijangkau pelanggan.

## Mengapa kunci model atau koneksi saluran yang tersimpan tiba-tiba berhenti bekerja?

`config.yml` hilang atau dibuat ulang, yang mengubah `secrets.keys`, yaitu kunci enkripsi di dalamnya. Pulihkan `config.yml` dari cadangan, atau masukkan ulang kunci model, kata sandi kotak surat, dan kredensial platform.

## Bagaimana cara menjadikan Bahasa Mandarin Sederhana sebagai bahasa bawaan?

Sebelum menjalankan aplikasi untuk pertama kali, jalankan:

```bash
pnpm nocobase config set i18n.defaultLocale=zh-CN
```

Bahasa bawaan sistem menentukan bahasa antarmuka yang pertama kali dilihat anggota baru, serta bahasa yang digunakan untuk data demo. Setiap orang juga dapat mengganti bahasa antarmukanya sendiri di menu akun di kanan atas. Bahasa yang ditulis Agen untuk tim Anda menggunakan **Agent working language** di halaman Agent.

## Halaman tidak terbuka setelah aplikasi dijalankan. Apa yang harus saya lakukan?

Buka alamat pada baris keluaran `pnpm dev` yang diawali `Local:`, termasuk path-nya, seperti `/main/`. Jika port 13000 sudah terpakai, port lain akan digunakan. Hanya satu `pnpm dev` yang dapat berjalan dalam satu folder, jadi hentikan proses lainnya terlebih dahulu.

## Bagaimana cara menghapus data dan memulai dari awal?

Hentikan NocoSupport lalu hapus folder `storage/`, yang menyimpan basis data SQLite `storage/database.sqlite` dan file unggahan; pertahankan `config.yml`. Saat dijalankan berikutnya, sistem akan membuat basis data kosong dan menulis ulang data awal. Tindakan ini menghapus semua data lokal. Jika Anda menggunakan PostgreSQL atau MySQL, kosongkan juga basis data tersebut.

## Bagaimana cara memberi tahu Agen tentang produk dan kebijakan kami?

Tuliskan informasi perusahaan, produk dan edisinya, serta kebijakan layanan Anda ke dalam [latar belakang](agents.md#basics) di halaman Agent, tulis jawaban yang boleh dipublikasikan ke dalam Help center, dan tambahkan dokumentasi produk Anda sebagai [dokumen eksternal](knowledge.md#external-documents). Cara kerja Agen ditulis di dalam [skill](agents.md#skills), yang dapat Anda ubah di **System settings › AI › Skills**.

## Dapatkah saya mengubah NocoSupport sendiri?

Ya. NocoSupport adalah aplikasi NocoBase open source, dan Anda dapat menambahkan field, halaman, saluran, dan aturan di [Studio](../../studio/index.md) atau dengan bantuan agen coding. Lihat [Ringkasan pengembangan](development.md) dan [Kustomisasi](customization.md).
