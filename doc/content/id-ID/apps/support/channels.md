---
title: "Saluran dan penautan grup"
description: "Ringkasan saluran tiket NocoSupport: pengelompokan di halaman Connections, cara setiap saluran menjadi tiket dan cara balasan dikirim kembali, serta penautan grup chat dan percakapan ke perusahaan pelanggan."
---

Pelanggan dapat menghubungi Anda melalui saluran-saluran berikut. Setiap pesan masuk ke linimasa tiket, dan balasan dikirim kembali melalui jalur asal pesan tersebut:

| Saluran | Cara pelanggan mengirim | Detail |
| --- | --- | --- |
| Customer portal | Masuk ke portal untuk mengirim dan membalas | [Customer portal](customer-portal.md) |
| Email | Mengirim email ke kotak surat dukungan Anda | [Email](mail.md) |
| Web form | Mengirim melalui halaman formulir publik | [Formulir web](web-form.md) |
| Slack, Discord, Microsoft Teams | Melakukan @mention ke bot di channel yang dibagikan dengan Anda | [Platform chat](chat-platforms.md) |
| Lark / Feishu | Memulai topik baru di grup topik, atau @mention ke bot di grup chat | [Platform chat](chat-platforms.md#lark--feishu) |
| WhatsApp | Mengirim pesan ke nomor Anda | [Platform chat](chat-platforms.md#whatsapp) |
| WeChat customer service | Mengirim pesan melalui WeChat customer service di WeCom | [Platform chat](chat-platforms.md#wechat-customer-service) |
| API | Sistem pelanggan sendiri memanggil API | [Akses API](api.md) |

Anggota tim juga dapat memasukkan tiket secara manual, misalnya untuk mencatat panggilan telepon.

## Halaman Connections

Setiap saluran dikonfigurasi di **System settings › Connections**. Halaman ini dikelompokkan berdasarkan fungsinya:

| Kelompok | Isinya |
| --- | --- |
| **Ticket channels** | Saluran tempat pelanggan dapat mengirim tiket: portal pelanggan, email, formulir web, setiap platform chat, dan akses API |
| **Ticket push** | Bot yang mendorong tiket baru dan tiket melewati SLA ke grup tim Anda; lihat [Ticket push](ticket-push.md) |
| **Tasks** | GitHub, Linear, Jira, dan NocoBase Studio, untuk membuat atau mengikuti issue eksternal; lihat [Mengikuti issue eksternal](tasks-and-approvals.md#follow-external-issues) |
| **Agent reading** | Materi yang hanya boleh dibaca agen, seperti repositori GitHub |

Klik kartu untuk membuka halaman koneksi tersebut: status dan sakelar pengaktifan berada di bagian atas, sementara tab di bawahnya berisi koneksi itu sendiri, masing-masing fiturnya (seperti percakapan dan notifikasi), serta riwayat eksekusinya. Pengaturan koneksi memerlukan izin supervisor.

![Halaman Connections yang menampilkan portal pelanggan, email, formulir web, berbagai platform chat, dan akses API](https://static-docs.nocobase.com/v3/apps/support/connections.webp)

## Saluran di bilah sisi

Di bawah **Support › Channels** pada bilah sisi terdapat operasional harian masing-masing saluran:

- **Mail**: email yang pengirimnya tidak dapat dipastikan oleh sistem menunggu keputusan anggota tim; lihat [Email](mail.md#waiting-mail).
- **Web form**: permintaan yang masuk melalui formulir menunggu konfirmasi anggota tim; lihat [Formulir web](web-form.md).
- **Discord**, **Slack**, **Teams**, **WhatsApp**, **Feishu / Lark**, **WeChat**: daftar grup dan percakapan tiap platform, serta grup yang menunggu untuk ditautkan. Suatu platform hanya tampil setelah terhubung atau sudah memiliki grup.

**Mail** dan **Web form** juga hanya muncul saat sedang digunakan.

<span id="bind-groups-and-chats"></span>
## Menautkan grup dan percakapan

Grup atau percakapan pada platform chat harus **ditautkan** ke sebuah perusahaan sebelum pesannya dapat menjadi tiket perusahaan tersebut. Ketika bot ditambahkan ke grup baru, atau pelanggan baru mengirim pesan, entri tersebut muncul di daftar platform terkait pada bilah sisi dengan status **Not bound**, dan pengguna yang berwenang akan menerima notifikasi (**Group waits to be bound**).

Pilih grup dalam daftar lalu klik **Bind**:

1. Pilih perusahaannya.
2. Secara opsional, pilih **Default contact**.
3. Setelah disimpan, pesan yang masuk selama grup menunggu ditautkan akan menjadi tiket, dan pesan berikutnya diproses seperti biasa.

Saat seseorang berbicara di grup untuk pertama kalinya, sistem mencari kontak dengan nama tersebut di perusahaan terkait, lalu membuat kontak baru jika tidak ditemukan. Anda dapat mengubah kecocokan ini di **Channels** pada detail kontak; lihat [Perusahaan dan kontak](customers.md#contacts).

Grup dalam daftar berstatus **Not bound**, **External** (ditautkan ke perusahaan pelanggan), atau **Internal** (grup milik tim Anda sendiri). Anda dapat memilih **Change binding**, **Unbind**, atau **Remove** untuk grup yang tidak lagi diperlukan.

Menautkan grup termasuk pekerjaan harian, dan izinnya dapat diberikan secara terpisah kepada anggota tim tanpa harus memberi izin pengaturan koneksi; lihat [Peran dan izin](roles-and-permissions.md).

## Ke mana balasan dikirim

Balasan dikirim kembali melalui saluran asal tiket: balasan email kembali ke utas email asli, balasan chat kembali ke grup atau percakapan asli, dan untuk tiket portal serta API, balasan ditampilkan di portal dan tersedia melalui API. Untuk tiket yang digabung, Anda dapat memilih saluran tiket mana yang digunakan untuk mengirim balasan; lihat [Menggabungkan tiket](ticket-page.md#merge-tickets).

Apabila balasan tidak dapat dikirim—misalnya karena jendela balasan platform sudah lewat, grup telah dihapus, atau kotak surat dinonaktifkan—kotak balasan akan menjelaskan alasannya dan pengirim balasan menerima notifikasi (**Reply not delivered**).

## Konfirmasi penerimaan

Tiket baru dapat menerima konfirmasi penerimaan otomatis yang memberi tahu pelanggan bahwa tiket telah diterima beserta nomor tiketnya. Untuk email, aktifkan pada pengaturan kotak surat dukungan; untuk formulir web dan setiap platform chat, aktifkan pada pengaturannya masing-masing; lihat [Konfirmasi penerimaan](settings.md#acknowledgements).
