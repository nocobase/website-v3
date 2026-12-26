---
title: "Upgrade"
description: "Setelah mengustomisasi NocoSupport, cara menggabungkan versi barunya dan meng-upgrade platform NocoBase, serta file dan data mana saja yang harus dipertahankan saat upgrade."
---

Setelah Anda mengustomisasi NocoSupport, kode Anda dan repositori resmi NocoSupport (selanjutnya disebut upstream) berkembang secara terpisah. Halaman ini menjelaskan cara menggabungkan versi baru dari upstream sambil mempertahankan perubahan Anda sendiri. Jika hanya ingin melakukan deployment hasil build baru, lihat [Deployment](../../core/deployment/choose-a-deployment-method.md).

**Upgrade instalasi Docker**

Jika Anda memasang NocoSupport menggunakan Docker dan tidak mengubah kodenya, lihat [Upgrade](docker.md#upgrade) pada panduan Deploy dengan Docker.

**Versi dan tag**

Setiap versi NocoSupport diberi tag di repositori dalam format `v1.0.0-beta.N`; Anda dapat melihatnya di [halaman tag GitHub](https://github.com/nocobase/NocoSupport/tags). Kami menyarankan menggabungkan versi berdasarkan tag, bukan commit acak di cabang `main`.

**Upgrade platform NocoBase**

Setiap versi NocoSupport dibangun di atas versi templat aplikasi NocoBase tertentu yang tercatat pada `nocobase.defaultTemplateVersion` di `package.json`, terpisah dari nomor versi NocoSupport sendiri. Saat Anda menggabungkan versi upstream baru, platform akan ikut di-upgrade; inilah cara yang disarankan.

Jika Anda sangat membutuhkan perbaikan pada versi NocoBase yang lebih baru sementara upstream belum melakukan upgrade, Anda dapat meng-upgrade sendiri terlebih dahulu; lihat [Upgrade NocoBase Core](../../core/developing-apps/upgrade-nocobase-core.md). Saat menyerahkannya ke agen coding, cukup katakan "upgrade NocoBase". Nantinya saat Anda menggabungkan upstream:

- `package.json`, `pnpm-lock.yaml`, dan kode framework (`client/routing/`, `client/layouts/`, dan sebagainya) mungkin mengalami konflik. Untuk versi dependensi dan `defaultTemplateVersion`, ambil versi yang lebih tinggi dari kedua sisi, lalu buat ulang lock file dengan `pnpm install`.
- Setelah upgrade, selain pemeriksaan rutin, pastikan pengiriman dan penerimaan email, saluran chat, Agen, perhitungan SLA, serta notifikasi berjalan dengan baik, lalu jalankan `pnpm exec vitest run tests/server/authorization-assignment-safety.test.ts`.

**Menggabungkan versi upstream baru**

1. **Cadangkan data**: cadangkan basis data dan folder `storage/`.
2. **Tambahkan repositori upstream** (cukup sekali):

   ```bash
   git remote add upstream https://github.com/nocobase/NocoSupport.git
   ```

3. **Gabungkan di cabang baru**:

   ```bash
   git fetch upstream --tags
   git switch -c upgrade-nocosupport
   git merge v1.0.0-beta.N
   ```

4. **Selesaikan konflik**: untuk setiap file yang berkonflik, pahami perubahan dari upstream dan perubahan Anda, lalu pertahankan maksud kedua sisi; jangan sekadar menimpa satu sisi dengan sisi lainnya. Anda dapat menyerahkan langkah ini kepada agen coding dan memberi tahu di bagian mana kustomisasi Anda melakukan perubahan.
5. **Pasang dependensi dan jalankan migrasi**:

   ```bash
   pnpm install
   pnpm nocobase db apply
   ```

6. **Periksa**: jalankan `pnpm typecheck` dan `pnpm test`, lalu nyalakan aplikasi dan pastikan proses masuk, halaman dan field yang Anda kustomisasi, serta fitur versi baru berjalan dengan baik. Idealnya, jalankan sekali pada salinan basis data produksi Anda, bukan hanya pada basis data baru.
7. Setelah semuanya beres, gabungkan cabang tersebut kembali ke cabang utama Anda dan lakukan deployment seperti biasa.

Agar penggabungan di masa mendatang lebih mudah:

- Tempatkan kustomisasi di file baru sebisa mungkin, dan seminimal mungkin mengubah file berukuran besar milik upstream.
- Jelaskan alasannya di setiap bagian yang Anda ubah, sehingga nantinya Anda dapat menentukan cara menyelesaikan konflik.
- Jangan mengubah kode untuk penyesuaian yang bisa dilakukan melalui antarmuka; lihat [Kustomisasi](customization.md).

**Hal yang perlu diperhatikan pada migrasi**

- **Jangan mengubah migrasi milik upstream**: migrasi yang sudah digabung adalah riwayat, dan mengubahnya akan menyebabkan ketidakcocokan checksum.
- **Berikan nama tersendiri untuk migrasi Anda**: timestamp pada nama file harus berbeda dari upstream, dan namanya sebaiknya menunjukkan bahwa Anda yang menambahkannya, untuk menghindari bentrokan nama.
- **Peringatan checksum**: sesekali upstream merevisi migrasi yang sudah dirilis. Jika setelah upgrade aplikasi melaporkan ketidakcocokan checksum saat dinyalakan, jalankan `pnpm nocobase db repair` di terminal.
- **Field yang dihapus atau diganti namanya**: jika izin peran yang tersimpan merujuk ke field yang sudah tidak ada, aplikasi tidak dapat dijalankan, sehingga perubahan seperti ini harus disertai migrasi yang memperbarui izin tersebut.

- **Persetujuan dari v1.0.0-beta.96 atau lebih lama**: persetujuan kini berjalan di atas plugin approvals NocoBase. Upgrade akan menghapus rekaman persetujuan lama dan tidak mengonversinya, jadi cadangkan basis data dan ekspor rekaman yang perlu Anda simpan terlebih dahulu.

**Kustomisasi yang tersimpan di basis data**

Penyesuaian berikut tersimpan di dalam basis data. Semuanya tidak perlu digabungkan saat upgrade dan tetap dipertahankan sebagaimana adanya:

- Katalog layanan, tag, aturan penugasan, dan aturan Ticket push;
- Aturan tiket, seperti jangka waktu pembukaan kembali;
- Nama, logo, dan pengaturan lainnya di Appearance;
- Koneksi dan pengaturan setiap saluran, termasuk konfirmasi penerimaan yang Anda ubah;
- Peran dan izin akses, serta pengguna;
- Pengaturan di halaman Agent: sakelar, model, bahasa kerja, latar belakang, dan level setiap kapabilitas, ditambah layanan model;
- Skill yang diubah melalui antarmuka.

Skill bawaan yang Anda ubah tidak lagi diperbarui saat upgrade. Untuk menggunakan konten terbaru dari upstream, bandingkan isinya di **System settings › AI › Skills** dengan `ai/skills/<name>/SKILL.md` di repositori lalu gabungkan secara manual. Teks konfirmasi penerimaan yang tidak Anda ubah akan diperbarui ke teks versi terbaru.

**File yang harus dipertahankan saat upgrade**

Saat Anda meng-upgrade kode, hal-hal berikut tidak berada di dalam repositori dan harus dipertahankan apa adanya:

- **`config.yml`**: `secrets.keys` di dalamnya mengenkripsi kunci model, kata sandi kotak surat, dan kredensial platform yang tersimpan. Jika kunci ini berubah, kredensial tersebut tidak dapat didekripsi dan harus dimasukkan ulang.
- **Variabel lingkungan**: seperti `SECRETS_KEYS`, koneksi basis data `DB_*`, serta `APP_BASE_PATH` dan `APP_PUBLIC_ORIGIN`.
- **Folder `storage/`**: basis data SQLite bawaan `storage/database.sqlite`, serta lampiran yang diunggah.

Paket deployment hasil build tidak menyertakan konfigurasi, basis data, maupun file unggahan, jadi pastikan semuanya juga tetap dipertahankan saat Anda melakukan deployment versi baru.
