---
title: Kunci API
metaDescription: "Buat dan kelola kunci organisasi serta kunci pribadi untuk memberikan akses terprogram berbasis prinsip hak istimewa minimal bagi pipeline CI, skrip, dan integrasi."
---

Kunci API memungkinkan Anda memanggil Studio secara terprogram tanpa sesi browser—misalnya untuk mengunggah artefak build dari pipeline CI, men-deploy aplikasi pengujian, atau menjalankan skrip pelaporan dan pemeriksaan kesehatan terjadwal. Setiap kunci dapat dibatasi cakupannya berdasarkan grup izin serta proyek atau aplikasi tertentu sesuai prinsip hak istimewa minimal.

## Jenis kunci

Studio menyediakan dua jenis kunci API: **kunci organisasi** untuk otomatisasi tim bersama dan **kunci pribadi** untuk skrip perorangan.

| Jenis | Dikelola di | Model identitas dan cakupan izin | Kasus penggunaan umum |
| --- | --- | --- | --- |
| Kunci organisasi | **Settings › Members & permissions › API keys** | Identitas akun layanan independen yang tidak terikat pada anggota mana pun; hanya memiliki izin yang dipilih pada kunci tersebut | Pipeline CI, integrasi sistem jangka panjang, build dan deployment otomatis |
| Kunci pribadi | **Account settings › API keys** | Bertindak atas nama anggota pembuatnya; izin efektif merupakan irisan antara izin anggota saat ini dan cakupan yang dipilih pada kunci | Skrip CLI pribadi dan alat otomatisasi ad-hoc |

- **Perubahan personel tidak memutus kunci organisasi**: Kunci organisasi berdiri terpisah dari akun pengguna individu dan tetap berfungsi meskipun pembuatnya keluar atau berganti peran. Catatan audit menampilkan nama kunci dengan lencana **API key**.
- **Izin kunci pribadi mengikuti pemiliknya**: Jika seorang anggota kehilangan suatu izin atau akunnya dinonaktifkan, semua kunci pribadi di bawah akun tersebut langsung kehilangan akses terkait.
- **Utamakan kunci terkelola otomatis untuk CI repositori**: Saat mengonfigurasi pelaporan CI dan deployment untuk sebuah repositori, gunakan kunci organisasi yang dikelola repositori secara otomatis di [Pemeriksaan repositori](../configure/checks.md) daripada memelihara cakupan secara manual.

## Membuat kunci

Ikuti langkah-langkah berikut dari halaman pengelolaan yang sesuai untuk menerbitkan kunci dengan hak istimewa minimal:

1. Klik **Create key** lalu masukkan nama dan deskripsi yang mudah dikenali.
2. Pilih preset izin bawaan, atau tentukan izin baca, tulis, dan kelola per grup lalu persempit cakupannya ke proyek atau aplikasi tertentu.
3. Pilih masa berlaku (bawaan 90 hari).
4. Segera salin dan simpan kunci teks biasa setelah dibuat. Begitu dialog ditutup, nilai lengkap kunci tidak dapat dilihat kembali.

![Buat kunci organisasi dan pilih cakupan izinnya](https://static-docs.nocobase.com/studio-en-api-key-create-20261111-normal-2x.webp)

### Preset izin umum

| Preset | Tindakan yang diizinkan |
| --- | --- |
| **CI deploy** | Mengunggah artefak build, memicu deployment, dan menjalankan operasi aplikasi pada aplikasi yang dipilih |
| **CI upload** | Hanya mengunggah artefak build ke aplikasi yang dipilih, tanpa izin deployment |
| **Read only** | Membaca proyek, tugas, laporan, dan detail aplikasi dalam cakupan yang diotorisasi |

### Pengaman anti-eskalasi hak akses

- **Tanpa eskalasi hak istimewa**: Saat membuat atau mengubah kunci, Anda hanya dapat memberikan izin yang saat ini Anda miliki dan membatasinya pada proyek atau aplikasi yang dapat Anda akses.
- **Tanpa administrasi kunci, akun, atau log**: Tidak ada kunci API yang dapat membuat, merotasi, atau mencabut kunci lain, mengelola akun anggota, mengubah peran, maupun mengekspor log diagnostik.
- **Lingkungan terlindungi tetap memerlukan persetujuan manusia**: Meskipun memiliki izin **CI deploy**, kunci API tidak dapat men-deploy langsung ke lingkungan terlindungi—kunci hanya dapat mengajukan permintaan deployment agar disetujui oleh pemberi persetujuan lingkungan di Studio.

## Merotasi dan mencabut kunci

Anda dapat mengelola seluruh siklus hidup kunci organisasi dan kunci pribadi dari daftar kunci:

- **Ubah izin**: Kunci organisasi memungkinkan Anda memperbarui grup izin atau cakupan proyek/aplikasi tanpa mengganti nilai kunci.
- **Rotasi**: Mempertahankan nama kunci, cakupan izin, dan identitas sambil menghasilkan nilai rahasia baru. Nilai sebelumnya langsung tidak berlaku, jadi segera perbarui rahasia CI atau skrip Anda.
- **Nonaktifkan dan aktifkan**: Memblokir sementara panggilan API yang menggunakan kunci tersebut; aktifkan kembali setelah pemecahan masalah selesai atau akses dibutuhkan lagi.
- **Hapus**: Mencabut kunci secara permanen dan menghapus seluruh izinnya sambil mempertahankan nama kunci dalam catatan audit historis.

Kunci organisasi dilengkapi riwayat aktivitas lengkap yang mencatat pembuatan, perubahan nama, pembaruan izin, rotasi, penonaktifan, dan penghapusan. Kunci CI yang dikelola repositori menampilkan repositori sumbernya di daftar; menonaktifkan atau menghapusnya secara manual akan langsung menghentikan pelaporan CI dan deployment otomatis untuk repositori tersebut.

### Praktik terbaik tata kelola dan keamanan

- **Batasi pembuatan kunci pribadi bila diperlukan**: Jika tim Anda ingin mencegah anggota biasa membuat kunci pribadi, cabut izin pembuatan kunci API pribadi dari peran mereka di [Anggota dan peran](members-and-roles.md). Anggota tetap dapat melihat dan mencabut kunci pribadi yang sudah mereka miliki.
- **Suntikkan kunci melalui variabel lingkungan**: Di pipeline CI, teruskan `NB_STUDIO_SERVER` dan `NB_STUDIO_API_KEY` ke `nb-studio` melalui pengelola rahasia CI Anda (lihat [Referensi nb-studio CLI](../reference/cli.md)). Jangan pernah melakukan commit kunci teks biasa ke repositori atau mencetaknya ke log build.
