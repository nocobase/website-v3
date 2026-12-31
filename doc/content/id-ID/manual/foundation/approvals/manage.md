---
title: Manajemen persetujuan
description: "Atur izin manajemen persetujuan, pantau dan tangani seluruh permohonan (penugasan ulang admin, penangan kosong, ulangi sinkronisasi eksternal, hentikan), serta serah terima tugas."
---

Di **System settings › Approvals**, administrator persetujuan dapat melihat setiap persetujuan dan permohonan di dalam aplikasi serta menangani permohonan yang tersendat. Jika Anda hanya menangani persetujuan milik sendiri, cukup gunakan [pusat persetujuan](center.md).

<span id="permissions"></span>

## Izin

Pada tab System settings di **System settings › Roles & permissions**, izinkan peran membuka halaman Approvals, lalu pilih izinnya. Minimal satu dari izin "View approval flows" atau "View all approvals" diperlukan untuk membuka manajemen persetujuan.

![Mengatur akses halaman dan izin operasi Approvals pada tab System settings di Roles & permissions](https://static-docs.nocobase.com/v3/manual/foundation/approvals/admin-permissions-20261231.webp)

| Hal yang ingin dilakukan | Izin yang diperlukan |
| --- | --- |
| Melihat persetujuan dan versi | View approval flows |
| Membuat/merancang alur, simulasi, pengujian, mengimpor kandidat tanpa kode | View approval flows, Manage approval flows |
| Menulis atau mengimpor hook event dan kode halaman langkah kustom | View approval flows, Manage approval flows, Edit approval code |
| Menggunakan atau beralih versi, mengaktifkan/menonaktifkan persetujuan, mengedit langsung versi aktif yang belum dibekukan | View approval flows, Publish approval flows |
| Memilih atau mengganti penangan untuk lingkungan ini | View approval flows, Configure approval participants |
| Menghapus versi atau persetujuan | View approval flows, Delete approval flows |
| Melihat semua permohonan | View all approvals |
| Menangani permohonan tersendat (tugaskan ulang, tugaskan, masalah sub-alur, ulangi sinkronisasi eksternal), menghentikan permohonan | View all approvals, Manage approvals |
| Melakukan serah terima tugas (Pro) | View all approvals, Hand over tasks |

- **Edit approval code**, **Publish approval flows**, dan **Delete approval flows** adalah izin berisiko tinggi—berikan hanya kepada administrator sistem atau pihak penerbit tepercaya. Mengedit aturan alur atau penangan secara langsung pada versi aktif yang belum dibekukan juga memerlukan izin **Publish approval flows**.

## Manajemen dokumen

Buka tab Items untuk melihat permohonan berdasarkan statusnya. Anda dapat memfilter menurut persetujuan, atau mencari berdasarkan nomor, judul, maupun pemohon. Urutkan berdasarkan Waiting longest untuk melihat permohonan yang paling lama menunggu terlebih dahulu.

Klik sebuah baris untuk membuka permohonan dan melihat detail serta komentar di setiap langkah.

![Tab Items di manajemen persetujuan, menampilkan daftar semua permohonan menurut status beserta langkahnya saat ini](https://static-docs.nocobase.com/v3/manual/foundation/approvals/admin-items-20261225.webp)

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

### Menangani masalah sub-alur

<span class="edition-badge professional" title="Tersedia di edisi Professional dan Enterprise">Professional+</span>

Ketika langkah sub-alur gagal memulai, gagal menyimpan hasil, atau gagal melanjutkan—atau saat draf anak maupun permohonan anak yang dikembalikan dimiliki oleh pemohon yang dinonaktifkan—administrator akan menerima notifikasi dan langkah tersebut muncul di antrean **Subflow issues** pada manajemen persetujuan.

Buka permohonan induk lalu tindak lanjuti langsung pada baris sub-alur di Activity (khusus manusia; Agen tidak dapat melakukan pemulihan):

- **Retry**: coba lagi memulai, menyimpan hasil, atau melanjutkan setelah memperbaiki versi target, field, atau koneksi.
- **Reassign applicant**: pilih pengguna aktif lain untuk memulai permohonan anak ketika inisiasi gagal atau anak masih berupa draf.
- **Continue without saving**: lanjutkan permohonan induk ketika anak sudah disetujui namun penulisan balik hasilnya gagal (misalnya akibat lampiran hilang atau konflik field).

### Mengulang sinkronisasi eksternal

<span class="edition-badge professional" title="Tersedia di edisi Professional dan Enterprise">Professional+</span>

Ketika hasil persetujuan dikirim ke sistem eksternal dan tetap gagal setelah beberapa percobaan, log aktivitas menampilkan "External sync failed". Hasil persetujuan itu sendiri tidak terpengaruh.

Minta penanggung jawab sistem eksternal memulihkan layanan tersebut, lalu klik **Retry external sync** pada permohonan dan pastikan log aktivitas menampilkan "External sync complete". Jika tombol tersebut tidak ada, berarti pesan tersebut memang boleh dilewatkan dan tidak memerlukan tindakan.

### Menghentikan permohonan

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
