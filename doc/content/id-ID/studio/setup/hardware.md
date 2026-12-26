---
title: Perencanaan perangkat keras dan kapasitas
metaDescription: "Tentukan kapasitas CPU, RAM, dan disk untuk server Studio dan host Runner pada uji coba lokal maupun deployment tim multi-host, termasuk sesi bersamaan dan aplikasi pratinjau."
---

Menentukan kapasitas CPU, memori, dan disk yang tepat untuk server Studio dan host Runner mencegah proses build paralel saling berebut sumber daya, mencegah sesi bersamaan kehabisan memori, serta memastikan aplikasi pratinjau tidak berhenti secara tiba-tiba. Beban sumber daya Studio terpusat pada dua beban kerja utama: pengkodean dan build paralel di host Runner, serta aplikasi pratinjau dan pengujian yang di-host di server Studio.

## Ukuran untuk uji coba lokal

[Uji coba lokal cepat](quick-try.md) menjalankan Studio, PostgreSQL, server Git lokal (Gitea), dan satu Runner pribadi di satu komputer.

- **Titik awal yang disarankan**: Atur **Max concurrency** Runner ke **2** dan sediakan minimal **8 GB** RAM kosong untuk sesi bersamaan.
- **Ruang cadangan sistem**: Sisakan memori tambahan di luar kebutuhan sesi tersebut untuk sistem operasi, kontainer Docker, dan aplikasi pratinjau yang Anda buka.
- **Ukur sebelum meningkatkan skala**: Jalankan satu tugas pengembangan yang representatif lalu buka pratinjaunya sebelum menaikkan konkurensi, dan periksa sisa memori bebas serta beban CPU terlebih dahulu.

## Deployment tim multi-host

Untuk penggunaan tim di produksi, deploy server Studio dan host Runner di mesin terpisah atau VM yang terisolasi agar proses build dan pengujian tidak pernah menurunkan responsivitas platform:

| Peran host | CPU awal yang disarankan | RAM awal yang disarankan | Disk awal yang disarankan |
| --- | --- | --- | --- |
| Server Studio | 4 vCPU | 16 GB | 100 GB+ |
| Host Runner (per mesin) | 16 vCPU | 32 GB | 200 GB+ |

### Kapasitas server Studio

Studio menangani antarmuka web, orkestrasi tugas, penyimpanan artefak build, dan aplikasi pratinjau terkelola:

- **Memori**: Sediakan kapasitas untuk jumlah puncak aplikasi pratinjau dan pengujian yang berjalan bersamaan. Jika PostgreSQL berjalan di host yang sama, anggarkan memori cache basis data secara terpisah.
- **Disk**: Perhitungkan artefak build yang disimpan, direktori kerja pratinjau, lampiran yang diunggah, dan log. Seiring pertumbuhan tim, pindahkan lampiran dan artefak ke object storage—lihat [Penyimpanan berkas dan artefak](../reference/storage.md).

<span id="runner-hardware-and-concurrent-sessions"></span>

### Perencanaan konkurensi Runner

Runner menjalankan alat coding, menginstal dependensi, mengompilasi proyek, dan menjalankan pengujian otomatis—di sinilah sebagian besar beban komputasi berada:

- **Spesifikasi awal dan rasio memori**: Mulai setiap host Runner bersama dengan **16 vCPU, 32 GB RAM, dan SSD 200 GB+**, dengan alokasi **4 GB RAM per sesi bersamaan** sambil menyisakan 3–6 GB untuk sistem operasi dan layanan sistem.
- **Pemanfaatan ulang disk dan cache**: Build paralel lintas proyek berbagi cache repositori bare Git dan `.pnpm-store` berbasis hard-link, sementara garbage collection terjadwal bawaan membersihkan artefak kedaluwarsa. SSD 200–300 GB memadai untuk operasional tim secara berkelanjutan. Runner juga mendukung [jeda otomatis saat kelebihan beban](../configure/runtimes.md#resource-overload) berdasarkan ambang batas CPU, memori, dan disk.
- **Penyetelan tingkat OS**: Pada runner produksi Linux bersama, konfigurasikan batas pengaman memori cgroup, `OOMPolicy=continue`, ZRAM, dan batas thread—lihat [Penyetelan runtime](../configure/runtime-tuning.md).

## Kebutuhan tambahan aplikasi pratinjau dan pengujian

Saat meng-host pratinjau PR atau lingkungan pengujian di server Studio, tambahkan alokasi memori runtime aplikasi di atas kapasitas dasar Anda:

- **Aplikasi pratinjau PR**: Anggarkan **sekitar 500 MB RAM per pratinjau yang aktif** (penggunaan aktual bergantung pada modul aplikasi dan volume data). Delapan pratinjau bersamaan mengonsumsi sekitar 4 GB RAM tersendiri.
- **Pratinjau yang dihentikan dan disk**: Menghentikan pratinjau yang menganggur langsung membebaskan memori proses, sementara artefak build dan berkas kerja yang dipertahankan tetap tersimpan di disk.
- **Lingkungan pengujian**: Jika server yang sama juga meng-host lingkungan pengujian proyek, anggarkan kapasitas terpisah untuk lonjakan memori saat pengujian berjalan. Anda dapat menyesuaikan batas konkurensi dan waktu henti saat menganggur—atau memindahkan aplikasi pengujian ke kontainer Docker khusus—di [Lingkungan](../admin/environments.md).
