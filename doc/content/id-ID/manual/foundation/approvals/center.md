---
title: Pusat persetujuan
description: "Ajukan persetujuan, pantau progres, tarik kembali atau batalkan pengajuan, tangani tugas, atur delegasi, lihat tembusan, serta cetak dan ekspor pengajuan di pusat persetujuan."
---

Klik **Approvals** pada menu utama untuk membuka pusat persetujuan. Setiap pengguna yang telah masuk memiliki akses, dan Anda hanya melihat pengajuan yang berkaitan dengan Anda. Pusat persetujuan menggunakan ruang kerja dua panel—sidebar, daftar pengajuan, serta dokumen yang dipilih di sampingnya—sehingga Anda dapat berpindah antar-item dengan tombol `J` dan `K`. Lencana di menu dan sidebar menampilkan tugas yang menunggu, pengajuan yang dikembalikan, dan tembusan yang belum dibaca.

| Daftar | Isi daftar |
| --- | --- |
| Waiting for me | Pengajuan yang menunggu Anda tangani (termasuk tugas yang didelegasikan kepada Anda, disertai label pemberi delegasi) |
| Started by me | Pengajuan yang Anda kirim, draf Anda, serta pengajuan yang dikembalikan atau ditarik kembali pada tab Returned |
| Handled by me | Pengajuan yang telah Anda tangani |
| Copied to me | Pengajuan yang ditembuskan kepada Anda |
| Delegated by me (Pro) | Pengajuan yang ditangani oleh penerima delegasi Anda, dilengkapi tab Needs assignee, Pending, dan Handled |

## Ajukan persetujuan

1. Klik **Start an approval** lalu cari persetujuan atau temukan berdasarkan kategori.
2. Isi formulir dan periksa langkah serta penanggung jawab yang ditampilkan di sampingnya.
3. Klik **Submit**.

![Formulir pengajuan persetujuan dengan perkiraan alur persetujuan bernomor yang ditampilkan di sisi kanan](https://static-docs.nocobase.com/v3/manual/foundation/approvals/start-form-20261225.webp)

Belum selesai mengisi? Klik **Save draft**, lalu lanjutkan atau hapus nanti di **Started by me › Drafts**. Ketika sebuah alur (seperti langkah [Sub-alur](nodes.md#sub-alur) manual) membuatkan draf untuk Anda lengkapi, draf tersebut muncul di **Started by me › Drafts** berlabel **To submit** dengan angka merah pada tab dan tautan ke permohonan induk.

## Pantau progres

Buka pengajuan di **Started by me**. Bilah progres menampilkan tahap yang sedang berlangsung dan siapa yang sedang ditunggu, sedangkan bagian Activity mencatat komentar dan waktu dari setiap orang.

- **Ingatkan penanggung jawab** (Pro): klik **Remind**, maksimal satu kali setiap jam untuk tiap pengajuan.
- **Revisi pengajuan yang dikembalikan**: buka di tab **Returned** pada **Started by me**, lakukan perbaikan, lalu klik **Resubmit**. Alur persetujuan akan dimulai dari awal.
- **Progres persetujuan paralel dan sub-alur** (Pro): pada [Persetujuan paralel](nodes.md#persetujuan-paralel), Progress dan Activity mengelompokkan setiap cabang beserta status, komentar, dan status penutupan awalnya; pada [Sub-alur](nodes.md#sub-alur), Activity menampilkan status persetujuan anak, hasil yang dikembalikan, serta tautan langsung jika Anda memiliki akses untuk membukanya. Membatalkan, menghentikan, atau membuang draf permohonan anak yang terhubung ke sub-alur terlebih dahulu menjelaskan dampaknya terhadap permohonan induk.

Anda akan menerima notifikasi saat pengajuan Anda disetujui, ditolak, atau dikembalikan.

![Activity permohonan induk di pusat persetujuan dua panel: menunggu langkah sub-alur Advance petty cash dan menampilkan status permohonan Petty cash yang tertaut](https://static-docs.nocobase.com/v3/manual/foundation/approvals/center-subflow-activity-20261231.webp)

![Pengajuan yang dikembalikan dalam ruang kerja dua panel: dipilih di bawah Started by me › Returned, menampilkan siapa yang mengembalikan beserta komentarnya di bagian atas](https://static-docs.nocobase.com/v3/manual/foundation/approvals/document-returned-20261225.webp)

<span id="withdraw-or-cancel"></span>
### Tarik kembali atau batalkan

**Withdraw** menarik kembali pengajuan agar Anda dapat mengubahnya. **Cancel request** membatalkannya secara permanen. Untuk menghentikan pengajuan yang sedang berjalan, tarik kembali terlebih dahulu, lalu batalkan.

| | Withdraw | Cancel request |
| --- | --- | --- |
| Kapan dapat digunakan | Saat sedang diproses | Setelah ditarik kembali atau dikembalikan |
| Setelahnya | Dapat direvisi dan diajukan ulang | Berakhir, tidak dapat diajukan ulang |
| Kuota bisnis yang ditahan | Masih ditahan | Dilepaskan |

- Secara bawaan, Anda hanya dapat menarik kembali sebelum ada siapa pun yang menangani pengajuan. Mentransfer dan menambahkan penanda tangan juga dihitung sebagai penanganan. Jika Anda tidak dapat menarik kembali, arahkan kursor ke tombol untuk melihat alasannya.
- Baris terakhir berlaku untuk persetujuan yang menahan kuota, seperti anggaran atau saldo cuti, segera setelah Anda mengajukannya; detailnya bergantung pada pengaturan persetujuan. Jika Anda tidak akan mengajukan ulang, batalkan pengajuan agar kuota dilepaskan.

![Pengajuan yang ditarik kembali oleh pemohon di bawah Started by me › Returned: dapat diubah dan diajukan ulang, atau dibatalkan](https://static-docs.nocobase.com/v3/manual/foundation/approvals/document-withdrawn-20261225.webp)

## Tangani tugas

1. Pilih pengajuan di **Waiting for me** lalu tinjau isinya di sisi kanan.
2. Masukkan **Approval comment** Anda.
3. Pilih aksi lalu konfirmasi; daftar otomatis berpindah ke tugas berikutnya, atau gunakan `J` dan `K` untuk berpindah item.

![Pengajuan yang dibuka oleh manajer di pusat persetujuan dua panel: daftar Waiting for me di kiri, kotak komentar serta tombol Approve, Reject, dan Return di kanan](https://static-docs.nocobase.com/v3/manual/foundation/approvals/document-handler-20261225.webp)

Jika Anda memegang tugas di beberapa cabang paralel—atau memegang tugas milik Anda sendiri sekaligus tugas delegasi maupun penanda tangan tambahan—tab akan muncul di bagian atas kartu tugas agar Anda dapat berpindah di antaranya dan mengirimkan tiap keputusan secara terpisah.

![Tugas paralel multi-cabang di pusat persetujuan dua panel: peninjau yang sama memegang tugas Legal review dan Finance review lalu berpindah di antaranya melalui tab pada kartu tugas](https://static-docs.nocobase.com/v3/manual/foundation/approvals/center-parallel-tasks-20261231.webp)

Aksi yang tersedia bergantung pada jenis node dan pengaturan alur:

**Aksi node persetujuan**

| Aksi | Hasil | Ketentuan komentar |
| --- | --- | --- |
| Approve | Melanjutkan ke tahap berikutnya, atau menunggu penyetuju lainnya | Opsional secara bawaan (dapat dikonfigurasi) |
| Reject | Mengakhiri pengajuan | Wajib secara bawaan (dapat dikonfigurasi atau dinonaktifkan) |
| Return | Mengembalikan pengajuan ke pemohon, tahap sebelumnya, atau tahap lebih awal yang pernah dilalui | Selalu wajib |

Saat pemungutan suara menggunakan rasio atau jumlah, penolakan dihitung sebagai satu suara tidak setuju dan tidak langsung mengakhiri pengajuan. Aplikasi juga dapat menyediakan [aksi kustom](../../../develop/app/approvals/extensions.md#tindakan-persetujuan-kustom), seperti **Ask for feedback** pada tangkapan layar di bawah ini, untuk menanyakan masukan kepada peninjau sebelumnya.

**Aksi node penanganan**

Node penanganan digunakan untuk melengkapi informasi atau menyelesaikan tugas, bukan untuk memberikan suara setuju atau tolak. Setelah semua bidang wajib diisi, klik **Complete** (komentar opsional secara bawaan) untuk meneruskan pengajuan ke tahap berikutnya.

**Aksi umum**

**Comment** dapat digunakan pada tahap mana pun untuk meninggalkan pesan (komentar wajib diisi) tanpa memengaruhi rute alur.

### Transfer dan tambah penanda tangan

<span class="edition-badge professional" title="Tersedia pada edisi Professional dan Enterprise">Professional+</span>

Kedua aksi ini berada di menu **More** pada kartu tugas (komentar opsional):

- **Transfer**: meminta orang lain menangani tahap ini. Pilih pihak yang mengambil alih lalu jelaskan alasannya.
- **Add signer**: bekerja dalam salah satu dari dua mode yang dikonfigurasi pada node—baik **melanjutkan ke depan** (penanda tangan tambahan menyetujui, menolak, mengembalikan, atau menyelesaikan tahap sama seperti penanggung jawab asli) maupun **dikembalikan untuk keputusan** (penanda tangan tambahan mengirimkan **Agree** atau **Disagree**—dengan komentar wajib saat tidak setuju—tanpa menolak pengajuan, dan penanggung jawab asli mengambil keputusan akhir).

Jika rentang orang dikonfigurasi untuk persetujuan atau tahap tersebut, pemilih hanya menampilkan orang di dalam rentang itu.

![Kartu tugas Pro: menu More menyediakan Transfer dan aksi kolaborasi lainnya, dengan aksi kustom Ask for feedback ditampilkan pada bilah aksi](https://static-docs.nocobase.com/v3/manual/foundation/approvals/task-more-menu-20261225.webp)

## Tembusan

Pengajuan yang ditembuskan hanya bersifat informasi dan tidak memerlukan aksi persetujuan. Pilih pengajuan tersebut di **Copied to me** untuk membaca atau memberi komentar. Klik **Mark as read** setelah membaca; sekadar membuka pengajuan tidak otomatis menandainya sebagai sudah dibaca.

![Daftar dua panel Copied to me yang menampilkan pengajuan di bawah tab All, Unread, dan Read](https://static-docs.nocobase.com/v3/manual/foundation/approvals/center-cc-20261225.webp)

## Delegasi persetujuan

<span class="edition-badge professional" title="Tersedia pada edisi Professional dan Enterprise">Professional+</span>

Sebelum bepergian atau mengambil cuti, Anda dapat menunjuk orang lain untuk menangani persetujuan yang masuk selama Anda tidak berada di tempat. Delegasi menggunakan dua menu di pusat persetujuan: **Delegation rules** di bagian bawah sidebar untuk mengelola aturan Anda, dan **Delegated by me** untuk menampilkan daftar pengajuan yang didelegasikan di samping setiap dokumen.

### Aturan delegasi

Buka **Delegation rules** di bagian bawah sidebar yang memiliki dua tab:

- **My delegations**: klik **New delegation**, pilih penerima delegasi serta tanggal mulai dan berakhir (kedua tanggal termasuk), lalu simpan.
  - Hanya persetujuan yang masuk selama periode aktif yang diteruskan ke penerima delegasi; pengajuan yang sudah ditugaskan sebelumnya tetap berada pada penanggung jawab asli.
  - Tahap yang melarang delegasi tetap memerlukan penanggung jawab asli, dan penerima delegasi tidak pernah memutuskan pengajuannya sendiri.
  - Delegasi hanya berlaku satu tingkat: persetujuan yang didelegasikan orang lain kepada Anda tidak diteruskan ke penerima delegasi Anda.
  - Anda dapat mengedit atau membatalkan delegasi yang belum dimulai. Untuk delegasi yang sudah berlaku, gunakan **Change end date** atau **End now**.
- **Delegated to me**: menampilkan delegasi yang diberikan orang lain kepada Anda. Pengajuan yang didelegasikan muncul langsung di **Waiting for me** dengan label nama orang yang Anda wakili, dan log aktivitas mencatat atas nama siapa aksi tersebut diambil.

![Drawer New delegation: pilih penerima delegasi, tanggal, dan zona waktu, dilengkapi pratinjau periode di bagian bawah](https://static-docs.nocobase.com/v3/manual/foundation/approvals/delegation-new-20261225.webp)

### Delegated by me dan penarikan kembali

Buka **Delegated by me** di sidebar pusat persetujuan untuk memantau pengajuan yang didelegasikan di samping setiap dokumen melalui tab **All**, **Needs assignee**, **Pending**, dan **Handled**. Ketika masa delegasi berakhir, pengajuan yang belum ditangani penerima delegasi tidak kembali secara otomatis:

- **Anda menariknya kembali**: pilih pengajuan di **Delegated by me** lalu klik **Recall** di header untuk menanganinya sendiri.
- **Penerima delegasi mengembalikannya**: penerima delegasi mengeklik **Give back** di bawah menu **More** pada kartu tugas.

Jika akun penerima delegasi dinonaktifkan atau penerima delegasi adalah pemohon itu sendiri, delegasi tidak berlaku dan pengajuan muncul di tab **Needs assignee** dengan lencana merah. Buka pengajuan tersebut lalu klik **Choose an assignee** untuk menugaskannya kepada diri sendiri atau orang lain.

![Daftar dua panel Delegated by me dengan tab All, Needs assignee, Pending, dan Handled serta tombol Choose an assignee di sisi kanan](https://static-docs.nocobase.com/v3/manual/foundation/approvals/delegated-list-20261225.webp)

## Cetak dan ekspor

<span class="edition-badge professional" title="Tersedia pada edisi Professional dan Enterprise">Professional+</span>

Buka pengajuan yang sudah dikirim, klik **Print** di header, lalu pilih templat:

- **Standard document**: pilih bagian yang ingin dicetak, lihat pratinjaunya, lalu klik **Print**. Untuk menyimpan sebagai PDF, pilih "Save as PDF" pada jendela cetak browser.
- **Word template**: lihat pratinjaunya lalu klik **Download Word** untuk mengunduh file `.docx` yang sudah terisi, kemudian cetak dari Word.

Standard document dapat menampilkan hasil persetujuan dengan dua cara: **Results of each step** hanya menampilkan pengajuan terbaru, sedangkan **Full process** menampilkan seluruh riwayat pengajuan, termasuk pengembalian dan transfer.

![Pratinjau cetak Standard document dengan pilihan templat dan konten di kiri serta pratinjau di kanan](https://static-docs.nocobase.com/v3/manual/foundation/approvals/print-dialog-20261225.webp)

Untuk mengolah riwayat persetujuan di spreadsheet, klik **More actions › Export approval record (CSV)**.
