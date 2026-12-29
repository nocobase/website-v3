---
title: Upgrade dan pencadangan
metaDescription: Cadangkan basis data Studio, konfigurasi, kunci enkripsi, dan berkas penyimpanan, lakukan upgrade server, runner, dan CLI dengan aman, serta verifikasi rollback yang konsisten.
---

Pencadangan yang konsisten dan prosedur upgrade yang disiplin memungkinkan Anda mengadopsi kemampuan baru dan perbaikan keamanan Studio sambil memastikan tugas, kredensial terenkripsi, serta artefak build tetap dapat dipulihkan sepenuhnya. Selalu ambil cadangan yang konsisten sebelum melakukan upgrade.

## Strategi pencadangan

Cadangan lengkap harus mencakup empat komponen secara bersamaan—tidak boleh ada satu pun yang terlewat:

| Komponen | Cakupan | Catatan |
| --- | --- | --- |
| Basis data | Dump PostgreSQL atau snapshot basis data terkelola | Menyimpan proyek, tugas, izin, riwayat eksekusi, dan metadata |
| Konfigurasi | `config.yml`, berkas Compose, dan konfigurasi reverse proxy | Memulihkan pengaturan runtime dan titik masuk integrasi |
| Kunci enkripsi | `secrets.keys` dan `push.privateKey` dari `config.yml` | Kehilangan kunci ini membuat kredensial tersimpan tidak dapat didekripsi dan membatalkan langganan push |
| Berkas dan artefak | Direktori lokal `storage`, atau lampiran, skill, dan artefak di S3 / OSS | Cadangkan basis data aplikasi bisnis secara terpisah sesuai rencana pencadangan aplikasi Anda |

Sebagai contoh pada deployment Docker Compose dan PostgreSQL dari [Deploy Studio](../setup/install.md), jalankan dump logis basis data dari direktori deployment Anda:

```bash
mkdir -p backup
BACKUP_FILE="backup/studio-$(date +%F-%H%M%S).dump"
docker compose exec -T postgres pg_dump -U studio -Fc studio > "$BACKUP_FILE"
printf '%s\n' "$BACKUP_FILE"
```

Sesuaikan nama pengguna dan nama basis data dengan lingkungan Anda. Untuk menjaga konsistensi antara data di basis data dan berkas tersimpan, jeda operasi penulisan selama jendela pencadangan atau gunakan layanan penyimpanan yang mendukung snapshot konsisten.

## Melakukan upgrade Studio

Berkas Compose secara bawaan memakai tag `latest` (lihat [Deploy Studio](../setup/install.md)), jadi untuk upgrade Anda cukup menarik ulang image:

1. Selesaikan pencadangan lengkap atas basis data, konfigurasi, kunci enkripsi, dan berkas persisten, lalu catat versi Studio saat ini untuk berjaga-jaga jika perlu rollback.
2. Pastikan `services.studio.image` pada berkas Compose Anda memakai tag `latest`. Gunakan tag versi hanya jika Anda memerlukan versi tertentu, misalnya saat periode upgrade lisensi komersial Anda sudah berakhir.
3. Tarik image baru dan buat ulang kontainer Studio:

```bash
docker compose pull studio
docker compose up -d studio
docker compose ps
docker compose logs --tail=100 studio
```

Studio akan menjalankan migrasi basis data yang diperlukan secara otomatis saat startup. Setelah kontainer dalam kondisi sehat, verifikasi proses masuk, daftar tugas proyek, pengunduhan lampiran, koneksi Git, dan status online runtime.

## Memperbarui runner dan CLI

Setelah server Studio di-upgrade, runner maupun CLI lokal mengunduh versi yang sesuai langsung dari instans Studio yang terhubung tanpa memerlukan registry eksternal:

- **Runner (`nocobase-runner`)**: Runner yang dipasang melalui skrip instalasi memiliki pembaruan otomatis aktif secara bawaan dan melakukan upgrade di sela-sela tugas. Anda juga dapat memicu pembaruan secara manual di mesin runner dengan `nocobase-runner update` (tambahkan `--server` jika terhubung ke lebih dari satu instans Studio). Lihat [Referensi CLI nocobase-runner](../reference/runner.md).
- **CLI lokal (`nb-studio`)**: Jalankan `nb-studio update` untuk memperbarui CLI sekaligus menyegarkan skill alat coding lokal yang terdaftar secara otomatis. Lihat [Referensi CLI nb-studio](../reference/cli.md).

Apabila versi runner atau CLI tidak kompatibel dengan server, halaman Runtimes di Studio dan keluaran terminal CLI akan mengingatkan Anda untuk melakukan upgrade.

## Rollback dan verifikasi

Jika upgrade menimbulkan kendala tak terduga atau Anda perlu melakukan pemulihan bencana, lakukan rollback secara ketat ke satu titik cadangan yang konsisten:

1. Hentikan layanan Studio yang sedang berjalan dan simpan salinan terpisah dari kondisinya saat ini.
2. Pulihkan `config.yml` (terutama seluruh isi `secrets.keys` dan `push.privateKey`), berkas tersimpan, dan basis data dari stempel waktu cadangan yang sama.
3. Jalankan versi image Studio yang sesuai dengan titik cadangan tersebut.
4. Verifikasi proses masuk, detail tugas, pengunduhan lampiran, konektivitas Git, serta heartbeat runner.

Untuk dump logis PostgreSQL, pulihkan ke **basis data kosong** (ganti jalur berkas cadangan, pengguna, dan nama basis data sesuai lingkungan Anda):

```bash
BACKUP_FILE="backup/studio-2026-12-18-093000.dump"
docker compose exec -T postgres pg_restore -U studio -d studio < "$BACKUP_FILE"
```

> [!WARNING] Batasan rollback dan migrasi
> - Jangan pernah memulihkan langsung di atas basis data yang sudah berisi data. Kosongkan terlebih dahulu atau beralih ke basis data baru yang kosong sesuai prosedur pemulihan tim Anda untuk menghindari konflik data.
> - Jika rilis terbaru telah menjalankan migrasi skema atau data yang tidak dapat dibalik, jangan hanya menurunkan tag image. Pulihkan basis data dan berkas sebelum upgrade terlebih dahulu, lalu jalankan image versi lama yang sesuai.
> - Selalu pertahankan `secrets.keys` asli selama proses pemulihan—jika tidak, kredensial Git terenkripsi, variabel runtime, dan langganan push tidak akan dapat didekripsi.
