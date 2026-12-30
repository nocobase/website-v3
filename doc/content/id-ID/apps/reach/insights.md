---
title: Wawasan
description: Lihat setiap hari perubahan, peluang, dan hal yang perlu ditindaklanjuti yang ditemukan AI di sumber data Anda, periksa buktinya, dan ajukan pertanyaan lanjutan tentang analisis.
---

Wawasan adalah halaman yang pertama kali dibuka setiap hari. Halaman ini merangkum perubahan hari sebelumnya di semua sumber data dalam beberapa temuan, serta mencantumkan peluang yang perlu diputuskan dan tugas yang menunggu Anda, sehingga Anda tidak perlu membuka laporan satu per satu.

![Halaman Wawasan, dengan analisis dan peluang hari ini di kiri dan situasi terkini di kanan](https://static-docs.nocobase.com/v3/apps/reach/en/insights.webp)

## Ringkasan hari ini

Di bagian atas terdapat angka utama 7 hari terakhir dibandingkan 7 hari sebelumnya: klik pencarian, tayangan pencarian, kunjungan, peristiwa utama, dan bintang baru. Hanya angka dari sumber data yang terhubung yang ditampilkan. Klik salah satunya untuk membuka laporannya.

Di bawahnya terdapat analisis hari ini:

- temuan **Paling layak dilihat hari ini**, diikuti poin-poin lainnya;
- peluang hari ini, masing-masing berlabel salah satu dari [empat jenis](opportunities.md#four-types-of-opportunity), yang bisa langsung Anda **Serahkan ke agen** atau **Abaikan**;
- tugas yang menunggu Anda, seperti artikel yang perlu ditinjau dan perubahan yang akan diterbitkan.

Anda juga dapat melihat kembali temuan setiap hari sebelumnya. Untuk bertanya lebih jauh tentang analisis hari ini, gunakan kotak di bagian bawah halaman; lihat [Agen percakapan](assistant.md).

**Situasi terkini** di sebelah kanan mencantumkan masalah yang sudah ada beberapa lama dan posisi angka Anda saat ini, seperti halaman dengan rasio klik rendah, topik forum yang belum dijawab, dan perubahan peringkat minggu ini. Bagian ini langsung membaca data yang tersinkron tanpa AI, dan setiap masalah tetap tampil sampai terselesaikan.

## Perubahan dan bukti

Setiap temuan disertai sumber, periode yang dibandingkan, dan angkanya. Klik sebuah peluang untuk melihat semua buktinya di halaman [Peluang](opportunities.md#check-the-evidence), termasuk halaman, kata kunci, diskusi, atau pesaing yang terkait.

AI memberi setiap perubahan salah satu dari tiga penilaian:

- **Tindak lanjuti**: ditulis sebagai peluang di **Peluang › Perlu dikerjakan**;
- **Pantau**: datanya belum cukup untuk dinilai, jadi terus dilacak;
- **Tidak perlu tindakan**: diciutkan beserta alasannya. Jika Anda tidak setuju, Anda tetap bisa menyerahkannya ke agen.

Bukti berasal dari data yang tersinkron. Jika sebuah sumber data gagal disinkronkan, perubahannya tidak akan muncul; periksa di [Kesehatan data](connections.md#data-health).

## Perubahan yang dipantau

**Peluang › Dipantau** mencantumkan perubahan yang disarankan AI untuk dipantau, beserta syarat agar masing-masing menjadi peluang atau pemantauannya diakhiri. Analisis setiap hari memeriksanya kembali: yang memenuhi syarat menjadi peluang, dan yang sudah mereda ditutup. Saat waktunya habis, AI harus memutuskan antara menindaklanjuti dan tidak perlu tindakan. Secara default, sebuah perubahan dipantau paling lama 14 hari, yang dapat diubah di [aturan analisis](daily-analysis.md#adjust-the-rules).

Jika tidak ingin menunggu, serahkan langsung perubahan yang dipantau ke agen.

<span id="run-the-analysis-again"></span>
## Jalankan analisis lagi

Klik tombol segarkan di kanan atas untuk langsung menjalankan analisis lagi. Ini berguna setelah Anda menghubungkan sumber data, melengkapi data yang kurang, atau mengubah aturan analisis. Peluang dan tugas yang sudah ada tetap dipertahankan.

Menjalankannya lagi memanggil model AI dan menimbulkan biaya. Untuk mengetahui kapan analisis harian berjalan dan apa yang terjadi jika gagal, lihat [Kapan analisis berjalan](daily-analysis.md#when-it-runs).
