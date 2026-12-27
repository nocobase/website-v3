---
title: "Kustomisasi"
description: "Hal yang dapat Anda sesuaikan di NocoSupport tanpa mengubah kode: layanan, tag, aturan penugasan, aturan tiket, konfirmasi penerimaan, latar belakang dan skill Agen, serta peran; dan dari mana memulai saat Anda perlu mengubah kode."
---

Banyak penyesuaian tidak memerlukan kode: Anda melakukannya melalui antarmuka, perubahannya disimpan di basis data, dan tetap dipertahankan sebagaimana adanya saat Anda melakukan upgrade. Periksa terlebih dahulu apakah pilihan berikut sudah memenuhi kebutuhan Anda.

## Menyesuaikan melalui antarmuka

| Yang ingin disesuaikan | Lokasi |
| --- | --- |
| Layanan yang Anda jual, jam kerja, dan target untuk setiap prioritas | **System settings › Service catalog**; lihat [Layanan dan SLA](services-and-sla.md) |
| Kategori tiket | **Tags**; lihat [Konfigurasi bisnis](settings.md#tags) |
| Kepada siapa tiket baru ditugaskan | **Assignment rules**; lihat [Konfigurasi bisnis](settings.md#assignment-rules) |
| Jangka waktu pembukaan kembali, pengingat, dan penutupan otomatis untuk tiket yang menunggu pelanggan | **System settings › Ticket rules**; lihat [Aturan tiket](ticket-rules.md) |
| Nama, logo, bahasa bawaan, dan tema | **System settings › Appearance** |
| Pemetaan tingkat dampak pelanggan ke prioritas | **Manage** pada kartu portal pelanggan di halaman Connections; lihat [Prioritas](tickets.md#priority) |
| Teks konfirmasi penerimaan | Pengaturan masing-masing saluran; lihat [Konfirmasi penerimaan](settings.md#acknowledgements) |
| Pengetahuan Agen tentang perusahaan, produk, dan kebijakan Anda | **Background** di halaman Agent; lihat [Halaman Agent](agents.md#basics) |
| Cara kerja Agen dan gaya bahasa balasannya | **System settings › AI › Skills**; lihat [Skill](agents.md#skills) |
| Kapabilitas mana yang aktif, serta level balasan otomatis | Kapabilitas di halaman Agent; lihat [Balasan otomatis](auto-reply.md) |
| Siapa yang dapat melakukan apa | **System settings › Roles & permissions**; lihat [Peran dan izin akses](roles-and-permissions.md) |
| Tiket mana yang dikirim ke grup tim Anda | **System settings › Ticket push**; lihat [Ticket push](ticket-push.md) |
| Konten Help center | **Knowledge** di bilah sisi; lihat [Basis pengetahuan](knowledge.md) |

Setelah mengubah suatu skill, periksa dampaknya dengan [evaluasi](evaluations.md).

## Mengubah kode

Ketika Anda memerlukan field, halaman, saluran, atau kapabilitas Agen yang baru, Anda perlu mengubah kode. Kami menyarankan menyerahkannya kepada agen coding di direktori NocoSupport; cukup nyatakan tujuan bisnisnya dengan jelas, misalnya:

- "Tambahkan field 'Versi terdampak' ke tiket yang dapat dipilih pelanggan saat mengirim tiket di portal, lalu tampilkan di halaman tiket dan daftar tiket."
- "Tambahkan saluran yang terhubung ke sistem live chat milik kami sendiri."
- "Tambahkan jumlah tiket yang ditangani setiap staf dukungan ke dalam wawasan mingguan."

Agen akan membaca konvensi di `AGENTS.md` dan `.agents/rules/`, menemukan apa yang perlu diubah, lalu menambahkan migrasi, izin akses, teks terjemahan, dan pengujian. Untuk struktur kode dan perintah umum, lihat [Ringkasan pengembangan](development.md).

Saat melakukan perubahan, perhatikan hal-hal berikut:

- **Teks**: seluruh teks antarmuka berada di `client/locales/`, dan seluruh 12 bahasa harus diisi.
- **Izin akses**: objek bisnis dan tindakan baru harus didaftarkan di editor peran, dengan izin bawaan yang sesuai untuk peran Agent dan Supervisor.
- **Agen**: teks yang ditulis untuk pelanggan mengikuti skill `customer-voice`; kapabilitas baru memerlukan skill, sakelar, dan set evaluasi tersendiri.
- **Data**: jika tabel bisnis baru akan memiliki data demo, pastikan proses pembersihan data demo juga mencakup tabel tersebut.

## Mempermudah upgrade di masa mendatang

Tempatkan kustomisasi di file baru sebisa mungkin, seminimal mungkin mengubah file berukuran besar milik upstream, dan jelaskan alasannya di setiap bagian yang Anda ubah. Langkah ini mengurangi konflik saat Anda menggabungkan versi baru NocoSupport; lihat [Upgrade](upgrading.md).
