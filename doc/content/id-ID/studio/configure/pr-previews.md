---
title: Pratinjau PR
metaDescription: "Konfigurasikan pembuatan build pratinjau PR melalui Agen atau CI, buka dan coba ulang deployment pratinjau, serta lewati pratinjau saat tidak diperlukan."
---

Dengan Pratinjau PR aktif, Studio secara otomatis men-deploy aplikasi pratinjau langsung yang dapat diakses untuk setiap pull request terbuka, lalu menampilkan tautan pratinjau dan kredensial awal langsung di halaman tugas. Manajer produk, pemangku kepentingan, dan engineer dapat menguji perilaku nyata aplikasi sebelum kode di-merge. Metode build pratinjau setiap repositori berdiri sendiri dari sumber [Pemeriksaan](checks.md)-nya.

![Membuka pratinjau PR dari halaman tugas atau menyalin kredensial akun awal aplikasi pratinjau](https://static-docs.nocobase.com/studio-en-preview-20261218-4281944573.webp)

## Memilih metode build

Buka **Settings › Code repositories** di proyek Anda, klik **Edit** pada baris **Preview environment** di repositori tujuan, pilih metode build, lalu simpan:

| Metode build | Paling cocok untuk | Cara pratinjau dipublikasikan |
| --- | --- | --- |
| Agent build | Proyek tanpa CI atau tim yang ingin Agen Pelaksana memverifikasi pratinjau itu sendiri | Agen mengemas aplikasi menggunakan direktori, perintah build, dan jalur artefak di `README` atau `AGENTS.md` repositori, lalu memublikasikannya dengan `nb-studio deploy --preview --file <package-path>` |
| CI build | Repositori yang sudah menjalankan GitHub Actions, Jenkins, atau pipeline CI lainnya | CI membangun paket deployment untuk setiap PR dan memublikasikannya lewat CLI menggunakan kunci CI repositori (dapat menggunakan ulang kunci pemeriksaan CI eksternal Anda) |
| Do not build | Pustaka, skrip, atau repositori yang tidak membutuhkan aplikasi pratinjau langsung | Studio tidak membuat aplikasi pratinjau untuk repositori ini |

![Memilih metode build pratinjau secara independen di bawah Preview environment](https://static-docs.nocobase.com/studio-guide-en-preview-20261127-ad12d3e0f876.webp)

Saat sebuah tugas membuat aplikasi pratinjau untuk pertama kalinya dengan **Agent build**, pemicu tugas harus memiliki izin untuk membuat aplikasi. Jika lingkungan hosting pratinjau tujuan melaporkan platform runtime dan versi Node.js-nya, Studio otomatis menghasilkan perintah build untuk arsitektur target tersebut—pertahankan flag `--target` dan `--node-version` meskipun runner CI Anda berjalan di sistem operasi atau arsitektur yang berbeda.

## Memublikasikan pratinjau dari CI

### GitHub Actions

1. Pilih **CI build** lalu beralih ke **GitHub Actions workflow**. Pilih event pemicu PR dan lingkungan hosting pratinjau tujuan, masukkan direktori aplikasi (`.` untuk root repositori, atau jalur relatif seperti `apps/shop`), lalu konfirmasi ID aplikasi.
2. Berikan prompt yang dihasilkan kepada agen coding yang memiliki akses tulis ke repositori, atau buka langkah penyiapan manual untuk menambahkan berkas alur kerja di bawah `.github/workflows/`. Simpan kunci CI repositori sebagai `NB_STUDIO_API_KEY` di rahasia Actions repositori.
3. Buka atau perbarui sebuah PR. Setelah build terpublikasi, periksa aplikasi yang ter-deploy beserta commit-nya di bawah **Build history** repositori.

![Melihat kunci CI repositori dan konfigurasi pipeline di bawah CI build](https://static-docs.nocobase.com/studio-guide-en-ci-build-20261127-a2f2cc4abfa1.webp)

### Jenkins atau CI lainnya

1. Beralih ke tab **Other CI** dan salin cuplikan build-dan-publikasi ke pipeline PR Anda. Konfigurasikan `NB_STUDIO_URL` dan `NB_STUDIO_API_KEY`, pasang `nb-studio` di runner, lalu lakukan autentikasi:

   ```sh
   printf '%s' "$NB_STUDIO_API_KEY" | nb-studio login --server "$NB_STUDIO_URL" --api-key-stdin
   ```

2. Tetapkan `PR`, `SHA`, dan `CI_RUN_URL` masing-masing ke nomor pull request, SHA commit terbaru, dan URL log build. Skrip akan melaporkan status build terlebih dahulu lalu mengecek ke Studio apakah PR tersebut benar-benar memerlukan pratinjau.
3. Letakkan perintah build proyek Anda di dalam cabang kondisional tersebut (misalnya, `pnpm build --target linux-arm64-musl --node-version 24 --tar` untuk host pratinjau Alpine Linux ARM64 yang menjalankan Node.js 24, dengan `--file` diarahkan ke `storage/exports/dist.tar.gz`). Pertahankan pemeriksaan kondisional ini agar CI melewati proses build dan deploy setiap kali Studio menandai pratinjau sebagai dilewati.

<span id="pr-previews"></span>

## Membuka dan mencoba ulang pratinjau

**Memverifikasi di pratinjau langsung**:

1. Buka tab **Code & previews** pada tugas dan cari PR yang dimaksud.
2. Pastikan commit pratinjau yang ter-deploy cocok dengan commit terbaru PR; jika ada commit baru yang baru saja di-push, tunggu hingga build terbaru selesai sebelum menguji.
3. Buka aplikasi pratinjau. Jika perlu masuk (login), anggota yang memiliki izin edit tugas dapat mengklik **Account** pada baris PR di bagian atas tugas untuk menyalin kredensial administrator awal.

Ikuti laporan pengiriman di dalam aplikasi pratinjau, lalu kembali ke [Terima dan merge](../use/accept.md) untuk menyetujui atau meminta perubahan. Di bawah **Agent build**, saat sebuah tugas membutuhkan pratinjau, Agen akan mengemas plugin dan data contoh yang sudah diverifikasi lokal, men-deploy pratinjau, lalu masuk untuk memverifikasinya. Studio mewajibkan setiap PR terbuka yang tertaut pada tugas memiliki pratinjau terbaru untuk commit terakhirnya sebelum tugas dapat diajukan untuk penerimaan.

**Tidur saat menganggur dan pembersihan otomatis**: Aplikasi pratinjau yang menganggur otomatis berhenti atau masuk ke mode dorman untuk membebaskan memori host, lalu aktif kembali pada kunjungan berikutnya (bangun dari kondisi dorman memerlukan waktu sedikit lebih lama karena berkas hasil ekstraksi disiapkan ulang). Setelah PR di-merge atau ditutup, aplikasi pratinjaunya dibersihkan secara otomatis—lihat [Lingkungan](../admin/environments.md#preview-lifecycle) untuk kebijakan siklus hidupnya.

**Pemecahan masalah dan coba ulang deployment**: Jika deployment pratinjau gagal, buka **Code & previews** untuk memeriksa pesan galatnya. Jika ada variabel lingkungan yang kurang, tambahkan lalu coba ulang. Jika Anda baru saja mengganti metode build, unggah paket baru menggunakan metode yang baru. Dengan **Agent build**, Anda juga bisa memberikan ID tugas ke Agen di sesi pribadi untuk memublikasikan atau mencoba ulang, atau menjalankan `nb-studio preview status` dan `nb-studio preview retry` dari CLI (lihat [nb-studio CLI](../reference/cli.md)).

## Melewati pratinjau

Untuk suntingan dokumentasi, refactor internal, atau perubahan lain yang tidak membutuhkan aplikasi pratinjau yang berjalan, lewati pratinjau per tugas atau per PR:

- **Lewati per tugas**: Anggota mana pun yang memiliki izin edit tugas dapat mengaktifkan **No preview required** di properti tugas (pratinjau yang sudah ada tetap dapat diakses). Di bawah **Agent build**, pengajuan penerimaan tidak lagi mewajibkan pratinjau terbaru. Di bawah **CI build**, alur kerja yang dihasilkan otomatis melewati build dan deploy pada pemicu berikutnya (jika satu PR tertaut ke beberapa tugas, mengaktifkan opsi ini pada salah satunya sudah membuat CI melewatinya).
- **Lewati per PR**: Tambahkan label `no-preview` pada pull request di platform Git Anda, dan pipeline CI juga akan melewati pembuatan pratinjau untuk PR tersebut.
