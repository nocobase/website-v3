---
title: "Model data"
description: "Tabel data utama NocoSupport: pelanggan dan layanan, tiket dan linimasa, tugas dan persetujuan, saluran, Agen dan pengetahuan, serta hubungan di antara semuanya."
---

Seluruh tabel data NocoSupport berada di basis data utama aplikasi, dibuat oleh migrasi di `database/main/migrations/`. Tabel-tabel utama tercantum di bawah ini berdasarkan area. Anda dapat menelusuri setiap field dalam mode baca-saja di **System settings › Database**, atau melihat definisi yang dihasilkan di `database/main/collections/`.

## Pelanggan dan layanan

| Tabel | Isi |
| --- | --- |
| `companies` | Perusahaan pelanggan |
| `contacts` | Kontak, masing-masing milik satu perusahaan; kontak dengan akses portal terhubung ke akun masuk |
| `services` | Katalog layanan: jam kerja, target untuk setiap prioritas, dan ambang batas berisiko |
| `companyServices` | Layanan yang dibeli perusahaan, beserta tanggal mulai dan tanggal berakhirnya |

## Tiket

| Tabel | Isi |
| --- | --- |
| `tickets` | Tiket: nomor, judul, perusahaan, kontak, saluran, prioritas, penanggung jawab, layanan, serta target dan tenggat SLA yang tersimpan |
| `ticketEntries` | Linimasa tiket: pesan pelanggan, balasan, catatan internal, dan aktivitas |
| `ticketSubstatuses` | Lima status tiket |
| `tags`, `ticketTags` | Tag, serta tiket mana yang memiliki tag apa |
| `ticketParticipants` | Peserta tiket |
| `ticketNextResponses` | Target dan hasil dari setiap putaran respons berikutnya |
| `assignmentRules` | Aturan penugasan |

Tiket dan linimasa selalu ditulis melalui layanan aplikasi, dan setiap entri linimasa mencatat siapa yang menulisnya; jangan mengubah tabel-tabel ini secara langsung melewati layanan.

## Tugas dan persetujuan

| Tabel | Isi |
| --- | --- |
| `tasks`, `taskEntries` | Tugas, beserta komentar dan aktivitasnya |
| `ticketTaskLinks` | Tautan antara tugas dan tiket |
| `issueLinks` | Issue eksternal yang diikuti oleh tugas, beserta konten yang terakhir dibaca |
| `approvalFlowDocuments`, `approvalFlowTasks`, `approvalFlowEvents` | Persetujuan, siapa yang harus memutuskannya, dan apa yang terjadi padanya. Tabel ini milik plugin approvals |

## Saluran

| Tabel | Isi |
| --- | --- |
| `supportMailboxes`, `supportMailThreads`, `supportMailMessages` | Kotak surat dukungan, utas email, dan setiap email |
| `supportFormRequests` | Permintaan formulir web |
| `supportApiClients`, `supportWebhookDeliveries` | Akses API dan rekaman pengiriman webhook |
| `support<Platform>Connections` | Pengaturan NocoSupport sendiri pada setiap koneksi platform, seperti `supportGithubConnections` |
| `messaging*` | Grup platform chat, obrolan, pesan, dan balasan yang menunggu dikirim |
| `supportImPeople`, `supportImChatContacts` | Pemetaan orang di obrolan dengan kontak pelanggan |
| `channelNotificationRules` | Aturan Ticket push |

## Agen dan pengetahuan

| Tabel | Isi |
| --- | --- |
| `supportAgentRuns` | Setiap eksekusi Agen: kapabilitas, cara pemicuannya, status, versi skill yang digunakan, dan siapa yang mengaktifkan pengaturannya |
| `supportAgentSuggestions` | Hasil yang dibuat Agen dan keputusan tim Anda, seperti digunakan, diubah, atau ditolak |
| `supportAgentGroups` | Grup tiket serupa |
| `supportKnowledgeGaps` | Celah pengetahuan |
| `supportKnowledgeSources`, `supportKnowledgePages` | Sumber dokumen eksternal dan halaman yang dibaca |
| `supportInsights` | Wawasan mingguan |
| `supportTranslations`, `supportTextTranslations` | Terjemahan pesan dan konten |
| `supportEvalRuns`, `supportEvalJobs` | Rekaman evaluasi dan evaluasi yang dijalankan dari halaman |
| `supportSettings` | Pengaturan NocoSupport, seperti sakelar dan level Agen |

Artikel basis pengetahuan sendiri disimpan di tabel milik plugin knowledge, sedangkan layanan model dan skill disimpan di tabel milik plugin Agents.

## Data demo

`supportDemoRecords` dan `supportDemoState` mencatat rekaman mana saja yang dibuat oleh data demo, sehingga mode demo dapat menghapus tepat rekaman-rekaman tersebut saat diatur ulang.
