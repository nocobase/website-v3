---
title: "Onboarding suggestions"
description: "Onboarding suggestions memilih perangkat, aksesori, dan lisensi software dari stok untuk karyawan baru beserta penjelasannya, agar dapat dikonfirmasi atau diubah oleh penanggung jawab onboarding."
---

Kartu Onboarding milik karyawan baru mula-mula menampilkan pilihan stok berdasarkan aturan yang hanya mempertimbangkan ketersediaan stok, lokasi, dan garansi. Onboarding suggestions turut mempertimbangkan jumlah perbaikan, rencana penggantian, serta [panduan bisnis](agents.md#business-guidance) Anda, lalu memilih kandidat yang paling sesuai dari stok yang sama dan menjelaskan alasan untuk setiap item. Untuk cara kerja kartunya sendiri, lihat [Perlengkapan onboarding dan persiapan karyawan baru](people.md#onboarding-kits-and-preparing-joiners).

## Memilih perlengkapan

1. Buka halaman karyawan baru tersebut dan temukan kartu **Onboarding** di bagian atas tab **In their name**.
2. **Onboarding owner** mengklik **Choose**.
3. Setelah selesai, ringkasan akan muncul di bagian atas kartu, disertai alasan di samping tiap item.
4. Pilih **Reserve** atau **Assign** satu per satu, klik **Change** jika ada pilihan yang kurang sesuai, atau gunakan **Do all**.

![Kartu Onboarding karyawan baru dengan alasan di samping tiap pilihan](https://static-docs.nocobase.com/v3/apps/itam/onboarding-suggestions.webp)

Jika kondisi stok berubah, klik **Choose again**. Pilihan baru akan menggantikan pilihan sebelumnya; item yang sudah direservasi tetap dipertahankan.

Agen ini hanya memilih di antara kandidat yang tersedia di stok. Agen tidak menyarankan model lain atau menangani pembelian: item yang kurang dan batas hari terakhir pemesanan dihitung oleh aturan bawaan kartu. Tidak ada perubahan pada daftar aset sebelum Anda melakukan reservasi atau penugasan.

Anda tidak dapat meminta pilihan ketika:

- karyawan sudah menerima seluruh perlengkapannya, atau bukan karyawan baru yang sedang disiapkan;
- belum ada onboarding owner yang ditetapkan;
- setiap item hanya memiliki satu kandidat, atau tidak memiliki kandidat sama sekali;
- tidak ada model AI yang tersedia, atau Onboarding suggestions sedang mati.

## Pengaturan

Buka **Agents** di menu lalu klik **Onboarding suggestions**. Agen ini tidak memiliki pemicu otomatis dan hanya berjalan saat onboarding owner mengklik **Choose**. Jika dimatikan, tidak ada yang dapat meminta pilihan AI, tetapi kartu tetap menampilkan stok yang tersedia berdasarkan aturan. Untuk pengaturan model, skill, dan instruksinya, lihat [Model, skill, dan instruksi](agents.md#models-skills-and-instructions).

Bagian **Runs** di bawah halaman mencantumkan setiap kali permintaan pemilihan dijalankan selama 90 hari terakhir untuk karyawan yang dapat Anda lihat.
