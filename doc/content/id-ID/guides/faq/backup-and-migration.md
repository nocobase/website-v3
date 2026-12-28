---
title: "Bagaimana cara mencadangkan, memulihkan, dan memigrasikan data aplikasi?"
deprecated: true
---

Rencanakan ketiganya sebagai tugas terpisah. Kode sumber atau arsip build saja bukanlah cadangan data:

- **Pencadangan dan pemulihan:** gunakan alat yang sesuai untuk basis data dan penyimpanan file Anda. Simpan secara selaras data basis data, file yang diunggah, versi aplikasi, serta konfigurasi dan kunci yang dibutuhkan untuk pemulihan. Pilih titik pencadangan yang konsisten untuk beban kerja Anda, lalu uji login, izin, serta operasi baca dan tulis bisnis setelah pemulihan.
- **Perubahan skema:** gunakan migrasi untuk tabel, kolom, indeks, dan perubahan data saat upgrade, serta seed untuk rekaman awal yang wajib ada. Lihat [Tabel dan inisialisasi data](../../core/developing-apps/data-models-and-migrations.md).
- **Memindahkan data bisnis:** saat berpindah server atau basis data, rencanakan proses ekspor, transformasi, impor, dan validasi untuk sumber dan target. Saat berpindah lintas jenis basis data, periksa juga tipe kolom, relasi, indeks, dan batasan. Mengubah pengaturan koneksi di `config.yml` tidak memigrasikan data yang sudah ada.

Artefak build tidak otomatis menyertakan basis data pengembangan, file yang diunggah, atau secret runtime. Simpan cadangan yang dapat dipulihkan sebelum merilis. Melakukan rollback aplikasi tidak membatalkan migrasi basis data atau penulisan data bisnis. Jika aplikasi lama tidak dapat menggunakan skema baru, pulihkan data yang sesuai dan perhitungkan penulisan yang terjadi sejak pencadangan dilakukan. Lihat [Merilis versi aplikasi baru](../../core/deployment/publish-app-release.md).

Berpindah dari NocoBase 2 ke NocoBase 3 juga memerlukan pembangunan ulang implementasi aplikasi, bukan sekadar menyalin data. Lihat [Migrasi aplikasi yang sudah ada](from-v2.md#migrasi-aplikasi-yang-sudah-ada).
