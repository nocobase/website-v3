---
title: "Pengaturan bisnis"
description: "Pengaturan bisnis NocoCRM untuk administrator: mata uang, zona waktu, bahasa kerja AI, pengembalian prospek ke pool, serta batas hari untuk pengingat dan rekaman yang mandek."
---

Administrator mengatur aturan bisnis tingkat perusahaan NocoCRM di **System settings › Business settings**, melalui dua tab: **Defaults** dan **Time limits**. Tombol ikon roda gigi di kanan atas membuka System settings.

<span id="defaults"></span>
## Pengaturan bawaan

![Tab Defaults pada halaman Business settings](https://static-docs.nocobase.com/v3/apps/crm/settings.webp)

| Pengaturan | Fungsi |
| --- | --- |
| **Currency** | Mata uang bawaan untuk peluang baru. |
| **Business timezone** | Zona waktu untuk tenggat waktu, tugas terlambat, dan pemeriksaan harian. |
| **AI working language** | Bahasa yang digunakan Agen saat bekerja secara mandiri, mencakup 12 bahasa yang didukung antarmuka. Lihat [Bahasa kerja AI](agents.md#ai-working-language). |
| **Stalled leads return to the lead pool** | Memeriksa sekali sehari dan mengembalikan prospek yang mandek ke pool, dengan memberi tahu penanggung jawabnya sehari sebelumnya. Nonaktif secara bawaan. Lihat [Pool prospek](leads.md#the-lead-pool). |

Mata uang dan zona waktu awal mengikuti bahasa bawaan sistem: dolar AS dan Waktu Bagian Timur AS (US Eastern Time) untuk bahasa Inggris.

<span id="time-limits"></span>
## Batas waktu

| Pengaturan | Bawaan | Digunakan untuk |
| --- | --- | --- |
| **Task reminder (minutes before)** | 30 | Pengingat untuk tugas yang memiliki waktu tertentu |
| **Opportunity close reminder (days before)** | 7 | **Closing soon** pada Overview, dan pemeriksaan harian |
| **New lead uncontacted after (days)** | 2 | Prospek baru yang terdeteksi pemeriksaan harian belum dihubungi tepat waktu |
| **Lead and opportunity stall threshold (days)** | 7 | **Stalled leads** dan **Stalled opportunities**, pengembalian prospek ke pool, serta pemeriksaan harian |
| **Company inactivity threshold (days)** | 14 | **Quiet companies** pada Overview |
| **Nurture review after (days)** | 90 | Waktu peninjauan ulang prospek yang sedang dipelihara jika pelanggan tidak menyebutkan waktu tertentu |

[Panduan bisnis](agents.md#business-guidance) bawaan menggunakan jumlah hari yang sama.

## Lokasi pengaturan lainnya

| Hal yang ingin Anda atur | Lokasi di System settings |
| --- | --- |
| Field tambahan pada perusahaan dan kontak | **Custom fields**; lihat [Field kustom](custom-fields.md) |
| Anggota, peran, dan izin akses | **Users** dan **Roles & permissions**; lihat [Peran dan izin akses](roles-and-permissions.md) |
| Layanan model, skill, panduan bisnis, dan penggunaan | **AI**; lihat [Mengelola Agen](agents.md) |
| Saluran notifikasi, templat, dan log pengiriman | **Notifications**; lihat [Kotak masuk](inbox.md#inbox) |
| Penyedia email dan status sinkronisasi | **Mailboxes**; lihat [Email](mail.md) |
| Nomor WhatsApp | **WhatsApp**; lihat [WhatsApp](whatsapp.md#connect-a-number) |
| Menonaktifkan persetujuan atau membuka permintaan yang tertahan | **Approvals**; lihat [Persetujuan](approvals.md#who-can-approve) |
| Tema dan tampilan antarmuka | **Appearance** |
