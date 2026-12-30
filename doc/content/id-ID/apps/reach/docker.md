---
title: Deploy dengan Docker
description: Instal NocoReach menggunakan installer Docker, atur alamat dan port, temukan file-nya, serta lakukan upgrade atau penghapusan.
---

Installer Docker menjalankan NocoReach bersama PostgreSQL 16 di Linux, macOS, atau Windows melalui WSL. Anda memerlukan Docker dengan Docker Compose v2.

## Perintah instalasi dan opsi

```bash
curl -fsSL https://raw.githubusercontent.com/nocobase/NocoReach/main/scripts/get-nocoreach/install.sh | sh
```

Opsi ditambahkan setelah `sh -s --`, misalnya `| sh -s -- --origin https://reach.example.com`:

| Opsi | Fungsi |
| --- | --- |
| `--origin <url>` | Alamat yang dibuka pengguna untuk mengakses NocoReach, misalnya `https://reach.example.com`. Default-nya `http://127.0.0.1:<port>`. |
| `--port <port>` | Port di server. Default-nya 13000, atau port kosong berikutnya jika 13000 sudah dipakai. |
| `--host <address>` | Alamat tempat port dipublikasikan. Default-nya `127.0.0.1`, sehingga hanya bisa diakses dari server itu sendiri; gunakan `0.0.0.0` agar terbuka ke jaringan. |
| `--lang zh-CN` | Menggunakan bahasa Tionghoa Sederhana untuk output installer dan bahasa default NocoReach. Default-nya bahasa Inggris. |
| `--sample-data` | Menambahkan [data demo](demo-data.md) saat pertama kali dijalankan untuk mencoba NocoReach. Bukan untuk penggunaan nyata. |
| `--version <version>` | Menjalankan versi rilis tertentu alih-alih versi terbaru, misalnya `1.0.0-beta.103`. |
| `--dry-run` | Menampilkan apa yang akan dilakukan tanpa mengubah apa pun. |

Setelah selesai, installer menampilkan alamat akses, akun administrator (`admin`, atau `admin@example.com`), dan kata sandi yang dibuat secara otomatis. Kata sandi tersebut juga disimpan di `~/.nocoreach/.env`; segera ubah setelah Anda masuk. Installer juga membuat kata sandi basis data dan kunci enkripsi secara otomatis, sehingga tidak ada lagi yang perlu dikonfigurasi sebelum mulai digunakan.

## Akses dari komputer lain

Secara default, hanya server itu sendiri yang dapat membuka NocoReach. Agar tim Anda dapat mengaksesnya, pasang reverse proxy seperti Nginx di depan port tersebut dan cantumkan domain Anda pada `--origin`; lihat [Konfigurasi reverse proxy dan HTTPS](../../manual/operations/deployment/reverse-proxy.md). Tanpa proxy, gunakan `--host 0.0.0.0 --origin http://<alamat server>:<port>`.

Sebelum menghubungkan Google atau [lingkungan eksekusi](agents.md#runtimes), atur `--origin` ke alamat yang akan terus dipakai: Google mengarahkan kembali ke alamat ini setelah otorisasi, dan agen lokal juga mengambil tugas melaluinya.

## File dan data

Semua file tersimpan di `~/.nocoreach`:

- `compose.yml`: definisi kedua kontainer, ditulis ulang setiap kali installer dijalankan.
- `.env`: pengaturan installer dan kata sandi yang dibuat otomatis. Untuk mengubah pengaturan, jalankan kembali installer dengan opsi yang diinginkan.
- `config/config.yml`: konfigurasi NocoReach, termasuk kunci enkripsi. File ini ditulis satu kali dan selanjutnya dapat Anda ubah sendiri; setelah mengubahnya, jalankan `docker compose -f ~/.nocoreach/compose.yml restart nocoreach`.
- `data/`: basis data dan file yang diunggah.
- `backups/`: salinan `data/` yang diambil sebelum versi baru dijalankan, menyimpan tiga salinan terbaru.

Simpan `.env` dan `config/config.yml` bersama dengan `data/`: kata sandi basis data dan kunci enkripsi tersimpan di dalam kedua file tersebut.

## Perintah umum

```bash
docker compose -f ~/.nocoreach/compose.yml logs -f nocoreach   # ikuti log
docker compose -f ~/.nocoreach/compose.yml down              # hentikan
docker compose -f ~/.nocoreach/compose.yml up -d             # jalankan kembali
```

<span id="upgrade"></span>
## Upgrade

Jalankan kembali perintah instalasi yang sama:

```bash
curl -fsSL https://raw.githubusercontent.com/nocobase/NocoReach/main/scripts/get-nocoreach/install.sh | sh
```

Perintah ini akan menarik versi terbaru, mencadangkan `~/.nocoreach/data/` ke `~/.nocoreach/backups/`, lalu menjalankan versi baru yang sekaligus memperbarui basis data saat dimulai. Pengaturan, konfigurasi, data, serta opsi yang Anda berikan pada instalasi pertama tetap dipertahankan.

Untuk berpindah ke versi tertentu, tambahkan `--version`, misalnya `| sh -s -- --version 1.0.0-beta.103`. Instalasi akan tetap berada di versi tersebut hingga Anda menjalankan installer lagi dengan `--version` lain; `--version latest` mengembalikannya untuk mengikuti versi terbaru.

Jika Anda sudah mengubah kode NocoReach, lakukan upgrade sesuai panduan di [Upgrade dan penggabungan dari upstream](upgrading.md).

## Hapus instalasi

Jalankan perintah instalasi dengan `--uninstall`. Perintah ini menghapus kontainer namun tetap menyimpan `~/.nocoreach`; tambahkan `--purge` untuk ikut menghapus data dan pengaturannya.
