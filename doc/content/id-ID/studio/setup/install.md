---
title: Deployment produksi
metaDescription: "Deploy NocoBase Studio di server tim Anda menggunakan agen coding lokal atau Docker Compose, konfigurasi reverse proxy HTTPS, dan verifikasi proses masuk pertama."
---

Untuk penggunaan tim, deploy server Studio dan host Runner pada mesin terpisah di belakang reverse proxy HTTPS. Anda dapat mendelegasikan instalasi dan verifikasi kepada agen coding lokal melalui SSH, atau melakukan deployment secara manual menggunakan Docker Compose.

Jika Anda baru ingin mencoba Studio di laptop pribadi terlebih dahulu, lihat [Uji coba lokal cepat](quick-try.md). Anggota tim yang sudah menerima undangan dapat melewati tahap deployment dan langsung menuju [Anggota dan peran](../admin/members-and-roles.md).

## Prasyarat

- **Ukuran server**: Mulai dengan minimal 4 vCPU, 16 GB RAM, dan disk 100 GB+ untuk server Studio, serta 16 vCPU, 32 GB RAM, dan disk 200 GB+ untuk setiap host Runner. Lihat [Perencanaan perangkat keras dan kapasitas](hardware.md).
- **Perangkat lunak dasar**: Docker dan Docker Compose sudah terinstal di server tujuan. Image mendukung Linux `amd64` dan `arm64`, dan satu instans tidak memerlukan Redis. Anda dapat memanfaatkan ulang PostgreSQL, reverse proxy, object storage, atau layanan email yang sudah ada.
- **Domain dan HTTPS**: Nama domain untuk tim Anda serta reverse proxy yang mendukung penerusan WebSocket.
- **Image bawaan**: Community Edition menggunakan `nocobase/studio-ce:latest` (di lingkungan offline, muat arsip image terlebih dahulu dengan `docker load -i <archive>`).

<span id="start-the-services"></span>

## Instalasi dan mulai layanan

Pilih deployment otomatis melalui agen coding lokal atau penyiapan manual dengan Docker Compose.

### Deploy dengan agen coding lokal (disarankan)

Jika agen coding lokal Anda dapat menjangkau server tujuan melalui SSH, serahkan langsung tugas deployment tersebut kepadanya:

```prompt
Baca https://docs.nocobase.com/studio/setup/install/ dan deploy NocoBase Studio di server <alias SSH atau host> menggunakan Docker Compose:
1. Periksa Docker dan Compose, buat direktori deployment, lalu ekstrak templat config.yml.
2. Buat kunci enkripsi acak dan kata sandi basis data, nonaktifkan PostgreSQL JIT sesuai dokumentasi, dan atur izin berkas untuk UID 1000.
3. Konfigurasikan reverse proxy HTTPS dengan dukungan WebSocket untuk https://<domain-anda>.
4. Jalankan layanan, lalu verifikasi pemeriksaan kesehatan (health check) dan halaman masuk. Tampilkan ringkasan rencana konfigurasi untuk saya konfirmasi sebelum melakukan perubahan.
```

### Deploy manual dengan Docker Compose

Contoh di bawah ini men-deploy Studio Community Edition bersama kontainer PostgreSQL baru.

**1. Siapkan direktori dan konfigurasi**

```bash
mkdir -p studio/storage
cd studio

docker run --rm --entrypoint cat nocobase/studio-ce:latest \
  /app/config.example.yml > config.yml

openssl rand -hex 32
```

Edit `config.yml` dan gabungkan bagian-bagian berikut ke dalam blok yang sesuai pada templat hasil ekstraksi (jangan menduplikasi kunci tingkat atas, dan biarkan nilai bawaan lainnya tetap utuh):

```yaml
app:
  publicOrigin: http://localhost:13000
  sampleData: false

i18n:
  defaultLocale: en-US

users:
  initialAdmin:
    username: admin
    email: admin@example.com
    password: replace-with-admin-password

secrets:
  keys:
    - version: 1
      key: replace-with-generated-key

auth:
  passwordReset:
    enabled: false
  emailAndPassword:
    enabled: true
    autoSignIn: false
    disableSignUp: true

database:
  default: main
  connections:
    main:
      dialect: postgres
      host: postgres
      port: 5432
      database: replace-with-database-name
      username: replace-with-database-user
      password: replace-with-database-password
      schemaManagement: managed
      migrations:
        autoRun: true
      seeds:
        autoRun: true
```

- Atur `app.publicOrigin` ke skema, host, dan port yang digunakan browser untuk mengakses Studio (tanpa `/main` di akhir).
- `users.initialAdmin` hanya berlaku saat pertama kali berjalan pada basis data kosong.
- Untuk menghubungkan instans PostgreSQL yang sudah ada, perbarui `database.connections.main` lalu hapus layanan `postgres`, `depends_on`, dan volume terkait dari berkas Compose di bawah.

> [!NOTE] Cadangkan kunci enkripsi Anda
> `secrets.keys` mengenkripsi kredensial yang tersimpan di Studio. Simpan kunci ini saat melakukan peningkatan versi maupun migrasi, dan cadangkan bersama basis data Anda.

Penyimpanan berkas lokal langsung siap pakai dengan batas unggah bawaan 20 MiB per berkas. Untuk beralih ke Amazon S3 atau object storage yang kompatibel dengan S3, lihat [Penyimpanan berkas dan artefak](../reference/storage.md). Untuk email undangan dan pengaturan ulang kata sandi, lihat [Notifikasi dan push](../admin/notifications.md#invitation-email). Untuk seluruh opsi lainnya, lihat [Referensi konfigurasi](../reference/config.md).

**2. Buat berkas Compose dan jalankan Studio**

Buat `docker-compose.yml` di dalam direktori `studio/` dengan kredensial basis data yang sama dengan `config.yml`:

```yaml
services:
  studio:
    image: nocobase/studio-ce:latest
    init: true
    restart: unless-stopped
    depends_on:
      postgres:
        condition: service_healthy
    ports:
      - "127.0.0.1:13000:13000"
    volumes:
      - ./config.yml:/app/config.yml:ro
      - ./storage:/app/storage

  postgres:
    image: postgres:16
    command: ["postgres", "-c", "jit=off"]
    restart: unless-stopped
    environment:
      POSTGRES_DB: replace-with-database-name
      POSTGRES_USER: replace-with-database-user
      POSTGRES_PASSWORD: replace-with-database-password
    volumes:
      - postgres-data:/var/lib/postgresql/data
    healthcheck:
      test: ["CMD-SHELL", "pg_isready -U $$POSTGRES_USER -d $$POSTGRES_DB"]
      interval: 5s
      timeout: 5s
      retries: 10

volumes:
  postgres-data:
```

> [!TIP] Nonaktifkan PostgreSQL JIT
> Studio menjalankan kueri singkat secara intensif sehingga kompilasi JIT pada PostgreSQL justru menambah latensi alih-alih mempercepat eksekusi. Parameter `command` di atas menonaktifkan JIT pada kontainer bawaan. Jika Anda menggunakan basis data PostgreSQL eksternal, jalankan `ALTER DATABASE "your_studio_database" SET jit = off;`, hubungkan ulang, lalu pastikan `SHOW jit;` menghasilkan `off`.

Kontainer Studio berjalan sebagai **UID 1000**. Atur kepemilikan dan izin berkas sebelum memulai layanan, lalu verifikasi endpoint pemeriksaan kesehatan:

```bash
sudo chown 1000:1000 config.yml storage
sudo chmod 600 config.yml

docker compose config --quiet
docker compose up -d
docker compose ps
curl -fsS http://localhost:13000/main/api/healthz
```

Tunggu hingga status kontainer menunjukkan `healthy` dan endpoint kesehatan mengembalikan `"ok": true`.

## Reverse proxy dan HTTPS

Pemetaan port di atas hanya mengikat port `13000` ke localhost. Agar tim dapat mengaksesnya, tempatkan Studio di belakang reverse proxy HTTPS dengan penerusan **WebSocket** (dan naikkan batas ukuran body permintaan pada proxy jika Anda memperbesar batas ukuran lampiran Studio). Dengan Caddy di host yang sama:

```text
studio.example.com {
    reverse_proxy 127.0.0.1:13000
}
```

Setelah domain siap, perbarui `app.publicOrigin` di `config.yml` menjadi `https://studio.example.com` lalu buat ulang kontainer:

```bash
docker compose up -d --force-recreate studio
```

## Verifikasi proses masuk pertama

Buka `https://<domain-anda>/main/` dan masuk menggunakan kredensial `users.initialAdmin`.

![Masuk ke Studio dengan akun administrator awal](https://static-docs.nocobase.com/studio-en-login-20261111-normal-2x.webp)

Anda akan diarahkan ke daftar proyek yang masih kosong, dan halaman masuk tidak menampilkan tautan pendaftaran publik. Saat menghubungkan runner dan `nb-studio` CLI nantinya, selalu gunakan URL lengkap termasuk `/main`.

![Daftar proyek kosong setelah masuk pertama kali](https://static-docs.nocobase.com/studio-en-ce-empty-projects-20261119-7bcc68297d.webp)

Sebelum mengundang anggota tim lainnya, lakukan pemeriksaan singkat berikut:

- Unggah lampiran ke sebuah tugas atau komentar, muat ulang halaman, lalu unduh kembali lampiran tersebut.
- Jika email sudah dikonfigurasi, kirim undangan uji coba dan buka tautannya.
- Jika pengaturan ulang kata sandi diaktifkan, verifikasi alur **Forgot password**.

Selanjutnya, siapkan [Mengoperasikan Studio dengan agen lokal](../admin/local-agent-ops.md), lalu lanjutkan ke [Menyiapkan proyek pertama Anda](new-project.md) untuk menghubungkan penyedia Git, mengaktifkan runtime bersama, dan menginisialisasi proyek pertama Anda (atau hubungkan GitHub, GitLab, Gitea, maupun Gitee secara langsung melalui [Integrasi platform Git](../configure/git.md)). Untuk operasional rutin, lihat [Peningkatan versi dan pencadangan](../admin/upgrade-and-backup.md).

## Pemecahan masalah

| Gejala | Hal yang perlu diperiksa |
| --- | --- |
| Penarikan image timeout atau ditolak (unauthorized) | Periksa pengaturan proxy Docker, akses jaringan keluar, dan kredensial registry. |
| Kontainer terus melakukan restart | Jalankan `docker compose logs --tail=100 studio` untuk memeriksa konektivitas basis data dan sintaksis YAML. |
| Konfigurasi tidak terbaca atau penyimpanan tidak dapat ditulisi | Pastikan `./config.yml` berupa berkas (bukan direktori yang terbuat otomatis) dan jalankan `sudo chown 1000:1000 config.yml storage`. |
| Halaman gagal dimuat atau callback masuk gagal | Pastikan URL menyertakan `/main/`, nilai `app.publicOrigin` cocok dengan alamat di browser, dan reverse proxy meneruskan WebSocket. |
