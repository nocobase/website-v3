---
title: "Bisakah aplikasi yang dikembangkan di-deploy dan dijalankan secara independen?"
deprecated: true
---

Ya. Aplikasi bisnis yang dibangun di atas Core dapat berjalan di server Anda sendiri setelah deployment. Permintaan bisnis sehari-hari tidak melewati Studio. Menggunakan Studio untuk pengembangan tidak mengharuskan aplikasi produksi berjalan di dalam Studio.

## Deployment Docker dan PM2

Bangun image Docker dari kode sumber aplikasi Anda, atau instal arsip deployment menggunakan app-installer lalu kelola proses Node.js dengan PM2. Pilih sesuai praktik operasional kontainer atau server tim Anda; lihat [Pilih metode deployment](../../core/deployment/choose-a-deployment-method.md).

Kedua jalur tersebut mencakup deployment awal maupun pembaruan: [Deploy dengan Docker](../../core/tutorials/deploy-with-docker.md) dan [Deploy dengan PM2](../../core/tutorials/deploy-with-app-installer.md). Lingkungan build dan runtime harus memenuhi persyaratan versi, sistem operasi, dan arsitektur CPU aplikasi.

## Konfigurasi produksi dan data persisten

Siapkan konfigurasi produksi terpisah, basis data, kunci yang stabil, dan penyimpanan file. Artefak build tidak otomatis membawa basis data pengembangan, file yang diunggah, atau secret runtime. Pindahkan data yang dibutuhkan secara terpisah. Data bisnis di penyimpanan persisten harus tetap dapat digunakan setelah kontainer dibuat ulang atau aplikasi diganti.

Layanan eksternal juga memerlukan konfigurasi produksi. AI bisnis, misalnya, memerlukan layanan model yang tersedia beserta kredensial aksesnya. Berjalan secara independen tidak berarti setiap fitur bebas dari dependensi eksternal.

## Pembaruan dan pemeliharaan

Setelah mengubah dan menguji kode sumber, bangun ulang dan perbarui menggunakan metode deployment semula. Cadangkan data sebelum rilis, lalu verifikasi data yang ada, izin pengguna, dan operasi bisnis utama. Lihat [Merilis versi aplikasi baru](../../core/deployment/publish-app-release.md).

Melakukan rollback aplikasi tidak otomatis membatalkan perubahan basis data. Lihat [Pencadangan, pemulihan, dan migrasi data](backup-and-migration.md) untuk cakupan pencadangan dan persyaratan pemulihan.
