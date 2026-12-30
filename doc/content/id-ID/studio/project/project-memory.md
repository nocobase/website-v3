---
title: Memori Proyek
metaDescription: Simpan batasan bisnis yang telah dikonfirmasi, pelajaran penting, dan penunjuk referensi eksternal langsung di repositori Anda agar setiap anggota dan Agen memakainya kembali.
---

**Project Memory** (Memori Proyek) mencatat aturan bisnis yang telah dikonfirmasi, batasan teknis, dan pelajaran selama pengembangan maupun penerimaan hasil langsung di dalam repositori kode Anda. Setiap kali anggota tim lain atau model AI berbeda melanjutkan tugas berikutnya, Agen memuat memori ini secara otomatis sehingga Anda tidak perlu mengulang aturan yang sama di setiap prompt tugas.

## Dari mana memori berasal

Memori proyek disimpan sebagai berkas terpisah di dalam direktori `.nb-studio/memory/` pada repositori kode Anda. Berkas-berkas ini melalui tinjauan kode dan merge seperti biasa bersama pull request tugas, dan tugas-tugas berikutnya di repositori tersebut akan membacanya secara otomatis.

| Jenis | Yang dicatat | Contoh |
| --- | --- | --- |
| Feedback | Praktik dan koreksi yang sudah dikonfirmasi tim | Setiap pesanan pemasok Tingkat C wajib melalui persetujuan tanpa memandang nominal |
| Project | Keputusan arsitektur dan batasan yang tidak terlihat jelas dari kode saja | Beri nomor migrasi basis data secara ketat sesuai urutan merge |
| Reference | Penunjuk ke sumber rujukan resmi di luar repositori | Lihat Lembar Penilaian Pemasok di Basis Pengetahuan untuk bobot penilaian |

Memori sebaiknya tidak menduplikasi hal-hal yang sudah jelas di basis kode, `README`, atau `AGENTS.md`. Progres tugas sementara, log eksekusi, kredensial rahasia, dan data pribadi tidak boleh disimpan di Memori Proyek. Gunakan [Basis Pengetahuan](knowledge-base.md) untuk dokumentasi bisnis aktif yang diedit tim, serta [Skill](skills.md) untuk prosedur pengembangan dan tinjauan yang terstandardisasi.

## Meninjau dan mengedit

Buka **Develop › Project Memory** di bilah samping lalu pilih proyek dan repositori, atau telusuri langsung dari tab **Memory** di halaman proyek. Saring entri berdasarkan jenis atau cari dengan kata kunci, lalu klik entri mana saja untuk membaca isi lengkapnya dan melihat commit sumber yang menambahkannya.

![Menelusuri entri Memori Proyek bersama untuk sebuah repositori](https://static-docs.nocobase.com/studio-en-memory-20261111-normal-2x.webp)

Setiap kali Anda menyampaikan aturan jangka panjang di komentar tugas atau sesi, Agen akan menilai apakah aturan tersebut layak masuk ke Memori Proyek, lalu menambahkan atau memperbarui berkas terkait di dalam PR tugas untuk ditinjau tim:

```prompt
Ingat aturan proyek ini: semua laporan yang diekspor wajib memakai zona waktu perusahaan secara bawaan dan menambahkan tanggal ekspor pada nama berkas. Perbarui Memori Proyek agar fitur ekspor berikutnya mengikuti standar ini.
```

## Membersihkan memori yang sudah usang

Ketika sebuah memori bertentangan dengan kode terbaru, Agen akan merevisi atau menghapusnya sebagai bagian dari PR tugas terkait. Anda juga dapat meminta Agen melalui komentar tugas untuk membersihkan entri yang sudah usang, atau membuka PR untuk menghapus berkas terkait di `.nb-studio/memory/` secara manual.

Pada proyek multi-repositori, setiap repositori mengelola direktori `.nb-studio/memory/` miliknya sendiri. Entri mengikuti konvensi bahasa repositori (secara bawaan bahasa Inggris jika tidak ditentukan). Menjaga jumlah entri di bawah 50 per repositori dan ukuran tiap entri di bawah 4 KB memastikan pengambilan konteks tetap cepat dan akurat.
