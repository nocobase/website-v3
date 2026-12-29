---
title: "Fitur pertama: daftar perangkat"
metaDescription: "Minta agen membangun daftar perangkat dari dokumen desain, coba langsung di aplikasi yang berjalan, lalu minta penyesuaian."
deprecated: true
---

Langkah pertama dalam dokumen desain adalah daftar perangkat. Kebutuhannya sudah tertulis di [dokumen desain](https://github.com/nocobase/docs-examples-v3/blob/main/apps/itam-lite/docs/design.md), sehingga prompt cukup merujuk ke sana.

## 1. Ajukan permintaan

```prompt
Kerjakan langkah 1 dari docs/design.md: daftar perangkat. Pada tahap ini hanya administrator yang menggunakannya; peran dan izin akan ditambahkan pada tahap berikutnya.
```

Apa yang dibangun oleh agen:

| Bagian | Isinya |
| --- | --- |
| Tabel | Migrasi yang membuat tabel `devices`, lengkap dengan indeks unik pada tag aset |
| API | Daftar, buat, perbarui, dan hapus pada `/api/devices`, masing-masing dengan otorisasi terpisah, tercantum di dokumentasi API pada `/main/api/swagger` |
| Halaman | **Devices** di bilah samping: tampilan daftar, pencarian, serta dialog tambah dan edit; teks antarmuka dalam bahasa Inggris dan Mandarin |
| Pengaturan sistem | Mengikuti aturan internal aplikasi, agen juga mengaktifkan halaman **Users** dan **Permission management** |
| Pengujian | Pengujian API dan pengujian migrasi; `pnpm typecheck` dan `pnpm lint` lulus |

## 2. Coba langsung

Muat ulang peramban, buka **Devices**, lalu daftarkan beberapa perangkat. Tag aset yang duplikat akan ditandai langsung di samping kolom input.

![Mendaftarkan perangkat baru](https://static-docs.nocobase.com/20261030-itam-lite-devices-new-device.webp)

Setelah digunakan beberapa saat, Anda menemukan dua masalah:

- Dua monitor dimasukkan dengan nomor seri yang sama, dan keduanya tersimpan.
- Seiring bertambahnya perangkat, Anda ingin melihat perangkat yang tersedia di stok saja, tetapi belum ada cara untuk memfilter.

## 3. Minta perubahan

```prompt
Dua perubahan pada daftar perangkat:
1. Nomor seri harus unik (boleh dikosongkan). Tampilkan terlebih dahulu duplikat yang sudah ada kepada saya; jangan perbaiki otomatis.
2. Daftar dapat difilter berdasarkan status dan kategori, dan pencarian juga mencocokkan nomor seri.
```

Agen memeriksa data yang ada terlebih dahulu dan melaporkan bahwa `IT-2026-0002` dan `IT-2026-0007` sama-sama memiliki nomor seri `CN0ABC123`. Ubah salah satunya di daftar perangkat menjadi nomor seri asli pada perangkat, lalu minta agen melanjutkan.

Agen menambahkan migrasi baru yang memasang indeks unik pada nomor seri (migrasi yang sudah dijalankan tidak diubah). Migrasi akan berhenti dan mencantumkan perangkat duplikat jika duplikat masih ditemukan. Setelah perubahan diterapkan:

![Pesan untuk nomor seri duplikat](https://static-docs.nocobase.com/20261030-itam-lite-devices-duplicate-serial.webp)

![Memfilter berdasarkan status](https://static-docs.nocobase.com/20261030-itam-lite-devices-filter-by-status.webp)

**Selesai jika**: Anda dapat membuat, mengedit, dan menghapus perangkat; tag aset atau nomor seri duplikat ditandai di samping kolomnya; daftar dapat difilter berdasarkan status dan kategori; data tetap ada setelah halaman dimuat ulang.
