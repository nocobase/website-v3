---
title: "Software dan lisensi"
description: "Kelola produk software beserta lisensinya di NocoITAM: lisensi permanen dan langganan, seat yang ditugaskan ke karyawan atau perangkat, tanggal perpanjangan dan berakhirnya pemeliharaan, serta pemeriksaan seat berlebih atau tak terpakai."
---

Lisensi software adalah hak penggunaan atas produk software yang telah Anda beli. Ada dua jenis lisensi:

- **Perpetual**: dibeli putus. Lisensinya sendiri tidak pernah kedaluwarsa; hanya masa pemeliharaannya yang berakhir.
- **Subscription**: dibayar bulanan, triwulanan, atau tahunan, lalu diperpanjang secara otomatis atau berakhir pada tanggal perpanjangan. Lisensi dengan masa berlaku tetap juga dicatat sebagai langganan.

Kedua jenis ini dikelola dalam daftar **Entitlements**; lisensi permanen dan langganan tidak dipisah ke dua daftar yang berbeda.

## Produk software

Produk software mencatat software apa yang Anda beli. Produk disimpan di **Reference data › Software products**, lengkap dengan nama, kategori, produsen, dan metode penyediaan (on-premises, SaaS, atau keduanya). Saat membuatnya, cukup tulis nama vendor dan produk, misalnya "Figma Professional", lalu AI akan melengkapi sisanya agar Anda periksa dan simpan; lihat [Data referensi](master-data.md).

Satu produk software dapat memiliki beberapa lisensi software, misalnya dua batch pembelian di tahun berbeda, atau langganan terpisah untuk dua departemen. Kategori dan produsen lisensi mengikuti produk software-nya dan tidak perlu diisi ulang. Tab **Entitlements** pada halaman produk software menampilkan semua lisensi software miliknya.

## Lisensi software dan seat

Saat membuat lisensi software, pilih produk software dan jenis lisensinya, lalu tentukan **Licensing model**:

| Model lisensi | Seat diberikan ke | Seat dihitung |
| --- | --- | --- |
| **Per user** | Karyawan | Ya |
| **Per device** | Perangkat | Ya |
| **Site license** | Tidak ditugaskan | Tidak |
| **Free** | Tidak ditugaskan | Tidak |

**Total seats** diisi saat lisensi software dibuat dan tidak dapat diedit secara langsung setelahnya. Jumlahnya hanya berubah melalui dua cara:

- Saat PO [diterima](purchases.md#receiving), seat yang dibeli ditambahkan ke lisensi software yang sudah ada atau dibuatkan lisensi baru.
- Untuk perubahan di luar pembelian, gunakan **Adjust seats**: masukkan berapa banyak seat yang ditambah atau dikurangi beserta alasannya, dan perubahannya tercatat di riwayat. Jumlah seat yang sudah ditugaskan menjadi batas bawah; tarik kembali seat terlebih dahulu sebelum mengurangi di bawah angka tersebut.

Pada tab **Seats** di halaman lisensi software, pilih **Assign seat** lalu pilih karyawan atau perangkat, sesuai model lisensinya. Seat langganan juga dapat mencatat akun; masukkan karyawan, akun, atau keduanya. Setiap seat dapat memiliki kunci lisensi sendiri; jika tidak diisi, seat menggunakan **Shared key** milik lisensi tersebut. Kunci disembunyikan secara default; pilih **Show key** saat Anda memerlukannya. Jika seat tidak lagi diperlukan, pilih **Reclaim**.

Saat pemegang seat keluar dari perusahaan, seat miliknya ditandai "Left" di tab **Seats**, dan halaman lisensi software akan menampilkan pengingat untuk menarik kembali seluruh seat tersebut. Anda juga dapat menariknya kembali bersamaan dengan aset lainnya melalui **In their name** pada halaman karyawan tersebut; lihat [Offboarding dan serah terima](people.md#offboarding-and-handover).

## Langganan dan perpanjangan

Biaya langganan ditentukan oleh **Billing**, **Billing cycle**, dan **Unit price**:

- **Per seat**: harga satuan adalah harga satu seat per siklus tagihan.
- **Flat fee**: harga satuan adalah harga total per siklus tagihan. Langganan lisensi situs dan gratis ditagih sebagai flat fee.

Dari data tersebut, sistem menghitung **Annualised cost** berdasarkan jumlah seat yang dibeli, bukan jumlah seat yang ditugaskan.

**Renewal date** adalah tanggal berakhirnya siklus berjalan, sedangkan **Auto-renews** menentukan apa yang terjadi pada tanggal tersebut:

- Jika aktif, penyedia akan menagih Anda secara otomatis pada tanggal perpanjangan, dan setelah tanggal itu lewat, sistem memajukan tanggalnya satu siklus.
- Jika nonaktif, langganan berakhir pada tanggal perpanjangan. Jika masih ada yang memegang seat setelah langganan berakhir, peringatan "Subscriptions ended but still holding seats" akan ditampilkan.

**Needs attention** pada [Workbench](workbench-and-reports.md#needs-attention) memberikan peringatan dini untuk tiga jenis masa berakhir, masing-masing dengan tindak lanjut yang berbeda:

| Pengingat | Yang perlu dilakukan |
| --- | --- |
| **Subscriptions auto-renewing within N days** | Anda akan ditagih secara otomatis. Jika tidak ingin memperpanjang, batalkan sekarang. Perpanjangan bulanan tidak disertakan |
| **Subscriptions ending within N days** | Perpanjangan otomatis nonaktif, sehingga layanan berhenti pada tanggal tersebut. Jika ingin tetap menggunakannya, perpanjang sekarang |
| **Perpetual maintenance ending within N days** | Lisensinya sendiri tidak kedaluwarsa; yang berhenti hanyalah dukungan dan pembaruan |

Menjelang perpanjangan, kartu pengingat juga menampilkan jumlah seat yang sedang dipakai dan seat yang masih dipegang karyawan yang keluar, guna membantu Anda memutuskan berapa banyak seat yang perlu diperpanjang. Berapa hari sebelumnya peringatan muncul diatur di [ambang batas pengingat](settings.md#reminder-thresholds).

## Pemeriksaan kepatuhan

Setiap kali seat ditugaskan atau ditarik kembali, sistem menghitung ulang status **Compliance** pada lisensi software tersebut:

| Status | Arti |
| --- | --- |
| **Compliant** | Jumlah seat yang ditugaskan tidak melebihi yang dimiliki, dan jumlah seat kosong tidak terlalu banyak |
| **Over-allocated** | Jumlah seat yang ditugaskan melebihi jumlah yang dimiliki |
| **Idle** | Proporsi seat yang belum ditugaskan terhadap total melebihi ambang batas (**Idle seat ratio**) |

Lisensi software yang tidak menghitung seat (lisensi situs, gratis) selalu berstatus patuh. Lisensi yang kelebihan alokasi dan langganan dengan terlalu banyak seat tak terpakai muncul di **Needs attention**; laporan **Software compliance** di [Laporan](workbench-and-reports.md#reports) merinci jumlah seat tiap lisensi dan berapa yang ditugaskan, termasuk yang berlebih maupun yang tak terpakai.

Pemeriksaan kepatuhan hanya membandingkan seat yang dibeli dengan seat yang ditugaskan. NocoITAM tidak memindai software yang terpasang di perangkat dan tidak mengukur pemakaian aktual dari setiap seat.
