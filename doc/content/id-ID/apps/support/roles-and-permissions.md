---
title: "Peran dan izin akses"
description: "Hal yang dapat dilakukan dua peran NocoSupport, yaitu Agent dan Supervisor, cara memberikan peran kepada anggota, perbedaan akun portal pelanggan dengan akun staf, serta cara menonaktifkan dan menghapus akun."
---

NocoSupport hadir dengan dua peran bisnis: **Agent** menangani tiket dan pelanggan, sedangkan **Supervisor** juga dapat mengelola pengaturan, halaman Agent, dan Insights. Anggota baru tidak otomatis mendapatkan peran; administrator harus memberikannya secara eksplisit.

## Kedua peran

| Hal yang dapat dilakukan | Agent | Supervisor |
| --- | --- | --- |
| Melihat, membuat, dan menangani setiap tiket; membalas, menulis catatan, menggabungkan tiket | ✓ | ✓ |
| Menugaskan tiket kepada orang lain | | ✓ |
| Menghapus tiket (hanya tiket yang dimasukkan staf dan tidak memiliki persetujuan) | | ✓ |
| Melihat, membuat, dan mengedit perusahaan serta kontak; memberikan akses portal kepada kontak | ✓ | ✓ |
| Menghapus perusahaan dan kontak | | ✓ |
| Melihat layanan yang dibeli perusahaan | ✓ | ✓ |
| Menambah, mengubah, dan menghapus layanan yang dibeli perusahaan | | ✓ |
| Membuat tugas; menangani tugas yang menjadi tanggung jawabnya atau dibuatnya | ✓ | ✓ |
| Menangani dan menghapus setiap tugas | | ✓ |
| Mengajukan persetujuan; menghapus draf miliknya sendiri | ✓ | ✓ |
| Melihat dan memutuskan setiap persetujuan | | ✓ |
| Menangani email menunggu dan permintaan formulir | ✓ | ✓ |
| Membaca basis pengetahuan dan menyarankan perubahan | ✓ | ✓ |
| Mengedit dan mengelola basis pengetahuan, mengelola dokumen eksternal, serta Help center | | ✓ |
| [Insights](insights.md), [halaman Agent](agents.md), menjalankan evaluasi | | ✓ |
| [System settings](settings.md): katalog layanan, tag, aturan penugasan, koneksi, Ticket push | | ✓ |
| [Aturan tiket](ticket-rules.md) | | ✓ |

Menautkan grup chat merupakan pekerjaan sehari-hari dan dapat diberikan secara terpisah kepada peran Agent tanpa memberikan izin untuk menyiapkan koneksi.

<span id="assign-roles"></span>
## Menetapkan peran

NocoSupport tidak menyediakan pendaftaran mandiri. Administrator membuat akun atau mengirim undangan di **System settings › Users**, lalu memberikan peran **Agent** atau **Supervisor** kepada setiap orang. Halaman tersebut menampilkan akun staf dan akun pelanggan pada tab terpisah. Satu orang dapat memiliki beberapa peran, dan izin aksesnya akan diakumulasikan.

Untuk mengubah hal yang dapat dilakukan suatu peran, atau untuk membuat peran baru, buka **System settings › Roles & permissions**. Editor peran menampilkan daftar tindakan dan cakupan data untuk setiap objek bisnis (tiket, perusahaan, tugas, dan sebagainya), serta halaman yang boleh dibuka oleh setiap peran.

> [!NOTE]
> Jangan berikan peran bisnis kepada "semua pengguna yang masuk", dan jangan perluas peran anggota bawaan platform. Menghapus centang izin pada satu peran tidak akan mencabut izin yang sama jika diberikan oleh peran lain.

## Akun pelanggan

Kontak pelanggan masuk ke [portal pelanggan](customer-portal.md). Tim Anda membuka akun mereka melalui halaman kontak, dan mereka tidak memiliki izin staf: mereka hanya melihat tiket milik sendiri, ditambah tiket milik rekan satu perusahaannya jika perusahaan tersebut mengaktifkan "Share tickets". Akun pelanggan tidak dapat membuka halaman tim Anda, dan akun staf yang membuka portal hanya akan melihat pesan "This page is for customers".

Akun portal pelanggan tidak dapat dihapus; Anda hanya dapat menonaktifkan **Portal sign-in** pada kontak tersebut.

## Menonaktifkan dan menghapus akun anggota

Ketika seorang anggota keluar dari tim, nonaktifkan akunnya di **System settings › Users**.

Untuk menghapus akun, pilih **Delete** pada menu barisnya. Tindakan ini akan ditolak selama orang tersebut masih memiliki pekerjaan atas namanya, seperti tiket terbuka, tugas yang belum selesai, perusahaan, kontak, atau persetujuan yang menunggu keputusan; alihkan semua itu kepada orang lain terlebih dahulu.
