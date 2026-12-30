---
title: Memantau progres
metaDescription: "Pahami status tugas, periksa detail tugas, riwayat eksekusi, dan spesifikasi aktif, tambahkan kebutuhan lewat komentar, serta tangani pemblokir, kegagalan eksekusi, dan serah terima."
---

Begitu tugas mulai berjalan, halaman detailnya menampilkan Agen mana yang sedang bekerja di runtime mana, rencana langkah Lead Agent berikutnya, dan di bagian mana masukan Anda dibutuhkan. Anda dapat mengklarifikasi aturan, menjawab pertanyaan yang memblokir, atau turun tangan saat eksekusi gagal. Jika hasil pengiriman sudah siap, lanjutkan ke [Penerimaan dan merge](accept.md).

## Status tugas

Studio menggunakan enam status tugas tetap yang tidak dapat ditambah, dihapus, atau diubah namanya oleh proyek:

<div class="states" aria-label="Backlog ke In Progress, bolak-balik antara In Progress dan In Review, lalu Done"><span class="st-pill"><span class="si backlog"></span>Backlog</span><span class="arrow">→</span><span class="st-pill"><span class="si progress"></span>In Progress</span><span class="arrow">⇄</span><span class="st-pill"><span class="si review"></span>In Review</span><span class="arrow">→</span><span class="st-pill"><span class="si done"></span>Done</span></div>
<div class="states" aria-label="Bolak-balik antara In Progress dan Blocked; tugas belum selesai dapat diubah ke Canceled"><span class="st-pill"><span class="si progress"></span>In Progress</span><span class="arrow">⇄</span><span class="st-pill"><span class="si blocked"></span>Blocked</span><span class="arrow">·</span><span>Tugas belum selesai</span><span class="arrow">→</span><span class="st-pill"><span class="si cancel"></span>Canceled</span></div>

| Status | Arti |
| --- | --- |
| Backlog | Belum dimulai; tidak dijalankan secara otomatis |
| In Progress | Tim agen sedang aktif mengerjakan tugas |
| Blocked | Menunggu informasi, keputusan bisnis, atau kondisi eksternal |
| In Review | Pengiriman sudah diajukan dan menunggu penerimaan penanggung jawab |
| Done | Sudah diterima, atau semua PR tertaut telah di-merge |
| Canceled | Tidak lagi dilanjutkan |

Anggota dengan izin edit tugas dapat mengubah status secara manual. Lead Agent hanya memindahkan tugas di antara **In Progress**, **Blocked**, dan **In Review**, sedangkan Agen Pelaksana tidak pernah mengubah status tugas. Tugas di **Backlog** harus dimulai secara eksplisit sebelum Lead Agent mengambilnya—menyebut Agen dengan `@` di komentar tidak akan melewati langkah memulai tugas. Setelah tugas berstatus **Done** atau **Canceled**, penanggung jawab tetap dapat [membukanya kembali](accept.md#reopen) melalui komentar.

## Detail tugas

![Ringkasan tugas menampilkan siapa yang sedang bekerja saat ini dan langkah berikutnya](https://static-docs.nocobase.com/v3/studio/task-detail-en-20261225.webp)

| Bagian | Informasi yang ditampilkan |
| --- | --- |
| Now | Status eksekusi langsung: Agen aktif, runtime, atau alasan menunggu saat ini |
| Next | Langkah berikutnya yang dijadwalkan oleh Lead Agent |
| Needs you | Pertanyaan, konfirmasi, kegagalan eksekusi, atau permintaan penerimaan beserta tombol tindakannya |
| Delivery report | Cakupan perubahan, hasil verifikasi, dan kriteria penerimaan |
| Properties | Penanggung jawab, pelaksana, prioritas, label, alur kerja, dan tanggal |

**Description** mencatat kebutuhan tugas, **Code & previews** mengelompokkan PR tertaut, hasil pemeriksaan, dan tautan pratinjau, sementara **Activity** secara default menampilkan percakapan (alihkan ke **All** untuk melihat seluruh kejadian sistem). Jika tugas memiliki subtugas, Anda dapat memantau status tiap subtugas langsung di halaman detail. Untuk progres tingkat proyek secara menyeluruh, lihat [Mengelola proyek](../project/settings.md#project-overview).

## Riwayat eksekusi

Buka tab **Runs** untuk memeriksa setiap eksekusi Agen—status, durasi, dan transkrip—beserta ringkasan pemakaian token dan estimasi biaya per model di bagian atas:

![Memeriksa Agen, status, durasi, dan transkrip eksekusi pada setiap run](https://static-docs.nocobase.com/v3/studio/task-runs-en-20261225.webp)

Saat kebutuhan berkembang selama diskusi, Lead Agent menghimpun aturan terbaru yang telah dikonfirmasi ke dalam **Current spec**, yang dapat Anda periksa di tab **Runs** dan jadikan acuan saat penerimaan.

| Tindakan | Kegunaan |
| --- | --- |
| View transcript | Membaca langkah eksekusi dan keluaran secara rinci |
| View full prompt | Memeriksa konteks lengkap yang dikirimkan ke Agen |
| Stop | Meminta eksekusi aktif berhenti (perubahan kode yang sudah terjadi tidak otomatis dikembalikan) |
| Retry | Menjalankan eksekusi baru yang otomatis tertaut dari catatan sebelumnya |

Ketika percobaan ulang otomatis terjadi, buka catatan eksekusi untuk melihat durasi, hasil, dan penyebab kegagalan tiap percobaan; total durasi mencakup seluruh percobaan. Untuk pengeluaran dan konsumsi model tingkat tim, lihat [Penggunaan](../project/usage.md).

## Komentar dan catatan

- **Comment**: Menambahkan kebutuhan, membalas pertanyaan, atau menyebut `@` Agen tertentu. Komentar akan membangunkan Agen yang disebut serta pelaksana tugas.
- **Note**: Meninggalkan konteks internal tim tanpa membangunkan Agen mana pun.
- **Reply**: Melanjutkan diskusi berutas di bawah komentar tertentu agar konteksnya tetap terjaga.
- **Ask Agent**: Mengklik **Ask Agent** di pojok kanan atas membuka sesi privat yang sudah memuat konteks tugas saat ini—praktis untuk menyelidiki pemblokir atau dampak perubahan secara mandiri. Kirimkan kesimpulannya kembali sebagai komentar tugas jika tim perlu mengetahuinya.

```prompt
Setelah pemasok ditangguhkan, pesanan yang sudah ada harus tetap dapat dilihat dan tetap memungkinkan penerimaan barang. Blokir hanya pembuatan pesanan baru. Mohon disesuaikan.
```

Perubahan kebutuhan memengaruhi perencanaan dan implementasi di tahap selanjutnya. Jika Anda hanya ingin mendiskusikan opsi tanpa mengubah kode terlebih dahulu, nyatakan hal tersebut secara jelas di komentar Anda.

<span id="answer-blocking-questions"></span>

## Menjawab pertanyaan yang memblokir

Ketika Agen memerlukan keputusan bisnis atau dependensi eksternal, tugas akan muncul di **My Tasks › Waiting for you** bersama kartu **Needs you** yang mencantumkan pertanyaan spesifiknya:

1. Baca kartu **Needs you**; klik **View latest Lead Agent note** jika Anda memerlukan latar belakang lebih lanjut.
2. Klik **Reply** lalu berikan keputusan bisnis atau konteks yang kurang di utas tersebut.
3. Begitu terkirim, Lead Agent otomatis melanjutkan pengembangan berdasarkan jawaban Anda.

![Tugas yang terblokir mencantumkan dengan jelas pertanyaan bisnis yang menunggu balasan penanggung jawab](https://static-docs.nocobase.com/studio-en-req-blocked-20261111-normal-2x.webp)

```prompt
Semua pesanan dari pemasok tingkatan C memerlukan persetujuan manajer pengadaan berapa pun nilainya. Pemasok lainnya tetap mengikuti ambang nominal yang berlaku.
```

Jika Anda ragu memilih opsi yang mana, minta Agen memaparkan alternatif beserta kelebihan dan kekurangannya terlebih dahulu.

> [!WARNING] Jangan pernah menempelkan rahasia atau kredensial di kolom komentar
> Ketika tugas membutuhkan kunci API, kata sandi basis data, atau nilai sensitif lainnya, berikan melalui **Agent run variables** proyek atau konfigurasi lingkungan—jangan pernah di komentar atau catatan. Lihat [Mengelola proyek](../project/settings.md).

<span id="run-failures"></span>

## Menangani kegagalan eksekusi

**Kegagalan eksekusi**: Buka **Runs** untuk memeriksa penyebab kegagalan spesifiknya (seperti gangguan jaringan sementara, kuota model habis, atau runtime offline). Setelah percobaan ulang otomatis habis, kartu keputusan di bagian atas menyediakan opsi untuk mencoba ulang, menugaskan ulang, atau menghentikan percobaan ulang. Pulihkan dependensi eksternal atau runtime terlebih dahulu sebelum mencoba ulang; bila memungkinkan, Lead Agent juga berupaya menugaskan ulang langkah yang gagal ke Agen lain yang sesuai.

**Batas eksekusi pemicu komentar**: Secara default, setiap tugas mengizinkan hingga 20 eksekusi Agen yang dipicu komentar dalam 24 jam (administrator dapat menyesuaikannya di [Agen](../configure/agents.md)). Saat batas tercapai, Studio menjeda pemicu otomatis dan memberi tahu penanggung jawab. Periksa apakah Agen terjebak dalam pengulangan perbaikan yang sama; saat siap melanjutkan, teruskan dari halaman tugas atau kirimkan instruksi baru yang lebih konkret.

## Serah terima dan menghentikan eksekusi

**Serah terima kepemilikan**: Saat kepemilikan tugas dialihkan kepada Anda, eksekusi Agen otomatis terjeda hingga Anda merespons:

- **Accept**: Menjadi penanggung jawab saat ini dan melanjutkan penanganan pertanyaan maupun penerimaan.
- **Decline**: Mengembalikan tugas ke penanggung jawab sebelumnya (jika akun tersebut dinonaktifkan, kepemilikan tetap berada pada Anda dan tugas tetap terjeda).

**Permintaan runtime pribadi**: Jika rekan tim lain memicu pekerjaan pada tugas Anda yang membutuhkan runtime pribadi Anda, Studio akan meminta konfirmasi Anda terlebih dahulu. Eksekusi baru berjalan di mesin Anda jika Anda menerimanya; menolaknya akan membatalkan eksekusi tersebut. Lihat [Runtime](../configure/runtimes.md) untuk visibilitas dan cakupan runtime pribadi.

**Menghentikan eksekusi aktif**: Mengklik **Stop** di tab **Runs** akan menginterupsi eksekusi yang sedang berjalan. Tinjau pekerjaan yang sudah selesai serta perubahan parsial terlebih dahulu, lalu kirim komentar untuk memberi tahu Agen bagaimana langkah selanjutnya.
