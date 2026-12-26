---
title: Log diagnostik
metaDescription: "Ekspor log server Studio dan runtime yang sudah disamarkan secara otomatis dari antarmuka web atau nb-studio CLI berdasarkan tanggal dan level, lalu gabungkan linimasa secara lokal untuk pemecahan masalah."
---

Saat menyelidiki galat API, eksekusi tugas yang gagal, atau runtime yang terputus, administrator tidak perlu SSH ke setiap server dan mesin runner satu per satu untuk mencari berkas log. Di **Settings › Diagnostics › Logs**—atau melalui `nb-studio logs export`—Anda dapat mengemas dan mengunduh log server serta runtime yang telah disamarkan secara otomatis dalam satu langkah.

![Ekspor bundel diagnostik yang disamarkan berdasarkan tanggal, modul server, runtime, dan level log di Settings › Diagnostics › Logs](https://static-docs.nocobase.com/v3/studio/logs-en-20261225.webp)

## Mengekspor log server

Anggota yang memiliki izin log diagnostik (**Admin**, **Owner**, **System Admin**, atau peran kustom yang diberi akses ekspor) dapat mengunduh arsip diagnostik `.tar.gz` langsung dari **Settings › Diagnostics › Logs**:

1. **Pilih rentang tanggal**: Tentukan tanggal mulai dan akhir sesuai kalender lokal Anda (bawaan 1 hari terakhir; rentang maksimum dibatasi oleh `logging.file.retentionDays` yang bernilai bawaan 7 hari).
2. **Pilih sumber log server**:
   - **Application logs**: Proses startup server, pengiriman tugas, orkestrasi tugas, pekerjaan latar belakang, dan stack trace galat.
   - **Request logs**: Kode status permintaan HTTP API, latensi, dan request ID.
3. **Pilih level log minimum**: Bawaan **All**, atau saring ke `warn`, `error`, dan lebih tinggi untuk mempersempit keluaran. Permintaan gagal yang memiliki request ID tetap dipertahankan meskipun penyaringan aktif.
4. Klik **Export** untuk mengalirkan bundel `.tar.gz` langsung ke browser Anda. Dialog ekspor menampilkan status pengumpulan langsung per sumber (mengumpulkan, selesai, terpotong, dan sebagainya). Menutup dialog tidak akan menghentikan unduhan.

Setiap instans Studio mengizinkan hingga 2 ekspor log secara bersamaan; permintaan tambahan akan meminta Anda mencoba lagi beberapa saat kemudian. Ekspor log mensyaratkan login pengguna interaktif—kunci API dan kredensial runner tidak diizinkan mengekspor log diagnostik.

## Mengekspor log runtime

Dari halaman yang sama, Anda dapat memilih satu atau beberapa **Runtimes** untuk menyertakan log utama tiap runner bersama log eksekusi tugas pada rentang tanggal yang dipilih:

- **Cakupan visibilitas**: Daftar menampilkan **runtime bersama** ruang kerja dan **runtime pribadi milik pengekspor** (termasuk runtime yang sedang offline, meski log tidak dapat ditarik langsung dari mesin yang offline).
- **Status per runtime**: Selama ekspor berlangsung, Studio melaporkan status pengumpulan tiap runner, termasuk antre, menunggu respons, mengunggah, selesai, terpotong, offline, timeout, versi tidak didukung, atau melebihi batas ukuran.
- **Tanpa penyaringan per tugas**: Log runtime dikumpulkan sepanjang rentang tanggal yang dipilih alih-alih disaring ke satu tugas tertentu, dan tidak menyertakan aliran event percakapan mentah yang tersimpan di basis data.

Anda juga dapat mengekspor log server dan runtime dari terminal menggunakan sesi `nb-studio` CLI yang telah diautentikasi melalui login perangkat browser:

```bash
# Ekspor log server dan seluruh log runtime yang dapat diakses selama 3 hari terakhir
nb-studio logs export --days 3 --out studio-logs.tar.gz

# Saring berdasarkan tanggal pasti, level log minimum, dan runtime tertentu
nb-studio logs export --since 2026-11-14 --until 2026-11-16 --app-log --runner shared --level warn --out studio-logs.tar.gz
```

## Menggabungkan linimasa untuk analisis akar masalah

Setelah memperoleh arsip diagnostik, jalankan `nb-studio logs timeline` secara lokal untuk menggabungkan dan mengurutkan log server beserta beberapa log runner secara kronologis ke dalam satu berkas JSONL, dengan opsi penyaringan berdasarkan request ID atau level log:

```bash
nb-studio logs timeline studio-logs.tar.gz --out timeline.jsonl --level warn --request-id <request-id>
```

`nb-studio logs timeline` berjalan sepenuhnya secara offline—perintah ini tidak terhubung ke Studio maupun membaca kredensial masuk Anda. Untuk pemecahan masalah lintas lapisan, ikuti alur kerja berikut:

1. **Catat request ID**: Saat notifikasi galat atau dialog muncul di Studio, klik **Copy request ID** lalu catat kunci tugas, runtime yang terlibat, dan waktunya.
2. **Ekspor dan gabungkan linimasa**: Ekspor bundel diagnostik yang mencakup tanggal tersebut, lalu jalankan `nb-studio logs timeline ... --request-id <request-id>` untuk memeriksa permintaan HTTP Studio, event penjadwalan, dan eksekusi runner secara berdampingan.
3. **Serahkan ke agen coding lokal untuk analisis empat lapisan**: Letakkan arsip yang telah disamarkan atau `timeline.jsonl` di direktori lokal lalu biarkan agen coding lokal Anda (yang terhubung ke Studio sekaligus SSH runner) mengorelasikan keempat lapisan log untuk menemukan akar masalahnya. Lihat [Mengoperasikan Studio dengan agen lokal](local-agent-ops.md).

## Penyamaran dan retensi

Studio menyamarkan log server dan runtime secara otomatis sebelum mengalirkan arsip. Seluruh data hasil ekspor hanya diunduh ke mesin lokal operator dan tidak pernah dikirim ke pihak luar.

### Struktur arsip dan batasan penyamaran

- **Struktur direktori**: Mengekstrak bundel menghasilkan `server/` (log aplikasi dan permintaan server), `runners/<runtime-name>/` (log per runner dan ringkasan lingkungan), `environment.json`, dan `manifest.json` (mencatat status per sumber, tanggal, ukuran byte, tanggal yang tidak tersedia, serta catatan pemotongan jika ada).
- **Batasan penyamaran**: Rahasia, token, kata sandi, dan berkas kredensial tidak pernah diekspor. `environment.json` hanya berisi nomor versi, dialek basis data, versi OS dan Node.js, daftar plugin, serta flag fitur boolean—tidak pernah memuat nilai konfigurasi konkret.
- **Batas ukuran ekspor**: Setiap ekspor dibatasi maksimal 300 MiB secara total (hingga 100 MiB per sumber log server dan 20 MiB per runtime). Kelebihan ukuran otomatis dipotong dan dicatat dalam `manifest.json`.

### Kebijakan retensi

Retensi log server dan kuota disk dikendalikan di bawah `logging.file` pada `config.yml` (bawaan: retensi `7` hari, `10` MiB per berkas, total `500` MiB) dan dapat ditimpa menggunakan `LOG_RETENTION_DAYS` serta `LOG_MAX_TOTAL_MB`. Lihat [Referensi konfigurasi](../reference/config.md). Untuk memantau log runner secara langsung di mesin runner, lihat [Referensi nocobase-runner CLI](../reference/runner.md).
