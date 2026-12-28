---
title: Log audit
metaDescription: "Bandingkan audit file open source dan konsol Log audit Enterprise, cari dan filter kejadian, periksa cuplikan yang disensor, ekspor laporan Excel, serta kelola retensi."
minimumEdition: enterprise
---

**Log audit** menyimpan rekam jejak permanen atas tindakan penting di seluruh aplikasi Anda—mencatat siapa melakukan apa, kapan, dari mana, pada data mana, beserta hasilnya. Catatan yang sudah tersimpan tidak dapat diubah maupun dihapus melalui UI atau API.

- **Akses admin**: **System settings › Audit logs** (`/main/settings/system/audit-logs`)

## Audit file open source vs. konsol Enterprise

Audit file open source dan konsol audit Enterprise menggunakan mesin pengumpulan dan penyensoran yang sama, serta dapat dikonfigurasi secara terpisah maupun bersamaan di bawah `audit.transports` pada `config.yml`:

| Kemampuan | Template open source | Plugin Enterprise |
| --- | --- | --- |
| **Target penyimpanan** | File `.jsonl` lokal dengan rotasi (`driver: file`) | Basis data aplikasi (`driver: database`, dapat digabungkan dengan file) |
| **UI & ekspor** | Tidak ada—kirim file ke pengumpul log eksternal | Konsol pencarian/filter, drawer detail, ekspor Excel di latar belakang, retensi online |

> [!NOTE]
> Tidak ada kejadian audit yang dicatat sebelum `audit.transports` dikonfigurasi. Konsol Enterprise memerlukan aktivasi plugin Audit Logs, menjalankan migrasinya, serta mengonfigurasi transport `driver: database`.

Autentikasi, pengguna, izin, API key, perubahan konfigurasi, jadwal, notifikasi, email, persetujuan, file, eksekusi agen, ekspor audit, serta mutasi data standar diaudit secara otomatis (kueri baca biasa dikecualikan). Kejadian dibedakan menjadi empat tipe aktor (**User, API key, Agent run, Anonymous**) dan tiga hasil (**Succeeded, Failed, Denied**) dengan pengiriman non-blocking agar kendala audit tidak pernah menghambat lalu lintas bisnis.

## Pencarian, cuplikan yang disensor, dan ekspor Excel

![System settings › Audit logs memfilter operasi berdasarkan rentang waktu, tindakan, sumber daya, tipe aktor, dan hasil](https://static-docs.nocobase.com/v3/manual/foundation/audit-logs-list.webp)

- **Filter, diff sebelum/sesudah & korelasi permintaan**: Filter berdasarkan rentang waktu, tindakan, sumber daya, hasil, tipe aktor (mencatat **aktor sekaligus delegator** ketika agen atau API key bertindak mewakili seseorang), ID pengguna, IP, atau ID permintaan (hingga `10,000` baris dapat ditelusuri di daftar; persempit filter atau ekspor untuk riwayat lebih lama). Buka baris mana pun untuk memeriksa tabel yang terdampak, kunci, serta **diff sebelum/sesudah di tingkat bidang**, lalu lompat ke seluruh kejadian yang berbagi `requestId` yang sama.
- **Penyensoran otomatis**: Body permintaan/respons nonaktif secara default; saat diaktifkan, kata sandi, token, secret, JWT, dan kredensial Webhook disensor menjadi `******` sebelum disimpan (dan dipotong jika melebihi `16 KB`).
- **Ekspor Excel di latar belakang**: Pengguna dengan izin **Export logs** dapat mengekspor seluruh baris yang cocok ke `.xlsx` (tanpa batas 10.000 baris, cuplikan body dikecualikan, aman dari injeksi rumus). Tautan unduhan yang berlaku 24 jam akan dikirim ke [Kotak masuk](notifications.md), hanya dapat diakses peminta, dan disimpan di disk privat [Penyimpanan file](file-storage.md).

## Retensi, izin, dan klaster

- **Retensi**: Atur masa retensi basis data secara online di **Settings** (`7–3,650` hari, default `180`); [tugas terjadwal](schedules.md) bawaan akan membersihkan data dan file ekspor kedaluwarsa setiap hari pukul `03:00 UTC`.
- **Pemisahan tugas**: [Peran dan izin](roles-and-permissions.md) memisahkan akses halaman dari **View logs**, **Export logs** (sensitif), dan **Configure audit logs** (berisiko tinggi, khusus sesi browser manusia).
- **Deployment klaster**: Gunakan `driver: database` (atau pengirim log eksternal), bucket S3/OSS privat bersama untuk file ekspor, serta antrean tugas Redis bersama untuk ekspor dan pembersihan harian.

## Minta agen coding Anda mengaudit tindakan bisnis kustom

```prompt
Tambahkan pencatatan audit pada Customers dan Orders: catat pembaruan batas kredit, pembatalan pesanan, dan pengembalian dana lengkap dengan aktor, nomor rekaman, dan hasilnya agar bisa difilter di Audit logs. Lewati kueri daftar biasa dan jangan pernah menulis nomor telepon pelanggan, nomor identitas, atau kunci pembayaran ke dalam log.
```

## Dokumentasi terkait

- Menetapkan izin lihat, ekspor, dan konfigurasi: [Peran dan izin](roles-and-permissions.md)
- Disk privat untuk ekspor audit: [Penyimpanan file](file-storage.md)
- Pengaturan klaster dan antrean: [Konfigurasi aplikasi](../operations/configuration.md), [Ringkasan deployment klaster](../operations/cluster/overview.md)
- Referensi pengembang: [Pengembangan › Log audit](../../develop/app/server/audit-logs.md)
