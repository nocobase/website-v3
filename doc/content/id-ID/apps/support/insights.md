---
title: "Insights"
description: "Halaman Insights NocoSupport: laporan volume tiket, waktu respons dan penyelesaian, tingkat pemenuhan SLA, isu teratas yang dilaporkan beberapa tiket, serta tema yang dirangkum oleh ringkasan mingguan."
---

**Insights** merangkum kinerja tim dukungan Anda dan pertanyaan-pertanyaan dari pelanggan. Buka **Insights** di sidebar; halaman ini memiliki tiga tab: **Report**, **Top issues**, dan **Themes**. Secara default, hanya supervisor yang dapat membuka Insights.

## Report

Pilih **Period** (7, 30, atau 90 hari terakhir) dan **Granularity** (harian atau mingguan):

| Item | Deskripsi |
| --- | --- |
| **Open tickets** | Jumlah tiket yang belum selesai |
| **First response**, **Resolution time** | Nilai median untuk tiket yang dibuat pada periode tersebut; waktu penyelesaian tidak menghitung waktu jeda saat menunggu balasan pelanggan |
| **SLA met** | Persentase SLA yang terpenuhi pada periode tersebut, beserta jumlah tiket yang melampaui batas SLA |
| **Ticket volume** | Jumlah tiket yang dibuat, ditutup, dan dibuka kembali setiap hari atau setiap minggu |
| **Response and resolution times** | Tren perubahan median waktu respons pertama dan waktu penyelesaian |
| **When tickets come in** | Jumlah tiket yang dibuat pada setiap jam dalam seminggu; semakin gelap warnanya, semakin banyak tiketnya |
| **Breakdown** | Tiket yang dibuat pada periode tersebut, dipecah berdasarkan perusahaan, tingkat layanan, tag, saluran, prioritas, atau penanggung jawab, hingga 10 item |
| **Past SLA** | Tiket yang belum selesai dan telah melewati SLA, diurutkan dari yang paling awal jatuh tempo |

![Laporan Insights yang menampilkan angka utama, volume tiket, waktu respons dan penyelesaian, serta distribusi jam masuk tiket](https://static-docs.nocobase.com/v3/apps/support/insights.webp)

<span id="top-issues"></span>
## Top issues

Masalah di balik tiket-tiket yang dibuat pada periode tersebut: tiket yang tertaut ke tugas yang sama, serta tiket yang dikelompokkan oleh [Find the same problem](triage-and-grouping.md#find-the-same-problem). Daftar ini diurutkan berdasarkan jumlah tiket baru pada periode tersebut, dan setiap entri menampilkan jumlah tiket serta perusahaan yang terdampak, dan berapa banyak tiket yang belum selesai.

Masalah yang hanya dilaporkan oleh satu tiket tidak ditampilkan di sini.

<span id="themes"></span>
## Themes

**Weekly insights** berjalan seminggu sekali dan merangkum tiket pada minggu tersebut: perbandingan jumlah tiket dengan minggu sebelumnya, tema utama yang menjadi pusat pertanyaan tiket, serta pelanggan mana yang mengirimkan tiket lebih dari dua kali lipat dari biasanya. Fitur ini tidak berjalan pada minggu tanpa tiket baru.

Weekly insights adalah salah satu kapabilitas agen, sehingga memerlukan agen dan kapabilitas ini dalam keadaan aktif; lihat [Halaman Agent](agents.md#capabilities). Konten yang ditulis hanya dapat dilihat oleh tim Anda.
