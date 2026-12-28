---
title: "Bisakah saya tetap menggunakan agen coding dan model pilihan saya?"
deprecated: true
---

Ya. NocoBase tidak mewajibkan satu penyedia model tertentu. Dengan Core, Anda dapat menggunakan alat coding seperti Claude Code atau Codex di direktori aplikasi Anda dan meminta agen mengikuti panduan pengembangan serta Skills proyek. Lihat [Kembangkan aplikasi pertama Anda](../../getting-started/develop-your-first-app.md).

Dengan Studio, instal alat coding yang didukung pada runtime yang terhubung lalu masuk dengan akun yang sesuai. Studio menyediakan agen berdasarkan kombinasi alat dan model yang dilaporkan oleh runtime tersebut. Ketersediaannya bergantung pada dukungan alat, akses akun, dan status runtime; sekadar memasukkan nama model sembarang tidak cukup untuk membuatnya tersedia.

Untuk penyiapan awal, lihat [Menghubungkan runtime](../../studio/configure/runtimes.md) dan [Mengonfigurasi agen](../../studio/configure/agents.md). Untuk menambahkan model atau menyesuaikan tanggung jawab pada tim yang sudah ada, lihat [Konfigurasi agen](../../studio/configure/agents.md).

## Bisakah Codex CLI menggunakan model DeepSeek?

Ya. Codex mendukung penyedia model kustom. DeepSeek menerbitkan panduan integrasi Codex resmi dan secara native mendukung Responses API yang digunakannya. Konfigurasikan penyedia, model, dan API key DeepSeek sesuai panduan tersebut; menginstal Codex atau mengganti nama model saja tidak cukup. Lihat [panduan integrasi DeepSeek](https://api-docs.deepseek.com/quick_start/agent_integrations/codex/) dan [konfigurasi penyedia kustom Codex](https://developers.openai.com/codex/config-advanced/) untuk persyaratan konfigurasi dan versi.

Kompatibilitas bergantung pada versi alat dan model; dukungan terhadap kombinasi ini tidak berarti semua model otomatis didukung. Pastikan terlebih dahulu di direktori proyek bahwa model berjalan dengan baik serta mampu membaca panduan proyek dan menjalankan tugas pengembangan. Di Studio, pastikan juga runtime yang terhubung melaporkan dan menggunakan kombinasi tersebut dengan benar.
