---
title: "Peluang"
description: "Pantau peluang di setiap tahapannya di NocoCRM, lengkap dengan nilai transaksi, perkiraan tanggal closing, kontak beserta perannya, serta tandai sebagai menang, kalah, atau dijeda."
---

Peluang adalah kesempatan penjualan yang telah terkonfirmasi: perusahaan memiliki kebutuhan yang jelas dan sedang berdiskusi dengan Anda mengenai transaksi tertentu. Gerakkan peluang melewati setiap tahapan hingga menang atau kalah. Anda dapat membuat peluang secara langsung, atau saat [mengonversi prospek](leads.md#convert-a-lead).

![Papan peluang dengan satu kolom untuk setiap tahapan](https://static-docs.nocobase.com/v3/apps/crm/opportunities.webp)

## Tahapan

Setiap tahapan memiliki probabilitas menang yang digunakan untuk menghitung pipeline tertimbang di [Reports](overview-and-reports.md#reports).

| Tahap | Probabilitas menang | Peluang berada pada tahap ini ketika |
| --- | --- | --- |
| **Initial contact** | 10% | Sudah ada kontak, dan mereka menunjukkan ketertarikan awal. |
| **Qualification** | 25% | Pelanggan telah menyampaikan apa yang mereka inginkan, skalanya, serta jenis deployment atau edisi yang dibutuhkan. |
| **Validation** | 45% | Demo, proof of concept, atau uji coba sudah dilakukan, dan umpan balik sudah diterima. |
| **Proposal** | 60% | Penawaran harga resmi telah dikirimkan. |
| **Negotiation** | 75% | Harga, pembayaran, lisensi, atau ketentuan kontrak sedang dinegosiasikan. |
| **Contract** | 90% | Ketentuan telah disepakati, ketentuan nonstandar telah disetujui, dan kontrak sedang berada di pihak pelanggan untuk ditandatangani. |
| **Won** | 100% | Kontrak yang telah ditandatangani sudah diterima kembali. |
| **Lost** | 0% | Peluang kalah. |
| **Paused** | 0% | Peluang ditunda untuk sementara waktu. |

Agen [Opportunity follow-up](opportunity-follow-up.md#opportunity-card) menyarankan tahapan berdasarkan kondisi-kondisi ini. Selama masih ada ketentuan yang memerlukan persetujuan, Agen tidak akan menyarankan tahap Contract atau Won.

Menandai peluang sebagai kalah memerlukan alasan kekalahan; menjedanya memerlukan alasan penundaan, dan Anda dapat menambahkan perkiraan tanggal kelanjutan. Memenangkan peluang secara otomatis mengubah status perusahaannya menjadi **Customer**.

## Kontak dan perannya

Kontak pada suatu peluang berasal dari perusahaan pemilik peluang tersebut. Setiap kontak ditandai dengan perannya dalam pengambilan keputusan: Decision maker, Champion, Evaluator, Influencer, End user, Blocker, atau Other.

![Halaman detail peluang dengan kartu tindak lanjut, tab, dan rincian](https://static-docs.nocobase.com/v3/apps/crm/opportunity-detail.webp)

## Persetujuan

Saat pelanggan meminta diskon, syarat pembayaran, atau ketentuan lain di luar standar Anda, ajukan persetujuan melalui tab **Approvals** pada peluang tersebut; lihat [Persetujuan](approvals.md).

## Pengingat tanggal closing

Peluang yang perkiraan tanggal closing-nya sudah dekat atau terlewat akan tampil di [Overview](overview-and-reports.md#overview), dan pemindaian harian akan menindaklanjutinya. Jumlah hari yang dianggap mendekati diatur di [Batas waktu](settings.md#time-limits) (default 7 hari).
