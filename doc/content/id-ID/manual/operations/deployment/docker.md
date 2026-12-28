---
title: Deploy dengan Docker
metaDescription: "Bangun image Docker NocoBase 3, transfer melalui registry atau tarball, lalu gunakan Docker Compose untuk deployment awal, pengecekan persistensi, pembaruan rilis, dan rollback."
---

Dengan deployment Docker, mesin pengembangan Anda (atau CI) membangun image produksi dari kode sumber, lalu server menjalankannya menggunakan Docker Compose dengan `config.yml` dan penyimpanan persisten yang di-mount. Panduan ini mengasumsikan Anda sudah memiliki direktori aplikasi yang teruji (jika belum, lihat [Membuat dan menjalankan aplikasi](../../start/create-and-start.md)).

## Sebelum memulai

> [!WARNING]
> Contoh akses langsung menggunakan IP server dan HTTP di bawah ini hanya untuk verifikasi internal di jaringan tepercaya. Sebelum membuka akses aplikasi ke internet publik, siapkan domain, HTTPS, dan reverse proxy sesuai [Konfigurasi reverse proxy dan HTTPS](reverse-proxy.md).

- **Mesin build**: Node.js 24+, pnpm 11, Docker, serta berkas bawaan template `Dockerfile`, `Dockerfile.dockerignore`, `config.example.yml`, dan `pnpm-lock.yaml` dalam kondisi utuh.
- **Server target**: Docker dan plugin Docker Compose yang mendukung `--wait`.

Verifikasi Docker pada kedua mesin:

```bash
docker version
docker compose version
```

Contoh di bawah menggunakan **Linux x64, SQLite satu instans**, nama proyek `my-app`, dan port `13000`. Untuk PostgreSQL, MySQL, atau basis data eksternal lainnya, tambahkan paket driver yang sesuai (seperti `pnpm add @nocobase/db-postgres`) sebelum membangun image. Berikan nama proyek, direktori deployment, dan port tersendiri untuk setiap aplikasi yang berjalan di server yang sama.

## Deploy dengan Agen

Saat menggunakan agen coding lokal, pastikan agen tersebut memiliki akses SSH dan izin Docker di server (serta login registry jika mendorong image ke registry). Sampaikan kata sandi melalui saluran yang aman atau variabel lingkungan—jangan pernah menempelkan secret ke dalam prompt. Berkas `AGENTS.md` dan Skill deployment di proyek Anda akan memandu Agen menjalankan pengecekan yang sesuai versi secara otomatis.

### Deployment pertama

```prompt
Deploy aplikasi saat ini ke server saya menggunakan Docker untuk deployment pertama kali.

Server: <pengguna dan host SSH>
Direktori deploy: <path absolut di server, mis. /srv/nocobase/my-app>
URL akses: <URL lengkap termasuk base path, mis. https://apps.example.com/main/>
Basis data: Basis data SQLite baru tanpa mengimpor data pengembangan atau data contoh
Transfer image: Ekspor tarball image lalu transfer melalui SSH

Inisialisasi config.yml produksi, atur kata sandi admin awal secara aman, serta mount konfigurasi dan penyimpanan persisten di host agar pembuatan ulang container tidak menghilangkan data.
Setelah aplikasi berjalan, verifikasi login, operasi baca/tulis bisnis utama, dan pembuatan ulang container untuk memastikan persistensi, lalu laporkan URL serta hasilnya.
```

Jika menggunakan container registry, ganti baris transfer dengan "Push ke `<registry>` dan pull di server."

### Men-deploy rilis baru

```prompt
Deploy rilis baru dari aplikasi saat ini ke server yang sudah ada menggunakan Docker, menggantikan versi yang sedang berjalan.

Server: <pengguna dan host SSH>
Direktori deploy yang ada: <path absolut di server>
Nama proyek Compose: <nama proyek yang ada>
Tag image baru: <mis. my-app:2>
Downtime yang diizinkan: <jendela pemeliharaan>

Gunakan kembali metode transfer, URL akses, config.yml, secrets.keys, dan data bisnis yang sudah ada—jangan lakukan inisialisasi ulang.
Periksa migrasi basis data yang tertunda dan buat backup saat layanan berhenti terlebih dahulu, lalu ganti image dan verifikasi data yang ada, izin, serta fitur baru. Jika ada yang gagal, laporkan keamanan rollback dan dampaknya terhadap data.
```

## Deployment awal secara manual

### Membangun dan mentransfer image

Jalankan dari direktori root aplikasi di mesin build Anda (`Dockerfile` menginstal dependensi dan melakukan kompilasi di dalam proses build—Anda tidak perlu menjalankan `pnpm build` sebelumnya):

```bash
docker build --platform linux/amd64 -t my-app:1 .
```

Gunakan `linux/arm64` untuk server ARM64. Jika ingin mengemas `dist/` yang sudah dikompilasi secara lokal, jalankan `pnpm build --target linux-x64` terlebih dahulu, lalu tambahkan `--build-arg DIST=prebuilt`.

> Image hanya berisi kode produksi dan dependensinya; `Dockerfile.dockerignore` mencegah konfigurasi lokal, basis data pengembangan, dan berkas unggahan ikut masuk ke dalam image—jangan hapus berkas tersebut.

Lewati langkah transfer jika Anda membangun image langsung di server; jika tidak, pilih salah satu metode berikut:

**Opsi A: Container registry (disarankan)**

```bash
# Mesin build
docker tag my-app:1 registry.example.com/team/my-app:1
docker login registry.example.com
docker push registry.example.com/team/my-app:1

# Server
docker login registry.example.com
docker pull registry.example.com/team/my-app:1
docker tag registry.example.com/team/my-app:1 my-app:1
```

**Opsi B: Tarball image melalui SSH**

```bash
# Mesin build
docker save -o my-app-1.tar my-app:1
scp my-app-1.tar deploy@server:/tmp/my-app-1.tar

# Server
docker load -i /tmp/my-app-1.tar
```

### Menyiapkan direktori dan menginisialisasi konfigurasi

Jalankan di **server**. Buat direktori baru yang dimiliki oleh pengguna bawaan container `node` (UID `1000`):

```bash
mkdir -p "$HOME/my-app-deploy/storage"
cd "$HOME/my-app-deploy"
sudo chown 1000:1000 . storage
```

Hasilkan `config.yml` dan atur kata sandi admin awal tanpa meninggalkannya di riwayat shell:

```bash
docker run --rm \
  --mount "type=bind,src=$PWD,dst=/config" \
  my-app:1 \
  node dist/cli/index.js config init \
  --dialect sqlite \
  --config /config/config.yml

read -r -s -p 'Initial admin password: ' MY_APP_ADMIN_PASSWORD
export MY_APP_ADMIN_PASSWORD

docker run --rm \
  -e MY_APP_ADMIN_PASSWORD \
  -e APP_CONFIG_FILE=/config/config.yml \
  --mount "type=bind,src=$PWD,dst=/config" \
  my-app:1 \
  node dist/cli/index.js config set \
  --from-env users.initialAdmin.password=MY_APP_ADMIN_PASSWORD

unset MY_APP_ADMIN_PASSWORD
```

Nama pengguna admin bawaan adalah `nocobase` (hanya dibuat jika tabel pengguna masih kosong). Batasi akses ke `config.yml` dan lakukan backup `secrets.keys` bersamaan dengan basis data Anda; jangan pernah menjalankan ulang `config init` saat melakukan pembaruan.

### Mengonfigurasi Docker Compose dan menjalankan layanan

Buat `docker-compose.yml` di direktori deploy (ganti `YOUR_SERVER_IP`):

```bash
sudo tee docker-compose.yml > /dev/null <<'YAML'
services:
  app:
    image: my-app:1
    init: true
    restart: unless-stopped
    ports:
      - '13000:13000'
    environment:
      APP_BASE_PATH: /main
      APP_PUBLIC_ORIGIN: http://YOUR_SERVER_IP:13000
      APP_SAMPLE_DATA: 'false'
    volumes:
      - type: bind
        source: ./config.yml
        target: /app/config.yml
        read_only: true
        bind:
          create_host_path: false
      - type: bind
        source: ./storage
        target: /app/storage
        bind:
          create_host_path: false
YAML
```

- `config.yml` di-mount sebagai read-only sementara `storage/` menyimpan data SQLite dan berkas unggahan secara persisten; `create_host_path: false` membuat container langsung gagal jika path tidak ada alih-alih membuat direktori kosong.
- `APP_PUBLIC_ORIGIN` hanya berisi skema, host, dan port tanpa `/main`. Jika berada di belakang reverse proxy lokal, bind port ke `127.0.0.1:13000:13000` dan ikuti [Konfigurasi reverse proxy dan HTTPS](reverse-proxy.md).

Validasi konfigurasi dan konektivitas, lalu jalankan layanan dan tunggu health check selesai:

```bash
docker compose -p my-app config --quiet

docker compose -p my-app run --rm --no-deps app \
  node dist/cli/index.js config check --connect

docker compose -p my-app up -d --wait --wait-timeout 180
docker compose -p my-app ps
```

### Memverifikasi akses dan persistensi

Pastikan `/main/api/healthz` mengembalikan `ok: true`:

```bash
curl --fail http://YOUR_SERVER_IP:13000/main/api/healthz
```

Masuk di `http://YOUR_SERVER_IP:13000/main/` sebagai `nocobase`, buat satu rekaman data dan unggah satu berkas, lalu buat ulang container secara paksa untuk memastikan tidak ada data yang hilang:

```bash
docker compose -p my-app up -d --force-recreate --wait --wait-timeout 180
```

Masuk kembali dan pastikan rekaman data, berkas, dan izin Anda tetap utuh.

## Pembaruan rilis secara manual

### Membangun image baru dan melakukan backup data

Bangun tag image baru (misalnya `my-app:2`) lalu transfer ke server. Hentikan container yang sedang berjalan dan lakukan backup konfigurasi serta penyimpanan lokal (lakukan backup basis data eksternal dan object storage pada titik waktu yang sama):

```bash
cd "$HOME/my-app-deploy"
docker compose -p my-app stop

mkdir -p "$HOME/my-app-backups"
chmod 700 "$HOME/my-app-backups"

sudo tar -czf \
  "$HOME/my-app-backups/my-app-$(date +%Y%m%d-%H%M%S).tar.gz" \
  config.yml storage docker-compose.yml
```

### Memeriksa migrasi dan mengganti versi

Ubah `image: my-app:1` menjadi `image: my-app:2` di `docker-compose.yml` (pertahankan mount dan `config.yml` yang sudah ada), jalankan pengecekan dan simulasi migrasi, lalu hidupkan layanan:

```bash
docker compose -p my-app config --quiet

docker compose -p my-app run --rm --no-deps app \
  node dist/cli/index.js config check --connect

docker compose -p my-app run --rm --no-deps app \
  node dist/cli/index.js db apply --dry-run --json

docker compose -p my-app run --rm --no-deps app \
  node dist/cli/index.js db repair --dry-run --json
```

Setelah rencana migrasi terlihat sesuai (tinjau catatan rilis sebelum menjalankan repair tanpa `--dry-run`), jalankan rilis baru dan periksa log:

```bash
docker compose -p my-app up -d --wait --wait-timeout 180
docker compose -p my-app ps
docker compose -p my-app logs --tail=100 app
```

### Rollback dan pemulihan data

Mengembalikan `image` ke `my-app:1` hanya mengganti kode aplikasi—tidak membatalkan migrasi basis data. Jika rilis baru mengubah skema atau menulis data yang tidak kompatibel, hentikan container lalu pulihkan basis data, berkas, konfigurasi, dan image lama secara bersamaan (penulisan data setelah backup akan hilang).

## Operasional harian dan pemecahan masalah

```bash
# Hentikan dan hapus container sambil mempertahankan config.yml dan storage/ di host
docker compose -p my-app down

# Jalankan kembali
docker compose -p my-app up -d --wait --wait-timeout 180

# Terapkan perubahan config.yml atau env Compose dengan membuat ulang container
docker compose -p my-app up -d --force-recreate --wait --wait-timeout 180
```

> Perintah `docker restart` biasa tidak menerapkan perubahan variabel lingkungan Compose dan dapat tetap memegang inode berkas bind-mount lama setelah diganti—selalu gunakan `up -d --force-recreate` setelah mengubah konfigurasi.

| Gejala | Yang perlu diperiksa |
| --- | --- |
| `permission denied` / `EACCES` | Pastikan direktori deploy di host dan `storage/` dapat dibaca/ditulis oleh UID `1000` |
| Berkas konfigurasi atau path penyimpanan tidak ditemukan | Pastikan `config.yml` sudah diinisialisasi dan `storage/` tersedia di direktori deploy |
| Container tidak sehat atau timeout | Periksa `docker compose -p my-app logs --tail=100 app` untuk error koneksi basis data, driver, atau migrasi |
| Redirect keliru atau error origin saat login | Sesuaikan `APP_PUBLIC_ORIGIN` dan `APP_BASE_PATH` dengan URL browser lalu buat ulang container |
| Port host sudah digunakan | Ubah sisi kiri pada `ports` dan perbarui `APP_PUBLIC_ORIGIN` jika diakses langsung |

## Dokumentasi terkait

- Ringkasan dan perbandingan deployment: [Ringkasan deployment produksi](overview.md)
- Domain, HTTPS, dan proxy WebSocket: [Konfigurasi reverse proxy dan HTTPS](reverse-proxy.md)
- Lapisan konfigurasi, penyimpanan runtime, dan master key: [Konfigurasi aplikasi](../configuration.md)
- Penskalaan multi-instans dan Kubernetes: [Ringkasan deployment klaster](../cluster/overview.md)
