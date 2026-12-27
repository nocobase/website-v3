---
title: Menjalankan pengujian
metaDescription: "Periksa prasyarat, jalankan pengujian kualitas manual maupun terjadwal di empat jenis pengujian, pantau eksekusi dimensi paralel, dan tangani hambatan atau pembatalan."
---

Pengujian kualitas dapat berjalan otomatis sesuai jadwal proyek atau ambang jumlah tugas, maupun dijalankan secara manual kapan saja—misalnya menjelang rilis atau setelah menyelesaikan fitur penting. Begitu dimulai, seluruh dimensi yang dipilih dijalankan secara paralel di Runner yang tersedia dan menyiarkan progres langsung ke tugas pengujian.

## Sebelum memulai

Pastikan prasyarat berikut sudah terpenuhi sebelum menjalankan pengujian:

- Proyek memiliki repositori kode yang terhubung dan berjalan di Studio Enterprise Edition.
- Tersedia minimal satu Agen yang aktif dan satu [Runtime](../configure/runtimes.md) yang online.
- Untuk eksekusi manual, pemicu pengujian memiliki akses ke proyek serta izin untuk membuat tugas, menjalankan pengujian kualitas, dan mengunggah lampiran. Eksekusi terjadwal dan otomatis mewarisi izin dari [penanggung jawab yang dikonfigurasi untuk jenis pengujian tersebut](settings.md#settings-by-test-type).

## Memulai pengujian

Untuk cakupan dan kebijakan pemicu default di keempat jenis pengujian, lihat [Empat jenis pengujian](overview.md#test-types). Ringkasan dukungan peluncuran manual adalah sebagai berikut:

| Jenis pengujian | Peluncuran manual |
| --- | --- |
| Daily | Hanya terjadwal; untuk langsung menguji tugas tertentu, jalankan pengujian Custom saja |
| Release | Tersedia kapan saja selama ada tugas yang menunggu rilis |
| Project | Tersedia kapan saja, mencakup seluruh skenario inti dan keseluruhan basis kode |
| Custom | Pilih tugas selesai tertentu atau seluruh basis kode proyek, dengan penyesuaian dimensi per eksekusi |

Untuk memulai pengujian secara manual:

1. Buka tab **Quality** di proyek Anda (atau beralih ke proyek melalui **Develop › Quality** di bilah samping).
2. Klik **Run test**, lalu pilih **Release**, **Project**, atau **Custom**.
3. Untuk pengujian Custom, pilih tugas selesai yang ingin dicakup (atau pilih seluruh basis kode proyek) dan sesuaikan dimensi yang aktif sesuai kebutuhan.
4. Kirim formulir lalu buka tugas pengujian yang baru dibuat untuk memantau eksekusinya.

![Memilih cakupan pengujian dan dimensi saat memulai pengujian kualitas](https://static-docs.nocobase.com/studio-en-quality-new-20261111-normal-2x.webp)

Studio mengunci cakupan pengujian dan versi skill masing-masing dimensi pada saat tugas pengujian dibuat. Perubahan pengaturan kualitas proyek setelahnya tidak memengaruhi pengujian yang sedang berjalan; mulai pengujian baru jika Anda ingin menerapkan cakupan atau standar yang diperbarui.

## Memantau progres pengujian

Setelah tugas pengujian dibuat, Studio mengatur eksekusinya dalam empat tahap:

1. Menentukan commit yang diuji dan secara otomatis melewati dimensi yang tidak terdampak oleh perubahan.
2. Menugaskan satu Agen untuk setiap dimensi yang aktif lalu menjalankannya secara paralel di Runner.
3. Setiap dimensi menyiapkan lingkungan uji dan data uji terisolasinya sendiri, menjalankan alat-alatnya, lalu mengirimkan hasil mentah beserta buktinya.
4. Setelah semua dimensi selesai, server Studio menggabungkan seluruh keluaran menjadi satu laporan pengiriman terpadu.

Hal penting yang perlu diperhatikan selama eksekusi:

- **Persiapan data uji**: Untuk aplikasi yang mendukung kumpulan data uji bawaan, Agen memuat dataset yang sesuai melalui `APP_TEST_DATA` sebelum menyalakan aplikasi terisolasi (misalnya, `quality` untuk pemeriksaan izin dan logika bisnis, atau `perf` untuk uji beban performa).
- **Cakupan uji fungsional**: Pengujian Daily, Release, dan Custom berbasis tugas hanya menjalankan berkas pengujian otomatis yang ditambahkan atau diubah oleh PR terkait (dan mencatat verifikasi manual jika tidak ada berkas pengujian yang berubah). Pengujian Project dan Custom cakupan seluruh basis kode menjalankan seluruh rangkaian pengujian.
- **Baca-saja terhadap kode produk**: Eksekusi kualitas tidak pernah memodifikasi kode produk. Ekspektasi bisnis yang ambigu dicatat sebagai **Questions**, sedangkan pemeriksaan yang terhambat karena lingkungan, akun, atau dataset belum tersedia dicatat secara eksplisit sebagai **Unverified** lengkap dengan alasannya.

Pantau status per dimensi, jumlah item yang diperiksa, dan durasi setiap tahap secara langsung dari **Quality › Testing issues** atau [Tugas saya](../use/my-tasks.md). Pada kartu riwayat pengujian di ringkasan Quality, klik **View all** untuk membuka daftar lengkap sesuai filter aktif.

![Daftar tugas pengujian yang menampilkan status eksekusi langsung di setiap dimensi](https://static-docs.nocobase.com/studio-en-quality-runs-20261111-normal-2x.webp)

## Menangani hambatan dan pembatalan

- **Menyelesaikan hambatan**: Jika pengujian berhenti sementara karena tidak ada Runtime online, izin proyek kurang, atau akun uji belum tersedia, lengkapi kebutuhan tersebut lalu balas komentar di tugas pengujian untuk melanjutkannya. Pertanyaan seputar ekspektasi bisnis dapat langsung dijawab oleh penanggung jawab melalui [Tugas saya](../use/my-tasks.md) atau [Memantau progres](../use/follow-progress.md).
- **Membatalkan pengujian**: Jika pengujian yang sedang berjalan tidak lagi diperlukan, batalkan langsung tugas pengujian tersebut. Hasil yang sudah dikirimkan oleh dimensi yang selesai tetap dipertahankan, sedangkan dimensi yang belum rampung ditandai **Cancelled**.

Setelah eksekusi selesai, buka [Laporan pengujian](reports.md) untuk meninjau bukti dan menindaklanjuti perbaikan.
