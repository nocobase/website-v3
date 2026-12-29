---
title: Versi dan rilis
description: Pelajari apa itu versi persetujuan, cara mengaktifkan persetujuan, memverifikasi sebelum digunakan, beralih, rollback dan menghapus versi, mengirimkannya dengan Git ke tiap lingkungan, serta menyinkronkan perubahan online.
---

NocoBase 3 mengemas field formulir, izin node, diagram alur, aturan penangan, penimpaan notifikasi, dan hook data bisnis dari setiap persetujuan menjadi satu versi yang independen.

Saat persetujuan diubah, perubahan masuk ke versi baru tanpa memengaruhi versi yang sedang aktif, lalu administrator meninjau dan memilih untuk mengaktifkannya. Permohonan yang sudah dimulai tetap selesai mengikuti versi aslinya.

<span id="version-states"></span>
## Status versi

Satu persetujuan dapat memiliki beberapa versi:

| Status | Arti |
| --- | --- |
| Current | Permohonan baru mengikuti versi ini; hanya satu versi yang aktif pada satu waktu |
| Candidate | Siap digunakan, belum diaktifkan sebagai versi saat ini |
| Used | Pernah menerima permohonan; tidak dapat diedit, tetapi masih dapat digunakan kembali |

Setelah sebuah versi menerima permohonan, versi tersebut tidak dapat diubah lagi. Permohonan yang sedang berjalan selesai mengikuti aturannya, dan aturan dari permohonan yang sudah selesai tetap dapat dilihat kembali. Saat Anda perlu melakukan perubahan:

- **Pro**: klik **Copy as new version** lalu ubah salinannya.
- **Community**: minta Agen lokal mengubah persetujuan di repositori. Merilisnya kembali akan menghasilkan versi kandidat baru.

![Riwayat versi: V2 adalah draf yang menunggu digunakan, dengan tindakan untuk membandingkan, menyalin, mengekspor, menggunakan, atau menghapusnya, sedangkan V1 adalah versi aktif](https://static-docs.nocobase.com/v3/manual/foundation/approvals/version-history-20261225.webp)

<span id="enable-an-approval"></span>
## Mengaktifkan persetujuan

**Enable** menentukan apakah persetujuan dapat dimulai. **Use this version** menentukan versi mana yang diikuti permohonan baru. Keduanya dikontrol secara terpisah.

- Pada persetujuan yang baru dibuat, V1 otomatis menjadi versi saat ini. Tinjau isinya lalu klik **Enable** di bagian header agar orang lain dapat memulainya. Di Pro, Anda dapat melakukan keduanya sekaligus dengan mencentang **Also enable this approval flow** saat mengonfirmasi penggunaan V1.
- Menonaktifkan persetujuan hanya menghentikan permohonan baru. Permohonan yang sedang berjalan tetap berlanjut hingga selesai.

![Dialog konfirmasi Pro saat V1 digunakan untuk pertama kalinya, dengan opsi Also enable this approval flow dicentang](https://static-docs.nocobase.com/v3/manual/foundation/approvals/enable-version-20261225.webp)

## Verifikasi sebelum digunakan

Sebelum menggunakan versi baru, pastikan versi tersebut bekerja sesuai kebutuhan Anda:

- **Community**: minta Agen lokal memeriksa persetujuan dan menjalankan pengujian otomatis, lalu tinjau diff dan hasil pengujian yang dilaporkannya.
- **Pro**: selesaikan tiga langkah berikut di desainer.

1. **Simulasikan**: masukkan data yang umum untuk melihat langkah mana saja yang dilalui dan siapa yang menanganinya. Simulasi tidak membuat permohonan nyata.
2. **Jalankan pengujian**: buka **More actions › Test results**, klik **Run tests**, lalu pastikan tidak ada yang gagal.
3. **Bandingkan**: di **Version history**, klik **Compare with current** di samping versi baru untuk meninjau perubahan pada alur, penangan, dan akses data.

![Membandingkan V2 dengan V1: perubahan dikelompokkan menurut node, pengaturan, teks, dan file](https://static-docs.nocobase.com/v3/manual/foundation/approvals/compare-versions-20261225.webp)

Jika semuanya sudah tepat, klik **Use this version**.

<span id="switch-and-roll-back"></span>
## Beralih dan rollback

Beralih versi maupun rollback bekerja dengan cara yang sama. Keduanya memerlukan izin "Manage approval flows", dan Agen tidak dapat melakukannya untuk Anda:

1. Buka **Version history** persetujuan lalu temukan versi kandidat atau versi sebelumnya yang diinginkan.
2. Tinjau perubahan, penangan, dan hasil pengujian.
3. Klik **Use this version** lalu konfirmasi.

Permohonan yang dimulai sejak saat itu akan mengikuti versi tersebut. Formulir pengajuan yang sudah telanjur terbuka baru akan menggunakan versi baru setelah halaman dimuat ulang.

Sebelum Anda mengonfirmasi, Pro menampilkan daftar perubahan dari versi saat ini, data bisnis apa saja yang dibaca atau ditulis, serta hasil pengujian terbaru:

![Dialog konfirmasi Pro setelah mengklik Use this version, memuat hasil pengujian dan ringkasan perubahan dari versi saat ini](https://static-docs.nocobase.com/v3/manual/foundation/approvals/use-version-20261225.webp)

Di Community, versi sebelumnya yang membaca atau menulis data bisnis mungkin menampilkan keterangan bahwa versi perlu di-build ulang. Beri tahu Agen lokal:

```prompt
Kembalikan persetujuan klaim biaya ke isi V1, periksa, lalu build ulang. Saya ingin menggunakan versi tersebut kembali.
```

Setelah dirilis lagi, aktifkan versi tersebut melalui riwayat versi.

## Menghapus versi

- Anda dapat menghapus versi kandidat yang belum pernah digunakan, tetapi tidak dapat menghapus versi saat ini atau versi yang sudah memiliki permohonan.
- Menghapus versi kandidat yang berasal dari deployment berarti membatalkan pengiriman tersebut; versi itu tidak akan muncul lagi setelah restart. Untuk mendapatkannya kembali, minta Agen membuat perubahan dan merilis ulang.
- Anda juga dapat menghapus seluruh persetujuan jika belum memiliki permohonan. Apabila persetujuan masih ada di repositori, proses start berikutnya akan mengimpornya kembali, jadi minta Agen menghapusnya di repositori juga.

<span id="git-delivery"></span>
## Pengiriman Git

Persetujuan berada di dalam repositori yang sama dengan bagian lain aplikasi dan dirilis bersamanya. Kedua edisi bekerja dengan alur yang sama:

1. **Ubah**: Agen lokal mengubah persetujuan, lalu memeriksa dan mengujinya.
2. **Gabungkan**: tinjau diff dan hasil pengujian, lalu commit dan merge.
3. **Deploy**: saat aplikasi berjalan, persetujuan yang berubah menjadi versi kandidat, sedangkan persetujuan baru menjadi V1.
4. **Gunakan**: manusia meninjaunya di lingkungan target, lalu menggunakan versi kandidat atau mengaktifkan persetujuan baru tersebut.

Pengiriman mengikuti tiga aturan:

- **Semua tiba sebagai kandidat**: proses deployment hanya membuat versi kandidat dan tidak pernah mengubah versi yang sedang digunakan. Persetujuan yang tidak berubah tidak membuat versi baru.
- **Penangan terpisah di setiap lingkungan**: alur dirilis bersama kode, sedangkan penangan ditetapkan di masing-masing lingkungan.
- **Perubahan online dikembalikan terlebih dahulu**: sinkronkan persetujuan yang diubah di desainer kembali ke repositori sebelum rilis berikutnya.

### Aturan impor saat startup

Menjalankan `pnpm build` secara otomatis memeriksa ulang dan mengemas seluruh persetujuan—Anda tidak perlu menjalankan perintah rekayasa secara manual (untuk perintah build dan verifikasi, lihat [Referensi developer › Perintah lokal dan verifikasi build](reference/cli.md#perintah-rekayasa-lokal-dan-verifikasi-build)). Setiap kali aplikasi dimulai, aplikasi secara otomatis memeriksa setiap persetujuan di direktori deployment:

- **Persetujuan baru**: diimpor sebagai V1 dan ditetapkan sebagai versi saat ini, namun tetap nonaktif.
- **Kiriman yang berubah**: membuat kandidat baru (atau menggunakan kembali kandidat yang identik) tanpa mengubah versi saat ini.
- **Kiriman yang tidak berubah**: dilewati; perubahan yang hanya menyentuh commit atau pengujian tidak membuat versi baru.
- **Persetujuan yang gagal**: dicatat saat startup sementara versi saat ini tetap utuh dan persetujuan lain tetap dilanjutkan.

Menghapus kandidat kiriman akan membatalkan kiriman tersebut sehingga restart tidak membuatnya kembali. Pro menampilkan hasil impor di bawah **Git deliveries**; Community memeriksa log startup atau menjalankan `nocobase-app approvals versions list <key> --json`.

### Melihat riwayat pengiriman

<span class="edition-badge professional" title="Tersedia di edisi Professional dan Enterprise">Professional+</span>

Perluas **Git deliveries** di **Version history** untuk melihat waktu, commit, dan versi yang dihasilkan dari setiap deployment. Jika tidak ada versi yang dibuat, alasannya akan ditampilkan.

![Riwayat versi dengan Git deliveries diperluas: versi kandidat hasil impor di bagian atas, dengan V3 menunggu digunakan dan V2 yang aktif di bawahnya](https://static-docs.nocobase.com/v3/manual/foundation/approvals/git-deliveries-20261225.webp)

<span id="handlers-in-several-environments"></span>
### Penangan di beberapa lingkungan

Alur dirilis bersama aplikasi, sementara penangan dipilih di masing-masing lingkungan. Misalnya, akun uji menyetujui di lingkungan pengujian, sedangkan manajer sebenarnya menyetujui di lingkungan produksi.

- **Utamakan peran**: saat seseorang bergabung atau berganti jabatan, Anda cukup menyesuaikan anggota perannya tanpa mengubah alur.
- **Jika harus menunjuk orang tertentu**: di Pro, pengguna dengan izin "Configure approval participants" memilihnya di desainer lingkungan tersebut. Di Community (atau dari terminal), tetapkan penangan pada versi yang belum digunakan melalui [CLI Aplikasi](../cli-and-mcp.md).
- **Jangan simpan akun nyata di repositori**: cantumkan akun uji saja di `env.json` (gunakan nama pengguna uji yang jelas berbeda dari akun produksi nyata agar tidak pernah cocok secara tidak sengaja).

Orang yang sudah dipilih secara online akan tetap dipertahankan; rilis hanya mengisi langkah yang masih kosong. Versi yang kekurangan penangan tidak dapat digunakan. Sebelum mengaktifkan versi kiriman, periksa penangannya:

- **Pro (atau Agen yang terhubung ke CLI Aplikasi)**: minta Agen menjalankan pemeriksaan hanya-baca untuk mencari akun yang belum terisi atau nonaktif:

  ```prompt
  Periksa versi kandidat dari persetujuan pembelian peralatan. Apakah ada langkah yang belum memiliki penangan, atau terhubung ke akun yang salah maupun nonaktif? Periksa saja, jangan ubah apa pun, dan cantumkan hal yang perlu saya tangani.
  ```

- **Community melalui CLI Aplikasi**: masuk ke `nocobase-app` untuk lingkungan target, cari ID pengguna, periksa `revision` versi serta langkah yang belum terisi (periksa juga `unknownUsers` di log startup), lalu tetapkan penangan:

  ```bash
  nocobase-app approvals people list --q mike
  nocobase-app approvals versions get expense-claim 2 --json
  nocobase-app approvals versions env set expense-claim 2 --revision 0 --nodes '{"mgr":{"users":["<user ID>"]}}'
  ```

### Menyinkronkan perubahan online

<span class="edition-badge professional" title="Tersedia di edisi Professional dan Enterprise">Professional+</span>

Perubahan yang dibuat di desainer tidak otomatis tertulis kembali ke repositori. Menggunakan versi kandidat dari rilis berikutnya secara langsung akan menimpa perubahan online, jadi kembalikan perubahan tersebut ke repositori terlebih dahulu.

**Dari produksi**

1. Di produksi, buka versi saat ini lalu klik **More actions › Export package** untuk mengunduh file ZIP.
2. Letakkan file tersebut di direktori sumber aplikasi lalu kirimkan prompt berikut ke Agen lokal:

   ```prompt
   Ini adalah persetujuan klaim biaya yang diekspor dari produksi. Bandingkan dengan versi di repositori dan gabungkan perubahan online-nya, tanpa membawa akun nyata mana pun. Setelah itu periksa dan jalankan pengujian, lalu beri tahu saya bagian mana yang berbeda dan bagaimana Anda menyelesaikan konfliknya.
   ```

3. Tinjau diff, gabungkan dan rilis, lalu gunakan versi kandidat baru tersebut di produksi.

Menghubungkan lingkungan pengembangan langsung ke basis data produksi untuk melakukan penggabungan tidak disarankan.

**Dari basis data pengembangan lokal**

Ketika alur diedit melalui desainer di aplikasi lokal, beri tahu Agen lokal:

```prompt
Saya mengubah persetujuan klaim biaya di desainer aplikasi lokal saya. Sinkronkan versi saat ini kembali ke repositori tanpa menghilangkan perubahan yang sudah ada di sana.
```

Agen menggunakan `pull` di balik layar untuk membawa versi tersebut ke dalam repositori, dan `push` untuk menulis perubahan repositori kembali ke basis data pengembangan lokal—Anda tidak perlu menjalankan perintah tersebut secara manual. Jika kedua sisi sama-sama berubah, Agen akan mencantumkan konflik agar tim Anda dapat memutuskan bagian mana yang dipertahankan. Untuk perintah sinkronisasi manual, lihat [Referensi developer › Menyinkronkan file lokal dengan sebuah versi](reference/cli.md#menyinkronkan-file-lokal-dengan-sebuah-versi).
