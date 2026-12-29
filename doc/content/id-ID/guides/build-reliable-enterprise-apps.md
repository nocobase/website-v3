---
title: Membangun aplikasi enterprise yang andal dengan NocoBase 3
metaDescription: "NocoBase Core adalah fondasi open source untuk mengembangkan dan menjalankan sistem bisnis bersama AI, sedangkan NocoBase Studio adalah platform tata kelola tempat manusia dan agen mengembangkan perangkat lunak bersama."
deprecated: true
---

## Pendahuluan

Ketika Anda membiarkan agen melakukan vibe-coding untuk membangun sistem bisnis, versi pertamanya biasanya selesai dengan cepat, tetapi kemudian masalah berikut muncul:

1. Izin, alur kerja, persetujuan, dan kapabilitas dasar lainnya harus dibangun dari nol, sehingga rentan tidak andal atau mudah rusak.
2. Model baru, orang baru, atau sesi baru membawa gaya penulisan kode yang berbeda, sehingga arsitektur perlahan menjadi tidak terkendali.
3. Dengan banyak issue berjalan paralel, manusia kewalahan mengonfirmasi pesan dan perubahan dari para agen.
4. Konteks kebutuhan, aturan bisnis, dan pelajaran yang didapat tersebar di berbagai sesi, lalu hilang ketika orang atau agen berganti.

Untuk mengatasi masalah tersebut, NocoBase 3 menghadirkan [NocoBase Core](https://www.nocobase.com/core/) dan [NocoBase Studio](https://www.nocobase.com/studio/). Keduanya memungkinkan perusahaan mengembangkan aplikasi enterprise mereka sendiri dengan cepat di era agen AI sambil menuntaskan keempat kendala di atas. Dengan menggunakan manajemen aset TI sebagai contoh, tutorial ini membahas keseluruhan proses mulai dari penyiapan lingkungan, pembangunan dan deployment dengan Core, hingga kolaborasi tim di Studio. Jika Anda hanya ingin menjalankan aplikasi pertama Anda dalam 15 menit, mulailah dari [Membangun aplikasi pertama Anda](../getting-started/develop-your-first-app.md).

## Core: fondasi open source untuk mengembangkan dan menjalankan sistem bisnis bersama AI

**Kapabilitas umum tidak perlu dibangun dan diverifikasi dari nol.** Lebih dari 30 kapabilitas umum—termasuk pengguna dan izin, data dan berkas, alur kerja dan persetujuan, perpesanan, serta AI dan agen—siap digunakan, dan NocoBase terus memelihara serta meningkatkannya. Untuk daftar kapabilitasnya, lihat [NocoBase Core](../core/using-plugins/overview.md).

**Satu arsitektur dan satu rangkaian konvensi.** Aplikasi baru langsung dilengkapi tata letak tetap, di mana halaman, API, migrasi, dan pengujian masing-masing memiliki tempatnya sendiri. `AGENTS.md` dan skills bawaan paket menjelaskan di mana kode bisnis diletakkan dan kapabilitas mana yang langsung digunakan apa adanya. Siapa pun orangnya, apa pun model atau sesinya, agen mengembangkan kode dengan cara yang konsisten. Lihat [Struktur proyek](../core/developing-apps/project-structure.md).

Anda dapat melihat kapabilitas Core mana saja yang digunakan oleh aplikasi di **System settings › App foundation**. Lihat [App foundation](../core/using-plugins/application-support/foundation.md).

![App foundation: kapabilitas Core yang digunakan oleh aplikasi](https://static-docs.nocobase.com/20261030-itam-lite-ego-preview-foundation-2x.webp)

## Studio: platform tata kelola tempat manusia dan agen mengembangkan perangkat lunak bersama

**Tim agen menggerakkan pekerjaan secara mandiri.** Claude Code, Codex, dan alat coding lainnya bergabung ke Studio sebagai satu tim agen. Lead Agent membagi tahap desain, pengembangan, pengujian, dan tinjauan sesuai keunggulan masing-masing agen, dan beberapa issue dapat berjalan bersamaan di branch masing-masing. Untuk setiap issue, Anda dapat melihat sekilas sejauh mana progresnya, siapa yang sedang mengerjakannya, dan apa langkah berikutnya.

**Manusia mengambil keputusan penting.** Pekerjaan baru sampai ke manusia setelah lulus pengujian dan tinjauan. Anda membaca laporan pengiriman, tangkapan layar, dan pratinjau, lalu menerimanya atau mengembalikannya untuk perbaikan. Pakar bisnis yang tidak menulis kode juga dapat mengajukan permintaan, mengambil keputusan, dan menerima hasil secara langsung.

**Metode dan pengalaman tetap melekat pada tim.** Skills menyimpan cara kerja, basis pengetahuan menyimpan dokumen bisnis, dan memori proyek menyimpan hal-hal yang dipelajari agen, sehingga orang atau agen berikutnya dapat langsung melanjutkan pekerjaan. Lihat [Apa itu Studio](../studio/index.md).

Core saja sudah cukup untuk mengembangkan dan merilis aplikasi yang lengkap. Mulai gunakan Studio ketika tim Anda menjalankan beberapa proyek sekaligus, atau ketika rekan bisnis ingin ikut terlibat secara langsung.

> [!NOTE] Edisi Studio
> Studio Community Edition gratis digunakan, sehingga Anda tidak memerlukan edisi komersial untuk menyelesaikan panduan kolaborasi tim dan pengiriman di Bagian 2. Kapabilitas lanjutan seperti alur kerja multi-peran dan kustom, persetujuan deployment, serta manajemen kualitas tersedia di edisi Professional dan Enterprise. Lihat [Harga](https://www.nocobase.com/pricing/).

## Contoh dalam tutorial ini: manajemen aset TI

Selanjutnya disebut ITAM. Perusahaan menyediakan laptop dan monitor bagi karyawan, perlu mengetahui di mana setiap perangkat berada, siapa pemegangnya, dan bagaimana statusnya, serta mewajibkan persetujuan untuk permintaan perangkat. Ada tiga peran:

| Peran | Aktivitas di dalam sistem |
| --- | --- |
| Karyawan | Melihat perangkat yang ditugaskan kepadanya dan mengajukan permintaan perangkat |
| Dukungan TI | Menangani permintaan perangkat, menyerahkan dan menarik kembali perangkat, serta memperbarui status perangkat |
| Manajer aset | Mengelola daftar perangkat, menyetujui permintaan, dan mengoordinasikan opname perangkat |

Bagian 1 membangun daftar perangkat, permintaan perangkat dan persetujuan, serta izin untuk ketiga peran tersebut. Bagian 2 menugaskan tim agen membangun fitur opname perangkat dan mengundang manajer aset untuk ikut berpartisipasi secara langsung.

Kode tutorial ini tersedia di [nocobase/docs-examples-v3](https://github.com/nocobase/docs-examples-v3/tree/main/apps/itam-lite). Untuk sistem manajemen aset TI yang lebih lengkap, lihat [demo online NocoITAM](https://solutions.nocobase.com/itam/).

## Peta jalan tutorial

### Mulai

1. [Membangun aplikasi enterprise yang andal dengan NocoBase 3](build-reliable-enterprise-apps.md): halaman ini.
2. [Menyiapkan lingkungan pengembangan](../manual/start/create-and-start.md): pasang Node.js, pnpm, dan Git.
3. [Memilih agen dan model](../manual/start/create-and-start.md): pilih alat coding dan model yang digunakan.

### Bagian 1: Membangun aplikasi dengan Core

4. [Membuat aplikasi](create-app.md): minta agen membuat aplikasi, menjalankannya, masuk ke aplikasi, dan membuat commit pertama.
5. [Tulis dokumen desain sistem terlebih dahulu](write-a-design-doc.md): diskusikan apa yang harus dilakukan ITAM bersama agen dan tuliskan ke dalam dokumen desain.
6. [Fitur pertama: daftar perangkat](first-feature-devices.md): mencatat, mencari, dan melacak status perangkat.
7. [Permintaan perangkat dan persetujuan](requests-and-approval.md): karyawan mengajukan permintaan perangkat, dan perangkat diserahkan setelah disetujui.
8. [Peran dan izin](roles-and-permissions.md): apa yang dapat dilihat dan dilakukan masing-masing dari ketiga peran.
9. [Menerima hasil kerja agen](accept-agent-work.md): memeriksa hasil kerja agen dan memintanya melakukan perbaikan.
10. [Deploy aplikasi](deploy.md): men-deploy aplikasi ke server.

### Bagian 2: Menggunakan Studio dalam tim

11. [Membawa proyek ke Studio](bring-into-studio.md): menghubungkan repositori kode ITAM ke sebuah proyek di Studio.
12. [Menyerahkan permintaan ke tim agen](agent-team-request.md): menugaskan tim agen membangun fitur opname perangkat.
13. [Melibatkan rekan bisnis](business-colleagues.md): mengundang manajer aset untuk mengajukan permintaan, menjawab pertanyaan, dan menerima hasil.
14. [Mendokumentasikan metode dan pengalaman](capture-knowledge.md): menyimpan metode dan pengetahuan bisnis di skills, basis pengetahuan, dan memori proyek.
15. [Rilis ke produksi](release.md): men-deploy ke lingkungan uji, membuat tag rilis, dan men-deploy ke server Anda sendiri.

### Praktik terbaik

- [Mematangkan permintaan dan bekerja sehari-hari di Studio](best-practices.md): kebiasaan praktis untuk mengklarifikasi permintaan, mengajukan pertanyaan seputar proyek, dan menghimpun kebutuhan yang jelas dari tim lain.
- [Mengoperasikan Studio dengan agen lokal](../studio/admin/local-agent-ops.md): hubungkan workstation Anda ke Studio dan setiap host runtime agar agen coding lokal dapat mendaftarkan mesin, memeriksa log, dan memperbaiki masalah.
- [Menyetel runtime Studio untuk kerja multi-agen](../studio/configure/runtime-tuning.md): penyetelan OS dan systemd serta penempatan multi-agen pada satu host untuk throughput tinggi, penggunaan sumber daya lebih rendah, dan pemakaian token lebih hemat.

### Lampiran

- [Prompt umum](../manual/agent/prompts.md): kumpulan prompt yang digunakan dalam tutorial ini di satu tempat.
- [Upgrade NocoBase Core](../core/developing-apps/upgrade-nocobase-core.md): tingkatkan Core ke versi terbaru menggunakan skill upgrade.
