---
title: "Persetujuan"
description: "Ajukan persetujuan untuk diskon, syarat pembayaran, dan ketentuan lainnya pada sebuah peluang, serta tangani permintaan persetujuan yang masuk kepada Anda."
---

Saat pelanggan meminta sesuatu di luar standar Anda, seperti diskon lebih besar atau jangka waktu pembayaran lebih panjang, ajukan persetujuan terlebih dahulu sebelum menjanjikannya. Pihak pemberi persetujuan mengambil keputusan dengan bantuan tinjauan yang disiapkan oleh AI.

![Tab To approve pada daftar persetujuan](https://static-docs.nocobase.com/v3/apps/crm/approvals.webp)

## Mengajukan persetujuan

Dari tab **Approvals** pada halaman peluang, atau melalui tombol **New approval** di halaman **Approvals**, pilih hal yang memerlukan persetujuan lalu jelaskan ketentuan yang Anda ajukan beserta alasan pelanggan membutuhkannya. Hanya penanggung jawab peluang yang dapat mengajukan persetujuan untuk peluang tersebut. Anda dapat mengeklik **Save draft** terlebih dahulu lalu mengajukannya saat sudah siap.

Anda tidak perlu memilih pemberi persetujuan: permintaan otomatis dikirim ke seluruh manajer penjualan, dan salah satu dari mereka dapat mengambil keputusan.

Agen [Opportunity follow-up](opportunity-follow-up.md#opportunity-card) juga menampilkan daftar persetujuan yang dibutuhkan suatu peluang, dan tombol **Accept and submit** akan langsung mengajukannya.

Setelah diajukan, permintaan tidak dapat diedit lagi dan hanya bisa ditarik kembali; setelah ditarik, Anda dapat mengubahnya lalu mengajukannya ulang. Permintaan yang sudah disetujui atau ditolak tidak dapat diajukan kembali; untuk meminta ulang, buat permintaan baru.

## Menangani permintaan

Jumlah permintaan yang menunggu keputusan Anda ditampilkan di sebelah menu **Approvals**. Halaman ini memiliki empat tab:

| Tab | Yang ditampilkan |
| --- | --- |
| **All** | Semua persetujuan yang dapat Anda lihat |
| **My requests** | Permintaan dan draf yang Anda buat |
| **To approve** | Permintaan yang menunggu keputusan Anda |
| **Decided by me** | Permintaan yang sudah Anda putuskan |

Dua tab terakhir hanya tampil bagi pemberi persetujuan.

Buka sebuah permintaan lalu pilih **Approve** atau **Reject**. Komentar bersifat opsional saat menyetujui; saat menolak, tuliskan alasannya agar pemohon tahu apa yang perlu diperbaiki. Keputusan ini bersifat final, dan pemohon akan menerima notifikasi. Fitur [Approval review](approval-review.md) pada permintaan tersebut menyarankan keputusan beserta draf komentarnya, yang dapat Anda gunakan langsung atau Anda abaikan untuk memutuskan sendiri.

<span id="who-can-approve"></span>
## Siapa yang dapat menyetujui

Setiap pengguna dengan peran **Sales manager** adalah pemberi persetujuan. Administrator menetapkan peran ini di **System settings › Users**; lihat [Peran dan izin akses](roles-and-permissions.md#add-members-and-assign-roles). Selama belum ada pengguna dengan peran tersebut, permintaan persetujuan tidak dapat diajukan.

Permintaan yang dibuat sendiri oleh seorang manajer penjualan akan diputuskan oleh manajer penjualan lain; ia hanya dapat memutuskan permintaannya sendiri jika tidak ada manajer penjualan lain.

Di **System settings › Approvals**, administrator dapat menonaktifkan persetujuan peluang atau membuka kembali permintaan yang tersangkut. Setelah dinonaktifkan, permintaan baru tidak dapat diajukan, sedangkan permintaan yang sedang berjalan tetap dapat diselesaikan.

## Kriteria persetujuan

Aturan mengenai hal apa saja yang memerlukan persetujuan ditulis di dalam sebuah skill. Skill bawaan menyertakan contoh kriteria: diskon di atas 10%, pembayaran selain pelunasan penuh dalam 30 hari, ketentuan kontrak nonstandar, serta komitmen tanggal go-live atau fitur kustom. Sesuaikan kriteria tersebut agar selaras dengan kebijakan perusahaan Anda; lihat [Kriteria persetujuan](approval-review.md#approval-standards).
