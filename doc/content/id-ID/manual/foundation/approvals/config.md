---
title: Konfigurasi persetujuan
description: "Konfigurasikan persetujuan NocoBase 3: informasi dasar, field formulir, desain alur, kustomisasi lanjutan, kontrol versi dengan pengiriman Git, serta notifikasi."
---

Kami menyarankan Anda menggunakan Agen terlebih dahulu untuk membangun persetujuan dan menulis logika yang kompleks. Desainer alur melengkapinya dengan pemeriksaan visual dan penyesuaian cepat yang terarah:

- **Memeriksa gambaran menyeluruh terlihat sekilas**: verifikasi cabang perutean, matriks izin field, dan event secara langsung melalui diagram alur dan tampilan terstruktur.
- **Melakukan penyesuaian lokal secara cepat dan pasti**: mengganti nama persetujuan, menukar penangan, mengubah satu izin field, menyunting teks notifikasi, atau mengunggah templat cetak Word sering kali lebih cepat dan lebih pasti melalui UI dibandingkan lewat percakapan.
- **Pratinjau dan uji coba langsung**: lihat pratinjau penangan yang terpilih untuk pemohon mana pun, simulasikan jalur pengajuan, dan jalankan pengujian otomatis sebelum rilis.

Desainer alur disediakan oleh edisi Pro; lihat [Pasang Pro](quickstart.md#install-pro-optional).

Pada tab Flows di **System settings › Approvals**, klik sebuah persetujuan untuk membuka desainer, atau klik **New approval** untuk memulai dari awal. Perubahan disimpan secara otomatis ke versi yang ditampilkan di header. Pengeditan memerlukan browser desktop; browser seluler hanya mendukung mode lihat.

## Informasi dasar

<span class="edition-badge professional" title="Tersedia di edisi Professional dan Enterprise">Professional+</span>

- **Nama, ikon, dan kategori**: ubah langsung di bagian atas halaman.
- **Entri mulai**: tulis deskripsi pengajuan dan pilih siapa saja yang dapat memulai persetujuan.
- **Tampilan permohonan**: atur templat judul, format **Document number**, dan field ringkasan. Nomor dokumen dapat menggabungkan bagian tanggal secara bebas (`{{YYYY}}`, `{{YY}}`, `{{MM}}`, `{{DD}}` dengan pemisah apa pun) dan placeholder urutan (seperti `{{0000}}`), direset otomatis berdasarkan satuan tanggal terkecil, dan menampilkan pratinjau langsung; diberikan saat pengajuan pertama, nomor ini muncul di seluruh daftar, detail, cetak, ekspor, notifikasi, dan pencarian (biarkan kosong untuk menampilkan ID dokumen). Field yang tidak dapat dilihat oleh suatu langkah tidak akan muncul di ringkasannya.
- **Cetak**: tambahkan templat Word milik perusahaan Anda (`.docx`), gunakan variabel untuk mengisi konten persetujuan, lalu atur kapan dan oleh siapa dokumen dapat dicetak. Templat disimpan bersama versi; jika tidak ada templat, dokumen Standard bawaan akan digunakan. Pencetakan dokumen Standard tetap berfungsi meskipun plugin Template print tidak dipasang atau tidak didaftarkan.

![Tab Basic information, menampilkan siapa yang dapat memulai, templat judul, format nomor dokumen, dan pratinjau daftar tugas](https://static-docs.nocobase.com/v3/manual/foundation/approvals/designer-basic-20261231.webp)

### Kapan Anda dapat melakukan perubahan

| Status versi | Dapat diubah? |
| --- | --- |
| Kandidat yang belum pernah menerima permohonan | Ya |
| Sedang digunakan, belum ada permohonan | Langsung dengan "Publish approval flows"; jika tidak, salin terlebih dahulu |
| Sudah pernah menerima permohonan | Tidak (termasuk penangan); klik **Copy as new version** di header terlebih dahulu |

Mengeklik **Copy as new version** membuka salinan pada langkah yang sama agar Anda dapat melanjutkan pengeditan. Permohonan baru hanya akan mengikuti versi tersebut setelah seseorang dengan izin publikasi memilih untuk [menggunakan versi tersebut](config.md#kontrol-versi).

<span id="basic-information"></span>

## Field formulir

<span class="edition-badge professional" title="Tersedia di edisi Professional dan Enterprise">Professional+</span>

Klik **Add field** untuk membuat field satu per satu, atau **Import fields from a business table** untuk menyalinnya dari tabel bisnis. Mengimpor hanya menyalin pengaturan field; data permohonan tetap disimpan secara terpisah.

Untuk konten yang terdiri atas beberapa baris, seperti daftar barang pembelian, gunakan field subtabel. Isi baris demi baris, atau pilih data yang sudah ada dari tabel bisnis. Pratinjau dan coba formulir pada tampilan Start form di sebelah daftar.

![Daftar field pada tab Form fields, dengan tampilan Start form di sebelahnya untuk pratinjau dan mencoba formulir](https://static-docs.nocobase.com/v3/manual/foundation/approvals/designer-form-fields-20261225.webp)

## Desain alur

<span class="edition-badge professional" title="Tersedia di edisi Professional dan Enterprise">Professional+</span>

Di diagram alur, klik **＋** di antara langkah untuk menambahkan node, lalu klik sebuah node untuk membuka pengaturannya.

![Diagram pada tab Flow design: tampilan Diagram, Node list, dan Events di bagian atas, dengan panel pengaturan node di sebelah kanan](https://static-docs.nocobase.com/v3/manual/foundation/approvals/designer-flow-20261231.webp)

Untuk detail tiap jenis node (mulai, persetujuan, penanganan, cabang, persetujuan paralel, tembusan, dan sub-alur), aturan penangan, mode pemungutan suara, tindakan, dan izin field, lihat [Jenis node](nodes.md).

### Mengganti seseorang

Saat seseorang berganti jabatan, baik Community maupun Pro memungkinkan Anda mengeklik **Replace a person** pada tampilan Node list untuk menukar pengguna tersebut dengan orang lain di setiap node yang mencantumkannya secara langsung.

- Hanya versi yang sedang dibuka yang berubah. Versi lain dan persetujuan lain tidak terpengaruh; salin terlebih dahulu versi yang sudah digunakan.
- Hanya orang yang disebut secara langsung yang diganti. Peran dan departemen tetap seperti semula.
- Permohonan yang sedang berjalan tetap berada pada penangan aslinya; gunakan [serah terima tugas](manage.md#task-handover) jika diperlukan.

### Tampilan Events dan View changes

Desain alur menyediakan tiga tampilan—**Diagram**, **Node list**, dan **Events**—dan Community juga menyertakan tampilan **Events** hanya-baca:

- **Events**: menampilkan tindakan otomatis yang dijalankan persetujuan pada setiap momen serta tabel yang dibaca atau ditulis. Aktifkan **Defined only** untuk menyembunyikan momen yang tidak digunakan. Di Pro, klik **Ask the Agent to change it** untuk memperbarui kode event; lihat [Pengembangan › Event](../../../develop/app/approvals/hooks.md) untuk daftar momen dan poin peninjauan.
- **View changes**: menggantikan tampilan Code terpisah dengan menggabungkan perbedaan versi, diff kode, dan semua file paket ke dalam satu dialog **View changes** (dibuka dari **More actions** di header, Version history, lencana node yang berubah pada diagram, atau dialog aktivasi). Dialog ini menyediakan tab **Changes**, **Code changes**, dan **All files** (atau **View source** yang langsung membuka All files jika tidak ada pembanding). File sumber bersifat hanya-baca; minta Agen online atau lokal untuk menyuntingnya. Lihat [Tata letak paket persetujuan](../../../develop/app/approvals/definition.md) untuk fungsi setiap file.

![Tampilan Events, menampilkan tindakan otomatis berdasarkan momen, lengkap dengan pemicu dan tabel yang dibaca atau ditulis](https://static-docs.nocobase.com/v3/manual/foundation/approvals/approvals-events-20261225.webp)

## Kustomisasi lanjutan

### Halaman node kustom

Untuk tata letak kolom, pengelompokan, atau petunjuk langsung, klik **Customize the interface with the Agent** pada tab Interface di node, atau minta Agen lokal mengelolanya. Untuk izin, pratinjau, dan batasan, lihat [Batasan dan fallback halaman formulir kustom](../../../develop/app/approvals/form-pages.md) (untuk penyiapan host dan API developer, lihat [Pengembangan halaman formulir kustom](../../../develop/app/approvals/form-pages.md)).

Jika halaman kustom gagal dimuat, formulir standar akan digunakan secara otomatis agar penangan tetap dapat menyelesaikan persetujuan.

<span id="notification-overrides"></span>

### Event dan ekstensi kode

Jika formulir standar, tindakan bawaan, atau notifikasi default belum mencukupi, aplikasi dan plugin dapat memperluas persetujuan di tingkat kode:

- **Event**: validasi aturan bisnis, baca/tulis tabel bisnis, atau sinkronisasi ke sistem eksternal; lihat [Pengembangan › Event](../../../develop/app/approvals/hooks.md).
- **Halaman formulir kustom (Pro+)**: sesuaikan tata letak formulir langkah dengan React dan `@nocobase/approval-ui`; lihat [Pengembangan › Halaman formulir kustom](../../../develop/app/approvals/form-pages.md).
- **Tindakan, notifikasi, node kustom, dan kontrol terprogram**: lihat [Pengembangan › Pengembangan ekstensi](../../../develop/app/approvals/extensions.md).

## Kontrol versi

NocoBase 3 mengemas field formulir, izin node, diagram alur, aturan penangan, penimpaan notifikasi, dan event dari setiap persetujuan menjadi satu versi yang independen.

Saat persetujuan diubah, perubahan masuk ke versi baru tanpa memengaruhi versi yang sedang aktif, lalu administrator meninjau dan memilih untuk mengaktifkannya. Permohonan yang sudah dimulai tetap selesai mengikuti versi aslinya.

<span id="version-states"></span>

### Status versi

Satu persetujuan dapat memiliki beberapa versi:

| Status | Arti |
| --- | --- |
| Current | Permohonan baru mengikuti versi ini; hanya satu versi yang aktif pada satu waktu |
| Candidate | Siap digunakan, belum diaktifkan sebagai versi saat ini |
| Used | Pernah menerima permohonan; tidak dapat diedit, tetapi masih dapat digunakan kembali |

Setelah sebuah versi menerima permohonan, versi tersebut menjadi hanya-baca, termasuk penangannya. Permohonan yang sedang berjalan selesai mengikuti aturannya, dan aturan dari permohonan yang sudah selesai tetap dapat dilihat kembali. Saat Anda perlu melakukan perubahan:

- **Pro**: klik **Copy as new version** di header lalu edit alur atau penangan pada salinannya.
- **Community**: minta Agen lokal mengubah aturan alur di repositori lalu rilis ulang; jika Anda hanya perlu mengubah penangan di lingkungan ini, klik **Copy as new version** pada halaman versi (atau jalankan `approvals versions copy`) lalu perbarui penangan pada salinannya.

![Riwayat versi: V2 adalah draf yang menunggu digunakan, dengan tindakan untuk membandingkan, menyalin, mengekspor, menggunakan, atau menghapusnya, sedangkan V1 adalah versi aktif](https://static-docs.nocobase.com/v3/manual/foundation/approvals/version-history-20261225.webp)

<span id="enable-an-approval"></span>

### Mengaktifkan persetujuan

**Enable** menentukan apakah persetujuan dapat dimulai. **Use this version** menentukan versi mana yang diikuti permohonan baru. Keduanya dikontrol secara terpisah.

- Pada persetujuan yang baru dibuat, V1 otomatis menjadi versi saat ini. Tinjau isinya lalu klik **Enable** di bagian header agar orang lain dapat memulainya. Di Pro, Anda dapat melakukan keduanya sekaligus dengan mencentang **Also enable this approval flow** saat mengonfirmasi penggunaan V1.
- Menonaktifkan persetujuan hanya menghentikan permohonan baru. Permohonan yang sedang berjalan tetap berlanjut hingga selesai.

![Dialog konfirmasi Pro saat V1 digunakan untuk pertama kalinya, dengan opsi Also enable this approval flow dicentang](https://static-docs.nocobase.com/v3/manual/foundation/approvals/enable-version-20261225.webp)

### Verifikasi sebelum digunakan

Sebelum menggunakan versi baru, pastikan versi tersebut bekerja sesuai kebutuhan Anda:

- **Community**: minta Agen lokal memeriksa persetujuan dan menjalankan pengujian otomatis, lalu tinjau diff dan hasil pengujian yang dilaporkannya.
- **Pro**: selesaikan tiga langkah berikut di desainer.

1. **Simulasikan**: masukkan data yang umum untuk melihat langkah mana saja yang dilalui dan siapa yang menanganinya. Simulasi tidak membuat permohonan nyata.
2. **Jalankan pengujian**: buka **More actions › Test results**, klik **Run tests**, lalu pastikan tidak ada yang gagal.
3. **Lihat perubahan**: buka **View changes** dari **More actions** di header atau **Version history** untuk meninjau **Changes**, **Code changes**, dan **All files** yang mencakup aturan alur, izin field, penangan, akses data, dan notifikasi.

![Dialog View changes: meninjau Changes, Code changes, dan All files antara V2 dan V1 saat ini di satu tempat](https://static-docs.nocobase.com/v3/manual/foundation/approvals/compare-versions-20261231.webp)

Jika semuanya sudah tepat, klik **Use this version**.

<span id="switch-and-roll-back"></span>

### Beralih dan rollback

Beralih versi maupun rollback bekerja dengan cara yang sama. Keduanya memerlukan izin "Publish approval flows", dan Agen tidak dapat melakukannya untuk Anda:

1. Buka **Version history** persetujuan lalu temukan versi kandidat atau versi sebelumnya yang diinginkan.
2. Tinjau perubahan, penangan, dan hasil pengujian.
3. Klik **Use this version** lalu konfirmasi.

Permohonan yang dimulai sejak saat itu akan mengikuti versi tersebut. Formulir pengajuan yang sudah telanjur terbuka baru akan menggunakan versi baru setelah halaman dimuat ulang.

Sebelum Anda mengonfirmasi, Pro menampilkan dialog ringkas yang mencantumkan risiko (termasuk persetujuan induk yang memulai persetujuan ini sebagai sub-alur serta penulisan data yang ditambahkan), hasil pengujian terbaru, dan ringkasan perubahan singkat, dilengkapi tombol **View all changes** untuk membuka dialog diff penuh:

![Dialog konfirmasi Pro setelah mengeklik Use this version, menampilkan pemberitahuan referensi sub-alur, status pengujian, ringkasan perubahan, dan View all changes](https://static-docs.nocobase.com/v3/manual/foundation/approvals/use-version-20261231.webp)

Di Community, versi sebelumnya yang membaca atau menulis data bisnis mungkin menampilkan keterangan bahwa versi perlu di-build ulang. Beri tahu Agen lokal:

```prompt
Kembalikan persetujuan klaim biaya ke isi V1, periksa, lalu build ulang. Saya ingin menggunakan versi tersebut kembali.
```

Setelah dirilis lagi, aktifkan versi tersebut melalui riwayat versi.

### Menghapus versi

- Anda dapat menghapus versi kandidat yang belum pernah digunakan, tetapi tidak dapat menghapus versi saat ini atau versi yang sudah memiliki permohonan.
- Menghapus versi kandidat yang berasal dari deployment berarti membatalkan pengiriman tersebut; versi itu tidak akan muncul lagi setelah restart. Untuk mendapatkannya kembali, minta Agen membuat perubahan dan merilis ulang.
- Anda juga dapat menghapus seluruh persetujuan jika belum memiliki permohonan. Apabila persetujuan masih ada di repositori, proses start berikutnya akan mengimpornya kembali, jadi minta Agen menghapusnya di repositori juga.

<span id="git-delivery"></span>

### Pengiriman Git

Persetujuan berada di dalam repositori yang sama dengan bagian lain aplikasi dan dirilis bersamanya. Kedua edisi bekerja dengan alur yang sama:

1. **Ubah**: Agen lokal mengubah persetujuan, lalu memeriksa dan mengujinya.
2. **Gabungkan**: tinjau diff dan hasil pengujian, lalu commit dan merge.
3. **Deploy**: saat aplikasi berjalan, persetujuan yang berubah menjadi versi kandidat, sedangkan persetujuan baru menjadi V1.
4. **Gunakan**: manusia meninjaunya di lingkungan target, lalu menggunakan versi kandidat atau mengaktifkan persetujuan baru tersebut.

Pengiriman mengikuti tiga aturan:

- **Semua tiba sebagai kandidat**: proses deployment hanya membuat versi kandidat dan tidak pernah mengubah versi yang sedang digunakan. Persetujuan yang tidak berubah tidak membuat versi baru.
- **Penangan terpisah di setiap lingkungan**: alur dirilis bersama kode, sedangkan penangan ditetapkan di masing-masing lingkungan.
- **Perubahan online dikembalikan terlebih dahulu**: sinkronkan persetujuan yang diubah di desainer kembali ke repositori sebelum rilis berikutnya.

**Aturan impor saat startup**

Menjalankan `pnpm build` secara otomatis memeriksa ulang dan mengemas seluruh persetujuan—Anda tidak perlu menjalankan perintah rekayasa secara manual (untuk perintah build dan verifikasi, lihat [Pengembangan › Perintah lokal dan verifikasi build](../../../develop/app/approvals/cli.md#perintah-rekayasa-lokal-dan-verifikasi-build)). Setiap kali aplikasi dimulai, aplikasi secara otomatis memeriksa setiap persetujuan di direktori deployment:

- **Persetujuan baru**: diimpor sebagai V1 dan ditetapkan sebagai versi saat ini, namun tetap nonaktif.
- **Kiriman yang berubah**: membuat kandidat baru (atau menggunakan kembali kandidat yang identik) tanpa mengubah versi saat ini.
- **Kiriman yang tidak berubah**: dilewati; perubahan yang hanya menyentuh commit atau pengujian tidak membuat versi baru.
- **Persetujuan yang gagal**: dicatat saat startup sementara versi saat ini tetap utuh dan persetujuan lain tetap dilanjutkan.

Menghapus kandidat kiriman akan membatalkan kiriman tersebut sehingga restart tidak membuatnya kembali. Pro menampilkan hasil impor di bawah **Git deliveries**; Community memeriksa log startup atau menjalankan `nocobase-app approvals versions list <key> --json`.

**Melihat riwayat pengiriman**

<span class="edition-badge professional" title="Tersedia di edisi Professional dan Enterprise">Professional+</span>

Perluas **Git deliveries** di **Version history** untuk melihat waktu, commit, dan versi yang dihasilkan dari setiap deployment. Jika tidak ada versi yang dibuat, alasannya akan ditampilkan.

![Riwayat versi dengan Git deliveries diperluas: versi kandidat hasil impor di bagian atas, dengan V3 menunggu digunakan dan V2 yang aktif di bawahnya](https://static-docs.nocobase.com/v3/manual/foundation/approvals/git-deliveries-20261225.webp)

<span id="handlers-in-several-environments"></span>
**Penangan di beberapa lingkungan**

Alur dirilis bersama aplikasi, sementara penangan dipilih di masing-masing lingkungan. Misalnya, akun uji menyetujui di lingkungan pengujian, sedangkan manajer sebenarnya menyetujui di lingkungan produksi.

- **Utamakan peran**: saat seseorang bergabung atau berganti jabatan, Anda cukup menyesuaikan anggota perannya tanpa mengubah alur.
- **Timpa penangan per lingkungan pada langkah mana pun**: **Specific users** dan departemen yang dipilih berdasarkan nama di desainer disimpan per lingkungan dan tidak disertakan dalam ekspor. Baik di Community maupun Pro, pengguna dengan izin "Configure approval participants" dapat mengganti penangan bawaan langkah mana pun (mulai, persetujuan, penanganan, atau tembusan) untuk lingkungan saat ini; langkah tersebut menampilkan **Modified in this environment** dan menyediakan **Restore default**. Anda juga dapat memperbarui versi yang belum digunakan dari terminal melalui [CLI Aplikasi](../cli-and-mcp.md).
- **Jangan simpan akun nyata di repositori**: cantumkan akun uji saja di `env.json` (gunakan nama pengguna uji yang jelas berbeda dari akun produksi nyata agar tidak pernah cocok secara tidak sengaja).

Orang yang sudah dipilih secara online akan tetap dipertahankan; rilis hanya mengisi langkah yang masih kosong. Versi yang kekurangan penangan tidak dapat digunakan. Sebelum mengaktifkan versi kiriman, periksa penangannya:

- **Pro (atau Agen yang terhubung ke CLI Aplikasi)**: minta Agen menjalankan pemeriksaan hanya-baca untuk mencari akun yang belum terisi atau nonaktif:

  ```prompt
  Periksa versi kandidat dari persetujuan pembelian peralatan. Apakah ada langkah yang belum memiliki penangan, atau terhubung ke akun yang salah maupun nonaktif? Periksa saja, jangan ubah apa pun, dan cantumkan hal yang perlu saya tangani.
  ```

- **Community melalui CLI Aplikasi**: masuk ke `nocobase-app` untuk lingkungan target, cari ID pengguna, periksa `revision` versi serta langkah yang belum terisi (periksa juga `unknownUsers` di log startup), lalu tetapkan penangan:

  ```bash
  nocobase-app approvals people list --q mike
  nocobase-app approvals versions get expense-claim 2 --json
  nocobase-app approvals versions env set expense-claim 2 --revision 0 --nodes '{"mgr":{"users":["<user ID>"]}}'
  ```

**Menyinkronkan perubahan online**

<span class="edition-badge professional" title="Tersedia di edisi Professional dan Enterprise">Professional+</span>

Perubahan yang dibuat di desainer tidak otomatis tertulis kembali ke repositori. Menggunakan versi kandidat dari rilis berikutnya secara langsung akan menimpa perubahan online, jadi kembalikan perubahan tersebut ke repositori terlebih dahulu.

**Dari produksi**

1. Di produksi, buka versi saat ini lalu klik **More actions › Export package** untuk mengunduh file ZIP.
2. Letakkan file tersebut di direktori sumber aplikasi lalu kirimkan prompt berikut ke Agen lokal:

   ```prompt
   Ini adalah persetujuan klaim biaya yang diekspor dari produksi. Bandingkan dengan versi di repositori dan gabungkan perubahan online-nya, tanpa membawa akun nyata mana pun. Setelah itu periksa dan jalankan pengujian, lalu beri tahu saya bagian mana yang berbeda dan bagaimana Anda menyelesaikan konfliknya.
   ```

3. Tinjau diff, gabungkan dan rilis, lalu gunakan versi kandidat baru tersebut di produksi.

Menghubungkan lingkungan pengembangan langsung ke basis data produksi untuk melakukan penggabungan tidak disarankan.

**Dari basis data pengembangan lokal**

Ketika alur diedit melalui desainer di aplikasi lokal, beri tahu Agen lokal:

```prompt
Saya mengubah persetujuan klaim biaya di desainer aplikasi lokal saya. Sinkronkan versi saat ini kembali ke repositori tanpa menghilangkan perubahan yang sudah ada di sana.
```

Agen menggunakan `sync pull` di balik layar untuk membawa versi tersebut ke dalam repositori, dan `sync push` untuk menulis perubahan repositori kembali ke basis data pengembangan lokal—Anda tidak perlu menjalankan perintah tersebut secara manual. Jika kedua sisi sama-sama berubah, Agen akan mencantumkan konflik agar tim Anda dapat memutuskan bagian mana yang dipertahankan. Untuk perintah sinkronisasi manual, lihat [Pengembangan › Menyinkronkan file lokal dengan sebuah versi](../../../develop/app/approvals/cli.md#menyinkronkan-file-lokal-dengan-sebuah-versi).

## Notifikasi

Baik Community maupun Pro menggunakan notifikasi bawaan aplikasi yang dapat disunting per bahasa pada grup Approvals di **System settings › Notifications › Notification templates** (menggunakan templat bawaan bersama di seluruh kanal dengan penimpaan opsional per kanal). Perubahan langsung berlaku untuk pengiriman berikutnya, termasuk permohonan yang sedang berjalan; **Restore built-in text** mengembalikan teks ke bawaan aslinya.

- **Kanal**: pengaturan bawaan secara otomatis mengikuti semua kanal notifikasi yang aktif di aplikasi yang dapat menjangkau pengguna individu (tidak termasuk robot khusus grup), seragam di semua event persetujuan termasuk tembusan.
- **Penimpaan alur dan node (Pro)**: kelola penimpaan kanal dan teks baik tingkat persetujuan maupun tingkat node pada tab **Notifications** di desainer, dengan aturan node diprioritaskan di atas aturan persetujuan. Community menampilkan kanal bawaan aplikasi dan event yang aktif sebagai informasi hanya-baca pada tab **Notifications** versi.

### Event notifikasi bawaan

| Notifikasi (event key) | Kapan dikirim | Penerima | Penimpaan node (Pro) |
| --- | --- | --- | --- |
| New task (`todo`) | Tugas menjadi siap ditangani, termasuk penandatangan berurutan berikutnya, pengalihan, atau penugasan | Penangan tugas | Approval, Handling |
| Reminder (`urge`, Pro) | Pengingat tercatat | Penangan yang diingatkan | Approval, Handling |
| Missing assignee (`unassigned`, Pro) | Tidak ada penangan ditemukan dan alur menyerahkannya kepada administrator | Administrator persetujuan | Approval, Handling |
| Copy (`cc`) | Node tembusan mengirimkan tembusan | Penerima tembusan | Copy |
| Approved (`approved`) | Permohonan disetujui | Pemohon | — |
| Rejected (`rejected`) | Permohonan ditolak | Pemohon | — |
| Returned for changes (`returned`) | Permohonan dikembalikan ke pemohon untuk revisi | Pemohon | — |
| Terminated (`terminated`) | Permohonan dihentikan oleh administrator | Pemohon | — |

- Penarikan kembali dan pembatalan yang dilakukan pemohon tidak mengirim notifikasi hasil.
- Untuk menambahkan event notifikasi kustom (seperti pengingat keterlambatan atau pemberitahuan tindakan kustom), lihat [Pengembangan › Mendaftarkan event notifikasi kustom](../../../develop/app/approvals/extensions.md#event-notifikasi-kustom).

### Variabel templat dan visibilitas field

Judul dan isi notifikasi mendukung placeholder dinamis:

- **Metadata permohonan dan langkah**: `{{document.title}}`, `{{document.documentNo}}` (kembali ke `#<ID>` jika tidak ada format penomoran yang diatur), `{{approval.name}}`, `{{node.name}}`, `{{action.comment}}`, `{{document.url}}`, dan `{{actor.nickname}}`.
- **Field formulir**: `{{values.<field>}}`, terbatas pada field yang boleh dilihat penerima pada langkah tersebut; field yang tersembunyi dari penerima tidak pernah muncul di dalam notifikasi.
- **Lokalisasi dan key lokal**: setiap penerima menerima templat dalam bahasa pilihannya (disimpan terpisah per bahasa); pertahankan key lokalisasi yang ada saat mengganti nama atau memindahkan node agar penimpaan tingkat node tetap terhubung.

### Penimpaan notifikasi tingkat alur dan node

<span class="edition-badge professional" title="Tersedia di edisi Professional dan Enterprise">Professional+</span>

Semua penimpaan notifikasi tingkat persetujuan dan tingkat node dikelola pada tab tingkat atas **Notifications** di desainer (panel node tidak lagi memiliki tab Notifications terpisah; sebagai gantinya, bagian bawah tab **Settings** node menampilkan ringkasan **Notification settings** yang langsung membuka panel aturan terkait):

- **Kanal pengiriman**: kartu kebijakan tiga pilihan memungkinkan Anda memilih **Use application defaults**, **Specify channels for this approval**, atau **Turn off all notifications** (mempertahankan aturan tersimpan agar dapat diaktifkan kembali nanti). Di bawahnya, label event yang aktif memungkinkan Anda mempratinjau teks bawaan global atau membuat aturan kustom dengan satu klik.
- **Aturan kustom**: tabel ringkas mencantumkan semua penimpaan tingkat persetujuan dan tingkat node di satu tempat. Menyunting aturan membuka panel di sisi kanan tempat kanal (ikuti persetujuan / tentukan kanal / jangan kirim) dan teks pesan dikonfigurasi secara terpisah—secara bawaan menggunakan teks **Shared (all channels)** dengan tab opsional per kanal (seperti **Email**) serta pratinjau kanal langsung di bawahnya (email otomatis melampirkan tautan dokumen saat mewarisi teks bersama tanpa `{{document.url}}`). Simpan setiap bahasa secara terpisah.

![Tab Notifications: kartu kebijakan kanal pengiriman dan label event aktif di atas, dengan tabel Custom rules terpadu untuk penimpaan tingkat persetujuan dan tingkat node di bawah](https://static-docs.nocobase.com/v3/manual/foundation/approvals/designer-notifications-20261231.webp)

![Panel aturan notifikasi kustom: mengonfigurasi kanal pengiriman, teks pesan bersama atau per kanal, serta pratinjau kanal secara langsung](https://static-docs.nocobase.com/v3/manual/foundation/approvals/designer-notification-drawer-20261231.webp)
