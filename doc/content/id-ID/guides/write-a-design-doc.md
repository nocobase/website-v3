---
title: Tulis dokumen desain sistem terlebih dahulu
metaDescription: "Diskusikan desain ITAM bersama agen dan simpan dokumen desainnya di repositori, lalu jelaskan setiap permintaan berikutnya dalam bahasa bisnis—mencakup siapa penggunanya, apa yang dilakukan, dan aturannya."
---

Jangan meminta agen menghasilkan seluruh sistem dalam satu kalimat. "Bangun sistem manajemen aset TI" menyisakan puluhan pertanyaan bisnis yang belum terjawab, sehingga agen hanya bisa menebak untuk Anda. Diskusikan desainnya bersama agen terlebih dahulu, tuliskan sebagai dokumen di repositori, lalu jadikan dasar untuk setiap permintaan berikutnya.

## 1. Diskusikan desain bersama agen

Mulai sesi baru di direktori `itam-lite`:

```prompt
Saya ingin membangun sistem manajemen aset TI yang ringkas. Jangan tulis kode dulu; mari kita rancang desainnya bersama terlebih dahulu.
Ada tiga peran: karyawan mengajukan permintaan perangkat, manajer aset menyetujuinya, dan dukungan TI menyerahkan perangkat serta mencatatnya di daftar perangkat.
Tanyakan hal-hal yang perlu saya putuskan, satu kelompok pertanyaan sekaligus, lengkap dengan rekomendasi Anda untuk setiap poin.
```

Agen mengajukan satu kelompok pertanyaan pada satu waktu. Tutorial ini menyepakati keputusan berikut:

| Pertanyaan agen | Keputusan |
| --- | --- |
| Field apa saja yang dimiliki perangkat? Apakah nomor aset dan nomor seri bersifat unik? | Nomor aset wajib dan unik; nomor seri bersifat opsional |
| Permintaan mana yang memerlukan persetujuan? | Laptop dan ponsel memerlukan persetujuan; demikian pula permintaan dari pengguna yang sudah menggunakan 2 perangkat. Administrator dapat menyesuaikan kedua aturan ini |
| Siapa yang menyetujui dan siapa yang menyerahkan perangkat? | Manajer aset mana pun dapat menyetujui, kecuali permintaannya sendiri; dukungan TI memilih perangkat yang tersedia di stok untuk diserahkan |
| Apa yang dapat dilihat karyawan? | Hanya permintaannya sendiri dan perangkat yang ditugaskan kepadanya |
| Apa yang berada di luar cakupan versi ini? | Pembelian, perbaikan, opname perangkat, pemusnahan, pengembalian, persetujuan bertingkat, serta impor dan ekspor |
| Apakah ada design system perusahaan? | Tidak, gunakan konvensi desain bawaan NocoBase 3 |

Jika Anda memiliki design system perusahaan (warna, fon, aturan komponen), letakkan berkasnya di repositori dan beri tahu agen pada tahap ini.

## 2. Tuliskan ke dalam dokumen

```prompt
Tuliskan desain yang telah disepakati ke dalam docs/design.md: peran, data, alur kerja, halaman, izin, ditambah rencana pengiriman bertahap beserta kriteria penerimaan untuk tiap langkah.
Daftarkan dokumen tersebut di AGENTS.md: baca sebelum melakukan perubahan bisnis apa pun; jika suatu permintaan mengubah desain, perbarui dokumennya terlebih dahulu baru ubah kodenya.
```

Dokumen yang ditulis agen tersedia di [docs/design.md](https://github.com/nocobase/docs-examples-v3/blob/main/apps/itam-lite/docs/design.md) pada repositori contoh. Bagian terakhirnya membagi pengembangan menjadi tiga langkah, yang merupakan tiga halaman berikutnya dalam tutorial ini:

| Langkah | Hasil | Selesai jika |
| --- | --- | --- |
| 1 Daftar perangkat | Tabel perangkat, API, dan halaman | Anda dapat membuat, mengedit, dan mencari perangkat; nomor aset duplikat menampilkan pesan di samping input; data tetap tersimpan setelah halaman dimuat ulang |
| 2 Permintaan dan persetujuan | Permintaan, alur kerja, notifikasi, manajemen alur kerja | Permintaan laptop disetujui lalu diserahkan oleh dukungan TI, dan perangkat berubah menjadi In use di daftar perangkat; permintaan monitor langsung menuju Ready to issue; pihak terkait menerima pesan dalam aplikasi |
| 3 Peran dan izin | Tiga peran beserta cakupan datanya | Saat masuk dengan masing-masing dari ketiga akun, apa yang terlihat dan dapat dilakukan sesuai dengan matriks izin; pemanggilan API di luar izin peran ditolak |

Baca keseluruhan dokumen dan minta agen memperbaiki hal-hal yang belum sesuai.

Untuk proses yang lebih terstruktur, Anda dapat menggunakan [OpenSpec](https://github.com/Fission-AI/OpenSpec) (setiap perubahan ditulis sebagai proposal, desain, dan daftar tugas) atau [superpowers](https://github.com/obra/superpowers) (curah pendapat, lalu rencana, lalu eksekusi).

## 3. Cakup tiga poin di setiap permintaan berikutnya

Dokumen desain mencakup keseluruhan sistem. Satu permintaan spesifik mencakup tiga poin dalam bahasa bisnis:

- Siapa yang menggunakannya.
- Apa yang harus dilakukan.
- Aturannya: siapa boleh melakukan apa, dan data mana yang tidak boleh disentuh.

Permintaan yang sama, ditulis dengan dua cara:

```prompt
Perangkat harus bisa dikembalikan.
```

```prompt
Tambahkan aksi "Return" pada daftar perangkat.
Dukungan TI mengklik Return pada perangkat yang berstatus In use lalu mengisi lokasi pengembalian; status perangkat berubah menjadi In stock dan penggunanya dikosongkan.
Hanya dukungan TI dan manajer aset yang dapat mengembalikan perangkat, bukan karyawan. Perangkat berstatus In stock, In repair, atau Retired tidak dapat dikembalikan.
```

Dengan cara pertama, agen harus menebak siapa yang boleh mengembalikan perangkat dan bagaimana statusnya berubah. Dengan cara kedua, agen langsung mengikutinya tanpa menebak, dan rencananya menjadi jauh lebih jelas.

Untuk permintaan yang lebih besar, minta agen menyusun rencana terlebih dahulu dan baru mulai setelah Anda mengonfirmasi:

```prompt
Jangan ubah kode dulu. Buat daftar bagian mana saja yang disentuh perubahan ini, pertanyaan yang perlu saya putuskan, dan cara Anda memverifikasinya.
```

Untuk panduan menulis permintaan dan menerima hasilnya, lihat [Melanjutkan pengembangan aplikasi Anda](../getting-started/develop-your-first-app.md#refine-and-continue-developing).

**Selesai jika**: repositori memiliki `docs/design.md`, dokumen tersebut terdaftar di indeks dalam `AGENTS.md`, dan bagian akhirnya memuat rencana pengiriman bertahap beserta kriteria penerimaan untuk setiap langkah.
