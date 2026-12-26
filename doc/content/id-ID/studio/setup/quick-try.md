---
title: Uji coba lokal cepat
metaDescription: "Jalankan lingkungan lokal NocoBase Studio Community Edition di komputer Anda dalam hitungan menit menggunakan agen coding atau satu perintah, lalu jalankan tugas pertama Anda."
---

Jalankan uji coba lokal NocoBase Studio Community Edition di komputer Anda sendiri dalam beberapa menit—tanpa perlu server maupun domain. Untuk penyiapan produksi di server khusus, lihat [Deployment produksi](install.md).

## Instalasi dan mulai layanan

Sebelum memulai, pastikan Docker (dengan Compose v2) berjalan di komputer Anda, **Node.js 24+**, **Git**, dan **curl** sudah terinstal, serta minimal satu agen coding (Claude Code, Codex, OpenCode, atau Pi) dalam kondisi sudah masuk (signed in). Di Windows, jalankan penyiapan di dalam WSL.

### Instal dengan agen coding (disarankan)

Buka agen coding lokal Anda dan kirim prompt berikut untuk memeriksa prasyarat, menjalankan installer, dan memastikan Studio berjalan dengan bersih:

```prompt
Baca https://docs.nocobase.com/studio/setup/quick-try/, periksa Docker, Node.js 24, Git, serta agen coding yang sudah masuk di mesin saya, jalankan installer satu perintah, pastikan Studio menyala dengan lancar, lalu berikan URL masuk, email administrator, dan kata sandi awalnya.
```

### Instal dari terminal

Atau jalankan installer satu perintah secara langsung di terminal Anda:

```bash
curl -fsSL https://get.nocobase.com/studio | sh
```

<span id="install-options"></span>

Opsi installer yang umum digunakan:

| Opsi | Pengaruh |
| --- | --- |
| `--lang <locale>` | Mengatur bahasa bawaan installer dan Studio: `en-US` (bawaan), `zh-CN`, `zh-TW`, `ja-JP`, `ko-KR`, `es-ES`, `fr-FR`, `de-DE`, `pt-BR`, `ru-RU`, `id-ID`, atau `vi-VN` |
| `--mirror <registry>` | Menarik image kontainer dari registry mirror alih-alih Docker Hub (misalnya `registry.cn-shanghai.aliyuncs.com`) |
| `--npm-registry <url>` | Menentukan registry npm yang dipakai untuk menginisialisasi proyek pertama (misalnya `https://registry.npmmirror.com/`) |
| `--dry-run` | Mempratinjau tindakan tanpa mengubah sistem Anda |
| `--uninstall` | Menghapus kontainer, runner, dan `nb-studio` sambil tetap menyimpan data di `~/.nocobase-studio/` |
| `--purge` | Digunakan bersama `--uninstall` untuk menghapus `~/.nocobase-studio/` sepenuhnya |

## Masuk dan coba tugas pertama Anda

Pada kali pertama dijalankan, installer membuat kata sandi administrator secara acak. Simpan URL, email administrator, dan kata sandi awal yang tercetak di terminal (atau dikembalikan oleh agen coding Anda).

1. Buka URL yang tercetak di browser Anda (bawaan `http://localhost:13000/main/`—**pertahankan akhiran `/main/`**).
2. Masuk menggunakan email administrator dan kata sandi awal tersebut.

![Masuk ke Studio dengan akun administrator awal](https://static-docs.nocobase.com/studio-en-login-20261111-normal-2x.webp)

3. Setelah masuk, Studio membuka sesi awal yang menampilkan rencana Agen untuk **My first project** beserta kartu tugas yang disarankan dengan tombol **Start**. Lingkungan uji coba lokal Anda sudah siap.
4. Klik **Start** untuk melihat Lead Agent mengoordinasikan implementasi, pemeriksaan otomatis, tinjauan independen, hingga pengiriman untuk tahap penerimaan.

> [!TIP] Ubah kata sandi awal setelah masuk
> Klik avatar Anda di pojok kanan atas lalu buka **Account settings › Account and security** untuk memperbarui kata sandi Anda. Mengubah kata sandi Studio tidak mengubah kata sandi Gitea lokal.

## Apa saja yang disiapkan installer

Skrip ini membuat lingkungan uji coba lokal mandiri di bawah `~/.nocobase-studio/`:

- **Studio dan basis data**: Studio Community Edition dan PostgreSQL yang berjalan melalui Docker Compose.
- **Server Git lokal (Gitea)**: Menampung repositori untuk proyek uji coba Anda, diinisialisasi dengan email administrator dan kata sandi awal yang sama dengan Studio.
- **Runtime lokal**: Mendaftarkan komputer Anda sebagai [runtime](../configure/runtimes.md) pribadi serta menginstal `nocobase-runner` dan `nb-studio` CLI. Pertahankan konkurensi di angka **2** atau lebih rendah pada laptop agar tidak kehabisan memori—lihat [Perencanaan perangkat keras dan kapasitas](hardware.md).
- **Proyek contoh dan sesi awal**: Otomatis membuat **My first project** dengan satu aplikasi NocoBase dan sesi awal berisi tugas yang siap dijalankan.

## Konfigurasi, peningkatan versi, dan hapus instalasi

| Berkas di `~/.nocobase-studio/` | Kegunaan | Terapkan perubahan dengan |
| --- | --- | --- |
| `config/config.yml` | Pengaturan inti Studio (basis data, pengirim email, penyimpanan berkas, dan lainnya) | `docker compose -f ~/.nocobase-studio/compose.yml restart studio` |
| `.env` | Referensi image, port, locale bawaan, admin awal, `SECRETS_KEYS`, dan `POSTGRES_PASSWORD` | `docker compose -f ~/.nocobase-studio/compose.yml up -d` |

Menjalankan ulang installer tetap mempertahankan perubahan Anda. Variabel yang sama di `.env` lebih diutamakan dibandingkan `config.yml`. Cadangkan `SECRETS_KEYS` dengan baik—tanpanya, Studio tidak dapat mendekripsi kredensial yang tersimpan.

<span id="upgrade-stop-uninstall"></span>

Untuk meningkatkan versi, jalankan kembali installer satu perintah. Installer menjaga konfigurasi Anda dan mencadangkan `data/` ke `backups/` sebelum mengganti image.

```bash
# Hentikan dan jalankan ulang
docker compose -f ~/.nocobase-studio/compose.yml down
docker compose -f ~/.nocobase-studio/compose.yml up -d

# Hapus instalasi sambil mempertahankan data (tambahkan --purge untuk menghapus data juga)
curl -fsSL https://get.nocobase.com/studio | sh -s -- --uninstall
```

## Pemecahan masalah

| Gejala | Hal yang perlu diperiksa |
| --- | --- |
| Installer berhenti karena dependensi kurang | Instal alat yang tercantum pada keluaran terminal lalu jalankan ulang skrip. |
| Runtime melaporkan tidak ada alat coding yang masuk | Masuk ke alat coding Anda di terminal terlebih dahulu. Untuk Claude Code, pindahkan variabel `ANTHROPIC_*` dari profil shell ke blok `env` di dalam `~/.claude/settings.json`, lalu klik **Recheck** di bawah **Agent Management › Runtimes**. |
| Penarikan image timeout | Periksa pengaturan proxy Docker atau akses jaringan, atau tambahkan `--mirror` untuk menggunakan registry mirror. |
| Kontainer terus melakukan restart | Jalankan `docker compose -f ~/.nocobase-studio/compose.yml logs --tail=100 studio` untuk memeriksa kesalahan konfigurasi atau konflik port. |
| Halaman masuk gagal dimuat | Pastikan URL menyertakan `/main/` dan port `13000` tidak sedang digunakan proses lain. |

Setelah mencoba tugas pertama Anda, jelajahi [My Sessions](../join/runner-agent.md) dan [Ajukan permintaan](../use/raise-a-request.md). Saat Anda siap men-deploy ke produksi, lanjutkan ke [Deployment produksi](install.md).
