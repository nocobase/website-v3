---
title: Tanyakan ke Agen Coding Anda terlebih dahulu
metaDescription: Setiap kali Anda memiliki pertanyaan tentang NocoBase, menemui error, ingin memeriksa aplikasi, atau mengubah konfigurasi maupun tata letak, tanyakan ke agen coding di direktori proyek Anda terlebih dahulu.
---

Saat membangun atau memelihara aplikasi NocoBase, **setiap kali Anda menemukan hal yang belum dikenal, tidak menemukan sebuah pengaturan, mengalami error, atau ingin mengubah cara kerja aplikasi, tanyakan ke agen coding di direktori proyek Anda terlebih dahulu.**

Repositori Anda sudah menyimpan konvensi proyek, Skills, kode sumber, konfigurasi, dan log runtime. Karena agen coding memahami versi NocoBase yang persis Anda pakai sekaligus kondisi aplikasi yang sedang berjalan, jawabannya langsung sesuai dengan proyek Anda, bukan sekadar tebakan umum.

## Kapan perlu bertanya lebih dulu

Gunakan bahasa sehari-hari—Anda tidak perlu menghafal nama paket atau perintah CLI:

### 1. Memeriksa apakah suatu fitur didukung dan cara mengonfigurasinya

```prompt
Apakah NocoBase mendukung Microsoft Entra ID SSO? Kredensial apa saja yang perlu saya siapkan di Entra terlebih dahulu? Jawab saja—jangan ubah file apa pun dulu.
```

```prompt
Saya ingin memindahkan aplikasi ini dari SQLite ke PostgreSQL. Apa saja yang perlu diubah dan bagaimana cara memigrasikan data yang sudah ada? Berikan langkah-langkahnya terlebih dahulu.
```

### 2. Memeriksa kondisi aplikasi saat ini

```prompt
Periksa proyek ini dan beri tahu saya plugin bawaan apa saja yang aktif, serta halaman, tindakan, dan cakupan baris apa yang dimiliki peran sales_rep pada Orders saat ini.
```

### 3. Menelusuri error atau izin yang tidak sesuai

Tempelkan teks error persis, log terminal, atau tangkapan layar agar agen menelusuri akar masalahnya di kode dan konfigurasi:

```prompt
Masuk sebagai sales rep lalu membuka halaman Orders menghasilkan 403. Berikut log server-nya: <tempelkan error>.
Cari akar masalahnya dan jelaskan cara memperbaikinya sebelum mengedit kode apa pun.
```

### 4. Mengubah tata letak, mengimpor data, atau menjalankan pemeliharaan

```prompt
Saya ingin mengganti sidebar kiri bawaan dengan bilah navigasi atas dan mengubah tema ke palet biru tua bergaya enterprise. Ajukan rencananya terlebih dahulu.
```

```prompt
Saya sudah meletakkan daftar karyawan perusahaan di org-roster.csv pada root proyek. Periksa kolom-kolomnya dan tampilkan pratinjau impor sebelum menuliskannya ke Departments dan Users.
```

## Tiga kebiasaan baik

1. **Minta mode hanya-baca terlebih dahulu**: Akhiri pertanyaan eksplorasi atau debugging dengan **"Jawab / diagnosis dulu—jangan ubah file apa pun"** agar agen memeriksa kondisi sebelum mengubah apa pun.
2. **Sertakan tiga fakta saat melaporkan bug**: **akun yang digunakan + langkah persis + teks error atau tangkapan layar**. Biasanya ini cukup untuk menemukan akar masalah dalam satu kali interaksi.
3. **Jauhkan rahasia dari percakapan**: Jangan pernah menempelkan kata sandi basis data, API key LLM, atau rahasia SSO ke dalam prompt. Tanyakan kepada agen file konfigurasi atau variabel lingkungan mana yang perlu diisi, lalu isi sendiri secara langsung.

## Langkah selanjutnya

- Pelajari siklus lengkap pembuatan prototipe, iterasi, dan tinjauan lintas model: [Pengembangan berkelanjutan](workflow.md)
- Lihat bagaimana kemampuan bawaan digunakan kembali dan disesuaikan: [Menggunakan kembali kemampuan bawaan](built-in-capabilities.md)
- Ambil templat siap salin berdasarkan tahap alur kerja: [Prompt umum](prompts.md)
