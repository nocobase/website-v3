---
title: Tugas terjadwal
metaDescription: "Pelajari kemampuan Tugas terjadwal NocoBase—tugas bisnis berkala, perlindungan tumpang tindih, riwayat eksekusi yang disensor, jalankan ulang manual, dan penjadwalan Redis multi-instans—serta cara memantaunya di System settings."
---

**Tugas terjadwal** menjalankan tugas bisnis dan pemeliharaan berkala secara andal—seperti rekonsiliasi pesanan harian, pemeriksaan tunggakan, sinkronisasi ERP/keuangan rutin, serta tugas pembersihan bawaan. Tugas dideklarasikan di dalam kode oleh plugin atau agen coding Anda dengan perlindungan tumpang tindih bawaan, riwayat eksekusi yang disensor, eksekusi ulang manual, dan penjadwalan multi-instans, yang seluruhnya didukung oleh konsol admin terpusat.

- **Akses admin**: **System settings › Schedules** (`/main/settings/automation/schedules`)

## Kemampuan inti dan pengaturan keamanan bawaan

- **Sinkronisasi otomatis tanpa kebisingan**: Tugas bisnis dan pemeliharaan sistem yang relevan bagi admin tersinkronisasi secara otomatis saat aplikasi dimulai, sementara tugas polling internal di bawah satu menit tetap disembunyikan.
- **Baca-saja secara bawaan**: Tugas pembersihan dan pemeliharaan bawaan tidak dapat dijeda atau dipicu secara tidak sengaja. Kontrol pengelolaan hanya muncul jika suatu tugas bisnis secara eksplisit mengaktifkannya dan admin memiliki izin **Manage**:
  - **Enable / disable**: Status jeda tetap bertahan meski aplikasi dimulai ulang atau di-deploy ulang, tanpa membatalkan eksekusi yang sedang berlangsung;
  - **Run now**: Memicu eksekusi manual seketika yang dicatat di [Log audit](audit-logs.md) tanpa menggeser jadwal maupun mengurangi batas eksekusi.
- **Perlindungan tumpang tindih & klaster multi-instans**: Secara bawaan akan **melewati eksekusi jika eksekusi sebelumnya masih berjalan**. Pengembangan lokal menggunakan backend `memory`; klaster multi-node beralih ke backend Redis bersama agar setiap siklus hanya berjalan pada satu instans (pastikan penulisan eksternal dan penagihan bersifat idempoten di dalam kode bisnis).

## Pemantauan dan riwayat eksekusi

Periksa tugas bisnis dan pemeliharaan sistem, pemicu, waktu eksekusi berikutnya, serta hasil terbaru pada tab **Tasks** (kegagalan disorot di bagian paling atas):

![System settings › Schedules yang menampilkan tugas bisnis dan pemeliharaan, pemicu, waktu eksekusi berikutnya, dan status](https://static-docs.nocobase.com/v3/manual/foundation/schedules-tasks-v2.webp)

Beralihlah ke tab **Run history** untuk memfilter eksekusi lintas tugas berdasarkan status (**Succeeded / Failed / Skipped / Interrupted / Queued / Running**), sumber pemicu, dan rentang waktu, memeriksa ringkasan JSON yang disensor (secara otomatis menyembunyikan kunci seperti `password`, `token`, `secret`, `key`), serta memicu **Rerun** pada eksekusi yang gagal atau terputus jika diizinkan sambil tetap menyimpan catatan kegagalan asli untuk keperluan audit:

![Tab Run history di Schedules yang menampilkan waktu terjadwal, tugas, sumber, status, durasi, dan detail](https://static-docs.nocobase.com/v3/manual/foundation/schedules-runs-v2.webp)

Pada tab **Runtime configuration**, Anda dapat memeriksa backend penjadwal, kesehatan antrean bisnis yang aktif (jumlah antrean menunggu, aktif, tertunda, dan gagal pada persetujuan, notifikasi, email, dan audit), serta menyesuaikan retensi riwayat secara langsung (default **90 hari** dan **1.000 eksekusi per tugas**, dengan memprioritaskan catatan yang gagal dan terputus).

## Antrean, message broker, dan penguncian

Selain tugas terjadwal berkala, NocoBase menyediakan tiga primitif eksekusi latar belakang pelengkap di atas fondasi yang sama (dihubungkan ke kode oleh agen coding Anda sesuai kebutuhan):

- **Antrean tugas persisten (`Queue`)**: Menjalankan beban kerja asinkron sesuai permintaan (impor massal, ekspor, pembuatan laporan) dengan penundaan, prioritas, percobaan ulang otomatis, dan ketahanan terhadap restart; klaster beralih ke backend antrean Redis bersama.
- **Message broker transaksional (`Message Broker` / RabbitMQ)**: Mengirimkan event lintas modul dan integrasi eksternal secara andal dengan jaminan Outbox / Inbox bawaan (hanya diterbitkan setelah commit basis data, dengan deduplikasi saat pengiriman). Edisi Enterprise menyertakan integrasi RabbitMQ lengkap dengan konfirmasi penerbit, sambung ulang otomatis, dan dead-letter queue.
- **Kunci konkurensi & pembatasan laju (`Concurrency`)**: Kunci terdistribusi bernama dengan perpanjangan otomatis (mencegah penagihan ganda atau race condition) serta pembatasan laju lintas klaster berbasis Redis bersama.

## Izin admin

Di [Peran dan izin](roles-and-permissions.md), Schedules memisahkan akses halaman dari izin `scheduler.schedules` **View** dan **Manage** (jeda, jalankan sekarang, jalankan ulang, retensi—bersifat sensitif), dan seluruh aksi pengelolaan dicatat di [Log audit](audit-logs.md).

## Minta agen coding Anda menambahkan tugas terjadwal

```prompt
Tambahkan tugas terjadwal rekonsiliasi pesanan harian yang berjalan pukul 02.00 Asia/Jakarta:
Bandingkan pesanan berbayar kemarin dengan bukti penerimaan pembayaran, tandai selisih yang ditemukan, lalu kembalikan ringkasan jumlahnya.
Tampilkan sebagai tugas bisnis di bawah Schedules, izinkan admin menjeda dan menjalankannya secara manual, lewati eksekusi yang tumpang tindih, pastikan menjalankan ulang di hari yang sama tidak pernah menggandakan catatan selisih, dan kirim notifikasi dalam aplikasi ke admin keuangan jika gagal.
```

## Dokumentasi terkait

- Tetapkan izin jadwal: [Peran dan izin](roles-and-permissions.md)
- Audit aksi jadwal: [Log audit](audit-logs.md)
- Pengaturan Redis multi-instans dan klaster: [Ringkasan deployment klaster](../operations/cluster/overview.md), [Konfigurasi aplikasi](../operations/configuration.md)
- Referensi pengembang: [Pengembangan › Penjadwal](../../develop/app/server/scheduler.md), [Tugas latar belakang](../../develop/app/server/jobs.md)
