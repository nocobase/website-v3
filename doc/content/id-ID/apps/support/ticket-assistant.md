---
title: "Asisten tiket"
description: "Ajukan pertanyaan kepada asisten tiket pada tiket NocoSupport: asisten mencari di basis pengetahuan, tiket lain milik perusahaan yang sama, dan GitHub, menulis catatan internal serta menambahkan tag atas nama Anda, dan menyusun draf tugas atau issue."
---

**Ticket assistant** adalah percakapan Anda dengan agen di dalam sebuah tiket. Klik **Ticket assistant** di samping kotak balasan lalu ketik pertanyaan, misalnya:

- Apakah perusahaan ini pernah mengalami masalah serupa sebelumnya?
- Rangkum temuan kita sejauh ini menjadi catatan.
- Bantu saya menyusun draf GitHub issue yang menjelaskan bug ini.

![Asisten tiket yang terbuka pada sebuah tiket, lengkap dengan saran pertanyaan](https://static-docs.nocobase.com/v3/apps/support/ticket-assistant.webp)

## Kemampuannya

| Kemampuan | Deskripsi |
| --- | --- |
| Melihat tiket ini | Membaca isi, linimasa, dan ringkasan tiket |
| Melihat tiket perusahaan ini | Menemukan tiket-tiket sebelumnya dari perusahaan yang sama |
| Mencari di basis pengetahuan | Mencari dan membaca artikel di basis pengetahuan |
| Membaca GitHub | Di [repositori yang boleh dibaca agen](investigation.md#github): mencari dan membaca issue, melihat rilis sejak versi tertentu, serta mencari dan membaca kode |
| Menulis catatan internal, menambahkan tag | Menulis catatan internal atas nama Anda, atau menambahkan tag ke tiket |
| Menyusun draf tugas atau issue | Menyusun draf tugas, atau draf issue pada platform yang terhubung |

Di bawah setiap jawaban, asisten mencantumkan tindakan yang dilakukan kali ini, misalnya "Looked at this company's tickets" atau "Wrote an internal note". Perubahan yang dibuat oleh asisten tiket ditandai "(by the ticket assistant)" pada linimasa.

Asisten tiket tidak pernah membalas pelanggan, dan tidak pernah mengubah status atau penanggung jawab tiket.

## Menyusun draf tugas atau issue

Tugas atau issue yang disusun drafnya oleh asisten tiket tidak langsung dibuat secara otomatis: di dalam jawabannya tersedia tombol **Open New task** (atau tombol buat issue baru sesuai platformnya). Mengklik tombol tersebut akan mengisi draf ke dalam dialog pembuatan, tempat Anda dapat memeriksa dan mengeditnya sebelum mengklik buat. Draf tersebut tidak pernah mencantumkan identitas pelanggan; hanya judul dan deskripsi yang Anda konfirmasi yang akan dikirim; lihat [Apa yang dikirim keluar](tasks-and-approvals.md#what-is-sent-out).

Hanya pengguna yang dapat menangani tiket dan memiliki izin membuat tugas yang dapat menggunakan fitur ini.

## Percakapan

Setiap orang dapat memiliki beberapa percakapan pada setiap tiket: klik **New conversation** untuk memulai percakapan baru, dan lihat percakapan sebelumnya di **All conversations**. Hanya Anda yang dapat melihat percakapan Anda sendiri. Saat asisten sedang menjawab, Anda dapat mengklik **Stop**.

Ketik `/` di kotak pertanyaan untuk memilih skill, misalnya `/ticket-investigation` untuk menyelidiki ulang, `/ticket-brief` untuk merangkum kondisi terkini, atau `/reply-draft` untuk membuat draf balasan.

Asisten tiket memiliki sakelar pengaktifan tersendiri di [halaman Agen](agents.md#capabilities); saat dinonaktifkan, pintasannya tidak lagi muncul pada tiket.
