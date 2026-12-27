---
title: Lingkungan
metaDescription: "Konfigurasikan lingkungan terkelola Shared App Host dan Docker, kelola kapasitas host, variabel aplikasi pengujian, persetujuan lingkungan terlindungi, rollback, dan siklus hidup pratinjau PR."
---

**Environments** meng-host aplikasi pratinjau PR dan aplikasi pengujian bersama bagi tim sehingga pengembang, insinyur QA, dan pemangku kepentingan dapat menguji perubahan kode serta artefak rilis melalui URL khusus tanpa perlu menyiapkan lingkungan lokal.

![Mode runtime dan kebijakan siklus hidup untuk lingkungan pratinjau dan pengujian](https://static-docs.nocobase.com/studio-en-environments-20261111-normal-2x.webp)

## Mode runtime

Administrator membuat dan memelihara lingkungan pratinjau serta pengujian di **Environments**. Setiap lingkungan menetapkan pola URL, variabel lingkungan, mode runtime, dan kebijakan kapasitasnya sendiri:

- **Shared App Host (In process)**: Mode bawaan yang dirancang untuk men-deploy paket arsip aplikasi. Studio meng-host beberapa aplikasi di dalam satu subproses App Host bersama—ringan, cepat menyala, serta cocok untuk pratinjau PR dan lingkungan pengujian standar.
- **Docker**: Dirancang untuk men-deploy artefak image kontainer, menjalankan setiap aplikasi pengujian di dalam kontainer terisolasi masing-masing.

Mode runtime suatu lingkungan tidak dapat diubah setelah dibuat. Untuk bermigrasi dari paket arsip ke image kontainer, buat lingkungan pengujian Docker baru. Aplikasi produksi dijalankan di infrastruktur Anda sendiri, bukan di lingkungan terkelola Studio—lihat [Rilis](../release/overview.md).

### Menambahkan lingkungan Shared App Host

1. Di **Environments**, klik **Add environment** lalu masukkan nama dan ID (misalnya **Staging** dan `staging`).
2. Pilih peruntukan (**Previews** atau **Testing**) dan pilih **In process** sebagai mode runtime.
3. Konfigurasikan pola URL publik—seperti `https://apps.example.com/{appId}/` atau pola dengan prefiks path seperti `https://apps.example.com/test/{appId}/` (jika menggunakan subdomain, siapkan DNS dan sertifikat TLS terlebih dahulu, lalu konfigurasikan reverse proxy Anda untuk meneruskan path yang sesuai).
4. Atur batas jumlah aplikasi beserta pengatur waktu henti saat menganggur dan masa dormansi sesuai kebutuhan, lalu simpan.

### Menambahkan lingkungan pengujian Docker

1. Pastikan host Studio dapat menjangkau Docker Engine lokal. Aktifkan Docker di bawah `releases` pada `config.yml` dan tentukan port pendengar (contoh berikut mengasumsikan reverse proxy dan Studio berjalan di host yang sama), lalu restart Studio:

   ```yaml
   releases:
     docker:
       enabled: true
       host: 127.0.0.1
       port: 13200
   ```

2. Di **Environments**, tambahkan lingkungan dengan peruntukan **Testing** dan mode runtime **Docker**. Masukkan pola URL publik (seperti `https://apps.example.com/{appId}/`) lalu konfigurasikan reverse proxy Anda untuk meneruskan domain tersebut langsung ke pendengar Docker (`127.0.0.1:13200` pada contoh ini—port utama Studio tidak meneruskan permintaan ini).

   ![Pilih mode runtime Testing dan Docker lalu masukkan pola URL publik](https://static-docs.nocobase.com/studio-en-test-host-20261218-c660b10226.webp)

3. Pilih atau tambahkan container registry beserta URL, namespace, dan kredensial pull-nya (image publik mendukung pull anonim), klik **Test connection**, lalu simpan.
4. Deploy rilis yang memuat artefak image kontainer. Studio menjalankan pemeriksaan kesehatan (health check) pada kontainer baru selama proses deployment; jika gagal, kontainer yang sudah berjalan tetap melayani trafik tanpa gangguan.

## Kapasitas Shared App Host

Kartu **Shared App Host capacity** di halaman **Environments** memantau memori yang tersedia dan beban konkurensi pada host. Aplikasi pratinjau dan pengujian in-process berbagi memori di host Studio:

- Sebelum menyalakan aplikasi apa pun, Studio memeriksa kapasitas yang tersedia.
- Saat kapasitas menipis, Studio otomatis menghentikan aplikasi yang menganggur dan memenuhi syarat untuk membebaskan memori.
- Jika tidak ada aplikasi menganggur yang dapat dihentikan, UI melaporkan bahwa kapasitas penuh. Coba lagi nanti, turunkan batas jumlah aplikasi atau persingkat waktu henti saat menganggur, atau tambah memori host sesuai panduan [Perencanaan perangkat keras dan kapasitas](../setup/hardware.md).

## Mengelola aplikasi pengujian

### Membuat dan melakukan deployment berkelanjutan

Buat aplikasi pengujian dari **Environments** atau halaman **Releases** pada proyek, atau biarkan pipeline CI Anda membuatnya secara otomatis pada unggahan artefak pertama. Dialog deployment menyediakan tiga jalur penyiapan: prompt penyiapan Agen, pembuatan alur kerja CI, dan perintah CLI manual.

Untuk deployment pengujian berkelanjutan, pilih pemicu push branch atau tag Git di panel deployment, tentukan lingkungan pengujian tujuan dan direktori aplikasi, lalu hasilkan alur kerja untuk setiap pemicu. Setelah ter-deploy, buka tampilan detail aplikasi untuk memeriksa riwayat deployment dan log saat aplikasi dimulai, atau untuk menghentikan, membangunkan, maupun menghapus aplikasi.

### Variabel lingkungan dan data contoh

Variabel tingkat lingkungan berlaku untuk semua aplikasi di lingkungan tersebut; variabel tingkat aplikasi dengan nama yang sama menimpa nilai tingkat lingkungan. Jika sebuah deployment kekurangan variabel wajib, halaman deployment menampilkannya secara langsung.

Saat **Load sample data on deploy** diaktifkan pada suatu lingkungan, baik deployment awal maupun deployment ulang akan memuat data contoh yang belum tertulis. Untuk menonaktifkan data contoh pada satu aplikasi saja, atur `APP_SAMPLE_DATA=false` di variabel aplikasi tersebut lalu klik **Apply & restart**.

Sebagai contoh, untuk mengarahkan aplikasi pengujian inventaris ke basis data pengujian PostgreSQL khusus:

1. Siapkan basis data pengujian dan pengguna basis data dengan izin baca/tulis.
2. Buka aplikasi pengujian di bawah **Releases**, beralih ke tab **Variables**, lalu periksa variabel yang dideklarasikan oleh artefak beserta driver basis data yang dibundel di dalam aplikasi.
3. Isi pengaturan koneksi basis data dan tambahkan `DB_PASSWORD` yang ditandai sebagai rahasia (secret):

   ```dotenv
   DB_DIALECT=postgres
   DB_HOST=db.example.com
   DB_PORT=5432
   DB_DATABASE=inventory_test
   DB_USERNAME=inventory_app
   ```

4. Klik **Apply & restart**, periksa log saat aplikasi dimulai untuk memastikan basis data terhubung dengan lancar, lalu buat satu data di aplikasi diikuti muat ulang halaman untuk memverifikasi persistensi data.

![Tinjau variabel aplikasi lalu klik Apply & restart](https://static-docs.nocobase.com/studio-en-app-vars-20261119-6810922c1e.webp)

Variabel aplikasi hanya berlaku untuk aplikasi pengujian tersebut. Jika Anda perlu mempertahankan data SQLite yang sudah ada sebelum berpindah basis data, migrasikan secara manual terlebih dahulu.

## Persetujuan deployment dan rollback

### Lingkungan terlindungi dan persetujuan

Untuk lingkungan pengujian bersama yang penting, aktifkan **Protected** di pengaturan lingkungan dan tunjuk pemberi persetujuan:

- Saat anggota yang memiliki izin deployment mengajukan permintaan deployment, pemberi persetujuan lain meninjau aplikasi tujuan dan artefaknya di [Kotak masuk](../use/my-tasks.md#inbox) lalu menyetujuinya. Pemberi persetujuan yang ditunjuk dapat men-deploy secara langsung.
- Deployment yang dipicu oleh Agen mewarisi izin anggota yang memicunya, tetapi persetujuan harus selalu diselesaikan oleh manusia.
- Pada lingkungan tidak terlindungi, Studio menyimpan kredensial administrator awal yang dibuat otomatis hingga aplikasi dihapus. Pada lingkungan terlindungi, salin kredensial tersebut ke pengelola kata sandi tim Anda, klik **I've saved it**, dan konfirmasikan sekali lagi—Studio kemudian langsung menghapus permanen kredensial yang tersimpan.

### Melakukan rollback versi

Pilih rilis sebelumnya dari **Deployment history** aplikasi pengujian untuk melakukan rollback, atau jalankan `nb-studio app rollback` dari CLI. Rollback mengikuti aturan persetujuan yang sama dengan yang dikonfigurasi pada lingkungan.

> [!NOTE]
> Rollback hanya memulihkan versi aplikasi dan tidak mengembalikan perubahan basis data. Cadangkan data pengujian sebelum men-deploy perubahan skema. Setelah rollback selesai, lencana deployment pengujian pada tugas dihitung ulang secara otomatis sementara status penyelesaian tugas tetap tidak berubah.

<span id="preview-lifecycle"></span>

## Siklus hidup aplikasi pratinjau

Lihat semua URL pratinjau PR dan status build-nya di dalam lingkungan terkelola dengan peruntukan **Previews**, atau untuk satu proyek di **Releases › Previews** (lihat [Pratinjau PR](../configure/pr-previews.md) untuk mengonfigurasi build pratinjau).

![Periksa pratinjau PR beserta status build-nya](https://static-docs.nocobase.com/studio-en-previews-20261111-normal-2x.webp)

Lingkungan pratinjau bawaan Studio menerapkan kebijakan siklus hidup bawaan berikut (dapat disesuaikan pada pengaturan kapasitas dan waktu menganggur lingkungan):

| Pemicu | Perilaku sistem |
| --- | --- |
| Menganggur selama 10 menit | Menghentikan proses aplikasi untuk membebaskan memori; bangun kembali secara otomatis saat kunjungan berikutnya |
| Menganggur selama 24 jam | Masuk ke status dormansi dan menghapus berkas hasil ekstraksi sambil mempertahankan konfigurasi dan data (kunjungan berikutnya sedikit lebih lama saat berkas disiapkan ulang) |
| PR di-merge, ditutup, atau dihapus manual | Menghapus aplikasi pratinjau beserta datanya secara permanen |

Secara bawaan, hingga 20 aplikasi pratinjau dipertahankan secara bersamaan. Untuk penggunaan seluruh tim, konfigurasikan domain pratinjau khusus dan pengguna sistem terbatas—lihat [Referensi konfigurasi](../reference/config.md#previews-and-release-artifacts).
