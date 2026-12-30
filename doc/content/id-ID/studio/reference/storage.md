---
title: Konfigurasi penyimpanan
metaDescription: "Konfigurasikan disk lokal, penyimpanan objek kompatibel S3, atau Alibaba Cloud OSS untuk lampiran tugas, skill, dan artefak rilis Studio beserta batas ukuran unggahan."
---

Studio dapat menyimpan lampiran tugas dan percakapan, berkas pustaka skill, serta artefak build rilis di disk lokal, penyimpanan objek kompatibel S3, atau Alibaba Cloud OSS. Anda dapat memisahkan unggahan pengguna dari artefak build sesuai arsitektur deployment Anda dan mengatur batas ukuran berkas per disk secara independen.

Untuk aturan umum pengeditan, penggabungan, dan pembuatan ulang kontainer setelah mengubah `config.yml`, lihat [Referensi konfigurasi](config.md). Berikut driver penyimpanan yang didukung beserta konfigurasi yang siap digabungkan:

| Driver (`driver`) | Target penyimpanan | Unggahan lampiran | Artefak rilis |
| --- | --- | --- | --- |
| `fs` | Disk persisten lokal atau mount bersama | Didukung | Didukung |
| `s3` | Amazon S3 dan layanan kompatibel S3 (MinIO, R2, dll.) | Didukung | Didukung |
| `oss` | API asli Alibaba Cloud OSS | Didukung | Belum didukung melalui referensi nama disk |

## Penyimpanan disk lokal

Secara default, Studio menggunakan penyimpanan sistem berkas lokal (`driver: fs`). Pada deployment Docker, selalu pasang (mount) `/app/storage` ke direktori host yang persisten dan pastikan proses Studio memiliki izin baca/tulis:

```yaml
drive:
  default: local
  disks:
    local:
      driver: fs
      location: /app/storage
      visibility: private
```

Untuk deployment non-Docker, atur `location` ke direktori penyimpanan persisten Anda.

## Penyimpanan objek kompatibel S3

Untuk Amazon S3, MinIO, Cloudflare R2, dan layanan kompatibel S3 lainnya, konfigurasikan `driver: s3` dengan visibilitas privat:

```yaml
drive:
  default: s3
  disks:
    s3:
      driver: s3
      bucket: example-studio-files
      region: us-east-1
      supportsACL: false
      visibility: private
      credentials:
        accessKeyId: replace-with-access-key-id
        secretAccessKey: replace-with-access-key-secret
```

| Bidang | Deskripsi |
| --- | --- |
| `bucket` / `region` | Nama bucket dan region |
| `endpoint` | URL endpoint layanan untuk MinIO, Cloudflare R2, atau layanan kompatibel S3 lainnya; kosongkan untuk Amazon S3 |
| `forcePathStyle` | Atur ke `true` jika layanan mewajibkan URL bucket bergaya jalur (path-style) |
| `supportsACL` | Atur ke `false` untuk bucket dengan object ACL nonaktif |
| `credentials` | Pasangan access key; atur ke `{}` untuk menggunakan rantai kredensial default AWS SDK (seperti peran IAM) |

Pastikan bucket itu sendiri dikonfigurasi sebagai privat di konsol cloud Anda—`visibility: private` tidak mengubah kebijakan bucket di sisi penyedia.

## Alibaba Cloud OSS

Alibaba Cloud OSS menggunakan driver bawaan `driver: oss`. Perlu diperhatikan bahwa bidang rahasianya bernama `accessKeySecret` (berbeda dari `secretAccessKey` pada S3):

```yaml
drive:
  default: oss
  disks:
    oss:
      driver: oss
      bucket: example-studio-files
      region: oss-cn-hangzhou
      visibility: private
      credentials:
        accessKeyId: replace-with-access-key-id
        accessKeySecret: replace-with-access-key-secret
```

| Bidang | Deskripsi |
| --- | --- |
| `region` | Pengenal region dengan awalan `oss-`, seperti `oss-cn-hangzhou` |
| `internal` | Atur ke `true` untuk terhubung melalui endpoint internal Alibaba Cloud (memerlukan konektivitas jaringan) |
| `domain` | Domain HTTPS kustom yang terikat ke bucket (tanpa jalur) |
| `timeout` | Batas waktu permintaan dalam milidetik (default: `600000`) |
| `supportsACL` | Menentukan apakah akses objek dikontrol melalui ACL |

Jika Studio berjalan di instans Alibaba Cloud ECS dengan peran RAM yang terpasang, gunakan autentikasi peran instans alih-alih menyimpan kunci statis (jangan mencampur kunci statis dengan `provider`):

```yaml
credentials:
  provider: aliyun-ecs-ram-role
  # roleName: studio-storage # Opsional; terdeteksi otomatis dari metadata instans jika dikosongkan
```

## Batas ukuran

### Batas lampiran satu berkas

Batas ukuran lampiran untuk tugas, komentar, dan percakapan Agen diatur per disk tujuan melalui `maxFileSizeMb` (bilangan bulat positif dalam MiB; default `20`):

```yaml
drive:
  disks:
    local:
      maxFileSizeMb: 50
```

- Setiap disk dapat memiliki batasnya sendiri; mengatur bilangan bulat tidak positif pada disk mana pun akan mencegah Studio berjalan.
- Saat menaikkan batas unggahan, naikkan juga batas ukuran body reverse proxy Anda (seperti `client_max_body_size` di Nginx) dan `api.bodyLimit` di `config.yml` (jika diaktifkan), dengan menyediakan ruang lebih untuk pengkodean formulir multipart. Restart Studio dan muat ulang browser Anda setelah menerapkan perubahan.

### Penyimpanan artefak rilis dan batas ukuran

Artefak build rilis dikonfigurasi secara terpisah dari unggahan pengguna: mengubah `drive.default` tidak memindahkan artefak (yang secara default berada di `/app/storage/releases/artifacts`). Untuk menyimpan artefak di penyimpanan objek, referensikan disk privat `fs` atau `s3` yang sudah ada di bawah `releases.artifact`:

```yaml
releases:
  maxArtifactSizeMB: 256 # Batas satu artefak build dalam MiB (default: 256)
  artifact:
    disk: s3
    prefix: releases/artifacts
```

- **Keterjangkauan dari kedua lapisan**: Baik server Studio maupun layanan pratinjau hosted harus dapat membaca penyimpanan artefak. Jika sebuah disk berkas menerbitkan URL unduhan langsung untuk browser, domain penyimpanan tersebut juga harus dapat dijangkau oleh browser pengguna.
- **Tanpa migrasi otomatis**: Mengganti disk atau mengubah `prefix` tidak menyalin berkas atau artefak yang sudah ada. Salin objek yang ada sambil mempertahankan kuncinya sebelum memperbarui `config.yml`. Bahkan saat menggunakan penyimpanan objek untuk seluruh berkas, tetap pasang direktori `storage` kontainer Studio secara persisten.

Setelah beralih penyimpanan, verifikasi akses menyeluruh dalam tiga langkah:

1. Unggah berkas uji ke sebuah tugas atau entri basis pengetahuan, muat ulang halaman, lalu unduh berkas tersebut.
2. Jalankan build aplikasi dan pastikan artefak berhasil diunggah.
3. Buka pratinjau PR atau aplikasi uji terkait dan pastikan layanan pratinjau hosted berhasil mengunduh artefak serta berjalan dengan baik.
