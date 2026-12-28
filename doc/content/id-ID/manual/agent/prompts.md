---
title: Prompt umum
metaDescription: Template prompt berbahasa alami untuk membuat aplikasi, merancang fitur, membuat prototipe HTML, meninjau perubahan, serah terima sesi, upgrade, dan deployment.
---

Ganti placeholder di dalam tanda kurung sudut dengan detail bisnis Anda. Anda tidak perlu mencantumkan nama tabel internal maupun kontrak implementasi.

## Membuat aplikasi

```prompt
Baca https://docs.nocobase.com/manual/start/create-and-start/ lalu buat aplikasi NocoBase 3 lokal di direktori ini menggunakan template default dan SQLite. Jalankan aplikasinya, lalu bagikan URL lokal beserta kredensial masuk awal.
```

## Mendiskusikan desain dan dokumen desain opsional

Selaraskan aturan bisnis sebelum menulis kode:

```prompt
Saya ingin membangun <nama sistem>. Jangan tulis kode dulu—mari kita rancang desainnya bersama.
<2-3 kalimat yang menjelaskan peran dan alur kerja utama>
Ajukan keputusan yang perlu saya tetapkan dalam pertanyaan berkelompok, lengkap dengan rekomendasi Anda untuk masing-masing poin.
```

Untuk proyek yang lebih besar, simpan desain yang disepakati sebagai rujukan berikutnya (opsional):

```prompt
Rangkum desain yang disepakati ke dalam docs/design.md: peran, data inti, alur kerja, halaman, izin, rencana rilis bertahap, dan kriteria penerimaan.
Catat lokasinya di AGENTS.md agar sesi berikutnya dapat merujuknya sebelum melakukan perubahan.
```

## Membuat prototipe HTML terlebih dahulu (disarankan)

Sebelum mengimplementasikan kode sungguhan, minta agen coding Anda membuat prototipe HTML interaktif dalam satu berkas yang bisa langsung dibuka di browser untuk mematangkan tata letak dan interaksi sejak awal:

```prompt
Jangan ubah kode aplikasi dulu. Berdasarkan desain <nama modul> yang baru kita sepakati, buat prototipe HTML interaktif satu berkas (misalnya prototypes/<modul>.html) dengan data sampel realistis yang mencakup tampilan daftar, filter, drawer detail, dan formulir tambah data.
Saya akan membukanya di browser untuk meninjau tata letak dan interaksinya sebelum kita mulai implementasi.
```

Lakukan iterasi langsung pada detail visual:

```prompt
Arah prototipenya sudah bagus. Sesuaikan tiga hal ini sebelum kita kunci:
1. <Kolom atau filter yang perlu ditambah/dihapus di daftar>
2. <Field yang perlu dikelompokkan di tampilan detail serta posisi tombol aksi>
3. <Petunjuk validasi formulir atau perilaku field yang saling bergantung>
```

Setelah disetujui, lanjutkan ke implementasi sungguhan:

```prompt
Prototipe HTML sudah disetujui. Implementasikan backend, frontend, izin, dan pengujian secara lengkap di aplikasi NocoBase ini sesuai tata letak, field, dan interaksi pada prototipe.
```

## Meminta fitur dan meninjau rencana terlebih dahulu

```prompt
<Siapa penggunanya dan tujuan bisnis apa yang ingin dicapai>
<Aturan utama: siapa bisa melihat data mana, aksi mana yang sensitif, serta pemberitahuan atau alur kerja apa yang berlaku>
Jangan ubah kode dulu—buat daftar rencana perubahan, keputusan yang masih terbuka, dan cara Anda memverifikasinya.
```

## Bertanya dan mendiagnosis masalah

Jika Anda ragu tentang suatu kapabilitas, pengaturan konfigurasi, atau pesan galat, tanyakan terlebih dahulu dalam mode baca saja (lihat [Tanya agen coding Anda terlebih dahulu](ask-coding-agent.md)):

```prompt
Saya punya pertanyaan mengenai <kapabilitas atau konfigurasi>. Berdasarkan proyek ini, jelaskan apakah hal tersebut didukung dan perubahan apa yang diperlukan. Jawab saja—jangan ubah berkas apa pun.
```

```prompt
Saat masuk sebagai <akun>, menjalankan <langkah-langkah> memunculkan galat: <tempel log atau gejala>. Diagnosis akar masalahnya dan ajukan perbaikan sebelum mengedit kode apa pun.
```

## Melaporkan masalah dan menjalankan tinjauan lintas model

Sampaikan fakta konkret saat menemukan masalah:

```prompt
<Fitur> bermasalah: saat masuk sebagai <akun>, setelah <langkah-langkah>, saya melihat <hasil aktual>, padahal seharusnya <hasil yang diharapkan>. Perbaiki lalu verifikasi ulang dengan akun yang sama.
```

Sebelum melakukan commit pada pekerjaan besar, buka sesi terpisah menggunakan model dari penyedia lain:

```prompt
Tinjau perubahan yang belum di-commit saat ini terhadap AGENTS.md. Periksa batas izin, integritas data, dan potensi masalah. Daftarkan temuan berdasarkan tingkat keparahan tanpa mengedit kode.
```

## Serah terima sesi dan menyimpan aturan proyek

Lanjutkan pekerjaan dengan mulus di sesi baru:

```prompt
Baca AGENTS.md, catatan desain yang ada, dan commit terbaru, lalu rangkum apa yang sudah selesai dan apa yang masih tersisa. Selanjutnya, implementasikan: <kebutuhan berikutnya>.
```

Catat konvensi yang berulang sebagai aturan proyek:

```prompt
Simpan aturan ini ke .agents/rules/<topik>.md dan daftarkan di AGENTS.md beserta kapan aturan ini berlaku:
<konvensi bisnis atau rekayasa>
```

## Upgrade dan deployment

Upgrade NocoBase:

```prompt
Upgrade aplikasi ini ke versi NocoBase terbaru. Berikan rencana upgrade terlebih dahulu—mencakup berkas template, plugin, dan override hasil eject—lalu tunggu konfirmasi saya. Setelah upgrade, jalankan semua pengujian dan pastikan data yang sudah ada tetap utuh.
```

Deploy ke server dengan Docker:

```prompt
Deploy aplikasi ini untuk pertama kalinya dengan Docker ke <user>@<server>, direktori <path>, URL publik https://<domain>/main/.
Simpan konfigurasi dan data di direktori deployment agar pembuatan ulang kontainer tidak menghapus data. Saya akan memberikan kata sandi admin secara terpisah—jangan pernah menuliskannya ke kode atau laporan.
Setelah deployment, verifikasi proses masuk, baca/tulis data bisnis, dan ketahanan data setelah kontainer dibuat ulang, lalu sebutkan hal yang masih perlu diselesaikan (seperti HTTPS).
```

## Dokumentasi terkait

- Alur kerja iteratif, prototipe HTML, dan tinjauan lintas model: [Pengembangan berkelanjutan dan kolaborasi](workflow.md)
- Periksa pemanfaatan kapabilitas bawaan dan batas penyesuaian lokal: [Menggunakan kembali dan menyesuaikan kapabilitas bawaan](built-in-capabilities.md)
- Opsi deployment produksi dan prosedur upgrade versi: [Ringkasan deployment produksi](../operations/deployment/overview.md), [Upgrade versi](../operations/upgrade.md)
