---
title: Penggunaan
metaDescription: "Pantau estimasi biaya, konsumsi token, dan tingkat cache hit, analisis pengeluaran per tugas serta rincian per pengguna, dan atur harga model di 22 alat coding."
---

Dasbor Penggunaan menghimpun estimasi pengeluaran, konsumsi token, dan performa prompt cache di seluruh eksekusi Agen—membantu tim mengaudit biaya rekayasa berdasarkan proyek, runtime, model, dan pengguna, menemukan tugas berbiaya tinggi, serta mengoptimalkan pemakaian.

![Membandingkan biaya tugas rata-rata dan median yang dikelompokkan berdasarkan tanggal selesai](https://static-docs.nocobase.com/studio-en-usage-20261220-5fe0d0c787.webp)

## Metrik ringkasan

Buka **Insights › Usage** dari bilah samping. Studio mengelompokkan hari kalender sesuai zona waktu lokal Anda dan memungkinkan Anda menggabungkan filter berdasarkan **Date range**, **Project**, **Runtime**, **Agent**, dan **Person** (pengguna yang memicu eksekusi).

Empat kartu ringkasan tampil di bagian atas:

- **Estimated total cost**: Total estimasi pengeluaran pada cakupan yang dipilih, beserta jumlah total eksekusi.
- **Avg. cost per task**: Biaya rata-rata dan median untuk tugas-tugas yang telah selesai.
- **Input + output tokens**: Total token input dan output beserta rata-rata per tugas.
- **Cache reads**: Total token cache yang dibaca, rata-rata per tugas, dan **cache hit rate** (tingkat cache hit).

Grafik tren di bawahnya dapat dialihkan antara **Cost per task**, **Daily cost**, dan **Daily tokens**.

## Analisis biaya per tugas

Di bawah **Cost and usage per task**, beralihlah ke **Average / median per task** untuk membandingkan biaya, konsumsi token, dan jumlah eksekusi menurut **Period**, **Runtime**, **Project**, atau **Person**.

Studio mengelompokkan tugas berdasarkan **tanggal selesai**, dengan hanya menghitung tugas yang selesai dalam rentang waktu yang dipilih, masih berstatus **Done**, dan memiliki setidaknya satu eksekusi Agen. Seluruh pemakaian sepanjang siklus hidup tugas—sejak dibuat hingga selesai—dicatat pada hari tugas tersebut selesai.

Sebagai contoh, misalkan sebuah tugas menghabiskan $3 pada 29 November dan $2 pada 2 Desember, lalu selesai pada 3 Desember. Tampilan per tugas bulan Desember mencatat $5 pada 3 Desember, sedangkan tampilan **Totals** bulan Desember hanya menghitung $2 yang benar-benar terjadi pada bulan Desember.

- Jika sebuah tugas dijalankan di beberapa runtime atau dipicu oleh beberapa orang, Studio mengaitkannya ke runtime atau pengguna dengan jumlah eksekusi terbanyak (jika seri, dipilih berdasarkan eksekusi terbaru).
- Eksekusi tanpa laporan pemakaian tetap dihitung dalam total jumlah eksekusi. Jika seluruh eksekusi pada sebuah tugas tidak memiliki data pemakaian yang dilaporkan, Studio tidak menyertakan biayanya dan mengecualikannya dari rata-rata token.

## Rincian penggunaan

1. Beralih ke tab **Totals**, yang secara default mengelompokkan pengeluaran, token, dan jumlah eksekusi menurut **Model**.
2. Ubah pengelompokan ke **Woken by**, lalu perluas nama anggota mana pun untuk memeriksa jumlah eksekusi, durasi, dan estimasi biaya setiap tugas yang mereka picu pada periode tersebut.
3. Buka tab **Runs** pada sebuah tugas untuk memeriksa konsumsi aktual per model pada setiap eksekusi.

![Memperluas nama anggota di bawah Woken by untuk memeriksa penggunaan dan biaya per tugas pada periode tersebut](https://static-docs.nocobase.com/studio-en-usage-detail-20261220-7d665c58fd.webp)

**Cache reads** dan **hit rate** mencerminkan seberapa efektif prompt caching dimanfaatkan kembali. Menjaga tingkat cache hit tetap tinggi selama revisi multi-putaran atau tugas ber-konteks panjang dapat menekan biaya per tugas secara signifikan.

Pemanggilan model di luar tugas—seperti pengindeksan basis pengetahuan—dicatat secara terpisah di bawah **Other model usage** agar tidak memengaruhi metrik tugas.

## Mengatur harga model

Anggota yang memiliki izin pengelolaan harga model dapat mengklik **Set prices** untuk mengelola harga satuan model di seluruh **22 alat coding yang didukung**:

- Masukkan harga input, output, pembacaan cache, dan penulisan cache per satu juta token, atau terapkan aturan secara massal menggunakan pencocokan pola.
- Klik **Save** untuk menghitung ulang estimasi biaya dengan harga yang telah diperbarui.
- Untuk alat coding berlangganan bulanan atau tarif tetap, tandai sebagai **Flat-rate / subscription (non-billable)**.

Model yang belum memiliki konfigurasi harga akan menampilkan `—` pada kolom biaya. Angka di halaman ini merupakan estimasi internal untuk perbandingan tim; selalu rujuk tagihan resmi dari penyedia model Anda untuk biaya aktual.
