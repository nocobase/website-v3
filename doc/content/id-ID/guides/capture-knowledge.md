---
title: Mendokumentasikan metode dan pengalaman
metaDescription: "Simpan kebijakan manajemen aset di basis pengetahuan, tulis daftar periksa ITAM sebagai skill, dan lihat hal yang dicatat agen di memori proyek agar latar belakang serta metode tetap terjaga meski orang atau agen berganti."
deprecated: true
---

Aturan yang diputuskan Xu Ning (rekan bisnis), seperti usia pensiun perangkat dan kewajiban konfirmasi manusia atas selisih opname, kini tersebar di sesi percakapan dan komentar dari dua issue. Studio menyimpannya di tiga tempat:

| | Isi yang disimpan | Penulisnya |
| --- | --- | --- |
| Basis pengetahuan | Cara bisnis berjalan: kebijakan, aturan, keputusan penting | Manusia |
| Skills | Cara pekerjaan dilakukan: standar pengembangan, daftar periksa | Manusia |
| Memori proyek | Pendekatan yang pernah dikoreksi pada agen, kendala yang pernah ditemui | Agen |

## 1. Simpan kebijakan manajemen aset di basis pengetahuan

Buka **Development › Knowledge**, pilih ruang proyek itam-lite, buat folder bernama "Asset management policies", lalu unggah berkas kebijakan yang sudah ada atau buat artikel baru:

```markdown
# Aturan permintaan, pensiun, dan opname perangkat

## Peralatan standar
- Karyawan baru mendapatkan satu laptop dan satu monitor.
- Permintaan melebihi standar memerlukan alasan dari kepala departemen pada permintaan perangkat, dan disetujui oleh manajer aset.

## Aturan pensiun perangkat
- Laptop dapat dipensiunkan setelah 4 tahun dan monitor setelah 5 tahun. Sebelum itu, jelaskan kerusakannya dan lampirkan foto.
- Perangkat yang masih digunakan karyawan tidak dapat dipensiunkan secara langsung. Perangkat harus dikembalikan terlebih dahulu.
- Perangkat yang dipensiunkan disembunyikan dari daftar perangkat secara default dan dapat ditampilkan dengan memfilter berdasarkan status. Audit harus dapat melihat siapa yang mengajukan, siapa yang menyetujui, dan alasannya.

## Jadwal opname
- Opname dilakukan setiap kuartal secara bertahap berdasarkan lokasi, serta opname penuh setiap bulan Desember.
- Selisih yang ditemukan saat opname tidak memperbarui daftar perangkat secara otomatis. Manajer aset mengonfirmasi setiap selisih sebelum diperbarui.
```

Tuliskan hanya aturan dan keputusan yang tidak tampak di dalam kode. Agar Xu Ning dapat memeliharanya secara langsung, berikan izin **Edit** kepada Xu Ning pada folder ini. Untuk ruang, izin, dan cara agen membacanya, lihat [Basis pengetahuan](../studio/project/knowledge-base.md).

![Basis pengetahuan: ruang dan folder di sebelah kiri, dokumen di sebelah kanan](https://static-docs.nocobase.com/20261028205037978.png)

**Selesai jika**: ketika Anda bertanya di sebuah sesi "Setelah berapa tahun laptop dapat dipensiunkan?", agen menjawab 4 tahun dan menyatakan bahwa jawaban tersebut mengutip artikel ini.

## 2. Tulis sebuah skill: daftar periksa ITAM

Setiap kali menerima hasil, Anda masuk dengan beberapa peran berbeda untuk memeriksa izin serta memastikan setiap perubahan pada daftar perangkat meninggalkan jejak. Tuliskan hal ini sebagai skill, sehingga agen pengembang maupun agen peninjau akan selalu memeriksa perubahan terhadapnya.

Pertama, minta agen coding lokal Anda menyusun drafnya:

```prompt
Baca kode itam-lite serta laporan pengiriman dari issue opname perangkat dan pensiun perangkat, lalu susun draf skill bernama itam-checklist: persyaratan izin dan jejak audit yang wajib diperiksa untuk setiap perubahan pada sistem ini. Tuliskan hanya konvensi yang khusus berlaku untuk proyek ini.
```

Hasilnya kurang lebih seperti berikut:

```markdown
---
name: itam-checklist
description: Baca saat mengembangkan, menguji mandiri, atau meninjau perubahan apa pun di itam-lite yang melibatkan perangkat, permintaan perangkat, pensiun perangkat, atau opname. Mencantumkan persyaratan izin dan jejak audit yang wajib diperiksa pada sistem ini.
---

# Daftar periksa ITAM

## Uji ketiga peran
- Karyawan: hanya melihat perangkat yang ditugaskan kepadanya, dan tidak dapat melihat opname maupun pensiun perangkat.
- Dukungan TI: menangani permintaan perangkat, mengisi hasil pemeriksaan opname, dan mengajukan permintaan pensiun perangkat, tetapi tidak dapat menyetujui.
- Manajer aset: menyetujui permintaan perangkat dan pensiun perangkat, memulai dan mengakhiri opname, serta mengonfirmasi selisih opname.
- Untuk setiap skenario penerimaan, masuk sebagai minimal dua peran yang terdampak dan lampirkan tangkapan layar ke laporan pengiriman.

## Perubahan daftar perangkat meninggalkan jejak
- Ketika status, lokasi, atau pemegang perangkat berubah, sistem harus dapat memperlihatkan siapa yang mengubahnya, kapan, dan permintaan mana yang menyebabkannya.
- Rekaman perangkat tidak boleh dihapus secara langsung. Memensiunkan perangkat mengubah statusnya, bukan menghapusnya.

## Basis pengetahuan menetapkan aturan bisnis
- Peralatan standar, usia pensiun, dan jadwal opname mengikuti "Aturan permintaan, pensiun, dan opname perangkat" di basis pengetahuan. Jangan menebak atau menuliskannya secara statis di kode.
```

Setelah isinya dirasa tepat, minta agen menambahkannya ke Studio:

```prompt
Gunakan nb-studio untuk membuat itam-checklist sebagai skill Studio dan terapkan ke proyek itam-lite.
```

Setelah itu, skill tersebut muncul di **Agent management › Skills**, dan **Project settings › Default skills** milik itam-lite mencantumkannya.

![Daftar skill: skill bawaan dan skill milik tim sendiri](https://static-docs.nocobase.com/20261028210018195.png)

Skills dapat dipasang pada tiga tingkat: global, proyek, dan repositori. Lihat [Skills](../studio/project/skills.md).

![Pemasangan global dan pemasangan otomatis ke proyek baru pada detail skill](https://static-docs.nocobase.com/20261028210517252.png)

![Default skills di pengaturan proyek](https://static-docs.nocobase.com/20261029152525192.png)

![Default skills dapat diterapkan pada satu repositori tertentu](https://static-docs.nocobase.com/20261029152621517.png)

**Selesai jika**: pada issue berikutnya yang melibatkan perangkat, agen peninjau memeriksa izin peran dan jejak audit berdasarkan daftar periksa ini, dan laporan pengiriman menyertakan tangkapan layar dari berbagai peran.

## 3. Lihat memori proyek

Agen menulis memori proyek sendiri. Memori ini disimpan di `.nb-studio/memory/` pada repositori, di-commit dan ditinjau bersama PR, serta dibaca dari salinan yang sama oleh Claude maupun Codex. Anda dapat melihatnya di **Development › Project memory**, misalnya:

| Tipe | Contoh |
| --- | --- |
| Feedback | Selisih opname tidak memperbarui daftar perangkat secara otomatis; pembaruan baru dilakukan setelah manajer aset mengonfirmasinya |
| Project | Memensiunkan perangkat mengubah statusnya alih-alih menghapus rekaman, karena audit memerlukan riwayatnya |
| Reference | Usia pensiun dan jadwal opname mengikuti "Aturan permintaan, pensiun, dan opname perangkat" di basis pengetahuan |

![Memori proyek: lihat berdasarkan proyek dan repositori, filter berdasarkan tipe](https://static-docs.nocobase.com/20261028205613068.png)

Untuk meminta agen mengingat suatu aturan, beri tahu agen tersebut pada issue terkait. Lihat [Memori proyek](../studio/project/project-memory.md).

**Selesai jika**: kebijakan manajemen aset sudah berada di basis pengetahuan, dan `itam-checklist` sudah terpasang pada itam-lite.
