---
title: Menggunakan Agen
description: "Gunakan Coding Agent lokal dan Agen online untuk membuat, mengubah, dan menguji persetujuan NocoBase 3, serta pahami batasan Agen saat membantu tugas tertunda."
---

Di NocoBase 3, kami menyarankan Anda menggunakan **Agen** terlebih dahulu untuk merancang dan mengorkestrasi persetujuan. Di edisi Community, Agen lokal bekerja langsung di dalam repositori aplikasi; edisi Pro menambahkan [desainer alur](config.md) untuk pemeriksaan visual dan penyesuaian yang terarah.

Mengorkestrasi persetujuan dengan Agen memberikan empat keunggulan utama:

- **Memahami semantik bisnis secara langsung**: jelaskan peran, cabang multi-kondisi, dan izin field dalam bahasa sehari-hari untuk menghasilkan seluruh alur tanpa perlu mengonfigurasi node satu per satu. Detail yang belum disebutkan akan diisi mengikuti praktik umum, dan hal yang masih ambigu akan dikonfirmasi terlebih dahulu sebelum perubahan diterapkan.
- **Menghasilkan dan menjalankan pengujian otomatis**: setiap aturan bisnis diubah menjadi kasus uji otomatis lalu dijalankan, sehingga batas cabang dan izin dapat diverifikasi sebelum rilis tanpa merusak aturan yang sudah ada.
- **Mendukung ekstensi tingkat kode dan frontend kustom**: di luar formulir dan node bawaan, Agen dapat menulis [event](../../../develop/app/approvals/hooks.md) (Community mendukung event dasar; Pro menambah DB eksternal dan sinkronisasi asinkron) serta [halaman formulir kustom](../../../develop/app/approvals/form-pages.md) (Pro), dan developer dapat menambahkan [tindakan persetujuan kustom](../../../develop/app/approvals/extensions.md#tindakan-persetujuan-kustom).
- **Perubahan yang dapat diaudit dengan persetujuan manusia**: setiap perubahan menghasilkan diff yang jelas, ringkasan pengujian, dan laporan akses data, sementara pengaktifan atau pergantian versi selalu memerlukan konfirmasi manusia.

Kedua opsi menggunakan format definisi persetujuan dasar yang sama. Pilih berdasarkan alur kerja dan edisi yang Anda gunakan:

| Aspek | Agen lokal | Agen online (Pro+) |
| --- | --- | --- |
| Ruang kerja | Direktori sumber aplikasi (misalnya Claude Code, Codex) | Antarmuka admin di browser |
| Target yang diubah | File sumber persetujuan di repositori Git | Versi persetujuan di lingkungan yang sedang berjalan |
| Cara perubahan berlaku | Di-commit, di-build, dan dikirimkan melalui [pengiriman Git](config.md#kontrol-versi), lalu diaktifkan secara manual | Ditinjau di desainer, lalu diaktifkan melalui **Use this version** |
| Ekstensi | Event dasar, tindakan kustom; event DB eksternal dan halaman formulir (Pro) | Event, halaman formulir, pelengkapan field |
| Prasyarat | Direktori sumber aplikasi dan agen coding | [Pasang Pro](quickstart.md#install-pro-optional) dan aktifkan model chat di **System settings › AI › Model services** |
| Edisi | Community dan Pro | Pro |

Gunakan **Agen lokal** saat persetujuan dikembangkan berdampingan dengan kode aplikasi, ditinjau lewat PR, dikirimkan ke beberapa lingkungan, atau membutuhkan tindakan persetujuan kustom yang baru. Gunakan **Agen online** saat administrator ingin membuat, menyempurnakan, atau melengkapi label field langsung di lingkungan yang sedang berjalan.

## Konfigurasi persetujuan dengan Agen lokal

Agen lokal bekerja di dalam direktori sumber aplikasi dalam empat tahap:

1. **Sampaikan kebutuhan**: jelaskan persetujuan yang ingin dibuat atau diubah dalam bahasa sehari-hari di dalam direktori sumber.
2. **Hasilkan dan uji**: Agen menulis atau memperbarui file persetujuan dan secara otomatis menjalankan perintah rekayasa persetujuan di latar belakang untuk pemeriksaan statis serta pengujian otomatis terisolasi—Anda tidak perlu menjalankan perintah CLI secara manual. Agen akan bertanya terlebih dahulu sebelum berasumsi jika menemukan aturan yang ambigu.
3. **Pratinjau dan tinjau**: periksa formulir dan alur di aplikasi lokal, lalu verifikasi dua hal pada balasan Agen dan PR (lihat [Tata letak paket persetujuan](../../../develop/app/approvals/definition.md) untuk memeriksa file mana saja yang berubah):
   - **Diff**: pastikan perubahan hanya menyentuh persetujuan target, dengan field, langkah, kondisi, dan penangan yang tepat. Berikan perhatian khusus pada operasi baca atau tulis data bisnis yang baru ditambahkan.
   - **Hasil pengujian**: setiap aturan bisnis memiliki kasus uji yang sesuai dan seluruh pengujian lulus.
4. **Kirimkan dan aktifkan**: gabungkan perubahan dan kirimkan melalui [pengiriman Git](config.md#kontrol-versi), lalu ikuti [Verifikasi sebelum digunakan](config.md#kontrol-versi) di lingkungan target sebelum mengaktifkannya.

Jika diff kode sulit dibaca secara langsung, minta Agen merangkumnya:

```prompt
Jelaskan perubahan ini dalam bahasa bisnis yang sederhana, dan untuk setiap kebutuhan saya, sebutkan pengujian mana yang mencakupnya beserta hasilnya.
```

### Menjelaskan kebutuhan

Baik saat bekerja dengan Agen lokal maupun online, mencakup lima poin sejak awal akan menghemat banyak revisi:

- **Siapa yang memulai**: semua orang, atau peran tertentu.
- **Siapa yang menyetujui**: siapa yang menangani setiap langkah, dan apakah satu persetujuan sudah cukup atau semua orang harus setuju.
- **Kondisi**: langkah mana yang berlaku berdasarkan nominal, jenis, atau departemen, beserta batas pastinya (misalnya apakah "di atas 50.000" termasuk 50.000 atau tidak).
- **Visibilitas dan hak edit field**: field mana yang dapat dilihat, diedit, atau tidak boleh terlihat pada setiap langkah.
- **Tindakan setelah selesai**: siapa yang menerima tembusan atau notifikasi, dan apakah data bisnis perlu diperbarui.

Detail yang tidak disebutkan akan diisi mengikuti praktik umum dan dicantumkan dalam balasan Agen. Jika peran yang dimaksud belum ada atau terdapat beberapa orang dengan nama yang sama, Agen akan meminta klarifikasi terlebih dahulu.

### Referensi prompt umum

Contoh di bawah menggunakan persetujuan pembelian peralatan. Saat menggunakan Agen online, buka persetujuan target di desainer sebelum mengirim prompt lanjutan.

| Skenario | Contoh prompt | Hasil yang diharapkan dan catatan |
| --- | --- | --- |
| Membuat persetujuan | Buat persetujuan pembelian peralatan. Pemohon mengisi nama barang, jumlah, total nominal, tanggal dibutuhkan, dan alasan, serta dapat melampirkan penawaran harga. Peran manajer departemen menyetujui lebih dulu, lalu peran keuangan. Setelah disetujui, kirim tembusan ke tim pengadaan. | Menghasilkan persetujuan lengkap berisi field formulir, dua langkah persetujuan berurutan, satu langkah tembusan, dan pengujian dasar. |
| Menambahkan langkah untuk nominal besar | Untuk pembelian dengan total di atas 50.000, tambahkan persetujuan general manager setelah keuangan. Biarkan nominal 50.000 ke bawah tetap seperti sekarang. | Menambahkan cabang nominal dan langkah persetujuan general manager, lengkap dengan pengujian batas di bawah, sama dengan, dan di atas 50.000. |
| Persetujuan oleh kepala departemen | Ubah langkah pertama agar kepala departemen pemohon yang menyetujui. Jika departemen tersebut tidak memiliki kepala, terus cari ke departemen di atasnya. | Menentukan kepala dari departemen utama pemohon dan naik ke tingkat atas jika kosong. Memerlukan plugin departemen. |
| Mengatur izin field | Izinkan keuangan mengubah total nominal dan menambah lampiran saat menyetujui. Manajer departemen dan general manager hanya dapat melihat. Jangan tampilkan alasan kepada tim pengadaan saat menerima tembusan. | Mengatur izin tersembunyi, hanya-baca, dan dapat diedit per langkah. Semua orang di langkah yang sama memiliki visibilitas yang identik; Agen akan menyarankan pemisahan langkah jika tampilan harus berbeda. |
| Perbarui data bisnis setelah disetujui | Saat pembelian disetujui, kurangi anggaran departemen pengaju; jangan ubah anggaran jika ditolak atau dibatalkan. | Menghasilkan event persetujuan untuk mengurangi anggaran saat disetujui, atau mencantumkan prasyarat jika tabel anggaran belum ada. Lihat [Pengembangan › Event](../../../develop/app/approvals/hooks.md). |
| Mendiagnosis alasan versi belum bisa digunakan | Mengapa versi persetujuan pembelian peralatan ini belum bisa digunakan? Sebutkan apa yang kurang dan di mana masing-masing perlu diisi. | Agen online memeriksa versi di lingkungan saat ini; Agen lokal memeriksa file di repositori. Untuk penangan yang belum terisi, lihat [Penangan di beberapa lingkungan](config.md#kontrol-versi). |

## Konfigurasi persetujuan dengan Agen online

<span class="edition-badge professional" title="Tersedia di edisi Professional dan Enterprise">Professional+</span>

Agen online tersedia dari tiga titik masuk di antarmuka admin:

- **Membuat persetujuan**: klik **Describe it to the Agent** pada tab Flows di manajemen persetujuan.
- **Mengubah persetujuan**: klik **Ask Agent** di dalam desainer; Agen secara otomatis mengetahui persetujuan dan versi yang sedang dibuka.
- **Melengkapi field**: klik **Complete with Agent** di bawah Form fields untuk melengkapi label terlokalisasi, teks opsi, dan gaya tampilan bagi field yang sudah ada.

![Meminta Agen online di manajemen persetujuan untuk membuat persetujuan pembelian peralatan; panel mencantumkan apa yang bisa dan tidak bisa dilakukannya](https://static-docs.nocobase.com/v3/manual/foundation/approvals/agent-create-request-20261225.webp)

Setelah menyelesaikan perubahan, Agen melaporkan bagian yang diperbarui, apakah pemeriksaan lulus, serta bagaimana data contoh yang umum mengalir di dalam alur. Ketika satu giliran menyunting file paket persetujuan, kartu **Changes this turn** muncul di bawah balasan (mencantumkan file yang diubah beserta jumlah baris yang ditambah/dihapus, disimpan selama 30 hari); klik file mana pun untuk membuka dialog **View changes** terpadu khusus giliran tersebut, dilengkapi sakelar untuk beralih ke semua perubahan terhadap versi aktif:

![Balasan Agen yang memuat hasil pengujian, pengaturan bawaan yang dapat disesuaikan, dan langkah tindak lanjut oleh manusia](https://static-docs.nocobase.com/v3/manual/foundation/approvals/agent-reply-20261225.webp)

Selanjutnya, tinjau hasilnya di desainer dalam tiga langkah (menggunakan draf V2 klaim biaya sebagai contoh):

1. **Periksa versi dan alur**: pastikan nomor versi sesuai dengan balasan Agen (①), kondisi dan nominal sesuai dengan kebutuhan (②), serta tinjau setiap langkah yang bertanda `Changed` (③); klik lencana perubahan atau **More actions › View changes** di header untuk memeriksa perubahan terstruktur penuh, diff kode, dan semua file.

   ![Draf V2 di desainer, dengan penanda pada nomor versi, kondisi nominal, dan langkah persetujuan bersama keuangan](https://static-docs.nocobase.com/v3/manual/foundation/approvals/agent-review-version-20261226.webp)

2. **Periksa hasil pengujian**: buka **More actions › Test results**, klik **Run tests**, lalu pastikan tidak ada pengujian yang gagal (①) dan setiap aturan telah tercakup (②).

   ![Dialog hasil pengujian, dengan penanda pada jumlah yang lulus dan daftar kasus uji](https://static-docs.nocobase.com/v3/manual/foundation/approvals/agent-review-tests-20261226.webp)

3. **Periksa ringkasan perubahan dan aktifkan**: seseorang dengan izin "Publish approval flows" mengklik **Use this version** lalu memverifikasi risiko (termasuk referensi sub-alur dan akses data yang ditambahkan), status pengujian, serta ringkasan perubahan singkat sebelum mengonfirmasi—mengeklik **View all changes** kapan pun pemeriksaan file demi file diperlukan.

   ![Dialog konfirmasi sebelum menggunakan V2, menampilkan pemberitahuan referensi sub-alur, status pengujian, ringkasan perubahan, dan View all changes](https://static-docs.nocobase.com/v3/manual/foundation/approvals/use-version-20261231.webp)

Konfirmasi untuk mengaktifkan jika semuanya sudah sesuai; jika belum, batalkan dan lanjutkan penyempurnaan bersama Agen.

<span id="online-agent-permissions-and-limits"></span>

### Izin dan batasan Agen online

<span class="edition-badge professional" title="Tersedia di edisi Professional dan Enterprise">Professional+</span>

Agen online bertindak atas nama Anda dan tidak pernah melampaui izin yang Anda miliki. Selain izin Anda sendiri, administrator harus memilih **Custom scope** pada bagian **Action permissions** Agen dan memberikan izin yang diperlukan:

| Tindakan yang diinginkan | Izin yang perlu dipilih |
| --- | --- |
| Melihat persetujuan dan versi | View approval flows |
| Melihat permohonan orang lain | View all approvals |
| Membuat dan mengubah alur (tanpa kode) | View approval flows, Manage approval flows |
| Menulis hook event dan kode halaman langkah kustom | View approval flows, Manage approval flows, Edit approval code |
| Hanya menyesuaikan penangan di lingkungan ini | View approval flows, Configure approval participants |

> [!NOTE]
> Dengan opsi "Follow current user (business operations only)", Agen sama sekali tidak memiliki izin manajemen persetujuan dan bahkan tidak dapat melihat daftar persetujuan. "Edit approval code" mengizinkan penulisan hook event dengan akses basis data tingkat sistem, dan "Publish approval flows" mengontrol aktivasi versi serta pengaktifan persetujuan—keduanya merupakan izin berisiko tinggi dan sebaiknya hanya diberikan kepada administrator sistem.

Agen diperiksa dengan izin yang sama seperti manusia. Dengan "View all approvals", misalnya, Agen dapat membaca permohonan yang diajukan orang lain. Perintah yang memerlukan konfirmasi harus diselesaikan oleh manusia; Agen online tidak dapat menjalankannya meskipun memiliki izin, dan hanya menunjukkan halaman terkait:

- Menggunakan sebuah versi, atau mengaktifkan dan menonaktifkan persetujuan (termasuk saat "Publish approval flows" diberikan).
- Mengimpor persetujuan, atau menghapus persetujuan maupun versi.
- Menghentikan permohonan, menjalankan serah terima tugas, memulihkan masalah sub-alur, atau mengulang sinkronisasi eksternal.

Pengeditan online juga memiliki batasan berikut:

- Saat mengedit versi yang sedang aktif, Agen menyalinnya menjadi versi kandidat baru alih-alih mengubah versi aktif secara langsung.
- Versi yang sudah pernah menerima permohonan tidak dapat diedit; salin versi tersebut lalu edit salinannya.
- Gambar dan file biner sejenis tidak dapat dibaca atau dibuat.
- Sesi baru secara bawaan memiliki batas 200 langkah model per giliran (dapat dikonfigurasi melalui `approvals.agentMaxSteps`), dan setiap perintah berjalan maksimal 10 detik; pecah perubahan besar menjadi beberapa permintaan.

## Membantu tugas tertunda dengan Agen

<span class="edition-badge professional" title="Tersedia di edisi Professional dan Enterprise">Professional+</span>

Agen bisnis dapat membantu peninjau dan administrator mengelola tugas tertunda, sementara keputusan akhir tetap berada di tangan manusia:

- **Pratinjau dan draf komentar**: pada aplikasi bisnis yang memiliki Agen peninjau persetujuan, Agen memeriksa permohonan terhadap kebijakan, menandai risiko, dan menyiapkan draf komentar bagi peninjau.
- **Pemeriksaan hanya-baca dan pratinjau serah terima**: Agen yang berwenang dapat membaca permohonan, mencari pengguna, memeriksa status versi kandidat, dan melihat pratinjau dampak serah terima tugas.
- **Keputusan akhir hanya oleh manusia**: menyetujui, menolak, mengembalikan, mengaktifkan versi, mengimpor/menghapus persetujuan, dan mengeksekusi serah terima tugas selalu memerlukan konfirmasi manusia.
