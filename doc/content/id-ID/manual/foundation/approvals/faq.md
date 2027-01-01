---
title: FAQ
description: Pertanyaan umum dari pemohon, penangan, dan administrator persetujuan, beserta solusinya.
---

## Pemohon dan penangan

### Persetujuan tidak muncul di Start an approval

Persetujuan tersebut belum diaktifkan, atau Anda tidak termasuk dalam cakupan pengguna yang diizinkan untuk memulainya. Hubungi administrator persetujuan.

### Draf menampilkan pesan bahwa persetujuan telah diperbarui

Persetujuan kini menggunakan versi baru. Lengkapi field baru sesuai petunjuk; konten lama yang tercantum dalam pesan tidak akan ikut dikirimkan.

### Jika data bisnis tertaut berubah di kemudian hari, apakah permohonan sebelumnya ikut berubah?

Tidak. Saat Anda mengajukan permohonan, sistem menyimpan salinan konten data yang dipilih pada saat itu, dan penangan melihat cuplikan tersebut. Perubahan pada data bisnis setelahnya tidak memengaruhi permohonan yang sudah diajukan.

### Mengapa saya tidak dapat menarik kembali permohonan?

Persetujuan mungkin tidak mengizinkan penarikan, atau sudah ada orang yang menangani permohonan tersebut; pengalihan dan penambahan penandatangan juga dihitung sebagai penanganan. Arahkan kursor ke tombol tersebut untuk melihat alasannya. Untuk aturan lengkapnya, lihat [Menarik atau membatalkan](center.md#withdraw-or-cancel).

### Tombol pengingat tidak tersedia

Fitur pengingat tersedia di edisi Pro. Sebuah permohonan hanya dapat dikirimkan pengingat sekali dalam satu jam, dan tidak dapat diingatkan lagi setelah selesai.

### Muncul pesan bahwa permohonan telah berubah

Orang lain sudah menanganinya lebih dulu. Muat ulang halaman lalu coba lagi; komentar yang sudah Anda ketik tetap tersimpan.

### Mengapa orang lain menangani permohonan yang ditugaskan kepada saya?

Anda mungkin telah mengatur delegasi, atau administrator telah menugaskan ulang langkah ini maupun melakukan serah terima atas tugas Anda yang tertunda. Log aktivitas pada permohonan mencatat tindakan pastinya.

### Templat cetak perusahaan tidak muncul

Permohonan mungkin belum berada pada status yang diizinkan oleh templat, atau Anda berada di luar cakupan pengguna yang diizinkan mencetak. Minta administrator persetujuan memeriksa [pengaturan cetak](config.md#informasi-dasar) di desainer.

## Administrator persetujuan

### Menu Approvals tidak muncul di System settings

Peran Anda memerlukan akses ke halaman Approvals sekaligus minimal satu izin lihat. Lihat [Izin](manage.md#permissions).

### Tidak ada tombol New approval di edisi Community

Di Community, [Agen lokal](agent.md#konfigurasi-persetujuan-dengan-agen-lokal) yang membuat dan mengubah persetujuan di dalam repositori aplikasi. Untuk melakukannya langsung di dalam aplikasi, [pasang Pro](quickstart.md#install-pro-optional).

### Opsi departemen dan atasan tidak muncul saat memilih penangan

Opsi ini muncul setelah plugin departemen diaktifkan, dan pemohon harus memiliki departemen utama. Atasan langsung memerlukan plugin departemen edisi Enterprise. Di Community, Agen lokal mengatur aturan ini dalam paket persetujuan; dengan Pro, Anda juga dapat memilihnya di desainer. Lihat [Aturan penangan](nodes.md#persetujuan).

### Sebuah tabel tidak muncul saat mengimpor field

Minta developer mendaftarkan tabel tersebut, dan pastikan Anda memiliki izin baca pada tabel itu. Tabel sistem seperti pengguna dan file tidak dapat diimpor.

### Mengapa saya tidak dapat mengubah versi ini?

Versi tersebut sudah pernah menerima permohonan, sehingga bersifat beku termasuk penangannya. Klik **Copy as new version** di header lalu edit salinannya (baik Community maupun Pro mendukung penyalinan versi yang sudah digunakan untuk menyesuaikan penangan); lihat [Status versi](config.md#kontrol-versi). Mengedit versi aktif yang belum dibekukan secara langsung juga memerlukan izin **Publish approval flows**.

### Saya sudah men-deploy atau mengimpor versi baru. Mengapa permohonan baru masih mengikuti versi lama?

Setelah versi baru tiba di lingkungan target, manusia tetap harus beralih ke versi tersebut. Masing-masing dari tiga tindakan berikut menjalankan satu tugas:

- **Men-deploy kode / mengimpor paket persetujuan**: hanya membuat versi kandidat dan tidak memengaruhi versi yang sedang digunakan. Mengimpor paket memerlukan Pro.
- **Use this version**: manusia mengganti versi yang aktif, dan permohonan yang dimulai sejak saat itu mengikuti versi ini.
- **Mengaktifkan persetujuan**: mengizinkan pengguna memulai permohonan. Tindakan ini tidak mengganti versi.

Tinjau versi kandidat lalu klik **Use this version**. Lihat [Beralih dan rollback](config.md#kontrol-versi).

### Bagaimana cara memeriksa data bisnis mana yang dibaca atau ditulis suatu versi sebelum menggunakannya?

Dialog konfirmasi di Pro mencantumkan akses data yang ditambahkan atau dihapus. Jika ada bagian yang ditampilkan sebagai tanda bintang (`*`), tanyakan kepada developer data mana tepatnya yang dicakup.

### Setelah serah terima tugas, orang sebelumnya masih menerima persetujuan baru

[Serah terima tugas](manage.md#task-handover) hanya memindahkan tugas yang sudah ada. Sesuaikan juga peran orang tersebut, dan jika sebuah alur mencantumkannya secara langsung, [ganti orang tersebut](config.md#desain-alur) di alur terkait.

## Pemecahan masalah konfigurasi dan startup

### `config check` menyatakan `approvals` bukan bagian yang dikenal

Bagian konfigurasi persetujuan belum terdaftar (`config set` juga melaporkan `UNKNOWN_KEY`). Dari direktori root aplikasi, jalankan ulang `pnpm nocobase plugin register approvals` (atau `pnpm nocobase plugin register approvals approvals-pro` untuk Pro) guna mendaftarkan bagian konfigurasi tersebut.

### Perubahan pada `approvals` di `config.yml` tidak berpengaruh

Variabel lingkungan `APPROVALS_*` yang sesuai (seperti `APPROVALS_UI_PACKAGES` atau `APPROVALS_DIR`) sudah ditetapkan di lingkungan dan menggantikan nilai `config.yml` sepenuhnya. Perbarui atau hapus penetapan variabel lingkungan tersebut lalu restart aplikasi.

### Startup gagal dengan pesan `APPROVALS_… is set but empty`

Variabel lingkungan didefinisikan dengan string kosong. Nilai kosong tidak mempertahankan `config.yml` maupun jatuh kembali ke nilai bawaan dan mencegah aplikasi berjalan. Hapus penetapan variabel tersebut atau berikan nilai yang valid, lalu restart.

## Kode kesalahan umum

Tabel berikut mencantumkan kode kesalahan runtime yang mungkin Anda temui selama penggunaan sehari-hari, administrasi, atau deployment. Untuk kode kesalahan penulisan paket persetujuan, tipe hook, dan kompilasi halaman formulir kustom, lihat [Pengembangan › Kode kesalahan pengembangan dan kompilasi](../../../develop/app/approvals/cli.md#kode-kesalahan-pengembangan-dan-kompilasi).

| Kode kesalahan | Arti dan tindakan |
| --- | --- |
| `NOT_INITIATOR` / `NOT_PARTICIPANT` / `APPROVAL_DISABLED` | Di luar cakupan inisiator, bukan peserta atau pemirsa permohonan, atau persetujuan sedang nonaktif |
| `ACTION_NOT_ALLOWED` / `WITHDRAW_NOT_ALLOWED` / `COMMENT_REQUIRED` / `FIELD_NOT_WRITABLE` | Tindakan dinonaktifkan pada node, aturan penarikan melarang penarikan, komentar wajib kosong, atau field hanya-baca/tersembunyi ikut dikirim |
| `URGE_TOO_FREQUENT` / `DOCUMENT_CHANGED` / `APPROVAL_BUSY` | Sudah diingatkan dalam satu jam terakhir (Pro), permohonan diubah oleh orang lain (muat ulang lalu coba lagi), atau proses impor/pergantian versi sedang berlangsung |
| `NO_ASSIGNEE` | Tidak ada penangan yang ditemukan dan kebijakan penangan kosong diatur ke gagal; isi peran atau penangan lalu coba lagi |
| `ENV_MISSING` / `ENV_UNUSED` | Ada langkah yang belum memiliki penangan di lingkungan ini (tetapkan sebelum mengaktifkan), atau file pengguna masih berisi entri yang tidak terpakai |
| `VERSION_ACTIVE` / `VERSION_FROZEN` | Versi aktif tidak dapat diedit langsung oleh Agen, dan versi yang sudah digunakan bersifat tetap; salin ke versi baru terlebih dahulu |
| `HOOK_REJECTED` / `HOOK_FAILED` | Validasi event menolak tindakan, atau event sinkron / fungsi eksternal gagal dan di-rollback |
| `CODE_NOT_ALLOWED` / `CONFIRMATION_REQUIRED` / `PERMISSION_DENIED` | Kurang izin "Edit approval code" atau izin lain yang diperlukan, atau Agen online menjalankan perintah yang memerlukan konfirmasi |
| `PARALLEL_INVALID` / `SUBFLOW_INVALID` / `NUMBERING_INVALID` | Kurang dari dua cabang paralel, target sub-alur atau pemetaan field tidak valid, atau format nomor dokumen tidak valid |
| `REFERENCE_NOT_FOUND` / `PEOPLE_NOT_PORTABLE` | Departemen atau peran yang direferensikan tidak ditemukan di lingkungan ini (memblokir aktivasi), atau `flow.json` menyebut ID pengguna/departemen khusus lingkungan (peringatan) |
| `KEY_EXISTS` | Key persetujuan sudah digunakan; pilih key lain |
