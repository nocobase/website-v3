---
title: Penerimaan dan merge
metaDescription: "Periksa laporan pengiriman, pemeriksaan PR, dan tinjauan independen, uji di pratinjau PR langsung menggunakan peran bisnis sebenarnya, lalu lakukan merge atau kembalikan untuk perbaikan."
---

Setelah Agen menyelesaikan pengkodean, pengujian mandiri, dan tinjauan independen, Studio menyusun laporan pengiriman terstruktur dan mengajukan tugas tersebut untuk penerimaan. Cocokkan laporan pengiriman serta hasil pemeriksaan otomatis dengan kriteria penerimaan Anda—dan **selalu buka pratinjau langsung untuk menguji sendiri alur bisnis dan izin yang sebenarnya** sebelum melakukan merge.

Jika kebutuhan dan pengembangan dipisahkan ke dua peran, Pemohon menerima hasil bisnis terlebih dahulu, barulah Penanggung Jawab Pengembangan menggabungkan PR atau menyelesaikan tugas. Lihat [Alur kerja multi-peran](multi-role-workflow.md#requester).

## Meninjau laporan pengiriman

Buka tugas dari **My Tasks › Waiting for you** atau **Requester decisions** di [Kotak masuk](my-tasks.md#inbox). Periksa kartu **Needs you** di bagian atas, lalu telusuri laporan pengiriman:

![Tindakan penerimaan berada di bagian atas tugas di atas laporan pengiriman terstruktur](https://static-docs.nocobase.com/studio-en-req-accept-20261111-normal-2x.webp)

| Bagian | Hal yang perlu diperiksa |
| --- | --- |
| Sebelum dan pendekatan yang disepakati | Sesuai dengan permintaan awal dan seluruh aturan bisnis yang diputuskan selama diskusi |
| Perubahan | Cakupan pasti yang disertakan dalam pengiriman ini |
| Verifikasi | Catatan pengujian, lingkungan pemeriksaan, dan temuan tinjauan independen |
| Masalah tersisa | Butir yang belum selesai beserta dampaknya |
| Kriteria penerimaan | Hasil yang dapat diverifikasi lengkap dengan bukti pendukung |

Klik tangkapan layar yang terlampir untuk memperbesarnya. Jika bukti verifikasi penting belum ada, minta Agen melengkapinya sebelum Anda mengambil keputusan.

## Menguji di pratinjau langsung

> [!IMPORTANT] Selalu uji di pratinjau langsung—jangan langsung merge hanya karena pemeriksaan berwarna hijau
> Pemeriksaan otomatis dan tinjauan lintas model memang menangkap galat build, regresi, dan cacat kode yang jelas, tetapi tidak dapat menggantikan verifikasi produk secara langsung. Selalu buka pratinjau langsung dan jalankan skenario penerimaan Anda untuk memastikan tata letak UI, izin peran nyata, serta kasus tepi sudah tepat sebelum melakukan merge.

Ada **dua cara cepat untuk membuka pratinjau langsung** (ditandai di bawah):

1. **Sisi kanan baris PR di bawah judul tugas**: Klik **Preview** untuk langsung membuka aplikasi pratinjau, lalu klik **Account** di sampingnya untuk melihat dan menyalin kredensial administrator awal aplikasi pratinjau tersebut.
2. **Tab Code & previews**: Klik **Open preview** pada kartu PR yang tertaut, lalu pastikan di bagian bawah kartu status pratinjaunya adalah **Accessible** dan sudah mencerminkan commit terbaru.

![Membuka pratinjau langsung dan menyalin kredensial dari baris PR atau tab Code & previews](https://static-docs.nocobase.com/studio-en-preview-20261218-4281944573.webp)

Setelah masuk ke aplikasi pratinjau, periksa tiga hal berikut:

- **Pastikan commit terbaru**: Jika ada commit baru yang di-push setelah pratinjau dibangun, tunggu pratinjau selesai diperbarui sebelum menguji agar Anda tidak memeriksa kode lama.
- **Telusuri prototipe dan skenario penerimaan**: Bandingkan antarmuka yang berjalan dengan prototipe HTML yang telah disetujui dan kriteria penerimaan; uji alur utama—buat, edit, filter, setujui—serta kasus batas.
- **Beralih ke peran bisnis sebenarnya untuk memeriksa izin**: Jangan hanya menguji sebagai administrator sistem lalu langsung merge. Masuklah sebagai peran biasa dan peran terbatas untuk memastikan visibilitas menu, cakupan data tingkat baris, dan pemblokiran tindakan yang tidak diizinkan.

Untuk konfigurasi build pratinjau, percobaan ulang deployment, dan aturan lewati pratinjau, lihat [Pratinjau PR](../configure/pr-previews.md#pr-previews).

## Pemeriksaan PR dan tinjauan independen

Klik **View changes** untuk membuka PR langsung di layanan hosting kode Anda, atau gunakan tab **Code & previews** untuk memeriksa PR tertaut, status pemeriksaan, dan tautan log sekaligus:

![Hasil pemeriksaan PR, detail pratinjau, dan tombol merge di dalam tugas](https://static-docs.nocobase.com/studio-en-req-preview-20261111-normal-2x.webp)

- **Pemeriksaan PR**: Sumber pemeriksaan dikonfigurasi per repositori dan mendukung CI hosting kode, CI eksternal, atau pemeriksaan mandiri Agen (lihat [Pemeriksaan repositori](../configure/checks.md)). Semua pemeriksaan yang tidak ditandai **Reference** bersifat wajib; kegagalan pemeriksaan referensi tidak memblokir merge di Studio.
- **Tinjauan kode independen**: Dalam alur kerja standar, Lead Agent memprioritaskan Agen yang tersedia dan mumpuni dengan **penyedia model berbeda** untuk tinjauan independen (hanya beralih ke penyedia yang sama jika tidak ada model lintas penyedia yang tersedia). Kriteria tinjauan dan tingkat keparahan masalah diatur oleh [Skills](../project/skills.md) tinjauan proyek. Masalah yang memblokir dikembalikan ke pelaksana untuk diperbaiki; masalah di luar cakupan saat ini dicatat beserta dampak dan buktinya untuk ditindaklanjuti terpisah.

Jika PR yang menunggu penerimaan mengalami konflik merge atau gagal pada pemeriksaan wajib, klik **Resolve conflicts**, **Fix failed checks**, atau **Resolve conflicts and fix checks** pada kartu **Needs you**. Tugas akan kembali ke status **In Progress** agar Agen menanganinya secara otomatis:

![Mengembalikan pemeriksaan PR yang gagal ke Agen langsung dari kartu Needs you](https://static-docs.nocobase.com/studio-en-fix-20261218-fe655663f1.webp)

## Menggabungkan PR

Begitu pengujian pratinjau langsung lulus, PR sudah keluar dari draf, tidak ada konflik merge, dan semua pemeriksaan wajib berwarna hijau:

1. Klik **Merge**, periksa branch tujuan, metode merge, dan judul commit, lalu konfirmasi.
2. Jika ada commit baru masuk ke PR saat Anda sedang mengonfirmasi, Studio akan meminta konfirmasi ulang agar kode yang belum diverifikasi tidak pernah ter-merge secara tidak sengaja.
3. Setelah semua PR tertaut selesai di-merge, status tugas otomatis berubah menjadi **Done**.

Untuk tugas tanpa PR (seperti riset atau dokumentasi), klik **Accept** untuk menyelesaikan tugas.

**Batas kepemilikan dan merge**:

- Baik Lead Agent maupun Agen Pelaksana tidak dapat menerima tugas atau melakukan merge kode atas nama manusia.
- Proses merge menggunakan akun Git pribadi Anda yang terhubung terlebih dahulu, dan baru beralih ke koneksi Git ruang kerja jika akun pribadi belum terhubung. Izin dan aturan perlindungan branch pada hosting kode Anda selalu berlaku.
- Saat pemeriksaan wajib gagal atau belum memiliki hasil laporan, anggota yang memiliki izin override dapat memilih **Merge anyway** dengan menyertakan alasan; Studio mencatat tindakan ini di PR maupun aktivitas tugas (Agen tidak dapat melakukan override).

Jika Anda melakukan merge PR langsung di layanan hosting kode, Studio akan menyinkronkan statusnya secara otomatis melalui webhook atau polling. Gunakan **Mark as merged** hanya bila pencatatan manual diperlukan. Untuk melacak pengiriman setelah merge, lihat [Rilis](../release/overview.md).

## Mengembalikan untuk perbaikan

Jika Anda menemukan ketidaksesuaian saat menguji pratinjau atau meninjau laporan, jangan memaksakan merge. Klik **Send back**, jelaskan dengan jelas **akun apa yang Anda gunakan, langkah apa yang Anda lakukan, apa yang sebenarnya terlihat, dan apa yang Anda harapkan**, lalu kirim. Tugas kembali ke status **In Progress** agar Lead Agent menugaskan perbaikan dan mengajukannya ulang untuk penerimaan:

```prompt
Saat masuk ke pratinjau sebagai staf pembelian, saya masih bisa membuat pesanan baru untuk pemasok yang ditangguhkan. Blokir pembuatan pesanan baru bagi pemasok yang ditangguhkan, namun pesanan yang sudah ada harus tetap dapat dilihat dan tetap bisa menerima barang.
```

<span id="reopen"></span>

## Membuka kembali tugas

Tugas yang dikelola oleh Lead Agent tetap dapat dilanjutkan meski sudah berstatus **Done** atau **Canceled**. Saat penanggung jawab tugas menyebut `@` Lead Agent di komentar dan menjelaskan pekerjaan lanjutannya, tugas otomatis kembali ke status **In Progress**. Jika masih ada serah terima kepemilikan yang tertunda, selesaikan serah terima tersebut terlebih dahulu.
