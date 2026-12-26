---
title: Alur kerja multi-peran
metaDescription: "Pisahkan peran Pemohon dan Penanggung Jawab Pengembangan pada edisi Professional dan Enterprise untuk memisahkan konfirmasi kebutuhan, penerimaan bisnis, dan merge kode."
---

Banyak tim membagi tanggung jawab agar pemangku kepentingan bisnis merumuskan kebutuhan dan memverifikasi hasil, sementara tim rekayasa memulai pengembangan dan menggabungkan kode. Pada Studio edisi Professional dan Enterprise, Anda dapat menetapkan **Pemohon** dan **Penanggung Jawab Pengembangan** secara terpisah pada setiap tugas, sehingga konfirmasi, tanya jawab bisnis, penerimaan, dan merge masing-masing ditangani oleh orang yang tepat.

::figure multi-role-workflow | Pemohon mengonfirmasi kebutuhan dan menerima pengiriman, sementara penanggung jawab pengembangan memulai eksekusi dan menyelesaikan merge.

<span id="requester"></span>

## Tanggung jawab peran

Pada Community Edition, satu penanggung jawab tugas menangani pengambilalihan, memulai pengembangan, penerimaan, dan merge. Edisi Professional dan Enterprise menambahkan tahap **Confirm requirements** dan **Accept delivery** di kedua sisi kanvas alur kerja untuk memisahkan persetujuan bisnis dari pengiriman kode:

![Kanvas alur kerja Enterprise dengan tahap konfirmasi kebutuhan, mulai, penerimaan pengiriman, dan merge yang terpisah](https://static-docs.nocobase.com/studio-guide-en-roles-20261127-9cb2501adb88.webp)

Bayangkan sebuah permintaan pengadaan—memblokir pesanan baru bagi pemasok yang ditangguhkan namun tetap mengizinkan penerimaan barang pada pesanan yang sudah ada—dengan manajer pengadaan sebagai **Pemohon** dan seorang insinyur sebagai **Penanggung Jawab Pengembangan**:

- **Pemohon** (secara default pembuat tugas): Meninjau deskripsi dan kriteria penerimaan, menjawab pertanyaan bisnis selama pengembangan, serta menerima atau mengembalikan hasil bisnis setelah pengiriman.
- **Penanggung Jawab Pengembangan**: Mengambil alih tugas, memulai eksekusi Agen setelah kebutuhan dikonfirmasi, serta memeriksa hasil pemeriksaan PR dan tinjauan kode sebelum melakukan merge setelah penerimaan bisnis selesai. Jika tidak ada Penanggung Jawab Pengembangan yang dipilih saat tugas dibuat, Studio menggunakan [penanggung jawab pengembangan default](../project/workflows.md) proyek.

Jika satu orang memegang kedua peran tersebut, ia dapat langsung memulai pengembangan dan melakukan merge tanpa langkah serah terima tambahan.

Jika kedua peran dipegang oleh orang berbeda, Studio menerapkan batas izin yang tegas:

- Pemohon tidak dapat mengganti Penanggung Jawab Pengembangan atau mengubah alur kerja pengembangan tugas.
- Penanggung Jawab Pengembangan tidak dapat mengganti Pemohon atau melewati penerimaan bisnis untuk melakukan merge maupun menyelesaikan tugas.
- Pimpinan proyek atau anggota dengan izin manajemen proyek dapat menetapkan ulang kedua peran tersebut bila diperlukan.

## Konfirmasi kebutuhan dan mulai pengembangan

Kedua peran melihat bilah tahap langsung yang sama di bagian atas tugas, menampilkan siapa yang perlu mengambil alih atau memulai, kapan Agen sedang berjalan, dan siapa yang menangani penerimaan serta merge berikutnya:

1. **Penanggung Jawab Pengembangan mengambil alih**: Buka tugas yang ditugaskan di **My Tasks** lalu klik **Take over** untuk menerima tanggung jawab.
2. **Pemohon mengonfirmasi kebutuhan**: Buka tugas dari **Requester decisions** di [Kotak masuk](my-tasks.md#inbox), periksa deskripsi dan kriteria penerimaan, lalu klik **Confirm requirements**. Mengedit deskripsi tugas saat masih berstatus **Backlog** akan mewajibkan konfirmasi ulang.

   ![Pemohon meninjau kriteria penerimaan lalu mengklik Confirm requirements](https://static-docs.nocobase.com/studio-guide-en-confirm-20261127-348234208ba1.webp)

3. **Penanggung Jawab Pengembangan memulai pengembangan**: Begitu kebutuhan tercatat sudah dikonfirmasi, klik **Start** agar Lead Agent memulai eksekusi mengikuti [alur kerja](../project/workflows.md) proyek.

   ![Setelah kebutuhan dikonfirmasi, penanggung jawab pengembangan dapat memulai eksekusi](https://static-docs.nocobase.com/studio-guide-en-start-20261127-05c759dfe470.webp)

## Menjawab pertanyaan dan menerima pengiriman

**Menjawab pertanyaan bisnis selama pengembangan**: Jika Agen menemui pertanyaan aturan di tengah eksekusi (misalnya, apakah barang masih boleh diterima untuk pesanan yang dibuat sebelum penangguhan), tugas tetap berstatus **In Progress**. Pemohon dapat membalas langsung dari **Requester decisions** sehingga keputusannya tercatat di komentar tugas dan Agen langsung melanjutkan pekerjaan. Penanggung Jawab Pengembangan yang mengetahui aturannya juga dapat membalas atas nama Pemohon di dalam tugas.

**Penerimaan bisnis atau pengembalian**: Setelah tugas berpindah ke **In Review**, Pemohon membuka laporan pengiriman dan pratinjau PR langsung dari **Requester decisions**, lalu memverifikasi kedua skenario menggunakan pemasok yang ditangguhkan tersebut—pesanan baru diblokir, sementara pesanan yang sudah ada sebelum penangguhan tetap dapat menerima barang. Klik **Accept** jika semua sudah sesuai; klik **Send back** dan sebutkan langkah mana yang gagal (sertakan tangkapan layar bila perlu) untuk mengembalikan tugas ke **In Progress** agar diperbaiki.

![Pemohon memilih Accept atau Send back sementara penanggung jawab pengembangan menunggu untuk melakukan merge](https://static-docs.nocobase.com/studio-guide-en-accept-20261127-a2c5dc91ed1b.webp)

**Merge dan penyelesaian**: Sebelum Pemohon mengklik **Accept**, bilah tahap menampilkan bahwa tugas masih menunggu penerimaan bisnis dan tombol merge/selesai tetap nonaktif bagi Penanggung Jawab Pengembangan. Setelah diterima, Penanggung Jawab Pengembangan memeriksa hasil pemeriksaan dan tinjauan kode, lalu menyelesaikan [Penerimaan dan merge](accept.md).

Jika ada PR baru yang ditautkan setelah penerimaan bisnis, Pemohon harus melakukan penerimaan ulang. Ketika Penanggung Jawab Pengembangan mengembalikan tugas untuk perubahan yang memengaruhi perilaku bisnis, centang **Require the requester to accept again**.

## Ketersediaan edisi

| Edisi | Model peran |
| --- | --- |
| Community | Satu penanggung jawab tugas menangani mulai, tanya jawab, penerimaan, dan merge |
| Professional / Enterprise | Mendukung pemisahan peran Pemohon dan Penanggung Jawab Pengembangan dengan serah terima bertahap |

Untuk mengatur alur kerja default, penanggung jawab pengembangan default, dan alur kerja kustom, lihat [Alur kerja](../project/workflows.md).
