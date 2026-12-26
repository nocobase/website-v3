---
title: "Ringkasan dan draf balasan"
description: "Ringkasan tiket NocoSupport menjelaskan dalam dua kalimat apa yang diinginkan pelanggan, tiket sedang menunggu siapa, dan langkah berikutnya; draf balasan disusun dari basis pengetahuan, catatan internal, dan temuan investigasi agar dapat digunakan, diedit, atau ditolak oleh staf dukungan."
---

<span id="ticket-summary"></span>
## Ringkasan tiket

Ringkasan tiket tampil di bagian bawah linimasa, tepat di atas kotak balasan. Dalam dua kalimat, ringkasan ini menjelaskan apa yang diinginkan pelanggan dan tiket sedang menunggu siapa, ditutup dengan kalimat terakhir yang diawali "Next:" dan menyebutkan satu tindakan berikutnya—misalnya membalas pelanggan, meminta informasi tambahan dari pelanggan, menindaklanjuti tugas tertaut, atau mengajukan persetujuan.

- Saat linimasa berubah, ringkasan dibuat ulang: langsung saat itu juga jika ada anggota tim yang sedang membuka tiket, atau pada saat berikutnya tiket dibuka.
- Klik **Regenerate summary** untuk memperbaruinya secara manual.
- Ringkasan dapat mengambil informasi dari catatan internal, sehingga hanya dapat dilihat oleh tim Anda dan tidak terlihat oleh pelanggan.

Ringkasan ditulis dalam [bahasa kerja agen](agents.md#basics) dan dapat diterjemahkan ke bahasa Anda.

![Ringkasan tiket di bagian bawah linimasa yang menjelaskan keinginan pelanggan dan langkah berikutnya](https://static-docs.nocobase.com/v3/apps/support/ticket-page.webp)

<span id="draft-a-reply"></span>
## Membuat draf balasan

Klik **Draft a reply** di samping kotak balasan agar agen menuliskan draf balasan untuk tiket tersebut:

1. Pertama, agen menentukan kata kunci yang perlu dicari dari tiket, lalu menelusuri basis pengetahuan dan dokumen eksternal dengan hak akses Anda.
2. Selanjutnya, agen menyusun draf berdasarkan artikel yang ditemukan, catatan internal pada tiket, temuan [investigasi](investigation.md), serta balasan dari tiket serupa yang sudah selesai.
3. Draf ditulis dalam bahasa pelanggan, dengan daftar artikel yang dijadikan rujukan di bawah **Sources:**.

Pada kartu draf, Anda dapat memilih:

- **Use and send**: langsung mengirimkannya kepada pelanggan apa adanya.
- **Edit**: memasukkannya ke kotak balasan agar dapat Anda ubah sebelum dikirim.
- **Reject**: tidak menggunakan draf ini.

Beberapa kondisi disertai catatan khusus:

- Jika basis pengetahuan belum mendukung jawaban tersebut, draf menampilkan catatan "The knowledge base does not back this, so check it before sending." (basis pengetahuan tidak mendukung jawaban ini, periksa sebelum mengirim), dan pertanyaan tersebut otomatis dicatat sebagai [celah pengetahuan](knowledge-gaps.md).
- Jika pelanggan mengirim pesan baru setelah draf dibuat, draf tersebut ditandai kedaluwarsa.
- Artikel internal dapat dijadikan referensi, tetapi draf tidak pernah menuliskan teksnya kepada pelanggan, serta tidak pernah menyebut nama rekan tim, tugas internal, maupun nomor tiket lain.

Saat balasan mengutip artikel Help center, tautan artikel ditambahkan di akhir balasan; lihat [Help center](knowledge.md#help-center).

Draf balasan hanya dibuat ketika seseorang mengklik tombolnya; agen tidak membuat draf secara otomatis. Jika ingin agen menyiapkan balasan segera setelah pelanggan mengirim pesan, lihat [Balasan otomatis](auto-reply.md).

<span id="rules-for-writing-to-customers"></span>
## Aturan penulisan untuk pelanggan

Draf balasan dan balasan otomatis mengikuti aturan yang sama, yang tertulis dalam skill `customer-voice`: gaya penulisan balasan, hal-hal yang boleh disampaikan, serta hal-hal yang harus tetap berada di dalam tim—seperti catatan internal, artikel internal, nama rekan kerja, tugas, dan persetujuan. Untuk menyesuaikan gaya bahasa balasan, ubah skill ini di **System settings › AI › Skills**.

## Tingkat penerimaan

Pada [halaman Agent](agents.md#runs-and-acceptance), kartu untuk draf balasan menampilkan berapa banyak draf yang digunakan langsung, digunakan dengan perubahan, dan ditolak. Jika banyak draf yang diubah atau ditolak, periksa terlebih dahulu apakah ada konten yang kurang di basis pengetahuan, baru kemudian pertimbangkan untuk menyesuaikan skill.
