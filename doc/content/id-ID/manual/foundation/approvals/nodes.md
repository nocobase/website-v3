---
title: Jenis node
description: "Jenis node persetujuan NocoBase 3: mulai, persetujuan, penanganan, cabang kondisi, tembusan, dan sub-alur, termasuk aturan penangan, pemungutan suara, tindakan, dan izin field."
---

Alur persetujuan disusun dari berbagai jenis node. Di desainer Pro, klik **+** di antara langkah pada kanvas, atau minta Agen lokal/online mengonfigurasinya di `flow.json`.

## Mulai

Node Mulai menentukan siapa yang dapat mengajukan permohonan serta aturan global alur:

- **Pengaju dan draf**: izinkan semua pengguna atau peran/orang tertentu, serta aktifkan penyimpanan draf.
- **Aturan penarikan kembali**: tentukan kapan pengaju dapat menarik kembali permohonan berjalan (secara default hanya sebelum ada yang bertindak; transfer dan penambahan penanda tangan dihitung sebagai tindakan).
- **Deduplikasi (Pro+)**: gabungkan persetujuan berulang oleh orang yang sama.
- **Penangan kosong dan pengaju sebagai penangan**: atur perilaku saat tidak ada penangan (gagal, alihkan ke admin, atau setujui otomatis) dan saat penangan adalah pengaju sendiri.

## Persetujuan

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
> Pertahankan persetujuan yang memilih penangan berdasarkan departemen atau atasan di dalam desainer pada lingkungan target. Pemeriksaan offline dan build repositori tidak memuat plugin departemen serta ID departemen berbeda di tiap lingkungan, sehingga aturan ini tidak dapat di-build bersama repositori aplikasi; lihat [Isolasi lingkungan untuk alur dan penangan](../../../develop/app/approvals/definition.md#isolasi-lingkungan-untuk-alur-dan-penangan).

<span id="replace-a-person"></span>

### Metode persetujuan

Saat beberapa orang menyetujui secara bersamaan, tentukan syarat agar langkah dianggap disetujui:

| Metode | Syarat dianggap disetujui |
| --- | --- |
| Any one | Satu orang menyetujui |
| Everyone | Semua menyetujui, dapat diatur berurutan |
| By ratio or by count | Rasio atau jumlah yang Anda tentukan tercapai |

### Tindakan yang diizinkan dan jangkauan orang

Atur satu per satu apakah langkah ini dapat menolak, mengembalikan, mengalihkan, mendelegasikan, dan menambahkan penandatangan, serta apakah komentar wajib diisi. Jika aplikasi memiliki [tindakan persetujuan kustom](../../../develop/app/approvals/extensions.md#tindakan-persetujuan-kustom), aktifkan juga di sini.

Klik **Set people** untuk membatasi siapa yang dapat menerima pengalihan, ditambahkan sebagai penandatangan, atau mengambil alih tugas melalui penugasan ulang administrator dan serah terima tugas. Anda dapat menetapkan jangkauan bawaan untuk seluruh persetujuan pada node Start (termasuk **Exclude the applicant**) dan menimpanya pada langkah tertentu; "Specific users" dalam jangkauan disimpan terpisah di tiap lingkungan.

![Tindakan yang diizinkan pada node tinjauan keuangan: menolak, mengembalikan, tindakan kustom, mengalihkan dengan jangkauan orang, delegasi, dan menambah penandatangan](https://static-docs.nocobase.com/v3/manual/foundation/approvals/designer-actions-20261225.webp)

### Izin field

Pada tab Fields di sebuah node, atur setiap field menjadi tersembunyi, hanya-baca, dapat diedit, atau wajib diisi.

- Pengaturan saat memulai permohonan dan saat merevisi setelah dikembalikan diatur secara terpisah.
- Field baru secara bawaan dapat diedit saat memulai dan merevisi, serta hanya-baca di langkah lainnya. Atur field rahasia menjadi tersembunyi pada langkah yang tidak boleh melihatnya.
- Semua orang di langkah yang sama melihat field yang sama. Pisahkan menjadi dua langkah jika orang-orang perlu melihat konten yang berbeda.

![Tab Fields pada node tinjauan keuangan, tempat setiap field dapat diatur menjadi tersembunyi, hanya-baca, dapat diedit, atau wajib diisi](https://static-docs.nocobase.com/v3/manual/foundation/approvals/designer-permissions-20261225.webp)

## Penanganan

Node Penanganan digunakan untuk melengkapi isian formulir atau menjalankan tugas bisnis tertentu, bukan pemungutan suara setuju/tolak.

- Menggunakan aturan penangan dan izin field yang sama dengan node Persetujuan.
- Penangan melengkapi field yang dapat diedit lalu mengklik **Selesai** (komentar opsional secara default) untuk melanjutkan ke langkah berikutnya; pengembalian juga dapat diaktifkan bila perlu.

## Cabang kondisi

Node Cabang kondisi mengevaluasi syarat dari kiri ke kanan dan memilih cabang pertama yang terpenuhi:

- Ekspresi dapat merujuk field formulir (`values.<field>`), atribut pengaju, atau hasil langkah sebelumnya.
- Selalu pertahankan cabang default di bagian akhir agar permohonan yang tidak cocok dengan syarat eksplisit tetap memiliki jalur.

## Tembusan (CC)

Node Tembusan (CC) memberi tahu pihak terkait tanpa menghambat jalannya alur:

- Penerima dapat berupa peran, pengguna tertentu, pengaju, atau anggota/pimpinan departemen (Pro+ dengan plugin departemen).
- Langkah CC hanya mendukung izin field **tersembunyi** atau **hanya baca**; field rahasia yang disembunyikan tidak tampil di halaman maupun isi notifikasi.
- Penerima membaca permohonan di **Tembusan untuk saya** lalu mengklik **Tandai sudah dibaca**.

## Sub-alur

<span class="edition-badge professional" title="Tersedia di edisi Professional dan Enterprise">Professional+</span>

Ketika sebuah langkah perlu menunggu pemeriksaan kepatuhan eksternal, sub-proses paralel, atau alur bersarang sebelum melanjutkan persetujuan utama, plugin dapat mendaftarkan jenis node kustom pada mesin persetujuan dan melanjutkan langkah setelah sub-proses selesai. Lihat [Pengembangan › Pengembangan ekstensi](../../../develop/app/approvals/extensions.md#node-alur-kustom).
