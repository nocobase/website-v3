---
title: Deploy dengan PM2 (app-installer)
metaDescription: "Bangun arsip deployment NocoBase 3 dan instal di server Linux menggunakan @nocobase/app-installer untuk manajemen proses PM2, persistensi saat boot, upgrade yang aman, dan rollback."
---

Dengan deployment PM2, `@nocobase/app-installer` mengekstrak arsip deployment Anda ke direktori khusus, menginisialisasi konfigurasi dan migrasi, mengelola pergantian rilis secara atomik, backup, dan rollback, serta menjalankan aplikasi di bawah PM2. Kode sumber tetap berada di mesin build Anda, sedangkan konfigurasi dan data tersimpan di luar direktori masing-masing rilis.

## Sebelum memulai

> [!WARNING]
> Contoh akses langsung menggunakan IP server dan HTTP di bawah ini hanya untuk verifikasi internal di jaringan tepercaya. Konfigurasikan domain, HTTPS, dan reverse proxy sesuai [Konfigurasi reverse proxy dan HTTPS](reverse-proxy.md) sebelum membuka akses publik.

- **Mesin build**: Node.js 24+, pnpm 11, dengan seluruh pengujian lulus (lihat [Membuat dan menjalankan aplikasi](../../start/create-and-start.md) jika memulai dari awal).
- **Server target**: Linux (atau macOS; gunakan WSL di Windows), Node.js 24+, dan PM2 4.3+ yang terinstal secara global (`npm install -g pm2`; jangan gunakan `npx pm2`, karena `pm2 startup` membutuhkan biner global yang persisten).

Contoh di bawah menggunakan **Linux x64/glibc, SQLite satu instans**, target SSH `deploy@server`, direktori instalasi `/srv/nocobase/my-app`, nama PM2 `nocobase-my-app`, port `13000`, dan base path `/main`. Instal driver basis data non-SQLite (seperti `pnpm add @nocobase/db-postgres`) sebelum membangun arsip.

> **Menginstal aplikasi npm yang sudah dipublikasikan (`--app`)**: Selain tarball lokal `--archive`, `app-installer` dapat menginstal dan meng-upgrade aplikasi yang dipublikasikan ke registry npm publik atau privat langsung di server melalui `npx --yes @nocobase/app-installer install /srv/nocobase/crm --app @acme/crm --origin https://crm.example.com` (membutuhkan pnpm 11+ serta memori/disk build di server).

## Deploy dengan Agen

Berikan agen coding lokal Anda akses SSH menggunakan akun layanan (service account) dan sampaikan secret di luar prompt.

### Deployment pertama

```prompt
Bangun, kemas, dan unggah aplikasi saat ini dari mesin ini, lalu jalankan @nocobase/app-installer di server untuk instalasi PM2 pertama kali.

Server: <pengguna dan host SSH>
Direktori instalasi: <path absolut di server, mis. /srv/nocobase/my-app>
URL akses: <URL lengkap termasuk base path, mis. https://apps.example.com/main/>
Basis data: Basis data SQLite baru tanpa mengimpor data pengembangan atau data contoh

Atur kata sandi admin awal secara aman dan pisahkan konfigurasi serta data dari direktori rilis.
Setelah instalasi, verifikasi login, operasi baca/tulis bisnis utama, dan restart PM2 untuk memastikan persistensi; laporkan URL, output status, serta apakah startup saat boot sudah dikonfigurasi.
```

### Men-deploy rilis baru

```prompt
Bangun, kemas, dan unggah rilis baru dari proyek saat ini, lalu jalankan @nocobase/app-installer upgrade di server yang sudah ada.

Server: <pengguna dan host SSH>
Direktori instalasi yang ada: <path absolut di server>
Downtime yang diizinkan: <jendela pemeliharaan>

Pertahankan URL, config.yml, secrets.keys, basis data, dan berkas unggahan yang sudah ada—jangan lakukan inisialisasi ulang.
Tampilkan pratinjau rencana upgrade dan cakupan backup terlebih dahulu, lalu terapkan upgrade dan verifikasi data yang ada, izin, serta fitur baru. Jika gagal, laporkan status rollback dan dampaknya terhadap data.
```

## Instalasi awal secara manual

Gunakan dua terminal: **mesin build** Anda menangani pengemasan dan pengunggahan, sedangkan **terminal server** (selalu dengan akun layanan yang sama) menjalankan semua perintah `@nocobase/app-installer` dan `pm2`.

### Membangun arsip dan menyiapkan server

Bangun untuk arsitektur dan versi mayor Node server di **mesin build** Anda:

```bash
pnpm build --target linux-x64 --node-version 24 --tar
```

Perintah ini menghasilkan `storage/exports/dist.tar.gz` yang berisi kode hasil kompilasi, dependensi produksi, dan template konfigurasi (tanpa basis data pengembangan, kunci, atau berkas unggahan)—server tidak memerlukan `pnpm install`. Gunakan `linux-arm64` untuk server ARM64 atau target musl yang sesuai untuk Alpine.

Unggah arsip tersebut:

```bash
scp storage/exports/dist.tar.gz deploy@server:/tmp/my-app.tar.gz
```

Di **server**, verifikasi Node dan PM2 lalu buat direktori target baru yang masih kosong:

```bash
node --version
node -p "process.platform + '-' + process.arch"
command -v pm2 || npm install -g pm2

sudo mkdir -p /srv/nocobase/my-app
sudo chown "$(id -u):$(id -g)" /srv/nocobase/my-app
```

### Menjalankan app-installer dan mengatur alamat akses

Di terminal **server** yang sama, ekspor kata sandi admin awal, jalankan `install`, lalu hapus variabelnya segera (ganti `YOUR_SERVER_IP`):

```bash
read -r -s -p 'Initial admin password: ' MY_APP_ADMIN_PASSWORD
export MY_APP_ADMIN_PASSWORD

npx --yes @nocobase/app-installer install /srv/nocobase/my-app \
  --archive /tmp/my-app.tar.gz \
  --origin http://YOUR_SERVER_IP:13000 \
  --base-path /main \
  --host 0.0.0.0 \
  --port 13000 \
  --name nocobase-my-app \
  --dialect sqlite \
  --set app.sampleData=false \
  --set-from-env users.initialAdmin.password=MY_APP_ADMIN_PASSWORD \
  --json

unset MY_APP_ADMIN_PASSWORD
```

*(Untuk memasang versi tertentu, tambahkan versinya pada `@nocobase/app-installer`, yaitu `@nocobase/app-installer@<versi>`. Selalu kirim secret melalui `--set-from-env`, jangan langsung secara inline di `--set`.)*

- **Basis data eksternal (mis. PostgreSQL)**: Ubah `--dialect` menjadi `postgres` dan berikan `--set database.connections.main.host=...`, `--set database.connections.main.username=...`, serta `--set-from-env database.connections.main.password=...`.
- **Di belakang reverse proxy HTTPS lokal**: Berikan `--origin https://apps.example.com --base-path /main --host 127.0.0.1 --port 13000` lalu ikuti [Konfigurasi reverse proxy dan HTTPS](reverse-proxy.md).

### Memeriksa status, mengaktifkan startup saat boot, dan memverifikasi persistensi

```bash
npx --yes @nocobase/app-installer status --dir /srv/nocobase/my-app --json
curl --fail http://127.0.0.1:13000/main/api/healthz
```

Pastikan `result.health.ok` bernilai `true`, `result.process.status` bernilai `online`, dan `result.pending` bernilai `null`. Setelah itu, konfigurasikan startup saat boot (jalankan perintah sistem yang dicetak oleh `pm2 startup`, diikuti `pm2 save`):

```bash
pm2 startup
pm2 save
```

Instalasi ini menjaga konfigurasi dan data tersimpan rapi di luar `releases/`:

```text
/srv/nocobase/my-app/
├── installer.json    # Metadata instalasi dan informasi sumber
├── app.env           # Port, public origin, dan base path
├── config.yml        # Konfigurasi aplikasi dan secrets.keys
├── storage/          # Basis data SQLite dan berkas unggahan
├── logs/             # Log proses
├── backups/          # Backup otomatis sebelum upgrade
├── current -> releases/<release>/app
└── releases/
```

Masuk melalui browser, buat satu rekaman data dan unggah satu berkas, jalankan `pm2 restart nocobase-my-app`, lalu masuk kembali untuk memastikan data tetap tersimpan.

## Pembaruan rilis secara manual

### Membangun, mengunggah, dan meninjau pratinjau rencana upgrade

Bangun ulang lalu unggah dari **mesin build** (salin dulu `storage/exports/dist.tar.gz` yang lama jika ingin mengarsipkannya):

```bash
pnpm build --target linux-x64 --node-version 24 --tar
scp storage/exports/dist.tar.gz deploy@server:/tmp/my-app-new.tar.gz
```

Di **server**, periksa status dan tampilkan pratinjau upgrade tanpa flag `--yes` di akhir perintah (jangan ulangi flag instalasi awal seperti `--origin`, `--port`, atau `--set`):

```bash
npx --yes @nocobase/app-installer status --dir /srv/nocobase/my-app --json

npx --yes @nocobase/app-installer upgrade \
  --dir /srv/nocobase/my-app \
  --archive /tmp/my-app-new.tar.gz --json
```

Ketika pembaruan diperlukan, pratinjau akan mengembalikan `CONFIRMATION_REQUIRED` yang merinci downtime, cakupan backup, dan migrasi yang tertunda sementara versi saat ini tetap melayani trafik.

### Mengonfirmasi cakupan backup dan menjalankan upgrade

- **Di-backup secara otomatis**: Berkas basis data SQLite yang terkonfigurasi, `config.yml`, dan `app.env` akan di-backup setelah aplikasi dihentikan.
- **Lakukan backup terpisah**: Berkas unggahan (`storage/`), basis data eksternal (PostgreSQL / MySQL), dan object storage harus di-backup terlebih dahulu; tambahkan `--backup-done` setelah menyelesaikan backup basis data eksternal.
- **Perubahan checksum migrasi**: Jika pratinjau mengembalikan `CHECKSUM_REPAIR_REQUIRED`, tinjau catatan rilis sebelum meneruskan `--repair-checksums <token>` dari rencana upgrade—flag `--yes` biasa tidak akan melewatinya.

Setelah diverifikasi, jalankan upgrade dengan `--yes` di bagian akhir (`npx --yes` hanya menyetujui pengunduhan CLI; `--yes` di bagian akhir menyetujui penerapan upgrade):

```bash
npx --yes @nocobase/app-installer upgrade \
  --dir /srv/nocobase/my-app \
  --archive /tmp/my-app-new.tar.gz --yes --json
```

Jalankan ulang `status` dan verifikasi data yang ada, izin, serta fitur baru di browser. Installer menyimpan 3 rilis terbaru secara bawaan (dapat disesuaikan dengan `--keep`).

### Upgrade gagal dan rollback

Jika upgrade gagal, jalankan `status` terlebih dahulu dan jangan pernah menginisialisasi ulang: kode keluar `3` berarti installer otomatis melakukan rollback ke rilis sebelumnya; kode keluar `4` berarti rollback juga gagal dan aplikasi berhenti—ikuti `error.suggestions` pada output JSON.

Untuk melakukan rollback manual ke rilis sebelumnya, lihat pratinjau terlebih dahulu baru konfirmasi:

```bash
# 1. Periksa rencana rollback dan dampaknya terhadap data
npx --yes @nocobase/app-installer rollback --dir /srv/nocobase/my-app --json

# 2. Jalankan rollback setelah mengonfirmasi
npx --yes @nocobase/app-installer rollback --dir /srv/nocobase/my-app --yes --json
```

> Melakukan rollback pada rilis yang sudah menerapkan migrasi akan memulihkan backup SQLite sebelum upgrade dan membuang penulisan data setelah backup dibuat. Basis data eksternal dan berkas unggahan memerlukan langkah pemulihan tersendiri. Gunakan `--no-restore` hanya jika Anda yakin kode lama kompatibel dengan skema basis data saat ini.

## Pengelolaan harian dan pemecahan masalah

Jalankan dengan akun layanan yang sama di **server**:

```bash
pm2 status nocobase-my-app
pm2 logs nocobase-my-app --lines 100
pm2 restart nocobase-my-app
pm2 stop nocobase-my-app
```

Untuk mengubah port, base path, atau `APP_PUBLIC_ORIGIN`, sunting `app.env` di direktori instalasi (jangan pernah menyunting berkas di dalam `releases/` atau menimpa symlink `current` secara manual), restart PM2, lalu perbarui reverse proxy Anda.

| Gejala | Langkah selanjutnya |
| --- | --- |
| `PORT_IN_USE` | Pilih port yang kosong lalu perbarui `--origin` dan konfigurasi proxy |
| `DRIVER_MISSING` | Tambahkan driver basis data yang dibutuhkan ke `dependencies` produksi lalu bangun ulang arsip |
| `START_FAILED` | Periksa path log yang dikembalikan dalam JSON atau direktori `logs/` di bawah direktori instalasi |
| `status` sehat, tetapi browser tidak dapat memuat halaman | Periksa bind host, firewall, DNS, reverse proxy, dan path mount (seperti `/main/`) |

## Dokumentasi terkait

- Ringkasan dan perbandingan deployment: [Deployment produksi](overview.md)
- Domain, HTTPS, dan proxy WebSocket: [Konfigurasi reverse proxy dan HTTPS](reverse-proxy.md)
- Lapisan konfigurasi, penyimpanan runtime, dan master key: [Konfigurasi aplikasi](../configuration.md)
- Upgrade framework dan penskalaan: [Upgrade dan pemeliharaan](../upgrade.md) dan [Deployment klaster](../cluster/overview.md)
