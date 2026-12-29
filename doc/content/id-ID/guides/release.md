---
title: Rilis ke produksi
metaDescription: "Menggunakan peluncuran opname perangkat sebagai contoh, deploy ke lingkungan staging yang di-host Studio setelah merge agar tim dapat mencobanya lebih dulu, pilih issue rilis ini dari daftar menunggu rilis dan beri tag di repositori, lalu deploy ke server Anda sendiri dengan panduan deployment Studio dan catat versi yang berjalan di produksi."
deprecated: true
---

Setelah proyek berada di Studio, setiap tahapan menuju produksi terlihat di halaman **Releases** milik proyek: lingkungan mana yang sudah memuat suatu perubahan, issue apa saja yang termasuk dalam rilis ini, dan versi berapa yang berjalan di produksi.

Studio hanya meng-host lingkungan preview dan staging. Lingkungan produksi berjalan di server Anda sendiri. Studio tidak terhubung ke server tersebut; Studio hanya menyediakan panduan deployment dan mencatat versi yang berjalan di produksi.

| Tahap | Lokasi berjalan | Waktu pembaruan |
| --- | --- | --- |
| Preview | Di-host oleh Studio | Setiap PR, sudah disiapkan di [Membawa proyek ke Studio](bring-into-studio.md) |
| Staging | Di-host oleh Studio | Setelah setiap merge, dibangun dan di-deploy oleh CI |
| Release | Repositori kode | Saat Anda membuat tag di repositori yang cocok dengan jalur rilis |
| Production | Server Anda | Deploy menggunakan panduan deployment, lalu catat versinya di Studio |

![Halaman Releases proyek: tahapan Preview, Staging, Release, dan Production, dengan daftar issue menunggu rilis di bawahnya](https://static-docs.nocobase.com/20261030-studio-project-releases.webp)

## 1. Deploy ke staging setelah merge

Staging adalah tempat tim mencoba fitur sebelum masuk ke produksi. Administrator menambahkan lingkungan terkelola di **Hosted environments**. Lihat [Lingkungan deployment](../studio/admin/environments.md).

Buka halaman **Releases** proyek itam-lite lalu klik **Deployment guide** pada kolom **Staging**. Masukkan `itam-lite-staging` sebagai ID aplikasi, pilih lingkungan staging, lalu klik **Connect CI** pada baris **Connect CI**. Mulai saat itu, CI repositori akan membangun dan mengunggah artefak setelah setiap merge lalu men-deploy-nya ke staging.

![Men-deploy staging: serahkan ke agen, hubungkan CI, atau jalankan perintah sendiri](https://static-docs.nocobase.com/20261030-studio-staging-deploy.webp)

Setelah terhubung, lakukan merge pada PR lain dan staging akan diperbarui. Minta Xu Ning (rekan bisnis) menjalankan proses sebenarnya di staging: mulai opname untuk satu lokasi, minta dukungan TI memeriksa beberapa perangkat, akhiri opname, lalu periksa ringkasan hasil dan daftar selisihnya. Jika ada yang keliru, buat issue baru di Studio.

**Selesai jika**: kolom **Staging** pada halaman **Releases** menampilkan versi yang berjalan di staging, dan Xu Ning telah menyelesaikan satu kali opname di staging.

## 2. Periksa issue yang menunggu rilis

Bagian **Pending release** di bagian bawah halaman **Releases** mencantumkan issue yang sudah selesai tetapi belum dirilis, dan kolom **Where it is** menunjukkan apakah masing-masing berstatus **In staging** atau **Not deployed yet**. Sebelum merilis, periksa bagian ini untuk melihat fitur apa saja yang akan masuk ke produksi. Saat ini bagian tersebut menampilkan issue opname perangkat dan pensiun perangkat.

## 3. Siapkan jalur rilis

Jalur rilis menentukan tag mana yang dianggap sebagai rilis, misalnya `v*`. Buka **Settings › Code repositories** milik proyek, edit **Release lines** untuk itam-lite, lalu masukkan `v*`. Tanpa jalur rilis, kolom **Release** akan meminta Anda menyiapkannya terlebih dahulu.

## 4. Beri tag dan terbitkan rilis

Pada kolom **Release**, klik **How to publish**:

1. Pilih repositori itam-lite dan jalur rilis `v*`.
2. Di bawah **Based on staging environment**, pilih lingkungan staging yang baru Anda siapkan. Commit targetnya adalah commit yang sedang berjalan di staging.
3. Anda dapat mengubah **Suggested tag**, misalnya menjadi `v1.1.0`.
4. Periksa **Included issues** dan daftar issue yang tidak disertakan, lalu pastikan fitur opname perangkat dan pensiun perangkat sama-sama masuk.
5. Klik **Copy commands** dan jalankan perintah tersebut di repositori itam-lite.

![Menerbitkan rilis: pilih jalur rilis dan lingkungan staging, periksa issue yang disertakan, lalu salin perintah tag](https://static-docs.nocobase.com/20261030-studio-publish-pending.webp)

Begitu tag di-push, Studio mendeteksinya dan memperbarui status issue yang disertakan.

**Selesai jika**: repositori memiliki tag `v1.1.0`, kolom **Release** menampilkan versi ini, dan opname perangkat serta pensiun perangkat tidak lagi muncul di bawah **Pending release**.

## 5. Deploy ke server Anda

Pada kolom **Production**, klik **Deployment guide**, pilih versi `v1.1.0`, lalu pilih **Docker** atau **Installer** sesuai server Anda. Bagian 1 menggunakan Docker, jadi pilih Docker.

Kami menyarankan opsi **Let your agent deploy it**: salin prompt-nya ke agen coding Anda. Agen memerlukan akses SSH ke server. Agen akan mengunduh artefak, membangun image, menghasilkan konfigurasi, mencadangkan basis data sebelum upgrade, dan terakhir memastikan aplikasi dapat diakses.

![Panduan deployment: pilih versi dan metode, lalu berikan prompt-nya ke agen Anda](https://static-docs.nocobase.com/20261030-studio-deploy-guide.webp)

Setelah deployment selesai, klik **I have deployed it — record as v1.1.0**. Kolom **Production** menampilkan versi yang berjalan di produksi serta berapa versi tertinggal dari rilis terbaru.

> [!NOTE] Rilis pertama Anda di Studio
> Selama produksi belum memiliki catatan versi, panduan deployment memberikan perintah untuk instalasi pertama. Karena itam-lite sudah di-deploy pada Bagian 1, saat memberikan prompt ke agen coding Anda, tambahkan keterangan: itam-lite sudah berjalan di server, perlakukan ini sebagai upgrade, cadangkan basis data terlebih dahulu, dan pertahankan konfigurasi serta data yang sudah ada.

Hanya pemimpin proyek yang dapat melihat panduan deployment dan mencatat versi yang telah di-deploy.

**Selesai jika**: lingkungan produksi itam-lite menjalankan `v1.1.0`, kolom **Production** mencatat versi yang sama, dan manajer aset dapat memulai opname kuartalan pertama di produksi.
