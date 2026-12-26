---
title: "Opportunity follow-up"
description: "Agen Opportunity follow-up meninjau peluang dan menyarankan langkah selanjutnya. Agen ini juga memeriksa ketentuan dan menyarankan persetujuan yang perlu diajukan."
---

Agen Opportunity follow-up membaca seluruh informasi pada suatu peluang: field, perusahaan, kontak, tugas, komentar, persetujuan, email, dan pesan WhatsApp. Agen ini juga membaca [sinyal perusahaan](company-signals.md) dalam 30 hari terakhir. Setelah itu, agen menyarankan langkah selanjutnya tanpa pernah mengubah data secara sepihak. Saran muncul sebagai kartu di linimasa peluang dan menunggu di halaman [To decide](inbox.md) milik penanggung jawabnya.

![Kartu Opportunity follow-up yang menampilkan rekomendasi, ketentuan, dan langkah selanjutnya](https://static-docs.nocobase.com/v3/apps/crm/opportunity-detail.webp)

## Kapan agen berjalan

| Pemicu | Deskripsi |
| --- | --- |
| **An opportunity is opened** | Peluang baru dibuat, baik secara langsung maupun dari konversi prospek |
| **The daily check** | Peluang yang mandek, peluang dengan perkiraan tanggal closing yang sudah dekat atau terlewat, peluang yang dijeda dan sudah waktunya dilanjutkan, serta peluang yang perusahaannya memiliki berita baru |
| **A task is completed** | Sebuah tugas pada peluang telah diselesaikan |
| **Its approvals are decided** | Semua persetujuan yang diajukan bersamaan telah diputuskan |
| **The customer writes** | Email pelanggan tersinkronisasi ke linimasa peluang, atau 30 menit berlalu setelah pesan WhatsApp terakhir pelanggan |

Jumlah harinya mengikuti [Batas waktu](settings.md#time-limits). Peluang yang sudah menang atau kalah tidak akan ditindaklanjuti. Untuk memulai tindak lanjut secara manual, klik **Run Opportunity follow-up** di bagian atas halaman peluang. Untuk pengaturan sakelar dan aturan pemeriksaan harian, lihat [Mengelola agen](agents.md#automatic-triggers).

<span id="opportunity-card"></span>
## Kartu peluang

| Bagian | Isi |
| --- | --- |
| Rekomendasi | **Advance** ke tahap berikutnya, **Keep at it**, **Pause** (beserta tugas untuk melanjutkan), atau **Mark lost** (beserta alasannya) |
| Tingkat keyakinan | **Likely**, **Possible**, atau **Unlikely** |
| **Risks** | Faktor yang dapat membuat peluang gagal |
| **Terms** | Setiap syarat yang diminta pelanggan, ditandai sebagai **Within the standard**, **Approved**, **Awaiting approval**, **Rejected**, atau **Needs approval** |
| **Approvals to request** | Ketentuan di luar [standar persetujuan](approval-review.md#approval-standards); menerimanya akan langsung mengajukannya ke manajer penjualan |
| **Contacts and roles** | Pihak-pihak dari sisi pelanggan beserta perannya dalam pengambilan keputusan |
| **Suggested changes** | Nilai transaksi, mata uang, perkiraan tanggal closing, dan field lainnya |
| **Next step** | Tugas atau email, sama seperti pada [kartu prospek](lead-follow-up.md#lead-card) |

Jika profil perusahaan pada peluang belum lengkap (belum memiliki situs web, industri, ukuran, lokasi, atau ringkasan pengantar) dan belum pernah dicari dalam 90 hari terakhir, agen Opportunity follow-up akan menggunakan modelnya untuk mencari informasi perusahaan tersebut di web sebelum menindaklanjuti. Kartu akan menampilkan **Looked the company up on the web**, dan Anda dapat mencentang nilai yang ditemukan untuk dituliskan ke rekaman perusahaan. Untuk model yang mendukung pencarian web, lihat [Pencarian web](agents.md#web-search).

Selama masih ada ketentuan yang membutuhkan persetujuan atau sedang menunggu persetujuan, agen tidak akan memajukan peluang ke tahap Contract atau Won.

Untuk cara umum menangani kartu saran, lihat [Menangani saran](agents.md#handle-suggestions). **Accept and submit** mengajukan persetujuan yang tercantum. Jangan menjanjikan ketentuan tersebut kepada pelanggan sebelum disetujui.

## Menyesuaikan tindak lanjut

- Ubah batas waktu kapan peluang dianggap mandek dan kapan perkiraan tanggal closing perlu diperiksa di [Batas waktu](settings.md#time-limits).
- Tuliskan apa yang Anda jual, harganya, dan kapan persetujuan diperlukan di [panduan bisnis](agents.md#business-guidance).
- Metode kerjanya sendiri tersimpan dalam skill `opportunity-follow-up`, termasuk tahapan penjualan dan bukti yang dibutuhkan pada setiap tahap; lihat [Skill](agents.md#skills).
