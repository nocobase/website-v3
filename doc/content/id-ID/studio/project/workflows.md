---
title: Alur kerja
metaDescription: "Atur alur kerja pengembangan default proyek, penanggung jawab default, dan skill tetap, ubah alur kerja per tugas, atau buat alur kerja kustom pada edisi Pro dan Enterprise."
---

**Workflows** pada proyek menentukan jalur menyeluruh yang dilalui sebuah tugas—mulai dari inisiasi oleh manusia, perencanaan dan implementasi oleh Agen, tinjauan independen, serta pemeriksaan otomatis hingga penerimaan dan merge. Anda dapat menentukan alur kerja default untuk setiap proyek, memasang skill tetap tingkat tim, mengganti alur kerja pada tugas tertentu, serta membuat alur kerja kustom pada edisi Pro dan Enterprise.

## Alur kerja bawaan

Buka tab **Workflows** proyek untuk melihat kanvas alur kerja. Tahap keputusan manusia (memulai tugas, menerima hasil, dan melakukan merge) berada di kedua sisi, sementara jalur eksekusi Agen membentang di bagian tengah. Studio menyediakan dua alur kerja umum siap pakai:

| Alur kerja | Paling cocok untuk | Cara Agen mengeksekusinya |
| --- | --- | --- |
| Standard | Perubahan yang melibatkan aturan bisnis, logika lintas modul, atau banyak berkas | Mengevaluasi rencana sesuai kebutuhan, mengimplementasikan kode, mengirimkannya ke model lain untuk tinjauan independen, memverifikasi pemeriksaan, lalu menyerahkan hasil |
| Simple | Perubahan terukur berisiko rendah seperti penyesuaian teks atau penggantian nama kolom | Satu Agen menyelesaikan implementasi dan langsung mengajukannya untuk penerimaan |

Pada Enterprise Edition, kanvas ini juga menampilkan alur kerja **Quality testing** yang digunakan untuk tugas pengujian otomatis di modul Kualitas (lihat [Menjalankan pengujian](../quality/runs.md)).

![Kanvas alur kerja Community Edition yang menampilkan penanggung jawab memulai tugas, Agen menjalankan alur kerja Standard, dan penanggung jawab melakukan merge](https://static-docs.nocobase.com/studio-guide-en-ce-20261127-89ea19f5c5bb.webp)

<span id="project-default-workflow"></span>

## Alur kerja default proyek

**Menetapkan default proyek**: Pilih salah satu alur kerja di kanvas **Workflows** lalu klik **Set as project default**. Setiap tugas yang disetel ke **Follow project default** akan langsung menggunakan alur kerja baru tersebut pada eksekusi berikutnya.

![Menetapkan alur kerja Standard sebagai default proyek di kanvas Workflows](https://static-docs.nocobase.com/studio-guide-en-project-default-20261127-a99ce048f522.webp)

<span id="default-owner"></span>

**Menetapkan penanggung jawab default**: Manajer proyek dapat mengklik **Change** di samping simpul mulai penanggung jawab pada kanvas, memilih pembuat tugas, pimpinan proyek, atau anggota tertentu, lalu menyimpan. Tugas baru yang tidak menetapkan penanggung jawab secara eksplisit akan mewarisi nilai default ini, meski siapa pun yang membuat tugas tetap dapat menggantinya. Untuk memahami bagaimana pemohon dan penanggung jawab bekerja sama di edisi Pro dan Enterprise, lihat [Alur kerja multi-peran](../use/multi-role-workflow.md#requester).

![Mengatur penanggung jawab default untuk tugas baru di kanvas alur kerja](https://static-docs.nocobase.com/studio-guide-en-owner-20261127-fc6c92c9ec8e.webp)

## Skill tetap proyek

Jika tim Anda ingin konvensi pengkodean, panduan API, atau aturan tinjauan tertentu selalu dimuat otomatis di setiap eksekusi Agen, pasang skill umum pada bagian **Resident skills** di bawah kanvas alur kerja:

1. Pilih cakupannya: seluruh proyek atau satu repositori kode tertentu di dalam proyek.
2. Klik **Add skills**, pilih skill umum yang Anda butuhkan, lalu simpan.

Perubahan mulai berlaku pada eksekusi Agen berikutnya. Untuk membuat atau mengimpor skill tim, atau memasang skill secara otomatis ke proyek baru, lihat [Skills](skills.md).

## Mengganti alur kerja untuk satu tugas

Kompleksitas tugas dalam satu proyek bisa sangat beragam. Buka halaman detail tugas dan gunakan pemilih **Workflow** di bilah samping kanan untuk tetap memakai **Follow project default** atau memilih alur kerja berbeda khusus untuk tugas tersebut—misalnya beralih ke **Simple** untuk penggantian nama kolom sederhana ketika default proyek adalah **Standard**.

![Memilih alur kerja Simple pada sebuah tugas untuk penggantian nama kolom](https://static-docs.nocobase.com/studio-guide-en-task-switch-20261127-69c705cd8150.webp)

Penggantian alur kerja berlaku mulai eksekusi berikutnya; eksekusi yang sedang berjalan akan diselesaikan dengan alur kerja awalnya. Bilah tahap di bagian atas tugas menampilkan langkah yang sedang aktif secara langsung.

<span id="create-a-bug-fix-workflow"></span>

## Membuat alur kerja kustom

Community Edition menyertakan alur kerja bawaan Standard dan Simple beserta skill tetap proyek. Edisi Pro dan Enterprise menambahkan aturan kolaborasi multi-peran serta memungkinkan anggota dengan izin pengelolaan skill membuat alur kerja pengembangan kustom melalui percakapan dengan Agen.

Anda dapat memulai dari kanvas kosong atau menduplikasi alur kerja yang sudah ada sebagai titik awal. Misalnya, jika tim Anda ingin setiap perbaikan bug selalu diawali dengan pengujian reproduksi yang gagal sebelum memperbaiki kode dan menjalankan ulang pengujian tersebut, buat alur kerja **Bug fix**:

1. Di tab **Workflows** proyek, klik **New workflow** lalu pilih **Blank workflow** (atau duplikasi alur kerja yang sudah ada).
2. Jelaskan langkah dan aturan yang diinginkan dalam percakapan dengan Agen:

   ```prompt
   Buat alur kerja "Bug fix". Pertama, tulis pengujian yang gagal untuk mereproduksi bug tersebut, lalu temukan akar masalahnya dan perbaiki. Jalankan ulang pengujian yang sama setelah perbaikan, dan begitu lulus, kirimkan ke Agen lain untuk ditinjau. Sertakan hasil pengujian dalam laporan pengiriman.
   ```

3. Tinjau draf alur kerja yang diusulkan Agen lalu konfirmasikan pembuatannya. Kembali ke tab **Workflows** proyek, pilih **Bug fix** untuk melihat kelima langkahnya di bagian tengah kanvas—reproduksi bug, diagnosis dan perbaikan, verifikasi regresi, tinjauan independen, dan pengiriman. Klik **View rules** untuk memeriksa instruksi rinci tiap langkah (seperti melanjutkan debugging jika verifikasi regresi gagal, dan baru mengajukan tinjauan independen setelah pengujian lulus).

![Alur kerja kustom Bug fix pada kanvas alur kerja proyek yang menampilkan kelima langkah pengembangannya](https://static-docs.nocobase.com/studio-guide-en-bug-fix-canvas-20261127-3f753bb7b5c0.webp)

Setelah dibuat, Anda dapat menetapkan alur kerja kustom sebagai default proyek atau memilihnya per tugas melalui dropdown **Workflow** pada tugas.
