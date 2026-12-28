---
title: Mematangkan permintaan dan bekerja sehari-hari di Studio
metaDescription: "Kebiasaan praktis untuk mematangkan permintaan, menanyakan hal seputar proyek, dan membawa kebutuhan lintas tim yang jelas ke NocoBase Studio."
deprecated: true
---

## Di Studio, diskusikan permintaan terlebih dahulu sebelum membuat issue

Jangan langsung membuat issue lalu memulainya. Diskusikan terlebih dahulu permintaannya bersama agen di **My sessions**: apa yang perlu dibangun, aturan dan batasannya, serta bagaimana penerimaannya nanti. Setelah semuanya jelas, minta agen membuat issue dan memulainya.

Ketika permintaan sudah matang sebelum issue dimulai, tim agen mengajukan lebih sedikit pertanyaan dan lebih jarang mengulang pekerjaan, serta deskripsi issue menyimpan aturan dan kriteria penerimaan secara utuh.

```prompt
<Permintaan Anda, dalam dua atau tiga kalimat>
Tanyakan kepada saya terlebih dahulu mengenai hal apa pun yang belum jelas. Setelah kita menyepakatinya, tuliskan aturan dan kriteria penerimaannya ke dalam deskripsi issue lalu buat issue-nya.
```

![Jelaskan permintaan di My sessions dan agen memecahnya menjadi issue yang siap dikerjakan](https://static-docs.nocobase.com/20261029151954700.png)

## Tanyakan ke Studio saat Anda memiliki pertanyaan seputar proyek

Baik rekan bisnis maupun pengembang dapat menanyakan langsung ke agen bagaimana logika bisnis sebuah proyek bekerja atau bagaimana suatu fitur berperilaku, tanpa perlu membaca kode atau mencari-cari penanggung jawabnya. Klik **Ask agent** di halaman proyek atau issue untuk memulai sesi dengan konteks halaman saat ini:

```prompt
Kapan permintaan perangkat memerlukan persetujuan manajer aset? Setelah disetujui, bagaimana status dan pengguna perangkat berubah?
```

![Klik Ask agent di halaman proyek, dengan proyek saat ini sebagai konteks](https://static-docs.nocobase.com/20261030-studio-ask-agent.webp)

Anda juga dapat langsung bertanya di **My sessions** lalu memilih proyek yang ingin ditanyakan:

![Mengajukan pertanyaan di My sessions](https://static-docs.nocobase.com/20261029151954700.png)

## Tim lain juga sebaiknya menyusun permintaan bersama agen terlebih dahulu

Ketika tim lain seperti bagian umum atau keuangan mengajukan permintaan, mintalah mereka menyusunnya bersama agen mereka sendiri terlebih dahulu: siapa penggunanya, apa yang harus dilakukan, dan apa saja aturannya. Jika tampilan halaman sulit dijelaskan dengan kata-kata, lampirkan demo HTML.

```prompt
Saya ingin mengirim permintaan ke departemen TI: <satu kalimat>. Ajukan beberapa pertanyaan kepada saya terlebih dahulu, tuliskan sebagai dokumen kebutuhan, lalu buat demo HTML satu berkas untuk halaman-halaman utamanya.
```

Saat pengembang menerimanya, mereka terlebih dahulu memperbarui desain bersama agen terhadap dokumen desain yang ada, baru kemudian membangunnya.
