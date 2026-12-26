---
title: "Task preparation"
description: "Agen Task preparation membantu tenaga penjualan mempersiapkan panggilan, rapat, atau kunjungan, serta merapikan hasil tugas setelah diselesaikan."
---

Agen Task preparation membantu tenaga penjualan mempersiapkan tugas seperti panggilan telepon, rapat, atau kunjungan. Agen ini membaca prospek, peluang, atau perusahaan yang terhubung dengan tugas tersebut: daftar tugasnya, komentar, kontak terkait, email, dan pesan WhatsApp. Agen ini tidak melakukan pencarian web.

![Sebuah tugas dengan kartu persiapan dari agen Task preparation](https://static-docs.nocobase.com/v3/apps/crm/task-preparation.webp)

## Kapan agen berjalan

Jika **The daily check** aktif, agen melakukan persiapan setiap pagi untuk tugas-tugas hari itu yang belum dimulai, memiliki jadwal waktu, dan terhubung ke prospek, peluang, atau perusahaan—sekali untuk setiap tugas. Penanggung jawab atau peserta tugas juga dapat mengklik **Run Task preparation** pada tugas kapan saja. Untuk pengaturan sakelarnya, lihat [Mengelola agen](agents.md#automatic-triggers).

## Kartu persiapan

Kartu persiapan memuat **Points to cover**, **To ask**, **People**, **To bring**, **Risks**, serta berita terbaru tentang perusahaan terkait. Hanya penanggung jawab dan peserta tugas yang dapat melihatnya. Kartu ini juga menunggu di halaman [To decide](inbox.md) milik penanggung jawab tugas.

Kartu ini tidak mengubah apa pun sebelum Anda mengklik **Write into the task**. Poin yang perlu dibahas dan hal yang perlu dibawa akan masuk ke bagian “To prepare” pada deskripsi tugas, sedangkan daftar pertanyaan masuk ke bagian “To ask”. Catatan yang sudah Anda tulis sendiri tetap tidak berubah.

## Merapikan hasil tugas

Saat Anda menyelesaikan tugas, tombol **AI organise** di kotak hasil akan mengubah catatan kasar Anda menjadi ringkasan hasil yang terstruktur; lihat [Tugas](tasks.md#complete-a-task).

Metode kerjanya sendiri tersimpan di dalam [skill](agents.md#skills) `task-preparation`.
