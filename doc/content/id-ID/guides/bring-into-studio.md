---
title: Membawa proyek ke Studio
metaDescription: "Bawa itam-lite ke NocoBase Studio agar tim agen dapat terus mengembangkannya."
deprecated: true
---

Begitu sebuah sistem memiliki versi pertama, ia memasuki fase iterasi berkelanjutan:

1. Fitur yang sudah dibangun perlu disempurnakan dan bug-nya diperbaiki.
2. Modul fitur baru perlu ditambahkan ke dalam sistem.

Jika satu orang menangani beberapa issue secara paralel, ia harus berpindah-pindah di antara beberapa sesi agen, dan semakin cepat agen menghasilkan keluaran, semakin besar beban yang harus ia pantau. Jika beberapa orang mengembangkan bersama, konteks kebutuhan, materi bisnis, dan pengalaman proyek rentan tercecer di mana-mana. Ketika orang atau agen lain mengambil alih, banyak konteks tersebut berisiko hilang. Untuk mengatasi hal ini, NocoBase membangun NocoBase Studio, yang dirancang untuk menata kelola pengembangan tempat manusia dan agen bekerja bersama.

![My issues di Studio: hal yang menunggu keputusan Anda tampil paling atas](https://static-docs.nocobase.com/20261028173135810.png)

> [!NOTE] Anda dapat menyelesaikan bagian ini dengan Studio Community Edition gratis
> Untuk mencoba Studio secara lokal di komputer Anda, lihat [Memasang dan menggunakan Studio](../getting-started/collaborate-with-studio.md). Untuk men-deploy Studio bagi tim, lihat [Ringkasan instalasi](../studio/setup/install.md), dan untuk panduan kapan beralih dari Core ke Studio, lihat [Cara terbaik untuk memulai](../getting-started/from-core-to-studio.md). Kapabilitas lanjutan seperti alur kerja multi-peran, persetujuan deployment, dan manajemen kualitas tersedia di edisi Professional dan Enterprise; lihat [Memilih edisi](../studio/setup/install.md).

## 1. Minta agen menyiapkan Studio

Gunakan [Ringkasan instalasi](../studio/setup/install.md) agar agen coding lokal Anda men-deploy dan mengonfigurasi Studio. Anda sudah memiliki repositori itam-lite; hubungkan repositori tersebut pada langkah berikutnya. Ikuti arahan agen ketika proses masuk atau otorisasi memerlukan keterlibatan Anda.

**Selesai jika**: Anda dapat masuk ke Studio, runtime berstatus online, dan tersedia minimal satu Agen.

## 2. Buat proyek yang tertaut ke itam-lite

Di dalam direktori itam-lite, beri tahu agen coding Anda:

```prompt
Gunakan nb-studio untuk membuat proyek bernama itam-lite di Studio, tertaut ke repositori saat ini, tanpa inisialisasi. Beri tahu saya alamat proyeknya setelah selesai.
```

Untuk opsi lainnya, lihat [Membuat proyek](../studio/setup/new-project.md).

**Selesai jika**: halaman proyek terbuka, dan **Project settings › Code repositories** menampilkan itam-lite.

## 3. Hubungkan CI untuk pratinjau PR (opsional)

Setelah terhubung, setiap PR otomatis di-deploy sebagai pratinjau, dan Anda dapat membukanya langsung dari halaman issue untuk mencobanya saat proses penerimaan.

Buka **Settings › Code repositories** pada proyek, lalu pada baris **Checks** untuk itam-lite, klik **Edit**:

![Code repositories di pengaturan proyek, tempat baris Checks dapat diedit](https://static-docs.nocobase.com/20261030-studio-code-repositories.webp)

Klik **Show prompt** lalu salin ke agen coding Anda. Agen akan meng-commit berkas CI, menyimpan secret, dan membuka PR. Untuk detailnya, lihat [Menghubungkan CI](../studio/configure/checks.md).

![Menyiapkan pemeriksaan: pilih pemicu dan aplikasi, lalu berikan prompt-nya ke agen Anda](https://static-docs.nocobase.com/20261030-studio-checks-dialog.webp)

**Selesai jika**: setelah Anda melakukan merge pada PR ini, baris **Checks** tampil sebagai terhubung, dan untuk setiap PR yang dibuka setelahnya, Anda dapat membuka pratinjaunya langsung dari halaman issue.
