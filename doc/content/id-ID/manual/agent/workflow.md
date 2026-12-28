---
title: Pengembangan berkelanjutan dan kolaborasi
metaDescription: "Jaga aplikasi NocoBase tetap andal lintas iterasi bersama agen coding: buat prototipe HTML dulu, verifikasi di browser, simpan aturan proyek, dan jalankan tinjauan lintas model."
---

Membangun fitur pertama barulah permulaan. Perangkat lunak bisnis di dunia nyata terus mengalami perubahan aturan, serah terima tim, dan pemeliharaan jangka panjang. Mengikuti alur kerja ini mengurangi pengerjaan ulang, menangkap ketidaksesuaian aturan bisnis dan izin lebih dini, serta menjaga kolaborasi lintas sesi tetap terprediksi.

<span id="align-on-scope-and-prototype-in-html"></span>
## Selaraskan cakupan dan buat prototipe di HTML

Hindari memasukkan seluruh sistem ke dalam satu prompt. Pecah pekerjaan per modul bisnis dan selesaikan satu cakupan yang jelas pada satu waktu:

1. **Selaraskan aturan bisnis terlebih dahulu**: Diskusikan peran, data, alur kerja, dan izin bersama agen coding Anda. Untuk proyek yang lebih besar, Anda dapat menyimpan keputusan yang disepakati dalam catatan desain (seperti `docs/design.md`) lalu merujuknya di `AGENTS.md` agar sesi berikutnya bisa membacanya—ini kebiasaan yang sangat membantu, bukan kewajiban.
2. **Buat prototipe HTML sebelum menulis kode (sangat disarankan)**: Tata letak halaman, kepadatan kolom, dan interaksi formulir sulit diputuskan lewat teks saja. Minta agen coding Anda membuat **prototipe HTML satu berkas** yang bisa langsung Anda buka dan coba klik di browser, sesuaikan tampilan UI hingga terasa pas, baru kemudian implementasikan kode frontend dan backend yang sebenarnya.
3. **Tinjau rencana sebelum perubahan besar**: Sebelum menambahkan fitur baru atau perubahan berskala besar, minta agen memaparkan bagian mana saja yang akan diubah, keputusan yang masih terbuka, dan cara memverifikasi hasilnya.

## Verifikasi di browser dan beri umpan balik konkret

Lolos pengujian otomatis belum menjamin aturan bisnis atau izin sudah benar. Selalu verifikasi langsung di aplikasi yang berjalan:

- **Uji dengan peran bisnis sungguhan**: Jangan hanya memverifikasi menggunakan akun administrator sistem. Masuk sebagai peran biasa untuk mengecek menu tersembunyi, isolasi data tingkat baris, dan pemblokiran aksi sensitif.
- **Laporkan masalah dengan fakta**: Berikan empat detail—**akun yang dipakai, langkah yang dilakukan, hasil aktual, dan hasil yang diharapkan**—alih-alih umpan balik yang samar.
- **Commit setelah setiap pencapaian**: Commit Git yang kecil membuat diff mudah ditinjau dan mudah dikembalikan jika perlu.

## Simpan aturan dan serah terima ke sesi baru

Mulai sesi agen coding yang baru setiap kali satu tugas selesai, daripada membiarkan satu utas panjang terus menumpuk gangguan konteks:

- **Simpan konvensi yang berulang**: Taruh aturan tingkat proyek (seperti format penomoran, aturan pembulatan, atau batas diskon) di `.agents/rules/` dan daftarkan di `AGENTS.md`. Setiap sesi, pengembang, atau model baru akan mematuhinya secara otomatis.
- **Lakukan serah terima dengan rapi**: Di sesi baru, minta agen membaca `AGENTS.md`, catatan desain yang ada, dan commit terbaru untuk merangkum progres sebelum mengerjakan tugas berikutnya.

## Tinjau kode dengan model kedua

Satu model bisa melewatkan titik butanya sendiri. Sebelum melakukan merge atau merilis perubahan penting, buka sesi tinjauan baca saja menggunakan model dari penyedia lain:

```prompt
Tinjau perubahan yang belum di-commit saat ini terhadap AGENTS.md. Periksa batas izin, integritas data, dan potensi bug. Daftarkan temuan berdasarkan tingkat keparahan tanpa memodifikasi kode.
```

Tindak lanjuti temuan yang valid, jalankan ulang pengujian, lalu verifikasi alur yang terdampak langsung di browser.

## Langkah selanjutnya

- Verifikasi pemanfaatan kapabilitas bawaan dan sesuaikan halaman standar secara lokal: [Menggunakan kembali dan menyesuaikan kapabilitas bawaan](built-in-capabilities.md)
- Salin templat prompt siap pakai sesuai tahap pengembangan dan operasional: [Prompt umum](prompts.md)
