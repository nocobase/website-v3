---
title: Email
metaDescription: Hubungkan kotak surat Gmail, Microsoft 365, atau IMAP/SMTP apa pun di NocoBase lengkap dengan pengiriman terjadwal, kirim terpisah, penanda tindak lanjut, catatan pribadi dan label, tanda tangan serta templat rekaman, Team mailboxes, dan draf balasan dari agen.
---

**Email** memungkinkan anggota menghubungkan kotak surat kerja **Gmail / Google Workspace**, **Microsoft 365**, atau **IMAP / SMTP** apa pun langsung di dalam aplikasi, mengelola beberapa akun dalam satu ruang kerja, serta menampilkan utas pelanggan tepat di samping pesanan dan akun. Pimpinan yang berwenang juga dapat memeriksa riwayat komunikasi pelanggan seluruh tim dalam mode baca-saja melalui **Team mailboxes**. Peringatan sistem satu arah (undangan, atur ulang kata sandi, peringatan bisnis) ditangani secara terpisah oleh [Notifikasi](notifications.md).

- **Ruang kerja pribadi**: **Mailboxes** (`/main/mailboxes`)
- **Kotak surat tim**: **Team mailboxes** (`/main/mailboxes/team`)
- **Pengaturan akun**: **Mail settings** (`/main/mailboxes/accounts`)
- **Pengelolaan admin**: **System settings › Mailboxes** (`/main/settings/mail`)

## Kemampuan inti

| Kemampuan | Fungsi yang dilakukan |
| --- | --- |
| **Banyak penyedia & akun** | Menghubungkan **Gmail / Google Workspace**, **Microsoft 365**, atau server **IMAP / SMTP** apa pun; mengaitkan beberapa kotak surat per pengguna serta mengganti akun pengirim atau alias dalam satu kotak masuk |
| **Sinkronisasi dapat dilanjutkan & push real-time** | Titik simpan sinkronisasi dicatat per halaman sehingga restart dapat dilanjutkan dengan rapi tanpa duplikasi atau pesan terlewat; Gmail dan Microsoft 365 mendukung webhook push untuk pengiriman instan |
| **Pengiriman terjadwal, terpisah & idempoten** | Menjadwalkan pengiriman di sisi server (dapat dibatalkan sebelum dikirim), menggunakan **Send separately** hingga `100` penerima yang tidak dapat saling melihat alamat satu sama lain, serta melindungi setiap pengiriman dengan kunci idempotensi agar percobaan ulang tidak pernah mengirim dua kali |
| **Tanda tangan & templat rekaman** | Menyimpan tanda tangan dan templat yang dapat digunakan kembali dengan placeholder bidang (seperti `{{record.customer.name}}`), siap dipakai langsung dari halaman pelanggan atau pesanan |
| **Penanda tindak lanjut, catatan pribadi & label** | Menandai tindak lanjut sebagai **to-do**, melampirkan **catatan pribadi**, dan mengelompokkan dengan label warna yang disimpan sepenuhnya secara lokal—tidak pernah disinkronkan kembali ke server email maupun tampil di **Team mailboxes** |
| **Rekaman terkait & filter `@domain`** | Memfilter alamat persis atau `@domain` untuk menarik setiap utas pelanggan langsung ke halaman detail pelanggan dan pesanan |
| **Team mailboxes & penyusunan draf oleh agen** | Memungkinkan pimpinan meninjau utas pelanggan tim secara baca-saja (tetap tersedia meski anggota sudah keluar) serta memungkinkan [agen bisnis](business-agents.md) menyusun draf balasan berdasarkan konteks pesanan dan stok untuk ditinjau dan dikirim oleh pemilik akun |

## Ruang kerja pribadi

Setelah administrator mengonfigurasi penyedia email dan anggota menghubungkan akunnya di **Mail settings**, mereka dapat mengelola email sehari-hari dalam satu ruang kerja terpadu:

![Ruang kerja Email: 1 tulis pesan dan pemilih akun, 2 akses kotak surat tim dan pengaturan, 3 pencarian dan filter @domain, 4 detail utas dan balasan cepat](https://static-docs.nocobase.com/v3/manual/foundation/mail-workspace-v2.webp)

1. **Tulis pesan & pemilih akun**: Menggabungkan kotak masuk dan folder dari semua akun terhubung; berganti akun atau alias, menyimpan draf lokal secara otomatis, menerapkan tanda tangan dan templat, serta memicu **Scheduled send** atau **Send separately**.
2. **Akses kotak surat tim & pengaturan**: Berpindah cepat ke **Team mailboxes**, **Mail settings** (akun, tanda tangan, templat, label, aktivitas), dan **Mail management** sesuai izin tanpa kehilangan draf yang sedang dibuka.
3. **Pencarian & filter `@domain`**: Memfilter berdasarkan alamat email persis atau `@domain` (seperti `@acme-corp.example`) untuk menampilkan semua utas tersinkronisasi dengan seorang pelanggan tanpa kecocokan semu dari penyebutan di isi pesan.
4. **Tampilan utas & triase pribadi**: Membaca utas multi-pesan, membalas atau meneruskan, serta menandai tindak lanjut sebagai **to-do**, menambahkan **catatan pribadi**, atau memberi label warna. (Sinkronisasi latar belakang IMAP mengambil isi pesan hingga `2 MiB` dan memuat pesan lebih besar sesuai permintaan hingga `16 MiB`; IMAP tidak mendukung sinkronisasi draf jarak jauh atau pemindahan lintas folder.)

## Team mailboxes dan batas privasi

**Team mailboxes** (`/main/mailboxes/team`) menghimpun pesan tersinkronisasi dari seluruh anggota—termasuk akun yang dinonaktifkan (belum dihapus) agar serah terima berjalan lancar:

- **Baca-saja secara bawaan**: Membuka utas tidak pernah mengubah status pesan menjadi sudah dibaca bagi pemiliknya dan tidak menyediakan aksi balas/teruskan; filter berdasarkan anggota, akun, alamat, atau `@domain`, serta unduh lampiran.
- **Item pribadi tetap pribadi**: Catatan pribadi, penanda tindak lanjut, label lokal, dan folder yang tidak disinkronkan tidak pernah muncul di **Team mailboxes**.
- **Triase massal berbasis izin**: Akses baca-saja (`mail.team` View) juga dapat diberikan kepada agen bisnis untuk merangkum riwayat pelanggan. Aksi massal seperti tandai sudah dibaca, beri bintang, dan arsipkan hanya muncul jika izin `mail.team` **Process** diberikan.

## Menghubungkan akun dan pengaturan pribadi

Di bawah **Mail settings** (`/main/mailboxes/accounts`), anggota mengelola akun, tanda tangan, templat, label, serta aktivitas pengiriman/sinkronisasi miliknya:

- **Hubungkan akun**: Pilih penyedia yang aktif, tentukan tanggal mulai sinkronisasi awal yang diwajibkan, selesaikan OAuth atau masukkan kredensial IMAP / SMTP, lalu pilih **All folders** atau **Selected folders**.
- **Disable vs. Remove**: **Disable** menjeda sinkronisasi dan menyembunyikan kotak surat dari ruang kerja pribadi sambil mempertahankan riwayat tersinkronisasi di **Team mailboxes**. **Remove** menghapus salinan lokal dan kredensial dari aplikasi tanpa menyentuh pesan di server email.
- **Pemecahan masalah aktivitas**: Periksa batch pengiriman tunggal, terjadwal, dan kirim terpisah di **Activity**, ulangi pengiriman yang gagal, atau batalkan item dalam antrean. Untuk hasil **unknown**, periksa terlebih dahulu folder Sent pada kotak surat sumber sebelum mencoba mengirim ulang.

## Penyedia dan pengaturan admin

Administrator mengonfigurasi penyedia, parameter sinkronisasi global, serta log akun/sinkronisasi/pengiriman tingkat situs di **System settings › Mailboxes** (`/main/settings/mail`). **Layar admin hanya menampilkan kondisi koneksi dan metadata—tidak pernah menampilkan subjek email, isi pesan, atau rahasia mentah.**

![System settings › Mailboxes menampilkan penyedia terkonfigurasi, status, dan jumlah akun terhubung](https://static-docs.nocobase.com/v3/manual/foundation/mail-settings-v2.webp)

- **Penyedia email**: Tambahkan **Gmail / Google Workspace** (OAuth + push Pub/Sub opsional), **Microsoft 365** (Entra OAuth + tenant), atau **IMAP / SMTP** (verifikasi TLS dan penanganan salinan terkirim). Kredensial dienkripsi dengan `secrets.keys`, atau dideklarasikan di `config.yml`.
- **Konfigurasi runtime**: Sesuaikan interval sinkronisasi otomatis (bawaan `5` menit), ukuran batch (bawaan `100`), retensi log (bawaan `90` hari), dan **Real-time mail push** (memerlukan webhook HTTPS publik dan secret untuk Gmail / Microsoft 365). [Deployment cluster](../operations/cluster/overview.md) multi-instance sebaiknya menggunakan antrean Redis bersama (`MAIL_JOBS`).
- **Isolasi izin**: [Peran dan izin](roles-and-permissions.md) memisahkan `mail.workspace` (gunakan / kirim), `mail.team` (lihat / proses), `mail.admin` (lihat / kelola tugas), dan `mail.settings` (ubah penyedia dan konfigurasi runtime—sensitif). Akses admin operasional terisolasi dari pembacaan isi email lintas anggota.

## Minta Agen Coding Anda menyematkan email di halaman bisnis

```prompt
Tambahkan bagian "Email pelanggan" pada halaman detail Pelanggan dan Pesanan yang menampilkan utas tersinkronisasi milik anggota saat ini yang cocok dengan domain perusahaan pelanggan, lengkap dengan tombol tulis pesan menggunakan templat yang terisi otomatis oleh bidang pesanan dan pelanggan. Pastikan kotak surat rekan kerja lain tetap privat.
```

## Dokumentasi terkait

- Undangan sistem, atur ulang kata sandi, dan peringatan peristiwa: [Notifikasi](notifications.md)
- Atur izin email pribadi, tim, dan admin: [Peran dan izin](roles-and-permissions.md)
- Antrean multi-instance dan konfigurasi terkunci: [Konfigurasi aplikasi](../operations/configuration.md) · [Deployment cluster](../operations/cluster/overview.md)
- Referensi pengembang: [Pengembangan › Service token](../../develop/reference/service-tokens.md)
