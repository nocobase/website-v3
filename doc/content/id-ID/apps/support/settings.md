---
title: "Konfigurasi bisnis"
description: "Menyiapkan NocoSupport di System settings, termasuk tag, aturan penugasan, konfirmasi penerimaan untuk tiket baru, dan aturan lampiran, serta menemukan lokasi pengaturan lainnya."
---

Buka **System settings** melalui ikon roda gigi di sebelah avatar Anda di kanan atas. Secara bawaan, supervisor dapat mengubah pengaturan yang dimiliki NocoSupport sendiri:

| Halaman | Isinya |
| --- | --- |
| **Service catalog** | Jam kerja setiap layanan dan targetnya untuk setiap prioritas; lihat [Layanan dan SLA](services-and-sla.md) |
| **Tags** | Kategori tiket; lihat di bawah |
| **Assignment rules** | Kepada siapa tiket baru ditugaskan secara otomatis; lihat di bawah |
| **Ticket rules** | Kapan tiket yang menunggu pelanggan ditutup, dan berapa lama tiket yang sudah selesai dapat dibuka kembali; lihat [Aturan tiket](ticket-rules.md) |
| **Connections** | Portal pelanggan, email, formulir web, platform chat, akses API, serta platform yang digunakan untuk tugas dan sumber bacaan Agen; lihat [Saluran dan penautan grup](channels.md) |
| **Ticket push** | Mengirim tiket baru dan tiket lewat tenggat ke grup tim Anda; lihat [Ticket push](ticket-push.md) |

<span id="tags"></span>
## Tag

Tag mengategorikan tiket sekaligus menyatakan jenis permintaan, seperti "Bug", "Question", atau "Account issue". Setiap tag memiliki **Name**, **Color**, dan **Description**; tag dapat dinonaktifkan, dan Anda dapat menyeret tag untuk mengubah urutannya. Daftar tag menampilkan jumlah tiket yang menggunakan masing-masing tag.

[Pemilahan tiket](triage-and-grouping.md#ticket-triage) hanya memilih dari tag yang sudah ada dan aktif, sehingga semakin jelas nama dan deskripsi tag Anda, semakin baik hasil pemilahannya. Tag juga digunakan untuk menyaring daftar tiket, sebagai kondisi dalam aturan penugasan, serta untuk rincian di Insights.

<span id="assignment-rules"></span>
## Aturan penugasan

Ketika tiket baru belum memiliki penanggung jawab, tiket tersebut ditugaskan secara otomatis berdasarkan aturan penugasan. Aturan ini hanya berlaku untuk tiket yang dibuat tanpa penanggung jawab, termasuk tiket yang dikirim melalui portal pelanggan.

Setiap aturan memiliki:

- **Conditions**: **Service**, **Tags** (memiliki salah satu dari tag tersebut), **Channel**, dan **Priority**, ditambah **Only at these times** (hari dalam seminggu, dari jam berapa sampai jam berapa, dan zona waktu; waktu "hingga" yang lebih awal dari waktu "dari" berarti melintasi tengah malam, misalnya 22:00–08:00). Kosongkan semua kondisi agar cocok dengan tiket apa pun.
- **Assign to**: **One person**, **Take turns within a group**, atau **Whoever has the fewest open tickets (pending and paused)**.

Sistem memeriksa aturan yang aktif secara berurutan, dan aturan pertama yang cocok menentukan siapa yang menerima tiket. Orang yang dipilih oleh aturan harus merupakan anggota tim yang aktif; siapa pun yang tidak memenuhi syarat akan dilewati, dan jika tidak ada seorang pun yang sesuai, tiket tidak akan ditugaskan. Seret aturan untuk mengubah urutannya.

Sakelar **Auto-assignment** pada halaman tersebut mematikan penugasan otomatis secara keseluruhan; tiket yang sudah ditugaskan tidak terpengaruh.

<span id="acknowledgements"></span>
## Konfirmasi penerimaan

Setelah tiket baru dibuat, pelanggan dapat menerima konfirmasi penerimaan otomatis yang menyatakan tiket telah diterima beserta nomor tiketnya. Konfirmasi penerimaan diaktifkan di pengaturan masing-masing saluran:

| Saluran | Lokasi pengaktifannya |
| --- | --- |
| Email | **Send an acknowledgement for new tickets** di pengaturan kotak surat dukungan |
| Formulir web | **Acknowledgement** di pengaturan formulir web |
| Platform chat | **Send the new ticket confirmation** di pengaturan masing-masing platform |

Konfirmasi penerimaan telah tersedia dalam 12 bahasa dan dikirim dalam bahasa pelanggan, dengan `{{number}}` diganti oleh nomor tiket. Anda dapat mengubah teks dalam bahasa apa pun; setelah mengubah satu bahasa, klik **Translate to other languages** agar Agen menerjemahkannya ke 11 bahasa lainnya, lalu periksa dan simpan (fitur ini memerlukan Agen dalam keadaan aktif). Bahasa yang tidak Anda ubah akan diperbarui ke teks versi terbaru saat NocoSupport di-upgrade.

Untuk mengetahui cara menentukan bahasa pelanggan, lihat [Terjemahan](translation.md#the-language-of-acknowledgements).

## Lampiran

Baik pelanggan maupun tim Anda dapat mengunggah lampiran pada tiket. Aturan lampiran bersifat tetap: setiap file berukuran maksimal 20 MB, setiap rekaman menampung maksimal 10 file, dan file yang dapat dieksekusi seperti program dan skrip tidak dapat diunggah. File yang telah diunggah tetapi tidak dilampirkan ke rekaman mana pun akan dihapus secara otomatis setelah 24 jam.

Tab **Attachments** pada detail perusahaan menampilkan daftar lampiran dari seluruh tiket perusahaan tersebut.

## Lokasi pengaturan lainnya

Pengaturan berikut memerlukan administrator, kecuali disebutkan lain pada halaman tujuannya:

| Pengaturan | Kegunaannya |
| --- | --- |
| **AI** | Layanan model, skill, penggunaan, dan evaluasi; lihat [Halaman Agent](agents.md) dan [Evaluations](evaluations.md) |
| **Users**, **Roles & permissions** | Akun, serta hal yang dapat dilakukan setiap peran; lihat [Peran dan izin akses](roles-and-permissions.md) |
| **Authentication** | Cara pengguna masuk |
| **API keys** | Kunci untuk memanggil API aplikasi ini sendiri. Untuk sistem pelanggan, gunakan [Akses API](api.md) |
| **Notifications** | Saluran notifikasi, templat, dan log pengiriman; lihat [Inbox](inbox.md#choose-the-channels-you-receive-on) |
| **Approvals** | Menjeda persetujuan dan menyelesaikan yang macet; lihat [Persetujuan](approvals.md#pause-approvals-and-resolve-stuck-ones) |
| **Schedules** | Tugas yang berjalan sesuai jadwal, seperti pengingat dan sinkronisasi dokumen, beserta hasilnya |
| **File storage** | Tempat penyimpanan file yang diunggah |
| **Database** | Menelusuri tabel data dalam mode baca-saja |
| **Appearance** | Nama aplikasi, logo, dan ikon tab peramban, bahasa dan tema bawaan, gaya bilah sisi, serta letak entri System settings |
| **Plugins** | Plugin yang digunakan aplikasi |
