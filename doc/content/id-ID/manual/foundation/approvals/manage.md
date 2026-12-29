---
title: Manajemen persetujuan
description: Atur izin manajemen persetujuan, lihat semua permohonan, tangani permohonan yang tersendat, hentikan permohonan, lakukan serah terima tugas, dan atur notifikasi persetujuan bawaan aplikasi.
---

Di **System settings › Approvals**, administrator persetujuan dapat melihat setiap persetujuan dan permohonan di dalam aplikasi serta menangani permohonan yang tersendat. Jika Anda hanya menangani persetujuan milik sendiri, cukup gunakan [pusat persetujuan](center.md).

<span id="permissions"></span>
## Izin

Pada tab System settings di **System settings › Roles & permissions**, izinkan peran membuka halaman Approvals, lalu pilih izinnya. Minimal satu dari izin "View approval flows" atau "View all approvals" diperlukan untuk membuka manajemen persetujuan.

| Hal yang ingin dilakukan | Izin yang diperlukan |
| --- | --- |
| Melihat persetujuan dan versi | View approval flows |
| Mengubah alur, menggunakan versi, mengaktifkan persetujuan | View approval flows, Manage approval flows |
| Memilih penangan untuk lingkungan ini | View approval flows, Configure approval participants |
| Menghapus versi atau persetujuan | View approval flows, Delete approval flows |
| Melihat semua permohonan | View all approvals |
| Menangani permohonan tersendat, menghentikan permohonan | View all approvals, Manage approvals |
| Melakukan serah terima tugas (Pro) | View all approvals, Hand over tasks |

- Mengubah penangan pada versi yang sedang aktif juga memerlukan izin "Manage approval flows".
- "Manage approval flows" setara dengan izin administrator sistem. Berikan izin ini hanya kepada administrator sistem.

## Melihat semua permohonan

Buka tab Items untuk melihat permohonan berdasarkan statusnya. Anda dapat memfilter menurut persetujuan, atau mencari berdasarkan nomor, judul, maupun pemohon. Urutkan berdasarkan Waiting longest untuk melihat permohonan yang paling lama menunggu terlebih dahulu.

Klik sebuah baris untuk membuka permohonan dan melihat detail serta komentar di setiap langkah.

![Tab Items di manajemen persetujuan, menampilkan daftar semua permohonan menurut status beserta langkahnya saat ini](https://static-docs.nocobase.com/v3/manual/foundation/approvals/admin-items-20261225.webp)

## Menangani permohonan yang tersendat

### Menugaskan ulang sebagai administrator

<span class="edition-badge professional" title="Tersedia di edisi Professional dan Enterprise">Professional+</span>

Ketika penangan berhalangan, buka permohonan, klik **Reassign** di bagian header, lalu pilih tugas dan penangan baru.

- **Terpisah dari pengalihan oleh penangan**: dialog dan log aktivitas mencatatnya sebagai penugasan ulang oleh administrator; jika belum ada yang memproses permohonan tersebut, penugasan ulang tidak menghalangi pemohon untuk menarik kembali permohonannya.
- **Mengikuti jangkauan orang**: hanya orang yang diizinkan oleh jangkauan persetujuan atau langkah yang dapat dipilih; jika penerima sudah memiliki tugas terbuka di langkah yang sama, dialog akan mengingatkan bahwa setiap tugas harus ditangani secara terpisah.

### Menugaskan penangan

Kedua edisi berperilaku berbeda saat penangan kosong:

- **Pro**: secara bawaan, permohonan menunggu di langkah tersebut dan muncul di bagian Needs an assignee. Buka permohonan tersebut lalu klik **Assign**.
- **Community**: pengajuan atau penanganan gagal dengan pesan kesalahan. Tambahkan penangan terlebih dahulu, lalu coba lagi.

Setelah itu, tambahkan anggota ke peran terkait atau ubah penangan langkah agar kejadian serupa tidak terulang.

### Mengulang sinkronisasi eksternal

<span class="edition-badge professional" title="Tersedia di edisi Professional dan Enterprise">Professional+</span>

Ketika hasil persetujuan dikirim ke sistem eksternal dan tetap gagal setelah beberapa percobaan, log aktivitas menampilkan "External sync failed". Hasil persetujuan itu sendiri tidak terpengaruh.

Minta penanggung jawab sistem eksternal memulihkan layanan tersebut, lalu klik **Retry external sync** pada permohonan dan pastikan log aktivitas menampilkan "External sync complete". Jika tombol tersebut tidak ada, berarti pesan tersebut memang boleh dilewatkan dan tidak memerlukan tindakan.

## Menghentikan permohonan

Buka permohonan yang sedang berjalan atau menunggu revisi, klik **More actions › Terminate**, lalu masukkan alasannya. Permohonan segera berakhir, pemohon menerima notifikasi, dan alasannya tercatat di log aktivitas.

<span id="task-handover"></span>
## Serah terima tugas

<span class="edition-badge professional" title="Tersedia di edisi Professional dan Enterprise">Professional+</span>

Saat seseorang mengundurkan diri atau berpindah jabatan, alihkan tugasnya yang belum ditangani kepada orang lain:

1. Buka **Task handover** pada tab Tools.
2. Pilih orang yang menyerahkan dan orang yang menerima tugas. Untuk menyerahkan sebagian persetujuan saja, centang persetujuan yang diinginkan.
3. Tinjau daftar tugas pada pratinjau lalu konfirmasi.
4. Setiap batch memindahkan hingga 200 tugas. Jika masih ada sisa, lanjutkan konfirmasi hingga semuanya selesai.

![Serah terima tugas: setelah memilih pihak yang menyerahkan dan menerima, daftar tugas yang akan dipindahkan serta peringatan delegasi aktif akan ditampilkan di pratinjau](https://static-docs.nocobase.com/v3/manual/foundation/approvals/approvals-delegate-20261225.webp)

Hal yang perlu diperhatikan:

- Hanya tugas yang belum ditangani yang dipindahkan. Tembusan tetap berada pada orang sebelumnya.
- Jika pihak yang menyerahkan memiliki delegasi yang masih aktif, halaman akan menampilkannya. Delegasi tidak ikut dipindahkan bersama tugas dan tidak berakhir otomatis, jadi tangani secara terpisah.
- Persetujuan di masa mendatang tetap mencari penangan berdasarkan peran, jadi sesuaikan juga peran milik pihak yang menyerahkan.
- Jika penerima berada di luar jangkauan orang suatu langkah atau sudah memiliki tugas di langkah yang sama, pratinjau akan mencantumkan tugas tersebut secara terpisah sebagai dilewati beserta alasannya, sementara tugas lain yang memenuhi syarat tetap dapat diserahterimakan.

<span id="default-notifications"></span>
## Notifikasi bawaan

Baik Community maupun Pro menggunakan notifikasi bawaan aplikasi yang dapat disunting per bahasa pada grup Approvals di **System settings › Notifications › Notification templates**. Perubahan langsung berlaku untuk pengiriman berikutnya, termasuk permohonan yang sedang berjalan; **Restore built-in text** mengembalikan teks ke bawaan aslinya.

- **Kanal**: pesan dalam aplikasi, email, dan web push secara bawaan; tembusan tidak mengirim email secara bawaan.
- **Penimpaan alur dan node (Pro)**: timpa pengaturan bawaan [per alur atau per node](designer.md#notification-overrides) di desainer, dengan pengaturan node diprioritaskan di atas pengaturan alur.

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
- Untuk menambahkan event notifikasi kustom (seperti pengingat keterlambatan atau pemberitahuan tindakan kustom), lihat [Referensi developer › Mendaftarkan event notifikasi kustom](reference/extensions.md#event-notifikasi-kustom).

### Variabel templat dan visibilitas field

Judul dan isi notifikasi mendukung placeholder dinamis:

- **Metadata permohonan dan langkah**: `{{document.title}}`, `{{approval.name}}`, `{{node.name}}`, `{{action.comment}}`, `{{document.url}}`, dan `{{actor.nickname}}`.
- **Field formulir**: `{{values.<field>}}`, terbatas pada field yang boleh dilihat penerima pada langkah tersebut; field yang tersembunyi dari penerima tidak pernah muncul di dalam notifikasi.
- **Lokalisasi dan key lokal**: setiap penerima menerima templat dalam bahasa pilihannya (disimpan terpisah per bahasa); pertahankan key lokalisasi yang ada saat mengganti nama atau memindahkan node agar penimpaan tingkat node tetap terhubung.
