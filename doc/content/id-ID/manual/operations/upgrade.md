---
title: Upgrade versi
metaDescription: Upgrade NocoBase atau beralih ke edisi Professional/Enterprise dengan meminta agen coding di repositori aplikasi Anda, ditambah empat pemeriksaan manusia sebelum deployment.
---

Untuk melakukan upgrade NocoBase atau beralih dari edisi Community ke Professional atau Enterprise, minta bantuan agen coding langsung di repositori aplikasi Anda. Agen akan membandingkan perubahan template, menjaga kode bisnis Anda tetap utuh, memperbarui dependensi dan migrasi, serta menjalankan pengujian di branch Git terpisah. Tugas Anda adalah meninjau rencana, memverifikasi aplikasi yang berjalan, lalu melakukan deployment dengan alur kerja biasa.

## Upgrade dengan agen coding

Commit semua perubahan lokal terlebih dahulu agar working tree Git Anda bersih, dan pastikan Anda sudah memiliki cadangan produksi yang dapat dipulihkan.

### Upgrade ke versi NocoBase lebih baru

Jalankan prompt ini di direktori root aplikasi Anda (ganti "versi terbaru" dengan nomor versi tertentu jika diperlukan):

```prompt
Upgrade NocoBase pada aplikasi ini ke versi terbaru.

Periksa proyek dan berikan rencana upgrade terlebih dahulu tanpa mengedit berkas:
- Versi saat ini dan versi target
- Berkas template, dependensi, plugin, serta halaman hasil eject yang terdampak
- Migrasi basis data atau perubahan konfigurasi yang perlu saya tinjau

Setelah saya menyetujui rencana tersebut, terapkan upgrade di branch Git baru, pertahankan semua fitur bisnis dan tema yang ada, jalankan seluruh rangkaian pengujian, lalu laporkan hasilnya. Jangan lakukan deployment ke produksi dulu.
```

### Beralih ke Professional atau Enterprise

Anda dapat meningkatkan aplikasi Community yang sudah ada ke Professional atau Enterprise (atau dari Professional ke Enterprise) tanpa kehilangan kode bisnis maupun data. Masuk ke registry komersial melalui terminal terlebih dahulu (jangan pernah menempelkan kredensial ke dalam obrolan):

```bash
npm login --registry=https://pkg-v3.nocobase.com/ --scope=@nocobase
```

Lalu minta agen coding Anda:

```prompt
Tingkatkan aplikasi ini ke edisi Enterprise terbaru. Periksa akses registry komersial, kompatibilitas versi, dan perubahan yang diperlukan, lalu berikan rencananya terlebih dahulu tanpa mengedit berkas.
Setelah dikonfirmasi, terapkan peralihan di branch Git baru, pertahankan fitur bisnis dan data yang ada, serta jangan aktifkan Multi-app atau Multi-portal secara otomatis.
```

## Empat hal yang perlu Anda verifikasi sendiri

Biarkan agen coding menangani proses merge, sementara Anda memegang kendali atas empat hal berikut:

1. **Pilih alur kerja yang tepat**:
   - Merilis perubahan bisnis Anda sendiri: bangun dan deploy seperti biasa—lihat [Deployment produksi](deployment/overview.md).
   - Memperbarui satu plugin saja: minta agen coding memperbarui plugin tersebut—lihat [Plugin](../foundation/plugins.md).
   - Meng-upgrade NocoBase itu sendiri atau beralih edisi: ikuti halaman ini.
2. **Tinjau rencana upgrade**: Pastikan fitur bisnis, tema kustom, berkas hasil eject, dan migrasi basis data yang menunggu dieksekusi terlihat benar sebelum menyetujui pengeditan.
3. **Verifikasi di lingkungan uji**: Jangan hanya mengandalkan pengujian otomatis. Masuk menggunakan peran admin maupun peran biasa untuk memeriksa data yang sudah ada, operasi tulis, unggah/unduh berkas, dan izin utama sebelum melakukan merge dan deployment.
4. **Buat cadangan sebelum deployment**: Mengembalikan (rollback) kode tidak membatalkan migrasi basis data yang sudah dijalankan. Selalu cadangkan basis data, berkas unggahan, dan `config.yml` (termasuk `secrets.keys`) sebelum memperbarui produksi.

## Referensi upgrade manual

Jika Anda ingin melakukan upgrade tanpa agen coding atau ingin melihat perintah di balik layar, buka ringkasan di bawah ini atau baca panduan lengkap di [Pengembangan › Upgrade templat dan pemeriksaan kompatibilitas](../../develop/app/build.md#upgrade-templat-dan-pemeriksaan-kompatibilitas).

<details>
<summary>Langkah upgrade manual (klik untuk membuka)</summary>

1. **Periksa versi dasar dan versi target**: Baca `nocobase.templatePackage` dan `nocobase.defaultTemplateVersion` di `package.json`, lalu cek versi terbaru dengan `npm view <template-package>@latest version` (tambahkan `--@nocobase:registry=https://pkg-v3.nocobase.com/` untuk edisi komersial).
2. **Three-way merge di branch baru**: Buat branch Git khusus, bandingkan diff antara template dasar dan template target, lalu gabungkan perubahan upstream sambil mempertahankan kode bisnis, rute, menu, dan `config.yml` Anda. Hindari menaikkan semua paket `@nocobase/*` secara membabi buta sekaligus, dan jangan pernah mengedit migrasi yang sudah diterapkan.
3. **Pasang dependensi, cek unit hasil eject, dan dry-run migrasi**:
   ```bash
   pnpm install && pnpm dedupe
   pnpm nocobase skills sync
   pnpm nocobase plugin eject --status
   pnpm nocobase db apply --dry-run --json
   pnpm nocobase db repair --dry-run --json
   ```
4. **Verifikasi dan perbarui versi dasar**: Terapkan migrasi di staging, jalankan `pnpm check` hingga seluruhnya lolos, perbarui `nocobase.defaultTemplateVersion` di `package.json`, lalu deploy dengan alur produksi standar Anda.

</details>

## Dokumentasi terkait

- Membangun dan men-deploy rilis baru: [Ringkasan deployment produksi](deployment/overview.md)
- Mengaktifkan atau memperbarui plugin individual: [Plugin](../foundation/plugins.md)
- Memeriksa `config.yml` dan pengaturan runtime: [Konfigurasi aplikasi](configuration.md)
- Panduan upgrade lengkap untuk pengembang: [Pengembangan › Upgrade templat dan pemeriksaan kompatibilitas](../../develop/app/build.md#upgrade-templat-dan-pemeriksaan-kompatibilitas)
