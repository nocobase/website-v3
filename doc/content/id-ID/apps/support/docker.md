---
title: "Penerapan dengan Docker"
description: "Instal NocoSupport menggunakan installer Docker, atur alamat dan port, temukan lokasi berkasnya, serta perbarui atau hapus instalasi."
---

Installer Docker menjalankan NocoSupport bersama PostgreSQL 16 di Linux, macOS, atau Windows di WSL. Anda memerlukan Docker dengan Docker Compose v2.

## Perintah instalasi dan opsi

```bash
curl -fsSL https://raw.githubusercontent.com/nocobase/NocoSupport/main/scripts/get-nocosupport/install.sh | sh
```

Opsi ditambahkan setelah `sh -s --`, misalnya `| sh -s -- --origin https://support.example.com`:

| Opsi | Fungsi |
| --- | --- |
| `--origin <url>` | Alamat yang dibuka pengguna untuk mengakses NocoSupport, seperti `https://support.example.com`. Secara default `http://127.0.0.1:<port>`. Tautan ke artikel Help center dalam balasan serta alamat callback setiap platform menggunakan nilai ini. |
| `--port <port>` | Port di server. Secara default 13000, atau port kosong berikutnya jika 13000 sudah digunakan. |
| `--host <address>` | Alamat tempat port dipublikasikan. Secara default `127.0.0.1`, sehingga hanya dapat diakses dari server itu sendiri; `0.0.0.0` membukanya ke jaringan. |
| `--lang zh-CN` | Menggunakan bahasa Mandarin Sederhana untuk keluaran installer dan bahasa default NocoSupport. Secara default bahasa Inggris. |
| `--sample-data` | Menambahkan [data demo](demo-data.md) saat pertama kali dijalankan untuk mencoba NocoSupport, dalam bahasa default. Bukan untuk penggunaan nyata. |
| `--version <version>` | Menjalankan versi rilis tertentu alih-alih versi terbaru, seperti `1.0.0-beta.96`. |
| `--dry-run` | Menampilkan langkah yang akan dilakukan tanpa mengubah apa pun. |

Setelah selesai, installer akan menampilkan alamat akses, akun administrator (`admin`, atau `admin@example.com`), dan kata sandi yang dibuat secara otomatis. Kata sandi tersebut juga tersimpan di `~/.nocosupport/.env`; ubahlah setelah Anda masuk. Installer juga otomatis membuat kata sandi basis data dan kunci enkripsi, sehingga tidak ada lagi yang perlu diatur sebelum mulai digunakan. Fitur pemulihan kata sandi di portal pelanggan, email notifikasi, dan fitur sejenis juga memerlukan layanan email yang dapat mengirim pesan, yang dikonfigurasi di bawah `mail.providers` pada `config/config.yml`.

## Mengakses dari komputer lain

Secara default hanya server itu sendiri yang dapat membuka NocoSupport. Agar tim dan pelanggan Anda dapat mengaksesnya, pasang reverse proxy seperti Nginx di depan port tersebut dan cantumkan domain Anda pada `--origin`; lihat [Konfigurasi reverse proxy dan HTTPS](../../manual/operations/deployment/reverse-proxy.md). Tanpa proxy, gunakan `--host 0.0.0.0 --origin http://<server address>:<port>`.

## Berkas dan data

Semua berkas berada di `~/.nocosupport`:

- `compose.yml`: definisi kedua kontainer, ditulis ulang setiap kali installer dijalankan.
- `.env`: pengaturan installer dan kata sandi yang dibuat secara otomatis. Untuk mengubah pengaturan, jalankan kembali installer dengan opsi yang sesuai.
- `config/config.yml`: konfigurasi NocoSupport, termasuk kunci enkripsi. Berkas ini hanya ditulis sekali dan selanjutnya dapat Anda ubah sendiri; setelah melakukan perubahan, jalankan `docker compose -f ~/.nocosupport/compose.yml restart nocosupport`.
- `data/`: basis data dan berkas yang diunggah.
- `backups/`: salinan `data/` yang diambil sebelum versi baru dimulai, menyimpan hingga tiga cadangan terbaru.

Simpan `.env` dan `config/config.yml` bersama `data/`: kata sandi basis data dan kunci enkripsi tersimpan di dalamnya. Jika kunci enkripsi hilang, kunci model AI, kata sandi kotak surat, dan kredensial platform yang tersimpan di NocoSupport harus dimasukkan ulang.

## Perintah umum

```bash
docker compose -f ~/.nocosupport/compose.yml logs -f nocosupport   # pantau log
docker compose -f ~/.nocosupport/compose.yml down                  # hentikan
docker compose -f ~/.nocosupport/compose.yml up -d                 # jalankan kembali
```

<span id="upgrade"></span>
## Pembaruan

Jalankan kembali perintah instalasi yang sama:

```bash
curl -fsSL https://raw.githubusercontent.com/nocobase/NocoSupport/main/scripts/get-nocosupport/install.sh | sh
```

Perintah ini akan mengunduh versi terbaru, mencadangkan `~/.nocosupport/data/` ke `~/.nocosupport/backups/`, dan menjalankan versi baru yang otomatis memperbarui basis data saat dimulai. Pengaturan, konfigurasi, dan data Anda tetap terjaga, termasuk opsi yang diberikan saat instalasi awal.

Untuk beralih ke versi tertentu, tambahkan `--version`, misalnya `| sh -s -- --version 1.0.0-beta.96`. Instalasi akan tetap berada pada versi tersebut hingga Anda menjalankan installer dengan `--version` lain; `--version latest` akan kembali mengikuti versi terbaru.

Jika Anda telah mengubah kode sumber NocoSupport, lakukan pembaruan sesuai panduan di [Pembaruan](upgrading.md).

## Menghapus instalasi

Jalankan perintah instalasi dengan opsi `--uninstall`. Opsi ini menghapus kontainer tetapi tetap menyimpan `~/.nocosupport`; tambahkan `--purge` untuk ikut menghapus data dan pengaturan.
