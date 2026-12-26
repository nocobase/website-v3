---
title: "Peran dan izin akses"
description: "Peran bawaan NocoCRM, hal yang dapat dilihat dan dilakukan setiap peran, serta cara administrator menetapkan dan menyesuaikan peran."
---

Hal yang dapat dilihat dan dilakukan seseorang di NocoCRM bergantung pada perannya. Satu orang dapat memiliki beberapa peran, dan izin aksesnya akan diakumulasikan.

## Peran bawaan

| Peran | Rekaman | Kapabilitas penjualan |
| --- | --- | --- |
| **Salesperson** | Melihat semua rekaman, membuat rekaman, dan mengedit rekaman yang menjadi tanggung jawabnya. Hanya dapat menghapus draf persetujuan dan permintaan yang ditarik miliknya sendiri. | **Send WhatsApp messages** |
| **Sales manager** | Melihat dan mengedit semua rekaman. Menghapus rekaman yang dibuatnya sendiri. | **Assign records to others**, **Decide approvals**, **Export records**, **Send WhatsApp messages** |
| **System administrator** | Semuanya, termasuk seluruh pengaturan. | Semua |

**Rekaman** mencakup melihat, membuat, mengedit, dan menghapus prospek, peluang, perusahaan, kontak, tugas, serta persetujuan; **Kapabilitas penjualan** adalah operasi yang diberikan secara terpisah dari rekaman.

Kedua peran penjualan dapat membuka semua halaman CRM, email, dan WhatsApp, kecuali System settings. Seseorang tanpa peran penjualan tetap dapat masuk, tetapi tidak akan melihat data CRM apa pun.

Apa pun perannya, analisis dari Approval review hanya ditampilkan kepada pemberi persetujuan yang menerima permintaan tersebut, dan Task preparation hanya kepada penanggung jawab serta peserta tugas.

<span id="add-members-and-assign-roles"></span>
## Menambahkan anggota dan menetapkan peran

1. Buka **System settings › Users** lalu pilih **New user**, atau pilih **Invite users** untuk mengirim tautan undangan yang berlaku selama 7 hari.
2. Pilih peran untuk orang tersebut pada formulir pengguna.

Pengguna tidak dapat mendaftar sendiri. Anggota yang masih menjadi penanggung jawab, pernah membuat, atau perlu menyetujui rekaman CRM tidak dapat dihapus; nonaktifkan akunnya saja.

![Halaman Users yang menampilkan tim demo beserta perannya](https://static-docs.nocobase.com/v3/apps/crm/users.webp)

## Mengubah izin akses suatu peran

Buka **System settings › Roles & permissions** lalu pilih peran yang diinginkan. **Page access** mengatur halaman yang boleh dibuka oleh peran tersebut. **Business operations** mengatur hal yang dapat dilakukan terhadap **Leads**, **Opportunities**, **Companies**, **Contacts**, **Tasks**, dan **Approvals**: **View**, **Create**, **Edit**, dan **Delete**. Masing-masing dari **View**, **Edit**, dan **Delete** dapat diatur ke **All Records**, **Records I Own**, atau **Records I Created**. **Sales capabilities**, yang juga berada di sana, memuat empat kapabilitas pada tabel di atas.

Perubahan langsung berlaku.

![Halaman Roles & permissions dengan peran Salesperson dipilih](https://static-docs.nocobase.com/v3/apps/crm/roles.webp)

**Permission check** menampilkan apa yang dapat dilakukan seseorang beserta alasannya.

Peran penjualan dibuat hanya sekali saat NocoCRM dipasang. Anda dapat mengubah atau menghapusnya, dan peran yang telah dihapus tidak akan dibuat ulang secara otomatis.

## Penanggung jawab dan pemberi persetujuan

- Penanggung jawab rekaman baru adalah orang yang membuatnya. Untuk menetapkan orang lain sebagai penanggung jawab, Anda memerlukan kapabilitas **Assign records to others**, dan penanggung jawab tersebut harus merupakan pengguna penjualan yang aktif.
- Setiap orang dengan peran **Sales manager** adalah pemberi persetujuan, dan salah satu dari mereka dapat mengambil keputusan; lihat [Siapa yang dapat menyetujui](approvals.md#who-can-approve). Administrator tanpa peran Sales manager tidak akan diminta memberikan persetujuan.
