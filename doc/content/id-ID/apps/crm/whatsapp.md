---
title: "WhatsApp"
description: "Hubungkan nomor WhatsApp Business Anda ke NocoCRM, tautkan percakapan ke prospek dan kontak, lalu balas langsung dari CRM."
---

NocoCRM menerima pesan yang dikirim ke nomor WhatsApp Business Anda, menautkan setiap percakapan ke prospek atau kontak, dan memungkinkan tim Anda membalas dalam jendela waktu 24 jam WhatsApp. Para agen juga membaca percakapan ini saat melakukan tindak lanjut.

![Halaman WhatsApp yang menampilkan percakapan yang menunggu balasan](https://static-docs.nocobase.com/v3/apps/crm/whatsapp.webp)

<span id="connect-a-number"></span>
## Menghubungkan nomor

Administrator menghubungkan nomor melalui aplikasi Meta:

1. Buka **System settings › WhatsApp**.
2. Pada tab **Setup**, masukkan **App secret** dari aplikasi Meta lalu simpan.
3. Pada tab **Numbers**, pilih **Add number**, masukkan **Phone number ID**, **WhatsApp Business Account ID**, dan **Access token**, lalu pilih **Connection mode**:
   - **Coexistence** (disarankan): nomor tetap aktif di aplikasi WhatsApp Business di ponsel. Balasan yang dikirim dari aplikasi ponsel ikut tersinkronisasi ke CRM, dan riwayat obrolan sebelumnya diimpor sekali.
   - **Cloud API only**: nomor tidak lagi dapat digunakan di aplikasi ponsel.
4. Kembali ke tab **Setup**, di bawah **Webhook**, salin **Callback URL** dan **Verify token** ke aplikasi Meta lalu berlangganan (subscribe) ke `messages`. Untuk nomor mode coexistence, berlangganan juga ke `smb_message_echoes` dan `history`.

Anda dapat menghubungkan beberapa nomor sekaligus. Daftar tersebut menampilkan peringkat kualitas, batas pengiriman pesan, dan pengiriman terakhir setiap nomor, sementara **Check** menguji koneksinya. **Processing** pada tab **Setup** menampilkan apakah pesan masuk sedang diproses dan memungkinkan Anda mencoba ulang pengiriman yang gagal. Nomor yang sudah memiliki percakapan tidak dapat dihapus. Jika nomor tersebut hanya nomor uji coba, administrator dapat memilih **Delete conversation** pada menu setiap percakapan terlebih dahulu, lalu menghapus nomornya. Percakapan yang sudah dihapus tidak dapat dipulihkan, jadi jangan lakukan ini pada percakapan pelanggan asli.

![Halaman WhatsApp di System settings yang mencantumkan nomor yang terhubung](https://static-docs.nocobase.com/v3/apps/crm/whatsapp-settings.webp)

## Menautkan percakapan ke rekaman

Jika nomor telepon pelanggan cocok dengan tepat satu prospek atau satu kontak, percakapan akan ditautkan secara otomatis. Percakapan lainnya masuk ke **Unlinked**. Buka salah satunya untuk:

- **Link to record**: menautkan percakapan ke prospek atau kontak. Pesan dari kontak juga muncul di halaman perusahaan dan peluangnya.
- **New lead**: membuat prospek baru dari obrolan tersebut lalu menautkannya.
- **Not a customer** atau **Mark as spam**, serta **Restore** untuk membatalkan keduanya.

Jika ada beberapa nomor, filter daftarnya menurut nomor menggunakan **All numbers**.

## Membalas pesan

Dalam 24 jam sejak pesan terakhir pelanggan, Anda dapat mengetik balasan atau melampirkan file hingga 20 MB. Kotak balasan menunjukkan sisa jendela waktu yang tersedia, dan setiap pesan menampilkan status terkirim, diterima, dan dibaca. Untuk membalas, Anda memerlukan izin akses **Send WhatsApp messages**, yang sudah dimiliki oleh kedua peran penjualan.

Sebelum ada yang membalas, percakapan menampilkan label **Awaiting reply** beserta jumlah pesan yang diterima sejak tim terakhir membalas.

## WhatsApp pada rekaman

Tab **WhatsApp** pada prospek, kontak, perusahaan, atau peluang menampilkan percakapannya, dan angka pada tab menunjukkan jumlah pesan. Jika ada beberapa kontak, Anda dapat berpindah di antara mereka di bagian atas. **Open conversation** membuka percakapan untuk membalas. Setiap percakapan menambahkan satu baris ke linimasa dan dihitung sebagai kontak dengan pelanggan.

![Tab WhatsApp pada sebuah perusahaan yang menampilkan percakapan kontak](https://static-docs.nocobase.com/v3/apps/crm/company-whatsapp.webp)

30 menit setelah pesan terakhir pelanggan, prospek dan peluang terbuka milik pelanggan tersebut akan ditindaklanjuti; lihat [Lead follow-up](lead-follow-up.md) dan [Opportunity follow-up](opportunity-follow-up.md). Tindak lanjut membaca hingga 30 pesan dari 180 hari terakhir.

Pengguna yang dapat melihat suatu rekaman dapat melihat percakapannya. Percakapan yang belum tertaut (**Unlinked**) dapat dilihat oleh semua pengguna yang dapat membuka halaman WhatsApp.

## Belum didukung

- Mengirim pesan templat di luar jendela 24 jam. Untuk nomor mode coexistence, balas dari aplikasi di ponsel.
- Mengirim pesan ke pelanggan yang hanya dikenali melalui nama pengguna (username).
- Menugaskan percakapan ke orang tertentu serta notifikasi untuk pesan baru.
