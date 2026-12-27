---
title: "Form capture"
description: "Agen Form capture mengubah teks yang ditempel menjadi formulir prospek atau peluang baru, serta melengkapi formulir perusahaan baru dari web hanya dengan namanya."
---

Agen Form capture membantu Anda mengisi formulir saat membuat prospek, peluang, atau perusahaan: agen ini merapikan email, log obrolan, atau catatan yang Anda tempel ke dalam formulir prospek atau peluang, atau—cukup bermodal nama perusahaan—mencari informasi publiknya di web lalu mengisi formulir perusahaan. Agen ini hanya mengisi formulir. Anda yang memeriksa dan menyimpannya; agen tidak pernah menyimpan apa pun sendiri.

<span id="when-to-use-it"></span>
## Kapan menggunakannya

Agen Form capture tidak memiliki pemicu dan tidak pernah berjalan sendiri. Saat aktif, **New lead**, **New opportunity**, dan **New company** akan terbuka pada tab **Organise with AI**; alihkan ke **Fill in a form** jika Anda ingin mengisinya sendiri.

Pada halaman agen, bagian **Forms** mencantumkan ketiga formulir tersebut, masing-masing dengan sakelarnya sendiri. Jika suatu formulir dimatikan, proses pembuatannya langsung membuka formulir tanpa **Organise with AI**; jika ketiganya dimatikan, kartu akan menampilkan **Off**. Secara default, hanya administrator yang dapat mengubah sakelar ini. Jika belum ada model yang dikonfigurasi, pembuatan rekaman juga langsung membuka formulir.

Karena tidak menghasilkan kartu saran, agen ini tidak memiliki riwayat eksekusi maupun tingkat penerimaan.

<span id="new-lead"></span>
## Prospek baru

Tempelkan email, log obrolan, atau catatan dari pameran dagang maupun panggilan telepon ke kotak **Text to organise**, lalu agen Form capture akan mengisi formulirnya. Tidak ada yang disimpan sebelum Anda memeriksa dan membuatnya.

Agen membuat satu prospek untuk setiap permintaan (enquiry). Beberapa orang dari perusahaan yang sama yang menanyakan kebutuhan yang sama dijadikan satu prospek: orang yang memimpin menjadi kontak prospek, sedangkan orang lainnya beserta keterangan dari teks masuk ke field **Original message** prospek. Orang dari perusahaan berbeda, atau kebutuhan yang tidak saling terkait dari perusahaan yang sama, akan menjadi prospek terpisah. Orang dari perusahaan Anda sendiri tidak pernah dijadikan prospek.

![Organise with AI mengubah catatan pameran dagang tentang dua orang menjadi satu prospek, dengan teks asli di samping formulir](https://static-docs.nocobase.com/v3/apps/crm/lead-capture.png)

Saat Anda memeriksa hasilnya:

- Field yang ditandai **Check** berisi nilai yang tidak disebutkan secara eksplisit dalam teks, misalnya ukuran perusahaan yang diperkirakan dari jumlah karyawan. Field yang kosong berarti informasinya tidak ada dalam teks.
- **Set for all** mengatur penanggung jawab dan sumber untuk semua prospek sekaligus.
- **Possibly already in the CRM** mencantumkan rekaman yang kemungkinan duplikat, ditandai **(same person)** atau **(same company)**. **Merge into it…** menambahkan teks yang Anda tempel ke prospek yang sudah ada, alih-alih membuat prospek baru; lihat [Prospek duplikat dan penggabungan](leads.md#duplicate-leads-and-merging).
- Anda dapat mengubah **Your text** lalu klik **Organise again**, atau tuliskan perubahan di **Tell AI what to change**, misalnya “Set the source of both to Customer referral”. AI hanya mengubah hal yang Anda sebutkan dan tetap mempertahankan suntingan Anda sendiri.

Nilai ditulis dalam bahasa yang sama dengan teks sumber. Teks yang Anda tempel tidak disimpan. Hanya prospek yang Anda centang yang akan dibuat; jika **Run Lead follow-up once created** dicentang, agen [Lead follow-up](lead-follow-up.md) akan langsung meninjau setiap prospek baru.

## Peluang baru

Tempelkan teks—seperti email pelanggan tentang pembelian tambahan, perpanjangan, atau pengumuman tender—dan agen Form capture akan mengisi data peluang: nama, perusahaan, tahap, nilai dan mata uang, perkiraan tanggal closing, sumber, jenis bisnis, deskripsi, serta pihak-pihak di sisi pelanggan beserta perannya.

- Perusahaan dicocokkan dengan perusahaan yang sudah ada, dan individu dicocokkan dengan kontak perusahaan tersebut. Orang yang belum ditemukan akan ditandai **New** dan otomatis dibuat sebagai kontak baru bersamaan dengan peluang.
- Jika perusahaan sudah memiliki peluang terbuka, hasil pemeriksaan akan menampilkannya agar peluang yang sama tidak dibuka dua kali.
- Tahap penjualan ditentukan dari bukti dalam teks dan cenderung memilih tahap yang lebih awal jika masih ragu.
- Nilai transaksi dengan satuan ringkas, seperti “500k”, ditulis sebagai angka penuh.

Bila diperlukan, tuliskan perubahan di **Tell AI what to change**.

<span id="new-company"></span>
## Perusahaan baru

Saat membuat perusahaan, masukkan **Company name**, lalu tambahkan informasi yang Anda ketahui—seperti kota atau situs webnya—di **What you know (optional)**. Agen Form capture akan mencari di web (memakan waktu sekitar setengah menit) lalu mengisi formulir perusahaan: nama resmi, situs web, halaman LinkedIn, industri, jumlah karyawan, pendapatan tahunan, lokasi, serta pengantar singkat.

- **Sources** mencantumkan halaman web yang dibaca agen. Nilai yang diambil langsung dari halaman tersebut tidak ditandai untuk diperiksa ulang, sedangkan nilai hasil perkiraan akan ditandai.
- **Already in the CRM** menampilkan perusahaan yang memiliki nama sama.
- **Search again** menjalankan pencarian sekali lagi.

Pencarian web menggunakan model milik agen Form capture; untuk daftar model yang mendukung pencarian web, lihat [Pencarian web](agents.md#web-search).

## Menyesuaikan cara pengisian

Pilih model, skill, dan instruksi di bagian **Settings** pada halaman Form capture; lihat [Model, skill, dan instruksi](agents.md#models-skills-and-instructions). Skill default-nya adalah `form-capture`, yang mengatur cara mengisi formulir dari teks, termasuk kapan suatu field ditandai **Check**. Lihat [Skill](agents.md#skills).
