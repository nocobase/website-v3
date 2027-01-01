---
title: Jenis node
description: "Jenis node persetujuan NocoBase 3: mulai, persetujuan, penanganan, cabang kondisi, persetujuan paralel, tembusan, dan sub-alur, termasuk aturan penangan, pemungutan suara, tindakan, dan izin field."
---

Alur persetujuan disusun dari berbagai jenis node. Di desainer Pro, klik **+** di antara langkah pada kanvas, atau minta Agen lokal/online mengonfigurasinya di `flow.json`.

## Mulai

Node Mulai menentukan siapa yang dapat mengajukan permohonan serta aturan global alur:

- **Pengaju dan draf**: izinkan semua pengguna atau peran/orang tertentu, serta aktifkan penyimpanan draf.
- **Aturan penarikan kembali**: tentukan kapan pengaju dapat menarik kembali permohonan berjalan (secara default hanya sebelum ada yang bertindak; transfer dan penambahan penanda tangan dihitung sebagai tindakan).
- **Deduplikasi (Pro+)**: gabungkan persetujuan berulang oleh orang yang sama.
- **Penangan kosong dan pengaju sebagai penangan**: atur perilaku saat tidak ada penangan (**When no handler is found**: gagal, alihkan ke admin untuk ditugaskan, atau setujui otomatis) dan saat penangan adalah pengaju sendiri. Persetujuan yang dibuat di desainer Pro menuliskan `"onEmpty": "admin"` secara bawaan; versi lama yang tidak menyertakan `onEmpty` tetap gagal dengan `NO_ASSIGNEE` meskipun sudah upgrade ke Pro alih-alih berubah secara diam-diam.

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
| Orang tertentu | Leaders or members of specific departments | Orang-orang di departemen yang dipilih, hanya di lingkungan ini |
| Dari formulir | User field | Siapa pun yang dipilih pemohon di formulir |

- Ketika sebuah departemen tidak memiliki kepala, **When nobody leads it** menentukan apakah sistem akan **Look further up** atau **Treat as vacant**. Jika pemohon adalah kepala departemen itu sendiri, kepala departemen di atasnya yang akan menangani permohonan.
- Memilih berdasarkan departemen atau atasan memerlukan plugin departemen dan departemen utama bagi pemohon. Opsi **Direct superiors first** juga memerlukan fitur atasan langsung dari edisi Enterprise. Di Community, [Agen lokal](agent.md#konfigurasi-persetujuan-dengan-agen-lokal) mengatur aturan ini dalam paket persetujuan; dengan Pro, Anda juga dapat memilihnya di desainer.
- **Penangan per lingkungan**: **Specific users** dan departemen yang dipilih berdasarkan nama di desainer disimpan hanya untuk lingkungan saat ini dan tidak disertakan dalam `flow.json` yang diekspor. Pengguna dengan izin "Configure approval participants" dapat mengganti penangan bawaan langkah mana pun di lingkungan saat ini; langkah tersebut menampilkan **Modified in this environment** dan menyediakan **Restore default**.
- Klik **Preview users** lalu pilih seseorang pada Preview as if started by untuk melihat siapa yang akan menangani permohonan orang tersebut dan bagaimana penangan tersebut ditemukan.

![Pengaturan node tinjauan manajer: menu Add people yang terbuka dengan tiga kelompok opsi, di sebelah Preview users](https://static-docs.nocobase.com/v3/manual/foundation/approvals/designer-assignee-20261225.webp)

> [!NOTE]
> Dengan plugin departemen yang aktif, aturan departemen dan atasan relatif (seperti kepala departemen atau atasan langsung pemohon) lolos pemeriksaan offline dan build repositori. Departemen yang dipilih berdasarkan ID tertentu berbeda di setiap lingkungan sehingga sebaiknya dikonfigurasi per lingkungan; lihat [Isolasi lingkungan untuk alur dan penangan](../../../develop/app/approvals/definition.md#isolasi-lingkungan-untuk-alur-dan-penangan).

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

- Ekspresi dapat merujuk field formulir (`values.<field>`), atribut pengaju, atau hasil dan nilai langkah sebelumnya (termasuk jumlah cabang persetujuan paralel dan field keluaran sub-alur; nilai multi-pilih mendukung operator himpunan `contains any` / `contains all` / `contains none of`).
- Selalu pertahankan cabang default di bagian akhir agar permohonan yang tidak cocok dengan syarat eksplisit tetap memiliki jalur.

## Persetujuan paralel

<span class="edition-badge professional" title="Tersedia di edisi Professional dan Enterprise">Professional+</span>

Node **Persetujuan paralel** (`parallel`) meminta beberapa departemen atau peran meninjau permohonan yang sama secara bersamaan lalu menggabungkan keputusannya menjadi satu hasil terpadu (misalnya, tinjauan Hukum, Keuangan, dan Keamanan secara paralel untuk kontrak vendor). Untuk beberapa orang yang menjawab satu langkah tinjauan yang sama, gunakan satu node Persetujuan dengan mode `Everyone` atau pemungutan suara rasio/jumlah; untuk formulir terpisah dengan alurnya sendiri, gunakan [Sub-alur](#sub-alur).

![Node persetujuan paralel di desainer alur: cabang Hukum, Keuangan, dan Keamanan bersyarat di kanvas, dengan pengaturan penggabungan di sebelah kanan](https://static-docs.nocobase.com/v3/manual/foundation/approvals/designer-parallel-20261231.webp)

- **Cabang**: memerlukan minimal dua cabang, masing-masing berisi satu node Persetujuan dengan penangan, metode persetujuan, tindakan yang diizinkan, izin field, event, dan notifikasinya sendiri. Node penanganan, tembusan, cabang kondisi, sub-alur, atau persetujuan paralel bersarang tidak diizinkan di dalam cabang.
- **Kondisi partisipasi**: setiap cabang dapat mendeklarasikan kondisi `when` opsional yang dievaluasi satu kali saat memasuki langkah. Berbeda dengan node Cabang kondisi, kondisi yang tidak dapat dievaluasi (seperti membandingkan field kosong) tetap **menyertakan** cabang tersebut dan mencatatnya di Activity agar nilai kosong tidak pernah melewati tinjauan secara diam-diam. Jika tidak ada cabang yang berpartisipasi, langkah dilewati dan alur berlanjut.
- **Aturan penggabungan dan penghentian awal**:
  - **All branches** (`all`, bawaan): setiap cabang yang berpartisipasi harus menyetujui; penolakan pertama langsung menetapkan langkah sebagai tidak disetujui.
  - **Any branch** (`any`): persetujuan cabang pertama meloloskan langkah; langkah hanya gagal jika setiap cabang yang berpartisipasi menolak.
  - **End once the result is certain** (`shortCircuit`, aktif secara bawaan): menutup sisa tugas cabang segera setelah hasil dipastikan; nonaktifkan opsi ini untuk menunggu seluruh cabang yang berpartisipasi selesai.
- **Ketika cabang tidak menyetujui**: pilih apakah akan **menolak** permohonan, **mengembalikannya** ke pemohon, atau **melanjutkan** dengan hasil `rejected` agar cabang berikutnya dapat menindaklanjutinya. Seluruh cabang yang menolak, peninjau, dan komentarnya digabungkan di Progress, Activity, dan notifikasi.
- **Pengembalian dan tugas multi-cabang**: mengembalikan permohonan dari cabang mana pun langsung mengembalikannya ke pemohon atau langkah sebelum node paralel (tidak pernah ke cabang lain). Jika orang yang sama muncul di beberapa cabang, tiap cabang membuat tugas terpisah yang tidak pernah dideduplikasi.
- **Hasil untuk langkah berikutnya**: cabang kondisi dan sub-alur berikutnya dapat membaca hasil paralel (`approved`, `skipped`, atau `rejected`), jumlah cabang yang disetujui/ditolak/total, serta hasil masing-masing cabang.

## Tembusan (CC)

Node Tembusan (CC) memberi tahu pihak terkait tanpa menghambat jalannya alur:

- Penerima dapat berupa peran, pengguna tertentu, atau pemohon. Dengan plugin departemen, penerima juga dapat berupa anggota departemen, kepala departemen, dan atasan.
- Langkah CC hanya mendukung izin field **tersembunyi** atau **hanya baca**; field rahasia yang disembunyikan tidak tampil di halaman maupun isi notifikasi.
- Penerima membaca permohonan di **Tembusan untuk saya** lalu mengklik **Tandai sudah dibaca**.

## Sub-alur

<span class="edition-badge professional" title="Tersedia di edisi Professional dan Enterprise">Professional+</span>

Node **Sub-alur** (`subflow`) memulai persetujuan lain di dalam aplikasi yang sama, menunggunya selesai, lalu melanjutkan, mengembalikan, atau mengakhiri permohonan induk (misalnya, memulai permohonan Kas kecil di tengah persetujuan Perjalanan luar negeri, atau memulai persetujuan Penggunaan stempel di tengah alur kontrak).

![Node sub-alur di desainer alur: mengonfigurasi persetujuan target, pemohon, mode mulai, dan pemetaan field masukan](https://static-docs.nocobase.com/v3/manual/foundation/approvals/designer-subflow-20261231.webp)

- **Persetujuan target**: pilih persetujuan mana pun di aplikasi yang sama yang memiliki versi aktif yang dapat digunakan; persetujuan yang nonaktif tetap dapat dimulai oleh langkah sub-alur. Persetujuan yang direferensikan tidak dapat dihapus, dan menonaktifkan atau mengganti versinya akan menampilkan peringatan mengenai persetujuan induk yang bergantung padanya.
- **Pemohon dan mode mulai**:
  - **Pemohon**: bawaannya adalah pemohon induk, atau ditentukan dari field pengguna, peran, departemen, maupun pengguna tertentu per lingkungan; harus mengarah tepat ke satu pengguna aktif, jika tidak langkah akan masuk ke antrean [Masalah sub-alur](manage.md#menangani-masalah-sub-alur) administrator.
  - **Submit automatically** (`auto`, bawaan): langsung mengajukan masukan yang dipetakan; jika data gagal validasi, sistem membuat draf bagi pemohon sub-alur.
  - **The subflow's applicant completes and submits it** (`manual`): memberi tahu pemohon sub-alur dan membuat draf berlabel **To submit** di bawah **Started by me › Drafts** (diperlukan ketika anak memiliki field wajib yang tidak dapat dipetakan seperti subtabel).
- **Pemetaan field masukan dan keluaran**: petakan field antara persetujuan induk dan anak (subtabel tidak dapat dipetakan). Field keluaran terpilih dapat ditulis balik ke field induk atau disimpan sebagai hasil langkah untuk cabang kondisi dan sub-alur berikutnya. Perhatikan bahwa **setiap orang yang dapat melihat permohonan induk juga melihat hasil langkah yang dikembalikan**, meskipun tidak memiliki akses ke permohonan anak—hindari menampilkan field rahasia.
- **Siklus hidup dan kebijakan kegagalan**:
  - Mengembalikan permohonan anak untuk revisi membuat permohonan induk tetap menunggu dokumen anak yang sama; menarik kembali atau mengakhiri permohonan induk juga mengakhiri anak yang masih terbuka.
  - **If rejected** (`onRejected`): menolak induk, mengembalikannya ke pemohon, atau melanjutkan dengan hasil `rejected`.
  - **If canceled, terminated, or draft discarded** (`onCancelled`): membatalkan induk atau mengembalikannya ke pemohon.
- **Simulasi**: saat mensimulasikan alur yang memiliki langkah sub-alur di desainer, tentukan hasil akhir sub-alur beserta keluaran yang dikembalikannya untuk mempratinjau cabang berikutnya.

Untuk mendaftarkan node alur penunggu kustom bagi sistem eksternal melalui plugin ekstensi, lihat [Pengembangan › Pengembangan ekstensi](../../../develop/app/approvals/extensions.md#node-alur-kustom).
