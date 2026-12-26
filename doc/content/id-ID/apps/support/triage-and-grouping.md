---
title: "Pemilahan dan tiket serupa"
description: "Pemilahan tiket NocoSupport menambahkan tag dan menetapkan prioritas untuk tiket baru; pencarian masalah serupa mengelompokkan tiket dengan masalah yang sama agar dapat dikonfirmasi atau dikoreksi oleh tim Anda."
---

Ketika tiket baru masuk, agen melakukan tiga hal secara berurutan: **Ticket triage**, **Find the same problem**, dan [investigasi tiket](investigation.md). Dua langkah pertama langsung melengkapi tiket dengan tag, prioritas, dan daftar tiket serupa begitu tiket masuk, sehingga staf dukungan tidak perlu memilahnya dari awal saat membuka tiket.

<span id="ticket-triage"></span>
## Pemilahan tiket

Pemilahan tiket membaca judul dan isi tiket, memilih tag yang sesuai dari daftar tag yang sudah ada di **System settings › Tags**, lalu menetapkan prioritasnya. Prioritas tersebut otomatis membawa target SLA yang sesuai.

- Hasil pemilahan langsung diterapkan. Linimasa menambahkan satu baris yang diawali dengan "Ticket triage" beserta alasannya.
- Pemilahan tidak menimpa tag maupun prioritas yang sudah diubah secara manual oleh staf dukungan, dan nilai yang sudah diubah tidak akan diusulkan lagi pada tiket tersebut.
- Pada tiket di mana pelanggan memilih tingkat dampak (impact), pemilahan hanya dapat menaikkan prioritas, tidak pernah menurunkannya.
- Ketika pelanggan mengirim pesan lagi, pemilahan meninjau ulang bagian yang belum dikonfirmasi oleh siapa pun dengan mempertimbangkan konten baru tersebut.

Pemilahan hanya menggunakan tag yang sudah ada dan tidak pernah membuat tag baru. Agar hasil pemilahan lebih akurat, buat daftar tag yang jelas serta jelaskan produk dan edisi Anda di bagian latar belakang pada [halaman Agent](agents.md#basics).

<span id="find-the-same-problem"></span>
## Menemukan masalah yang sama

Setelah pemilahan, agen memeriksa tiket dalam 30 hari terakhir untuk menemukan tiket lain yang melaporkan masalah yang sama:

- **Kecocokan pasti** langsung dikelompokkan. Setiap tiket dalam kelompok tersebut muncul di bawah **Similar tickets** pada panel kanan tiket lainnya, dengan label **The tickets that report it**.
- **Kecocokan yang belum pasti** dicantumkan sebagai **Possibly related**, untuk dikonfirmasi oleh anggota tim.

Setiap kelompok memiliki deskripsi mengenai gejala yang dialami bersama oleh tiket-tiket di dalamnya; saat tiket dalam kelompok berubah, deskripsi ini diperbarui secara otomatis.

Pada bagian tiket serupa di sebuah tiket, staf dukungan dapat:

- menandai sebuah tiket sebagai **Not the same problem**, atau mengeluarkan tiket saat ini dari kelompok;
- untuk tiket yang berpotensi terkait (**Possibly related**), mengonfirmasi **Same problem** atau **Not the same problem**;
- mengklik **Look again** untuk melakukan pencarian ulang.

Keputusan yang diambil tim Anda akan diingat: tiket yang ditandai bukan masalah yang sama tidak akan dimasukkan kembali ke kelompok tersebut.

Kelompok dapat dilihat oleh semua orang yang memiliki akses ke tiket-tiketnya; setiap anggota tim hanya melihat tiket yang boleh diaksesnya. Daftar isu teratas di [Insights](insights.md#top-issues) juga dihitung berdasarkan kelompok ini.

![Tiket serupa pada panel kanan tiket yang menampilkan tiket berpotensi terkait beserta alasannya](https://static-docs.nocobase.com/v3/apps/support/similar.webp)

## Tingkat penerimaan

Pada halaman **Agent**, kartu untuk **Ticket triage** dan **Find the same problem** menampilkan tingkat penerimaannya: berapa banyak perubahan yang dilakukan pemilahan dan berapa yang diubah kembali; berapa kali tiket dikelompokkan dan berapa yang ditandai bukan masalah yang sama. Jika angkanya rendah, periksa kembali daftar tag dan informasi latar belakang Anda, atau tinjau performanya pada kasus uji nyata di [Evaluations](evaluations.md).
