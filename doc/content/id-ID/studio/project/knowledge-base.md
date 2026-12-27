---
title: Basis Pengetahuan
metaDescription: Atur aturan bisnis bersama dan berkas referensi di ruang sistem maupun proyek, lacak status verifikasi, kelola izin, berkolaborasi dengan Agen, dan pratinjau berkas HTML.
---

**Knowledge Base** (Basis Pengetahuan) adalah tempat tim Anda menyusun dan merawat aturan bisnis bersama, spesifikasi produk, kebijakan, serta berkas referensi agar anggota tim maupun Agen bekerja dari satu sumber kebenaran yang sama selama perencanaan, pengembangan, dan penerimaan hasil. Berbeda dengan [Memori Proyek](project-memory.md)—yang menghimpun konteks rekayasa secara otomatis di dalam tiap repositori kode—Basis Pengetahuan dirancang untuk kurasi jangka panjang oleh manusia, penelusuran terstruktur, dan kontrol akses yang terperinci.

## Mengelola dokumen Basis Pengetahuan

Basis Pengetahuan terbagi menjadi dua jenis ruang:

| Ruang | Kegunaan | Dikelola oleh |
| --- | --- | --- |
| Pengetahuan sistem | Kebijakan tingkat perusahaan, glosarium, dan referensi latar bersama lintas proyek | Administrator |
| Pengetahuan proyek | Kebutuhan, aturan bisnis, draf sumber, dan lampiran khusus untuk satu proyek | Pemimpin proyek dan anggota berwenang |

Telusuri semua materi yang dapat Anda akses lintas ruang melalui **Develop › Knowledge Base** di bilah samping, atau buka tab **Knowledge** milik proyek untuk berfokus pada proyek tersebut. Tugas pengembangan dapat merujuk ke pengetahuan proyek saat ini sekaligus pengetahuan sistem mana pun yang boleh dilihat oleh inisiator. Tekan <kbd>⌘K</kbd> (<kbd>Ctrl</kbd>+<kbd>K</kbd> di Windows dan Linux) untuk mencari judul dokumen dan teks hasil ekstraksi di seluruh ruang.

![Mengatur dokumentasi bisnis dan berkas referensi di Basis Pengetahuan proyek](https://static-docs.nocobase.com/studio-en-knowledge-20261111-normal-2x.webp)

Untuk menambahkan atau mengunggah materi:

1. Pilih ruang atau folder tujuan (folder dapat bersarang hingga empat tingkat).
2. Buat artikel Markdown baru atau unggah berkas yang sudah ada.
3. Simpan, periksa hasil render konten dan teks hasil ekstraksi, lalu perbarui status verifikasi setelah dikonfirmasi.

Studio mengekstrak teks secara otomatis dari berkas PDF, Word, Excel, PowerPoint, CSV, teks biasa, Markdown, dan JSON untuk pencarian teks lengkap serta pembacaan oleh Agen. Gambar tidak diproses dengan OCR, tetapi berkas aslinya tetap dapat diunduh. Saat membaca artikel Markdown, beralihlah ke **Preview** untuk tampilan layar penuh. Ketika Anda membuka berkas dari tautan kutipan Agen, tampilan **Extracted text** menyoroti baris yang dikutip agar Anda dapat memverifikasi sumbernya seketika.

## Status verifikasi

Setiap artikel dan berkas unggahan memiliki status verifikasi sehingga anggota tim dan Agen dapat membedakan aturan yang sudah disahkan dari draf yang belum ditinjau:

- **Verified**: Sudah ditinjau dan dikonfirmasi oleh tim sebagai rujukan resmi untuk pengembangan dan penerimaan hasil.
- **Unverified**: Materi yang baru diunggah atau diedit dan belum ditinjau—periksa keakuratannya sebelum dijadikan acuan.

Setiap penyimpanan membuat versi baru di riwayat dokumen sehingga Anda dapat melacak perubahan dari waktu ke waktu. Dokumen yang sudah usang dapat diubah statusnya menjadi **Archived** agar tidak muncul di hasil pencarian maupun pengambilan oleh Agen, dan dapat dipulihkan kapan saja dibutuhkan.

## Kontrol akses

Izin dapat dikonfigurasi secara independen pada ruang, folder, artikel, dan berkas (secara bawaan mewarisi dari induknya) serta diberikan kepada anggota tertentu, peran, atau anggota proyek:

- **View**: Membaca dan mengunduh dokumen. Studio tidak menggunakan antrean persetujuan usulan perubahan—jika anggota dengan akses lihat menemukan informasi yang usang, ia dapat meminta pembaruan melalui komentar tugas.
- **Edit**: Membuat, mengedit, dan memperbarui dokumen secara langsung.
- **Manage**: Mengubah izin akses serta mengarsipkan atau memulihkan item.

## Akses baca dan tulis Agen

Agen beroperasi sepenuhnya dalam batas izin orang yang memulai tugas atau sesi. Selama inisiator memiliki akses lihat, edit, atau kelola pada suatu ruang, Agen dapat mencari, membaca, menyusun draf, memperbarui, dan merapikan entri Basis Pengetahuan atas namanya—meski Agen tidak pernah dapat mengarsipkan item untuk manusia.

```prompt
Ubah "Aturan persetujuan pesanan pemasok Tingkat C" yang baru saja kita konfirmasi di tugas ini menjadi sebuah dokumen dan simpan di folder "Aturan pengadaan" pada Basis Pengetahuan proyek.
```

## Menyimpan lampiran tugas ke Basis Pengetahuan

Ketika seseorang mengunggah materi referensi yang dapat dipakai ulang pada tugas atau sesi—seperti lembar penilaian, spesifikasi API, atau diagram alur kerja—Agen dapat menggunakan `nb-studio kb offer` untuk menampilkan kartu saran **Save to Knowledge Base**. Jika pengunggah atau pemilik tugas memiliki izin edit di ruang tujuan, mereka dapat memilih ruang dan folder langsung dari kartu tersebut untuk menyimpannya dalam sekali klik. Berkas yang hanya dibutuhkan untuk satu tugas cukup dibiarkan melekat pada tugas tersebut.

## Mempratinjau berkas HTML

Berkas `.html` dan `.htm` yang diunggah ke Basis Pengetahuan, tugas, atau sesi mendukung peralihan antara tampilan **Rendered page** dan **Source**. Menyalin tautan pratinjau memungkinkan Anda membagikannya kepada rekan tim, dan hanya anggota dengan akses baca ke berkas terkait yang dapat membukanya.

Demi keamanan, pratinjau HTML secara bawaan merender halaman statis tanpa menjalankan skrip. Untuk mengizinkan skrip berjalan di dalam pratinjau (misalnya, prototipe HTML interaktif), minta administrator mengonfigurasi `studio.htmlPreview.origin` pada domain khusus yang terpisah dari origin utama Studio—lihat [Referensi konfigurasi](../reference/config.md#html-file-previews).
