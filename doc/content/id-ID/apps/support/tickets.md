---
title: "Tiket dan status"
description: "Tampilan daftar tiket NocoSupport, filter dan pengurutan, lima status tiket beserta perpindahannya, serta prioritas, saluran, dan penugasan otomatis."
---

Tiket adalah pusat dari NocoSupport: setiap pertanyaan yang dikirim pelanggan dari saluran mana pun akan menjadi sebuah tiket, dan segala sesuatu setelahnya—pesan, catatan, tugas, dan persetujuan—terhubung pada tiket tersebut. Untuk cara menangani tiket, lihat [Menangani tiket](ticket-page.md).

![Daftar tiket dengan satu tiket terbuka di sisi kanan, menampilkan linimasa berisi perubahan pemilahan, catatan investigasi, dan ringkasan](https://static-docs.nocobase.com/v3/apps/support/tickets.webp)

## Tampilan tiket

Terdapat dua daftar tiket di bawah grup **Support** pada bilah sisi:

- **My tickets**: tiket yang menjadi tanggung jawab Anda atau yang Anda ikuti. Kolom **My role** menampilkan **Owner** atau **Participant**. Anda dapat beralih antara **Not done**, **Done**, dan **All**.
- **All tickets**: dapat diperluas menjadi **Unassigned** dan **Awaiting reply**; **Breached** dan **At risk** di bawah **SLA risk**; serta **Open**, **Waiting on customer**, **Postponed**, **Resolved**, dan **Closed** di bawah **Status** (dilipat secara default). Pengalih tampilan di atas daftar juga menyediakan **Not done**, **My tickets**, dan **All tickets**.

**Tags** di bagian bawah bilah sisi menampilkan daftar tiket berdasarkan tag, dan dilipat secara default.

Anda dapat mencari daftar berdasarkan kata kunci, serta memfilternya menurut **Status**, **Priority**, **Owner**, **Company**, **Service**, **Tags**, **Channel**, dan **Created**. Opsi pengurutan mencakup **Needs attention first**, **Recently updated**, **Newest first**, **Highest priority first**, dan **SLA due soonest**.

Setiap baris menampilkan nomor tiket, judul, pelanggan, SLA, dan penanggung jawab. Tiket yang pelanggannya sedang menunggu balasan Anda ditandai **Awaiting reply**, begitu pula tiket yang memiliki tugas atau persetujuan terkait yang belum selesai. SLA hanya menampilkan satuan waktu terbesar, misalnya "9 days overdue".

> [!NOTE]
> Saat mencari berdasarkan nomor, tiket dengan nomor yang persis sama akan tampil paling atas. Anda juga dapat langsung mencari tiket dari halaman mana pun dengan menekan ⌘K (Ctrl+K di Windows).

<span id="statuses"></span>
## Status

Sebuah tiket memiliki lima status tetap:

| Status | Arti | Yang dilihat pelanggan di portal |
| --- | --- | --- |
| **Open** | Giliran tim dukungan Anda untuk menindaklanjuti | In progress |
| **Waiting on customer** | Menunggu pelanggan membalas atau memberikan informasi; otomatis kembali ke Open segera setelah pelanggan membalas | Waiting for you |
| **Postponed** | Ditunda sementara; otomatis kembali ke Open saat waktu **Postpone until** tiba | In progress |
| **Resolved** | Masalah telah teratasi; balasan pelanggan dalam masa pembukaan kembali akan membuka ulang tiket | Resolved |
| **Closed** | Tiket telah selesai dan tidak akan terbuka kembali | Closed |

Untuk menunda tiket, tentukan waktu **Postpone until**. Anda juga dapat menambahkan **Reason** yang hanya dapat dilihat oleh tim Anda.

Status terutama berubah melalui tindakan berikut:

- Saat membalas, pilih **Reply & Waiting on customer**, **Reply & resolve**, atau **Reply & close** untuk mengirim balasan sekaligus mengubah status dalam satu langkah.
- Saat pelanggan membalas ketika tiket sedang menunggu mereka, tiket otomatis kembali ke Open.
- Pelanggan mengklik **Mark as resolved** di portal.
- Saat tiket yang berstatus Resolved menerima balasan pelanggan dalam masa pembukaan kembali, tiket otomatis terbuka kembali.
- Saat tiket menunggu pelanggan terlalu lama, sistem terlebih dahulu mengingatkan penanggung jawab, lalu menutupnya secara otomatis.

Masa pembukaan kembali serta jumlah hari sebelum pengingat dan sebelum penutupan otomatis diatur di [Aturan tiket](ticket-rules.md). Nilai default-nya masing-masing adalah 7, 3, dan 7 hari.

<span id="priority"></span>
## Prioritas

Prioritas terdiri dari **Urgent**, **High**, **Normal**, atau **Low**, dengan nilai default Normal. Prioritas menentukan target layanan mana yang digunakan untuk SLA tiket; lihat [Layanan dan SLA](services-and-sla.md).

Saat pelanggan mengirim tiket di portal (atau membuatnya melalui API), mereka dapat memilih **Impact**: **Only me**, **Some of my colleagues**, **Our business has stopped**, atau **Not sure**. Sistem menetapkan prioritas awal berdasarkan pemetaan di **Priority by impact**. Secara default, Only me dan Not sure dipetakan ke Normal, Some of my colleagues ke High, dan Our business has stopped ke Urgent. [Pemilahan tiket](triage-and-grouping.md) dapat menaikkan prioritas setelahnya, tetapi tidak pernah menurunkannya di bawah prioritas hasil pemetaan dampak yang dipilih pelanggan.

## Saluran

Setiap tiket mencatat **Channel**-nya: **Entered by staff**, **Customer portal**, **Email**, **Web form**, **Discord**, **Slack**, **Microsoft Teams**, **WhatsApp**, **Lark / Feishu**, **WeChat**, atau **API**. Balasan akan dikirim kembali melalui saluran asal tiket tersebut; lihat [Saluran dan penautan grup](channels.md).

Hanya tiket yang dimasukkan staf dan tidak memiliki persetujuan yang dapat dihapus, dan secara default hanya supervisor yang dapat menghapusnya. Jika tiket lain tidak lagi diperlukan, ubah statusnya menjadi Closed.

## Penanggung jawab dan partisipan

- **Penanggung jawab**: orang yang bertanggung jawab atas tiket tersebut. Jika tiket belum memiliki penanggung jawab, setiap staf dukungan dapat mengklik **Claim** pada tiket itu. Supervisor dapat menugaskan tiket kepada orang lain.
- **Partisipan**: orang-orang yang ikut menangani tiket bersama-sama. Ketika Anda membalas atau menulis catatan pada tiket milik orang lain, Anda otomatis menjadi partisipan; Anda juga dapat menambah atau menghapus partisipan secara manual. Seseorang yang menjadi penanggung jawab akan dihapus dari daftar partisipan.

Staf dukungan dapat menangani setiap tiket, tidak terbatas pada tiket yang menjadi tanggung jawabnya saja.

## Penugasan otomatis

Tiket yang dibuat tanpa penanggung jawab akan ditugaskan secara otomatis oleh **System settings › Assignment rules**: aturan yang aktif diperiksa secara berurutan, dan aturan pertama yang cocok menentukan siapa yang menerimanya.

- **Kondisi**: layanan, tag, saluran, prioritas, serta waktu berlakunya aturan (hari dalam seminggu dan jam, yang dapat melintasi tengah malam).
- **Metode**: satu orang tertentu, bergiliran dalam sebuah grup, atau siapa pun yang memiliki tiket terbuka paling sedikit.

Sakelar **Auto-assignment** pada halaman tersebut dapat menonaktifkan penugasan otomatis secara keseluruhan; secara default fitur ini aktif. Lihat [Konfigurasi bisnis](settings.md#assignment-rules).
