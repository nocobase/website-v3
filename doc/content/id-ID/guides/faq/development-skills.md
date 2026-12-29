---
title: "Apakah saya perlu memilih Skill untuk setiap tugas? Bagaimana jika Skill milik saya sendiri saling bertentangan?"
deprecated: true
---

Biasanya Anda cukup menjelaskan kebutuhan bisnis tanpa harus memilih Skill secara manual setiap kali. Coding Agent Anda harus mendukung penemuan skill dan dapat membaca skill milik proyek. Pemilihan otomatis tidak selalu terjamin. Jika agen melewatkan konvensi proyek, minta secara eksplisit agar agen membaca `AGENTS.md` proyek serta Skill terkait, lalu periksa catatan eksekusinya.

Aplikasi V3 menggunakan `nocobase-app-development` lokal di dalam proyek sebagai titik masuk pengembangan utama. Skill platform no-code seperti `nocobase-data-modeling` dan `nocobase-ui-builder` tidak boleh diterapkan langsung pada aplikasi V3 Core. Templat aplikasi saat ini secara eksplisit mengecualikan Skill NocoBase 2 yang terinstal secara global. Lihat [Kembangkan aplikasi pertama Anda](../../getting-started/develop-your-first-app.md).

Skill milik Anda sendiri dapat menambahkan aturan bisnis, konvensi desain, dan kriteria penerimaan. Jika terjadi pertentangan instruksi, periksa versi dan cakupan tugasnya, lalu ikuti hierarki instruksi agen Anda. Tidak ada aturan universal bahwa NocoBase Skills selalu diutamakan. Kelola aturan tim yang telah disepakati di dalam panduan milik proyek, bukan dengan menyunting Skills yang dihasilkan dari sinkronisasi dependensi.

Di Studio, skill global, proyek, dan repositori digabungkan, dengan cakupan yang lebih spesifik diutamakan untuk nama skill yang sama. Aturan pemasangan ini tidak otomatis menyelesaikan kontradiksi di antara skill yang berbeda. Lihat [Skills Studio](../../studio/project/skills.md).
