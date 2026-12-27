---
title: Notifikasi
metaDescription: Pelajari 5 kanal notifikasi yang didukung NocoBase (dalam aplikasi, email, bot Feishu/DingTalk, SMS, web push), ditambah templat, log pengiriman, preferensi pribadi, dan ruang kerja Inbox.
---

**Notifikasi** mengirimkan peringatan satu arah kepada anggota melalui kotak masuk dalam aplikasi, email, bot obrolan, SMS, dan push browser saat peristiwa sistem atau bisnis terjadi, dilengkapi preferensi pribadi dan ruang kerja Inbox. Fitur ini terpisah dari kotak surat anggota dan utas email pelanggan, yang ditangani oleh [Email](mail.md).

- **Akses admin**: **System settings › Notifications** (`/main/settings/notifications`)
- **Preferensi pribadi**: **Personal settings › Notifications** (`/main/me/notifications`)
- **Inbox**: Ikon Inbox di bilah atas dan `/main/inbox`

## Kanal notifikasi yang didukung

| Kanal | Konfigurasi utama | Catatan |
| --- | --- | --- |
| **Dalam aplikasi** | Bawaan secara default | Dikirim langsung via **WebSocket** ke Inbox di bilah atas dan `/main/inbox` (jumlah pesan belum dibaca diperbarui seketika tanpa polling), mendukung aksi bisnis langsung di tempat |
| **Email** | Kredensial dan pengirim **SMTP** atau **Resend** | Digunakan bersama dengan atur ulang kata sandi dan undangan pengguna; konfigurasikan `app.publicOrigin` untuk tautan langsung (deep link) |
| **Bot Feishu / DingTalk** | URL Webhook dan signing secret opsional | Mengirim pesan teks dan tautan ke obrolan grup |
| **SMS** | Tanda tangan, ID templat, dan kunci Alibaba Cloud atau Tencent Cloud | Memerlukan templat penyedia yang telah disetujui sebelumnya dengan variabel `title` dan `body` |
| **Web push** | Kunci privat VAPID dan kontak di **Runtime configuration** | Mengirim peringatan bahkan saat tab ditutup; merotasi kunci akan membatalkan langganan yang sudah ada |

Di **System settings › Notifications › Channels**, Anda dapat menambah, mengubah, menonaktifkan, dan menguji kanal secara langsung (pesan uji dicatat di **Delivery logs**). Kanal yang dideklarasikan di `config.yml` dapat ditimpa melalui UI dan dipulihkan kapan saja; bidang dari variabel lingkungan bersifat baca-saja.

![System settings › Notifications › Channels menampilkan kondisi dan jumlah pengiriman kanal kotak masuk bawaan serta web push](https://static-docs.nocobase.com/v3/manual/foundation/notifications-channels-v2.webp)

## Templat, log pengiriman, dan konfigurasi runtime

- **Templat notifikasi**: Menampilkan daftar templat yang didaftarkan modul bisnis, kebijakan kanal (wajib, aktif secara bawaan, nonaktif secara bawaan, atau dipilih pengirim), serta volume 7 hari terakhir. Templat yang dapat disesuaikan memungkinkan admin mengubah judul dan isi per bahasa lengkap dengan penyisipan variabel dan pratinjau langsung.

![System settings › Notifications › Notification templates dikelompokkan berdasarkan kategori lengkap dengan kebijakan kanal](https://static-docs.nocobase.com/v3/manual/agent/verify-notifications-v2.webp)

- **Log pengiriman**: Memfilter tiap upaya pengiriman berdasarkan status (failed, retrying, unknown, pending, accepted), kanal, dan rentang waktu. Pengiriman yang gagal dapat dicoba ulang dengan menyertakan alasan; untuk hasil **unknown**, periksa kanal tujuan terlebih dahulu sebelum mengirim ulang.
- **Konfigurasi runtime**: Menyesuaikan jumlah percobaan ulang (bawaan `1`), jeda percobaan ulang (bawaan `5` detik), batas laju per pengguna, dan kunci VAPID Web Push, serta memeriksa backend antrean tugas yang aktif.

## Preferensi pribadi dan Inbox

- **Pengaturan pribadi (`/main/me/notifications`)**: Anggota menyalakan atau mematikan kanal opsional untuk setiap kategori notifikasi (item wajib tetap terkunci) serta mendaftarkan perangkat push browser melalui HTTPS (pada iOS/iPadOS, tambahkan aplikasi ke Layar Utama di Safari terlebih dahulu).
- **Inbox (`/main/inbox`)**: Filter berdasarkan **Pending**, **Unread**, atau **All**, tandai sudah dibaca, buka langsung rekaman terkait, atau jalankan aksi langsung yang didaftarkan plugin (seperti menyetujui atau menolak permintaan).

![Ruang kerja Inbox dengan filter Pending dan Unread di sebelah kiri serta detail pesan di sebelah kanan](https://static-docs.nocobase.com/v3/manual/foundation/notifications-inbox-v2.webp)

## Izin admin

Di dalam [Peran dan izin](roles-and-permissions.md), administrasi notifikasi memisahkan akses halaman dari **View**, **Manage** (menguji, mencoba ulang, mengubah teks templat—sensitif), dan **Configure** (mengubah kanal dan pengaturan runtime—sensitif).

## Minta Agen Coding Anda menghubungkan notifikasi

```prompt
Tambahkan dua notifikasi untuk persetujuan pembelian:
1. Saat diajukan, beri tahu penyetuju (dalam aplikasi wajib, email aktif secara bawaan, web push nonaktif secara bawaan) dengan tautan ke halaman persetujuan dan aksi setujui/tolak langsung di Inbox.
2. Saat disetujui atau ditolak, beri tahu pemohon melalui notifikasi dalam aplikasi dan email secara bawaan.
Cegah peringatan duplikat pada peristiwa berulang, dan izinkan admin menyesuaikan teks templat per bahasa di System settings.
```

## Dokumentasi terkait

- Kotak surat pribadi dan tim: [Email](mail.md)
- Atur izin notifikasi: [Peran dan izin](roles-and-permissions.md)
- Referensi pengembang: [Develop › Notifications](../../core/using-plugins/notifications/notification.md) · [Providers](../../core/using-plugins/notifications/providers.md) · [In-app](../../core/using-plugins/notifications/in-app.md) · [Web push](../../core/using-plugins/notifications/web-push.md)
