---
title: Tujuan penerbitan
description: Hubungkan repositori kode sumber situs web dan CMS blog, tentukan ke mana perubahan dan artikel dari agen diterbitkan, dan tetapkan tujuan per panduan kerja.
---

Tujuan penerbitan menentukan ke mana hasil yang disetujui dikirim: perubahan situs web diajukan ke repositori kode sebagai PR, dan artikel ditulis ke CMS atau ke file di repositori. Agen hanya dapat menulis ke tujuan yang Anda hubungkan, dan hanya setelah disetujui.

## Repositori kode

Buka **Kode sumber situs web (repositori Git)** di **Pengaturan › Sumber data**, lalu masukkan repositori GitHub yang memuat kode sumber situs web Anda dan alamat yang dilayaninya. Agen hanya membuka PR di repositori ini dan tidak pernah mengirim ke repositori upstream.

Satu proyek dapat menghubungkan beberapa repositori, misalnya satu untuk situs web dan satu untuk dokumentasi. Setiap alamat hanya milik satu repositori. Agar agen hanya mengubah sebagian konten, batasi direktorinya.

[Lingkungan eksekusi](agents.md#runtimes) yang mengerjakan tugas harus sudah masuk ke akun GitHub yang dapat menulis ke repositori.

<span id="blog-cms"></span>
## CMS blog

Buka **CMS blog**, klik **Tujuan penerbitan baru**, dan pilih jenisnya:

| Jenis | Cocok untuk | Artikel baru |
| --- | --- | --- |
| **API artikel** | CMS apa pun yang menyediakan API artikel [seperti dijelaskan di sini](https://github.com/nocobase/NocoReach/blob/main/docs/ARTICLE-API.md) | Disimpan sebagai draf |
| **File Git** | Artikel yang disimpan sebagai file Markdown di repositori | Di-commit ke repositori |

Masukkan nama, alamat, dan kunci. Pemetaan kolom diatur di **Pengaturan lanjutan** (JSON). Setelah menyimpan, klik **Periksa lagi** untuk memastikan tujuan dapat dibaca dan ditulis.

Buat kunci terpisah untuk NocoReach yang hanya dapat membaca dan menulis artikel; jangan gunakan kunci administrator.

Sebelum menerbitkan, NocoReach memeriksa apakah orang lain mengubah artikel di tujuan, dan tujuan memeriksa versinya sekali lagi saat ditulis, sehingga perubahan orang lain tidak tertimpa.

## Tetapkan tujuan per panduan kerja

Jika Anda memiliki beberapa tujuan, jadikan yang biasa dipakai sebagai default, lalu gunakan **Tujuan penerbitan per panduan kerja** untuk memilih yang lain bila perlu: misalnya, artikel blog ke CMS situs web dan catatan rilis ke repositori dokumentasi. Anda masih dapat mengubahnya sebelum tugas dimulai.

![Tujuan penerbitan per panduan kerja, tempat setiap panduan kerja dapat memiliki tujuannya sendiri](https://static-docs.nocobase.com/v3/apps/reach/en/publishing-target.webp)

Satu tugas dapat memiliki hingga 5 tujuan. Artikel yang sama ditulis ke masing-masing, dan setiap hasil dicatat terpisah.
