---
title: Ringkasan deployment klaster
metaDescription: "Jalankan NocoBase 3 Enterprise pada beberapa instans di balik load balancer: periksa kesenjangan lewat Cluster readiness (/settings/distributed), siapkan infrastruktur bersama dan backend terdistribusi, sinkronkan konfigurasi runtime, lalu selesaikan verifikasi dua instans."
---

Ketika satu instans mulai kekurangan CPU, ruang konkurensi, atau toleransi kesalahan—atau Anda ingin layanan tetap aktif saat satu node dihentikan—Anda dapat menjalankan beberapa instans aplikasi NocoBase 3 yang sama di balik sebuah load balancer. Semua instans berbagi satu basis data, penyimpanan bersama, dan satu URL publik, sehingga dari luar terlihat seperti satu aplikasi tunggal.

Menjalankan lebih banyak proses saja tidak otomatis menjadikan aplikasi bersifat klaster. Jika cache autentikasi, tugas terjadwal, kunci konkurensi, pengiriman realtime, penyimpanan berkas, atau pembuatan ID masih bersifat lokal di tiap proses, permintaan berurutan yang jatuh ke instans berbeda akan menghasilkan sesi yang tidak konsisten, tugas duplikat, atau berkas unggahan yang tidak bisa dibaca. Ikuti urutan yang benar: **nilai kesenjangan di Cluster readiness → beralih ke infrastruktur bersama dan backend terdistribusi → rilis beberapa instans → verifikasi menyeluruh pada dua instans nyata**.

| Topologi | Paling cocok untuk | Panduan detail |
| --- | --- | --- |
| **Klaster PM2 / replika Docker Compose** | Memanfaatkan banyak core CPU di satu server atau host Linux konvensional | [Klaster PM2 dan Docker Compose](pm2-and-docker.md) |
| **Kubernetes / Helm** | Ketersediaan tinggi lintas node, pemulihan otomatis, rolling update, dan orkestrasi kontainer | [Deployment Kubernetes dan Helm](kubernetes.md) |

## Kapan Anda memerlukan deployment klaster

- **Tetap satu instans**: Tim kecil hingga menengah dengan kapasitas perangkat keras yang masih lega dan dapat menerima jendela pemeliharaan singkat saat upgrade biasanya lebih tepat menggunakan konfigurasi Docker atau PM2 instans tunggal di [Deployment produksi](../deployment/overview.md).
- **Beralih ke klaster**: Saat Anda membutuhkan penskalaan horizontal lintas core atau node, ketahanan terhadap kegagalan proses atau node tunggal, koordinasi tugas latar dan jadwal lintas node, atau deployment di Kubernetes.

## Menilai kesiapan lewat Cluster readiness

Aplikasi Enterprise sudah memasang dan mengaktifkan **Cluster readiness** (`@nocobase/app-plugin-cluster-readiness`) sejak awal, yang menambahkan halaman diagnostik baca saja **System settings › Cluster readiness** (`/settings/distributed`). Halaman ini mengevaluasi konfigurasi efektif instans yang merespons terhadap persyaratan multi-instans.

### Ringkasan kesiapan dan pemeriksaan berjenjang

![Ringkasan Cluster readiness dengan keterangan status kesiapan dan progres, kartu ringkasan layanan bersama/sinkronisasi/ID, serta pemeriksaan berdasarkan tingkat keparahan beserta perbaikan konfigurasi](https://static-docs.nocobase.com/v3/manual/operations/cluster-readiness-overview-annotated.webp)

1. **Status kesiapan dan progres**: Merangkum apakah aplikasi sudah siap, hampir siap dengan item yang perlu dikonfirmasi, atau terblokir, lengkap dengan jumlah item **Must fix**, **To confirm**, dan **Passed**.
2. **Kartu ringkasan lingkungan**: Menampilkan kondisi layanan bersama, sinkronisasi konfigurasi, dan pembuatan ID agar terlihat sekilas, dengan drawer detail sekali klik.
3. **Pemeriksaan berdasarkan tingkat keparahan dan perbaikan konfigurasi**: Mengaudit koneksi SQLite, disk lokal, layanan bersama yang masih lokal, `workerId` Snowflake manual, `secrets.keys` atau `app.publicOrigin` yang belum diatur, serta drift sinkronisasi runtime. Plugin Enterprise lain (seperti [Log audit](../../foundation/audit-logs.md)) juga mendaftarkan aturannya di sini, dan membuka setiap item pemeriksaan menyediakan potongan `config.yml` yang bisa langsung disalin.

### Drawer layanan bersama, sinkronisasi konfigurasi, dan pembuatan ID

Tiga kartu **Environment snapshot** di bawah ringkasan menyoroti kondisi runtime inti dan membuka drawer detail masing-masing:

![Drawer layanan bersama inti yang dibuka pada bagian Caching, menampilkan adaptor aktif, penggunaan, plugin Redis Enterprise yang dibutuhkan, dan potongan config.yml siap salin](https://static-docs.nocobase.com/v3/manual/operations/cluster-readiness-services.webp)

- **Detail layanan bersama**: Membuka panel samping yang mendaftar Caching, Concurrency locks, Background jobs, Queue, Realtime messages (serta Message broker jika aktif) beserta adaptor aktif tiap layanan, sumber konfigurasi, pemakaiannya, paket Enterprise yang diperlukan, dan potongan peralihan `config.yml` siap salin.
- **Detail sinkronisasi konfigurasi**: Menampilkan `config.store.type`, `config.notifier.adapter`, revisi konfigurasi saat ini, dan kesehatan node daring (revisi tertinggal, jumlah galat, atau perbedaan lapisan deployment/lingkungan).
- **Pembuatan ID dan instans aktif**: Mengarahkan ke pemeriksaan `workerId` manual jika masih manual; begitu `@nocobase/app-plugin-snowflake-worker` (termasuk entri kliennya) terdaftar dengan `mode: auto`, halaman ini juga menampilkan tabel **Running instances** berisi host, PID, heartbeat, dan status. Untuk slot berstatus **Possibly lost** (tanpa heartbeat selama 2 menit), operator yang memegang izin khusus manusia berisiko tinggi untuk pelepasan `snowflakeWorker` dapat meninjau dan melepas ID tersebut dengan aman setelah memastikan prosesnya benar-benar berhenti permanen.

### Izin dan batasan diagnostik

- **Kontrol akses**: Di bawah **System settings** pada [Peran dan izin](../../foundation/roles-and-permissions.md), halaman ini dilindungi oleh `settings.distributed`, sementara `GET /api/distributed/status` dilindungi oleh `cluster.readiness` (**View cluster status**; kunci API dengan izin tersebut dapat memanggilnya untuk pemantauan eksternal). Respons melewati skema tertutup yang tidak pernah mengekspos alamat host, nama pengguna, kata sandi, atau token, dan selalu menyertakan header `Cache-Control: no-store`.
- **Diagnostik baca saja bukan verifikasi penuh**: Mengaktifkan Cluster readiness tidak otomatis memasang plugin Redis maupun mengubah aplikasi menjadi terdistribusi. Hasilnya **hanya mencerminkan satu instans yang menjawab permintaan** dan tidak dapat menggantikan pengujian dua instans. Begitu seluruh item **Must fix** selesai, daftar periksa **Before going live** akan terbuka di bagian bawah untuk memandu verifikasi manual di minimal dua instans.

## Menyiapkan infrastruktur bersama dan plugin terdistribusi

### Basis data bersama, penyimpanan berkas, secret, dan titik masuk

Siapkan fondasi bersama sebelum menyalakan instans kedua:

- **Basis data server bersama**: Hubungkan semua instans ke PostgreSQL, MySQL, atau basis data server lain yang didukung secara bersamaan (jangan pernah menyalin berkas SQLite ke banyak kontainer). Migrasikan dari SQLite terlebih dahulu dan pasang driver basis data target di dependensi aplikasi sebelum melakukan build.
- **Penyimpanan berkas bersama**: Berkas yang diunggah lewat instans A harus bisa dibaca dari instans B dan worker latar belakang. Gunakan penyimpanan objek (seperti S3 atau Alibaba Cloud OSS, lihat [Penyimpanan berkas](../../foundation/file-storage.md)) atau sistem berkas bersama lintas node, lalu audit pengikatan disk eksplisit di setiap koleksi berkas—mengubah `drive.default` tidak memindahkan berkas lama maupun menimpa disk yang dipilih eksplisit. Perlakukan `APP_STORAGE_DIR` tiap instans murni sebagai ruang sementara lokal.
- **Redis bersama (dan RabbitMQ jika dipakai)**: Sediakan Redis bersama untuk Caching, Concurrency, Jobs, Queue, dan Realtime lintas instans. Aktifkan persistensi dan atur `maxmemory-policy noeviction` pada Redis yang melayani Jobs dan Queue agar pekerjaan dalam antrean tidak pernah terbuang. Jika aplikasi Anda memakai Message Broker untuk event domain atau integrasi eksternal, sediakan pula RabbitMQ bersama dengan vhost khusus (exchange, queue, binding, dan perutean dead-letter harus dibuat sebelumnya oleh administrator RabbitMQ).
- **Secret, URL publik, dan namespace yang konsisten**: Setiap instans harus berbagi `secrets.keys`, secret autentikasi/sesi, `APP_PUBLIC_ORIGIN`, dan `APP_BASE_PATH` yang persis sama. Gunakan namespace Redis, `keyPrefix` cache, dan vhost RabbitMQ yang sama di seluruh replika dalam satu lingkungan, sambil memisahkan staging dan produksi dengan namespace serta vhost berbeda. Konfigurasikan reverse proxy atau load balancer agar meneruskan header protokol, cookie, dan upgrade WebSocket (lihat [Reverse proxy dan HTTPS](../deployment/reverse-proxy.md)); sticky session tidak dapat menggantikan backend bersama.

### Menambahkan plugin backend terdistribusi Enterprise sesuai kebutuhan

Pasang dan daftarkan plugin di **repositori sumber aplikasi** lalu build ulang—jangan pernah memasang paket di dalam kontainer yang sedang berjalan atau direktori rilis. Tambahkan hanya backend yang memang dibutuhkan aplikasi menurut Cluster readiness (memasang dan mendaftarkan plugin tidak otomatis mengganti default memori; Anda tetap harus memilih backend bersama tersebut di `config.yml` produksi):

| Kapabilitas | Pengguna umum | Plugin Enterprise | Catatan penting |
| --- | --- | --- | --- |
| **Caching** | Cache kueri, status sementara autentikasi, penghitung rate limit | `@nocobase/app-plugin-caching-redis` | Menggunakan `providers` + `driver: redis`; jika memakai `@nocobase/session` secara langsung, alihkan juga `session.default` |
| **Concurrency** | Kunci sumber daya bersama, kunci outbox transaksional Message Broker | `@nocobase/app-plugin-concurrency-redis` | Pertahankan paket open source `@nocobase/app-plugin-concurrency`; wajib untuk Message Broker transaksional |
| **Jobs** | [Tugas terjadwal](../../foundation/schedules.md), notifikasi, sinkronisasi email, pengindeksan basis pengetahuan | `@nocobase/app-plugin-jobs-redis` | Periksa `scheduler.jobs`, `notification.jobs`, `mail.jobs`, dan `knowledge.jobs` dari pilihan `memory` eksplisit |
| **Queue** | Tugas tertunda, prioritas, rate limit tingkat klaster | `@nocobase/app-plugin-queue-redis` | Terpisah dari Jobs; tuntaskan pekerjaan lokal yang tertunda sebelum beralih |
| **Realtime** | Notifikasi dalam aplikasi, pembaruan progres, penyegaran daftar langsung | `@nocobase/app-plugin-realtime-redis` | Redis Pub/Sub tidak terisolasi oleh indeks `db`; berikan `realtime.namespace` berbeda untuk tiap lingkungan |
| **Message Broker** | Event domain transaksional, olah pesan eksternal | `@nocobase/app-plugin-message-broker-rabbitmq` | Pertahankan paket open source `@nocobase/app-plugin-message-broker`; memverifikasi exchange dan queue yang sudah dibuat saat startup |
| **Snowflake worker ID otomatis** | Primary key numerik lintas replika | `@nocobase/app-plugin-snowflake-worker` | Mengalokasikan 32 slot `workerId` (`0`–`31`) lewat basis data server default; jaga sinkronisasi jam NTP |

Untuk urutan pendaftaran plugin dan skema lengkap `config.yml`, lihat [Pengembangan › Perakitan plugin](../../../develop/framework/plugin-assembly.md), [Referensi konfigurasi](../../../develop/reference/configuration.md).

### Sinkronisasi konfigurasi runtime dan konsistensi node

Berlandaskan model konfigurasi berlapis di [Konfigurasi aplikasi](../configuration.md), jaga seluruh node tetap konsisten:

- **Lapisan statis identik**: Mount berkas `config.yml` yang sama dan variabel lingkungan konfigurasi yang identik di setiap replika; bedakan hanya pengenal per-instans (`APP_CONFIG_NODE_ID`, serta `SNOWFLAKE_WORKER_ID` jika manual).
- **Lapisan dinamis bersama**: Dengan default `config.store.type: database`, pengaturan runtime yang disimpan di instans mana pun ditulis ke basis data server bersama lalu di-poll oleh node lain setiap 30 detik secara default (`config.sync.pollIntervalMs`), atau disiarkan seketika jika adaptor notifier bersama terdaftar (`config.notifier.adapter`). Tim GitOps ketat dapat menetapkan `config.store.type: none` untuk mode statis murni.
- **Diagnostik sinkronisasi**: Periksa revisi node daring, penanda butuh restart, dan drift deployment/lingkungan kapan saja melalui drawer **Configuration sync** di `/settings/distributed` atau lewat `pnpm nocobase config status`.

## Alur kerja rilis terpadu dan verifikasi dua instans

### Memisahkan migrasi basis data dari startup instans

Baik menggunakan PM2, Docker Compose, maupun Kubernetes, jangan pernah biarkan beberapa replika berlomba menjalankan migrasi atau seed saat startup. Nonaktifkan auto-run secara eksplisit di `config.yml` produksi untuk setiap koneksi yang dikelola:

```yaml
database:
  connections:
    main:
      migrations:
        autoRun: false
      seeds:
        autoRun: false
```

Ikuti empat langkah berurutan yang sama pada setiap rilis awal maupun upgrade:

1. **Validasi dan cadangkan**: Siapkan satu build atau image yang konsisten, konfigurasi produksi, dan layanan bersama, lalu cadangkan basis data serta berkas. Saat migrasi pertama dari satu instans, hentikan permintaan baru dan tuntaskan tugas lokal yang masih tertunda.
2. **Jalankan migrasi basis data sekali saja**: Eksekusi `node dist/cli/index.js db apply --connection main --json` (atau `--all`) dari perintah terpisah atau Job satu kali jalan. Jika gagal, berhenti segera tanpa menyalakan replika baru.
3. **Nyalakan atau rilis replika**: Setelah migrasi berhasil, jalankan seluruh replika dan tunggu `/main/api/healthz` melaporkan status sehat.
4. **Selesaikan verifikasi dua instans**: Pastikan perilaku lintas instans berjalan benar sebelum mengarahkan lalu lintas produksi.

<span id="two-instance-acceptance-checklist"></span>
### Daftar periksa penerimaan dua instans

Lolos `config check`, `/api/healthz`, dan `/settings/distributed` belum membuktikan koordinasi lintas instans berjalan baik. Sebelum mengalihkan lalu lintas produksi, verifikasi setiap poin yang berlaku pada dua instans nyata (Instans A dan Instans B) yang terhubung ke layanan bersama yang sama:

| Area | Hasil yang diharapkan terlihat |
| --- | --- |
| **Autentikasi, izin, dan secret** | Masuk di Instans A tetap sah saat permintaan diarahkan ke Instans B dengan izin yang identik; keluar membatalkan sesi di keduanya |
| **Penyimpanan berkas** | Berkas yang diunggah lewat A dapat diunduh lewat B dengan pemeriksaan izin yang sama, dan tugas latar membaca lampiran dengan normal |
| **Caching dan kunci konkurensi** | Penulisan/invalidasi cache bersama di A terlihat di B; permintaan bersamaan ke A dan B pada sumber daya terkunci tetap saling eksklusif |
| **Jobs dan Queue** | Tugas yang dikirim di A diproses oleh B; tugas terjadwal hanya berjalan sekali per interval, bukan sekali per replika |
| **Realtime dan WebSocket** | Browser yang terhubung ke B menerima notifikasi dalam aplikasi atau event progres yang dipublikasikan dari A, lalu memulihkan status setelah tersambung ulang |
| **Pembuatan ID dan sinkronisasi konfigurasi** | Operasi insert bersamaan di A dan B bebas bentrok ID; pengaturan daring yang disimpan di A berlaku di B dalam rentang interval sinkronisasi |
| **Failover** | Menghentikan satu instans tetap menjaga permintaan dan sesi berjalan mulus pada instans yang tersisa |

## Deploy dengan agen coding

Sebelum mengubah kode atau menambah instans, minta agen pengembangan lokal Anda melakukan audit baca saja menggunakan Skill Cluster readiness bawaan:

```prompt
Saya berencana menjalankan aplikasi ini sebagai dua instans di balik load balancer dengan satu URL publik bersama.
Periksa konfigurasi saat ini, plugin yang terdaftar, penyimpanan berkas, dan modul bisnis, lalu daftarkan setiap komponen status lokal (basis data, caching, kunci konkurensi, jobs, queue, realtime, message broker, penyimpanan berkas, pembuatan ID, dan konfigurasi runtime) yang harus dialihkan ke backend bersama beserta plugin Enterprise yang dibutuhkan. Bagikan daftar periksanya dulu tanpa mengedit berkas atau melakukan deployment.
```

Setelah rencana dikonfirmasi serta basis data bersama, Redis, penyimpanan objek, dan akses host siap, serahkan proses rilis dan verifikasi kepada agen (simpan secret di berkas lokal atau variabel lingkungan, bukan di dalam prompt):

```prompt
Terapkan rencana adaptasi klaster yang sudah dikonfirmasi dan verifikasi pada dua instans di lingkungan staging kami.
Detail koneksi untuk basis data bersama, Redis, penyimpanan objek, dan server target tersedia di direktori deployment lokal.
Pasang dan daftarkan plugin terdistribusi Enterprise yang dibutuhkan, nonaktifkan migrasi otomatis saat startup, jalankan migrasi basis data sekali saja, nyalakan dua replika, lalu verifikasi seluruh poin pada daftar periksa penerimaan dua instans—termasuk masuk lintas instans, akses berkas, jadwal yang tidak terduplikasi, pengiriman realtime, dan penghentian satu replika. Laporkan hasil aktual untuk setiap pemeriksaan.
```

## Dokumentasi terkait

- Menjalankan beberapa proses atau kontainer di host Linux: [Klaster PM2 dan Docker Compose](pm2-and-docker.md)
- Deploy, rilis, dan pengemasan Helm Chart di Kubernetes: [Deployment Kubernetes dan Helm](kubernetes.md)
- Konfigurasi berlapis, penyimpanan runtime, dan rotasi `secrets.keys`: [Konfigurasi aplikasi](../configuration.md)
- Dasar deployment satu instans dan reverse proxy HTTPS: [Ringkasan deployment produksi](../deployment/overview.md), [Konfigurasi reverse proxy dan HTTPS](../deployment/reverse-proxy.md)
- Referensi multi-instans dan plugin terdistribusi tingkat kode: [Pengembangan › Perakitan plugin](../../../develop/framework/plugin-assembly.md), [Referensi konfigurasi](../../../develop/reference/configuration.md)
