---
title: "Kustomisasi"
description: "Sesuaikan NocoITAM dengan bisnis Anda: apa yang dapat diubah langsung melalui antarmuka, dan bagian kode mana yang perlu disentuh saat mengubah halaman, izin, alur, serta agen."
---

Banyak penyesuaian dapat dilakukan langsung melalui antarmuka tanpa mengubah kode. Jika kode memang perlu diubah, kami menyarankan menyerahkannya kepada agen coding, yang akan menyelesaikan detail dan pemeriksaannya dengan mengikuti `AGENTS.md` di repositori. Untuk mengubah bidang atau menambah tabel, lihat [Model data](data-model.md#change-the-data-model).

**Yang dapat Anda ubah di antarmuka**

| Yang ingin diubah | Lokasi |
| --- | --- |
| Beberapa informasi tambahan untuk satu jenis aset | **Reference data › Categories**: edit **Extended fields** milik kategori tersebut |
| Perlengkapan standar bagi karyawan baru | **Reference data › Departments**: **Onboarding kits** untuk setiap departemen dan jabatan |
| Format nomor, hari pengingat, mata uang, dan zona waktu | **System settings › Business settings**; lihat [Pengaturan bisnis](settings.md) |
| Siapa yang dapat menyetujui pesanan pembelian (PO) dan penghapusan | **System settings › Business settings › General**; lihat [Siapa yang dapat menyetujui](settings.md#who-may-approve) |
| Koneksi MDM dan aturan tinjauan | **System settings › Business settings › MDM**; lihat [Menghubungkan Intune dan Jamf](device-sync.md) |
| Peran setiap orang dan hak akses tiap peran | **System settings › Users** dan **System settings › Roles & permissions**; lihat [Peran dan izin](roles-and-permissions.md) |
| Aturan perusahaan, perlengkapan standar, anggaran, dan siklus penggantian | **System settings › AI › Business guidance**, yang diikuti oleh semua agen |
| Cara kerja AI | **System settings › AI › Skills**, serta skills dan instruksi tiap agen di halamannya pada **Agents**; perubahan berlaku seketika |
| Kapan agen latar belakang berjalan otomatis, dan formulir mana yang menyediakan AI organise | Sakelar di **Agents** |
| Model yang digunakan | Halaman masing-masing agen di **Agents**; bawaannya menggunakan model chat default sistem dari **System settings › AI › Model services** |
| Bahasa tulisan AI | **AI working language** di **System settings › Business settings › General** |
| Kolom, urutan, dan filter bawaan saat daftar dibuka | **Table settings** di daftar; lihat [Pengaturan tabel](devices.md#table-settings) |

Skill bawaan yang telah Anda ubah tidak lagi diperbarui saat upgrade; skill yang tidak diubah akan diperbarui ke konten baru ketika versi baru mulai berjalan.

**Aturan sebelum mengubah kode**

- **Teks melewati sistem terjemahan**: setiap teks antarmuka berada di `client/locales/`, satu file untuk masing-masing dari 12 bahasa. Lihat [Lokalisasi](../../core/developing-apps/localization.md).
- **API menangani keamanannya sendiri**: setiap API `/api` baru harus melakukan pemeriksaan masuk dan izinnya sendiri, dideklarasikan dalam dokumen API, dan menggunakan struktur galat standar. Logika bisnis diletakkan pada layanan di `server/providers/itam/`. Lihat [Rute HTTP dan API](../../core/developing-apps/apis-and-services.md) serta [Autentikasi, izin, dan cakupan data](../../core/developing-apps/authentication-and-permissions.md).
- **Pengujian berada di `tests/`**: uji API dalam kondisi sudah masuk, belum masuk, dan tanpa izin.

**Menambahkan halaman**

1. Buat komponen halaman di `client/pages/itam/` dan ekspor sebagai default; lihat [Halaman, rute, dan navigasi](../../core/developing-apps/pages-routes-and-navigation.md).
2. Deklarasikan rute beserta posisinya di menu pada `client/routes.ts`. Halaman yang memiliki item menu otomatis menjadi izin akses halaman, yang diidentifikasi dengan nama rutenya.
3. Jika halaman memerlukan data dari server, tambahkan API di `server/routes/itam/` dan letakkan logika bisnisnya di dalam layanan.
4. Izinkan peran TI melihat halaman tersebut: izin peran pada sistem yang sudah berjalan tidak ditulis ulang, jadi tambahkan halaman ke `ADDED_PAGES` di `server/providers/itam/reconcile-grants.ts` agar otomatis ditambahkan saat mulai, atau minta administrator mencentangnya di **System settings › Roles & permissions**.

**Menyesuaikan izin dan alur**

- **Operasi bisnis baru**: tambahkan ke `actions` tabel tersebut di `server/providers/itam/collections.ts`, lalu tambahkan teks judul izinnya. Halaman pengaturan peran menampilkan daftar operasi yang dapat diberikan dari sini.
- **Status dan transisi**: didefinisikan di `server/lifecycles/`. Catatan yang sudah ada merujuk pada versi 1 definisi; untuk mengubah status, transisi, atau syaratnya, tambahkan versi baru alih-alih mengubah versi 1.
- **Alur persetujuan**: persetujuan pesanan pembelian (PO) dan penghapusan berjalan di atas plugin Approvals, dengan alur yang didefinisikan di `approvals/purchase-order` dan `approvals/disposal`. Key alur dan nama fungsi yang digunakannya disimpan bersama setiap persetujuan, jadi jangan ganti namanya. Administrator harus mengaktifkan versi baru suatu alur di **System settings › Approvals**.
- **Izin bawaan kedua peran bisnis**: data awal (seed) menuliskannya sekali saat instalasi pertama, dan eksekusi selanjutnya tidak menuliskannya ulang. Setelah mengubah izin, jalankan `pnpm exec vitest run tests/server/authorization-assignment-safety.test.ts`. Jangan berikan izin bisnis kepada setiap pengguna yang masuk, dan jangan memperluas peran bawaan Member.

**Mengubah agen**

| Yang ingin diubah | Lokasi |
| --- | --- |
| Isi awal skills bawaan | `ai/skills/<name>/SKILL.md`. Saat Anda mengubah skill yang sudah dirilis, tambahkan hash versi sebelumnya ke `server/providers/itam-agents/shipped-skills.ts`, agar skill terpasang yang belum diubah pengguna otomatis diperbarui |
| Instruksi dan alat Asset Steward | `server/providers/itam-agents/`: instruksi dasar di `preset.ts`, metode kerja di `skill.ts`, alat di `assistant.ts`, kueri di `reads.ts` |
| Instruksi bawaan agen latar belakang (dapat ditulis ulang di halaman tiap agen) | Aturan bersama di `server/providers/itam-agents/work-agents.ts`; Approval assistant di `server/providers/itam/approval-review.ts`, MDM difference follow-up di `device-sync-followup.ts` |
| AI organise, diagnosis, dan pembacaan dokumen | `server/providers/itam/ai-reading.ts` |
| Operasi yang dapat dimuat dalam sebuah rencana | `server/providers/itam/ai-writes.ts` dan `server/routes/itam/ai-records.ts` |

**Approval assistant** dan **MDM difference follow-up** masing-masing memiliki kumpulan kasus evaluasi (`server/providers/itam/evals/`). Sebelum Anda mengubah skill atau instruksi, atau mengganti model, panggil `POST /api/itam/ai/evals/approval-review` atau `POST /api/itam/ai/evals/device-sync` menggunakan akun yang memiliki izin pengaturan bisnis. Endpoint ini menjalankan setiap kasus dengan model chat default saat ini dan mengembalikan jumlah kasus yang lulus beserta masalah pada tiap kasus.

Bagaimanapun Anda mengubahnya, setiap perubahan data oleh agen selalu melalui rencana atau saran dan hanya dijalankan setelah dikonfirmasi manusia; agen juga hanya melihat data yang persis sama dengan yang dilihat pengguna saat ini. Untuk selengkapnya, lihat [Agen](agents.md).
