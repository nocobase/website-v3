---
title: Node deployment
metaDescription: "Operasikan node deployment lokal dan jarak jauh pada Platform Multi-tenant NocoBase: pantau status node dan mode pemeliharaan, kelola instance, migrasikan tenant antar-node, serta hubungkan, pelihara, dan atasi masalah node jarak jauh."
minimumEdition: enterprise
---

Setiap tenant yang di-host platform berjalan di sebuah **node deployment**. Platform menyertakan node `Local Host` bawaan; ketika memori atau disk mulai padat atau pelanggan tertentu membutuhkan server khusus, hubungkan node jarak jauh berbasis Linux sambil tetap menjaga akses browser melalui domain platform terpadu.

Buka **Operations monitor › Deployment nodes** untuk melihat status setiap node lokal maupun jarak jauh, jumlah instance yang di-host, penggunaan CPU/memori/disk secara langsung, serta kesiapan alat cadangan basis data:

![Operations monitor › Deployment nodes yang menampilkan status node lokal, pemeliharaan, dan jarak jauh, jumlah instance ter-host, metrik sumber daya langsung, serta pemeriksaan alat cadangan](https://static-docs.nocobase.com/v3/manual/platform/multi-tenant-nodes.webp)

## Status node dan mode pemeliharaan

- **Empat status node**: **Running** (menerima tenant baru), **Maintenance** (menghentikan penempatan tenant baru tanpa mengganggu tenant yang sedang berjalan), **Disconnected** (tautan kontrol jarak jauh terputus—aplikasi yang berjalan tetap bisa diakses, tetapi deploy/upgrade/restart diblokir), dan **Unavailable** (titik masuk tidak terjangkau, host offline, atau kredensial dicabut—tenant terdampak).
- **Mode pemeliharaan & pengaturan node**: Klik node mana pun untuk melihat grafik sumber daya, sisa kapasitas, dan 5 pengguna disk lokal terbesar, **Set as default node**, mengatur **Node variables** (menyuntikkan variabel lingkungan bersama seperti `SMTP_HOST` ke seluruh instance di node tersebut; restart instance untuk menerapkan), atau klik **Enter maintenance** sebelum patching maupun pembaruan daemon (menonaktifkan peringatan sementara secara default tanpa mengganggu tenant yang sedang berjalan).

## Mengelola instance pada node

Di **Operations monitor › Instances**, filter seluruh instance ter-host (termasuk instance mandiri non-tenant) menurut node atau status, urutkan berdasarkan ukuran basis data atau berkas, lalu jalankan **Logs** (sudah disanitasi, khusus super admin), **Trends**, **Start / Stop / Restart**, atau **Resume / Cancel**. Menghentikan instance membebaskan memori node tanpa menghapus data apa pun.

| Status instance | Arti dan langkah selanjutnya |
| --- | --- |
| **Running** | Berjalan aktif atau tidur sesuai kebutuhan (otomatis aktif kembali saat ada trafik) |
| **Stopped** | Dihentikan secara manual atau tenant dinonaktifkan; klik **Start** bila diperlukan |
| **Unknown** | Tautan kontrol node jarak jauh terputus sementara akses aplikasi masih dapat dijangkau; periksa `nocobase-daemon` dan jaringan |
| **Offline** | Kegagalan tak terduga, heartbeat terlewat, atau node tidak tersedia; periksa **Logs** atau detail node |

> **Memberi ruang saat memori menipis**: Pemeriksaan kapasitas juga memperhitungkan cadangan memori untuk instance yang sedang tidur dan menolak start baru alih-alih mengeluarkan pelanggan yang sedang aktif. Menjalankan atau me-restart instance dari **Instances** saat memori kurang akan membuka dialog terpandu untuk menghentikan instance yang menganggur dan langsung mencoba ulang.

<span id="migrating-tenants-across-nodes"></span>
## Memigrasikan tenant antar-node

Saat melakukan perluasan kapasitas, memensiunkan server, atau memulihkan layanan dari node jarak jauh yang tidak terjangkau, buka halaman detail tenant ter-host lalu klik **Migrate to another node**:

- **Migrasi online**: Pilih node tujuan dengan arsitektur yang sama, memori kosong yang memadai, serta akses ke basis data eksternal milik tenant. Tenant akan memasuki mode pemeliharaan singkat selama pemindahan; data SQLite ikut dipindahkan bersama aplikasi dan berkas, sedangkan basis data eksternal tetap di tempatnya, dan salinan lama otomatis dibersihkan setelah peralihan selesai (jika masih ada cadangan lokal yang belum tersalin di node sumber, unduh terlebih dahulu).
- **Migrasi pemulihan offline**: Jika node jarak jauh tidak dapat dijangkau, pilih cadangan lengkap yang sudah tersinkron ke penyimpanan platform untuk memulihkan dan memindahkan tenant ke node sehat lainnya (pastikan salinan lama sudah berhenti dan tidak akan menyala kembali sendiri; migrasi offline tidak menyediakan pemindahan balik satu klik).

## Menghubungkan node jarak jauh

Ketika memori atau disk pada satu host mulai terbatas, atau pelanggan tertentu membutuhkan server khusus, tambahkan node jarak jauh Linux kapan saja (siapkan server dengan Node.js 24+, `curl`, serta konektivitas jaringan ke platform):

1. **Masuk menggunakan domain publik platform** lalu klik **Connect remote node**.
2. Masukkan nama node, port aplikasi, dan **alamat privat / publik** (bila keduanya diisi, platform memprioritaskan alamat privat dan beralih ke publik sebagai cadangan) untuk menghasilkan **perintah instalasi sekali pakai yang berlaku 10 menit**.
3. Jalankan perintah instalasi sebagai pengguna Linux biasa di server tujuan guna memasang dan menyalakan daemon node. Setelah panduan mengonfirmasi pemeriksaan probe lulus, pilih **Take new tenants now** atau **Stay in maintenance** (praktis saat Anda sedang menyiapkan autostart).

> [!NOTE] Hal yang perlu diperhatikan untuk node jarak jauh
> - Paket versi tenant harus sesuai dengan OS, arsitektur CPU, dan versi Node.js milik node jarak jauh agar tenant dapat diprovisi di node tersebut.
> - Di lingkungan produksi, jalankan daemon node di bawah layanan sistem (seperti `systemd`) agar otomatis menyala setelah reboot, dan jangan pernah menghapus direktori konfigurasi maupun direktori data tenant pada node.
> - Tenant di node jarak jauh yang memakai SQLite, PostgreSQL, KingbaseES, atau MySQL juga otomatis menerima cadangan platform yang disinkronkan balik ke penyimpanan platform secara default (dapat diunduh atau dipakai untuk pemulihan offline jika node bermasalah); untuk basis data eksternal lainnya, kelola cadangan eksternal dan [catat cadangan eksternal](backups-and-alerts.md#record-external-backups) sebelum upgrade.

<span id="maintain-remote-nodes"></span>
## Memelihara node jarak jauh

Menghentikan atau meng-upgrade daemon node akan me-restart tenant yang di-host di node tersebut—klik **Enter maintenance** terlebih dahulu, lalu keluar dari mode pemeliharaan setelah selesai. Dari menu **⋯** pada detail node, Anda juga dapat menjalankan **Reconnect** (mempertahankan ID node dan daftar instance setelah perubahan IP/port atau pembangunan ulang server) atau **Revoke credential** (langsung memutus akses manajemen tanpa menghentikan tenant yang sedang berjalan).

| Gejala | Solusi |
| --- | --- |
| `This Daemon home belongs to a different Main` | Direktori tersebut terikat ke platform lain; tetapkan `NOCOBASE_DAEMON_HOME` yang baru |
| Host aplikasi tidak sehat atau macet saat start | Periksa status daemon dan log di server node; umumnya disebabkan bentrok port |
| Node berstatus **Disconnected** setelah reboot | Autostart belum dikonfigurasi; kelola daemon node dengan `systemd` atau layanan init lainnya |
| Node berstatus **Unavailable** atau titik masuk tidak terjangkau | Jalankan `curl <node-address>/__live` dari host platform (harus mengembalikan `{"status":"ok"}`), periksa firewall/proxy, lalu klik **Re-check** |

## Dokumentasi terkait

- Pantau ketersediaan node, ambang sumber daya, dan peredaman otomatis saat pemeliharaan: [Cadangan & peringatan](backups-and-alerts.md)
- Buka, migrasikan, dan kelola instans pelanggan pada node yang terhubung: [Manajemen tenant](tenants.md)
- Alur upgrade platform dan endpoint pemeriksaan kesehatan eksternal: [Deployment & pengaturan awal](deploy.md)
