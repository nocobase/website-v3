---
title: "Persetujuan"
description: "Ajukan persetujuan kepada supervisor untuk pengembalian dana, diskon, perpanjangan layanan, atau pengecualian lainnya sebelum menjanjikannya kepada pelanggan, serta tangani persetujuan yang dikirimkan kepada Anda."
---

Ketika pelanggan meminta sesuatu yang tidak dapat Anda putuskan sendiri, seperti pengembalian dana atau diskon, ajukan persetujuan terlebih dahulu sebelum menjanjikannya. Supervisor yang akan mengambil keputusan, dan hasilnya tercatat pada tiket.

![Daftar persetujuan yang menampilkan pengajuan yang menunggu keputusan](https://static-docs.nocobase.com/v3/apps/support/approvals.webp)

## Mengajukan persetujuan

Di bagian **Approvals** pada panel kanan tiket, klik **New approval**. Anda juga dapat membuatnya dari halaman **Approvals** lalu memilih tiket terkait di sana.

1. Pilih jenis pengajuan: **Refund**, **Discount**, **Service extension**, **Out-of-scope support**, atau **Other**.
2. Jelaskan apa yang Anda ajukan beserta alasannya. Tambahkan **Amount** dan berkas pendukung jika diperlukan.
3. Klik **Submit for approval**, atau **Save draft** untuk mengajukannya nanti.

Anda tidak perlu memilih penyetuju: semua supervisor akan menerima notifikasi, dan siapa saja di antara mereka dapat mengambil keputusan.

Selama persetujuan masih menunggu keputusan, isinya tidak dapat diubah, tetapi Anda dapat menekan **Withdraw** untuk menariknya kembali. Persetujuan yang sudah ditarik tidak dapat diajukan ulang; buat pengajuan baru jika Anda masih membutuhkannya. Satu persetujuan terikat pada satu tiket dan tidak dapat dipindahkan ke tiket lain di kemudian hari.

Agen tidak pernah mengajukan persetujuan. Ketika pelanggan meminta pengembalian dana atau diskon, agen akan meneruskan tiket tersebut ke staf dukungan.

## Menangani persetujuan

Angka di sebelah **Approvals** pada menu menunjukkan jumlah persetujuan yang menunggu tindakan Anda. Halaman ini memiliki tiga tampilan: **Assigned to me**, **Created by me**, dan **All**. Secara default, hanya supervisor yang dapat melihat **All**.

Buka sebuah persetujuan lalu pilih tindakan:

- **Approve**: komentar bersifat opsional.
- **Reject**: sertakan alasannya.
- **Return**: sebutkan bagian yang perlu diubah. Pemohon akan mengedit pengajuan tersebut lalu mengirimkannya kembali.

Pemohon akan menerima notifikasi mengenai keputusan tersebut, dan satu baris catatan akan ditambahkan ke linimasa tiket.

> [!NOTE]
> Menyetujui pengajuan hanya mencatat keputusan. Tindakan ini tidak otomatis memproses pengembalian dana atau diskon: pihak yang bertanggung jawab tetap harus menjalankannya, lalu membalas pelanggan.

Anda dapat menambahkan komentar pada persetujuan di tahap mana pun. Komentar tidak dapat memuat berkas lampiran; pemohon menambahkan berkas saat mengedit draf atau persetujuan yang dikembalikan.

## Status

| Status | Arti |
| --- | --- |
| **Draft** | Belum diajukan. Hanya pemohon yang dapat melihat, mengedit, atau menghapusnya; supervisor dan administrator tidak dapat membukanya |
| **Pending** | Menunggu keputusan supervisor |
| **Returned** | Dikembalikan kepada pemohon untuk diubah dan diajukan ulang |
| **Approved**, **Rejected** | Sudah diputuskan |
| **Withdrawn** | Ditarik kembali oleh pemohon |
| **Terminated** | Dihentikan oleh administrator |

Hanya draf yang dapat dihapus. Tiket yang memiliki persetujuan—bahkan jika masih berupa draf—tidak dapat dihapus.

## Siapa yang dapat menyetujui

Semua pengguna dengan peran **Supervisor** adalah penyetuju. Administrator memberikan peran ini melalui **System settings › Users**; lihat [Peran dan izin](roles-and-permissions.md#assign-roles). Selama belum ada yang memiliki peran tersebut, persetujuan tidak dapat diajukan.

Supervisor juga dapat mengajukan persetujuan. Pengajuan tersebut akan dikirimkan kepada semua supervisor, termasuk supervisor yang mengajukannya.

<span id="pause-approvals-and-resolve-stuck-ones"></span>
## Menjeda persetujuan dan menyelesaikan yang tertahan

Kedua pengaturan ini diperuntukkan bagi administrator di **System settings › Approvals**:

- **Menjeda persetujuan**: nonaktifkan **Business approval** pada daftar alur. Persetujuan baru tidak dapat diajukan, sedangkan persetujuan yang sedang berjalan tetap dapat diselesaikan.
- **Menyelesaikan persetujuan yang tertahan**: **Needs attention** menghitung jumlah persetujuan yang tidak dapat dilanjutkan, misalnya karena tidak ada penyetuju yang tersisa. Berikan peran **Supervisor** kepada seseorang, atau buka persetujuan tersebut di bawah **Items** lalu pilih **Terminate** pada menunya.
