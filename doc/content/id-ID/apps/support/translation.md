---
title: "Terjemahan"
description: "NocoSupport menerjemahkan pesan pelanggan ke dalam bahasa Anda dan balasan Anda ke dalam bahasa pelanggan, mengenali bahasa yang digunakan setiap pelanggan, serta menulis konfirmasi penerimaan, draf, dan balasan otomatis dalam bahasa pelanggan."
---

Pelanggan NocoSupport dapat menulis dalam bahasa apa pun. **Translation** memungkinkan tim Anda bekerja dalam bahasanya sendiri sementara pelanggan menerima balasan dalam bahasa mereka. Fitur terjemahan memerlukan agen dan kemampuan ini dalam keadaan aktif; lihat [Halaman Agen](agents.md#capabilities).

## Membaca pesan pelanggan

Klik ikon terjemahan di samping pesan pelanggan atau judul tiket, maka pesan akan diterjemahkan ke bahasa antarmuka Anda dan ditampilkan di bawah teks asli. Anda juga dapat memilih **Choose a language to translate into** untuk bahasa lain. Teks asli tidak pernah berubah, dan Anda dapat mengklik **Hide translation** kapan saja. Jika pesan sudah dalam bahasa Anda, sistem akan memberi tahu bahwa tidak ada yang perlu diterjemahkan.

Hal-hal yang ditulis agen, seperti ringkasan, draf, balasan otomatis, dan deskripsi grup tiket serupa, dapat diterjemahkan dengan cara yang sama.

## Membalas dalam bahasa pelanggan

Ketika pelanggan menggunakan bahasa lain, kotak balasan dapat menerjemahkan apa yang Anda tulis ke dalam bahasa pelanggan. Setelah diterjemahkan, muncul keterangan "Translated into …: check it before sending", dan Anda dapat mengirimnya setelah selesai memeriksa.

Pelanggan hanya menerima hasil terjemahan balasan tersebut. Linimasa tetap menyimpan teks asli yang Anda tulis, yang hanya dapat dilihat oleh tim Anda.

## Bahasa pelanggan

Setiap tiket mencatat **Customer's language**, yang berasal dari salah satu dari tiga sumber berikut:

- **From the customer's messages**: dikenali otomatis dari pesan yang ditulis pelanggan;
- **Asked for by the customer**: pelanggan meminta agar balasan dikirim dalam bahasa tertentu;
- **Chosen by a colleague**: anggota tim mengaturnya secara manual.

Bahasa pelanggan menentukan bahasa tujuan terjemahan balasan, serta bahasa yang digunakan untuk menulis [konfirmasi penerimaan](settings.md#acknowledgements), [draf balasan](summary-and-drafts.md#draft-a-reply), dan [balasan otomatis](auto-reply.md).

<span id="the-language-of-acknowledgements"></span>
## Bahasa konfirmasi penerimaan

Konfirmasi penerimaan untuk tiket baru telah tersedia bawaan dalam 12 bahasa dan dikirim dalam bahasa pelanggan. Untuk konfirmasi penerimaan email dan formulir web, sistem terlebih dahulu mengenali bahasa pelanggan secara lokal. Jika tidak berhasil dan fitur terjemahan aktif, sistem meminta agen untuk mengenalinya; jika bahasanya tetap tidak dapat dipastikan, atau pelanggan tidak menulis teks sendiri, sistem menggunakan versi dalam bahasa kerja agen. Untuk konfirmasi penerimaan di saluran chat, sistem menggunakan versi bahasa Inggris apabila bahasanya tidak dapat dipastikan. Lihat [Konfirmasi penerimaan](settings.md#acknowledgements).

## Apa yang ditulis tim untuk tim

Ringkasan, alasan pemilahan, catatan investigasi, dan wawasan mingguan—yang ditulis untuk tim Anda—menggunakan **Agent working language** di halaman Agen, apa pun bahasa pelanggannya.
