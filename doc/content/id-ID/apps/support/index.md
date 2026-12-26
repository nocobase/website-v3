---
title: "Apa itu NocoSupport?"
description: "NocoSupport adalah sistem tiket dukungan pelanggan open source yang dibangun di atas NocoBase 3 untuk perusahaan yang melayani pelanggan bisnis. Tiket masuk dari email, portal pelanggan, formulir web, API, dan aplikasi chat yang sudah digunakan pelanggan Anda. Agen memilah, menyelidiki, dan menyusun draf balasan, sementara tim Anda memutuskan apa yang dikirim."
---

<figure class="crm-banner support-banner">
<div class="cb-text">
<img src="https://static-docs.nocobase.com/v3/apps/support/nocosupport-logo.svg" alt="NocoSupport" width="167" height="22">
<p><span>Sistem tiket dukungan pelanggan</span><span><b>untuk manusia dan agen</b></span></p>
</div>
<img class="cb-art" src="https://static-docs.nocobase.com/v3/apps/support/nocosupport-banner.svg" alt="" width="640" height="340">
</figure>

NocoSupport adalah **sistem tiket dukungan pelanggan open source** yang dibangun di atas NocoBase 3 untuk perusahaan yang melayani pelanggan bisnis. Tiket masuk dari email, portal pelanggan, formulir web, sistem milik pelanggan Anda sendiri, serta aplikasi chat yang sudah mereka gunakan. Tenggat setiap tiket mengikuti layanan yang dibeli pelanggan, dan balasan dikirim kembali melalui saluran asal tiket tersebut.

## Bagaimana Agen dan tim Anda berbagi pekerjaan

| Agen | Tim Anda |
| --- | --- |
| Menambahkan tag dan menetapkan prioritas saat tiket baru masuk, serta menemukan tiket dari 30 hari terakhir yang melaporkan masalah yang sama | Mengubahnya jika diperlukan, atau menandai tiket sebagai bukan masalah yang sama |
| Memeriksa tiket terbaru dari perusahaan yang sama, tiket serupa, basis pengetahuan, tugas terkait, dan repositori GitHub yang Anda izinkan, lalu menulis catatan investigasi lengkap dengan sumber rujukannya | Membaca temuan dan memutuskan tindakan selanjutnya |
| Menulis dua kalimat mengenai apa yang diinginkan pelanggan, siapa yang sedang ditunggu tiket ini, dan langkah berikutnya yang perlu dilakukan | Menjalankan langkah berikutnya |
| Menyusun draf balasan berdasarkan basis pengetahuan, catatan internal, dan temuan investigasi, sekaligus menyebutkan sumber yang digunakan | Mengirimnya langsung, menyunting lalu mengirim, atau menolaknya |
| Menjawab pertanyaan yang sudah tersedia di basis pengetahuan, dan meneruskan sisanya ke tim Anda | Menjalankannya dalam uji coba terlebih dahulu, lalu mengaktifkan pengiriman langsung setelah memenuhi standar |
| Menerjemahkan pesan pelanggan ke bahasa Anda, serta balasan Anda ke bahasa pelanggan | Memeriksa terjemahan sebelum mengirim |
| Merangkum pertanyaan pelanggan setiap minggu, dan mencatat pertanyaan yang belum dapat dijawab | Melengkapi basis pengetahuan |

Agen hanya membaca data yang Anda izinkan. Tidak ada pesan untuk pelanggan yang dikirim sebelum anggota tim mengklik kirim, kecuali balasan otomatis setelah fitur tersebut diaktifkan karena telah memenuhi standar.

## Cakupan NocoSupport

- **Tiket**: [tiket dan status](tickets.md), [menangani tiket](ticket-page.md), [SLA](services-and-sla.md) yang mengikuti masing-masing layanan, dan penugasan otomatis.
- **Pelanggan**: [perusahaan dan kontak](customers.md), layanan yang mereka beli, serta [portal pelanggan](customer-portal.md) tempat pelanggan mengirim dan memantau tiket mereka.
- **Kolaborasi**: [tugas](tasks-and-approvals.md), [persetujuan](approvals.md), [memantau isu di GitHub, Linear, Jira, dan NocoBase Studio](tasks-and-approvals.md#follow-external-issues), serta [Inbox](inbox.md).
- **Pengetahuan**: [basis pengetahuan](knowledge.md), [celah pengetahuan](knowledge-gaps.md), dan [Insights](insights.md).
- **AI dan Agen**: [halaman Agen](agents.md), yang mencakup [pemilahan dan tiket serupa](triage-and-grouping.md), [investigasi tiket](investigation.md), [ringkasan dan draf balasan](summary-and-drafts.md), [balasan otomatis](auto-reply.md), [asisten tiket](ticket-assistant.md), [terjemahan](translation.md), dan [evaluasi](evaluations.md).
- **Saluran**: [email](mail.md), [formulir web](web-form.md), [Slack, Discord, Teams, Lark / Feishu, WhatsApp, dan layanan pelanggan WeChat](chat-platforms.md), [akses API](api.md), serta [Ticket push](ticket-push.md) yang mengirim notifikasi tiket baru dan tiket melewati tenggat ke grup chat tim Anda. Untuk gambaran umum, lihat [Saluran dan penautan grup](channels.md).
- **Administrasi**: [peran dan izin](roles-and-permissions.md), [konfigurasi bisnis](settings.md), [aturan tiket](ticket-rules.md), dan [data demo](demo-data.md).

Di halaman mana pun, tekan ⌘K (Ctrl+K di Windows) untuk mencari tiket, tugas, persetujuan, perusahaan, dan kontak berdasarkan nomor, judul, atau nama.

NocoSupport berjalan di server Anda sendiri, menggunakan model AI pilihan Anda, dan antarmukanya mendukung 12 bahasa. Karena merupakan aplikasi NocoBase, Anda dapat memodifikasinya di [Studio](../../studio/index.md) atau dengan agen coding, sama seperti aplikasi NocoBase lainnya. Lihat [Ringkasan pengembangan](development.md).

## Coba secara online

[Demo online](https://solutions.nocobase.com/support/) menjalankan NocoSupport dengan data demo. Anda akan otomatis masuk saat halaman dibuka; datanya bersifat hanya-baca dan direset setiap hari.

Untuk menerapkan NocoSupport milik Anda sendiri, lihat [Mulai cepat](get-started.md).
