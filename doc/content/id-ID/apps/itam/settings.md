---
title: "Pengaturan bisnis"
description: "Pengaturan bisnis NocoITAM untuk administrator: mata uang, zona waktu, bahasa kerja AI, pemberi persetujuan, ambang batas pengingat, aturan penomoran, dan lokasi pengaturan lainnya."
---

**System settings › Business settings** menyesuaikan NocoITAM dengan cara kerja perusahaan Anda; perubahan di sini berlaku untuk semua orang. Tombol roda gigi di kanan atas membuka **System settings**. **Business settings** memiliki empat tab: **General**, **Reminder thresholds**, **Numbering rules**, dan **MDM**. Secara bawaan, **IT Asset Manager** dan **IT Support** sama-sama dapat melihat dan mengubahnya.

<span id="general"></span>
## Umum

![Tab General pada Business settings](https://static-docs.nocobase.com/v3/apps/itam/settings.webp)

| Pengaturan | Fungsi |
| --- | --- |
| **Currency** | Mata uang bawaan untuk catatan baru, dalam kode mata uang seperti `CNY` atau `USD` |
| **Time zone** | Tugas terjadwal berjalan pada zona waktu ini, dan AI menggunakannya untuk mengetahui tanggal hari ini; masukkan nama zona waktu seperti `Asia/Shanghai` |
| **Date format** | Format tampilan tanggal, seperti `YYYY-MM-DD` |
| **AI working language** | Bahasa yang digunakan AI saat menulis di latar belakang: Follow the system default, 中文（简体）, atau English. Lihat [Bahasa kerja AI](agents.md#ai-working-language) |

Nilai awalnya bergantung pada bahasa bawaan sistem: CNY dan waktu Shanghai untuk bahasa Mandarin, dolar AS dan waktu US Eastern untuk bahasa lainnya.

<span id="who-may-approve"></span>
### Siapa yang dapat menyetujui

**Who may approve purchases** dan **Who may approve disposals** menentukan pemberi persetujuan mana saja yang dapat dipilih pemohon saat mengajukan persetujuan. Pilih berdasarkan **Roles**, berdasarkan **People**, atau keduanya, dan memenuhi salah satunya sudah cukup; jika tidak ada yang dipilih, semua orang yang memiliki izin persetujuan dapat dipilih. Bawaannya adalah **IT Asset Manager**.

Kartu ini menampilkan daftar pemberi persetujuan yang dapat dipilih saat ini. Pemberi persetujuan harus aktif dan memiliki izin persetujuan. Perubahan hanya memengaruhi permintaan yang dibuat setelahnya; permintaan yang sudah ada, termasuk draf, tetap menggunakan cakupan dari saat permintaan dibuat.

<span id="reminder-thresholds"></span>
## Ambang batas pengingat

Jumlah hari dan rasio yang digunakan oleh pengingat serta angka-angka di [Workbench](workbench-and-reports.md#needs-attention):

| Pengaturan | Bawaan | Fungsi |
| --- | --- | --- |
| **Warranty expiry notice** | 30 | Berapa hari sebelum garansi berakhir pengingat mulai muncul |
| **Perpetual maintenance expiry notice (days)** | 30 | Berapa hari sebelum masa pemeliharaan lisensi software permanen berakhir pengingat mulai muncul |
| **Subscription expiry notice (days)** | 7 | Berapa hari sebelum langganan diperpanjang atau berakhir pengingat mulai muncul |
| **Idle stock threshold** | 90 | Berapa hari perangkat boleh berada di stok sebelum dihitung sebagai tak terpakai |
| **Audit overdue threshold** | 365 | Berapa hari perangkat boleh melewati tanpa stock opname sebelum muncul pengingat |
| **Idle seat ratio** | 30% | Jika seat yang belum ditetapkan melebihi proporsi ini dari total seat, lisensi software dihitung sebagai tak terpakai |
| **Default stock minimum** | 5 | Batas minimum bawaan untuk catatan stok baru |
| **Days to ready a joiner’s device** | 3 | Jumlah hari yang dibutuhkan setelah perangkat dikembalikan atau diterima untuk menghapus data, memasang sistem, dan memberi label; proses onboarding menggunakannya untuk menilai apakah waktu masih cukup |
| **Purchase lead time (days)** | 7 | Jumlah hari dari pemesanan hingga pengiriman; tanggal pesan terakhir untuk kekurangan perlengkapan onboarding dihitung mundur dari sini |

## Aturan penomoran

Atur **Prefix**, **Width**, dan **Start** untuk nomor perangkat, pesanan pembelian (PO), penghapusan, dan perbaikan. Awalan bawaannya adalah `DE-`, `PO-`, `DP-`, dan `RP-`, dengan 6 digit dimulai dari 1, seperti `DE-000001`.

**Start** adalah nilai minimum untuk nomor berikutnya; menurunkannya tidak akan memulai ulang urutan.

## MDM

Hubungkan Intune dan Jamf Pro serta atur aturan tinjauannya; lihat [Menghubungkan Intune dan Jamf](device-sync.md).

## Lokasi pengaturan lainnya

| Yang ingin Anda atur | Lokasi |
| --- | --- |
| Anggota, peran, dan izin | **Users** dan **Roles & permissions** di System settings; lihat [Peran dan izin](roles-and-permissions.md) |
| Layanan model, skills, business guidance, dan penggunaan | **AI** di System settings; lihat [Agen](agents.md) |
| Sakelar agen, model, skills, instruksi, serta **Ask box at the bottom of pages** | [Halaman Agents](agents.md#the-agents-page) di menu |
| Kanal notifikasi, templat, dan log pengiriman | **Notifications** di System settings; lihat [Inbox](inbox.md#inbox) |
| Menonaktifkan persetujuan, atau membuka permintaan yang macet | **Approvals** di System settings; lihat [Persetujuan untuk pesanan pembelian](purchases.md#manage-approvals) |
| Tema, logo, dan gaya antarmuka | **Appearance** di System settings |
| Melihat hasil eksekusi tugas terjadwal | **Schedules** di System settings |

NocoITAM memiliki empat tugas bisnis terjadwal yang berjalan otomatis tanpa perlu konfigurasi:

| Tugas | Waktu | Fungsi |
| --- | --- | --- |
| **Device sync** | Setiap hari pukul 01.30 | Mengambil daftar perangkat dari platform MDM yang terhubung dan menautkan perangkat daftar aset berdasarkan nomor seri |
| **People employment status update** | Setiap hari pukul 01.50 | Karyawan baru yang tanggal masuknya sudah tiba menjadi aktif; orang yang tanggal keluarnya sudah tiba ditandai sebagai karyawan yang keluar |
| **Asset daily maintenance** | Setiap hari pukul 02.00 | Memajukan tanggal kedaluwarsa langganan perpanjangan otomatis, melepas reservasi yang kedaluwarsa, dan mengirim notifikasi peminjaman yang terlambat |
| **Asset monthly depreciation** | Pukul 03.00 tanggal 1 setiap bulan | Menghitung ulang nilai buku dan akumulasi penyusutan setiap perangkat sesuai metode penyusutannya |
