---
title: Mengelola proyek
metaDescription: Pantau progres pengiriman proyek dan kelola anggota, repositori kode, atribusi commit bawaan, variabel eksekusi Agen, serta penghapusan atau pemulihan proyek.
---

Proyek adalah unit inti di Studio untuk mengorganisasi repositori kode, tugas, alur kerja, pengetahuan, dan kredensial runtime Agen. Dari ruang kerja proyek, progres tugas dan rilis dapat terlihat sekilas sambil tetap menjaga pemisahan akses anggota, atribusi commit, dan variabel lingkungan untuk masing-masing proyek.

<span id="project-overview"></span>

## Ringkasan proyek

Tab **Overview** merangkum jumlah tugas, distribusi status, dan progres rilis. Langkah penyiapan yang belum selesai—seperti menghubungkan repositori atau mengonfigurasi pemeriksaan dan pratinjau—ditampilkan di bagian **Next steps**.

![Ringkasan proyek yang menampilkan tugas dan progres pengiriman](https://static-docs.nocobase.com/studio-en-project-overview-20261111-normal-2x.webp)

Pemimpin proyek dan administrator dapat membuka **Settings › General** untuk memperbarui nama proyek, deskripsi, dan **Default commit attribution** (mengatribusikan commit sepenuhnya kepada anggota atau mencantumkan Agen sebagai co-author; preferensi atribusi pribadi di profil anggota memiliki prioritas lebih tinggi daripada pengaturan bawaan proyek). Anda juga dapat memperbarui status, prioritas, serta tanggal mulai dan selesai proyek di bagian propertinya.

- Bandingkan jumlah tugas selesai dan waktu siklus pengiriman lintas proyek di [Efisiensi pengiriman](../insights/efficiency.md).
- Periksa status eksekusi dan log untuk satu tugas di [Memantau progres](../use/follow-progress.md).
- Tinjau perubahan yang sudah di-merge dan status rilis di [Rilis](../release/overview.md).
- Pada proyek Edisi Enterprise, tugas pengujian kualitas juga muncul di daftar **Tasks**; lihat cakupan pengujian dan temuan di tab **Quality** proyek (lihat [Ringkasan kualitas](../quality/overview.md)).
- Konfigurasikan alur kerja pengembangan bawaan, pemilik bawaan, dan skill tetap proyek di tab **Workflows** (lihat [Alur kerja](workflows.md)).

## Anggota proyek

Buka tab **Members** proyek untuk mencari dan menambahkan anggota ruang kerja yang sudah ada. Pengguna baru harus bergabung ke ruang kerja terlebih dahulu (lihat [Anggota dan peran](../admin/members-and-roles.md)), atau Anda dapat langsung memasukkan mereka ke proyek saat mengirim undangan.

![Pengaturan anggota proyek dan pemimpin proyek](https://static-docs.nocobase.com/studio-en-project-members-20261111-normal-2x.webp)

- **Everyone**: seluruh anggota ruang kerja dapat melihat proyek ini.
- **Project members only**: akses dibatasi hanya untuk anggota proyek dan administrator.
- **Project lead**: dipilih dari anggota proyek saat ini. Sebelum menghapus pemimpin proyek yang sedang menjabat, tunjuk anggota lain sebagai penggantinya terlebih dahulu.

<span id="connect-an-existing-repository"></span>

## Pengaturan repositori

Kelola repositori Git yang terhubung di **Settings › Code repositories**. Satu proyek dapat menautkan beberapa repositori, dengan repositori pertama di daftar berperan sebagai repositori utama. Memutuskan tautan repositori hanya melepas koneksinya dari proyek dan tidak pernah menghapusnya di platform Git Anda. Setiap kartu repositori mengatur sumber pemeriksaan, aturan branch, dan build pratinjau secara mandiri—lihat [Pemeriksaan](../configure/checks.md) dan [Pratinjau PR](../configure/pr-previews.md).

![Mengonfigurasi pemeriksaan, aturan branch, dan pratinjau pada kartu repositori](https://static-docs.nocobase.com/studio-guide-en-repository-20261127-ef8757adea8b.webp)

**Menghubungkan repositori yang sudah ada**: Di **New project**, pilih **Existing repository** lalu tentukan repositori target yang dapat diakses melalui koneksi Git ruang kerja Anda:

- Untuk aplikasi yang sudah berjalan, pilih **Do not initialize**.
- Untuk menambahkan kerangka awal aplikasi, pilih **NocoBase application** atau lakukan inisialisasi dari prompt. Agen akan mempertahankan semua berkas yang ada lalu membuka branch baru dan PR berisi perubahan inisialisasi agar dapat diterima pemilik proyek.
- Jika Anda belum menyiapkan repositori, pilih **Add later**. Untuk memulai dari aplikasi kosong, lihat [Membuat proyek pertama Anda](../setup/new-project.md).

<span id="agent-run-variables"></span>

## Variabel eksekusi Agen

Konfigurasikan variabel lingkungan dan kredensial rahasia untuk tugas pengembangan di **Settings › Agent run variables**. Variabel dapat diterapkan ke seluruh proyek atau hanya ke satu repositori. Apabila beberapa variabel memiliki nama yang sama, cakupan yang lebih spesifik menimpa cakupan yang lebih luas dengan urutan **Project → Repository → Agent**:

- Nilai langsung disembunyikan setelah disimpan, dan tindakan menampilkan nilai rahasia akan mencatat siapa yang melihatnya dan kapan.
- Saat Anda memilih **Read from runtime**, nilai tetap tersimpan di host Runner alih-alih di basis data Studio. Tim operasional menyediakannya langsung di Runner melalui `nocobase-runner env set NAME` (lihat [CLI nocobase-runner](../reference/runner.md#environment-variables)).
- Aktifkan **Shared runtimes only** untuk memastikan pekerjaan yang membawa variabel sensitif hanya dijadwalkan di Runtime bersama dan tidak pernah dijalankan di Runtime pribadi.

> [!NOTE] Variabel eksekusi Agen vs. variabel aplikasi yang dihosting
> Koneksi basis data dan konfigurasi pihak ketiga yang dibutuhkan saat runtime oleh aplikasi pratinjau atau pengujian ditempatkan di [Lingkungan](../admin/environments.md) atau variabel masing-masing aplikasi, bukan di variabel eksekusi Agen.

## Menghapus dan memulihkan proyek

Administrator dapat menghapus proyek yang sudah tidak lagi dikelola melalui menu tindakan lainnya pada proyek. Menghapus proyek hanya menghapus pengelompokan proyeknya—tugas yang ada tetap utuh di luar proyek, dan repositori di platform Git tidak tersentuh.

Untuk memulihkan tampilan kolaborasi proyek yang telah dihapus, buat proyek baru, hubungkan kembali repositori Git aslinya, lalu pindahkan tugas-tugas yang tersimpan kembali ke dalamnya. Memori proyek yang berada di `.nb-studio/memory/` di dalam repositori akan kembali tersedia secara otomatis begitu repositori terhubung kembali.
