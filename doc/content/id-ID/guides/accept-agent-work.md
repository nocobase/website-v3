---
title: Menerima hasil kerja agen
metaDescription: "Menggunakan tanggal dibutuhkan pada permintaan perangkat sebagai contoh, jalankan sendiri dengan data yang ada, lalu kembalikan disertai langkah reproduksi dan hasil yang diharapkan jika ada yang keliru."
---

Bab ini menambahkan tanggal "dibutuhkan paling lambat" pada permintaan perangkat, lalu mempraktikkan proses penerimaan dan pengembalian pekerjaan untuk diperbaiki.

## 1. Ajukan permintaan

```prompt
Tambahkan tanggal "needed by" (dibutuhkan paling lambat) yang bersifat opsional pada permintaan perangkat. Tanggal tersebut tidak boleh lebih awal dari hari ini, dan ditampilkan pada daftar maupun detail. Permintaan yang sudah diajukan sebelumnya tetap kosong.
```

## 2. Jalankan sendiri skenario bisnisnya

Masuk sebagai Alice lalu buka **Device requests**:

![Permintaan lama menampilkan tahun 1970, dan permintaan baru menyertakan waktu tambahan](https://static-docs.nocobase.com/20261030-itam-lite-accept-needed-by-wrong.webp)

Ada dua masalah:

- Permintaan lama yang diajukan pada bab Permintaan perangkat dan persetujuan serta Peran dan izin tidak memiliki tanggal dibutuhkan, tetapi justru menampilkan `Jan 1, 1970, 7:30 AM`.
- Permintaan baru menampilkan `Nov 6, 2026, 8:00 AM`, lengkap dengan jam setelah tanggalnya.

Saat melakukan penerimaan, gunakan data yang sudah ada dan telusuri alur kerja harian setiap peran. Setelah sebuah skenario mapan, Anda dapat meminta agen mengubahnya menjadi pengujian peramban otomatis; lihat [Pengujian](../core/developing-apps/testing-and-acceptance.md#automated-verification-with-playwright).

## 3. Kembalikan untuk perbaikan

Kembalikan hasil kerja ketika kriteria penerimaan tidak terpenuhi, data lama ditampilkan atau ditangani secara keliru, atau izin tidak tepat. Sertakan langkah reproduksi dan hasil yang diharapkan:

```prompt
Tanggal needed-by ditampilkan dengan salah:
1. Di Device requests milik Alice, permintaan lama tanpa tanggal menampilkan Jan 1, 1970, 7:30 AM; seharusnya menampilkan "—".
2. Permintaan dengan tanggal 6 November menampilkan Nov 6, 2026, 8:00 AM; seharusnya hanya menampilkan tanggal saja.
Perbaiki baik pada daftar maupun detail. Setelah diperbaiki, periksa ulang sebagai Alice dan lampirkan tangkapan layar.
```

Agen menambahkan fungsi pemformatan yang hanya menampilkan tanggal dan menampilkan "—" jika tanggal kosong, serta menjadikan tipenya nullable; pengujian baru lulus di tiga zona waktu: UTC, Los Angeles, dan Shanghai. Periksa kembali:

![Permintaan lama menampilkan "—", dan permintaan baru hanya menampilkan tanggal](https://static-docs.nocobase.com/20261030-itam-lite-accept-needed-by-fixed.webp)

Pilih tanggal kemarin lalu kirim: pesan `Choose today or a later date.` muncul di samping kolom tanggal. Masuk sebagai Ben, dan tanggal dibutuhkan milik Alice tampil di daftar.

**Selesai jika**: tanggal dibutuhkan pada permintaan baru hanya menampilkan tanggal di daftar maupun detail, sedangkan permintaan lama menampilkan "—"; tanggal yang lebih awal dari hari ini tidak dapat dikirim dan ditandai di samping kolomnya; Ben dapat melihat tanggal tersebut; semua pengujian lulus.
