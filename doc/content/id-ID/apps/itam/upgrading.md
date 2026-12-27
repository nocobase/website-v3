---
title: "Upgrade"
description: "Setelah mengkustomisasi NocoITAM, cara menggabungkan versi baru dan meng-upgrade fondasi NocoBase, serta file dan data mana yang harus dipertahankan saat upgrade."
---

Begitu Anda mengkustomisasi NocoITAM, kode Anda dan repositori resmi NocoITAM (selanjutnya disebut upstream) berkembang secara terpisah. Halaman ini menjelaskan cara menggabungkan (merge) versi upstream baru sambil mempertahankan perubahan Anda sendiri. Jika Anda hanya ingin men-deploy build baru, lihat [Deployment](../../core/deployment/choose-a-deployment-method.md).

**Versi dan tag**

Setiap versi NocoITAM diberi tag di repositori dalam format `v1.0.0-beta.N`; lihat [halaman tag di GitHub](https://github.com/nocobase/NocoITAM/tags). Gabungkan versi berdasarkan tag, bukan commit acak pada cabang `main`.

**Upgrade instalasi Docker**

Jika Anda menginstal NocoITAM dengan Docker dan belum mengubah kodenya, lihat [Upgrade](docker.md#upgrade) pada Deploy dengan Docker.

**Upgrade fondasi NocoBase**

Setiap versi NocoITAM dibangun di atas satu versi templat aplikasi NocoBase, yang tercatat di `nocobase.defaultTemplateVersion` dalam `package.json`. Versi ini terpisah dari nomor versi NocoITAM sendiri. Menggabungkan versi upstream baru akan turut meng-upgrade fondasi tersebut, dan itulah cara yang direkomendasikan.

Jika Anda sangat membutuhkan perbaikan dari NocoBase versi lebih baru sementara upstream belum meng-upgrade, Anda dapat meng-upgrade sendiri terlebih dahulu; lihat [Upgrade NocoBase Core](../../core/developing-apps/upgrade-nocobase-core.md). Saat menyerahkannya ke agen coding, cukup katakan "upgrade NocoBase". Nanti ketika Anda menggabungkan upstream:

- `package.json`, `pnpm-lock.yaml`, dan kode framework (`client/routing/`, `client/layouts/`, dan sebagainya) mungkin mengalami konflik. Pilih versi yang lebih tinggi di antara kedua sisi untuk versi dependensi dan `defaultTemplateVersion`, lalu buat ulang lockfile dengan `pnpm install`.
- Setelah upgrade, selain pemeriksaan biasa, pastikan Asset Steward, sinkronisasi MDM, persetujuan, dan notifikasi berfungsi, lalu jalankan `pnpm exec vitest run tests/server/authorization-assignment-safety.test.ts`.

**Menggabungkan versi upstream baru**

1. **Cadangkan data**: cadangkan basis data dan direktori `storage/`.
2. **Tambahkan repositori upstream** (cukup sekali):

   ```bash
   git remote add upstream https://github.com/nocobase/NocoITAM.git
   ```

3. **Gabungkan pada cabang baru**:

   ```bash
   git fetch upstream --tags
   git switch -c upgrade-nocoitam
   git merge v1.0.0-beta.N
   ```

4. **Selesaikan konflik**: untuk setiap file yang berkonflik, pahami apa yang diubah upstream dan apa yang Anda ubah, lalu pertahankan maksud keduanya; jangan sekadar menimpa satu sisi dengan sisi lainnya. Anda dapat menyerahkan langkah ini kepada agen coding sambil memberi tahu bagian mana saja yang telah Anda kustomisasi.
5. **Instal dependensi dan jalankan migrasi**:

   ```bash
   pnpm install
   pnpm nocobase db apply
   ```

6. **Periksa**: jalankan `pnpm typecheck` dan `pnpm test`, lalu mulai aplikasi dan pastikan proses masuk, halaman dan bidang yang Anda kustomisasi, serta fitur versi baru semuanya berjalan baik. Idealnya, jalankan sekali pada salinan basis data produksi Anda, bukan hanya pada basis data baru.
7. Setelah semuanya beres, gabungkan cabang tersebut kembali ke cabang utama Anda dan lakukan deployment seperti biasa.

Agar proses penggabungan di masa mendatang lebih mulus:

- Simpan kustomisasi di file baru bila memungkinkan, dan seminimal mungkin ubah file besar milik upstream.
- Catat alasannya di setiap tempat Anda melakukan perubahan, agar nanti lebih mudah menentukan cara menyelesaikan konflik.
- Jangan mengubah kode untuk penyesuaian yang dapat dilakukan lewat antarmuka; lihat [Kustomisasi](customization.md).

**Hal yang perlu diperhatikan terkait migrasi**

- **Jangan ubah migrasi upstream**: migrasi yang sudah digabungkan adalah catatan sejarah, dan mengubahnya akan menimbulkan ketidakcocokan checksum.
- **Berikan nama file tersendiri untuk migrasi Anda**: timestamp pada nama file harus berbeda dari milik upstream, dan namanya sebaiknya menunjukkan bahwa file tersebut Anda tambahkan, untuk menghindari bentrok nama.
- **Peringatan checksum**: sesekali upstream merevisi migrasi yang sudah dirilis. Jika muncul laporan ketidakcocokan checksum saat aplikasi mulai setelah upgrade, jalankan `pnpm nocobase db repair` di terminal.
- **Alur dibekukan per versi**: jika Anda menambahkan versi alur baru untuk perangkat, pesanan pembelian (PO), perbaikan, stock opname, atau penghapusan dan upstream juga menambahkannya, bandingkan kedua definisi secara manual saat melakukan penggabungan.
- **Versi baru alur persetujuan diaktifkan secara manual**: saat upstream memperbarui alur di `approvals/`, administrator perlu mengaktifkan versi barunya di **System settings › Approvals** setelah upgrade.
- **Bidang yang dihapus atau diganti namanya**: aplikasi tidak dapat mulai jika izin peran yang tersimpan merujuk pada bidang yang tidak ada, sehingga perubahan tersebut harus disertai migrasi yang memperbarui izin peran.

**Kustomisasi yang tersimpan di basis data**

Penyesuaian berikut tersimpan di dalam basis data. Semuanya tidak perlu digabungkan saat upgrade dan tetap dipertahankan sebagaimana adanya:

- Pengaturan bisnis: pengaturan umum, cakupan pemberi persetujuan, ambang batas pengingat, aturan penomoran, serta koneksi MDM dan aturan tinjauannya;
- Pengaturan tabel masing-masing pengguna, dan pengaturan tabel bawaan untuk semua orang;
- Peran dan izin, serta pengguna;
- **Business guidance**, sakelar agen, model, skills, dan instruksi yang diatur di halaman **Agents**, serta layanan model;
- Data referensi seperti bidang tambahan kategori dan perlengkapan onboarding;
- Skills yang diubah melalui antarmuka.

Skill bawaan yang telah Anda ubah tidak lagi diperbarui saat upgrade. Untuk memakai konten baru dari upstream, bandingkan di **System settings › AI › Skills** dengan `ai/skills/<name>/SKILL.md` di repositori lalu gabungkan secara manual.

**File yang harus dipertahankan saat upgrade**

File berikut tidak berada di dalam repositori; pertahankan sebagaimana adanya saat Anda meng-upgrade kode:

- **`config.yml`**: bagian `secrets.keys` di dalamnya mengenkripsi kunci model dan client secret MDM yang tersimpan. Jika kunci ini berubah, kredensial tersebut tidak dapat didekripsi dan harus dimasukkan ulang.
- **Variabel lingkungan**: seperti `SECRETS_KEYS`, koneksi basis data `DB_*`, serta `APP_BASE_PATH` dan `APP_PUBLIC_ORIGIN`.
- **Direktori `storage/`**: basis data SQLite bawaan `storage/itam.sqlite`, serta lampiran dan gambar model yang diunggah.

Paket deployment hasil build tidak menyertakan konfigurasi, basis data, maupun file unggahan, jadi pastikan Anda juga mempertahankannya saat men-deploy versi baru.
