---
title: Delegasi persetujuan
minimumEdition: professional
description: "Atur aturan delegasi persetujuan pribadi di NocoBase 3 Pro agar permohonan baru otomatis dialihkan saat Anda cuti, serta pantau, tarik kembali, atau tugaskan tugas delegasi."
---

Sebelum bepergian atau mengambil cuti, Anda dapat menunjuk orang lain untuk menangani persetujuan yang masuk selama Anda tidak berada di tempat. Delegasi menggunakan dua menu di pusat persetujuan: **Delegation rules** di bagian bawah sidebar untuk mengelola aturan Anda, dan **Delegated by me** untuk menampilkan daftar pengajuan yang didelegasikan di samping setiap dokumen.

## Aturan delegasi

Buka **Delegation rules** di bagian bawah sidebar yang memiliki dua tab:

- **My delegations**: klik **New delegation**, pilih penerima delegasi serta tanggal mulai dan berakhir (kedua tanggal termasuk), lalu simpan.
  - Hanya persetujuan yang masuk selama periode aktif yang diteruskan ke penerima delegasi; pengajuan yang sudah ditugaskan sebelumnya tetap berada pada penanggung jawab asli.
  - Tahap yang melarang delegasi tetap memerlukan penanggung jawab asli, dan penerima delegasi tidak pernah memutuskan pengajuannya sendiri.
  - Delegasi hanya berlaku satu tingkat: persetujuan yang didelegasikan orang lain kepada Anda tidak diteruskan ke penerima delegasi Anda.
  - Anda dapat mengedit atau membatalkan delegasi yang belum dimulai. Untuk delegasi yang sudah berlaku, gunakan **Change end date** atau **End now**.
- **Delegated to me**: menampilkan delegasi yang diberikan orang lain kepada Anda. Pengajuan yang didelegasikan muncul langsung di **Waiting for me** dengan label nama orang yang Anda wakili, dan log aktivitas mencatat atas nama siapa aksi tersebut diambil.

![Drawer New delegation: pilih penerima delegasi, tanggal, dan zona waktu, dilengkapi pratinjau periode di bagian bawah](https://static-docs.nocobase.com/v3/manual/foundation/approvals/delegation-new-20261225.webp)

## Delegated by me dan penarikan kembali

Buka **Delegated by me** di sidebar pusat persetujuan untuk memantau pengajuan yang didelegasikan di samping setiap dokumen melalui tab **All**, **Needs assignee**, **Pending**, dan **Handled**. Ketika masa delegasi berakhir, pengajuan yang belum ditangani penerima delegasi tidak kembali secara otomatis:

- **Anda menariknya kembali**: pilih pengajuan di **Delegated by me** lalu klik **Recall** di header untuk menanganinya sendiri.
- **Penerima delegasi mengembalikannya**: penerima delegasi mengeklik **Give back** di bawah menu **More** pada kartu tugas.

Jika akun penerima delegasi dinonaktifkan atau penerima delegasi adalah pemohon itu sendiri, delegasi tidak berlaku dan pengajuan muncul di tab **Needs assignee** dengan lencana merah. Buka pengajuan tersebut lalu klik **Choose an assignee** untuk menugaskannya kepada diri sendiri atau orang lain.

![Daftar dua panel Delegated by me dengan tab All, Needs assignee, Pending, dan Handled serta tombol Choose an assignee di sisi kanan](https://static-docs.nocobase.com/v3/manual/foundation/approvals/delegated-list-20261225.webp)
