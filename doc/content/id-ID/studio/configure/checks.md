---
title: Pemeriksaan
metaDescription: "Pilih sumber pemeriksaan PR untuk setiap repositori, konfigurasikan aturan otomatisasi branch, dan laporkan hasil CI eksternal serta log build ke Studio."
---

Sebelum kode di-merge, Studio membawa hasil pemeriksaan otomatis dan log build dari pull request terkait langsung ke halaman tugas sehingga penanggung jawab dapat meninjau semuanya di satu tempat. Sumber pemeriksaan tiap repositori dikonfigurasi terpisah dari metode build [Pratinjau PR](pr-previews.md), sehingga Anda bebas memadukan Studio dengan infrastruktur CI apa pun yang sudah dijalankan tim.

## Memilih sumber pemeriksaan

Buka **Settings › Code repositories** di proyek Anda, klik **Edit** pada baris **Checks** di repositori tujuan, pilih sumber pemeriksaan, lalu simpan:

| Sumber pemeriksaan | Paling cocok untuk | Cara hasil masuk ke Studio |
| --- | --- | --- |
| Agent self-check (default) | Repositori baru atau proyek yang belum memiliki CI khusus | Agen Pelaksana menjalankan skrip pemeriksaan proyek dan melaporkan hasilnya melalui `nb-studio check report` |
| Code-host CI | Repositori yang sudah menjalankan GitHub Actions, GitLab CI, atau pipeline host lain yang didukung | Studio membaca status pemeriksaan langsung dari PR atau MR terkait |
| External CI | Pemeriksaan yang berjalan di sistem CI terpisah seperti Jenkins | Pipeline melaporkan status dan URL log build ke Studio saat berjalan |

![Memilih GitHub Actions sebagai sumber pemeriksaan pada sebuah repositori](https://static-docs.nocobase.com/studio-guide-en-checks-20261127-a6340eebb255.webp)

## Aturan otomatisasi branch

Di bawah **Branch rules** pada kartu repositori yang sama, atur cara Studio bereaksi secara otomatis terhadap hasil pemeriksaan dan konflik merge:

- Apakah pemeriksaan wajib yang gagal otomatis membangunkan Lead Agent untuk mengatur perbaikan.
- Apakah kelulusan seluruh pemeriksaan otomatis memajukan tugas ke tahap berikutnya.
- Apakah konflik merge pada PR otomatis memicu penyelesaian konflik.
- Pemeriksaan mana saja yang ditandai sebagai **Advisory**—kegagalan pemeriksaan advisory tidak menghalangi merge normal di Studio, sedangkan pemeriksaan yang tidak masuk daftar advisory diperlakukan sebagai wajib.

Aturan proteksi branch bawaan di host kode Anda selalu tetap berlaku. Jika Anda menonaktifkan pemicu otomatis, cukup tinggalkan komentar pada tugas kapan pun Anda ingin meminta Lead Agent melanjutkan.

## Melaporkan hasil dari CI eksternal

Setelah memilih **External CI** di bawah **Checks**, Anda dapat menyalin prompt penyiapan di panel tersebut agar agen coding lokal memperbarui repositori secara otomatis, atau membuka langkah penyiapan manual. Dengan Jenkins sebagai contoh:

1. Buat kunci CI repositori di panel (hanya ditampilkan satu kali, berlaku 90 hari secara default). Di Jenkins, buat kredensial bertipe **Secret text** yang dapat diakses pipeline dengan ID `nb-studio-api-key`.
2. Commit skrip `ci/nb-studio-check.sh` yang dihasilkan ke repositori, lalu integrasikan variabel lingkungan dan tahap pemeriksaan `Jenkinsfile` yang dihasilkan ke pipeline Anda yang sudah ada: arahkan `NB_STUDIO_URL` ke URL Studio yang dapat dijangkau dari runner CI, dan muat `NB_STUDIO_API_KEY` dari kredensial Jenkins yang tadi dibuat. Jika CLI belum terpasang di runner, skrip otomatis mengunduh dan memasang versi `nb-studio` yang cocok dari `NB_STUDIO_URL`.
3. Perbarui tiap tahap dengan perintah pengujian proyek Anda yang sebenarnya, dengan memberi nama tersendiri bagi setiap pemeriksaan yang ingin ditampilkan terpisah di Studio. Misalnya, untuk melaporkan pemeriksaan bernama `test`:

```bash
sh ci/nb-studio-check.sh test pnpm test
```

Skrip melaporkan status `pending` sebelum menjalankan perintah, lalu melaporkan berhasil atau gagal berdasarkan kode keluar (exit code) lengkap dengan tautan ke log build Jenkins. Commit perubahan Anda, jalankan pipeline PR, lalu buka tab **Code & previews** pada tugas untuk memastikan `test` muncul pada commit terbaru (**Not reported yet** menandakan sumber yang dikonfigurasi belum mengirimkan hasil).

Untuk sistem CI mandiri lainnya, alihkan panel ke **Other CI**, gunakan skrip pelaporan yang sama, dan teruskan URL log pekerjaan melalui `BUILD_URL`. Jika CLI tidak dapat mendeteksi repositori atau commit secara otomatis di lingkungan CI Anda, berikan `--repository` dan `--sha` secara eksplisit ke `nb-studio check report` di dalam skrip.
