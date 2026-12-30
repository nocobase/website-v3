---
title: "Ringkasan dan laporan"
description: "Lihat apa yang memerlukan perhatian di halaman Overview NocoCRM, serta pantau pipeline, performa, dan proyeksi penjualan di Reports."
---

<span id="overview"></span>
## Ringkasan

**Overview** adalah halaman pertama yang Anda lihat. Di sini terdapat kotak untuk mengajukan pertanyaan kepada [Sales Expert](assistant.md), lengkap dengan hingga tiga saran pertanyaan yang disusun dari data Anda, serta daftar **Recent conversations** Anda bersamanya.

![Halaman Overview dengan kotak pertanyaan, Recent conversations, dan Needs attention](https://static-docs.nocobase.com/v3/apps/crm/overview.webp)

Bagian **Needs attention** menghitung hal-hal yang tertinggal di antara data yang dapat Anda lihat:

| Kartu | Yang dihitung |
| --- | --- |
| **New leads** | Prospek baru yang belum ditindaklanjuti oleh siapa pun |
| **Lead pool** | Prospek tanpa penanggung jawab yang dapat di-[klaim](leads.md#the-lead-pool) oleh siapa saja |
| **Stalled leads** | Prospek tanpa kontak melebihi batas mandek dan tidak memiliki rencana tindak lanjut |
| **Quiet companies** | Perusahaan yang tidak dihubungi melebihi batas ketidakaktifan |
| **Stalled opportunities** | Peluang tanpa kontak melebihi batas mandek dan tidak memiliki rencana tindak lanjut |
| **Closing soon** / **Past close date** | Peluang yang perkiraan tanggal closing-nya sudah dekat atau telah terlewat |
| **No contacts** | Perusahaan yang sama sekali belum memiliki kontak |
| **No contact details** | Kontak yang tidak memiliki nomor telepon maupun alamat email |
| **To submit** | Draf persetujuan Anda dan permintaan yang ditarik kembali |

Klik salah satu kartu untuk membuka daftar datanya. Anda dapat mengubah batas jumlah hari di [Batas waktu](settings.md#time-limits).

<span id="reports"></span>
## Laporan

**Reports** merangkum berbagai angka utama, baik untuk data milik Anda sendiri (**Mine**) maupun seluruh tim (**All**).

![Halaman Reports yang menampilkan angka utama, performa penjualan, dan corong peluang](https://static-docs.nocobase.com/v3/apps/crm/reports.webp)

| Bagian | Isi |
| --- | --- |
| **Key figures** | **Open pipeline**, **Weighted pipeline** (nilai transaksi dikalikan probabilitas menang tiap tahapan), **Won this month**, **New leads this month** |
| **Sales performance** | **Lead conversion rate**, **Win rate**, **Customers**, **Opportunity funnel** |
| **Revenue and forecast** | Peluang yang dimenangkan selama enam bulan terakhir; proyeksi bulan atau kuartal ini (**Won**, **Commit**, **Weighted**, **Best case**); tren kemenangan dan kekalahan |
| **This month** | Data yang dikonversi, diselesaikan, berhenti berlangganan (churn), disetujui, dan ditolak bulan ini |
| **Losses and pace** | Kekalahan selama 90 hari terakhir, peluang yang dijeda, siklus penjualan, dan rata-rata durasi peluang di setiap tahapan |
| **Lead sources** | Performa dari masing-masing sumber prospek |
| **Team** | Nilai pipeline, kemenangan, prospek baru, data yang mandek, dan tugas terlambat dari tiap tenaga penjualan, serta aktivitas tim selama empat minggu terakhir |

Setiap angka dapat diklik untuk membuka daftar data di baliknya. Tombol **Analyze sales and make a report** memulai percakapan baru untuk meminta analisis tertulis atas angka-angka tersebut dari Sales Expert.
