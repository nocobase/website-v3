---
title: Tugas Saya
metaDescription: "Pilahkan tugas berdasarkan siapa yang sedang menunggu di My Tasks, beralih di antara empat tampilan termasuk antrean Agen, dan pantau pembaruan lewat Kotak masuk serta Following."
---

**My Tasks** menghimpun setiap tugas yang Anda pegang, kerjakan, atau ikuti di satu tempat dan mengelompokkannya berdasarkan siapa yang sedang memegang giliran tindak lanjut—membantu Anda langsung fokus pada keputusan, balasan, dan penerimaan sambil tetap melihat antrean serta pekerjaan aktif tim agen.

![Daftar tugas yang dikelompokkan di sisi kiri dengan penanganan langsung di panel detail sebelah kanan](https://static-docs.nocobase.com/studio-en-my-issues-20261111-normal-2x.webp)

## Kelompok tugas

Tugas dikelompokkan secara otomatis berdasarkan tahap saat ini dan siapa yang sedang ditunggu:

| Kelompok | Isi yang ditampilkan |
| --- | --- |
| Following | Tugas yang Anda ikuti beserta aktivitas terbaru dari rekan tim |
| Waiting for you | Tugas yang menunggu keputusan Anda, diurutkan dari yang paling lama |
| In progress | Tugas yang sedang aktif dikerjakan oleh Agen atau anggota tim |
| Waiting for others | Tugas yang menunggu balasan atau penerimaan penanggung jawab lain |
| Backlog | Tugas yang belum dimulai |
| Done | Tugas yang selesai dalam tujuh hari terakhir (terlipat secara default) |

Setiap tugas hanya muncul di satu kelompok. Tugas berstatus Canceled disembunyikan secara default dan dapat ditemukan melalui filter status. Angka lencana di bilah samping menghitung tugas dan rencana tugas yang saat ini membutuhkan perhatian Anda—bukan total seluruh tugas Anda.

**Waiting for you** menyatukan semua hal yang tertahan di Anda, lengkap dengan petunjuk tindakan untuk masing-masing:

| Petunjuk | Langkah berikutnya |
| --- | --- |
| Needs your acceptance | [Tinjau laporan pengiriman dan lakukan merge](accept.md) |
| Needs your reply | [Jawab pertanyaan yang memblokir](follow-progress.md#answer-blocking-questions) |
| Run failed | [Periksa penyebab kegagalan dan tentukan apakah perlu dicoba ulang](follow-progress.md#run-failures) |
| Plan awaiting confirmation | Periksa draf rencana lalu setujui atau minta revisi |
| Ownership handoff | Terima atau tolak serah terima |

Setelah Anda menangani sebuah butir, butir tersebut tetap berada di tempatnya sejenak agar Anda bisa membatalkannya atau langsung lanjut ke butir berikutnya. Pada edisi Professional dan Enterprise dengan alur kerja multi-peran, gunakan filter **My role** untuk menampilkan tugas tempat Anda berperan sebagai Pemohon atau Penanggung Jawab Pengembangan. Lihat [Alur kerja multi-peran](multi-role-workflow.md#requester).

<span id="agent-queue"></span>
<span id="views"></span>

## Beralih tampilan

Baik **My Tasks** maupun **Development › Tasks** menyediakan empat tampilan, dan Studio mengingat pilihan terakhir Anda:

- **Split**: Daftar dan detail berdampingan—cocok untuk menyelesaikan antrean Anda satu per satu. Saat tugas induk masih di **Backlog** sementara subtugasnya sudah berjalan, **Split** langsung memunculkan subtugas aktif tersebut di bawah **In progress** lengkap dengan tautan ke tugas induknya.
- **Table**: Membentangkan tugas induk dan subtugas dalam struktur pohon beserta properti utamanya—cocok untuk mengaudit struktur dan progres secara massal.
- **Board**: Mengelompokkan kartu berdasarkan kolom status; seret kartu untuk memperbarui statusnya.
- **Agent queue**: Mengelompokkan tugas yang sedang berjalan, mengantre, menunggu balasan, dan belum dimulai berdasarkan Agen Pelaksana.

![Melihat tugas yang sedang berjalan, mengantre, dan menunggu yang dikelompokkan berdasarkan Agen](https://static-docs.nocobase.com/studio-en-agent-queue-20261111-normal-2x.webp)

Perluas tugas yang mengantre di **Agent queue** untuk melihat alasan antreannya. Untuk melihat pekerjaan lintas anggota tim lain, buka **Development › Tasks** lalu beralih ke **Agent queue** (hanya tugas yang berhak Anda akses yang ditampilkan). Jika tugas sering menunggu slot kosong, minta administrator memeriksa kapasitas dan batas konkurensi [Runtime](../configure/runtimes.md); jika suatu Agen jarang terpilih, tinjau deskripsi kapabilitas dan status aktifnya di [Agen](../configure/agents.md).

## Memfilter tugas

Saring tugas dengan cepat menggunakan bilah pencarian serta filter proyek, status, prioritas, label, dan **My role**. Memfilter berdasarkan Pemohon atau Penanggung Jawab Pengembangan juga langsung mencocokkan subtugas yang memenuhi kriteria.

Saat kursor berada di luar kolom teks, gunakan pintasan papan ketik berikut agar bergerak lebih cepat:

| Pintasan | Tindakan |
| --- | --- |
| <kbd>J</kbd> / <kbd>K</kbd> atau tombol panah | Pindah ke tugas berikutnya / sebelumnya |
| <kbd>S</kbd> | Ikuti atau berhenti mengikuti tugas yang dipilih |
| <kbd>/</kbd> | Fokus ke pencarian |
| <kbd>C</kbd> | Buat tugas baru |

<span id="inbox"></span>

## Kotak masuk

Klik ikon kotak masuk di pojok kanan atas untuk meninjau komentar rekan tim, penyebutan, penugasan, dan notifikasi sistem di satu tempat. Masing-masing dari tiga pintu masuk utama memiliki fokus tersendiri:

| Pintu masuk | Hal yang masuk ke sini |
| --- | --- |
| My Tasks | Penerimaan, pertanyaan yang memblokir, kegagalan eksekusi, dan serah terima kepemilikan |
| My Sessions | Balasan Agen, pertanyaan sesi, dan permintaan izin |
| Inbox | Komentar rekan tim, penyebutan, penugasan, notifikasi sistem, dan keputusan yang menunggu Anda |

![Membaca notifikasi dan membuka tugas terkait dari Inbox](https://static-docs.nocobase.com/studio-en-inbox-20261111-normal-2x.webp)

**Inbox** menyediakan tiga tampilan:

- **All**: Seluruh pesan beserta keputusan yang menunggu Anda.
- **Decisions**: Hal-hal yang menunggu tindakan Anda. Pemohon dapat mengalihkan **All types** ke **Requester decisions** untuk [mengonfirmasi kebutuhan, menjawab pertanyaan, dan menerima pengiriman](multi-role-workflow.md#requester) di satu tempat.
- **Notifications**: Pembaruan informasi dan pesan sistem.

Anda juga dapat menavigasi **Inbox** menggunakan <kbd>J</kbd> / <kbd>K</kbd>. Menandai pesan sebagai sudah dibaca atau menghapusnya hanya memengaruhi kotak masuk Anda sendiri—tidak menyelesaikan tugas yang terkait.

## Mengikuti tugas

Klik ikon bintang di pojok kanan atas tugas mana pun yang dapat Anda lihat (atau tekan <kbd>S</kbd>) untuk menambahkannya ke kelompok **Following** (hingga 100 tugas). Dengan begitu, Anda dapat memantau progresnya di bagian atas **My Tasks** meski bukan penanggung jawabnya.

Untuk menerima notifikasi saat ada komentar baru atau perubahan status, aktifkan langganan notifikasi pada properti tugas. Atur saluran peringatan pribadi (suara, notifikasi desktop, dan push seluler) di **Account settings › Notifications** (lihat [Anggota dan peran](../admin/members-and-roles.md)); untuk pengaturan dan pemecahan masalah browser push di sisi server, lihat [Notifikasi](../admin/notifications.md).
