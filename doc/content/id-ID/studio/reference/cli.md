---
title: Referensi CLI nb-studio
metaDescription: "Instal dan masuk ke CLI nb-studio, kelola profil multi-server dan variabel lingkungan CI, telusuri perintah dinamis, serta sinkronkan skill agen coding lokal."
---

`nb-studio` adalah antarmuka baris perintah (CLI) resmi Studio untuk agen coding lokal, terminal pengembang, skrip, dan pipeline CI. Perintah bisnis disajikan secara dinamis oleh instans Studio yang terhubung, sehingga otomatis menyesuaikan dengan versi server dan izin pemanggil. Untuk pendaftaran runner dan pengelolaan layanan, lihat [Referensi CLI nocobase-runner](runner.md).

## Instalasi dan masuk

`nb-studio` memerlukan **Node.js 24 atau lebih baru** di mesin Anda. Cara termudah untuk menyiapkannya adalah langsung dari Studio: buka menu avatar Anda di pojok kanan atas, klik **Use Studio in your agent**, lalu tempel petunjuk penyiapan yang dihasilkan ke agen coding lokal Anda agar CLI diinstal dan diotorisasi secara otomatis. Lihat [Gunakan di agen coding lokal](../join/local-agent.md) dan [Operasikan Studio dengan Agen lokal](../admin/local-agent-ops.md).

Setelah instalasi, masuk dari terminal Anda menggunakan otorisasi perangkat melalui browser (sertakan jalur aplikasi, biasanya `/main`):

```bash
nb-studio login --server https://studio.example.com/main
nb-studio whoami
nb-studio skills install
```

- **Otorisasi perangkat via browser**: `nb-studio login` mencetak kode verifikasi sekali pakai dan membuka halaman persetujuan `/device` di Studio. Biarkan perintah tetap berjalan selama Anda memverifikasi kode dan menyetujuinya di browser. Kredensial disimpan di keychain sistem secara default, berlaku selama 7 hari, dan diperpanjang secara otomatis selama penggunaan rutin.
- **Lingkungan tanpa browser (headless)**: Tambahkan `--no-browser` untuk mencetak URL persetujuan agar Anda dapat menyetujuinya dari perangkat lain yang sudah masuk ke Studio, atau gunakan `--api-key-stdin` untuk memasukkan API key melalui input standar.
- **Periksa identitas dan izin**: Jalankan `nb-studio whoami` untuk memeriksa URL server aktif, pengguna, nama profil, masa berlaku sesi, dan izin yang diberikan. Jalankan `nb-studio whoami --missing` untuk melihat daftar perintah yang tidak tersedia, dikelompokkan berdasarkan izin yang kurang, saat mendiagnosis galat `403`.
- **Keluar**: Jalankan `nb-studio logout` untuk menghapus kredensial lokal dan mencabut sesi perangkat di sisi server (API key yang dimasukkan secara manual harus dicabut secara terpisah di Studio).

## Konfigurasi multi-lingkungan

### Kelola profil

Setiap instans Studio yang Anda masuki dapat disimpan sebagai profil bernama (profil pertama menggunakan nama default `default`):

```bash
nb-studio login --server https://staging.example.com/main --profile staging
nb-studio profile list
nb-studio profile use default
nb-studio issue search --profile staging --q login
nb-studio profile remove staging
```

Selain flag `--profile`, Anda dapat memilih profil per eksekusi menggunakan variabel lingkungan `NB_STUDIO_PROFILE`.

### Variabel lingkungan untuk CI dan skrip

Pipeline CI dan skrip otomatis tidak memerlukan login melalui browser—arahkan ke Studio menggunakan variabel lingkungan:

```bash
export NB_STUDIO_SERVER=https://studio.example.com/main
export NB_STUDIO_API_KEY="$STUDIO_CI_API_KEY"
nb-studio whoami --json
```

| Variabel lingkungan | Deskripsi |
| --- | --- |
| `NB_STUDIO_SERVER` | URL server Studio (termasuk jalur aplikasi `/main`) |
| `NB_STUDIO_API_KEY` | API key untuk autentikasi non-interaktif; diprioritaskan di atas profil lokal yang tersimpan. Simpan kunci organisasi di secret manager CI Anda—lihat [API key](../admin/api-keys.md) |
| `NB_STUDIO_HOME` | Pengganti opsional untuk direktori status, konfigurasi, dan cache CLI (default: `~/.nb-studio`) |

> [!NOTE]
> `NB_STUDIO_URL` yang muncul di Jenkinsfile atau potongan templat CI lainnya merupakan variabel skrip pipeline, bukan variabel lingkungan bawaan yang dibaca oleh `nb-studio`. Selalu gunakan `NB_STUDIO_SERVER` saat meneruskan URL server ke CLI itu sendiri.

<span id="common-commands"></span>

## Perintah umum

Katalog perintah yang tersedia diambil secara langsung sesuai identitas Anda saat ini dan dapat diperiksa dari terminal kapan saja:

```bash
nb-studio docs                        # Telusuri katalog perintah dan grup yang tersedia
nb-studio docs issue comment add      # Periksa opsi, izin yang diperlukan, dan contoh untuk satu perintah
nb-studio issue --help                # Tampilkan daftar subperintah dalam suatu grup
```

Grup perintah yang umum digunakan meliputi:

| Grup perintah | Fungsi |
| --- | --- |
| `issue`, `comment`, `attachment` | Membuat dan menanyakan tugas, menambahkan komentar, dan mengelola lampiran |
| `project`, `label` | Proyek, keanggotaan, dan label ruang kerja |
| `project-manager`, `agent`, `runtime` | Status penugasan, konfigurasi Agen, dan runtime |
| `skill`, `variable`, `run` | Pustaka skill, variabel runtime, dan riwayat eksekusi |
| `kb`, `memory` | Baca/tulis basis pengetahuan, tawaran ingesti lampiran (`kb offer`), dan memori proyek |
| `git`, `pr`, `commit` | Repositori, PR/MR, dan status pemeriksaan |
| `report` | Metrik pengiriman, distribusi runner, dan statistik penggunaan |
| `quality` | Pengujian kualitas, laporan, skenario inti, dan metrik—lihat [Manajemen kualitas](../quality/overview.md) |
| `app`, `deploy`, `preview`, `env`, `release`, `build` | Aplikasi, pelaporan build, pratinjau PR, dan rilis |
| `conversation` | Pengelolaan percakapan Runner Agent |
| `logs` | Ekspor log diagnostik (`logs export`) dan penggabungan linimasa lokal (`logs timeline`)—lihat [Log diagnostik](../admin/logs.md) |
| `user`, `access`, `api-key` | Administrasi anggota, peran, dan API key sesuai izin yang Anda miliki |

### Contoh otomatisasi umum

Periksa atau coba ulang pratinjau PR sebuah tugas, unggah arsip build di CI, atau aktifkan pelengkapan shell:

```bash
# Periksa status dan coba ulang aplikasi pratinjau untuk sebuah tugas
nb-studio preview status --issue PM-12
nb-studio preview retry PM-12 <app-id>

# Publikasikan pratinjau saat menggunakan build Agen atau unggahan artefak CI
nb-studio deploy --preview --issue PM-12 --sha "$PR_HEAD_SHA" --file dist.tar.gz --json

# Aktifkan pelengkapan otomatis shell (contoh zsh)
nb-studio completion zsh > "${fpath[1]}/_nb-studio"
```

## Opsi global dan kode keluar

### Opsi global

| Opsi | Deskripsi |
| --- | --- |
| `--json` | Menghasilkan satu payload JSON terstruktur (`ok`, `status`, `result`, atau `error`) untuk pemrosesan skrip |
| `--profile <name>` | Mengganti profil aktif khusus untuk perintah ini saja |
| `-y`, `--yes` | Melewati dialog konfirmasi interaktif; diperlukan di lingkungan CI non-interaktif untuk operasi yang meminta konfirmasi |
| `--dry-run` | Mempratinjau perubahan tanpa menulis; mengembalikan galat tanpa mengirim permintaan tulis jika endpoint tidak mendukung dry run |
| `-q`, `--quiet` | Menyembunyikan stdout saat berhasil (tetap mencetak JSON jika dikombinasikan dengan `--json`) |
| `--no-color` | Menonaktifkan output terminal berwarna |

### Kode keluar

Skrip CI dapat menggabungkan kode keluar proses dengan `.error.code` dari output `--json` untuk menangani kegagalan dengan rapi:

| Kode keluar | Arti |
| --- | --- |
| `0` | Berhasil |
| `1` | Galat umum atau tidak terklasifikasi |
| `2` | Galat konektivitas jaringan atau transport |
| `3` | Belum masuk, autentikasi kedaluwarsa, atau izin tidak mencukupi |
| `4` | Sumber daya target tidak ditemukan |
| `5` | Argumen tidak valid atau galat validasi input (seperti opsi wajib yang kosong atau alat coding tidak terdeteksi) |
| `6` | Konflik sumber daya atau perebutan kunci (seperti batas waktu kunci pembaruan bersamaan habis) |

## Perbarui CLI dan skill

`nb-studio` mengunduh pembaruan yang sesuai langsung dari instans Studio yang terhubung, memverifikasi integritasnya, dan secara otomatis menyinkronkan skill lokal `nb-studio-cli` yang terdaftar:

```bash
nb-studio update --check   # Periksa apakah server menyediakan versi yang lebih baru
nb-studio update           # Perbarui CLI dan sinkronkan skill lokal yang terdaftar
```

### Kelola skill alat coding lokal

`nb-studio skills` bekerja secara luring tanpa perlu masuk, sehingga Anda dapat menginstal dan memverifikasi skill bawaan `nb-studio-cli` untuk Claude Code atau Codex:

```bash
nb-studio skills install                          # Deteksi alat lokal secara otomatis lalu instal atau perbarui skill
nb-studio skills install --tool all               # Instal untuk Claude Code maupun Codex
nb-studio skills install --tool codex --dry-run   # Pratinjau rencana instalasi tanpa menulis berkas
nb-studio skills status --json                    # Periksa apakah skill yang terinstal sesuai dengan versi CLI saat ini
```

- Jalur instalasi default: `~/.claude/skills/nb-studio-cli` untuk Claude Code (mengikuti `CLAUDE_CONFIG_DIR`) dan `~/.agents/skills/nb-studio-cli` untuk Codex.
- Runner secara otomatis menyuntikkan skill ini ke eksekusi Agen jarak jauh, sehingga menjalankan `skills install` di dalam lingkungan runtime tugas akan diblokir (`skills status` tetap tersedia).
- Jika Anda mengganti biner CLI di luar `nb-studio update`, jalankan `nb-studio skills install` setelahnya agar skill lokal tetap sinkron.
