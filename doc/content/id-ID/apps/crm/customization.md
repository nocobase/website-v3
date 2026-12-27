---
title: "Kustomisasi umum"
description: "Cara menambahkan halaman dan laporan ke NocoCRM, menyesuaikan persetujuan dan izin akses, mengubah skill serta instruksi Agen, dan bagian apa saja yang terpengaruh oleh setiap perubahan."
---

Halaman ini mencantumkan kustomisasi yang paling sering dilakukan beserta lokasi pengubahannya. Untuk mengubah field, opsi, atau tabel, lihat [Model data](data-model.md#changing-the-data-model). Banyak penyesuaian dapat dilakukan langsung di antarmuka tanpa menyentuh kode. Jika kode memang perlu diubah, serahkan kepada agen coding: agen akan mengikuti `AGENTS.md` di repositori untuk seluruh detail dan pemeriksaannya.

## Aturan sebelum mengubah kode

- **Semua teks melalui terjemahan**: setiap string pada antarmuka disimpan di `client/locales/crm/`. `index.ts` memuat bahasa Inggris dan Mandarin, sementara 10 bahasa lainnya masing-masing memiliki file sendiri; jika ada satu saja yang kurang, pemeriksaan tipe data akan gagal. Teks yang ditulis AI (nama tugas, nama tahap, judul rencana, panduan bisnis bawaan, dan sebagainya) berada di `server/locales/crm-ai/texts/`, satu file untuk setiap 12 bahasa, dan sebuah pengujian memeriksa kelengkapan setiap bahasa. Lihat [Lokalisasi](../../core/developing-apps/localization.md).
- **Endpoint bertanggung jawab atas keamanannya sendiri**: endpoint `/api` baru harus menjalankan pemeriksaan masuk akun dan izin aksesnya sendiri, dideklarasikan dalam dokumen API, serta menggunakan struktur galat bersama. Lihat [Rute HTTP dan API](../../core/developing-apps/apis-and-services.md) dan [Autentikasi, izin akses, dan cakupan data](../../core/developing-apps/authentication-and-permissions.md).
- **Pengujian disimpan di `tests/`**: uji setiap endpoint dalam kondisi sudah masuk, belum masuk, dan tanpa izin akses.

## Menambahkan halaman atau laporan

**Halaman**

1. Buat komponen halaman di `client/pages/` lalu ekspor sebagai default; lihat [Halaman, rute, dan navigasi](../../core/developing-apps/pages-routes-and-navigation.md). Jika halaman memiliki halaman turunan atau file pembantu sendiri, gunakan folder dengan `index.tsx`.
2. Deklarasikan rutenya di `client/routes.ts`: nama, path, `auth: 'required'`, `authz: page('<name>')`, `componentLoader` yang dimuat secara lazy, serta `navigation` untuk grup menu tujuannya. Halaman pengaturan dideklarasikan di `client/pages/settings/routes.ts`.
3. Jika halaman memerlukan data dari server, tambahkan endpoint di `server/routes/`, daftarkan di `server/routes/crm.ts`, dan tambahkan path-nya ke `server/routes/crm-paths.ts` agar tercakup pemeriksaan masuk akun. Letakkan logika bisnis pada layanan di `server/providers/crm/`, dan baca data melalui `CrmService` sebagai pengguna saat ini agar izin akses rekaman tetap berlaku.
4. **Izinkan peran penjualan melihat halaman**: halaman tanpa izin hanya terbuka bagi administrator. Tambahkan halaman ke `crmPages` di `server/providers/crm/resources.ts`, sehingga instalasi baru otomatis memberikan izinnya. Set izin akses pada sistem yang sudah ada tidak ditimpa ulang, jadi administrator perlu mencentangnya di **System settings › Roles & permissions**.

**Laporan**

Laporan yang ada dihitung di `server/providers/crm/reports.ts`, `statistics.ts`, dan `dashboard.ts`, dikembalikan melalui `/api/dashboard`, lalu digambar oleh `client/components/crm/dashboard-reports.tsx`. Untuk menambahkan laporan baru, tambahkan fungsi perhitungannya di sana, sertakan hasilnya dalam respons endpoint, tambahkan kartu grafik, dan tambahkan teksnya.

## Menyesuaikan persetujuan dan izin akses

**Yang dapat diubah melalui antarmuka**

| Hal yang diubah | Lokasi |
| --- | --- |
| Siapa yang dapat menyetujui | **System settings › Users**: berikan peran **Sales manager** kepada anggota; semua yang memilikinya adalah pemberi persetujuan |
| Field pada perusahaan dan kontak | **System settings › Custom fields**; lihat [Field kustom](custom-fields.md) |
| Peran masing-masing anggota | **System settings › Users** |
| Apa yang dapat dilakukan setiap peran | **System settings › Roles & permissions**: melihat, membuat, mengedit, dan menghapus setiap jenis rekaman beserta cakupan rekamannya; kapabilitas seperti menetapkan penanggung jawab, menyetujui, mengekspor, dan mengirim WhatsApp; serta izin akses halaman |
| Kapan persetujuan diperlukan | **System settings › AI › Skills**: ubah standar persetujuan pada kedua skill `opportunity-follow-up` dan `approval-review`, lalu pastikan keduanya tetap selaras. Opportunity follow-up memakainya untuk menentukan ketentuan mana yang butuh persetujuan, dan Approval review memakainya untuk menyusun rekomendasi |

Standar persetujuan berfungsi sebagai panduan bagi Agen, bukan aturan yang dipaksakan sistem: tidak ada kode yang mewajibkan persetujuan sebelum peluang dapat melaju ke tahap berikutnya.

**Yang memerlukan perubahan kode**

- **Langkah persetujuan dan pemberi persetujuan**: alurnya didefinisikan di `approvals/deal/` dan dijalankan oleh plugin Approvals. Setelah Anda mengubahnya, versi baru akan muncul sebagai kandidat yang diaktifkan administrator di **System settings › Approvals**; permintaan yang sedang berjalan diselesaikan dengan versi saat permintaan itu dimulai.
- **Status dan transisi persetujuan**: berada di `server/providers/crm/approvals.ts`, terhubung ke alurnya di `approval-flow.ts`.
- **Topik persetujuan**: ubah opsi topik di `schema.ts`, teks di `client/locales/crm/`, serta nama topik (`topicNames`) untuk setiap bahasa di `server/locales/crm-ai/texts/`.
- **Set izin akses penjualan bawaan**: didefinisikan di `crmPermissionSet` pada `resources.ts`. Seed menulisnya sekali saat instalasi pertama, dan pengaktifan berikutnya tidak pernah menimpanya ulang. Objek atau tindakan yang Anda tambahkan akan muncul di halaman pengaturan peran begitu didaftarkan di `resources.ts`.
- **Setelah mengubah izin akses, jalankan** `pnpm exec vitest run tests/logic/authorization-assignment-safety.test.ts`. Jangan memberikan izin akses bisnis kepada semua pengguna yang masuk, dan jangan memperluas cakupan peran anggota bawaan.

Untuk informasi selengkapnya, lihat [Peran dan izin akses](roles-and-permissions.md) dan [Persetujuan](approvals.md).

## Mengubah skill dan instruksi Agen

NocoCRM memiliki tujuh Agen: Sales Expert untuk percakapan, serta enam Agen latar belakang: Lead follow-up, Opportunity follow-up, Approval review, Task preparation, Company signals, dan Form capture. Semuanya berjalan di atas plugin Agents.

**Yang dapat diubah melalui antarmuka**

| Hal yang diubah | Lokasi |
| --- | --- |
| Isi skill metode | **System settings › AI › Skills**; perubahan langsung berlaku |
| Model, skill, dan instruksi Agen latar belakang | **AI › Agents**: buka Agen terkait lalu ubah di **Settings** |
| Kapan Agen latar belakang berjalan otomatis | Sakelar masing-masing Agen di **AI › Agents** |
| Profil perusahaan, harga produk, ritme tindak lanjut | **System settings › AI › Business guidance**; semua percakapan dan eksekusi latar belakang mengikutinya, kecuali Company signals |
| Bahasa kerja AI | **System settings › Business settings** |
| Model yang dapat dipakai dalam percakapan | **Available models** pada Sales Expert di **AI › Agents** |
| Layanan model | **System settings › AI › Model services** |

Skill bawaan yang pernah Anda ubah tidak akan lagi diperbarui saat NocoCRM di-upgrade. Skill yang tidak Anda ubah akan diperbarui ke konten terbaru ketika versi baru mulai berjalan.

**Yang memerlukan perubahan kode**

- **Konten awal skill bawaan**: berada di `ai/skills/<name>/SKILL.md`, seluruhnya ada enam. Untuk menambahkan skill baru, buat folder, tambahkan namanya ke `METHOD_SKILLS` di `server/providers/crm-agents/skill.ts`, lalu tulis kode yang membacanya.
- **Prompt sistem Sales Expert**: disusun di dalam kode dan tidak dapat diedit lewat antarmuka. Instruksi dasarnya berada di `crm-agents/preset.ts`, aturan percakapan di `rules.ts`, serta metode untuk kueri dan pengusulan rencana perubahan di `skill.ts`.
- **Cara kerja Agen latar belakang**: aturan bersamanya berada di `crm-agents/background.ts`. Prompt masing-masing Agen berada di `server/providers/crm/`: `lead-evaluation.ts`, `opportunity-evaluation.ts`, `approval-review.ts`, `task-preparation.ts`, `company-signals.ts`, dan `form-capture.ts`. Bagian khusus formulir prospek baru dan peluang baru berada di `lead-capture.ts` dan `opportunity-capture.ts`.

Apa pun yang Anda ubah, Agen hanya menulis data melalui rencana perubahan yang dijalankan setelah dikonfirmasi manusia, dan Agen hanya melihat data yang sama dengan pengguna saat ini.

Untuk informasi selengkapnya, lihat [Agen](agents.md).
