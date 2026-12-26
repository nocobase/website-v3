---
title: "Menangani tiket"
description: "Di halaman tiket NocoSupport, baca linimasa, balas pelanggan, tulis catatan internal, lihat ringkasan dan tiket serupa, serta gabungkan tiket."
---

Saat Anda membuka sebuah tiket, daftar tiket berada di sisi kiri, linimasa dan kotak balasan di tengah, serta properti tiket dan item terkait di sisi kanan. Pada jendela yang sempit, panel kanan akan dilipat; klik **Details** di bilah atas untuk membukanya.

![Sebuah tiket: linimasa dan ringkasan di tengah, serta properti, pelanggan, tiket serupa, dan SLA di sisi kanan](https://static-docs.nocobase.com/v3/apps/support/ticket-page.webp)

## Linimasa

Linimasa menampilkan seluruh kejadian pada tiket secara berurutan: pesan pelanggan, balasan tim Anda, catatan internal, dan aktivitas (seperti perubahan status, penanggung jawab baru, atau tugas terkait). Pilih **Only messages with the customer** untuk hanya menampilkan pesan pelanggan dan balasan. Anda dapat menyalin tautan ke pesan mana pun dan mengirimkannya kepada rekan kerja untuk langsung mengarahkan mereka ke pesan tersebut.

Hanya tim Anda yang dapat melihat catatan internal. Hanya penulis yang dapat menyunting atau menghapus catatan, dan catatan yang dihapus tetap meninggalkan satu baris jejak pada linimasa.

Jika pelanggan menulis dalam bahasa lain, klik ikon terjemahan di samping pesan untuk menerjemahkannya ke bahasa Anda. Pesan asli tetap utuh; lihat [Terjemahan](translation.md).

## Ringkasan

Saat [ringkasan tiket](summary-and-drafts.md#ticket-summary) aktif, ringkasan tiket ditampilkan di bagian bawah linimasa, tepat di atas kotak balasan: berisi apa yang diinginkan pelanggan dan siapa yang sedang ditunggu tiket ini, diakhiri kalimat yang diawali "Next:" yang menyebutkan satu hal yang perlu dilakukan selanjutnya. Ringkasan dibuat ulang otomatis saat linimasa berubah, dan Anda juga dapat mengklik **Regenerate summary**.

## Balasan dan catatan

Kotak balasan memiliki dua mode:

- **Reply**: dapat dilihat oleh pelanggan. Balasan dikirim kembali melalui saluran asal tiket tersebut, misalnya utas email asli atau grup chat terkait.
- **Internal note**: hanya dapat dilihat oleh tim Anda. Gunakan untuk mencatat hasil pemeriksaan Anda atau meminta bantuan rekan kerja.

Tombol kirim dapat langsung **Reply**, atau memilih **Reply & Waiting on customer**, **Reply & resolve**, atau **Reply & close** untuk membalas sekaligus mengubah status dalam satu langkah.

Di samping kotak balasan terdapat dua pintasan AI:

- **Draft a reply**: Agen menyusun draf balasan dari basis pengetahuan, catatan internal, dan temuan investigasi. Anda dapat memilih **Use and send**, **Edit** sebelum mengirim, atau **Reject**; lihat [Menyusun draf balasan](summary-and-drafts.md#draft-a-reply).
- **Ticket assistant**: ajukan pertanyaan kepada Agen tentang tiket ini, dan minta Agen menelusuri informasi, menulis catatan, atau menyusun draf tugas; lihat [Asisten tiket](ticket-assistant.md).

Saat pelanggan menulis dalam bahasa lain, kotak balasan dapat menerjemahkan tulisan Anda ke bahasa pelanggan. Periksa hasil terjemahan sebelum mengirim.

Beberapa saluran memiliki batasan pengiriman. Misalnya, setelah jendela 24 jam, WhatsApp hanya mengizinkan pesan templat, dan layanan pelanggan WeChat tidak mengizinkan balasan 48 jam setelah pesan terakhir pelanggan. Jika balasan tidak dapat dikirim, kotak balasan akan menjelaskan penyebabnya, dan Anda dapat menulis catatan sebagai gantinya atau menghubungi pelanggan melalui cara lain; lihat [Platform chat](chat-platforms.md).

## Panel kanan

| Bagian | Yang ditampilkan |
| --- | --- |
| Properti | Status, prioritas, tag, penanggung jawab, partisipan, layanan, SLA, serta tiket lain yang digabungkan ke tiket ini |
| Pelanggan | Perusahaan, kontak, dan layanan yang digunakan tiket ini. Klik **Choose service** untuk memakai layanan lain; meski layanan sudah kedaluwarsa, SLA tetap mengikutinya |
| Tiket serupa | **The tickets that report it** dan tiket **Possibly related** yang ditemukan oleh [Menemukan masalah yang sama](triage-and-grouping.md#find-the-same-problem) |
| Tugas | Tugas terkait dan isu eksternal: buat tugas baru, tautkan tugas yang sudah ada, atau tambahkan item di GitHub, Linear, Jira, atau NocoBase Studio melalui **From an integration**; lihat [Tugas dan isu eksternal](tasks-and-approvals.md) |
| Persetujuan | Persetujuan pada tiket ini. Anda dapat membuat **New approval**, misalnya untuk pengembalian dana atau perpanjangan layanan; lihat [Persetujuan](approvals.md) |

SLA menampilkan sisa waktu atau berapa lama tenggat telah terlewat, serta apakah target respons pertama, respons berikutnya, dan penyelesaian masing-masing terpenuhi; lihat [Layanan dan SLA](services-and-sla.md).

<span id="merge-tickets"></span>
## Menggabungkan tiket

Jika pelanggan yang sama membuka dua tiket untuk masalah yang sama, Anda dapat menggabungkan salah satunya ke tiket yang lain: pilih **Merge ticket** di menu tindakan tiket, lalu pilih tiket tujuan. Kedua tiket harus berasal dari perusahaan dan kontak yang sama.

Setelah digabungkan:

- Tiket yang digabungkan otomatis berstatus Closed dan menjadi hanya-baca; Anda hanya dapat menambahkan catatan padanya. Pesan-pesan sebelumnya tetap tersimpan di tiket tersebut.
- Email atau pesan grup yang dikirim pelanggan di kemudian hari pada tiket asal akan otomatis masuk ke tiket tujuan.
- Saat Anda membalas di tiket tujuan, balasan secara default dikirim melalui saluran tempat pelanggan terakhir kali menulis. Anda dapat memilih saluran tiket mana yang akan digunakan pada **Send to**.
- Jika pelanggan mengirim pesan ke tiket yang sudah digabungkan melalui portal atau API, pesan tersebut akan ditolak dan pelanggan akan diberi tahu tiket tujuan penggabungannya.

Secara default, baik staf dukungan maupun supervisor dapat menggabungkan tiket.

## Tiket serupa

[Menemukan masalah yang sama](triage-and-grouping.md#find-the-same-problem) mengelompokkan tiket-tiket yang melaporkan masalah yang sama, dan setiap tiket dalam satu kelompok muncul di bagian **Similar tickets** pada panel kanan tiket lainnya. Temukan penyebabnya sekali saja, lalu Anda dapat membalas semua pelanggan yang terdampak.

Jika suatu tiket salah dikelompokkan, Anda dapat menandainya sebagai **Not the same problem**, atau mengeluarkan tiket ini dari kelompok tersebut. Untuk tiket **Possibly related**, Anda dapat mengonfirmasi apakah keduanya merupakan masalah yang sama. Daftar **Top issues** di [Insights](insights.md) juga dihitung berdasarkan kelompok-kelompok ini.
