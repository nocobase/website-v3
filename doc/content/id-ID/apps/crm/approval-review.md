---
title: "Approval review"
description: "Agen Approval review memeriksa permintaan persetujuan berdasarkan standar persetujuan serta menyusun rekomendasi dan draf komentar keputusan bagi pemberi persetujuan."
---

Saat seseorang mengajukan permintaan persetujuan, agen Approval review menganalisisnya berdasarkan standar persetujuan Anda lalu menulis rekomendasi bagi pemberi persetujuan. Hanya pemberi persetujuan yang menerima permintaan tersebut yang dapat melihatnya—bukan pemohon, dan bukan pula administrator yang tidak menjadi pemberi persetujuan. Rekomendasi ini juga menunggu di halaman [To decide](inbox.md) milik pemberi persetujuan.

![Permintaan persetujuan dengan kartu Approval review untuk pemberi persetujuan](https://static-docs.nocobase.com/v3/apps/crm/approval-detail.webp)

## Kapan agen berjalan

Agen berjalan secara otomatis saat permintaan persetujuan diajukan (pemicu **An approval is submitted**). Untuk menganalisisnya ulang, klik **Run Approval review** pada permintaan tersebut. Untuk pengaturan sakelarnya, lihat [Mengelola agen](agents.md#automatic-triggers).

## Kartu rekomendasi

| Bagian | Isi |
| --- | --- |
| Rekomendasi | **Approve**, **Approve on conditions**, **Reject**, atau **Ask for more** |
| **Why** | Alasan rekomendasi dalam beberapa kalimat |
| **Asked vs standard** | Perbandingan antara permintaan yang diajukan dengan standar, serta dampaknya terhadap nilai transaksi |
| **Conditions** | Syarat yang sebaiknya menyertai persetujuan |
| **Grounds** | Fakta-fakta yang mendasari rekomendasi |
| **Taken together** | Persetujuan lain pada peluang yang sama, ditinjau secara keseluruhan |
| **Earlier requests** | Permintaan serupa yang pernah diputuskan sebelumnya |
| **Risks** dan **To add** | Potensi risiko serta hal-hal yang belum lengkap dalam permintaan |
| **Decision comment** | Draf komentar yang disiapkan untuk keputusan Anda |

**Approve as advised** dan **Reject as advised** langsung mengeksekusi keputusan beserta draf komentarnya. Anda juga dapat mengambil keputusan sendiri di halaman permintaan. Untuk **Ignore**, **Adjust**, dan **Discuss**, lihat [Menangani saran](agents.md#handle-suggestions).

Jika permintaan diputuskan dari tempat lain atau ditarik kembali, rekomendasi akan ditandai tidak lagi berlaku. Untuk cara mengajukan dan memutuskan permintaan, lihat [Persetujuan](approvals.md).

<span id="approval-standards"></span>
## Standar persetujuan

Standar persetujuan tersimpan di dalam dua [skill](agents.md#skills), yaitu `approval-review` dan `opportunity-follow-up`. Agen Opportunity follow-up menggunakannya untuk menilai ketentuan mana yang memerlukan persetujuan. Skill bawaan memuat contoh standar berikut—sesuaikan dengan aturan perusahaan Anda:

| Ketentuan | Sesuai standar | Memerlukan persetujuan |
| --- | --- | --- |
| Diskon | Hingga 10% | Di atas 10% |
| Ketentuan pembayaran | Pelunasan dalam 30 hari | Selain itu |
| Ketentuan kontrak | Kontrak standar | Ketentuan nonstandar |
| Komitmen pengiriman | Tidak ada | Tanggal go-live yang dijanjikan atau fitur kustom |

Saat mengubahnya, pastikan Anda memperbarui kedua skill tersebut secara konsisten.
