---
title: Ringkasan kualitas
metaDescription: "Pelajari cara fitur Quality di Studio Enterprise Edition memverifikasi proyek secara berkelanjutan melalui empat jenis pengujian dan enam dimensi, memelihara skenario inti, serta melengkapi pemeriksaan PR."
---

**Quality** memungkinkan tim memverifikasi setiap proyek secara berkelanjutan terhadap standar yang jelas dan terukur. Agen menjalankan alat pengujian mapan di dalam lingkungan terisolasi, server Studio mengurai langsung keluaran mentah alat tersebut (JUnit, SARIF, audit dependensi, Lighthouse, dan lainnya) untuk menyusun laporan pengiriman dan laporan dimensi, lalu temuan dikelompokkan berdasarkan akar masalah menjadi tugas tindak lanjut yang akan diuji ulang secara otomatis setelah perbaikannya di-merge.

Manajemen kualitas tersedia di Studio **Enterprise Edition**. Akses fitur ini dari **Develop › Quality** di bilah samping atau tab **Quality** di dalam proyek mana pun, yang tersusun dalam enam tampilan: **Overview**, **Testing issues**, **Core scenarios**, **Follow-ups**, **Metrics**, dan **Settings**.

![Alur kerja pengujian kualitas menyeluruh](https://static-docs.nocobase.com/studio-guide-flow-en-20261127-9b41b1faf872.svg)

![Pilih rentang 7, 30, atau 90 hari untuk memantau volume pengujian, temuan terbuka, dan tren tingkat kelulusan](https://static-docs.nocobase.com/studio-guide-en-quality-20261127-974c6ade0ca0.webp)

<span id="test-types"></span>

## Empat jenis pengujian

Setiap kali pengujian dijalankan, sebuah tugas pengujian dibuat. Setiap dimensi menyiapkan lingkungan terisolasi dan data ujinya sendiri di Runner, berjalan secara paralel, lalu mengirimkan hasilnya untuk dirangkai menjadi satu laporan pengiriman terpadu:

| Jenis | Cakupan | Pemicu |
| --- | --- | --- |
| Daily | Tugas bisnis yang baru selesai dan belum diuji | Berjalan sesuai jadwal harian setelah jumlah tugas selesai mencapai ambang yang dikonfigurasi |
| Release | Tugas tertunda yang belum dikirim ke produksi | Pemicu manual, atau otomatis saat jumlah tugas baru yang menunggu rilis mencapai ambang yang dikonfigurasi |
| Project | Skenario inti dan seluruh basis kode di seluruh proyek | Pemicu manual, atau terjadwal mingguan maupun bulanan |
| Custom | Tugas selesai yang dipilih secara manual, atau seluruh basis kode proyek | Pemicu manual, dengan penyesuaian dimensi per eksekusi |

Untuk mengaktifkan pemicu otomatis, lihat [Pengaturan kualitas](settings.md#settings-by-test-type). Untuk memulai pengujian secara manual dan memantau eksekusinya, lihat [Menjalankan pengujian](runs.md).

<span id="six-dimensions"></span>

## Enam dimensi

Studio hadir dengan enam dimensi bawaan—Fungsional, Izin, Keamanan, Performa, Kualitas kode, dan Pengalaman pengguna—masing-masing dengan kriteria kelulusan default yang tegas dan alat pengujian nyata. Pemeriksaan yang tidak dapat dijalankan karena lingkungan, akun, atau kumpulan data belum tersedia akan ditandai secara transparan sebagai **Unverified** dan tidak pernah dihitung lulus. Proyek dapat menyesuaikan standar dengan mengganti skill suatu dimensi atau menambahkan dimensi kustom di [Pengaturan kualitas](settings.md#customize-dimension-standards).

| Dimensi | Apa yang diperiksa | Kriteria kelulusan default | Alat utama |
| --- | --- | --- | --- |
| Fungsional | Skenario tugas bisnis, skenario inti, dan rangkaian pengujian otomatis | Skenario tugas gagal = 0; skenario inti gagal = 0; kegagalan uji akibat cacat produk = 0 | Vitest, Playwright, browser |
| Izin | Pemblokiran akses tanpa autentikasi, akses baca/tulis tidak sah lintas peran, kontrol positif, dan deklarasi izin endpoint | Bypass tanpa autentikasi = 0; baca tidak sah = 0; tulis tidak sah = 0; kegagalan kontrol positif = 0; endpoint tidak dideklarasikan = 0 | Mesin izin universal, Vitest |
| Keamanan | Kerentanan dependensi, kebocoran rahasia di kode dan riwayat Git, tinjauan keamanan kode sumber, dan pemindaian respons API | Kerentanan dependensi kritis/tinggi = 0; rahasia bocor = 0; temuan keamanan kode sumber kritis/tinggi = 0; peringatan pemindaian pasif tingkat tinggi = 0 | pnpm audit, gitleaks, Agen, OWASP ZAP |
| Performa | Ukuran bundle halaman awal, latensi P95 dan ukuran payload API, jumlah kueri SQL per permintaan, dan kueri lambat | JS awal ≤ 2 MB; P95 API ≤ 500 ms (10 sampel per endpoint); body respons API ≤ 500 KB; kueri SQL per permintaan ≤ 20; SQL terlambat ≤ 50 ms (`EXPLAIN`) | Lighthouse, autocannon, PostgreSQL |
| Kualitas kode | Tingkat duplikasi kode, fungsi dengan kompleksitas kognitif tinggi, berkas dan dependensi tidak terpakai, dependensi sirkular, dan tinjauan desain modul | Duplikasi ≤ 3%; fungsi baru dengan kompleksitas kognitif > 15 = 0 (> 50 ditandai kritis); berkas tak terpakai baru = 0; dependensi tak terpakai baru = 0; dependensi sirkular baru = 0; temuan tinjauan Agen tingkat tinggi = 0 | jscpd, eslint-plugin-sonarjs, knip, dependency-cruiser, Agen |
| Pengalaman pengguna | Standar UI desktop dan seluler, kualitas interaksi, serta aksesibilitas | Diperiksa terhadap standar UI proyek lengkap dengan langkah reproduksi dan tangkapan layar; pelanggaran **Must** di halaman yang sama digabung menjadi satu cacat, sementara rekomendasi **Should** dicantumkan di laporan | Browser, axe |

Catatan tambahan:

- **Isolasi pengujian keamanan**: Pemindaian keamanan hanya berjalan pada lingkungan terisolasi yang dibuat khusus untuk pengujian dan tidak pernah menyentuh sistem produksi atau sistem tim Anda yang aktif. Celah bypass kontrol akses dicakup pada dimensi Izin.
- **Baseline kualitas kode**: Studio membandingkan terhadap commit baseline untuk membedakan masalah yang baru muncul sekaligus tetap melacak utang teknis lama di laporan dan tugas pembersihan kode. Pada pengujian pertama tanpa baseline sebelumnya, seluruh temuan dihitung sebagai temuan baru. Linting dan pemeriksaan tipe ditangani oleh CI repositori.

<span id="scenarios"></span>

## Skenario inti

Setiap skenario inti mendefinisikan tujuan bisnis kritis beserta hasil yang diharapkan—misalnya, "Pemasok yang ditangguhkan tidak dapat membuat pesanan baru." Buka **Quality › Core scenarios** di proyek Anda untuk menelusuri setiap skenario berdasarkan modul bisnis beserta hasil yang diharapkan dan status verifikasi terkininya.

![Skenario inti yang dikelompokkan berdasarkan modul beserta status verifikasi terkininya](https://static-docs.nocobase.com/studio-en-quality-scenarios-20261111-normal-2x.webp)

Skenario inti disimpan di `.nb-studio/scenarios/` di dalam repositori proyek, sehingga ikut ditinjau kodenya dan dikelola versinya bersama kode aplikasi.

<span id="maintain-core-scenarios"></span>

## Memelihara skenario inti

Daftar skenario di `.nb-studio/scenarios/` berkembang secara berkelanjutan seiring aktivitas pengembangan dan pengujian harian:

- **Telusuri dan audit**: Buka **Quality › Core scenarios** untuk memeriksa seluruh skenario, hasil yang diharapkan, dan hasil verifikasi terbaru yang dikelompokkan per modul.
- **Tetap sinkron secara otomatis**: Agen memperbarui skenario yang terdampak selama tugas pengembangan rutin, dan pengujian proyek otomatis melengkapi skenario yang kurang serta membersihkan entri yang sudah usang.
- **Tambahkan aturan bisnis eksplisit**: Setiap kali muncul persyaratan kepatuhan penting atau kasus tepi, sebutkan secara eksplisit di deskripsi tugas atau komentar agar Agen memasukkannya ke daftar skenario inti untuk pengujian regresi berkelanjutan.

Konfigurasikan bahasa yang digunakan untuk deskripsi skenario yang baru dibuat di [Pengaturan kualitas](settings.md#scenario-language).

## Bagaimana Quality melengkapi pemeriksaan PR

- **Pemeriksaan PR dan CI**: Gerbang cepat pada satu pull request—pemeriksaan tipe, linting, pengujian unit, dan validasi build sebelum merge untuk menjaga branch utama tetap sehat. Lihat [Pemeriksaan](../configure/checks.md).
- **Quality**: Verifikasi tingkat sistem setelah beberapa tugas terintegrasi atau menjelang rilis—mencakup alur kerja bisnis menyeluruh, penegakan izin lintas peran, pemindaian keamanan, uji beban performa nyata, dan audit UX, lengkap dengan pelacakan tugas tindak lanjut serta metrik tren.

Jika Anda sudah siap memulai:

1. Konfigurasikan pemicu dan dimensi di [Pengaturan kualitas](settings.md) (pemicu otomatis nonaktif secara default untuk proyek baru).
2. Jalankan pengujian pertama Anda dan pantau eksekusinya di [Menjalankan pengujian](runs.md).
3. Tinjau bukti, terima hasil pengujian, dan selesaikan temuan di [Laporan pengujian](reports.md).
