---
title: Deploy aplikasi
metaDescription: "Minta agen membangun image itam-lite dengan Dockerfile bawaan aplikasi lalu menjalankannya di server dengan Docker Compose; konfigurasi, data, dan image dipisahkan, sehingga setelah aktif aplikasi berjalan mandiri."
---

Selama pengembangan, itam-lite berjalan melalui `pnpm dev` dengan basis data pengembangan. Bab ini men-deploy aplikasi tersebut ke server menggunakan Docker agar berjalan secara mandiri. Aplikasi sudah dilengkapi `Dockerfile` dan skill deployment `nocobase-deployment`, dan agen akan mengikuti keduanya. Untuk memilih antara Docker dan PM2, lihat [Memilih metode deployment](../core/deployment/choose-a-deployment-method.md).

## 1. Siapkan server

Siapkan server Linux yang sudah terpasang Docker dan plugin Docker Compose serta dapat dijangkau melalui SSH dari mesin pengembangan. Tentukan direktori deployment, URL, dan kata sandi administrator. Domain, HTTPS, dan reverse proxy dikonfigurasi di server.

## 2. Minta agen melakukan deployment

Mulai sesi baru di direktori `itam-lite` dan ganti bagian di dalam tanda kurung sudut:

```prompt
Deploy aplikasi ini menggunakan Docker ke server <user>@<alamat server>, di direktori <path>/itam-lite, pada URL https://<domain>/itam/, dengan basis data kosong baru.
Simpan konfigurasi dan data di direktori deployment agar pembuatan ulang kontainer tidak menghilangkan apa pun. Saya akan memberikan kata sandi administrator secara terpisah; jangan tuliskan kata sandi tersebut ke dalam kode atau laporan.
Setelah deployment, masuk ke aplikasi, buat satu perangkat, buat ulang kontainer, lalu pastikan perangkat tersebut masih ada. Terakhir, beri tahu saya apa saja yang belum dikonfigurasi, misalnya HTTPS.
```

Apa yang dilakukan oleh agen:

| Langkah | Yang dilakukan |
| --- | --- |
| Build | Membangun `dist/` di mesin pengembangan untuk platform server, mengemasnya menjadi image `itam-lite:1` menggunakan `Dockerfile`, lalu mengirimkannya ke server |
| Konfigurasi | Di direktori deployment, menghasilkan `config/config.yml` (termasuk rahasia aplikasi) dengan perintah dari dalam image, lalu mengatur kata sandi administrator |
| Jalankan | Menulis `compose.yml`: konfigurasi di-mount baca-saja ke `/app/config.yml`, `storage/` di-mount ke `/app/storage`, dan `APP_BASE_PATH` diatur ke `/itam` |
| Periksa | `config check --connect` memeriksa konfigurasi dan koneksi basis data, lalu `up -d --wait` menunggu hingga pemeriksaan kesehatan lulus |

Untuk seluruh perintah dan berkas Compose lengkapnya, lihat [Deploy dengan Docker](../core/tutorials/deploy-with-docker.md#manual-deployment).

## 3. Pisahkan konfigurasi, data, dan image

| | Lokasi | Cara menjaganya |
| --- | --- | --- |
| Image | `itam-lite:1` di server, atau di image registry | Satu tag per versi; dapat dibangun ulang dari kode kapan saja |
| Konfigurasi | `config/config.yml` di direktori deployment | Menyimpan rahasia, sehingga tidak masuk ke repositori kode maupun image; cadangkan bersama basis data, dan jangan dibuat ulang |
| Data | `storage/` di direktori deployment: basis data SQLite dan berkas unggahan | Cadangkan secara berkala, serta sebelum setiap upgrade |

Basis data baru hanya berisi tabel hasil migrasi, administrator awal, dan ketiga peran. Alice, Ben, Cathy, serta perangkat dan permintaan dari tahap pengembangan tidak ikut terbawa; setelah aplikasi aktif, buat pengguna sebenarnya di **System settings › Users** dan tetapkan peran mereka.

## 4. Verifikasi

Buka `https://<domain>/itam/`, masuk sebagai administrator, lalu buat satu perangkat:

![Daftar perangkat setelah deployment](https://static-docs.nocobase.com/20261030-itam-lite-deploy-docker-devices.webp)

Setelah agen membuat ulang kontainer, perangkat tersebut tetap ada, begitu pula sesi masuk Anda.

Untuk merilis versi baru, bangun image dengan tag baru, cadangkan direktori deployment terlebih dahulu, lalu ganti image sambil mempertahankan konfigurasi dan data yang sudah ada; lihat [Menerbitkan rilis baru](../core/tutorials/deploy-with-docker.md#deploy-a-new-version-manually).

## 5. Catat hasil deployment

Deployment tidak mengubah kode. Minta agen mencatat metode deployment beserta hasil verifikasinya ke dalam README.

**Selesai jika**: URL dapat dibuka dan administrator dapat masuk; perangkat yang dibuat sebelum kontainer dibuat ulang tetap ada sesudahnya; `config.yml` dan basis data berada di direktori deployment pada server, bukan di dalam image maupun repositori kode.
