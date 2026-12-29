---
title: Menyerahkan permintaan ke tim agen
metaDescription: "Gunakan permintaan opname perangkat untuk mengikuti alur lengkap sebuah issue di Studio, mulai dari pengajuan, memulai, penugasan, dan menjawab pertanyaan hingga pemeriksaan dan tinjauan, penerimaan, serta merge."
deprecated: true
---

Manajer aset memiliki permintaan baru: perangkat dihitung satu kali setiap kuartal, dan selama ini pekerjaan tersebut dilakukan dengan mengekspor lembar sebar lalu mencentang satu per satu secara manual, sehingga mudah terlewat. Halaman ini menyerahkan permintaan tersebut ke tim agen dan mengikuti perjalanannya dari saat diajukan hingga di-merge.

Di Studio, sebuah permintaan direpresentasikan sebagai issue. Hanya dua status yang memerlukan keputusan manusia, yaitu Blocked (Anda menjawab) dan In review (Anda menerima). Lead Agent menggerakkan issue melewati status lainnya. Untuk arti setiap status, lihat [Status issue dan izin](../studio/admin/members-and-roles.md).

![Papan issue: satu kolom untuk setiap status](https://static-docs.nocobase.com/20261028201236304.png)

## 1. Ajukan permintaan dan ubah menjadi issue

Di **My sessions**, mulai [percakapan Runner Agent](../studio/join/runner-agent.md), pilih Agen yang tersedia, lalu pilih itam-lite sebagai proyeknya sebelum mengirim pesan pertama:

```prompt
Manajer aset melakukan opname perangkat setiap kuartal. Berikut yang saya inginkan:
- Manajer aset memulai opname dan memilih perangkat mana saja yang tercakup.
- Dukungan TI memeriksa setiap perangkat: apakah perangkat ada, apakah lokasinya sesuai, dan apakah pemegangnya sesuai. Jika tidak, catat kondisi sebenarnya.
- Saat opname selesai, sistem menghasilkan ringkasan: berapa perangkat yang dihitung, berapa yang sesuai, dan setiap selisih dicantumkan satu per satu.
Tanyakan kepada saya hal apa pun yang belum jelas sebelum membuat issue.
```

Agen mengajukan beberapa pertanyaan. Anda memutuskan: cakupan dipilih berdasarkan lokasi, permintaan perangkat tidak dibatasi selama opname berlangsung, dan karyawan tidak dapat melihat opname. Agen menuliskan keputusan ini ke dalam deskripsi issue serta skenario penerimaannya, lalu membuat `ITAM-12 Device stocktake`.

<!-- TODO screenshot (English interface, browser width 1440): discussing the device stocktake in My sessions; after the agent asks and you answer, the session lists the created ITAM-12 issue and the Start button -->

**Selesai jika**: proyek itam-lite memiliki issue "Device stocktake", dan deskripsinya memuat aturan yang Anda putuskan beserta skenario penerimaannya.

## 2. Mulai

Klik **Start** di sesi tersebut. Status issue berpindah ke In progress. Lead Agent mula-mula menugaskan satu agen menyusun rencana (dua tabel baru, yaitu stocktakes dan stocktake items, dua status, serta izin untuk dua peran), lalu menyerahkannya ke agen lain untuk mengembangkan fitur di branch `agent/ITAM-12`, menulis pengujian, mengambil tangkapan layar, dan membuka PR.

Bagian **Now** dan **Up next** di bagian atas halaman issue menunjukkan siapa yang sedang bekerja dan apa langkah berikutnya, sedangkan **Activity** mencatat setiap serah terima. Untuk menambahkan kebutuhan, tulis komentar pada issue. Lihat [Memantau progres](../studio/use/follow-progress.md).

<!-- TODO screenshot (English interface, browser width 1440): the top of the ITAM-12 issue page, with Now showing the developing agent at work and Up next saying that after development it goes to another vendor for review -->

**Selesai jika**: issue berstatus In progress dan pelaksananya adalah Lead Agent.

## 3. Jawab pertanyaan

Saat menyusun rencana, agen menemui pertanyaan bisnis yang perlu diputuskan manusia: ketika opname menemukan selisih, apakah daftar perangkat harus diperbarui secara otomatis? Issue berpindah ke status Blocked dan ditandai **Needs your reply** di **My issues**.

![Issue yang terblokir: kartu Needs you menampilkan hal yang perlu Anda putuskan](https://static-docs.nocobase.com/20261028203035957.png)

Buka issue lalu klik **Reply**:

```text
Jangan perbarui daftar perangkat secara otomatis. Saat opname selesai, cantumkan daftar selisihnya, lalu manajer aset mengonfirmasinya satu per satu. Hanya yang sudah dikonfirmasi yang memperbarui daftar perangkat.
```

Lihat [Menjawab pertanyaan para agen](../studio/use/follow-progress.md).

**Selesai jika**: issue kembali ke status In progress.

## 4. Pemeriksaan dan tinjauan

Setelah PR terbuka, CI berjalan terlebih dahulu, lalu agen dari penyedia model lain meninjaunya. Agen pengembang memperbaiki setiap masalah yang ditemukan dan PR ditinjau kembali. Baru setelah semuanya lulus, pekerjaan tersebut diteruskan kepada Anda. Lihat [Pemeriksaan dan tinjauan](../studio/use/accept.md).

## 5. Terima dan merge

Issue berpindah ke status In review dan ditandai **Needs your acceptance** di **My issues**. Baca laporan pengiriman serta tangkapan layarnya, lalu buka pratinjau dari halaman issue dan coba sebagai administrator awal: sebagai manajer aset, mulai opname berdasarkan lokasi; beralih ke dukungan TI dan periksa beberapa perangkat, dengan sengaja memasukkan satu perangkat berlokasi salah; akhiri opname, lalu periksa apakah hasilnya mencantumkan selisih tersebut dan apakah daftar perangkat tetap tidak berubah. Lihat [Menerima tugas](../studio/use/accept.md).

![Laporan pengiriman dan tangkapan layar yang dilampirkan agen pengembang](https://static-docs.nocobase.com/20261028203712314.png)

![Pratinjau PR: halaman issue menampilkan nama pengguna dan kata sandi administrator awal](https://static-docs.nocobase.com/20261028204209835.png)

Jika semuanya berjalan sesuai harapan, klik **Merge**. Jika belum, klik **Send back for changes** lalu jelaskan apa yang perlu diubah.

![Issue yang sedang ditinjau: tombol Merge pada kartu Needs you](https://static-docs.nocobase.com/20261028201509073.png)

Untuk issue yang menjadi perhatian Anda, klik ikon bintang di pojok kanan atas untuk mengikutinya agar tampil di bagian paling atas **My issues**.

![Mengikuti sebuah issue](https://static-docs.nocobase.com/20261029152227386.png)

**Selesai jika**: issue berstatus Done, dan fitur opname perangkat telah di-merge ke branch default itam-lite.
