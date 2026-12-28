---
title: Melibatkan rekan bisnis
metaDescription: "Undang manajer aset ke Studio agar mereka dapat mengajukan permintaan dalam bahasa bisnis di My sessions serta menjawab pertanyaan, mengambil keputusan, dan menerima hasil di My issues tanpa perlu memasang agen."
deprecated: true
---

Permintaan opname perangkat datang dari manajer aset, tetapi Anda yang meneruskannya, menjawab pertanyaannya, dan menerima hasilnya. Halaman ini mengundang Xu Ning, sang manajer aset (rekan bisnis), untuk bergabung langsung ke proyek itam-lite: mengajukan permintaan melalui antarmuka web Studio, menjawab pertanyaan bisnis dari para agen, dan menerima hasilnya secara langsung, tanpa menulis kode maupun memasang agen.

## 1. Undang Xu Ning

Buka **Settings › Members**, klik **Invite members**, masukkan alamat email Xu Ning, pilih itam-lite di bagian **Projects**, lalu klik **Send invitations**. Lihat [Mengundang anggota](../studio/admin/members-and-roles.md).

![Mengundang anggota](https://static-docs.nocobase.com/20261030155133745.png)

Xu Ning membuka tautan undangan, mengisi nama dan kata sandi, lalu mengklik **Create account and join**. Lihat [Masuk dan pengaturan pribadi](../studio/admin/members-and-roles.md).

**Selesai jika**: Xu Ning muncul dalam daftar di **Settings › Members**.

## 2. Xu Ning mengajukan permintaan

Xu Ning membutuhkan fitur pensiun perangkat. Di Studio, Xu Ning membuka **My sessions**, mengklik **New session**, memilih mode **Runner Agent**, dan memilih itam-lite sebagai proyeknya:

```prompt
Ketika perangkat rusak atau terlalu tua, perangkat tersebut perlu dipensiunkan. Selama ini kami hanya menghapusnya dari daftar perangkat tanpa catatan apa pun. Berikut yang saya inginkan:
- Ketika dukungan TI menemukan perangkat yang perlu dipensiunkan, mereka mengajukan permintaan pensiun perangkat beserta alasan dan fotonya.
- Manajer aset menyetujuinya. Setelah disetujui, status perangkat berubah menjadi Retired, dan perangkat tidak lagi muncul dalam daftar perangkat yang dapat diminta.
- Untuk perangkat yang dipensiunkan, kami dapat melihat siapa yang mengajukan, siapa yang menyetujui, dan apa alasannya.
Tanyakan kepada saya terlebih dahulu mengenai hal apa pun yang belum Anda pastikan.
```

Agen mengajukan beberapa pertanyaan lanjutan, dan Xu Ning menjawab sesuai kebijakan perusahaan: laptop dapat dipensiunkan setelah 4 tahun dan monitor setelah 5 tahun; sebelum usia tersebut, kerusakannya harus dijelaskan; perangkat yang masih dipegang karyawan harus dikembalikan terlebih dahulu; manajer aset yang menyetujui. Xu Ning meminta "buat issue-nya", lalu mengklik **Start**. Xu Ning menjadi pemilik issue tersebut, sehingga pertanyaan lanjutan dan penerimaan hasil langsung ditujukan kepada Xu Ning. Lihat [My sessions](../studio/join/runner-agent.md).

<!-- TODO screenshot (English interface, browser width 1440): Xu Ning discussing device retirement in the Runner Agent mode of My sessions, with the created issue and Start listed on the right of the session -->

**Selesai jika**: proyek itam-lite memiliki issue "Device retirement", Xu Ning menjadi pemiliknya, dan statusnya adalah In progress.

## 3. Xu Ning menjawab pertanyaan

Selama pengembangan, agen bertanya: apakah perangkat yang sudah dipensiunkan tetap ditampilkan di daftar perangkat? Di **My issues**, Xu Ning melihat issue tersebut bertanda **Needs your reply** lalu mengklik **Reply**:

```text
Jangan tampilkan perangkat yang dipensiunkan secara default di daftar perangkat, tetapi sediakan filter status agar pengguna bisa menampilkannya. Audit membutuhkan riwayatnya.
```

<!-- TODO screenshot (English interface, browser width 1440): Xu Ning's My issues, with the device retirement issue marked Needs your reply in the Waiting for you group -->

## 4. Xu Ning menerima hasil

Begitu issue berpindah ke In review, Xu Ning membaca laporan pengiriman dan tangkapan layarnya, lalu mencobanya di pratinjau: mengajukan pensiun untuk perangkat yang masih digunakan karyawan dan memastikan permintaan tersebut diblokir; setelah perangkat dikembalikan, mengajukannya lagi, dan setelah disetujui, memastikan perangkat tidak lagi muncul di daftar perangkat yang dapat diminta. Jika sesuai harapan, Xu Ning mengklik **Merge**. Lihat [Menerima tugas](../studio/use/accept.md).

**Selesai jika**: issue "Device retirement" berstatus Done, dan Xu Ning menjawab sendiri semua pertanyaan bisnis secara langsung.
