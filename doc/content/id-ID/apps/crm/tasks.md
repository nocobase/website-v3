---
title: "Tugas"
description: "Jadwalkan panggilan, rapat, dan pekerjaan lainnya di NocoCRM, lihat dalam tampilan daftar atau kalender, terima pengingat, lalu catat hasilnya."
---

Tugas adalah pekerjaan yang perlu diselesaikan oleh anggota tim: panggilan telepon, rapat, demo, atau penyusunan penawaran harga. Tugas dapat dihubungkan ke prospek, perusahaan, atau peluang, dan Anda mencatat hasilnya setelah selesai.

![Daftar tugas yang dikelompokkan menjadi Overdue, Today, serta Tomorrow and later](https://static-docs.nocobase.com/v3/apps/crm/tasks.webp)

## Menjadwalkan tugas

Tugas yang dibuat dari tab **Tasks** pada suatu data otomatis terhubung ke data tersebut. Tugas yang terhubung ke peluang juga tampil di halaman perusahaan pemilik peluang tersebut. Sebuah tugas tidak dapat dihubungkan ke prospek sekaligus ke perusahaan atau peluang pada saat yang sama. **Participants** adalah rekan kerja yang ikut terlibat, bukan orang dari pihak pelanggan.

Tugas yang memiliki jam pelaksanaan akan mengingatkan penanggung jawab dan pesertanya sebelum dimulai, secara default 30 menit sebelumnya; administrator dapat mengubah durasi ini di [Batas waktu](settings.md#time-limits). Tugas yang hanya mencantumkan tanggal tanpa jam tidak memiliki pengingat. Tugas dianggap terlambat begitu waktunya terlewat menurut zona waktu bisnis.

<span id="complete-a-task"></span>
## Menyelesaikan tugas

Saat menyelesaikan tugas, isi bagian **Result**: bagaimana jalannya aktivitas, apa yang disampaikan pelanggan, dan apa yang disepakati. Fitur **AI organise** dapat merapikan catatan lepas menjadi ringkasan hasil. Jika tugas terhubung ke prospek atau peluang, Anda dapat mencentang opsi agar Agen tindak lanjut terkait meninjau data tersebut setelah Anda menyimpannya.

Membatalkan tugas akan mengirimkan notifikasi kepada pesertanya. Tugas yang sudah selesai atau dibatalkan dapat dibuka kembali.

## Aktivitas yang dihitung sebagai kontak

Tugas yang diselesaikan, komentar, atau pertukaran email maupun pesan WhatsApp dihitung sebagai kontak dengan pelanggan: prospek baru akan otomatis berubah menjadi Working, dan hitungan hari sejak kontak terakhir pada prospek, peluang, dan perusahaan akan dimulai ulang. Sekadar menjadwalkan tugas tidak dihitung sebagai kontak. Catat panggilan atau rapat yang sudah berlangsung sebagai komentar atau tugas yang diselesaikan.

## Biarkan AI membantu Anda bersiap

Agen Task preparation dapat membantu mempersiapkan tugas Anda: poin-poin yang perlu dibahas, pertanyaan yang sebaiknya diajukan, pihak-pihak yang terlibat, materi yang perlu dibawa, serta potensi risiko. Lihat [Task preparation](task-preparation.md).
