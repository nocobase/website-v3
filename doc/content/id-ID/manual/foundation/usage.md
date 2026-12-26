---
title: Penggunaan dan harga
metaDescription: "Pantau konsumsi AI seluruh tim di Agen Chat, Agen Coding, serta panggilan model basis pengetahuan dan latar belakang di NocoBase 3: analitik multidimensi, ekspor CSV/JSON, penetapan harga multi-mata uang dinamis, dan aturan langganan tarif tetap."
---

**Penggunaan dan harga** adalah buku besar konsumsi AI terpadu bagi tim Anda. Baik penggunaan berasal dari **Agen Chat** yang didukung [Layanan model](models.md), **Agen Coding** yang didukung [Runtime](runtimes.md), maupun pengindeksan basis pengetahuan dan inferensi di latar belakang, jumlah giliran, token, rasio cache hit, durasi, dan estimasi biaya setiap eksekusi dicatat secara otomatis untuk pengendalian biaya serta rekonsiliasi keuangan.

- **Buku besar tim**: **System settings › AI › Usage** (`/main/settings/usage`, dengan tab **Usage** dan **Prices**)
- **Penggunaan pribadi**: Anggota biasa tidak memerlukan izin admin—mereka dapat melihat penggunaan pribadi selama 30 hari terakhir langsung di **Personal settings › Agent** (`/main/me/agent`).

![Dasbor System settings › AI › Usage yang menampilkan filter tanggal dan multidimensi, KPI estimasi biaya dan rasio cache hit, grafik tren harian, serta rincian per agen](https://static-docs.nocobase.com/v3/manual/foundation/agents/usage-dashboard.webp)

## Analitik multidimensi dan ekspor

Pada tab **Usage**, administrator dapat memilah konsumsi tim dari sudut pandang operasional maupun keuangan:

- **Rentang waktu fleksibel dan 8 dimensi pengelompokan**: Secara bawaan menampilkan 30 hari terakhir (kustom hingga 366 hari), dapat difilter berdasarkan **jenis agen, agen tertentu, pemanggil, dan grup bisnis**, serta dikelompokkan berdasarkan **Agent, Caller, Group, Subject, Date, Model, Source, atau Agent type**.
- **URL yang dapat dibagikan dan ekspor**: Filter aktif tersinkronisasi ke URL halaman agar mudah di-bookmark atau dibagikan ke tim keuangan, dan laporan dapat diekspor dengan rapi ke **CSV** atau **JSON**.
- **Tabel terpisah "Other model use"**: Panggilan non-agen—seperti embedding basis pengetahuan, reranking, dan inferensi bisnis di latar belakang—ditampilkan pada bagian tersendiri di bawah ringkasan utama sehingga biaya pengindeksan tidak tercampur dengan biaya percakapan agen.

## Penetapan harga dinamis dan paket langganan

Beralihlah ke tab **Prices** untuk mengelola tarif per juta token bagi token input, output, dan cache:

- **Perhitungan ulang historis secara langsung**: Mendukung mata uang utama (`USD`, `CNY`, `EUR`, `GBP`, `JPY`, `KRW`, `HKD`, `SGD`). Biaya dihitung saat dibaca alih-alih dibekukan saat pencatatan—memperbarui harga akan langsung menghitung ulang laporan di seluruh rentang tanggal.
- **Berlaku per sumber + model**: ID model yang sama diberi harga terpisah untuk setiap penyedia atau alat coding sehingga tidak saling memengaruhi. Menghapus layanan model lama tetap mempertahankan riwayat penggunaan dan aturan harganya untuk keperluan audit.
- **Sakelar langganan `$0` dan wildcard untuk Agen Coding**: Untuk langganan coding bertarif tetap (seperti kursi Claude Code atau Codex), aktifkan **Subscription (no cost)** pada alat tersebut agar melaporkan biaya `$0` sambil tetap menyimpan telemetri eksekusi dan token secara lengkap. Alat coding juga mendukung ID model persis serta wildcard `*` (misalnya `claude-sonnet-4*`).

## Izin dan privasi

- **Terpisah dari kunci penyedia**: **Usage** memiliki izin melihat dan izin pengelolaan harga sendiri, sehingga tim keuangan atau kepala departemen dapat memeriksa biaya tanpa memiliki akses ke [Layanan model](models.md) maupun kunci API.
- **Metrik tanpa membocorkan percakapan pribadi**: Dasbor tim menggabungkan data penggunaan dan biaya tanpa menampilkan judul percakapan pribadi atau isi pesan milik anggota lain.
- **Perubahan khusus manusia (`humanOnly`)**: Mengubah aturan harga atau sakelar langganan memerlukan sesi browser interaktif dan tidak dapat dilakukan melalui kunci API.

## Dokumentasi terkait

- Pahami asisten online yang diukur penggunaannya: [Agen bisnis](business-agents.md)
- Kelola penyedia model di balik Agen Chat dan Basis pengetahuan: [Layanan model](models.md)
- Kelola runtime Agen Coding dan jeda otomatis kuota per alat: [Runtime](runtimes.md)
- Pelajari pemicu panggilan embedding dan rerank di latar belakang: [Basis pengetahuan](knowledge.md)
