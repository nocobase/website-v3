---
title: Analisis harian dan aturannya
description: Ketahui kapan analisis harian berjalan, kendalikan apa yang dilihat AI dengan skema aturan, sesuaikan dan tambahkan aturan, serta pilih skill yang digunakan.
---

Analisis harian mula-mula memakai aturan untuk memilih perubahan yang patut diperhatikan dari data, lalu AI memeriksa buktinya dan menilai apakah masing-masing layak ditindaklanjuti. Anda dapat menyesuaikan aturan agar hasilnya cocok dengan prioritas tim Anda.

![Halaman Aturan analisis, mencantumkan aturan dan tombolnya menurut jenis peluang](https://static-docs.nocobase.com/v3/apps/reach/en/analysis-rules.webp)

<span id="when-it-runs"></span>
## Kapan analisis berjalan

Secara default, analisis harian berjalan pukul 09:00 setiap hari dan memproses semua proyek secara bergiliran. Sebagian besar sumber data sudah menyelesaikan sinkronisasi hari itu sebelumnya. Anda dapat mengubah waktunya, menjalankannya sekarang, atau menjedanya di **Pengaturan › Proses otomatis**; lihat [Waktu proses otomatis](projects-network-schedules.md#automatic-run-times).

Analisis yang gagal dicoba lagi secara otomatis, hingga 3 kali. Jika percobaan ulang mungkin menimbulkan biaya ganda, NocoReach berhenti dan menyerahkan keputusan kepada administrator. Jika akhirnya tetap gagal, administrator diberi tahu.

Jika Anda memerlukan hasil segera, jalankan lagi dari [Wawasan](insights.md#run-the-analysis-again).

## Skema aturan

Skema adalah sekumpulan aturan beserta parameternya. Setiap proyek dapat memiliki hingga 5 skema dan memakai satu pada satu waktu: misalnya skema default untuk sehari-hari, dan skema yang lebih memperhatikan diskusi komunitas saat Anda meluncurkan produk baru.

Salin sebuah skema dan ubah, lalu klik **Gunakan skema**, dan skema itu berlaku mulai analisis berikutnya. Skema aslinya tidak berubah, dan Anda dapat beralih kembali kapan saja.

<span id="adjust-the-rules"></span>
## Sesuaikan aturan

Aturan dikelompokkan menurut [empat jenis peluang](opportunities.md#four-types-of-opportunity) dan **Situasi terkini**. Masing-masing dapat diaktifkan atau dinonaktifkan, dan **Edit parameter** mengubah ambang batasnya:

| Grup | Contoh aturan |
| --- | --- |
| **Sedang tren** | Topik makin banyak dibahas, video populer, pencarian meningkat, proyek GitHub baru |
| **Konten baru** | Dicari tetapi belum ada halaman, sering ditanyakan, pasar bahasa lain, dicari di situs tetapi belum ada halaman |
| **Celah dengan pesaing** | Pesaing punya tetapi Anda belum, AI merekomendasikan pesaing, daftar yang hanya memuat pesaing, peluncuran pesaing |
| **Optimasi konten** | Hampir di halaman pertama, banyak tayangan tetapi sedikit klik, peringkat turun, konten usang, masalah teknis halaman |
| **Situasi terkini** | Fakta yang ditampilkan langsung di sebelah kanan Wawasan, tanpa penilaian AI |

Jika sumber data yang diperlukan suatu aturan belum terhubung, aturan itu menunjukkan mana yang kurang.

Periode pengamatan sinyal menetapkan berapa hari paling lama sebuah perubahan dipantau, defaultnya 14.

Jika Anda belum yakin apa yang perlu diubah, klik **Minta AI menyesuaikan aturan** dan sampaikan keinginan Anda, misalnya “Kurangi laporan tentang halaman dengan trafik kecil.” AI melihat apa yang ditemukan setiap aturan belakangan ini dan mengusulkan perubahan, yang hanya berlaku setelah Anda konfirmasi.

## Aturan kustom

Untuk hal yang tidak dicakup aturan bawaan, klik **Tambah aturan** dan tulis nama, sumber data, kapan hal itu perlu diperhatikan, dan bukti apa yang diperlukan. Satu skema dapat memiliki hingga 20.

![Formulir untuk menambah aturan kustom](https://static-docs.nocobase.com/v3/apps/reach/en/custom-rule.webp)

Aturan kustom hanya menggunakan data yang sudah tersinkron. Hasilnya muncul di **Situasi terkini** dan tidak langsung membuat peluang.

<span id="skills-for-the-analysis"></span>
## Skill untuk analisis

Selain aturan, analisis harian dapat mencari peluang dengan metode dalam [skill](skills.md), misalnya menemukan topik dengan metode strategi konten, atau menemukan celah dengan metode perbandingan pesaing. Pilih hingga 5 skill per skema. Setiap skill mengusulkan hingga 3 peluang per hari, dan tidak menyertakan yang potensi pertumbuhannya tidak dapat dihitung.

Setiap skill menambah satu panggilan model per hari. Saat peluang yang ditemukan sebuah skill diserahkan ke agen, skill itu ikut disertakan.
