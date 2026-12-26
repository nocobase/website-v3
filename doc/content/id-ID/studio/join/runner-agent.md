---
title: Sesi Saya
metaDescription: "Diskusikan topik bisnis bersama Runner Agent di Studio, buat dan pantau tugas terkait dari satu percakapan, periksa langkah eksekusi dan skills, serta bagikan snapshot baca-saja."
---

**My Sessions** memungkinkan Anda berdiskusi langsung di antarmuka web Studio bersama agen coding (Runner Agent) yang berjalan di runtime terhubung. Selain merumuskan satu permintaan, pola penggunaan yang paling umum adalah **mendedikasikan satu sesi untuk satu topik bisnis dan memantau seluruh tugas terkait dari sana**: menelusuri basis kode bersama, menyepakati aturan atau membuat prototipe HTML, memecahnya menjadi beberapa tugas terstruktur dalam satu langkah, lalu tetap berada di utas yang sama untuk mengecek progres keseluruhan, membuka hambatan keputusan, dan memverifikasi hasil akhir.

Sebelum memulai, tim Anda memerlukan minimal satu [runtime](../configure/runtimes.md) yang online dan satu [Agen](../configure/agents.md) yang aktif.

## Memulai sesi

1. Buka **My Sessions** dari bilah samping kiri, klik tombol sesi baru (`+`), lalu pilih Agen.
2. Jika diskusi melibatkan basis kode tertentu, **pilih proyek target di bawah kolom pesan sebelum mengirim pesan pertama** (pilihan proyek akan terkunci setelah pesan pertama dikirim; mulai sesi baru untuk membahas proyek lain).
3. Tulis permintaan atau pertanyaan Anda lalu kirim. Anda dapat melampirkan teks, gambar, atau berkas; pesan yang dikirim saat Agen masih menjawab akan masuk antrean secara otomatis.

![Mulai percakapan baru di My Sessions dengan memilih Agen dan proyek](https://static-docs.nocobase.com/v3/studio/sessions-start-en-20261225.webp)

```prompt
Jelaskan bagaimana penilaian pemasok saat ini dihitung di proyek ini. Paparkan aturan yang ada terlebih dahulu tanpa mengubah kode apa pun.
```

Mengklik **Ask Agent** di pojok kanan atas halaman proyek atau tugas mana pun akan membuka sesi yang sudah memuat konteks halaman tersebut.

## Mengganti Agen atau runtime

Anda dapat menyesuaikan sumber daya eksekusi di tengah sesi sambil mempertahankan seluruh riwayat percakapan dan tugas tertaut:

- **Memilih runtime**: Klik nama runtime di sebelah kolom pesan, pilih mesin online lain, lalu konfirmasi. Jika masih ada perubahan lokal yang belum di-push di mesin sebelumnya, minta Agen mendorong branch tersebut sebelum berpindah.
- **Mengganti Agen**: Tunggu hingga giliran saat ini dan pesan dalam antrean selesai, lalu ganti ke model atau alat coding lain.
- **Runtime asal offline**: Secara default, sesi akan menunggu mesin asal kembali online, atau Anda dapat mengklik **Switch runtime** untuk langsung berpindah ke runner lain yang tersedia.
- **Tidak ada Agen yang tersedia**: Pastikan ada runtime yang online, alat coding sudah login, dan Agen target sudah diaktifkan.

## Membuat tugas dari sesi

Setelah aturan bisnis, kriteria penerimaan (serta prototipe HTML jika ada) disepakati, minta Runner Agent mengubah hasil diskusi menjadi satu atau beberapa tugas terstruktur:

```prompt
Ubah perubahan penilaian pemasok dan aturan persetujuan pesanan yang sudah disepakati menjadi tugas terpisah, dan biarkan belum dimulai dulu.
```

![Diskusikan kebutuhan bersama Runner Agent sementara panel kanan melacak tugas tertaut dan penggunaan](https://static-docs.nocobase.com/v3/studio/sessions-active-en-20261225.webp)

- **Tinjau dan mulai**: Periksa judul, aturan, dan kriteria penerimaan yang dihasilkan, lalu klik **Start** untuk menyerahkannya ke Lead Agent—atau biarkan di **Backlog** untuk dijalankan nanti.
- **Tautkan tugas yang sudah ada**: Ketik `#<task-ID>` di pesan untuk menarik tugas yang sudah ada ke dalam sesi (misalnya `#PM-308 #PM-302 #PM-303`). Anda juga dapat kembali ke sesi asal kapan saja dari panel properti tugas.
- **Sesi vs. tugas formal**: Runner Agent dapat memeriksa bahkan mengedit kode di dalam sesi (minta secara eksplisit jika ingin mendorong branch atau membuka PR), tetapi perubahan produk formal sebaiknya dibuat menjadi tugas agar melalui papan tim, tinjauan lintas model, serta proses [penerimaan dan merge](../use/accept.md).
- **Kredensial Git di sesi**: Saat proyek dipilih, Agen menggunakan **otorisasi Git pribadi → koneksi tim/organisasi** dan mengabaikan login Git lokal di host runner. Kredensial yang sudah ada di host runner hanya dipakai bila tidak ada proyek yang dipilih atau saat mengakses repositori yang tidak terhubung di Studio. Lihat [Urutan kredensial Git](../configure/git.md#git-credential-order).

## Memeriksa detail eksekusi

Buka ringkasan eksekusi di atas balasan Agen mana pun (misalnya "Ran 3 commands") untuk memeriksa setiap perintah yang dijalankan, detail pemanggilan alat, dan [Skills](../project/skills.md) mana yang dimuat Agen—sehingga Anda mudah memastikan kepatuhan terhadap konvensi tim. Bilah samping kanan terus meringkas konsumsi token dan estimasi biaya untuk sesi tersebut.

![Buka langkah eksekusi Agen untuk memeriksa perintah dan progres tugas tertaut](https://static-docs.nocobase.com/v3/studio/sessions-process-en-20261225.webp)

## Mengelola tugas tertaut

Saat satu topik bisnis mencakup beberapa tugas, Anda tidak perlu bolak-balik antara tampilan proyek dan daftar tugas—pantau semuanya langsung di **My Sessions**:

- **Progres topik terlihat sekilas**: Daftar sesi di sisi kiri menampilkan jumlah tugas tertaut tiap sesi beserta bilah status bersegmen (tiap segmen mencerminkan status satu tugas). Gunakan filter **Needs me** dan **In progress** di bagian atas untuk fokus pada topik yang sedang menunggu tindakan Anda.
- **Minta rangkuman langsung di obrolan**: Minta Runner Agent merangkum seluruh tugas tertaut dalam sesi—mana yang sudah selesai, mana yang sedang dikerjakan, dan mana yang menunggu keputusan atau penerimaan Anda—beserta rekomendasi langkah selanjutnya.
- **Pantau dan lompat dari bilah samping kanan**: Bilah samping kanan menampilkan setiap tugas yang tertaut ke topik beserta status terkininya (**In Review**, **In Progress**, **Done**, dan lainnya). Klik tugas mana pun untuk melihat detailnya, atau langsung buka halaman tugas lengkap untuk melihat pratinjau langsung, melakukan merge PR, atau memeriksa riwayat eksekusi.

## Membagikan snapshot

Secara default, sesi bersifat pribadi dan berjalan dengan izin akun Anda sendiri (tugas yang dibuat dari sesi mewarisi izin proyek seperti biasa). Jika Anda ingin rekan tim meninjau diskusi kebutuhan atau rangkuman pemecahan masalah, klik **More (`...`) › Share** di pojok kanan atas, lalu pilih anggota tertentu atau salin tautan berbagi:

![Bagikan snapshot sesi baca-saja kepada anggota terpilih atau salin tautannya](https://static-docs.nocobase.com/v3/studio/sessions-share-en-20261225.webp)

Penerima mendapatkan tampilan baca-saja atas percakapan hingga saat Anda membagikannya (tidak termasuk giliran yang masih berlangsung). Pesan setelahnya tidak ikut dibagikan secara otomatis; bagikan ulang kapan saja Anda ingin memperbarui snapshot.

## Mengarsipkan sesi

Arsipkan sesi yang sudah tidak aktif dengan tombol <kbd>E</kbd>, dan pulihkan kapan saja dari **Archived** di pojok kiri bawah. Secara default, Studio **menghapus sesi terarsip secara otomatis setelah 30 hari**. Simpan aturan bisnis dan keputusan jangka panjang di dalam tugas, [Basis Pengetahuan](../project/knowledge-base.md), atau [Project Memory](../project/project-memory.md).
