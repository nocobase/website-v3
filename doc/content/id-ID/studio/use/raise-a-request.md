---
title: Mengajukan permintaan
metaDescription: "Buat tugas Studio melalui percakapan dengan Agen atau formulir manual, lengkap dengan aturan bisnis yang jelas, prototipe HTML, kriteria penerimaan, dan dependensi tugas."
---

Berikan Studio tujuan bisnis, aturan, dan kriteria penerimaan yang jelas, lalu Lead Agent akan mengatur pembagian pengembangan serta verifikasi ke Agen Pelaksana yang tepat. Saat permintaan masih perlu dimatangkan, sempurnakan dulu melalui percakapan; jika cakupannya sudah pasti, isi formulir dan jalankan langsung.

## Membuat dari percakapan

Gunakan percakapan dengan Agen ketika kebutuhan masih perlu didiskusikan atau kasus tepinya perlu dirumuskan:

1. Klik **New task** di **My Tasks**, daftar tugas, atau halaman proyek—atau tekan <kbd>C</kbd> dari tampilan daftar mana pun.
2. Jelaskan masalah bisnis yang ingin Anda selesaikan, lalu lampirkan tangkapan layar atau berkas referensi bila diperlukan.
3. Jawab pertanyaan klarifikasi dari Agen, lalu tinjau judul, kebutuhan, dan kriteria penerimaan terstruktur yang disusunnya.
4. Klik **Start** untuk menyerahkan tugas ke tim agen, atau pilih **Not now** untuk menyimpannya di **Backlog**.

![Membuat tugas melalui percakapan dengan Agen](https://static-docs.nocobase.com/studio-en-new-task-20261111-normal-2x.webp)

```prompt
Tampilkan skor dan tingkatan setiap pemasok pada daftar pemasok. Staf pembelian harus bisa memfilter berdasarkan tingkatan, dan pemasok yang ditangguhkan tidak boleh menerima pesanan baru.
```

Jika Anda sudah menyusun rencana di sesi mandiri, Anda dapat langsung mengubah diskusi tersebut menjadi tugas—lihat [My Sessions](../join/runner-agent.md).

## Membuat secara manual

Ketika cakupan pekerjaan sudah tajam dan jelas, beralihlah ke **Fill in manually** di dalam dialog pembuatan tugas baru:

1. Masukkan judul dan deskripsi, lalu pastikan proyek tujuan dan penanggung jawabnya sudah tepat.
2. Pilih **Start now** atau **Later**.
3. Klik **Create and start** atau **Create**.

![Mengisi judul tugas, kebutuhan, dan opsi mulai secara langsung](https://static-docs.nocobase.com/studio-en-manual-task-20261111-normal-2x.webp)

Pada edisi Professional dan Enterprise, jika pemangku kepentingan bisnis mengonfirmasi kebutuhan dan menerima pengiriman sementara pengembang memulai eksekusi dan melakukan merge kode, tetapkan Pemohon dan Penanggung Jawab Pengembangan secara terpisah saat membuat tugas. Lihat [Alur kerja multi-peran](multi-role-workflow.md#requester).

## Menulis kebutuhan yang jelas

Anda tidak perlu mendikte implementasi teknisnya—fokuslah pada fakta bisnis dan batasan yang tidak ambigu:

| Elemen | Contoh |
| --- | --- |
| Tujuan | Staf pembelian perlu cara cepat untuk mengenali pemasok berisiko tinggi |
| Aturan bisnis | Semua pesanan pemasok tingkatan C memerlukan persetujuan, berapa pun nilainya |
| Skenario penerimaan | Membuat pesanan bernilai kecil ke pemasok tingkatan C memicu persetujuan |
| Cakupan | Hanya berlaku untuk pesanan baru; pesanan historis tidak memicu ulang persetujuan |
| Referensi | Mengacu pada Lembar Penilaian Pemasok di Basis Pengetahuan, atau lampirkan prototipe HTML yang telah disetujui |

**Buat prototipe perubahan UI dalam HTML terlebih dahulu**: Tata letak, urutan kolom, dan interaksi formulir sulit disepakati hanya melalui teks. Minta Agen di [My Sessions](../join/runner-agent.md) membuat prototipe HTML satu berkas, lakukan iterasi menggunakan **Page preview** Studio (lihat [Basis Pengetahuan](../project/knowledge-base.md)), lalu lampirkan prototipe yang telah disetujui ke tugas agar pengerjaan ulang berkurang drastis. Saat ada beberapa pendekatan yang sama-sama layak, minta Agen memaparkan opsi beserta kelebihan dan kekurangannya sebelum implementasi dimulai.

## Subtugas dan dependensi

Setelah tugas dimulai, Lead Agent otomatis merencanakan desain, pengkodean, tinjauan, dan verifikasi—Anda tidak perlu memecah setiap langkah teknis secara manual. Pecah pekerjaan menjadi subtugas hanya bila bagian-bagian dari inisiatif yang lebih besar memerlukan penerimaan independen atau pengiriman bertahap:

- Tambahkan subtugas secara manual di halaman tugas, atau minta Agen menyusun draf pemecahan subtugas dari tugas induk.
- Subtugas bertahap otomatis menunggu fase sebelumnya selesai.
- Atur **Predecessors** di properti tugas agar suatu tugas menunggu sampai dependensinya selesai atau dibatalkan sebelum dimulai.

Prioritas memengaruhi urutan pengambilan dari antrean. Untuk memantau eksekusi atau melakukan intervensi setelah tugas berjalan, lihat [Memantau progres](follow-progress.md).
