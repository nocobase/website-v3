---
title: "Menghubungkan Intune dan Jamf"
description: "Hubungkan Microsoft Intune dan Jamf Pro ke NocoITAM untuk menyinkronkan daftar perangkat setiap malam, menautkannya ke daftar aset berdasarkan nomor seri, dan menangani selisih pada MDM review."
---

NocoITAM dapat terhubung ke platform manajemen perangkat (MDM): Microsoft Intune dan Jamf Pro. Setelah terhubung, NocoITAM membaca daftar perangkat dari platform tersebut setiap malam, menautkan setiap perangkat ke daftar aset berdasarkan nomor seri, dan menampilkan daftar selisih di antara keduanya. Sinkronisasi ini bersifat baca-saja (read-only): tidak mengubah daftar aset maupun data di MDM.

## Menghubungkan platform

Buka **System settings › Business settings › MDM**, lalu di bawah **MDM sync** klik **Connect** di samping platform yang diinginkan.

| Platform | Siapkan terlebih dahulu di platform | Isi kolom berikut |
| --- | --- | --- |
| Intune | Daftarkan aplikasi di Entra ID, berikan izin aplikasi Microsoft Graph `DeviceManagementManagedDevices.Read.All` dengan persetujuan admin, lalu buat client secret | **Directory (tenant) ID**, **Client ID**, **Client secret** |
| Jamf Pro | Di Jamf Pro pada "Settings › System › API roles and clients", buat peran yang hanya memiliki hak akses Read Computers dan Read Mobile Devices, lalu buat API client menggunakan peran tersebut (memerlukan Jamf Pro 10.49 atau lebih baru) | **Jamf Pro address**, **Client ID**, **Client secret** |

**Test connection** akan masuk dan membaca halaman pertama daftar perangkat tanpa menyimpan apa pun; jika berhasil, sistem akan menampilkan jumlah perangkat yang terbaca. Jika semuanya sudah benar, klik **Save**.

- Client secret disimpan dalam bentuk terenkripsi dan tidak ditampilkan lagi; saat mengedit koneksi, biarkan kosong untuk mempertahankan secret yang tersimpan. Enkripsi memerlukan pengaturan `secrets.keys` pada file `config.yml` server; tanpanya, halaman tidak dapat menyimpan secret.
- Koneksi juga dapat ditulis di bawah `deviceSync.intune` dan `deviceSync.jamf` pada `config.yml`, atau disediakan melalui variabel lingkungan `INTUNE_TENANT_ID`, `INTUNE_CLIENT_ID`, `INTUNE_CLIENT_SECRET`, `JAMF_URL`, `JAMF_CLIENT_ID`, dan `JAMF_CLIENT_SECRET`. Jika demikian, file konfigurasi yang menjadi acuan, dan halaman pengaturan bersifat baca-saja.
- **Disconnect** menghapus koneksi dan secret yang tersimpan. Catatan perangkat yang sudah tersinkronisasi tetap dipertahankan, dan platform tidak lagi disinkronkan.

Melihat status sinkronisasi dan mengklik **Sync now** memerlukan izin pengaturan bisnis, yang secara bawaan dimiliki oleh **IT Asset Manager** dan **IT Support**.

> [!NOTE]
> Koneksi Intune telah diverifikasi pada tenant nyata. Koneksi Jamf Pro dibangun berdasarkan API publik Jamf dan belum diverifikasi pada lingkungan nyata.

Saat [data demo](demo-data.md) telah ditambahkan dan belum ada platform nyata yang terhubung, Intune dan Jamf tampil sebagai koneksi **Demo data**: **Sync now** akan memutar ulang data demo tanpa terhubung ke platform nyata. Klik **Connect** untuk menggantinya dengan koneksi nyata.

## Sinkronisasi dan pencocokan

Sinkronisasi berjalan otomatis setiap hari pukul 01.30, dan Anda juga dapat mengklik **Sync now** di halaman pengaturan MDM. Riwayat eksekusinya juga muncul di bawah **Device sync** pada **System settings › Schedules**. **Latest sync** menampilkan hasil beserta jumlahnya: berapa banyak perangkat yang dibaca, ditambahkan, ditautkan, dan berapa banyak yang berstatus **No longer reported**.

| Hasil | Arti |
| --- | --- |
| **Succeeded** | Seluruh perangkat berhasil dibaca |
| **Stopped part way** | Terjadi kesalahan di tengah proses; kali ini tidak ada perangkat yang dihitung sebagai tidak lagi dilaporkan, agar satu gangguan jaringan tidak membuat semua perangkat tampak "menghilang" |
| **Failed** | Misalnya, proses masuk ditolak (periksa alamat, tenant ID, client ID, dan secret), ada izin yang kurang, atau platform tidak dapat dijangkau (akan dicoba lagi malam ini) |

Aturan pencocokan:

- **Berdasarkan nomor seri**: huruf besar/kecil serta spasi di awal atau akhir diabaikan; nomor seri placeholder seperti "To be filled by O.E.M." atau angka nol semua tidak dicocokkan. Perangkat tidak dicocokkan berdasarkan nama perangkat atau alamat MAC.
- Jika tepat satu perangkat di daftar aset memiliki nomor seri tersebut, perangkat ditautkan secara otomatis; jika beberapa perangkat memilikinya, catatan ditandai **Serial on several devices** agar dipilih secara manual.
- Setelah ditautkan, tautan mengikuti ID perangkat di platform, sehingga tetap tersambung meskipun nomor serinya berubah di kemudian hari. Tautan yang Anda buat secara manual, serta perangkat yang Anda pilih **Unlink**, akan tetap dipertahankan pada sinkronisasi berikutnya.
- Pengguna utama (primary user) di MDM dicocokkan dengan karyawan di daftar aset berdasarkan email, hanya jika tepat satu orang memiliki email tersebut.
- Perangkat yang ditandai MDM sebagai perangkat pribadi (bring your own device) dikecualikan dari semua pemeriksaan selama **Ignore personal devices** diaktifkan.

Setelah platform terhubung, informasi MDM tampil di tempat-tempat berikut:

- Grup **Management platform** pada **halaman perangkat**: model, sistem operasi, pengguna utama, kepatuhan, enkripsi, dan waktu sinkronisasi terakhir yang dilaporkan platform, serta tautan untuk membuka perangkat di konsol Intune atau Jamf. Selisih ditandai di sini, lengkap dengan tombol untuk membuka operasi pemindahan, penugasan, dan lainnya.
- **Daftar perangkat**: kolom **Last sync**, filter **Sync status** (On a platform, Unmanaged, Silent), dan tombol **MDM review** beserta angkanya di bagian atas daftar.
- **Karyawan yang keluar**: perangkat yang masih online dengan karyawan yang keluar sebagai pengguna utamanya ditampilkan di bagian atas tab **In their name** milik mereka, dan juga ditandai pada kartu karyawan yang keluar di **Workbench**. Lihat [Karyawan](people.md).

<span id="mdm-review"></span>
## Tinjauan MDM

Halaman **MDM review** menampilkan daftar selisih antara daftar aset dan MDM. Buka melalui menu **Assets › Devices › MDM review**, atau melalui **View details** pada kolom tinjauan MDM di **Workbench**. Melihat halaman ini memerlukan izin untuk melihat perangkat.

| Tab | Yang ditampilkan | Cara menanganinya |
| --- | --- | --- |
| **Mismatched** | Perangkat di kedua sisi yang memiliki selisih: **Silent** (perangkat yang sedang dipakai terlalu lama tidak tersinkronisasi), **Other user** (pengguna utama di MDM berbeda dengan pengguna di daftar aset), **Status differs** (tidak berstatus dipakai di daftar aset, tetapi baru-baru ini online di MDM) | Buka operasi pemindahan, penugasan, kembalikan ke In stock, atau tandai hilang pada perangkat; atau pilih **Ignore** di menu ⋮ untuk mempertahankan data daftar aset |
| **Only in MDM** | Perangkat yang ada di MDM tetapi tidak ada di daftar aset | **Register**, **Link to a device**, atau **Keep off the register** |
| **Only on the register** | Perangkat yang sedang dipakai di daftar aset, termasuk dalam kategori terkelola, tetapi tidak dilaporkan oleh MDM mana pun | Daftarkan ke MDM, atau tandai **Not to be managed** beserta alasannya |

- **Register** membuka formulir perangkat baru dengan model, lokasi penyimpanan, dan pengguna yang sudah terisi dari MDM serta nomor seri yang terkunci; setelah disimpan, perangkat langsung tertaut.
- Catatan yang sudah Anda tangani tidak pernah hilang: catatan berstatus **Ignored**, **Kept off the register**, **Not to be managed**, **Settled** (ditautkan manual, atau didaftarkan dalam 30 hari terakhir), dan **Long silent** ditampilkan di bawah masing-masing tab, dan **Restore** mengembalikannya untuk ditinjau lagi. Selisih yang diabaikan akan muncul kembali jika laporan MDM berubah; perangkat yang ditandai tidak dikelola akan kehilangan tanda tersebut begitu muncul di MDM.
- Tombol pada setiap baris bergantung pada izin perangkat Anda: menautkan, melepas tautan, mengabaikan, dan menandai tidak dikelola memerlukan izin mengedit perangkat; mendaftarkan dan mengecualikan dari daftar aset memerlukan izin membuat perangkat.

Ambang batas yang digunakan tab-tab tersebut untuk menilai selisih berada di bawah **Review rules** pada halaman pengaturan MDM:

| Pengaturan | Bawaan | Fungsi |
| --- | --- | --- |
| **Days without contact before a device in use is silent** | 30 | Melewati jumlah hari ini, perangkat ditandai **Silent** |
| **Days within which contact contradicts an off-duty status** | 7 | Perangkat berstatus stok, dalam perbaikan, atau dihapus yang tercatat online dalam rentang hari ini ditandai **Status differs** |
| **Managed categories** | Laptop, Desktop, Mobile phone | Perangkat yang sedang dipakai dalam kategori ini (beserta subkategorinya) seharusnya muncul di MDM |
| **Ignore personal devices** | Aktif | Perangkat yang ditandai MDM sebagai perangkat pribadi dikecualikan dari tinjauan |

Selisih pada **MDM review** dapat diserahkan kepada [MDM difference follow-up](mdm-follow-up.md), yang menyusunnya menjadi rencana penanganan.
