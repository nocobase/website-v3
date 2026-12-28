---
title: Klaster PM2 dan Docker Compose
metaDescription: "Jalankan beberapa instans aplikasi NocoBase 3 Enterprise yang sudah disesuaikan menggunakan mode klaster PM2 atau replika Docker Compose, eksekusi migrasi satu kali, lakukan penskalaan naik atau turun, serta hubungkan load balancing reverse proxy."
---

Setelah menyiapkan basis data bersama, Redis (dan RabbitMQ jika diperlukan), penyimpanan objek, pendaftaran plugin terdistribusi Enterprise, serta menonaktifkan `migrations.autoRun` dan `seeds.autoRun` di `config.yml` produksi (lihat [Ringkasan deployment klaster](overview.md)), Anda dapat menjalankan beberapa replika aplikasi menggunakan **mode klaster PM2** atau **Docker Compose**.

> [!NOTE]
> Menjalankan worker klaster PM2 atau replika Docker Compose di satu host dapat memanfaatkan banyak core CPU dan bertahan terhadap restart proses individual, tetapi tidak melindungi dari gangguan seluruh host. Untuk ketahanan lintas host, lakukan deployment di beberapa server terpisah di balik load balancer berketersediaan tinggi atau gunakan [Deployment Kubernetes dan Helm](kubernetes.md).

## Komponen bersama vs. per-instans

Kedua alat mengelola proses dengan cara berbeda, namun berbagi batas runtime yang persis sama (contoh berikut memakai dua instans yang dilayani pada `https://apps.example.com/main/`):

| Komponen | Hubungan antarinstans |
| --- | --- |
| **Build aplikasi / image** | Menjalankan versi build, plugin, dan kode bisnis yang persis sama |
| **Basis data, Redis, dan RabbitMQ** | Terhubung ke layanan bersama yang sama dengan namespace, `keyPrefix`, dan vhost identik |
| **Berkas bisnis** | Disimpan di penyimpanan objek bersama (S3, OSS) atau sistem berkas bersama; direktori `storage/` tiap instans bukan folder unggahan bersama |
| **Konfigurasi dan secret produksi** | Berbagi satu `config.yml` (`secrets.keys`, `app.publicOrigin`, `APP_BASE_PATH`) |
| **Pengaturan lokal per-instans** | Direktori kerja lokal (`APP_STORAGE_DIR`) dan pengenal node terpisah; Snowflake otomatis (`mode: auto`) atau `SNOWFLAKE_WORKER_ID` unik per instans |

## Deploy dengan mode klaster PM2

Pasang Node.js 24+ dan PM2 secara global (`npm install -g pm2`) di server Linux, lalu jalankan seluruh perintah menggunakan akun layanan yang sama. Mode `cluster` PM2 berbagi satu port lokal (`127.0.0.1:13000`) untuk semua worker sehingga target reverse proxy Anda tidak perlu berubah saat jumlah worker dinaikkan atau diturunkan.

### Direktori, entrypoint, dan konfigurasi ecosystem

Bangun dan unggah arsip build sesuai platform target dari mesin pengembangan Anda (lihat [Deploy dengan PM2](../deployment/pm2.md)), lalu ekstrak di server:

```bash
mkdir -p /srv/my-app
cd /srv/my-app
tar -xzf /tmp/my-app.tar.gz
mkdir -p storage/cli logs
```

Letakkan `config.yml` produksi Anda (dengan backend bersama sudah terkonfigurasi dan migrasi otomatis dinonaktifkan) di `/srv/my-app/config.yml`, lalu batasi izin berkasnya (`chmod 600 config.yml`).

Buat `pm2-entry.cjs` untuk memisahkan `APP_STORAGE_DIR` lokal dan `APP_CONFIG_NODE_ID` tiap worker memanfaatkan `NODE_APP_INSTANCE` milik PM2:

```js title="pm2-entry.cjs"
const { mkdirSync } = require('node:fs');
const path = require('node:path');

const worker = process.env.NODE_APP_INSTANCE ?? '0';
process.env.APP_STORAGE_DIR = path.join(__dirname, 'storage', `worker-${worker}`);
process.env.APP_CONFIG_NODE_ID = process.env.APP_CONFIG_NODE_ID || `worker-${worker}`;
mkdirSync(process.env.APP_STORAGE_DIR, { recursive: true });

import('./dist/server/standalone.js')
  .then(({ startServer }) => startServer())
  .catch((error) => {
    console.error(error);
    process.exit(1);
  });
```

Buat `ecosystem.config.cjs` sesuai domain dan mount path Anda:

```js title="ecosystem.config.cjs"
module.exports = {
  apps: [
    {
      name: 'my-app',
      cwd: __dirname,
      script: './pm2-entry.cjs',
      exec_mode: 'cluster',
      instances: 2,
      autorestart: true,
      kill_timeout: 60000,
      time: true,
      out_file: './logs/app.out.log',
      error_file: './logs/app.err.log',
      env: {
        NODE_ENV: 'production',
        NOCOBASE_STRICT_STARTUP: 'true',
        APP_CONFIG_FILE: `${__dirname}/config.yml`,
        APP_SERVER_HOST: '127.0.0.1',
        APP_SERVER_PORT: '13000',
        APP_PUBLIC_ORIGIN: 'https://apps.example.com',
        APP_BASE_PATH: '/main',
        APP_SAMPLE_DATA: 'false',
      },
    },
  ],
};
```

> [!TIP]
> `NODE_APP_INSTANCE` dari PM2 hanya memisahkan direktori sementara lokal dan label node—**bukan** menetapkan `workerId` Snowflake. Aktifkan `@nocobase/app-plugin-snowflake-worker` (`mode: auto`) agar setiap worker otomatis mengambil ID unik.

### Memeriksa konfigurasi, migrasi sekali, dan menjalankan layanan

Di direktori deployment, ekspor variabel runtime yang sesuai, validasi konektivitas, lalu jalankan migrasi basis data sekali saja:

```bash
export NODE_ENV=production
export APP_CONFIG_FILE="$PWD/config.yml"
export APP_STORAGE_DIR="$PWD/storage/cli"
export APP_PUBLIC_ORIGIN=https://apps.example.com
export APP_BASE_PATH=/main
export APP_SAMPLE_DATA=false

node dist/cli/index.js config check --connect
node dist/cli/index.js db apply --connection main --json
```

Jalankan klaster PM2 dan verifikasi status serta kesehatannya:

```bash
pm2 start ecosystem.config.cjs
pm2 status
curl --fail http://127.0.0.1:13000/main/api/healthz
```

Pastikan kedua worker `my-app` berstatus `online` dan `/api/healthz` mengembalikan `ok: true`, lalu hubungkan reverse proxy Anda.

### Penskalaan dan persistensi saat boot

Ubah jumlah worker secara daring dengan `pm2 scale`:

```bash
pm2 scale my-app 4
pm2 status
```

Perbarui nilai `instances` di `ecosystem.config.cjs` agar serasi lalu jalankan `pm2 save`. Untuk pemulihan otomatis saat boot, jalankan `pm2 startup` sekali, eksekusi perintah sistem yang ditampilkannya, lalu jalankan `pm2 save`. Menurunkan jumlah worker akan memutus koneksi WebSocket pada worker yang dihentikan; klien seharusnya tersambung ulang dan memuat ulang status secara otomatis.

## Menjalankan replika dengan Docker Compose

Pastikan Docker dan Docker Compose (yang mendukung `--wait`) sudah terpasang di server. Semua replika berjalan dari satu image yang sama dan me-mount `config.yml` yang sama dalam mode baca saja.

### Image, konfigurasi produksi, dan penyimpanan bersama

Setelah mendaftarkan plugin terdistribusi Enterprise, bangun dan kirim image produksi ke server (lihat [Deploy dengan Docker](../deployment/docker.md)):

```bash
pnpm build --target linux-x64 --node-version 24
docker build --platform linux/amd64 --build-arg DIST=prebuilt -t my-app:cluster .
```

Siapkan `/srv/my-app` di server dan berikan kepemilikan `config.yml` ke pengguna kontainer (UID `1000`):

```bash
mkdir -p /srv/my-app
cd /srv/my-app
sudo chown 1000:1000 config.yml
sudo chmod 600 config.yml
```

`/app/storage` di dalam setiap kontainer bersifat sementara (ephemeral) sebagai ruang kerja lokal. Unggahan, ekspor audit, dan lampiran tugas harus menggunakan penyimpanan objek bersama (atau volume bersama lintas node yang di-mount secara eksplisit).

### Definisi Compose yang dapat diskalakan

Buat `compose.yml` di `/srv/my-app`:

```yaml title="compose.yml"
services:
  app:
    image: my-app:cluster
    init: true
    restart: unless-stopped
    stop_grace_period: 60s
    environment:
      APP_CONFIG_FILE: /app/config.yml
      APP_STORAGE_DIR: /app/storage
      APP_SERVER_HOST: 0.0.0.0
      APP_SERVER_PORT: '13000'
      APP_PUBLIC_ORIGIN: https://apps.example.com
      APP_BASE_PATH: /main
      APP_SAMPLE_DATA: 'false'
      NOCOBASE_STRICT_STARTUP: 'true'
    ports:
      - target: 13000
        host_ip: 127.0.0.1
    volumes:
      - ./config.yml:/app/config.yml:ro
```

Tidak menetapkan port host statis membuat Docker memberikan port loopback sendiri pada `127.0.0.1` untuk tiap replika guna load balancing reverse proxy lokal. Validasi berkasnya:

```bash
docker compose -p my-app config --quiet
```

### Migrasi satu kali, menyalakan replika, dan penskalaan

Jalankan pemeriksaan konfigurasi dan migrasi basis data sekali saja di kontainer sementara:

```bash
docker compose -p my-app run --rm --no-deps app \
  node dist/cli/index.js config check --connect
docker compose -p my-app run --rm --no-deps app \
  node dist/cli/index.js db apply --connection main --json
```

Nyalakan dua replika dan tunggu sampai keduanya lolos pemeriksaan kesehatan:

```bash
docker compose -p my-app up -d --scale app=2 --wait --wait-timeout 180
docker compose -p my-app ps
```

Lihat kolom `PORTS` pada keluaran `docker compose ps` untuk mengetahui port loopback yang diberikan ke tiap replika. Untuk menaikkan ke empat replika atau menurunkan kembali ke dua, jalankan ulang `up -d` dengan `--scale app=<jumlah>`.

## Menghubungkan reverse proxy dan verifikasi

- **Upstream load balancer**: Arahkan Nginx atau reverse proxy Anda ke `127.0.0.1:13000` untuk mode klaster PM2, atau cantumkan port loopback tiap replika dalam blok `upstream` untuk Docker Compose (atau letakkan proxy di jaringan Docker yang sama). Setelah mengubah skala atau membuat ulang kontainer Compose, sinkronkan daftar port upstream lalu muat ulang proxy. Pertahankan prefiks path `/main` dan aktifkan upgrade WebSocket (lihat [Reverse proxy dan HTTPS](../deployment/reverse-proxy.md)).
- **Verifikasi dua instans**: Buka `https://apps.example.com/main/settings/distributed` untuk memastikan tidak ada item **Must fix** tersisa, lalu selesaikan seluruh langkah pada [daftar periksa penerimaan dua instans](overview.md#two-instance-acceptance-checklist).

## Dokumentasi terkait

- Pemeriksaan kesiapan klaster, pemilihan backend terdistribusi, dan verifikasi dua instans: [Ringkasan deployment klaster](overview.md)
- Orkestrasi kontainer lintas node dan Helm Chart: [Deployment Kubernetes dan Helm](kubernetes.md)
- Dasar satu instans dan penyiapan reverse proxy: [Deploy dengan PM2 (app-installer)](../deployment/pm2.md), [Deploy dengan Docker](../deployment/docker.md), [Konfigurasi reverse proxy dan HTTPS](../deployment/reverse-proxy.md)
