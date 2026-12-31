---
title: Sinkronisasi pengguna
metaDescription: "Sinkronkan pengguna dan departemen dari LDAP / Active Directory: tambahkan sumber, tinjau departemen bernama sama dan pengguna duplikat, lihat pratinjau sebelum menulis, periksa riwayat, serta tangani akun yang sudah ada, perubahan direktori, dan masalah umum."
---

**Sinkronisasi pengguna** membaca pengguna dan departemen dari LDAP / Active Directory ke dalam aplikasi Anda. Administrator dapat menyiapkan akun dan departemen sebelum karyawan masuk untuk pertama kali. Sebelum data ditulis, Anda dapat meninjau setiap item dan melihat pratinjaunya; tidak ada data yang berubah sampai Anda mengonfirmasi. Setiap sinkronisasi dimulai secara manual oleh administrator. Sinkronisasi tidak pernah menonaktifkan atau menghapus akun, dan tidak menghapus departemen.

- **Akses admin**: **System settings › User sync** (`/main/settings/user-sync/sources`)

![System settings › User sync: jenis, mode koneksi, cakupan, dan hasil terakhir setiap sumber (tangkapan layar menampilkan antarmuka berbahasa Mandarin)](/assets/manual/foundation/user-sync-sources-zh.webp)

## Sebelum memulai

1. Daftarkan plugin sinkronisasi pengguna dan plugin LDAP di direktori aplikasi, lalu mulai ulang aplikasi:

   ```bash
   pnpm nocobase plugin register user-sync auth-ldap
   ```

2. Siapkan akun layanan yang dapat membaca direktori. Akun ini harus dapat melihat semua pengguna dan unit organisasi (OU) yang akan disinkronkan beserta atributnya. Izin baca saja sudah cukup.
3. Berikan izin **Manage user sync** kepada orang yang menjalankannya di [Peran dan izin](roles-and-permissions.md). Izin ini memungkinkan pembuatan dan penautan akun serta perubahan semua departemen, jadi berikan hanya kepada administrator yang mengelola data organisasi.

Sinkronisasi departemen juga memerlukan plugin departemen, yang sudah termasuk dalam templat bawaan. Tanpa plugin itu, Anda tetap dapat menyinkronkan pengguna saja.

## Menambahkan sumber

Kelola sumber di halaman ini. Pengaturan tersimpan di basis data. Tambahkan sumber yang sebelumnya hanya ada di `config.yml`. Jika sudah ada riwayat sinkronisasi, minta administrator memigrasikan sumber dengan ID asli terlebih dahulu.

Satu sumber mewakili satu direktori atau sebagian darinya. Di tab **Sources**, klik **Add source**, isi nama, pilih jenis sumber **LDAP / Active Directory**, lalu pilih mode koneksi:

| | Link existing authenticator (disarankan) | Standalone |
| --- | --- | --- |
| Pengaturan koneksi | Memakai pengaturan metode masuk LDAP di [Autentikasi](authentication.md) | Diisi langsung di sumber |
| Masuk dengan LDAP setelah sinkronisasi | Bisa, akun sudah ditautkan saat sinkronisasi | Tidak bisa, hanya pengguna dan departemen yang disinkronkan |
| Nama dan email | Mengikuti **Update the name at sign-in** dan **Update the email at sign-in** pada metode masuk | Nama diperbarui, email tidak |
| Set izin akun baru | Diberikan sesuai pengaturan metode masuk | Hanya izin bawaan sistem |

Setelah ada data yang ditulis, mode koneksi, metode masuk, dan atribut ID eksternal tidak dapat diganti lagi.

Menghapus autentikator menghentikan sinkronisasi. Buat kembali dengan nama, jenis, dan atribut ID eksternal yang sama. Perubahan atribut hanya memerlukan konfirmasi jika ada akun tertaut.

### Menautkan metode masuk yang ada

1. Buka **System settings › Authentication**, klik **+** di kanan atas daftar metode masuk, lalu pilih **LDAP / Active Directory**.
2. Isi jenis direktori, server, basis pencarian pengguna, dan akun layanan. Jika server memakai sertifikat internal, isi juga sertifikat CA.
3. Klik **Test connection**. Setelah muncul "The connection works.", klik **Add and turn on**.
4. Kembali ke formulir penambahan sumber dan pilih metode masuk ini. DN dasar dan filter pengguna terisi otomatis.

![Menambahkan sumber sinkronisasi: setelah memilih jenis LDAP dan metode masuk yang ada, DN dasar dan filter pengguna terisi otomatis](/assets/manual/foundation/user-sync-source-zh.webp)

Satu metode masuk hanya dapat dipakai oleh satu sumber. Setelah metode masuk dimatikan, sumber yang ditautkan tetap dapat disinkronkan.

### Koneksi mandiri

Cocok untuk direktori yang hanya perlu disinkronkan tanpa login LDAP. Isi jenis direktori, atribut ID eksternal, server, dan akun layanan, lalu klik **Test connection** untuk memastikannya.

Alamat server harus memakai `ldaps://`, atau `ldap://` yang dienkripsi dengan StartTLS. Jika alamat server diubah di kemudian hari, Anda perlu memasukkan kata sandi lagi.

### Cakupan dan penautan akun

| Pengaturan | Fungsi |
| --- | --- |
| **Base DN** | Hanya pengguna dan departemen di bawah lokasi ini yang dibaca. Lokasi itu sendiri tidak menjadi departemen |
| **User filter** | Menentukan entri mana yang dianggap pengguna. Jika Anda menulis filter sendiri untuk Active Directory, kecualikan akun komputer |
| **Link users by username**, **Link users by email** | Menautkan akun yang ada secara otomatis jika nama pengguna atau email cocok dan namanya juga sama. Jika dimatikan, administrator mengonfirmasi satu per satu |
| **Create accounts for new users** | Jika dimatikan, akun yang ada hanya ditautkan dan diperbarui. Harus aktif jika kedua pengaturan di atas dimatikan |
| **Parent department** | Departemen tempat departemen dari sumber diletakkan. Jika kosong, semuanya berada di tingkat teratas |
| **Create a department** | Departemen dibuat di bawah induk yang dipilih saat sumber disimpan. Pilih nama lain jika sudah ada nama yang sama di tingkat tersebut. |

Jika ada beberapa sumber, sebaiknya tetapkan departemen induk dan aktifkan **Create a department** untuk setiap sumber tambahan sebelum sinkronisasi pertamanya. Misalnya, letakkan semua departemen dari direktori pabrik di bawah "Kantor pusat / Pabrik Suzhou" agar tidak bentrok dengan departemen bernama sama di kantor pusat.

![Memilih departemen induk "总公司" (Kantor pusat) untuk pabrik Suzhou dan membuat departemen "苏州工厂" (Pabrik Suzhou) di bawahnya](/assets/manual/foundation/user-sync-scope-zh.webp)

## Menjalankan sinkronisasi

Untuk sumber baru, klik **Save and start sync**. Untuk sumber yang sudah ada, pilih **Start sync** dari menu di ujung baris. Jika Anda meninggalkan halaman sebelum mengeklik **Confirm and write**, sinkronisasi dibatalkan dan tidak ada data yang berubah.

Sumber yang tidak menyinkronkan departemen tidak memiliki tinjauan departemen, dan sumber yang tidak menyinkronkan pengguna tidak memiliki tinjauan pengguna. Langkah yang tidak memiliki item untuk ditinjau akan dilewati.

### Membaca data

Seluruh direktori dibaca halaman demi halaman. Jika koneksi terputus, akses ditolak, atau batas pengembalian server tercapai, sinkronisasi berhenti dan menampilkan alasannya. Tidak ada data yang ditulis dan tidak ada riwayat yang dibuat.

### Meninjau departemen

Jika departemen dari sumber bernama sama dengan departemen yang sudah ada pada tingkat yang sama, pilih tindakannya di sini:

![Meninjau departemen: "市场部" (Pemasaran) yang ada diganti namanya menjadi "市场部（原）" (Pemasaran, lama), dan departemen dari sumber disinkronkan](/assets/manual/foundation/user-sync-review-departments-zh.webp)

| Tindakan | Hasil | Sinkronisasi berikutnya |
| --- | --- | --- |
| **Rename existing** | Departemen dari sumber disinkronkan. Departemen yang ada mendapat nama baru, sedangkan anggota dan izinnya tetap | Tidak ditanyakan lagi |
| **Ignore this time** (bawaan) | Departemen ini dan semua di bawahnya tidak disinkronkan. Penggunanya tetap disinkronkan, tetapi tanpa departemen ini | Ditanyakan lagi |
| **Always ignore** | Sama seperti di atas | Tidak ditanyakan lagi. Dapat dipulihkan di pengaturan sumber |

Kedua departemen tidak pernah digabungkan. Departemen yang disinkronkan oleh sumber lain tidak dapat diganti namanya. Untuk mempertahankan keduanya, tetapkan departemen induk bagi salah satu sumber.

### Meninjau pengguna

Jika nama pengguna atau email sama dengan akun yang ada tetapi belum pasti orangnya sama, administrator yang memutuskan:

![Meninjau pengguna: 张薇 dan 张伟 memiliki nama pengguna yang sama tetapi nama berbeda, dan administrator memilih menautkan, membuat, atau mengabaikan](/assets/manual/foundation/user-sync-review-users-zh.webp)

- **Link to existing account**: orangnya sama. Selanjutnya ia dikenali dengan ID eksternal, sehingga tidak tertukar meskipun namanya berubah.
- **Create account**: mereka dua orang berbeda. Nama pengguna yang sudah dipakai dikosongkan, dan email yang sudah dipakai diganti dengan alamat sementara yang tidak dapat menerima surat.
- **Ignore this time** (bawaan): tidak ditulis kali ini dan akan ditanyakan lagi.
- **Always ignore**: selalu dilewati. Dapat dipulihkan di pengaturan sumber.

**Link in bulk** berlaku untuk semua pengguna hasil filter saat ini yang emailnya sama, termasuk yang namanya berbeda. Jika satu email dipakai beberapa orang, tinjau dahulu satu per satu.

Akun administrator sistem, akun layanan, dan akun yang sudah dihapus tidak dapat ditautkan.

### Melihat pratinjau perubahan

Pratinjau menampilkan struktur departemen setelah sinkronisasi, serta apakah setiap pengguna akan dibuat, ditautkan, diperbarui, diabaikan, atau hanya dicantumkan sebagai pengingat. Klik **Back** untuk mengubah pilihan. Jika semuanya sudah benar, klik **Confirm and write**.

![Pratinjau perubahan: departemen ditampilkan menurut susunan setelah sinkronisasi, dengan tanda pada yang baru dan yang berganti nama](/assets/manual/foundation/user-sync-preview-zh.webp)

Pada sinkronisasi pertama, atau setelah mengganti akun layanan, DN dasar, atau filter, perhatikan khususnya "Not found in the source" yang tidak semestinya.

### Selesai

Anda dapat meninggalkan halaman saat data sedang ditulis; penulisan tetap berjalan. Halaman akhir merangkum hasil dan mencantumkan hal yang perlu diperhatikan:

![Sinkronisasi selesai: 23 dibuat, 1 ditautkan, 1 diabaikan, beserta pengguna yang diabaikan](/assets/manual/foundation/user-sync-done-zh.webp)

- **Error**: tidak ditulis. Atasi sesuai penjelasan, lalu sinkronkan lagi. Yang sudah ditulis tidak akan dibuat dua kali.
- **Ignore this time**: sinkronisasi berikutnya akan bertanya lagi.
- **Reminder**: keadaan di sumber dan aplikasi tidak sama. Misalnya, pengguna sudah nonaktif di direktori tetapi masih dapat masuk ke sistem ini, atau tidak ditemukan di sumber ("Not found in the source"). Sinkronisasi tidak mengubahnya. Administrator memutuskan apakah akan menonaktifkan, mengaktifkan, atau menghapusnya.

**Selesai jika**: Anda memulai sinkronisasi lagi dan halaman menampilkan "Everything is up to date". Item yang diabaikan kali ini akan ditanyakan lagi, dan pengingat yang belum ditangani tetap dicantumkan.

## Melihat riwayat sinkronisasi

Setiap sinkronisasi yang sudah dikonfirmasi disimpan di tab **History** dan dapat difilter menurut sumber dan hasil. Klik waktunya untuk melihat jumlah yang dibaca, perubahan departemen, dan hasil untuk setiap pengguna.

![Detail sinkronisasi: hasil, operator, jumlah yang dibaca, dan perubahan setiap departemen](/assets/manual/foundation/user-sync-record-zh.webp)

| Hasil | Arti |
| --- | --- |
| **Succeeded** | Tidak ada kesalahan. Item yang diabaikan dan pengingat tidak memengaruhi hasil |
| **Partly succeeded** | Sebagian item tidak ditulis, sisanya sudah ditulis |
| **Failed** | Penulisan terputus, atau semua item yang harus ditulis gagal |

Setelah sumber dihapus, pengguna, departemen, dan riwayat yang sudah disinkronkan tetap disimpan.

## Jika sudah ada akun yang dibuat manual

Jika aplikasi sudah memiliki akun yang dibuat manual, sinkronkan dahulu, baru buka login LDAP. Jika login dibuka lebih dahulu, dengan pengaturan bawaan karyawan yang emailnya sama dengan akun yang ada akan gagal masuk, sedangkan yang emailnya berbeda mendapat akun baru yang nantinya tidak digabungkan otomatis dengan akun semula.

### Sinkronkan dahulu

1. Tambahkan metode masuk LDAP di **Authentication**. Metode ini langsung aktif setelah ditambahkan, jadi segera pilih **Turn off** dari menunya.
2. Tambahkan sumber yang ditautkan ke metode masuk ini, lalu mulai sinkronisasi.
3. Di **Review users**, konfirmasikan satu per satu akun yang namanya berbeda. Jika akun semula tidak memiliki nama pengguna dan emailnya berbeda dari direktori, isi dahulu nama penggunanya. Jika tidak, akun baru akan dibuat.

### Lalu buka login

1. Lihat detail sinkronisasi dan pastikan hasil untuk akun semula adalah "Linked".
2. Kembali ke **Authentication** dan aktifkan metode masuk LDAP tersebut.
3. Masuk dengan akun karyawan yang sudah ditautkan dan pastikan Anda masuk ke akun semula.

## LDAP / Active Directory

Departemen berasal dari unit organisasi (OU) di direktori, dan departemen utama pengguna adalah OU induk yang terdekat. Kontainer bawaan Active Directory seperti `Users` bukan OU dan tidak menjadi departemen, sehingga pengguna yang berada langsung di dalamnya tidak memiliki departemen. Departemen yang ditambahkan manual tetap disimpan sebagai departemen rangkap.

### Beberapa metode masuk

Jika kantor pusat dan pabrik masing-masing memiliki direktori, tambahkan metode masuk dan sumber untuk setiap direktori. Setelah orang yang sama ditautkan ke satu akun, ia dapat masuk dengan kedua direktori. Nama, email, dan departemen utama diperbarui oleh sumber yang ditautkan lebih dahulu, sedangkan departemen dari sumber lain menjadi departemen rangkap. Sinkronkan lebih dahulu direktori yang ingin Anda jadikan acuan.

Bagian yang disimpan di server lain, seperti domain anak Active Directory, tidak dibaca otomatis. Pratinjau mencantumkan lokasi yang tidak terbaca, dan sinkronisasi itu tidak melaporkan siapa pun sebagai "Not found in the source". Jika data ini diperlukan, tambahkan sumber lain untuk server yang bersangkutan. Domain anak dan rujukan antarserver (referral) belum diuji di lingkungan Windows AD yang sebenarnya, jadi periksa pratinjau dan jumlah yang dibaca dengan saksama pada sinkronisasi pertama.

### Izin akun layanan

Direktori biasanya menyembunyikan hal yang tidak boleh dilihat akun layanan, bukan menampilkan kesalahan. Sinkronisasi tampak normal, tetapi sebagian pengguna dan departemen tidak ada. Yang pernah disinkronkan akan dilaporkan sebagai "Not found in the source".

Jika hal ini muncul, bandingkan dahulu **Read** di detail sinkronisasi dengan jumlah sebenarnya di direktori, lalu periksa izin baca akun layanan pada OU terkait. Nonaktifkan akun atau hapus departemen hanya setelah dipastikan orangnya sudah keluar atau departemennya sudah ditiadakan.

### Nama dari beberapa sumber

Jika nama orang yang sama berbeda di dua direktori, aktifkan **Update the name at sign-in** hanya pada satu metode masuk, yaitu yang ditautkan ke sumber yang menjadi acuan nama. Jika keduanya aktif, nama akun akan berubah mengikuti direktori yang dipakai untuk masuk.

## Mengganti direktori atau atribut ID eksternal

Pengguna dan departemen dikenali dengan ID eksternal. Jika ID ini berubah, orang yang sama dianggap pengguna baru, jadi jangan langsung mengubah sumber yang sudah pernah disinkronkan.

Jika hanya alamat server yang berubah dan direktorinya tetap sama, cukup ubah alamat server. Pemetaan tidak terpengaruh.

### Mengganti direktori

1. Tambahkan metode masuk dan sumber untuk direktori baru, lalu pilih **Save only**. Jangan mengubah alamat lama menjadi alamat direktori baru.
2. Periksa akun yang ada dan isi nama pengguna pada akun yang tidak memilikinya dan memakai email sementara.
3. Hapus sumber lama. Akun, departemen, dan riwayat tetap disimpan. Selama sumber lama masih ada, departemennya tidak dapat diganti namanya.
4. Sinkronkan sumber baru. Pengguna dengan nama pengguna atau email yang sama serta nama yang sama ditautkan otomatis ke akun semula. Konfirmasikan sisanya di **Review users**.
5. Departemen dari direktori baru dibuat terpisah. Jika namanya sama, pilih **Rename existing**. Atur izin dan kepala departemen yang baru, lalu hapus departemen lama mulai dari tingkat terbawah.

Prosedur ini belum diuji secara utuh dari awal sampai akhir. Jalankan dahulu di lingkungan pengujian dan pastikan akun terpetakan dengan benar sebelum menerapkannya di produksi.

### Mengganti atribut ID eksternal

Jika atribut ID eksternal metode masuk diubah di **Authentication** setelah data ditulis, akun yang sudah ditautkan mungkin tidak dapat masuk. Sumber terkait juga menampilkan "The external ID attribute was changed" dan tidak dapat disinkronkan lagi.

- **Tidak sengaja diubah**: kembalikan nilai semula. Sumber langsung berfungsi kembali dan pemetaan sebelumnya tetap berlaku.
- **Memang perlu diganti**: biarkan metode masuk semula dan tambahkan metode masuk baru dengan atribut baru. Lalu ikuti [Mengganti direktori](#mengganti-direktori) untuk menambahkan sumber baru, menghapus sumber lama, dan menyinkronkan. Setelah karyawan dapat masuk dengan metode baru, matikan metode semula.

Sumber yang belum pernah menulis data dapat diubah langsung.

### Membatalkan keabsahan sinkronisasi lama

Jika metode masuk, mode koneksi, atau atribut ID eksternal suatu sumber diganti saat sinkronisasi masih berada di tahap tinjauan atau pratinjau, sinkronisasi itu tidak berlaku lagi. Namun, jika nilainya kemudian dikembalikan, sinkronisasi itu mungkin masih dapat dilanjutkan dan menulis data yang dibaca sebelum perubahan.

Jika sinkronisasi itu tidak diinginkan lagi, klik **Cancel sync**. Jika sinkronisasi terbuka di halaman orang lain, pilih kembali **Start sync** dari menu sumber. Setelah sinkronisasi baru dimulai, yang lama menampilkan bahwa sinkronisasi baru telah dimulai dan dirinya tidak berlaku lagi, serta tidak dapat menulis apa pun.

## Skala dan batasan

- Satu sinkronisasi membaca paling banyak **10.000 pengguna dan 2.500 departemen**. Jika lebih, bagi menjadi beberapa sumber dengan DN dasar yang berbeda. Jika hanya pengguna yang melebihi batas, Anda juga dapat membaginya dengan filter pengguna yang berbeda. Satu metode masuk hanya dapat dipakai satu sumber, jadi setiap sumber memerlukan metode masuk sendiri atau mode Standalone.
- Satu aplikasi hanya dapat menulis dari satu sumber pada satu waktu.
- Selama departemen ditulis, orang lain harus menunggu untuk menyimpan departemen, dan makin banyak data makin lama menunggunya. Jadwalkan sinkronisasi pertama dan perubahan besar di luar jam sibuk.
- Sinkronisasi terjadwal, penggabungan departemen sumber ke departemen yang ada, dan pembatalan sinkronisasi yang sudah ditulis tidak didukung.
- Set izin yang dipetakan ke grup LDAP tidak diperbarui oleh sinkronisasi, tetapi tetap diperbarui saat pengguna masuk.
- Hanya Active Directory yang dapat menunjukkan apakah pengguna sudah nonaktif.

> [!NOTE] Sinkronisasi pertama setelah impor massal pengguna
> Pada PostgreSQL, jika sinkronisasi dimulai tepat setelah banyak pengguna diimpor dengan cara lain, statistik database mungkin belum diperbarui. Penulisan departemen menjadi lebih lambat, dan orang lain menunggu lebih lama saat menyimpan departemen atau diminta mencoba lagi nanti. Tunggu hingga statistik diperbarui otomatis, atau minta administrator database menjalankan `ANALYZE` sebelum sinkronisasi.

## Masalah umum

| Gejala | Penanganan |
| --- | --- |
| Muncul "No sync source available" | Daftarkan plugin yang menyediakan sumber, misalnya plugin LDAP, lalu mulai ulang aplikasi |
| Ada tanda seru merah di depan nama sumber dan sinkronisasi tidak dapat dimulai | Arahkan kursor atau ketuk ikon untuk melihat alasannya, misalnya metode masuk sudah dihapus atau departemen induk sudah dihapus |
| "The base DN does not exist, another server holds it, or the service account cannot see it." | Periksa ejaan DN dasar dan izin akun layanan |
| "The server limits how much it returns" | Minta administrator direktori menaikkan batas untuk akun layanan, atau persempit cakupan sinkronisasi |
| Banyak karyawan aktif berstatus "Not found in the source" | Periksa dahulu [izin akun layanan](#izin-akun-layanan), DN dasar, dan filter. Jangan langsung menonaktifkan akun |
| Orang lain "started a new sync" | Satu aplikasi hanya menyimpan sinkronisasi terbaru yang belum dikonfirmasi. Sepakati dengan orang tersebut, lalu mulai lagi |
| Departemen yang diubah manual kembali seperti semula setelah sinkronisasi | Nama dan induk departemen yang disinkronkan serta departemen utama pengguna mengikuti sumber, jadi ubah di direktori. Untuk memindahkan semuanya, ubah departemen induk pada sumber |
| Akun baru tidak memiliki nama pengguna | Nama pengguna di direktori sudah dipakai atau tidak sesuai aturan, misalnya mengandung tanda hubung. Isi di [Pengguna](users.md). Pemetaan tidak terpengaruh |
| Menyimpan departemen lama atau diminta mencoba lagi nanti | Tunggu sampai penulisan yang berjalan selesai. Jika baru saja mengimpor pengguna secara massal, lihat [Skala dan batasan](#skala-dan-batasan) |

## Dokumentasi terkait

- Mengelola akun dan menonaktifkan anggota yang keluar: [Pengguna](users.md)
- Mengelola departemen, keanggotaan rangkap, dan kepala departemen: [Organisasi](organization.md)
- Mengelola metode masuk: [Autentikasi](authentication.md)
- Menghubungkan sistem HR dan sistem lain: [Mengembangkan sumber sinkronisasi pengguna](../../develop/plugins/extensions/user-sync-source.md)
