---
title: "Lead follow-up"
description: "Agen Lead follow-up meninjau prospek dan menyarankan langkah selanjutnya. Agen ini juga mengusulkan cara menggabungkan prospek duplikat."
---

Agen Lead follow-up membaca seluruh informasi pada suatu prospek: field, tugas, komentar, email, pesan WhatsApp, dan rekaman terkait. Setelah itu, agen menyarankan langkah selanjutnya tanpa pernah mengubah data secara sepihak. Saran tersebut muncul sebagai kartu di linimasa prospek dan menunggu di halaman [To decide](inbox.md) milik penanggung jawabnya.

![Kartu Lead follow-up yang menunggu keputusan di linimasa prospek](https://static-docs.nocobase.com/v3/apps/crm/lead-detail.webp)

## Kapan agen berjalan

| Pemicu | Deskripsi |
| --- | --- |
| **A lead is created** | Prospek dibuat melalui formulir, pengisian AI, atau Sales Expert. Impor data dan data demo tidak memicunya. |
| **The daily check** | Prospek baru yang belum dihubungi tepat waktu, prospek yang mandek, serta prospek dalam pembinaan (nurturing) yang sudah waktunya ditinjau |
| **A task is completed** | Sebuah tugas pada prospek telah diselesaikan |
| **The customer writes** | Email pelanggan tersinkronisasi ke linimasa prospek, atau 30 menit berlalu setelah pesan WhatsApp terakhir pelanggan |
| **The company changes** | Seseorang mengubah nama perusahaan atau situs web prospek |
| **Leads are merged** | Prospek duplikat telah digabungkan |

Jumlah harinya mengikuti [Batas waktu](settings.md#time-limits). Prospek yang berada di [kolam prospek](leads.md#the-lead-pool) tidak akan ditindaklanjuti sebelum ada yang mengklaimnya. Untuk memulai tindak lanjut secara manual, klik **Run Lead follow-up** di bagian atas halaman prospek. Untuk pengaturan sakelar dan aturan pemeriksaan harian, lihat [Mengelola agen](agents.md#automatic-triggers).

<span id="lead-card"></span>
## Kartu prospek

| Bagian | Isi |
| --- | --- |
| Keputusan | **Follow up**, **Nurture**, **Convert**, atau **Invalid** |
| **Grade** | Peringkat A, B, atau C. Peringkat tetap sama kecuali ada fakta baru yang mengubahnya. |
| **Why** dan **Reasons** | Dasar pertimbangan keputusan |
| **Edition** | Edisi yang disarankan untuk direkomendasikan, berdasarkan [panduan bisnis](agents.md#business-guidance) Anda |
| **Next step** | Tugas atau email: hal yang perlu dilakukan, **To prepare**, **To ask**, serta **Email draft** jika langkah selanjutnya berupa email |
| **Since last time** | Perubahan yang terjadi sejak tindak lanjut terakhir |
| Pemicu | Alasan eksekusi ini dimulai, misalnya tidak ada kontak selama 7 hari |

Sebelum menindaklanjuti, agen Lead follow-up dapat menggunakan modelnya untuk mencari informasi perusahaan di web: profil perusahaan, perkembangan terbarunya, dan apakah perusahaan tersebut menggunakan produk Anda. Agen ini tidak pernah mencari informasi pribadi individu. Untuk model yang mendukung pencarian web, lihat [Pencarian web](agents.md#web-search). Kartu akan menampilkan **Looked the company up on the web**; buka bagian ini untuk melihat hasil beserta sumbernya. Pada **Found on the web** dan **Suggested field updates**, centang nilai yang ingin Anda tuliskan ke rekaman.

Untuk cara umum menangani kartu saran, lihat [Menangani saran](agents.md#handle-suggestions). Selain itu:

- Jika langkah selanjutnya berupa email, Anda dapat mengedit drafnya lalu mengirimkannya dari kotak surat Anda, atau mengirimnya sendiri. Tidak ada email yang dikirim sebelum Anda mengklik **Send email**.
- Menerima saran konversi akan membuka dialog konversi; lihat [Prospek](leads.md#convert-a-lead).

## Menggabungkan prospek duplikat

Saat Anda menggabungkan prospek duplikat, agen Lead follow-up akan mengusulkan rencana penggabungannya; lihat [Prospek duplikat dan penggabungan](leads.md#duplicate-leads-and-merging). Adapun pembuatan prospek dari teks yang ditempel ditangani oleh agen [Form capture](form-capture.md#new-lead).

## Menyesuaikan tindak lanjut

- Ubah batas waktu kapan prospek dianggap "mandek" atau "jatuh tempo" di [Batas waktu](settings.md#time-limits).
- Tuliskan apa yang Anda jual beserta harganya di [panduan bisnis](agents.md#business-guidance).
- Metode kerjanya sendiri tersimpan dalam skill `lead-follow-up`; lihat [Skill](agents.md#skills).
