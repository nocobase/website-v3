---
title: Apa itu NocoBase
metaDescription: "NocoBase adalah fondasi open source untuk membangun perangkat lunak bisnis bersama AI, dilengkapi 30+ kapabilitas kelas enterprise bawaan—mulai dari autentikasi, izin, manajemen organisasi, hingga persetujuan—agar agen coding dapat merilis lebih cepat dan lebih andal."
---

NocoBase adalah fondasi open source untuk membangun perangkat lunak bisnis bersama AI. Dengan 30+ kapabilitas kelas enterprise bawaan—termasuk autentikasi, izin, manajemen organisasi, dan persetujuan—agen coding dapat langsung fokus pada kode bisnis Anda, sehingga rilis berlangsung lebih cepat dan lebih andal.

![Agen coding membuat tabel dan halaman pada proyek di sebelah kiri; dasbor penjualan yang dibangunnya berjalan di NocoBase di sebelah kanan](https://static-docs.nocobase.com/v3/manual/start/agent-builds-app.webp)

## Mengapa memulai dari NocoBase

AI mampu menulis kode dengan cepat, tetapi perangkat lunak bisnis yang andal tidak seharusnya dibangun ulang dari nol setiap kali.

- **Kapabilitas teruji yang siap pakai**: Modul berisiko tinggi seperti autentikasi, izin terperinci, struktur organisasi, persetujuan, berkas, notifikasi, dan log audit sudah tersedia lengkap dengan antarmuka pengelolaannya. AI tidak perlu membuatnya ulang di setiap proyek, dan admin dapat menyesuaikan aturan tanpa menyentuh kode.
- **Standar konsisten yang mencegah penyimpangan**: Setiap proyek memiliki struktur direktori standar, kontrak API yang jelas, serta Skills, sehingga arsitektur tetap selaras di antara pengembang, alat coding, dan model yang berbeda.
- **Kepemilikan penuh dan ruang untuk berkembang**: Kode bisnis tetap berada di repositori Anda tanpa ketergantungan pada alat coding, model, maupun basis data tertentu. Fitur standar dapat dikustomisasi secara lokal per halaman atau API (`eject`), aplikasi berjalan independen setelah deployment, dan fondasi yang sama dapat ditingkatkan ke multi-portal, multi-app, multi-tenant, serta ketersediaan tinggi.

## Kapabilitas inti

Setiap aplikasi NocoBase dilengkapi modul enterprise berikut yang siap digunakan kembali atau diaktifkan sesuai kebutuhan:

| Area | Kapabilitas |
| --- | --- |
| **Identitas & akses** | [Pengguna](foundation/users.md), [struktur organisasi](foundation/organization.md), [peran & izin](foundation/roles-and-permissions.md) (akses halaman, aksi, tingkat baris, dan kolom), [autentikasi](foundation/authentication.md) (SSO, LDAP, 2FA, passkey), [API key](foundation/api-keys.md), [log audit](foundation/audit-logs.md) |
| **Alur kerja & kolaborasi** | [Persetujuan](foundation/approvals/overview.md), [siklus hidup data](foundation/lifecycles.md), [notifikasi](foundation/notifications.md), [email](foundation/mail.md), [tugas terjadwal](foundation/schedules.md) |
| **Data & berkas** | [Basis data](foundation/database.md) (8 basis data, koneksi eksternal, migrasi berversi, penjelajah baca-saja), [penyimpanan berkas](foundation/file-storage.md) (lokal dan S3/OSS, pratinjau browser), [cetak templat](foundation/template-print.md) |
| **AI** | [Agen bisnis](foundation/business-agents.md) (mewarisi izin pengguna dan dilengkapi persetujuan manusia), [model](foundation/models.md), [runtime](foundation/runtimes.md), [skills](foundation/skills.md), [basis pengetahuan](foundation/knowledge.md), [penggunaan](foundation/usage.md), [CLI aplikasi & MCP](foundation/cli-and-mcp.md) |
| **Antarmuka & ekstensi** | [Komponen UI](foundation/ui-components.md), [halaman & menu](foundation/pages-and-menus.md), [tampilan](foundation/appearance.md), [plugin](foundation/plugins.md), dan `eject` kode sumber secara terperinci |
| **Operasional & platform** | [Konfigurasi](operations/configuration.md), [deployment produksi](operations/deployment/overview.md), [upgrade](operations/upgrade.md), [klaster](operations/cluster/overview.md), [multi-portal / multi-app / multi-tenant](platform/overview.md) |

## Langkah selanjutnya

- Buat proyek dan jalankan secara lokal: [Membuat dan menjalankan aplikasi](start/create-and-start.md)
- Bangun dan verifikasi fitur bisnis pertama Anda bersama Coding Agent: [Bangun fitur bisnis pertama Anda](start/first-feature.md)
- Pelajari struktur proyek, API framework, dan pengembangan plugin: [Pengembangan › Ringkasan pengembang](../develop/index.md)
- Koordinasikan kolaborasi tim dan beberapa Coding Agent dalam satu ruang kerja: [Apa itu Studio](../studio/index.md)
