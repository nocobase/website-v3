---
title: FAQ
description: Pertanyaan umum dari pemohon, penangan, dan administrator persetujuan, beserta solusinya.
---

## Pemohon dan penangan

### Persetujuan tidak muncul di Start an approval

Persetujuan tersebut belum diaktifkan, atau Anda tidak termasuk dalam cakupan pengguna yang diizinkan untuk memulainya. Hubungi administrator persetujuan.

### Draf menampilkan pesan bahwa persetujuan telah diperbarui

Persetujuan kini menggunakan versi baru. Lengkapi field baru sesuai petunjuk; konten lama yang tercantum dalam pesan tidak akan ikut dikirimkan.

### Jika data bisnis tertaut berubah di kemudian hari, apakah permohonan sebelumnya ikut berubah?

Tidak. Saat Anda mengajukan permohonan, sistem menyimpan salinan konten data yang dipilih pada saat itu, dan penangan melihat cuplikan tersebut. Perubahan pada data bisnis setelahnya tidak memengaruhi permohonan yang sudah diajukan.

### Mengapa saya tidak dapat menarik kembali permohonan?

Persetujuan mungkin tidak mengizinkan penarikan, atau sudah ada orang yang menangani permohonan tersebut; pengalihan dan penambahan penandatangan juga dihitung sebagai penanganan. Arahkan kursor ke tombol tersebut untuk melihat alasannya. Untuk aturan lengkapnya, lihat [Menarik atau membatalkan](center.md#withdraw-or-cancel).

### Tombol pengingat tidak tersedia

Fitur pengingat tersedia di edisi Pro. Sebuah permohonan hanya dapat dikirimkan pengingat sekali dalam satu jam, dan tidak dapat diingatkan lagi setelah selesai.

### Muncul pesan bahwa permohonan telah berubah

Orang lain sudah menanganinya lebih dulu. Muat ulang halaman lalu coba lagi; komentar yang sudah Anda ketik tetap tersimpan.

### Mengapa orang lain menangani permohonan yang ditugaskan kepada saya?

Anda mungkin telah mengatur delegasi, atau administrator telah menugaskan ulang langkah ini maupun melakukan serah terima atas tugas Anda yang tertunda. Log aktivitas pada permohonan mencatat tindakan pastinya.

### Templat cetak perusahaan tidak muncul

Permohonan mungkin belum berada pada status yang diizinkan oleh templat, atau Anda berada di luar cakupan pengguna yang diizinkan mencetak. Minta administrator persetujuan memeriksa [pengaturan cetak](designer.md#basic-information) di desainer.

## Administrator persetujuan

### Menu Approvals tidak muncul di System settings

Peran Anda memerlukan akses ke halaman Approvals sekaligus minimal satu izin lihat. Lihat [Izin](manage.md#permissions).

### Tidak ada tombol New approval di edisi Community

Di Community, [Agen lokal](design-with-agent.md#local-orchestration-and-review) yang membuat dan mengubah persetujuan di dalam repositori aplikasi. Untuk melakukannya langsung di dalam aplikasi, [pasang Pro](quickstart.md#install-pro-optional).

### Opsi departemen dan atasan tidak muncul saat memilih penangan

Opsi tersebut tersedia di edisi Pro dan juga memerlukan plugin departemen. Lihat [Aturan penangan](designer.md#handler-rules).

### Sebuah tabel tidak muncul saat mengimpor field

Minta developer mendaftarkan tabel tersebut, dan pastikan Anda memiliki izin baca pada tabel itu. Tabel sistem seperti pengguna dan file tidak dapat diimpor.

### Mengapa saya tidak dapat mengubah versi ini?

Versi tersebut sudah pernah menerima permohonan, sehingga perubahan harus dibuat di versi baru. Lihat [Status versi](versions.md#version-states).

### Saya sudah men-deploy atau mengimpor versi baru. Mengapa permohonan baru masih mengikuti versi lama?

Setelah versi baru tiba di lingkungan target, manusia tetap harus beralih ke versi tersebut. Masing-masing dari tiga tindakan berikut menjalankan satu tugas:

- **Men-deploy kode / mengimpor paket persetujuan**: hanya membuat versi kandidat dan tidak memengaruhi versi yang sedang digunakan. Mengimpor paket memerlukan Pro.
- **Use this version**: manusia mengganti versi yang aktif, dan permohonan yang dimulai sejak saat itu mengikuti versi ini.
- **Mengaktifkan persetujuan**: mengizinkan pengguna memulai permohonan. Tindakan ini tidak mengganti versi.

Tinjau versi kandidat lalu klik **Use this version**. Lihat [Beralih dan rollback](versions.md#switch-and-roll-back).

### Bagaimana cara memeriksa data bisnis mana yang dibaca atau ditulis suatu versi sebelum menggunakannya?

Dialog konfirmasi di Pro mencantumkan akses data yang ditambahkan atau dihapus. Jika ada bagian yang ditampilkan sebagai tanda bintang (`*`), tanyakan kepada developer data mana tepatnya yang dicakup.

### Setelah serah terima tugas, orang sebelumnya masih menerima persetujuan baru

[Serah terima tugas](manage.md#task-handover) hanya memindahkan tugas yang sudah ada. Sesuaikan juga peran orang tersebut, dan jika sebuah alur mencantumkannya secara langsung, [ganti orang tersebut](designer.md#replace-a-person) di alur terkait.
