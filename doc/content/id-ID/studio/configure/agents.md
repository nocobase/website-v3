---
title: Konfigurasi tim agen
metaDescription: "Konfigurasikan Agen Pelaksana di ruang kerja, deskripsi kapabilitas, tingkat penalaran, serta atur Lead Agent, prinsip penugasan, dan batas eksekusi komentar per tugas."
---

Begitu sebuah runtime online, setiap kombinasi **Coding tool · Model** yang dilaporkannya dapat dikonfigurasi sebagai Agen di tim Anda. Menentukan keunggulan tiap model, tingkat penalaran, model Lead Agent, dan prinsip penugasan secara jelas memastikan tahap perencanaan, pengkodean, tinjauan kode independen, dan debugging masing-masing ditangani oleh model yang paling tepat.

## Menambahkan Agen Pelaksana

Buka **Agent Management › Agents** di bilah samping. Model umum yang dilaporkan runtime baru akan ditambahkan dan diaktifkan secara otomatis. Untuk menambahkan model lain, klik **Add Agent**, pilih model yang dilaporkan, lalu tulis deskripsi keunggulannya.

![Keunggulan tim agen, runtime yang tersedia, dan tingkat penalaran](https://static-docs.nocobase.com/studio-en-agents-20261111-normal-2x.webp)

- **Cakupan runtime**: **Where it runs** menampilkan daftar runtime yang menyediakan model tersebut. Agen yang hanya tersedia di runtime pribadi hanya bekerja untuk pemilik runtime itu dan tidak pernah ditugaskan untuk anggota lain.
- **Status dan penonaktifan**: Jika suatu model menampilkan peringatan pengaturan atau versi, masuk (sign in) atau perbarui alat tersebut di host runtime lalu periksa ulang—lihat [Runtime](runtimes.md). Matikan sakelar **Enabled** untuk menghentikan penugasan baru ke Agen tersebut, dan centang **Show disabled** jika ingin mengaktifkannya kembali nanti. Jika model hilang dari daftar, periksa autentikasi alat dan konektivitas runtime.

## Deskripsi kapabilitas

Saat mengedit Agen, tulis deskripsi singkat dan tegas di kolom **Good at**. Lead Agent mengandalkan deskripsi ini untuk mengarahkan setiap langkah:

| Area fokus | Contoh deskripsi |
| --- | --- |
| Desain dan tinjauan | Usulan arsitektur, investigasi masalah rumit, dan tinjauan kode independen |
| Pengembangan fitur | Implementasi fitur standar, perubahan lintas modul, dan refactoring |
| Perubahan kecil | Perbaikan terarah, penambahan pengujian, dan analisis kegagalan CI |

Semakin spesifik deskripsi Anda, semakin terprediksi arah penugasannya—sehingga model yang lambat atau mahal tidak terbuang untuk suntingan sepele.

## Tingkat penalaran

Pilih level **Reasoning effort** untuk tiap model di editor Agen. Lead Agent selalu mematuhi level yang Anda tetapkan dan tidak pernah mengubahnya:

- Tetapkan tingkat penalaran lebih tinggi untuk Agen yang menangani desain arsitektur, debugging sulit, atau tinjauan kode independen agar kasus tepi yang halus tetap tertangkap.
- Tetapkan tingkat penalaran sedang untuk Agen yang menangani implementasi rutin, penambahan cakupan uji, atau perbaikan kecil demi menyeimbangkan kecepatan dan biaya.

## Mengonfigurasi Lead Agent

Seluruh proyek dalam satu ruang kerja berbagi satu Lead Agent yang memecah langkah kerja, menugaskan Agen Pelaksana, dan merangkum hasil pengiriman. Klik **Settings** pada kartu **Lead Agent** di bagian atas **Agent Management › Agents**:

![Memilih model pilihan utama dan cadangan untuk Lead Agent](https://static-docs.nocobase.com/studio-en-coordinator-20261111-normal-2x.webp)

- **Pilihan utama dan cadangan**: Pilih model dengan kemampuan perencanaan dan penalaran kuat sebagai **First choice**, lalu atur **Fallback** jika ada model lain yang tersedia.
- **Peralihan otomatis ke cadangan**: Jika model utama menunggu di antrean lebih lama dari waktu tunggu yang dikonfigurasi (default 120 detik), model cadangan yang sedang senggang otomatis mengambil alih. Jika tidak ada runtime online yang mendukung model utama, Studio langsung mencoba model cadangan sehingga tugas tidak pernah berhenti menganggur.

## Prinsip penugasan

Atur **Assignment principles** di panel **Settings** milik Lead Agent untuk menentukan Agen Pelaksana mana yang diprioritaskan bagi tiap kategori pekerjaan. Tahap dan standar tingkat proyek diatur melalui [Alur kerja](../project/workflows.md) dan [Skills](../project/skills.md); lihat [Cara kerja tim agen](../intro/agent-team.md) untuk memahami model koordinasinya secara menyeluruh.

Sebagai contoh, untuk mengoordinasikan tugas dengan Codex sementara implementasinya dikerjakan oleh Claude Code: tetapkan Codex sebagai **First choice** Lead Agent, deskripsikan keunggulan Agen Claude Code untuk implementasi fitur dan pengujian, lalu nyatakan di **Assignment principles** bahwa langkah pengembangan dan pengujian diprioritaskan ke Claude Code terlebih dahulu. Jika Anda hanya mengganti model utama Lead Agent tanpa mengatur prinsip penugasan, Codex tetap bisa menerima langkah pengkodean.

## Batas eksekusi komentar

Di panel **Settings** milik Lead Agent, konfigurasikan **Task run limit** untuk membatasi berapa kali eksekusi Agen dapat dipicu secara otomatis oleh komentar pada satu tugas dalam rentang 24 jam berjalan (default: 20).

Saat sebuah tugas mencapai batas ini, Studio menjeda eksekusi otomatis berikutnya dan memberi tahu penanggung jawab tugas agar siklus tak terkendali tidak menghabiskan kuota. Lihat [Memantau progres](../use/follow-progress.md) untuk cara memeriksa dan melanjutkan tugas yang dijeda.
