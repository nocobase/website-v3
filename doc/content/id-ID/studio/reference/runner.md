---
title: Referensi CLI nocobase-runner
metaDescription: "Instal dan kelola layanan latar belakang nocobase-runner, periksa alat dan model, konfigurasi variabel lingkungan dan kebijakan disk, lihat log, serta perbarui atau hapus instalasi runner."
---

`nocobase-runner` adalah daemon yang berjalan di setiap mesin runtime. Daemon ini menerima tugas dan sesi yang ditugaskan oleh Studio, memanggil alat coding lokal, serta mengalirkan pembaruan status dan log kembali ke server. Gunakan [nb-studio](cli.md) untuk mengelola proyek dan tugas; gunakan `nocobase-runner` untuk memelihara runner itu sendiri.

Selalu jalankan perintah di mesin runner sebagai **pengguna sistem yang sama dengan yang menjalankan layanan runner**. Setiap perintah kecuali perintah streaming log mendukung `--json` untuk output terstruktur, dan Anda dapat memeriksa semua flag melalui `nocobase-runner <subcommand> --help`.

## Instalasi dan pengelolaan layanan

### Pendaftaran dan menghubungkan beberapa Studio

Untuk penyiapan awal, buka **Agent management › Runtimes** di Studio lalu klik **Add runtime** untuk menghasilkan perintah instalasi satu baris. Lihat [Runtime](../configure/runtimes.md). Runner khusus tim sebaiknya memiliki minimal **16 vCPU / 32 GB RAM / 200 GB+ disk** (uji coba lokal dapat dimulai dengan **konkurensi 2 / 8 GB RAM**; lihat [Perencanaan perangkat keras dan kapasitas](../setup/hardware.md)) dan dijalankan di dalam VM atau kontainer terisolasi, karena runner mengeksekusi alat coding menggunakan izin pengguna sistem saat ini.

Untuk menghubungkan runner yang sudah ada ke instans Studio lain, atau menghubungkannya kembali setelah kredensial dicabut, daftarkan dengan token sekali pakai yang baru:

```bash
nocobase-runner register --server https://studio.example.com/main --token '<registration-token>'
```

| Flag | Deskripsi |
| --- | --- |
| `--server` | URL Studio termasuk jalur aplikasinya (biasanya `/main`) |
| `--token` | Token pendaftaran sekali pakai dari **Add runtime** di Studio |
| `--name` | Nama tampilan untuk runner (default: hostname mesin) |
| `--force` | Mengganti pendaftaran aktif untuk Studio yang sama (tidak diperlukan untuk pendaftaran yang sudah dicabut) |

Satu runner dapat terdaftar ke beberapa instans Studio sekaligus; batas konkurensi dan daftar izin alat dikonfigurasi secara terpisah di halaman Runtimes masing-masing Studio. Jika runner sudah aktif, hentikan lalu jalankan kembali setelah menambahkan pendaftaran agar koneksi baru diterapkan.

### Menjalankan, menghentikan, dan layanan latar belakang

Perintah siklus hidup manual:

```bash
nocobase-runner start               # Jalankan di latar belakang (tambahkan --foreground untuk berjalan di terminal saat ini)
nocobase-runner status              # Tampilkan status proses, Studio yang terhubung, pengaturan konkurensi, dan eksekusi aktif
nocobase-runner stop --timeout 60   # Hentikan dengan rapi (batas waktu default: 30 detik) dan lapor balik ke Studio untuk penjadwalan ulang
```

Untuk mesin produksi, instal runner sebagai layanan pengguna sistem (`launchd` di macOS, layanan pengguna `systemd` di Linux; di Windows, jalankan perintah Linux di dalam WSL Ubuntu):

```bash
nocobase-runner service install --dry-run   # Pratinjau apa yang akan dikonfigurasi oleh service install
nocobase-runner service install             # Instal dan jalankan layanan pengguna di latar belakang
nocobase-runner service uninstall           # Hentikan dan hapus definisi layanan (biner dan data tetap disimpan)
```

Gunakan `--label` untuk menyesuaikan nama layanan. Instalasi layanan akan menangkap `PATH` shell saat ini, pengaturan proxy, sertifikat CA, dan variabel `--pass-env` apa pun. Setiap kali `PATH` atau proxy terminal Anda berubah—atau jika alat coding berfungsi di shell tetapi tidak ditemukan oleh layanan latar belakang—jalankan ulang `nocobase-runner service install` dari terminal yang berfungsi untuk menyegarkannya.

## Deteksi alat dan status

Runner tidak menginstal atau melakukan login ke alat coding seperti Claude Code atau Codex untuk Anda. Saat memecahkan masalah alat atau model yang tidak terdeteksi, periksa hal berikut sebagai pengguna sistem layanan:

1. Jalankan `nocobase-runner status` lalu pastikan koneksi Studio target berstatus online, beserta alat yang terdeteksi dan kuota konkurensinya.
2. Pastikan alat coding dan CLI platform Git yang diperlukan (`gh`, `glab`, `gt`, `gitee`) dapat dieksekusi di `PATH` pengguna dan sudah masuk (login).
3. Jika Anda memperbarui jalur alat atau pengaturan proxy, jalankan ulang `nocobase-runner service install` lalu periksa status kembali.

### Beralih antara Node.js/pnpm bawaan dan sistem

Secara default, runner menyediakan Node.js dan pnpm bawaannya sendiri untuk Agen. Untuk menggunakan versi yang terinstal di `PATH` mesin sebagai gantinya:

```bash
nocobase-runner config set agent-tools system   # Gunakan Node.js / pnpm dari PATH host
nocobase-runner config set agent-tools runner   # Kembalikan ke versi bawaan runner
```

Perubahan berlaku untuk tugas baru yang dimulai setelahnya.

### Sesuaikan daftar model yang dilaporkan

Model yang tersedia biasanya terdeteksi secara otomatis dari setiap alat coding. Untuk menambahkan atau menghapus model yang dilaporkan ke Studio secara manual (menggunakan `codex` sebagai contoh—ganti dengan nama alat Anda sesuai kebutuhan):

| Perintah | Fungsi |
| --- | --- |
| `nocobase-runner config models codex show` | Memeriksa penimpaan manual dan daftar fallback bawaan |
| `nocobase-runner config models codex add '<model-id>'` | Menambahkan ID model ke daftar yang dilaporkan |
| `nocobase-runner config models codex remove '<model-id>'` | Menghapus model dari daftar yang dilaporkan |
| `nocobase-runner config models codex reset` | Menghapus semua penimpaan manual untuk alat ini |

Pembaruan disinkronkan ke Studio pada heartbeat berikutnya. Menambahkan model secara manual hanya mengubah daftar yang diumumkan; akun alat coding tetap harus memiliki akses ke model tersebut.

<span id="env-and-policy"></span>
<span id="environment-variables"></span>

## Variabel lingkungan dan kebijakan

### Konfigurasi variabel tugas lokal di runner

Simpan variabel sensitif atau khusus mesin secara lokal di runner untuk tugas yang membutuhkannya. Nilainya tidak pernah meninggalkan runner—Studio hanya menerima nama variabel, dan `env list` menyembunyikan nilai teks biasa:

```bash
nocobase-runner env set API_BASE_URL https://api.example.com --server https://studio.example.com/main
nocobase-runner env list --server https://studio.example.com/main
nocobase-runner env unset API_BASE_URL --server https://studio.example.com/main
```

Mengosongkan `--server` menerapkan perubahan ke seluruh koneksi Studio yang terdaftar di mesin tersebut. Teruskan rahasia melalui input standar agar tidak tercatat di riwayat shell:

```bash
printf '%s' "$SERVICE_API_KEY" | nocobase-runner env set SERVICE_API_KEY --server https://studio.example.com/main
```

Untuk meneruskan variabel shell yang sudah ada ke proses runner, ulangi `--pass-env NAME` pada `start` atau `service install`.

### Variabel lingkungan direktori runner

| Variabel lingkungan | Deskripsi |
| --- | --- |
| `NOCOBASE_RUNNER_HOME` | Direktori untuk status runner, pendaftaran, cache, dan log (default: `~/.nocobase-runner`) |
| `NOCOBASE_RUNNER_WORK_ROOT` | Direktori root untuk checkout dan ruang kerja Agen (default: `~/.nocobase-runner-work`, atau `<HOME>-work` jika `NOCOBASE_RUNNER_HOME` disesuaikan) |

Direktori status dan direktori kerja tidak boleh saling tumpang tindih. Pertahankan variabel lingkungan direktori yang sama saat menjalankan `service install` maupun seluruh perintah pemeliharaan berikutnya.

### Ambang disk dan pembersihan artefak otomatis

Konfigurasikan perlindungan disk lokal dan pembersihan dependensi yang dapat dibuat ulang melalui `nocobase-runner config set <key> <value>` (perubahan langsung berlaku tanpa restart):

| Pengaturan | Default | Deskripsi |
| --- | --- | --- |
| `min-free-disk` | `5G` | Ruang disk kosong minimum yang dipertahankan (menerima ukuran seperti `20G`, persentase seperti `10%`, atau `off`). Tugas baru dijeda jika ruang tersisa masih di bawah ambang setelah pembersihan |
| `artifact-ttl` | `24h` | Durasi diam ruang kerja sebelum dependensi yang dapat dibuat ulang dan direktori build dibersihkan (menerima `30m`, `2d`, atau `off`) |
| `artifact-patterns` | `node_modules,.next,.turbo` | Nama direktori dipisahkan koma yang dibersihkan secara berkala; atur ke `default` untuk mengembalikan bawaan |

Jika ambang disk dikonfigurasi untuk runtime melalui UI Studio (lihat [Penyetelan runtime](../configure/runtime-tuning.md)), pengaturan Studio diprioritaskan di atas `min-free-disk` lokal. Mengklik **Restore defaults** di Studio akan mengaktifkan kembali pengaturan lokal.

## Log dan pembersihan disk

### Periksa log runner lokal

Log utama runner secara default tersimpan di `~/.nocobase-runner/logs/runner.log`. Periksa secara langsung dengan:

| Perintah | Fungsi |
| --- | --- |
| `nocobase-runner logs` | Menampilkan 100 baris terakhir dari log runner |
| `nocobase-runner logs --lines 200` | Menampilkan jumlah baris sesuai kebutuhan |
| `nocobase-runner logs --follow` | Mengalirkan entri log baru secara langsung |
| `nocobase-runner logs --run '<run-id>'` | Melihat log lengkap untuk satu eksekusi (temukan `<run-id>` melalui `status`) |

Saat mengorelasikan aktivitas runner dengan log server Studio, ekspor bundel diagnostik yang disensor secara otomatis dari Studio sebagai gantinya; lihat [Log diagnostik](../admin/logs.md).

### Bersihkan ruang kerja lama secara manual

Saat ruang disk menipis atau Anda ingin mengosongkan direktori kerja lama, selalu lakukan pratinjau sebelum menghapus:

```bash
nocobase-runner gc                    # Pratinjau semua ruang kerja dan kandidat pembersihan
nocobase-runner gc --ended --apply    # Hapus ruang kerja untuk pekerjaan yang ditandai selesai oleh Studio
```

Filter tambahan mencakup `--older-than 14d` (berdasarkan usia diam) dan `--subject '<task-key>'` (berdasarkan kunci tugas). Jika beberapa filter digabungkan, semua kondisi harus terpenuhi.

> [!WARNING] Pembersihan manual menghapus ruang kerja secara permanen
> Ruang kerja untuk pekerjaan yang sudah selesai akan dihapus meskipun masih berisi berkas yang belum di-commit atau commit yang belum di-push. Ruang kerja lain dengan perubahan yang belum di-push memerlukan `--force`. Ruang kerja aktif yang sedang digunakan tidak pernah dihapus. Tinjau output pratinjau dan push perubahan yang ingin Anda simpan sebelum menjalankan `--apply`.

## Pembaruan dan penghapusan instalasi

### Perbarui runner

Runner yang diinstal melalui skrip penyiapan mengaktifkan pembaruan otomatis secara default dan memperbarui versinya agar cocok dengan server Studio yang terhubung di sela-sela tugas:

```bash
nocobase-runner update --check        # Periksa apakah Studio menyediakan versi yang lebih baru
nocobase-runner update                # Perbarui dan restart segera (tambahkan --server jika terhubung ke beberapa Studio)
nocobase-runner update --auto off     # Nonaktifkan pembaruan otomatis (--auto on untuk mengaktifkan kembali; berlaku setelah restart)
```

Menjalankan `update` secara manual akan me-restart daemon runner dan dapat memutus tugas yang sedang berjalan; jalankan saat runner sedang tidak sibuk jika memungkinkan.

### Cabut pendaftaran dan hapus instalasi

Untuk memutuskan koneksi dari satu instans Studio:

```bash
nocobase-runner stop
nocobase-runner unregister --server https://studio.example.com/main
```

`unregister` hanya menghapus kredensial lokal dan tidak menghapus catatan runtime di Studio—cabut dan hapus juga runtime yang tidak terpakai di Studio. Jika runner masih melayani instans Studio lain, jalankan `nocobase-runner start` untuk melanjutkan.

Sebelum menghapus instalasi runner sepenuhnya, pratinjau cakupan pembersihan dengan `--dry-run`:

```bash
nocobase-runner uninstall --dry-run
nocobase-runner uninstall             # Hentikan layanan dan hapus biner, tetap simpan pendaftaran, log, dan ruang kerja
nocobase-runner uninstall --purge     # Hapus juga konfigurasi, cache, log, dan seluruh ruang kerja Agen
```
