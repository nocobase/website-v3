---
title: Laporan pengujian
metaDescription: "Pelajari cara membaca laporan pengiriman kualitas dan bukti tiap dimensi, menerima hasil pengujian, mengelola tugas tindak lanjut hingga pengujian ulang, serta memantau tren kualitas."
---

Setelah setiap pengujian kualitas selesai, server Studio mengompilasi keluaran mentah alat secara langsung menjadi laporan pengiriman tingkat atas dan laporan rinci per dimensi, lalu otomatis mengelompokkan temuan berdasarkan akar masalah menjadi tugas tindak lanjut agar siklus dari verifikasi hingga perbaikan benar-benar tuntas.

## Kesimpulan laporan pengiriman

Buka eksekusi pengujian yang sudah selesai di **Quality › Testing issues** untuk membaca laporan pengiriman di bagian atas tugas. Pastikan cakupan pengujian, commit yang diuji, dan dimensi yang terlibat sudah tepat, lalu tinjau kesimpulan keseluruhan tiap dimensi:

![Tinjau laporan pengiriman lalu terima hasil pengujian atau minta perbaikan](https://static-docs.nocobase.com/studio-en-quality-report-20261111-normal-2x.webp)

| Kesimpulan dimensi | Arti |
| --- | --- |
| Passed | Seluruh pemeriksaan berjalan dan memenuhi kriteria kelulusannya |
| Issues found | Minimal satu pemeriksaan gagal memenuhi standarnya |
| Partially unverified | Tidak ditemukan kegagalan, tetapi sebagian pemeriksaan tidak dapat diselesaikan karena lingkungan, kumpulan data, atau keluaran alat tidak tersedia |
| Unverified | Tidak ada hasil pengujian yang dapat digunakan untuk dimensi ini |

Hasil yang tidak ada tidak pernah berarti tidak ada bug. Item berstatus **Unverified** maupun **Not applicable** tidak pernah dihitung sebagai lulus.

## Detail dimensi dan bukti

Klik dimensi mana pun pada laporan pengiriman untuk memeriksa laporan rincinya beserta lampiran bukti mentah:

| Dimensi | Isi laporan rinci |
| --- | --- |
| Fungsional | Hasil verifikasi tugas, hasil skenario inti, hasil pengujian otomatis, dan analisis akar masalah kegagalan (membedakan cakupan pengujian otomatis dari verifikasi langsung oleh Agen) |
| Izin | Temuan akses tidak sah, bukti permintaan/respons, pemeriksaan belum terverifikasi beserta alasannya, cakupan peran/identitas, serta perbandingan dengan eksekusi sebelumnya |
| Keamanan | Audit dependensi dan peringatan keamanan, temuan pemindaian rahasia, masalah dari tinjauan keamanan kode sumber, serta peringatan pemindaian pasif OWASP ZAP |
| Performa | Metrik pemuatan halaman, pengukuran latensi dan payload API, jumlah serta durasi kueri basis data, dan item yang melampaui anggaran performa |
| Kualitas kode | Jumlah total temuan dan rincian per kategori, ditambah masalah baru yang muncul serta yang terselesaikan dibandingkan commit baseline |
| Pengalaman pengguna | Jumlah halaman yang lulus, gagal, dan belum terverifikasi; buka halaman mana pun untuk melihat aturan yang dilanggar, nilai terukur, tangkapan layar beranotasi, dan saran perbaikan |

Laporan juga menyertakan rincian waktu yang menampilkan durasi tiap tahap, hambatan utama, dan rekomendasi berbasis bukti untuk mempercepat eksekusi berikutnya. Untuk pengujian Project dan pengujian Custom pada seluruh basis kode, tab **Scenarios** di laporan Fungsional menampilkan daftar skenario inti yang ditambahkan, diubah, atau dihapus pada eksekusi tersebut (atau daftar awal pada pengujian pertama).

![Periksa temuan rinci tiap dimensi beserta bukti pengujian mentah](https://static-docs.nocobase.com/studio-en-quality-dimension-20261111-normal-2x.webp)

Buka skenario atau titik pemeriksaan mana pun untuk melihat hasil masing-masing:

- **Passed**: Bukti terukur mengonfirmasi perilaku yang diharapkan.
- **Failed**: Perilaku yang teramati menyimpang dari ekspektasi, disertai deskripsi dan bukti reproduksi.
- **Unverified**: Ketiadaan lingkungan, akun uji, atau data prasyarat menghambat verifikasi.
- **Not applicable**: Di luar cakupan eksekusi ini; tidak dihitung sebagai lulus maupun gagal.

## Menerima hasil pengujian

Setelah Anda memastikan cakupan pengujian lengkap, bukti utama dapat diverifikasi, dan setiap temuan sudah tercatat pada tugas tindak lanjut, klik **Accept** pada tugas pengujian. Jika ada skenario penting atau bukti yang kurang, minta perbaikan dan jelaskan apa yang perlu ditambahkan.

Menerima tugas pengujian berarti Anda menyetujui temuan dari eksekusi pengujian tersebut—bukan berarti tugas tindak lanjut yang tertaut sudah selesai diperbaiki.

<span id="follow-ups"></span>

## Tugas tindak lanjut dan pengujian ulang

Temuan dikelompokkan berdasarkan akar masalah dan otomatis didaftarkan sebagai tugas tindak lanjut yang tertaut kembali ke pengujian serta dimensi asalnya, seluruhnya terhimpun di **Quality › Follow-ups**. Tugas tindak lanjut baru otomatis ditugaskan kepada penanggung jawab tugas pengujian agar dapat segera masuk ke alur kerja pengembangan dan tinjauan seperti biasa.

![Tugas tindak lanjut yang tertaut kembali ke pengujian dan dimensi sumbernya](https://static-docs.nocobase.com/studio-en-quality-follow-ups-20261111-normal-2x.webp)

| Jenis tindak lanjut | Hal yang dilacak |
| --- | --- |
| Defect | Kegagalan fungsional terkonfirmasi, akses tidak sah, risiko keamanan, atau pelanggaran aturan UX wajib, lengkap dengan bukti reproduksi |
| Question | Aturan bisnis atau perilaku yang diharapkan masih ambigu dan memerlukan keputusan manusia |
| Test data | Kekurangan akun, peran, atau data bisnis yang dibutuhkan agar pemeriksaan belum terverifikasi dapat dijalankan pada pengujian berikutnya |
| Code cleanup | Fungsi baru atau lama dengan kompleksitas tinggi, kode duplikat, kode tidak terpakai, dan dependensi sirkular |
| Performance | Halaman, endpoint, atau kueri SQL lambat yang melampaui anggaran, dikelompokkan berdasarkan penyebab yang sama |
| Dependencies | Paket rentan yang dikelompokkan per dependensi untuk ditingkatkan versinya atau diganti |

Jika sudah ada tugas tindak lanjut terbuka yang mencakup akar masalah yang sama, Studio akan menggunakan kembali tugas tersebut alih-alih membuat duplikat. Jika tim memutuskan suatu temuan tidak perlu diubah, batalkan tugas tindak lanjutnya dengan alasan yang jelas—laporan pengujian akan menampilkan item tersebut secara terpisah bersama catatan pembatalannya dan mengeluarkannya dari hitungan kegagalan.

Siklus perbaikan dan pengujian ulang:

1. Implementasikan, tinjau, dan merge perbaikan pada tugas tindak lanjut.
2. Jalankan pengujian Release, Project, atau Custom yang mencakup area terdampak.
3. Pastikan pada hasil eksekusi baru bahwa skenario atau temuan semula kini berstatus lulus.

Menutup atau membatalkan tugas tindak lanjut tidak pernah mengubah laporan pengujian historis; laporan terdahulu tetap menyimpan bukti terukur aslinya, sedangkan hasil perbaikan akan terlihat pada eksekusi pengujian berikutnya.

<span id="metrics"></span>

## Metrik dan tren

Buka **Quality › Metrics** lalu filter berdasarkan jenis pengujian untuk memantau perkembangan metrik inti di keenam dimensi sepanjang eksekusi terakhir. Klik metrik mana pun untuk menelusuri lebih dalam ke tugas pengujian, skenario, atau temuan tindak lanjut yang mendasarinya.

![Lihat metrik dan tren dimensi selama sepuluh eksekusi terakhir yang difilter berdasarkan jenis pengujian](https://static-docs.nocobase.com/studio-en-qualitymetrics-20261218-814c3d81ee.webp)
