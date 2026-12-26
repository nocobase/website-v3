---
title: Cara sebuah permintaan diselesaikan
metaDescription: "Ikuti contoh lengkap pengembangan fitur penilaian dan tingkatan pemasok di Studio, mulai dari klarifikasi aturan bisnis dan prototipe HTML hingga tinjauan lintas model, penerimaan lewat pratinjau, dan rilis."
---

Mendapatkan hasil yang andal dan berkualitas tinggi dari tim agen di Studio bukan soal menyerahkan segalanya lalu berharap AI menebak dengan benar. Kuncinya adalah **batas peran yang jelas antara manusia dan AI**:

- **Hal yang unggul dikerjakan AI**: membaca basis kode yang ada, menyusun desain teknis, menulis kode frontend dan backend lengkap dengan pengujian otomatis, menjalankan pemeriksaan, melakukan tinjauan independen lintas model, dan beriterasi cepat berdasarkan umpan balik yang konkret.
- **Hal yang wajib dipegang manusia**: menetapkan tujuan bisnis dan cakupan, menyetujui prototipe UI dan detail interaksi, memutuskan pengecualian aturan, menguji di pratinjau langsung memakai peran bisnis yang sebenarnya, serta menentukan waktu rilis.

Mari ikuti Jordan, pemimpin tim pengadaan, saat menambahkan fitur **Penilaian dan tingkatan pemasok** ke aplikasi manajemen pemasok—sebuah alur kerja realistis yang dirancang untuk meminimalkan pengerjaan ulang.

::figure request-lifecycle | Dari klarifikasi aturan dan prototipe hingga peluncuran rilis, setiap keputusan dan eksekusi tetap terhubung pada tugas yang sama

## Klarifikasi permintaan

Tahap ini paling besar pengaruhnya terhadap hasil akhir. Memberikan prompt yang kabur seperti "buat penilaian pemasok dan persetujuannya" memaksa Agen mengarang aturan serta tata letak yang belum jelas, yang berujung pada pengerjaan ulang mahal saat penerimaan.

Sebelum mulai pengembangan, sepakati tiga hal bersama Runner Agent di **My Sessions** (mengikuti pendekatan yang sama seperti [Pengembangan berkelanjutan dan kolaborasi](../../manual/agent/workflow.md#align-on-scope-and-prototype-in-html) di panduan NocoBase):

1. **Batasi cakupan per siklus bisnis dan nyatakan fakta bisnis, bukan detail implementasi**: Anda tidak perlu merancang tabel basis data atau API untuk Agen, tetapi Anda perlu memastikan siapa penggunanya, bagaimana aturan dihitung, bagaimana perilaku kasus tepi, apakah data historis ikut terdampak, dan apa syarat lulus penerimaannya. Jordan mengonfirmasi:
   - **Bobot penilaian**: 40% ketepatan waktu pengiriman, 40% tingkat kelulusan kualitas, dan 20% harga, yang dipetakan ke tingkatan A, B, dan C.
   - **Aturan default pemasok baru**: Pemasok baru tanpa riwayat pesanan dimulai di tingkatan B dan dievaluasi ulang berdasarkan skor setelah tiga bulan kerja sama.
   - **Batas cakupan**: Pemeriksaan persetujuan hanya berlaku untuk pesanan baru dari pemasok tingkatan C; pesanan historis tidak memicu ulang persetujuan.
2. **Buat prototipe HTML satu berkas dulu untuk pekerjaan UI**: Kolom tabel, posisi lencana tingkatan, dan interaksi filter sulit disepakati hanya lewat teks. Minta Agen membuat prototipe HTML satu berkas lalu buka **Page preview** interaktifnya langsung di sesi Studio atau lampiran tugas (lihat [Basis Pengetahuan](../project/knowledge-base.md)). Sempurnakan kepadatan informasi dan interaksi pada antarmuka nyata sebelum menulis satu baris pun kode produksi.
3. **Tinjau deskripsi tugas sebelum memulai**: Setelah aturan, prototipe, dan skenario penerimaan disepakati, minta Agen menyusunnya ke dalam tugas **PUR-23, Penilaian dan tingkatan pemasok**. Jordan memeriksa detailnya lalu mengklik **Start** untuk menyerahkan eksekusi ke Lead Agent.

![Runner Agent mengubah aturan dan prototipe yang telah dikonfirmasi menjadi tugas untuk ditinjau sebelum dimulai](https://static-docs.nocobase.com/v3/studio/sessions-active-en-20261225.webp)

Untuk permintaan yang lebih kecil dan sudah jelas, Anda juga dapat membuat tugas langsung melalui formulir. Lihat [Mengajukan permintaan](../use/raise-a-request.md).

## Desain dan konfirmasi aturan

Saat perubahan menyentuh model data, perilaku lintas modul, atau izin, Lead Agent pertama-tama menugaskan Agen yang kuat dalam penalaran arsitektur untuk menulis rencana implementasi. Agen tersebut membaca kebijakan pengadaan dan lembar penilaian dari Basis Pengetahuan untuk menentukan modul mana yang perlu diperbarui serta cara memanfaatkan kapabilitas persetujuan bawaan NocoBase alih-alih mengkode secara membabi buta.

![Lead Agent menugaskan desain kepada Agen yang fokus pada penalaran lengkap dengan dokumen bisnis dan kriteria verifikasi](https://static-docs.nocobase.com/studio-en-req-dispatch-20261111-normal-2x.webp)

**AI berhenti dan bertanya ketika menemukan celah aturan bisnis**: Saat menyusun desain, Agen mendapati bahwa kebijakan pengadaan yang ada hanya menyebutkan "pesanan di atas $50.000 memerlukan persetujuan manajer pengadaan" dan belum mengatur pesanan di bawah $50.000 untuk pemasok tingkatan C. Alih-alih menebak, Lead Agent memindahkan tugas ke status **Blocked** dan memunculkan kartu **Needs you** di bagian atas **My Tasks**.

Jordan membalas dengan keputusan bisnis yang jelas (jika Anda ragu terhadap suatu pertimbangan, minta Agen mencantumkan opsi beserta kelebihan dan kekurangannya sebelum memutuskan):

> Semua pesanan dari pemasok tingkatan C memerlukan persetujuan, berapa pun nilainya. Pemasok lainnya tetap mengikuti ambang nominal yang berlaku.

![Kartu Needs you mencantumkan aturan bisnis yang menunggu konfirmasi dari penanggung jawab](https://static-docs.nocobase.com/studio-en-req-blocked-20261111-normal-2x.webp)

Begitu Jordan membalas, Lead Agent langsung melanjutkan tugas dan menugaskan implementasi kepada Agen Pelaksana.

## Pengembangan

Agen Pelaksana bekerja di ruang kerja dan branch tugas yang terisolasi pada runtime. Agen membangun di atas kapabilitas data, izin, dan persetujuan NocoBase untuk mengimplementasikan perhitungan skor, pembaruan daftar pemasok, serta pemeriksaan persetujuan pesanan, menambahkan pengujian otomatis, lalu membuka PR.

![Detail tugas menampilkan status eksekusi aktif, catatan pengiriman, dan seluruh aktivitas kolaborasi](https://static-docs.nocobase.com/v3/studio/task-detail-en-20261225.webp)

Begitu PR terbuka, pemeriksaan otomatis yang dikonfigurasi pada repositori langsung berjalan. Jika eksekusi pengujian pertama mendeteksi bahwa "pemasok baru memiliki tingkatan kosong alih-alih default ke tingkatan B", Lead Agent langsung mengirim log kegagalan kembali ke Agen Pelaksana hingga semua pemeriksaan lulus—tanpa manusia perlu menunggui terminal.

## Tinjauan dan penerimaan

Setelah pemeriksaan otomatis lulus, Lead Agent menugaskan model dari **penyedia lain** untuk menjalankan tinjauan independen lintas model terhadap PR tersebut, berfokus pada rumus penilaian, risiko eskalasi izin, kasus tepi, dan cakupan pengujian guna menangkap titik buta dari satu model saja.

![Agen Pelaksana memperbaiki temuan pemeriksaan dan model dari penyedia lain menyelesaikan tinjauan independen](https://static-docs.nocobase.com/studio-en-review-thread-20261111-normal-2x.webp)

Setelah pemeriksaan dan tinjauan sama-sama lulus, tugas berpindah ke status **In Review** disertai laporan pengiriman yang merangkum perubahan bisnis, hasil verifikasi, serta butir apa pun yang belum terverifikasi.

![Laporan pengiriman merangkum perubahan bisnis dan hasil verifikasi agar penanggung jawab dapat melakukan merge atau mengembalikan tugas](https://static-docs.nocobase.com/studio-en-req-accept-20261111-normal-2x.webp)

**Lulus pengujian otomatis tidak menjamin perilaku bisnis sudah tepat—selalu verifikasi sendiri di pratinjau langsung**:

1. **Uji alur inti di pratinjau PR**: Buka pratinjau PR langsung dari halaman tugas dan pastikan antarmukanya sesuai dengan prototipe HTML yang telah disetujui (lihat [Pratinjau PR](../configure/pr-previews.md)).
2. **Beralih ke peran bisnis yang sebenarnya untuk memeriksa izin**: Jangan hanya mengeklik sebagai administrator lalu langsung merge. Jordan masuk sebagai staf pembelian biasa untuk mengajukan pesanan uji $10.000 bagi pemasok tingkatan C (memastikan alurnya masuk ke persetujuan manajer pengadaan) serta pesanan $10.000 bagi pemasok tingkatan A (memastikan alurnya langsung lolos), lalu memeriksa apakah peran terbatas dapat melihat atau mengedit kolom skor.
3. **Kembalikan dengan fakta konkret**: Jika ada yang berperilaku tidak sesuai, klik **Send back** dan sebutkan empat hal—**akun yang digunakan, langkah yang dilakukan, hasil yang benar-benar terlihat, dan hasil yang diharapkan**. Hindari catatan samar seperti "ini salah"; umpan balik faktual biasanya memungkinkan Agen memperbaikinya dalam satu kali pengerjaan.

![Kartu pratinjau PR menampilkan status build, tautan pratinjau, dan kredensial login](https://static-docs.nocobase.com/studio-en-req-preview-20261111-normal-2x.webp)

Setelah semuanya sesuai, Jordan mengklik **Merge**. PR digabungkan ke branch utama dan status tugas otomatis berubah menjadi **Done**. Lihat [Penerimaan dan merge](../use/accept.md) serta [Memantau progres](../use/follow-progress.md) untuk detailnya.

## Rilis dan penyimpanan pengetahuan

Setelah merge, CI repositori men-deploy perubahan terbaru ke lingkungan pengujian. Di **Releases**, pimpinan proyek meninjau tugas yang menunggu rilis dan memasukkannya ke **v1.4.0**. Begitu tim men-deploy **v1.4.0** ke server produksi mereka sendiri dan mencatat versi produksi tersebut kembali di Studio, permintaan ini tercatat jelas sudah tayang. Lihat [Rilis](../release/overview.md).

![Releases menghubungkan lingkungan pengujian, v1.4.0, dan catatan versi produksi](https://static-docs.nocobase.com/studio-en-supplier-releases-20261111-normal-2x.webp)

Sementara itu, aturan yang telah dikonfirmasi ("semua pesanan pemasok tingkatan C memerlukan persetujuan berapa pun nilainya") beserta sumber bobot penilaian ditulis ke [Project Memory](../project/project-memory.md) dan ikut di-merge bersama PR, sementara kebijakan jangka panjang dan dokumen referensi disimpan di [Basis Pengetahuan](../project/knowledge-base.md). Lain kali saat seseorang meminta "sesuaikan termin pembayaran berdasarkan tingkatan pemasok", tim agen akan otomatis menggunakan kembali aturan-aturan ini—meski penanggung jawab tugas atau model yang dipakai sudah berganti.

![Project Memory menyimpan aturan persetujuan tingkatan C dan sumber bobot penilaian](https://static-docs.nocobase.com/studio-en-supplier-memory-20261111-normal-2x.webp)
