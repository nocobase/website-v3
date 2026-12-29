---
title: Upgrade dan penggabungan upstream
description: Setelah mengustomisasi NocoReach, gabungkan versi barunya, selesaikan konflik, dan ketahui file serta data yang harus dipertahankan saat upgrade.
---

Setelah Anda mengustomisasi NocoReach, kode Anda dan repositori resmi NocoReach (selanjutnya disebut upstream) berkembang secara terpisah. Ikuti langkah berikut untuk menggabungkan versi upstream yang baru sambil mempertahankan perubahan Anda.

Untuk sistem yang diinstal dengan Docker dan kodenya tidak Anda ubah, lihat [Upgrade](docker.md#upgrade) di Deploy dengan Docker.

## Versi dan tag

Setiap versi NocoReach diberi tag `v1.0.0-beta.N` di repositori; lihat [halaman tag di GitHub](https://github.com/nocobase/NocoReach/tags). `CHANGELOG.md` mencantumkan perubahan setiap versi. Gabungkan versi dari sebuah tag, bukan sembarang commit di branch `main`.

Setiap versi dibangun di atas versi template aplikasi NocoBase yang dicatat dalam `nocobase.defaultTemplateVersion` di `package.json`. Menggabungkan versi upstream yang baru sekaligus meng-upgrade NocoBase. Untuk meng-upgrade NocoBase saja, lihat [Upgrade versi](../../manual/operations/upgrade.md).

## Gabungkan versi baru

1. **Cadangkan** database, `config.yml`, dan direktori `storage/`.
2. **Tambahkan repositori upstream** (cukup sekali):

   ```bash
   git remote add upstream https://github.com/nocobase/NocoReach.git
   ```

3. **Gabungkan di branch baru**:

   ```bash
   git fetch upstream --tags
   git switch -c upgrade-nocoreach
   git merge v1.0.0-beta.N
   ```

4. **Selesaikan konflik**; lihat di bawah.
5. **Instal dependensi dan jalankan migrasi**:

   ```bash
   pnpm install
   pnpm nocobase db apply
   ```

6. **Periksa**: jalankan `pnpm typecheck` dan `pnpm test`, lalu jalankan aplikasi dan pastikan proses masuk, sinkronisasi data, analisis harian, eksekusi tugas, dan fitur yang Anda kustomisasi semuanya berfungsi.
7. Setelah semuanya benar, gabungkan kembali ke branch utama Anda dan [deploy](../../manual/operations/deployment/overview.md) seperti biasa.

Pertahankan hal berikut saat upgrade, karena tidak ada di repositori:

- **`config.yml`** dan variabel lingkungan: `secrets.keys` mengenkripsi kunci model, otorisasi Google, dan kredensial setiap sumber data; jika berubah, semuanya tidak dapat dibaca;
- **Direktori `storage/`**: database SQLite default dan file yang diunggah.

Aturan, panduan kerja, skill, peran, dan pengetahuan proyek yang diubah di antarmuka disimpan di database dan tetap ada saat upgrade.

## Selesaikan konflik

Untuk setiap file yang konflik, ketahui dahulu apa yang diubah upstream dan apa yang Anda ubah, lalu pertahankan maksud kedua sisi; jangan sekadar menimpa satu sisi dengan yang lain. Anda dapat menyerahkan langkah ini ke agen coding dengan menjelaskan apa yang Anda kustomisasi.

- **Dependensi**: ambil versi yang lebih tinggi di `package.json`, dan buat ulang lockfile dengan `pnpm install`.
- **Migrasi**: jangan mengedit milik upstream. Beri milik Anda stempel waktu yang berbeda dan nama yang menunjukkan bahwa itu milik Anda. Jika setelah upgrade dilaporkan ketidakcocokan checksum, jalankan dahulu `pnpm nocobase db repair --dry-run` untuk melihat apa yang akan diubah.
- **Terjemahan**: jika kedua sisi menambahkan teks, pertahankan entri keduanya.

Sebisa mungkin tulis kustomisasi di file baru, ubah file besar milik upstream sesedikit mungkin, dan catat alasannya di tempat Anda membuat perubahan. Penggabungan berikutnya akan lebih mudah.
