---
title: Efisiensi pengiriman
metaDescription: "Pantau tugas selesai, waktu eksekusi Agen, waktu tunggu manusia, tingkat pengerjaan ulang, dan waktu tunggu antrean menurut proyek, runtime, atau anggota tim untuk menemukan hambatan pengiriman."
---

Dasbor efisiensi pengiriman mengukur waktu pengiriman menyeluruh dari awal tugas hingga penerimaan, sekaligus memisahkan waktu eksekusi aktual Agen dari waktu tunggu manusia—sehingga Anda dapat mendeteksi penumpukan antrean, tingginya pengerjaan ulang, atau antrean tinjauan yang menumpuk dengan cepat.

![Bandingkan jumlah tugas selesai harian dengan waktu eksekusi Agen, waktu tunggu manusia, dan total waktu siklus](https://static-docs.nocobase.com/studio-en-dashboard-20261220-f68d2cc9d2.webp)

## Filter cakupan

Buka **Insights › Delivery efficiency** dari bilah samping, lalu kombinasikan rentang waktu dengan filter berikut:

- **Rentang waktu**: Pilih **Today**, **Last 7 days**, **Last 30 days**, atau **Last 90 days**. Kartu ringkasan di bagian atas otomatis membandingkan angka dengan periode sebelumnya yang berdurasi sama.
- **Dimensi**: Filter berdasarkan **Project**, **Runtime**, atau **Person** untuk meninjau area produk, mesin eksekusi, atau anggota tim tertentu secara lebih rinci.

## Metrik efisiensi inti

### Kartu ringkasan atas

| Metrik | Definisi dan perhitungan |
| --- | --- |
| Tugas selesai (dengan porsi Agen) | Jumlah tugas yang diselesaikan selama periode tersebut dan tetap berstatus **Done** (setiap tugas dihitung satu kali berdasarkan waktu penyelesaian terakhirnya); porsi Agen adalah persentase tugas yang diselesaikan oleh Agen |
| Median waktu Agen | Median waktu eksekusi aktif Agen per tugas yang selesai; waktu tunggu antrean dan eksekusi yang dibatalkan tidak dihitung, serta eksekusi paralel yang tumpang tindih hanya dihitung satu kali. Kartu yang sama juga menampilkan **Median waiting for people** (waktu kumulatif saat tugas berada di status **Blocked** dan **In Review**) serta **Median cycle time** (waktu sejak pertama kali masuk **In Progress** hingga selesai; tugas yang langsung selesai tanpa pernah dimulai tidak dihitung) |
| Rata-rata eksekusi per tugas | Rata-rata total eksekusi sepanjang siklus hidup untuk tugas yang diselesaikan Agen pada periode tersebut (tidak termasuk eksekusi yang dibatalkan), dengan rincian terpisah untuk **Lead Agent runs** |
| Tingkat keberhasilan eksekusi (dengan tingkat pengerjaan ulang) | Dari seluruh eksekusi yang masuk antrean pada periode tersebut, jumlah eksekusi berhasil dibagi jumlah eksekusi berhasil ditambah gagal. **Rework rate** adalah persentase tugas selesai oleh Agen pada periode tersebut yang pernah kembali dari **In Review** ke **In Progress** atau dibuka ulang setelah selesai (perpindahan dari **In Review** ke **Blocked** tidak dihitung sebagai pengerjaan ulang) |

### Grafik tren dan tabel rincian

- **Tugas dan waktu**: Diagram batang menunjukkan jumlah tugas selesai per hari; garis tren melacak median waktu Agen, waktu tunggu manusia, dan total waktu siklus.
- **Eksekusi per tugas**: Diagram batang menunjukkan tugas harian yang diselesaikan Agen; garis tren melacak median harian eksekusi per tugas (sementara kartu ringkasan atas menampilkan nilai rata-rata).
- **Waktu tunggu antrean**: Mengukur lama waktu tunggu eksekusi sejak masuk antrean hingga mulai berjalan. P50 berarti separuh dari semua eksekusi dimulai dalam rentang waktu tersebut; P90 berarti 90% dimulai dalam rentang waktu tersebut.
- **Tabel rincian**: Beralih antara **By project**, **By runtime**, dan **By period** di bawah grafik. Kolom **Runs** pada tabel rincian menghitung semua eksekusi yang masuk antrean selama periode tersebut, termasuk eksekusi Lead Agent dan eksekusi pada tugas yang belum selesai.

## Mendiagnosis hambatan pengiriman

Gunakan pola berikut untuk menemukan penyebab melambatnya pengiriman:

- **Waktu siklus naik sementara waktu Agen tetap stabil**: Periksa apakah **Median waiting for people** meningkat. Jika ya, cek aktivitas tugas untuk menemukan pertanyaan pemblokir yang belum dijawab atau hasil pengiriman yang menumpuk di **In Review**.
- **Waktu tunggu antrean meningkat**: Ubah tampilan rincian ke **By runtime** untuk menemukan mesin yang penuh, lalu periksa alasan tunggu di [Antrean agen](../use/my-tasks.md#agent-queue). Pastikan apakah runner kehabisan slot konkurensi atau sedang menjeda pengambilan pekerjaan baru karena [proteksi beban berlebih](../configure/runtimes.md).
- **Waktu Agen dan tingkat pengerjaan ulang sama-sama naik**: Bandingkan umpan balik pengembalian dengan transkrip eksekusi di [Memantau progres](../use/follow-progress.md) untuk mengenali titik kegagalan yang berulang, lalu perjelas kriteria penerimaan kebutuhan atau simpan konvensi tim di [Skills](../project/skills.md) proyek.
