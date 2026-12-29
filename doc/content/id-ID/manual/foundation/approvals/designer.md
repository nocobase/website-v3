---
title: Desainer alur
minimumEdition: professional
description: Atur formulir, node alur, penangan, izin field, dan notifikasi di desainer persetujuan, periksa dan simulasikan sebelum digunakan, serta pelajari hal yang sebaiknya diserahkan kepada Agen.
---

Kami menyarankan Anda menggunakan Agen terlebih dahulu untuk membangun persetujuan dan menulis logika yang kompleks. Desainer alur melengkapinya dengan pemeriksaan visual dan penyesuaian cepat yang terarah:

- **Memeriksa gambaran menyeluruh terlihat sekilas**: verifikasi cabang perutean, matriks izin field, dan hook event secara langsung melalui diagram alur dan tampilan terstruktur.
- **Melakukan penyesuaian lokal secara cepat dan pasti**: mengganti nama persetujuan, menukar penangan, mengubah satu izin field, menyunting teks notifikasi, atau mengunggah templat cetak Word sering kali lebih cepat dan lebih pasti melalui UI dibandingkan lewat percakapan.
- **Pratinjau dan uji coba langsung**: lihat pratinjau penangan yang terpilih untuk pemohon mana pun, simulasikan jalur pengajuan, dan jalankan pengujian otomatis sebelum rilis.

Desainer alur disediakan oleh edisi Pro; lihat [Pasang Pro](quickstart.md#install-pro-optional).

Pada tab Flows di **System settings › Approvals**, klik sebuah persetujuan untuk membuka desainer, atau klik **New approval** untuk memulai dari awal. Perubahan disimpan secara otomatis ke versi yang ditampilkan di header. Pengeditan memerlukan browser desktop; browser seluler hanya mendukung mode lihat.

## Kapan Anda dapat melakukan perubahan

| Status versi | Dapat diubah? |
| --- | --- |
| Belum pernah menerima permohonan | Ya |
| Sedang digunakan, belum ada permohonan | Ya, berlaku mulai permohonan berikutnya |
| Sudah pernah menerima permohonan | Tidak, salin terlebih dahulu |

Klik **Copy as new version** lalu ubah salinannya. Permohonan baru hanya akan mengikuti versi tersebut setelah manusia memilih untuk [menggunakan versi tersebut](versions.md#switch-and-roll-back).

<span id="basic-information"></span>
## Informasi dasar

- **Nama, ikon, dan kategori**: ubah langsung di bagian atas halaman.
- **Entri mulai**: tulis deskripsi pengajuan dan pilih siapa saja yang dapat memulai persetujuan.
- **Tampilan permohonan**: atur field judul dan ringkasan. Field yang tidak dapat dilihat oleh suatu langkah tidak akan muncul di ringkasannya.
- **Cetak**: tambahkan templat Word milik perusahaan Anda (`.docx`), gunakan variabel untuk mengisi konten persetujuan, lalu atur kapan dan oleh siapa dokumen dapat dicetak. Templat disimpan bersama versi; jika tidak ada templat, dokumen Standard bawaan akan digunakan.

![Tab Basic information, dengan entri mulai dan pengaturan tampilan permohonan](https://static-docs.nocobase.com/v3/manual/foundation/approvals/designer-basic-20261225.webp)

## Field formulir

Klik **Add field** untuk membuat field satu per satu, atau **Import fields from a business table** untuk menyalinnya dari tabel bisnis. Mengimpor hanya menyalin pengaturan field; data permohonan tetap disimpan secara terpisah.

Untuk konten yang terdiri atas beberapa baris, seperti daftar barang pembelian, gunakan field subtabel. Isi baris demi baris, atau pilih data yang sudah ada dari tabel bisnis. Pratinjau dan coba formulir pada tampilan Start form di sebelah daftar.

![Daftar field pada tab Form fields, dengan tampilan Start form di sebelahnya untuk pratinjau dan mencoba formulir](https://static-docs.nocobase.com/v3/manual/foundation/approvals/designer-form-fields-20261225.webp)

## Kanvas alur

Di diagram alur, klik **＋** di antara langkah untuk menambahkan node, lalu klik sebuah node untuk membuka pengaturannya.

![Diagram pada tab Flow design: tinjauan manajer dan tinjauan keuangan berdasarkan nominal, dengan pengaturan node mulai di sebelah kanan](https://static-docs.nocobase.com/v3/manual/foundation/approvals/designer-flow-20261225.webp)

### Jenis node

| Node | Fungsi |
| --- | --- |
| Start | Mengajukan permohonan |
| Approval | Menyetujui, menolak, atau mengembalikan |
| Handling | Mengisi data tertentu lalu melanjutkan |
| Condition branch | Mengambil langkah berbeda berdasarkan kondisi |
| Copy | Memberikan informasi sebagai tembusan |

- Cabang diperiksa dari kiri ke kanan, dan kondisi pertama yang cocok akan diambil. Jika tidak ada yang cocok, cabang bawaan yang digunakan.
- Node Start juga mengatur draf, penarikan permohonan, penggabungan persetujuan berulang, serta perilaku saat penangan kosong (**When no assignee is found** di antarmuka) atau saat penangan adalah pemohon itu sendiri.

<span id="handler-rules"></span>
### Aturan penangan

Pada node persetujuan atau penanganan, klik **Add people**. Anda dapat menggabungkan beberapa opsi sekaligus.

| Kelompok | Opsi | Siapa yang menangani |
| --- | --- | --- |
| Terkait pemohon | Superiors | Atasan langsung, atau N tingkat ke atas |
| Terkait pemohon | Department leaders | Departemen sendiri, atau N tingkat ke atas |
| Terkait pemohon | Department members | Departemen sendiri, atau N tingkat ke atas |
| Orang tertentu | Users with a role | Siapa pun yang memegang peran tersebut saat itu |
| Orang tertentu | Specific users | Pengguna yang dipilih, hanya di lingkungan ini |
| Orang tertentu | Leaders or members of specific departments | Orang-orang di departemen yang dipilih |
| Dari formulir | User field | Siapa pun yang dipilih pemohon di formulir |

- Ketika sebuah departemen tidak memiliki kepala, **When nobody leads it** menentukan apakah sistem akan **Look further up** atau **Treat as vacant**. Jika pemohon adalah kepala departemen itu sendiri, kepala departemen di atasnya yang akan menangani permohonan.
- Memilih berdasarkan departemen atau atasan memerlukan plugin departemen dan departemen utama bagi pemohon. Opsi **Direct superiors first** juga memerlukan fitur atasan langsung dari edisi Enterprise.
- Klik **Preview users** lalu pilih seseorang pada Preview as if started by untuk melihat siapa yang akan menangani permohonan orang tersebut dan bagaimana penangan tersebut ditemukan.

![Pengaturan node tinjauan manajer: menu Add people yang terbuka dengan tiga kelompok opsi, di sebelah Preview users](https://static-docs.nocobase.com/v3/manual/foundation/approvals/designer-assignee-20261225.webp)

> [!NOTE]
> Pertahankan persetujuan yang memilih penangan berdasarkan departemen atau atasan di dalam desainer pada lingkungan target. Pemeriksaan offline dan build repositori tidak memuat plugin departemen serta ID departemen berbeda di tiap lingkungan, sehingga aturan ini tidak dapat di-build bersama repositori aplikasi; lihat [Isolasi lingkungan untuk alur dan penangan](reference/files.md#isolasi-lingkungan-untuk-alur-dan-penangan).

<span id="replace-a-person"></span>
### Mengganti seseorang

Saat seseorang berganti jabatan, klik **Replace a person** pada tampilan Node list untuk menukar pengguna tersebut dengan orang lain di setiap node yang mencantumkannya secara langsung.

- Hanya versi yang sedang dibuka yang berubah. Versi lain dan persetujuan lain tidak terpengaruh.
- Hanya orang yang disebut secara langsung yang diganti. Peran dan departemen tetap seperti semula.
- Permohonan yang sedang berjalan tetap berada pada penangan aslinya; gunakan [serah terima tugas](manage.md#task-handover) jika diperlukan.

### Metode persetujuan

Saat beberapa orang menyetujui secara bersamaan, tentukan syarat agar langkah dianggap disetujui:

| Metode | Syarat dianggap disetujui |
| --- | --- |
| Any one | Satu orang menyetujui |
| Everyone | Semua menyetujui, dapat diatur berurutan |
| By ratio or by count | Rasio atau jumlah yang Anda tentukan tercapai |

### Tindakan yang diizinkan dan jangkauan orang

Atur satu per satu apakah langkah ini dapat menolak, mengembalikan, mengalihkan, mendelegasikan, dan menambahkan penandatangan, serta apakah komentar wajib diisi. Jika aplikasi memiliki [tindakan persetujuan kustom](reference/extensions.md#tindakan-persetujuan-kustom), aktifkan juga di sini.

Klik **Set people** untuk membatasi siapa yang dapat menerima pengalihan, ditambahkan sebagai penandatangan, atau mengambil alih tugas melalui penugasan ulang administrator dan serah terima tugas. Anda dapat menetapkan jangkauan bawaan untuk seluruh persetujuan pada node Start (termasuk **Exclude the applicant**) dan menimpanya pada langkah tertentu; "Specific users" dalam jangkauan disimpan terpisah di tiap lingkungan.

![Tindakan yang diizinkan pada node tinjauan keuangan: menolak, mengembalikan, tindakan kustom, mengalihkan dengan jangkauan orang, delegasi, dan menambah penandatangan](https://static-docs.nocobase.com/v3/manual/foundation/approvals/designer-actions-20261225.webp)

### Izin field

Pada tab Fields di sebuah node, atur setiap field menjadi tersembunyi, hanya-baca, dapat diedit, atau wajib diisi.

- Pengaturan saat memulai permohonan dan saat merevisi setelah dikembalikan diatur secara terpisah.
- Field baru secara bawaan dapat diedit saat memulai dan merevisi, serta hanya-baca di langkah lainnya. Atur field rahasia menjadi tersembunyi pada langkah yang tidak boleh melihatnya.
- Semua orang di langkah yang sama melihat field yang sama. Pisahkan menjadi dua langkah jika orang-orang perlu melihat konten yang berbeda.

![Tab Fields pada node tinjauan keuangan, tempat setiap field dapat diatur menjadi tersembunyi, hanya-baca, dapat diedit, atau wajib diisi](https://static-docs.nocobase.com/v3/manual/foundation/approvals/designer-permissions-20261225.webp)

### Halaman node kustom

Untuk tata letak kolom, pengelompokan, atau petunjuk langsung, klik **Customize the interface with the Agent** pada tab Interface di node, atau minta Agen lokal mengelolanya. Untuk izin, pratinjau, dan batasan, lihat [Batasan dan fallback halaman formulir kustom](reference/form-pages.md) (untuk penyiapan host dan API developer, lihat [Pengembangan halaman formulir kustom](reference/form-pages.md)).

Jika halaman kustom gagal dimuat, formulir standar akan digunakan secara otomatis agar penangan tetap dapat menyelesaikan persetujuan.

<span id="notification-overrides"></span>
## Penimpaan notifikasi

Tanpa pengaturan khusus, persetujuan menggunakan [notifikasi bawaan](manage.md#default-notifications) aplikasi. Untuk mengubah penerima, kanal, atau teksnya, timpa pengaturan di salah satu dari dua tempat berikut:

- **Seluruh persetujuan**: tab Notifications di desainer.
- **Satu langkah**: tab Notifications pada node, yang diprioritaskan di atas pengaturan seluruh persetujuan.

Gunakan **Insert variable** untuk menyisipkan judul permohonan, nama langkah, atau komentar. Pratinjau di bawahnya menggunakan data contoh. Simpan teks untuk setiap bahasa secara terpisah.

![Tab Notifications, menampilkan daftar penerima, kanal, dan sumber teks berdasarkan event](https://static-docs.nocobase.com/v3/manual/foundation/approvals/designer-notifications-20261225.webp)

## Tampilan Events dan Code

Desain alur memiliki dua tampilan tambahan untuk memeriksa persetujuan. Keduanya hanya tersedia di desainer Pro; Community hanya menyediakan diagram hanya-baca dan daftar node.

Sumber pada kedua tampilan ini bersifat hanya-baca, jadi serahkan perubahan hook event dan logika kode kepada Agen online atau lokal. Hanya `flow.json` yang dapat disesuaikan melalui panel node di sebelah kanan.

- **Events**: menampilkan daftar hal yang dilakukan persetujuan secara otomatis pada setiap momen serta tabel yang dibaca atau ditulis. Aktifkan **Defined only** untuk menyembunyikan momen yang tidak digunakan. Untuk mengubahnya, klik **Ask the Agent to change it**; lihat [Mekanisme dan batasan hook data bisnis](reference/hooks.md) untuk momen pemicu dan poin pemeriksaan.
- **Code**: menampilkan setiap file milik persetujuan, lengkap dengan pencarian dan perbandingan terhadap versi saat ini; lihat [Tata letak paket persetujuan](reference/files.md) untuk fungsi setiap file. Ketika `flow.json` dibuka, pengaturan node yang sesuai muncul di sebelah kanan.

![Tampilan Events, menampilkan tindakan otomatis berdasarkan momen, lengkap dengan pemicu dan tabel yang dibaca atau ditulis](https://static-docs.nocobase.com/v3/manual/foundation/approvals/approvals-events-20261225.webp)

## Sebelum digunakan

1. **Selesaikan item pemeriksaan**: bagian header menunjukkan berapa banyak item yang masih perlu ditangani. Buka daftarnya untuk menuju tiap item dan memperbaikinya. Untuk item yang memerlukan perubahan kode, klik **Fix with Agent**.
2. **Simulasikan**: masukkan beberapa set data yang umum untuk melihat langkah mana saja yang dilalui dan siapa yang menanganinya. Simulasi tidak membuat permohonan nyata.
3. **Jalankan pengujian**: buka **More actions › Test results** lalu klik **Run tests** untuk memastikan aturan yang ada tetap berlaku.

Setelah semuanya lulus, klik **Use this version**; untuk langkah lengkap perbandingan, pergantian versi, dan rollback, lihat [Verifikasi sebelum digunakan](versions.md#verifikasi-sebelum-digunakan).

![Simulasi pengajuan: setelah Anda memasukkan data, langkah dan penangan yang dilalui akan ditampilkan](https://static-docs.nocobase.com/v3/manual/foundation/approvals/approvals-sim-20261225.webp)

## Desainer atau Agen

| Lakukan di desainer | Serahkan kepada Agen |
| --- | --- |
| Nama, deskripsi, templat cetak | Persetujuan baru dan perubahan besar |
| Menambah dan menghapus field serta node | Kondisi yang melibatkan beberapa field |
| Penangan dan izin field | Validasi, perhitungan otomatis |
| Kanal dan teks notifikasi | Memperbarui data bisnis |
| Pratinjau, simulasi, dan pengujian | Halaman kustom dan tindakan kustom |

Untuk cara memberikan instruksi, lihat [Merancang dengan Agen](design-with-agent.md).
