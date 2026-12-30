---
title: "Perusahaan dan kontak"
description: "Kelola perusahaan pelanggan dan orang-orang yang Anda hubungi di NocoCRM, serta pantau berita tentang mereka yang ditemukan Agen di web."
---

Perusahaan adalah organisasi yang berbisnis dengan Anda, seperti pelanggan, calon pelanggan, atau mitra; kontak adalah orang yang berinteraksi dengan Anda di organisasi tersebut. Setiap peluang terhubung ke satu perusahaan, dan semua kontaknya adalah orang-orang yang berada di perusahaan tersebut.

Jika field bawaan belum mencukupi, administrator dapat menambahkan [field kustom](custom-fields.md) untuk perusahaan dan kontak.

## Perusahaan

| Status | Arti |
| --- | --- |
| **Prospect** | Ketertarikan belum terkonfirmasi. Ini adalah status default untuk perusahaan baru. |
| **Qualified** | Layak untuk ditindaklanjuti. Perusahaan yang dibuat dari konversi prospek dimulai dengan status ini. |
| **Customer** | Sudah melakukan pembelian. Ditetapkan secara otomatis ketika salah satu peluangnya dimenangkan. |
| **Inactive** | Sedang tidak ada transaksi bisnis saat ini. |
| **Churned** | Pelanggan telah berhenti menggunakan layanan, disertai **Churn reason**. |

Saat membuat perusahaan, Anda cukup memasukkan namanya saja dan Form capture Agent akan melengkapi informasi lainnya dari web; lihat [Form capture](form-capture.md#new-company). Tab **Mail** dan **WhatsApp** pada halaman perusahaan juga menampilkan percakapan dari para kontaknya.

![Halaman detail perusahaan dengan pengantar, linimasa, dan rincian, termasuk kartu Signals](https://static-docs.nocobase.com/v3/apps/crm/company-detail.webp)

### Sinyal perusahaan

Kartu **Signals** pada perusahaan menampilkan informasi terbaru mengenai pendanaan, perekrutan, perubahan eksekutif, berita besar, dan risiko yang ditemukan oleh Agen [Company signals](company-signals.md) di web. Anda dapat mengabaikan item yang tidak relevan. Di bawah nama perusahaan, klik **Check now** untuk memeriksa saat itu juga, atau **Watch** untuk memasukkannya ke pemindaian harian.

## Kontak

Kontak tidak memiliki status; dua penanda digunakan untuk membedakannya: **Employed** dan **Primary contact**. Kartu **Company** pada halaman kontak memungkinkan Anda mengedit detail perusahaan secara langsung.

![Daftar kontak](https://static-docs.nocobase.com/v3/apps/crm/contacts.webp)

Selama sebuah kontak masih terhubung pada peluang di perusahaannya saat ini, Anda tidak dapat memindahkan perusahaannya; hapus kontak tersebut dari peluang-peluang terkait terlebih dahulu.
