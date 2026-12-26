---
title: "Balasan otomatis"
description: "Balasan otomatis NocoSupport menjawab pertanyaan yang dapat dijawab oleh basis pengetahuan saat pelanggan mengirim pesan, dan meneruskan sisanya ke tim Anda. Fitur ini berjalan dalam uji coba terlebih dahulu, dan baru dapat mengirim langsung setelah proporsi balasan yang digunakan apa adanya memenuhi ambang batas."
---

**Automatic reply** berhadapan langsung dengan pelanggan: saat pelanggan mengirim pesan, agen memutuskan apakah ia dapat menjawab secara langsung. Jika bisa, agen menyiapkan balasan; jika tidak, agen meneruskan tiket ke anggota tim Anda dan menyebutkan alasannya. Fitur ini memiliki tiga tingkat:

| Tingkat | Cara kerja |
| --- | --- |
| **Off** | Pengaturan bawaan. Tidak ada balasan otomatis |
| **On trial** | Hanya membuat draf balasan, yang dikonfirmasi oleh anggota tim sebelum dikirim |
| **Send directly** | Membalas pelanggan secara langsung. Hanya dapat diaktifkan setelah memenuhi ambang batas pada tahap uji coba |

Pilih tingkatnya pada kartu **Automatic reply** di [halaman Agen](agents.md#capabilities).

## Apa yang dijawab

Balasan otomatis hanya menangani hal-hal berikut:

- jawaban yang didukung oleh materi;
- basa-basi ringan, seperti saat pelanggan mengucapkan terima kasih;
- menanyakan informasi yang kurang kepada pelanggan, satu kali per tiket.

Hal lainnya diteruskan ke tim Anda, misalnya ketika pelanggan meminta berbicara dengan manusia, pelanggan merasa tidak puas, masalahnya menyangkut biaya, kontrak, atau keamanan, bukan pertanyaan dukungan, pelanggan terus menanyakan hal yang sama, basis pengetahuan tidak dapat menjawabnya, atau diperlukan persetujuan. Saat diteruskan ke tim Anda, agen menuliskan alasannya di tiket dan memberi tahu penanggung jawab (**Agent hands over**).

Balasan otomatis hanya membaca **Help center** (selama Help center terbuka) dan [dokumen eksternal](knowledge.md#external-documents). Fitur ini tidak membaca artikel internal maupun latar belakang di halaman Agen, sehingga semua yang ditulis untuk pelanggan berasal dari materi publik.

Setelah anggota tim membalas tiket secara langsung, tiket tersebut tidak akan lagi menerima balasan otomatis; hal yang sama berlaku setelah pelanggan meminta berbicara dengan manusia.

## Tahap uji coba

Pada tahap uji coba, balasan yang disiapkan agen muncul di tiket sebagai kartu **Automatic reply · On trial**. Anggota tim dapat langsung menggunakan dan mengirimnya, mengedit lalu mengirimnya, atau menolaknya, sama seperti [draf balasan](summary-and-drafts.md#draft-a-reply). Kartu tersebut juga menunjukkan apakah—seandainya pengiriman langsung aktif—balasan ini akan dikirim secara otomatis, atau diserahkan ke anggota tim karena alasan tertentu seperti tidak memiliki materi pendukung atau pelanggan sudah pernah ditanya satu kali sebelumnya.

![Balasan yang disiapkan oleh balasan otomatis pada tahap uji coba di atas kotak balasan, beserta artikel Help center yang dirujuk](https://static-docs.nocobase.com/v3/apps/support/reply-draft.webp)

## Mengaktifkan pengiriman langsung

Pengiriman langsung harus memenuhi ambang batas terlebih dahulu. Kolom **Sending directly** menampilkan status pencapaiannya:

- **Replies decided**: jumlah balasan uji coba terbaru yang telah digunakan atau diubah oleh anggota tim; secara bawaan minimal 30 balasan;
- **Sent as drafted**: persentase balasan yang dikirim apa adanya tanpa perubahan; secara bawaan minimal 90%.

Anda dapat menyesuaikan kedua angka tersebut: antara 20 hingga 500 balasan, dan 70% hingga 100%. Anda baru dapat memilih **Send directly** setelah ambang batas terpenuhi.

Setelah aktif, setiap balasan tetap diperiksa ulang sebelum dikirim, dan jika ambang batas tidak lagi terpenuhi, sistem akan otomatis kembali ke tahap uji coba. Balasan tanpa materi pendukung, atau yang akan menanyakan informasi kepada pelanggan untuk kedua kalinya, tetap diserahkan ke tim Anda meskipun pengiriman langsung sedang aktif.

**Sender name** adalah nama pengirim yang ditampilkan pada linimasa tiket untuk balasan yang dikirim langsung; secara bawaan tertulis "Agent".

## Setelah balasan dikirim

Balasan yang dikirim langsung muncul di linimasa tiket. Jika anggota tim menilai suatu balasan keliru, mereka dapat memilih **Mark as wrong** pada menu tindakan pesan tersebut, dan hal ini akan dihitung dalam metrik pengiriman langsung.

Tingkat **without problems** pada kartu **Automatic reply** menghitung proporsi balasan yang dikirim langsung yang tidak ditandai keliru, bersama jumlah balasan yang dikirim, ditandai keliru, dan diteruskan ke tim Anda.
