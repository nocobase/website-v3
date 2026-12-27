---
title: Siklus hidup rekaman
metaDescription: Deklarasikan state machine rekaman, penjaga transisi, percabangan kondisional, pemicu waktu, alur anak paralel, dan isolasi versi di NocoBase.
---

**Siklus hidup rekaman** mengelola bagaimana rekaman bisnis—seperti pesanan, permintaan pembelian, tiket, dan kontrak—berpindah antar tahapan dan terkoordinasi lintas tim. Setiap status, transisi yang diizinkan, syarat penjaga, dan pemicu waktu dideklarasikan dalam kode aplikasi sehingga UI, tugas terjadwal, agen bisnis, dan API menegakkan aturan yang sama serta mencatat setiap langkah.

## Kemampuan inti

NocoBase menyertakan mesin siklus hidup rekaman tunggal di fondasi open source, ditambah koordinasi proses anak paralel mulai dari edisi Professional:

![Laci detail pesanan penjualan yang menampilkan riwayat transisi siklus hidup rekaman dari Draft melalui In approval dan Approved hingga Shipped, lengkap dengan pelaksana, stempel waktu, dan catatan pada setiap langkah](https://static-docs.nocobase.com/v3/manual/foundation/lifecycle-order-detail-v2.webp)

| Kemampuan | Fungsi yang disediakan |
| --- | --- |
| **State machine & penjaga konkurensi** | Mendeklarasikan tahapan, transisi yang valid, dan pemeriksaan awal (siapa yang berhak bertindak dan bidang apa yang wajib diisi). Aksi bersamaan pada rekaman yang sama hanya mengizinkan satu transisi yang valid |
| **Percabangan & efek pasca-commit** | Mengarahkan rekaman berdasarkan bidang seperti nominal atau kategori; memicu notifikasi atau sinkronisasi eksternal hanya setelah status tersimpan permanen, lengkap dengan percobaan ulang otomatis |
| **Pemicu waktu** | Mendeklarasikan aturan keterlambatan langsung di dalam definisi siklus hidup (misalnya, mengingatkan tim penjualan 7 hari setelah pengiriman dan mengeskalasi ke keuangan pada hari ke-30) tanpa skrip cron terpisah |
| **Definisi berversi & riwayat** | Memperbarui definisi tidak pernah mengganggu rekaman yang sedang berjalan—rekaman tersebut selesai dengan versi saat dimulai, dan setiap transisi tercatat |
| **Alur anak paralel (Pro+)** | Memecah tahapan kompleks menjadi siklus hidup anak yang independen (tinjauan hukum, pemeriksaan keuangan, pemenuhan pesanan), menyelesaikan proses induk sesuai kebijakan (semua, salah satu, atau ambang batas), serta menangani pembatalan kolaboratif dan pemulihan saat gangguan |

## Batasan dengan persetujuan dan jadwal

- **Siklus hidup rekaman**: State machine penuh dan alur anak paralel mulai dari pembuatan rekaman hingga selesai.
- **Persetujuan**: Langkah peninjauan oleh manusia pada suatu rekaman (berurutan, persetujuan bulat, salah satu, delegasi, CC); sebuah persetujuan dapat berperan sebagai satu tahapan di dalam siklus hidup.
- **Tugas terjadwal**: Tugas pemeliharaan batch atau sinkronisasi berulang (seperti rekonsiliasi harian); lihat [Tugas terjadwal](schedules.md).

## Minta Agen Coding Anda menambahkan siklus hidup rekaman

Siklus hidup tidak menggunakan layar admin yang kaku—agen coding Anda mendeklarasikannya dalam kode melalui Skills dan menampilkan indikator status, aksi yang tersedia, serta riwayat transisi langsung pada halaman detail bisnis Anda:

```prompt
Tambahkan siklus hidup untuk Pesanan Penjualan:
- Tahapan: Draft, Menunggu persetujuan, Disetujui, Dikirim, Dibayar, Selesai, serta pembatalan sebelum pengiriman.
- Pesanan di atas $100.000 memerlukan persetujuan terlebih dahulu. Jika belum dibayar 7 hari setelah pengiriman, ingatkan perwakilan penjualan setiap hari kerja pukul 09.00; pada hari ke-30, alihkan ke manajer keuangan.
- Tampilkan tahapan saat ini, aksi yang diizinkan, dan riwayat transisi lengkap di halaman detail pesanan.
```

Untuk alur anak paralel lintas departemen (Pro+), jelaskan cabang paralel dan aturan penyelesaiannya:

```prompt
Saat pesanan pembelian diajukan, jalankan alur anak paralel untuk tinjauan Hukum dan tinjauan Keuangan yang masing-masing dapat meminta revisi dan diajukan ulang secara independen.
Lanjutkan pesanan pembelian setelah keduanya berhasil; jika salah satunya gagal atau pesanan ditarik kembali, batalkan cabang yang tersisa lalu tampilkan grafik eksekusi dan progres cabang pada halaman detail.
```

## Dokumentasi terkait

- Tugas latar belakang dan antrean berulang: [Tugas terjadwal](schedules.md)
- Peringatan multi-kanal saat transisi: [Notifikasi](notifications.md)
- Referensi pengembang: [Develop › Business workflows](../../core/developing-apps/lifecycle.md) · [Lifecycle coordination](../../core/using-plugins/collaboration/lifecycle-coordination.md)
