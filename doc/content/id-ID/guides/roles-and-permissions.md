---
title: Peran dan izin
metaDescription: "Masuk dengan masing-masing dari ketiga akun dan cocokkan dengan matriks izin pada dokumen desain, agar karyawan hanya melihat datanya sendiri, tombol mengikuti peran, dan API menolak pelampauan izin yang sama."
deprecated: true
---

Bab ini memeriksa setiap butir terhadap matriks izin di bagian 6 [dokumen desain](https://github.com/nocobase/docs-examples-v3/blob/main/apps/itam-lite/docs/design.md) dengan berganti-ganti akun, lalu meminta agen memperbaiki ketidaksesuaian yang Anda temukan.

## 1. Periksa dengan setiap akun

Masuk sebagai Alice (Karyawan), Ben (Dukungan TI), dan Cathy (Manajer aset) secara bergantian, lalu bandingkan dengan tabel berikut:

| Pemeriksaan | Hasil yang diharapkan | Hasil aktual |
| --- | --- | --- |
| **Device requests** milik Alice | Hanya permintaan milik Alice sendiri | Alice melihat permintaan semua orang |
| **Devices** milik Alice | Hanya perangkat yang ditugaskan kepada Alice | Alice melihat semua perangkat |
| Ben membuka permintaan yang menunggu persetujuan | Tidak ada tombol **Approve** atau **Reject** | Tombol **Approve** tampil; saat diklik muncul pesan bahwa Ben tidak memiliki izin |
| Cathy membuka permintaan yang siap diserahkan | Tidak ada tombol **Issue** | Tombol **Issue** tampil; saat diklik muncul pesan bahwa Cathy tidak memiliki izin |
| Administrator sistem membuka peran Employee di **Permission management** | Semua operasi bisnis beserta cakupan datanya | Hanya akses halaman |

![Dukungan TI melihat tombol Approve dan ditolak setelah mengkliknya](https://static-docs.nocobase.com/20261030-itam-lite-roles-it-support-approve-denied.webp)

Saat Ben mengklik **Approve**, tindakan tersebut ditolak, yang menandakan pemeriksaan izin di sisi server sudah tepat.

## 2. Minta perubahan

```prompt
Perbaiki izin sesuai matriks izin di docs/design.md:
1. Karyawan hanya dapat melihat dan menarik kembali permintaannya sendiri, serta hanya dapat melihat perangkat yang ditugaskan kepadanya di daftar perangkat.
2. Detail permintaan hanya menampilkan tindakan yang dapat dilakukan oleh peran saat ini.
3. Setiap tindakan dan cakupan data untuk perangkat dan permintaan perangkat dapat dikonfigurasi di Permission management.
```

Cara agen memperbaikinya:

| Masalah | Perbaikan |
| --- | --- |
| Karyawan dapat melihat semuanya | Seed baru yang mengubah akses lihat dan tarik kembali milik peran Employee menjadi "Requests I submitted" serta perangkat menjadi "Devices assigned to me"; seed hanya mengubah peran jika peran tersebut masih menggunakan isi awalnya |
| Tombol tidak mengikuti peran | API detail permintaan mengembalikan daftar tindakan yang boleh dilakukan peran saat ini, dan halaman hanya menampilkan tombol yang diizinkan oleh alur kerja sekaligus peran |
| Operasi bisnis belum muncul di Permission management | Mendaftarkan dua kelompok operasi bisnis dan pengaturan manajemen alur kerja ke dalam editor izin |
| Pelampauan izin di API | Pengujian izin baru yang memanggil API secara langsung dengan ketiga akun biasa, mencakup semua butir penerimaan di atas |

Agen menulis seed tersebut ke basis data yang sedang dipakai dengan menjalankan `pnpm nocobase db apply`.

## 3. Periksa kembali

Alice kini hanya melihat tiga permintaan yang diajukan Alice dan dua perangkat yang ditugaskan kepada Alice; saat Ben membuka permintaan yang menunggu persetujuan, halaman hanya menampilkan pesan "Nothing for you to do on this request now." Ketika Alice mengirim permintaan persetujuan langsung ke API tanpa melalui halaman, permintaan itu tetap ditolak.

![Karyawan hanya melihat permintaannya sendiri](https://static-docs.nocobase.com/20261030-itam-lite-roles-employee-own-requests.webp)

Saat administrator sistem mengedit peran Employee di **System settings › Permission management**, bagian **Business operations** mencantumkan setiap operasi beserta cakupan datanya, dan mulai sekarang semuanya dapat disesuaikan langsung dari sini.

![Operasi bisnis dan cakupan data sebuah peran](https://static-docs.nocobase.com/20261030-itam-lite-roles-business-operations.webp)

Untuk memahami cara izin dideklarasikan, diperiksa, dan diverifikasi, lihat [Autentikasi, izin, dan cakupan data](../core/developing-apps/authentication-and-permissions.md); untuk halaman manajemen izin, lihat [Manajemen izin](../core/using-plugins/authorization/permissions.md).

**Selesai jika**: apa yang dapat dilihat dan dilakukan masing-masing dari ketiga akun sesuai dengan matriks izin; pada pengujian izin, setiap pemanggilan API yang melampaui izin dari akun biasa ditolak; **Permission management** menampilkan seluruh operasi bisnis dan cakupan datanya serta memungkinkan Anda menyesuaikannya.
