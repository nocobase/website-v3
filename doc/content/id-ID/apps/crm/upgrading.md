---
title: "Upgrade dan penggabungan upstream"
description: "Setelah mengustomisasi NocoCRM, cara menggabungkan versi baru dari upstream, menangani konflik migrasi, serta file dan data apa saja yang harus dipertahankan saat upgrade."
---

Setelah Anda mengustomisasi NocoCRM, kode Anda dan repositori resmi NocoCRM (selanjutnya disebut upstream) berkembang secara terpisah. Halaman ini menjelaskan cara menggabungkan versi upstream terbaru sambil mempertahankan perubahan Anda sendiri.

## Versi dan tag

Setiap versi NocoCRM diberi tag di repositori dalam format `v1.0.0-beta.N`; lihat [halaman tag di GitHub](https://github.com/nocobase/NocoCRM/tags). Gabungkan versi berdasarkan tag, bukan commit acak di cabang `main`.

## Upgrade instalasi Docker

Jika Anda memasang NocoCRM menggunakan Docker dan tidak mengubah kodenya, lihat [Upgrade](docker.md#upgrade) pada panduan Deploy dengan Docker.

## Upgrade fondasi NocoBase

Setiap versi NocoCRM dibangun di atas versi templat aplikasi NocoBase tertentu yang tercatat pada `nocobase.defaultTemplateVersion` di `package.json`. Versi ini terpisah dari nomor versi NocoCRM sendiri. Menggabungkan versi upstream baru akan sekaligus meng-upgrade fondasinya, dan itulah cara yang disarankan.

Jika Anda sangat membutuhkan perbaikan dari NocoBase versi lebih baru sementara upstream belum melakukan upgrade, Anda dapat meng-upgrade sendiri terlebih dahulu; lihat [Upgrade NocoBase Core](../../core/developing-apps/upgrade-nocobase-core.md). Saat menyerahkannya ke agen coding, cukup katakan "upgrade NocoBase". Nantinya, ketika Anda menggabungkan upstream:

- `package.json`, `pnpm-lock.yaml`, dan kode framework (`client/routing/`, `client/layouts/`, dan sebagainya) mungkin mengalami konflik. Ambil versi yang lebih tinggi dari kedua sisi untuk versi dependensi dan `defaultTemplateVersion`, lalu buat ulang lockfile dengan `pnpm install`.
- Setelah upgrade, selain pemeriksaan rutin, pastikan Agen, email, persetujuan, dan notifikasi berfungsi dengan baik, lalu jalankan `pnpm exec vitest run tests/logic/authorization-assignment-safety.test.ts`.

## Menggabungkan versi upstream baru

1. **Cadangkan data**: buat cadangan basis data dan direktori `storage/`.
2. **Tambahkan repositori upstream** (cukup sekali):

   ```bash
   git remote add upstream https://github.com/nocobase/NocoCRM.git
   ```

3. **Gabungkan di cabang baru**:

   ```bash
   git fetch upstream --tags
   git switch -c upgrade-nococrm
   git merge v1.0.0-beta.N
   ```

4. **Selesaikan konflik**: untuk setiap file yang berkonflik, pahami perubahan dari upstream dan perubahan Anda, lalu pertahankan maksud kedua sisi; jangan sekadar menimpa satu sisi dengan sisi lainnya. Anda dapat menyerahkan langkah ini kepada agen coding sambil menjelaskan perubahan kustomisasi Anda.
5. **Pasang dependensi dan jalankan migrasi**:

   ```bash
   pnpm install
   pnpm nocobase db apply
   ```

6. **Verifikasi**: jalankan `pnpm typecheck` dan `pnpm test`, lalu jalankan aplikasi dan pastikan proses masuk, halaman dan field yang Anda kustomisasi, serta fitur versi baru semuanya berfungsi.
7. Setelah semuanya beres, gabungkan cabang tersebut kembali ke cabang utama Anda dan lakukan [deployment](../../core/deployment/choose-a-deployment-method.md) seperti biasa.

Agar penggabungan di masa mendatang lebih mulus:

- Simpan kustomisasi di file baru sebisa mungkin, dan seminimal mungkin mengubah file berukuran besar milik upstream.
- Catat alasannya di setiap bagian yang Anda ubah, sehingga nantinya mudah menentukan cara menyelesaikan konflik.
- Jangan mengubah kode untuk hal yang sebenarnya dapat diatur lewat antarmuka; lihat bagian di bawah.

## Hal yang perlu diperhatikan terkait migrasi

- **Jangan mengedit migrasi milik upstream**: migrasi yang sudah digabung adalah riwayat, dan mengeditnya akan menimbulkan ketidakcocokan checksum.
- **Berikan nama tersendiri untuk migrasi Anda**: gunakan timestamp yang berbeda dari upstream dan nama yang menunjukkan milik Anda sendiri untuk menghindari bentrokan nama.
- **Peringatan checksum**: sesekali upstream merevisi migrasi yang sudah diterbitkan, misalnya untuk kompatibilitas PostgreSQL atau MySQL. Jika aplikasi melaporkan ketidakcocokan checksum saat dinyalakan setelah upgrade, jalankan `pnpm nocobase db repair` di terminal; tambahkan `--dry-run` terlebih dahulu untuk melihat apa yang akan diubah.
- **Alur persetujuan**: jika Anda mengubah `approvals/deal/` dan upstream juga mengubahnya, bandingkan kedua alur secara manual saat menggabungkan. Setelah upgrade, administrator mengaktifkan versi baru di **System settings › Approvals**.

## Kustomisasi yang tersimpan di basis data

Penyesuaian berikut tersimpan di dalam basis data. Semuanya tidak perlu digabungkan saat upgrade dan tetap dipertahankan sebagaimana adanya:

- pengaturan bisnis, field kustom, peran, dan set izin akses di System settings;
- panduan bisnis, serta model, instruksi, dan sakelar Agen latar belakang;
- skill yang telah diubah melalui antarmuka.

Skill bawaan yang telah Anda ubah tidak lagi diperbarui secara otomatis saat upgrade. Untuk menerapkan konten terbaru dari upstream, bandingkan isinya di **System settings › AI › Skills** dengan `ai/skills/<name>/SKILL.md` di repositori, lalu gabungkan secara manual.

## File yang harus dipertahankan saat upgrade

Saat Anda meng-upgrade kode, file dan data berikut tidak tersimpan di dalam repositori dan harus dipertahankan apa adanya:

- **`config.yml`**: `secrets.keys` di dalamnya mengenkripsi kunci model, kunci API, kredensial kotak surat, dan token WhatsApp yang tersimpan. Jika kunci ini berubah, kredensial tersebut tidak dapat didekripsi lagi.
- **Variabel lingkungan**: seperti `SECRETS_KEYS`, koneksi basis data `DB_*`, serta `APP_BASE_PATH` dan `APP_PUBLIC_ORIGIN`.
- **Direktori `storage/`**: basis data SQLite bawaan `storage/crm.sqlite` beserta lampiran yang diunggah.

Paket deployment hasil build tidak menyertakan konfigurasi, basis data, maupun file unggahan, jadi pastikan semuanya juga tetap dipertahankan saat Anda melakukan deployment versi baru.
