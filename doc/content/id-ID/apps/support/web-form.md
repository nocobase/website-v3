---
title: "Formulir web"
description: "Formulir web NocoSupport adalah halaman publik yang tidak memerlukan akun: pengunjung mengisi nama, email, perusahaan, dan pertanyaannya, anggota tim mengonfirmasinya menjadi tiket, lalu percakapan berlanjut melalui email. Anda dapat menautkannya atau menyematkannya di situs web Anda."
---

**Web form** memungkinkan orang tanpa akun portal untuk turut mengirim pertanyaan: sebuah halaman publik "hubungi dukungan" tempat pengunjung mengisi **Name**, **Email**, **Company**, **Subject**, dan **How can we help?**, lalu mengirimkannya. Formulir ini tidak mendukung lampiran.

![Formulir web publik dengan kolom nama, email, perusahaan, subjek, dan pertanyaan](https://static-docs.nocobase.com/v3/apps/support/web-form.webp)

## Membuka formulir

Pada kelompok **Ticket channels** di **System settings › Connections**, buka **Web form**:

1. Di **Form settings**, pilih **Mailbox that answers**. Pengisi formulir hanya dapat menerima balasan lewat email, jadi [hubungkan kotak surat dukungan](mail.md#connect-a-support-mailbox) terlebih dahulu.
2. Aktifkan **Open the form**. Secara bawaan, formulir dalam keadaan tertutup.
3. Secara opsional, aktifkan **Acknowledgement**: setelah permintaan formulir menjadi tiket, konfirmasi penerimaan dikirim kepada pengirim melalui kotak surat yang dipilih, dengan `{{number}}` digantikan oleh nomor tiket.

**Address of the form** berada di `<application address>/support-request`; Anda dapat menautkannya dari situs web atau halaman bantuan Anda. **Embed in a web page** menyediakan potongan kode HTML untuk ditempelkan ke halaman situs web Anda, sehingga formulir tampil tepat di lokasi tersebut. Saat disematkan, formulir tidak menampilkan logo NocoSupport, dan bahasanya mengikuti bahasa peramban pengunjung.

## Menangani permintaan formulir

Isian yang dikirim pertama-tama menjadi **permintaan formulir** dan tampil di **Support › Channels › Web form** pada bilah sisi:

- Setiap permintaan tetap berada di **Waiting** hingga dikonfirmasi oleh anggota tim: pilih **Create ticket** (pilih atau buat perusahaan dan kontaknya), atau **Set aside**. Sebelum itu, tidak ada email yang dikirim dan agen belum memprosesnya.
- Jika alamat email cocok dengan kontak dari perusahaan yang aktif, permintaan akan menampilkan kontak dan perusahaan tersebut. Formulir tidak memverifikasi alamat email, jadi pastikan permintaan tersebut memang relevan dengan mereka sebelum membuat tiket.

Permintaan yang telah diproses atau dikesampingkan berada di bawah **Processed** dan **Set aside**. Jika Anda keliru mengesampingkan suatu permintaan, klik **Process again** untuk mengembalikannya ke **Waiting**.

Saluran tiketnya adalah **Web form**, dan percakapan berlanjut melalui email; pelanggan cukup membalas email tersebut. Lihat [Email](mail.md).

Formulir ini dilindungi dari penyalahgunaan: jika pengiriman terjadi terlalu sering, pengunjung akan melihat pesan "Too many requests have come in. Please try again later."
