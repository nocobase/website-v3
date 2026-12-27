---
title: Basis pengetahuan
metaDescription: "Simpan kebijakan tim, panduan, dan file di Basis pengetahuan NocoBase 3: organisasi multi-ruang dan pewarisan, Markdown berversi, ekstraksi teks file otomatis, usulan perubahan dan peninjauan, pencarian teks penuh dan semantik opsional, serta izin tiga tingkat."
---

NocoBase 3 dilengkapi modul **Basis pengetahuan** mandiri agar tim dan agen bisnis membaca kebijakan, SOP, serta panduan produk terbaru dari sumber yang sama. Modul ini **tidak mewajibkan modul AI maupun Agen**—Anda dapat menjalankannya murni sebagai pusat dokumentasi internal. Saat dipadukan dengan [Agen bisnis](business-agents.md), agen otomatis mencari dan mengutip dokumen sesuai izin pengguna aktif serta mengajukan usulan perubahan untuk ditinjau manusia alih-alih mengedit langsung.

- **Ketersediaan**: Sudah terpasang di template default dan Enterprise (nonaktif secara default); aktifkan melalui [Plugin](plugins.md) atau minta agen coding Anda.
- **Akses default**: **Knowledge** di menu utama (`/main/knowledge`), atau disematkan di dalam halaman proyek dan bisnis.

## Tata letak ruang kerja dan ruang pengetahuan

![Ruang kerja Basis pengetahuan dengan penanda untuk pencarian dan antrean menunggu tinjauan, pohon multi-ruang dengan ikon gembok terbatas, serta dokumen Markdown berversi dengan status terverifikasi](https://static-docs.nocobase.com/v3/manual/foundation/knowledge-workspace-annotated.webp)

1. **Pencarian dan antrean menunggu tinjauan**: Tekan `⌘K` / `Ctrl+K` untuk pencarian instan lintas ruang; editor memilah usulan masuk dari anggota maupun agen melalui **Pending review**.
2. **Pohon multi-ruang dan pewarisan**: Kelompokkan konten ke dalam ruang perusahaan, departemen, proyek, atau pelanggan berisi folder, artikel Markdown, dan file unggahan (hingga 4 tingkat kedalaman). Ruang bisnis dapat **mewarisi** ruang bersama perusahaan sehingga kebijakan tampil hanya-baca di pohon dan hasil pencariannya tanpa duplikasi; node terbatas menampilkan ikon gembok.
3. **Markdown berversi dan verifikasi**: Setiap penyimpanan membuat versi permanen dengan perlindungan konflik serta diff inline maupun berdampingan. Editor dapat menandai dokumen sebagai **Verified** (mencatat peninjau dan tanggal tanpa menaikkan nomor versi) guna mendeteksi dokumen usang, atau mengarsipkan dan memulihkan item lama kapan saja.

## Unggah file dan peninjauan usulan perubahan

- **Unggahan terkelola dengan ekstraksi teks otomatis**: Seret dan lepas file (disimpan melalui [Penyimpanan file](file-storage.md), batas default `100 MiB`) dan worker latar belakang otomatis mengekstrak teks yang dapat dicari dari **PDF, DOCX/DOC, XLSX/XLS/XLSM, CSV, PPTX, TXT, MD, dan JSON**. Gambar serta PDF hasil pindaian disimpan apa adanya tanpa OCR untuk pratinjau dan unduhan yang terotorisasi.
- **Usulkan dulu, terbitkan setelah ditinjau**: Pembaca dengan akses mengusulkan—atau agen yang bertindak mewakilinya—dapat mengajukan usulan **dokumen baru**, **edit/ganti**, atau **masih berlaku** beserta alasannya. Editor memeriksa diff inline atau terpisah lalu memilih **Accept** (membuat versi baru) atau **Reject**; jika dokumen sempat berubah di tengah jalan, peringatan pergeseran akan mencegah penimpaan suntingan yang lebih baru.

![Layar peninjauan usulan Basis pengetahuan yang menampilkan sorotan diff per baris, tombol tampilan inline/split, serta kontrol tolak atau terima](https://static-docs.nocobase.com/v3/manual/foundation/knowledge-proposal.webp)

## Pencarian teks penuh dan pengindeksan semantik opsional

- **Pencarian teks penuh siap pakai**: Tidak memerlukan basis data vektor atau LLM untuk memulai. Artikel dan teks hasil ekstraksi file otomatis dipecah menurut struktur judul (tanpa memotong blok kode atau tabel); admin ruang dapat menyesuaikan pemecahan serta memeriksa peringkat hasil lewat **Search test**.
- **Indeks semantik global opsional**: Saat koleksi dokumen makin besar, konfigurasikan `knowledge.indexing` di `config.yml` dan pilih model embedding dari [Layanan model](models.md):
  - **`sqlite-vec`**: Menyimpan vektor di file SQLite lokal tanpa layanan tambahan—cocok untuk pemasangan instans tunggal.
  - **`pgvector`**: Berbagi vektor melalui ekstensi `vector` PostgreSQL—cocok untuk klaster multi-instans.
- **Pembangunan ulang tanpa henti layanan**: Mengaktifkan pengindeksan atau mengganti model berjalan di latar belakang (dengan percobaan ulang per item) sementara indeks sebelumnya tetap melayani pencarian; jika pengindeksan semantik nonaktif atau tidak tersedia, pencarian teks penuh tetap berjalan mulus.

## Integrasi agen dan izin tiga tingkat

Saat [Agen bisnis](business-agents.md) aktif, agen otomatis mencari bagian relevan ketika pertanyaan menyangkut kebijakan atau prosedur (dan dapat diarahkan untuk selalu mencari di setiap giliran bagi peran dukungan khusus). Aturan akses diterapkan seragam untuk penjelajahan, pencarian, unduhan, maupun panggilan agen:

| Tingkat | Dikonfigurasi di | Mengatur |
| --- | --- | --- |
| **Izin peran** | [System settings › Roles and permissions](roles-and-permissions.md) | Akses menu serta tindakan **Read, Propose, Edit, Manage** dengan cakupan ruang terkait atau semua ruang |
| **Izin node** | Dialog **Permissions** pada folder, artikel, atau file mana pun | Mewarisi induk secara default; ubah ke **Only people in this list** untuk mempersempit akses (ikon gembok ditampilkan; admin ruang tetap memegang hak pengelolaan) |
| **Izin indeks global** | [Peran dan izin](roles-and-permissions.md) (tab System settings) | Kontrol terpisah **View, Configure, dan Rebuild** untuk indeks semantik seluruh aplikasi |

**Batasan agen**: Agen mewarisi hak ruang dan node persis milik pemanggil, tidak pernah melihat dokumen terbatas atau terarsip, tidak dapat mengunduh biner mentah, serta dibatasi hanya membaca dan mengajukan usulan perubahan (default maks. 3 per eksekusi)—tidak pernah mengedit, mengarsipkan, mengubah izin, atau menyetujui usulan secara langsung.

## Minta agen coding Anda menyiapkan ruang pengetahuan

```prompt
Aktifkan Basis pengetahuan dan tambahkan ke navigasi utama.
Buat ruang "Company Policies" yang dapat dibaca semua orang dan hanya bisa diedit admin, ditambah ruang pengetahuan otomatis untuk setiap proyek yang dapat diedit anggota proyek dan mewarisi "Company Policies".
```

```prompt
Arahkan asisten dukungan online kami agar mencari ruang pengetahuan "Product Docs" sebelum menjawab pertanyaan pelanggan dan mengutip bagian yang sesuai. Jika menemukan prosedur yang sudah usang, izinkan asisten hanya mengajukan usulan perubahan beserta alasannya untuk ditinjau product owner.
```

## Dokumentasi terkait

- Memungkinkan agen mencari dan mengutip pengetahuan sesuai izin pengguna: [Agen bisnis](business-agents.md)
- Menghubungkan model embedding dan rerank: [Layanan model](models.md)
- Mengonfigurasi tindakan ruang dan izin indeks global: [Peran dan izin](roles-and-permissions.md)
- Mengonfigurasi disk penyimpanan file dan batas unggahan: [Penyimpanan file](file-storage.md)
- Memeriksa status plugin bawaan: [Plugin](plugins.md)
- Panduan pengembang untuk ruang kustom dan embedding: [Develop › Knowledge plugin](../../core/using-plugins/agents-and-knowledge/knowledge.md)
