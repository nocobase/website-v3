---
title: Manajemen tenant
metaDescription: "Panduan siklus hidup pelanggan bagi tim operasional dan dukungan penyedia: penyediaan 4 langkah untuk tenant live, uji, dan privat, login pertama dan kata sandi admin awal, pembaruan portal dan perpanjangan lisensi dalam 30 detik, perlindungan baca-saja saat kedaluwarsa, pemecahan masalah teraudit, dan pemulihan dari tempat sampah."
minimumEdition: enterprise
---

Setelah versi aplikasi dan bundel portal siap, tim operasional dan customer success mengelola seluruh siklus hidup setiap pelanggan—mulai dari onboarding dan upsell di tengah kontrak hingga pemecahan masalah dan offboarding—di menu **Tenants**.

![Daftar Tenants yang memisahkan tenant Live dan Test dengan filter cepat Private, Needs attention, Expiring in 30 days, Upgradable, dan Disabled beserta kuota pengguna, portal berlisensi, versi, dan hitung mundur masa berlaku](https://static-docs.nocobase.com/v3/manual/platform/multi-tenant-list.webp)

## Menyediakan tenant baru

Pertama, buat setidaknya satu akun platform untuk administrator tenant milik pelanggan di menu **Accounts** (**biarkan peran platform kosong**—peran platform hanya mengatur akses ke konsol penyedia dan tidak diperlukan untuk SSO tenant; staf reguler pelanggan dikelola di dalam aplikasi tenant). Selanjutnya, klik **New tenant** dan ikuti panduan empat langkah berikut:

1. **Info dasar & mode pengiriman**:
   - Pilih tujuan (**Live** / **Test**) dan mode deployment (**Platform-hosted** / **Private deployment**);
   - Pilih aplikasi dan versinya (tenant live hanya menerima versi berstatus Released; tenant uji dapat memakai versi Testing; aplikasi tidak dapat diubah setelah dibuat);
   - Untuk tenant yang di-hosting di platform, pilih node deployment (node sehat dengan memori bebas mencukupi akan direkomendasikan; node tidak sehat dinonaktifkan beserta alasannya) lalu konfigurasikan **basis data terisolasi** milik tenant (SQLite cocok untuk uji coba; produksi mendukung instans khusus PostgreSQL, KingbaseES, MySQL, SQL Server, Oracle, Dameng, dan OceanBase—buat terlebih dahulu basis data kosong atau skema khusus untuk tiap pelanggan lalu klik **Test connection**; jangan pernah berbagi satu basis data atau skema antar-tenant).
2. **Portal & lisensi**: Pilih portal yang dibeli (atau terapkan **Common combination**), atur batas pengguna internal dan eksternal (batas eksternal muncul jika portal eksternal dipilih), lalu tentukan tanggal kedaluwarsa lisensi.
3. **Login & administrator tenant**: Pastikan **Platform sign-in (SSO)** tetap aktif dan pilih akun admin tenant milik pelanggan (hapus diri Anda jika Anda tidak mengelola aplikasi pelanggan tersebut).
4. **Tinjau & sediakan**: Tenant yang di-hosting di platform akan menjalankan **Simpan tenant & hak akses → Deploy instans terisolasi → Konfigurasi SSO → Terbitkan lisensi & pasang portal → Tetapkan admin & verifikasi** secara otomatis (umumnya sekitar 1 menit pada node lokal):

![Layar penyelesaian penyediaan tenant yang menampilkan 5 langkah otomatis beserta durasinya, info dasar, instans yang sedang berjalan, dan basis data PostgreSQL khusus](https://static-docs.nocobase.com/v3/manual/platform/multi-tenant-create.webp)

- **Login pertama & kata sandi awal lokal**: Setelah penyediaan selesai, simpan **kata sandi admin awal** tenant (**hanya ditampilkan satu kali**, dipakai untuk pemulihan darurat melalui `<tenant-url>/login?auth=local` apabila SSO sedang tidak tersedia; tenant yang di-hosting dapat meresetnya dari halaman detail tenant, juga ditampilkan satu kali). Saat admin pelanggan mengklik **Sign in with platform account**, login pertama mereka otomatis memberikan akses admin tenant—periksa kolom **Sub-app** pada **Tenant admins** untuk memastikannya.
- **Melanjutkan penyediaan yang gagal atau pindah node**: Jika ada langkah yang gagal (misalnya kata sandi basis data salah atau memori node tidak cukup), periksa **Deployment log** atau klik **Diagnose**, selesaikan penyebabnya, lalu klik **Retry from failed step** (sumber daya yang sudah dibuat akan dipakai ulang tanpa menduplikasi instans). Jika memori kurang, bebaskan memori lalu coba lagi, atau klik **Switch node** untuk tenant yang belum pernah dijalankan.
- **Pengaman tenant uji**: Tenant uji dikecualikan dari metrik produksi serta mendukung **isolasi trafik keluar** (memblokir email, SMS, pesan IM, dan webhook eksternal sungguhan) serta **penghapusan otomatis saat kedaluwarsa**. Dari menu **More › New test tenant** pada tenant live mana pun, tim dukungan juga dapat membuat tenant uji berkonfigurasi sama untuk mereproduksi masalah tanpa menyalin data pelanggan.
- **Pengiriman offline untuk deployment privat**: Memilih **Private deployment** melewati proses hosting dan menandai tenant sebagai **Self-hosted**. Unduh **berkas lisensi offline** yang ditandatangani dan `nocobase-tenant.env` dari **Delivery & versions**, serahkan kepada pelanggan bersama paket aplikasi, lalu catat pengiriman (**Record delivery**). Pelanggan meletakkan `nocobase-tenant.env` di sebelah `dist/`, menjalankan aplikasi, dan mengimpor lisensi di **System settings › Version & license**; untuk perpanjangan atau penambahan modul di kemudian hari, pelanggan cukup mengimpor berkas lisensi yang diterbitkan ulang.

## Pembaruan dan perpanjangan lisensi

Klik tenant mana pun untuk membuka tampilan detail tujuh tab (**Overview, Tenant admins, License & portals, Sign-in, Instance & version / Delivery & versions, Backup & restore, dan Activity log**):

![Halaman Overview detail tenant yang menampilkan info pelanggan, instans aplikasi yang berjalan, serta tren ukuran basis data 30/90 hari, penyimpanan berkas, dan pengguna aktif 7 hari](https://static-docs.nocobase.com/v3/manual/platform/multi-tenant-detail.webp)

- **Pembaruan langsung dalam 30 detik (tanpa restart)**: Menambah atau menghapus portal, mengubah batas pengguna, mengklik **Renew** di **License & portals**, atau memperbarui **Tenant admins** akan tersinkronisasi otomatis ke tenant yang di-hosting dalam waktu sekitar **30 detik** (verifikasi dengan membandingkan revisi Issued dan Applied; jika sementara offline, instans tetap berjalan memakai lisensi terakhir hingga 1 jam). Menghapus centang portal hanya mencabut akses—**tidak pernah menghapus data bisnis pelanggan**.
- **Perlindungan baca-saja otomatis saat kedaluwarsa**: Ketika lisensi kedaluwarsa, tenant beralih ke **mode baca-saja** (data tetap dapat dibaca sementara penulisan dihentikan) hingga diperpanjang. Gunakan filter **Expiring in 30 days** pada daftar untuk memantau pengguna aktif 7 hari dan catatan komunikasi sebelumnya.
- **Pelacakan referensi kontrak**: Catat **nomor kontrak** dan keterangan setiap kali mengubah lisensi atau memperpanjang agar audit keuangan dan kepatuhan tetap dapat ditelusuri di **Activity log**.
- **Tren penggunaan & aktivitas**: Ringkasan tenant yang di-hosting menampilkan grafik pertumbuhan basis data 30/90 hari, penyimpanan berkas, dan pengguna aktif 7 hari (node jarak jauh melaporkan pengguna aktif 7 hari dan ukuran PostgreSQL/MySQL yang dapat diakses langsung; berkas lokal dan SQLite pada node jarak jauh belum diukur).

## Pemecahan masalah baca-saja yang teraudit

Ketika pelanggan melaporkan kendala, tim dukungan tidak perlu meminta kata sandi admin pelanggan:

1. Klik **Enter tenant to troubleshoot** di sudut kanan atas halaman detail tenant, lalu isi alasan dan jendela waktunya.
2. Masuk ke tenant dalam **mode baca-saja** untuk memeriksa halaman dan data; waktu masuk, operator, dan waktu keluar tercatat otomatis untuk kebutuhan audit.
3. **Kebijakan akses yang dikendalikan pelanggan**: Setiap pelanggan dapat memilih di pengaturan tenant mereka sendiri apakah pemecahan masalah oleh penyedia diatur sebagai **Disabled**, **Requires temporary approval**, atau **Always allowed** (tidak tersedia untuk tenant privat atau nonaktif).

## Menonaktifkan, memulihkan, dan tempat sampah

- **Migrasi lintas node**: Saat menyeimbangkan kapasitas, memensiunkan server, atau memulihkan layanan dari node jarak jauh yang offline, klik **Migrate to another node** dari tampilan detail tenant yang di-hosting (lihat [Node deployment › Migrasi tenant antar-node](nodes.md#migrating-tenants-across-nodes)).
- **Nonaktifkan tenant**: Jeda lisensi pelanggan dan hentikan instans yang di-hosting untuk membebaskan memori node tanpa menghapus data; tenant dapat diaktifkan kembali kapan saja.
- **Hapus & Trash**: Hanya tenant yang dinonaktifkan yang dapat dihapus. Tenant yang dihapus dipindahkan ke **Trash** (sudut kanan atas daftar) terlebih dahulu dan masih dapat dipulihkan sebelum pembersihan permanen.

## Langkah selanjutnya

- Kelola kapasitas node, mode pemeliharaan, dan migrasi tenant antar node: [Node deployment](nodes.md)
- Gulirkan versi baru secara bertahap atau kirim paket upgrade privat luring: [Rilis & upgrade](releases.md)
- Delegasikan cakupan tenant dan penelusuran hanya-baca beraudit kepada tim dukungan: [Keamanan & izin](security-and-permissions.md)
