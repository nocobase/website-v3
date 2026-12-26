---
title: FAQ dan pemecahan masalah
metaDescription: "Mulai dengan agen coding lokal Anda untuk diagnosis cepat, lalu pecahkan masalah umum Studio terkait instalasi, masuk, runtime, konkurensi, platform Git, dan pratinjau."
---

Saat Anda menemui galat, tugas yang macet, atau pratinjau yang bermasalah, mulailah dengan meminta agen coding lokal yang terhubung ke Studio untuk memeriksa status langsung dan log—lalu gunakan daftar periksa skenario di bawah ini untuk menemukan akar masalahnya.

## Tanyakan kepada agen coding lokal Anda terlebih dahulu

Jika Anda sudah menyiapkan operasional lokal sesuai panduan [Operasikan Studio dengan Agen lokal](../admin/local-agent-ops.md) (atau menghubungkan `nb-studio` mengikuti [Gunakan di agen coding lokal](../join/local-agent.md)), Anda tidak perlu mencari-cari di berbagai halaman dan jendela terminal secara manual. Kirim gejala galat, kunci tugas, dan **Request ID** yang disalin langsung ke agen coding lokal Anda agar ia dapat memeriksa status tugas, eksekusi terbaru, kesehatan runtime, dan log diagnostik yang sudah disensor melalui `nb-studio` (jangan pernah menempelkan kata sandi, token, atau rahasia ke dalam prompt):

```prompt
Tugas PM-12 macet di antrean pada sebuah runner, dan toast galat menampilkan request ID req_xxx. Gunakan nb-studio (lihat https://docs.nocobase.com/studio/reference/cli) untuk memeriksa tugas ini, runtime terkait, dan eksekusi terbaru, lalu jelaskan mengapa tugas ini terhambat dan langkah apa yang perlu saya lakukan selanjutnya.
```

Untuk masalah kompleks yang melibatkan server Studio sekaligus runner, gabungkan diagnostik dalam tiga langkah:

1. Klik **Copy request ID** pada detail galat dan catat kunci tugas, nama runtime, serta stempel waktunya.
2. Ekspor bundel log server dan runtime yang disensor secara otomatis dari **Settings › Diagnostics › Logs** atau melalui `nb-studio logs export` (lihat [Log diagnostik](../admin/logs.md)).
3. Gabungkan log secara kronologis berdasarkan request ID dengan `nb-studio logs timeline`, lalu berikan berkas `timeline.jsonl` yang dihasilkan kepada agen coding lokal Anda untuk dianalisis.

## Instalasi dan masuk

| Gejala | Yang perlu diperiksa dan cara memperbaikinya |
| --- | --- |
| Domain terbuka tetapi tidak menampilkan halaman masuk | Pastikan URL menyertakan `/main/` (seperti `https://studio.example.com/main/`), lalu periksa kesehatan kontainer dan aturan penerusan reverse proxy. Lihat [Deployment produksi](../setup/install.md) |
| Akun admin awal tidak bisa masuk | Periksa kembali `INITIAL_ADMIN_USERNAME` dan kata sandi yang diatur saat inisialisasi pertama; mengubah variabel lingkungan tersebut setelahnya tidak mereset akun yang sudah ada |
| Kontainer terus-menerus restart | Jalankan `docker compose logs --tail=100 studio` lalu periksa sintaksis `config.yml`, konektivitas basis data, dan izin tulis pada direktori `storage` |
| CLI tetap berstatus keluar setelah persetujuan di browser | Biarkan `nb-studio login` tetap berjalan di terminal sampai persetujuan di browser selesai; jika kode kedaluwarsa, jalankan ulang perintah untuk mendapatkan kode baru |
| Undangan menampilkan **Email not sent** | Salin tautan undangan dari dialog agar anggota dapat langsung bergabung, lalu periksa `app.publicOrigin`, `mailers`, dan `users.invitations.mailer` di `config.yml`. Lihat [Notifikasi](../admin/notifications.md#invitation-email) |
| Beberapa menu lanjutan tidak muncul | Pastikan akun Anda memiliki peran dan izin halaman yang diperlukan di proyek target (lihat [Anggota dan peran](../admin/members-and-roles.md)). Akses ke ruang kerja Kualitas juga bergantung pada konfigurasi instans Studio dan akses proyek Anda—lihat [Manajemen kualitas](../quality/overview.md) |

## Runtime dan konkurensi

| Gejala | Yang perlu diperiksa dan cara memperbaikinya |
| --- | --- |
| Runtime berstatus **Offline** | Jalankan `nocobase-runner status` di mesin runner sebagai pengguna sistem yang menjalankan layanan untuk memeriksa daemon latar belakang, konektivitas jaringan, dan URL Studio |
| Alat coding tidak terdeteksi atau keluar sesi | Beralihlah ke pengguna sistem layanan, instal dan masuk ke alat coding, lalu deteksi ulang alat dari halaman **Runtimes** di Studio |
| Alat berfungsi di terminal tetapi tidak di layanan latar belakang | Dari terminal tempat alat tersebut berfungsi, jalankan ulang `nocobase-runner service install` untuk menangkap ulang `PATH` dan variabel proxy |
| Tugas tetap di **Backlog** dan tidak berlanjut | Klik **Start** untuk menyerahkannya ke Lead Agent, lalu periksa tugas pendahulu, status inisialisasi proyek, dan alasan antrean |
| Tugas tetap antre sementara runner lain sedang menganggur | Buka tampilan **Agent queue** di [Tugas saya](../use/my-tasks.md#agent-queue) untuk melihat alasan tunggu—periksa apakah runner asal sedang penuh, langkah lain dari tugas yang sama masih berjalan, atau apakah ada runner online yang memiliki alat dan model yang diperlukan dalam kondisi sudah masuk. Lihat [Penyetelan runtime](../configure/runtime-tuning.md) |
| Runner online tetapi berstatus **Paused** | Periksa tag **Low disk**, **Low memory**, atau **High CPU** di samping status dan ikuti panduan pemulihan di [Penyetelan runtime](../configure/runtime-tuning.md). Jika ruang disk menipis, bersihkan ruang kerja lama dengan `nocobase-runner gc`. Runner khusus tim sebaiknya memiliki minimal **16 vCPU / 32 GB RAM / 200 GB+ disk**; uji coba lokal dapat dimulai dengan **konkurensi 2 / 8 GB RAM** (lihat [Perencanaan perangkat keras dan kapasitas](../setup/hardware.md)) |
| Kuota alat coding habis atau terkena pembatasan laju (rate limit) | Jika waktu reset dilaporkan, tugas akan menunggu secara otomatis. Setelah tiga kegagalan rate-limit berturut-turut, pemilik tugas dapat melanjutkan, mengganti Agen, atau mengganti runtime; kode yang belum di-push tetap aman di ruang kerja runner asal. Lihat [Pantau progres](../use/follow-progress.md) |

## Platform Git dan pratinjau

### GitHub, GitLab, dan izin repositori

- **Galat webhook di jaringan privat**: Jika platform Git Anda tidak dapat menghubungi alamat Studio privat, nonaktifkan webhook untuk koneksi tersebut di **Settings › Integrations › Git** agar Studio melakukan polling setiap menit sebagai gantinya.
- **Repositori baru tidak muncul di daftar**: Periksa apakah GitHub App Anda diinstal dengan akses **All repositories** atau apakah repositori baru tersebut sudah dipilih secara eksplisit, lalu tautkan di [Pengaturan proyek](../project/settings.md).
- **Akun Git pribadi tidak dapat mendorong (push) PR**: Jika akun pribadi yang ditautkan hanya memiliki akses baca-saja atau otorisasinya kedaluwarsa, operasi tulis langsung gagal dan tidak diam-diam beralih ke koneksi tim. Berikan akses tulis, otorisasi ulang akun, atau lepaskan tautannya untuk memakai koneksi tim.
- **Login Git atau CLI di host runner diabaikan**: Untuk repositori yang terhubung di Studio, Agen hanya memakai **otorisasi Git pribadi → koneksi tim/organisasi** dan tidak pernah menggunakan login lokal host runner. Kredensial lokal runner hanya berlaku untuk repositori yang tidak terhubung atau sesi tanpa proyek; lihat [Urutan kredensial Git](../configure/git.md#git-credential-order).

| Gejala GitLab | Yang perlu diperiksa |
| --- | --- |
| Menyimpan koneksi menyatakan token tidak dapat melihat grup | Cocokkan subjalur deployment GitLab dan ejaan jalur grup lengkap dengan URL repositori; pastikan grup pemilik token, tanggal kedaluwarsa, dan cakupan `api` sudah benar |
| Koneksi tampak sehat, tetapi checkout gagal dengan `HTTP Basic: Access denied` | Perluas daftar repositori pada kartu koneksi untuk memeriksa koneksi dan metode clone yang dipakai proyek; jika otorisasi Git pribadi aktif, periksa juga akses akun pribadi tersebut ke repositori privat |
| Tugas melaporkan CLI platform tidak ditemukan (misalnya `glab: command not found`) | Di runner yang mengeksekusi tugas, verifikasi CLI sebagai pengguna sistem layanan lalu jalankan ulang `nocobase-runner service install` untuk memperbarui `PATH` layanan |
| Pemeriksaan gagal, tetapi log job tidak dapat dibaca | Pastikan kegagalan berasal dari GitLab CI serta jalur proyek, nomor MR, dan akun memiliki izin untuk membaca pipeline. Anda dapat memverifikasinya langsung di runner dengan `glab ci get --merge-request <mr-number> -R <repo-path>` dan `glab ci trace <job-id> -R <repo-path>` |
| Menautkan MR secara manual gagal membaca MR atau tidak menampilkan pemeriksaan | Verifikasi jalur repositori dan nomor MR, serta pastikan koneksi GitLab Studio memiliki izin untuk membaca MR maupun pipeline-nya |

Untuk cakupan token di platform lain, pengujian kunci SSH, urutan kredensial, dan pengaturan otorisasi pribadi, lihat [Integrasi platform Git](../configure/git.md).

### Pemeriksaan, pratinjau PR, dan pengiriman

- **Tidak ada hasil pemeriksaan yang muncul**: Verifikasi sumber pemeriksaan yang dikonfigurasi pada repositori—CI host kode, CI eksternal, dan pemeriksaan mandiri Agen berjalan secara terpisah dan tidak mencampur hasil. Lihat [Pemeriksaan repositori](../configure/checks.md).
- **Pratinjau PR tidak dibuat**: Pastikan **No preview environment** tidak dicentang pada tugas dan PR tidak memiliki label `no-preview`, lalu periksa mode build repositori, catatan build untuk commit terbaru, dan konektivitas dari CI ke Studio. Lihat [Pratinjau PR](../configure/pr-previews.md).
- **Deployment gagal dengan `BUILD_TARGET_MISMATCH`**: Artefak build yang diunggah tidak sesuai dengan OS/arsitektur atau versi Node.js lingkungan hosted target. Bangun ulang untuk platform target dan versi Node.js yang tertera pada galat, lalu unggah kembali.
- **PR sudah digabungkan, tetapi tugas belum selesai**: Tunggu siklus webhook atau polling berikutnya dan pastikan seluruh PR yang ditautkan ke tugas sudah digabungkan. Selesaikan konflik penggabungan, status draft, atau pemeriksaan wajib yang gagal terlebih dahulu.
- **Deployment terus menunggu persetujuan atau versi produksi belum terbaru**: Lingkungan yang dilindungi memerlukan persetujuan dari penyetuju lingkungan. Setelah melakukan deployment ke produksi, catat rilis produksi di halaman Releases proyek untuk memperbarui status pengiriman—lihat [Ikhtisar rilis](../release/overview.md).
