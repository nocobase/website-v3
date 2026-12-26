---
title: Anggota dan peran
metaDescription: Undang dan kelola anggota Studio, tinjau matriks izin peran bawaan, konfigurasikan peran kustom, dan pahami batasan izin Agen.
---

Model kontrol akses berbasis peran di Studio membantu tim mengelola onboarding, status akun, dan batasan operasional secara konsisten—mengatur secara presisi apa saja yang dapat diakses setiap anggota dan Agen di seluruh proyek, tugas, runtime, basis pengetahuan, serta pengaturan sistem. Pengelolaan anggota dan peran berada di **Settings › Members & permissions**. Untuk pengaturan bawaan ruang kerja seperti awalan kunci tugas, peran bawaan anggota baru, dan label bersama, lihat [Pengaturan ruang kerja](workspace.md).

![Melihat akun anggota, peran, dan status](https://static-docs.nocobase.com/studio-en-members-20261111-normal-2x.webp)

## Mengundang anggota

Administrator dan pemilik (Owner) dapat mengundang anggota baru melalui **Settings › Members & permissions › Members**. Agar email undangan terkirim otomatis, konfigurasikan origin publik dan penyedia email Anda di `config.yml` terlebih dahulu; lihat [Notifikasi](notifications.md#invitation-email).

1. Buka **Settings › Members & permissions › Members**, lalu klik **Invite members**.
2. Masukkan satu atau beberapa alamat email yang dipisahkan dengan baris baru, koma, atau spasi (hingga 50 alamat per pengiriman).
3. Pilih proyek yang akan diikuti oleh penerima undangan sebagai anggota proyek, lalu klik **Send invitations**.

![Memasukkan alamat email anggota dan memilih proyek yang diikuti](https://static-docs.nocobase.com/studio-en-invite-20261111-normal-2x.webp)

Jika layanan email belum dikonfigurasi atau pengiriman gagal, Studio akan menampilkan **Email not sent**. Klik **Copy invitation link** untuk membagikan tautan secara langsung. Tautan undangan berlaku selama 7 hari. Setelah penerima undangan membuka tautan serta mengisi nama dan kata sandi, mereka otomatis bergabung dengan peran bawaan yang diatur di [Pengaturan ruang kerja](workspace.md).

<span id="personal-settings"></span>

## Menerima undangan dan pengaturan pribadi

Saat menerima tautan undangan, anggota perlu mengonfirmasi email yang diundang, memasukkan nama, dan membuat kata sandi (minimal 8 karakter) untuk masuk. Jika email tersebut sudah memiliki akun, masuk terlebih dahulu ke akun yang ada sebelum membuka tautan undangan.

Setelah masuk, klik avatar Anda di pojok kanan atas dan buka **Account settings** untuk mengatur tujuh bagian pengaturan pribadi berikut:

| Bagian | Yang dapat Anda konfigurasikan |
| --- | --- |
| Profile | Memperbarui nama tampilan dan username. Hubungi pemilik ruang kerja (Owner) jika ingin mengganti alamat email yang terhubung |
| Account & security | Mengubah kata sandi masuk. Menyimpan perubahan otomatis mengeluarkan semua sesi aktif di perangkat lain |
| Preferences | Mengubah bahasa antarmuka, tema warna, dan kerapatan tampilan; disinkronkan di semua sesi |
| Notifications | Mengaktifkan atau menonaktifkan peringatan suara, notifikasi desktop, dan notifikasi push perangkat (push memerlukan HTTPS; di iPhone, tambahkan Studio ke Layar Utama dari Safari terlebih dahulu—lihat [Notifikasi](notifications.md)) |
| Agent | Mengatur **Runner preference** (**Auto**, **Prefer shared runtimes**, atau **Prefer personal runtimes**) dan **Commit attribution** (mengikuti pengaturan proyek secara bawaan; secara opsional menandai Agen sebagai co-author) |
| API keys | Membuat [kunci pribadi](api-keys.md) untuk memanggil API Studio menggunakan identitas Anda sendiri |
| Git | Menghubungkan akun Git pribadi (melalui OAuth, kode perangkat, atau personal access token, bergantung pada pengaturan di [Integrasi platform Git](../configure/git.md)) agar push branch, PR, dan merge tercatat atas nama akun pribadi Anda |

![Mengonfigurasi bahasa antarmuka dan preferensi tampilan](https://static-docs.nocobase.com/studio-en-preferences-20261111-normal-2x.webp)

![Pengaturan Git pribadi dan persyaratan koneksi](https://static-docs.nocobase.com/studio-en-personal-git-20261111-normal-2x.webp)

Otorisasi Git pribadi bersifat opsional. Untuk repositori yang terhubung di Studio, Agen dalam tugas dan **Sesi Saya** memakai urutan **otorisasi Git pribadi → koneksi tim/organisasi** dan tidak beralih ke login lokal host runner (lihat [Urutan kredensial Git](../configure/git.md#git-credential-order)). Setelah bergabung, anggota dapat langsung mulai berkolaborasi di [My sessions](../join/runner-agent.md) atau [Mengajukan permintaan](../use/raise-a-request.md).

## Pengelolaan akun

Daftar anggota mendukung pencarian berdasarkan nama, username, atau email, serta penyaringan antara akun aktif dan akun nonaktif.

| Tindakan akun | Peran yang diizinkan secara bawaan |
| --- | --- |
| Melihat daftar anggota dan peran | Member, Admin, Owner, System Admin |
| Mengundang anggota, menetapkan peran, membuat definisi peran | Admin, Owner, System Admin |
| Mengedit profil akun lain, menonaktifkan/mengaktifkan akun, mereset kata sandi orang lain | Owner, System Admin |
| Memberikan atau mencabut peran Owner | Owner, System Admin |

- **Menonaktifkan dan mengaktifkan akun**: Menonaktifkan akun langsung memblokir akses masuk, menghentikan sesi aktif, dan membatalkan [kunci API](api-keys.md) pribadi anggota tersebut, sambil tetap menjaga seluruh riwayat tugas, komentar, dan commit. Akun dapat diaktifkan kembali kapan saja untuk memulihkan akses.
- **Mengubah dan mereset kata sandi**: Anggota dapat mengubah kata sandi sendiri di **Account settings › Account & security**. Owner dan System Admin dapat mereset kata sandi anggota lain dari daftar anggota.
- **Perlindungan akun berhak istimewa tinggi**: Studio mencegah penghapusan Owner terakhir. Hanya System Admin yang dapat mengedit akun System Admin, dan hanya Owner atau System Admin yang dapat mengubah akun Owner.

## Peran bawaan dan matriks izin

Studio menyediakan empat peran bawaan yang mencakup kolaborasi harian hingga administrasi tingkat instans:

| Peran | Tanggung jawab |
| --- | --- |
| Member | Mengajukan, memantau, dan menerima tugas di proyek yang dapat diakses, mengelola proyek yang dipimpinnya, serta menghubungkan dan memelihara runtime pribadi |
| Admin | Mengelola pengaturan ruang kerja, runtime bersama, Agen, koneksi Git, kunci organisasi, log diagnostik, undangan anggota, dan peran |
| Owner | Seluruh kemampuan Admin ditambah mengedit profil anggota, menonaktifkan atau mengaktifkan akun, mereset kata sandi orang lain, serta memberikan atau mencabut peran Owner |
| System Admin | Akun administrator awal dengan hak penuh tingkat instans; peran dan status akunnya dilindungi sistem sehingga tidak dapat diubah melalui daftar peran standar |

Tabel berikut merangkum izin bawaan untuk operasi bisnis dan sistem umum di setiap peran bawaan:

| Kategori operasi | Member | Admin | Owner | System Admin |
| --- | --- | --- | --- | --- |
| Melihat dan mengerjakan tugas | Proyek yang dapat diakses dan tugas terkait | Semua | Semua | Semua |
| Pengaturan proyek dan pengetahuan proyek | Proyek yang dipimpinnya | Semua | Semua | Semua |
| Menghapus proyek dan tugas | Tidak diizinkan | Diizinkan | Diizinkan | Diizinkan |
| Pengelolaan pengetahuan sistem | Hanya jika diberikan izin | Semua | Semua | Semua |
| Runtime | Menghubungkan dan memelihara runtime pribadi | Mengelola runtime bersama | Mengelola runtime bersama | Semua |
| Konfigurasi Agen dan skill | Menggunakan kemampuan yang diaktifkan | Kelola | Kelola | Kelola |
| Koneksi Git dan kunci organisasi | Tidak diizinkan | Kelola | Kelola | Kelola |
| Kunci API pribadi | Diatur melalui tombol izin peran | Diizinkan | Diizinkan | Diizinkan |
| Ekspor log diagnostik | Tidak diizinkan | Diizinkan | Diizinkan | Diizinkan |
| Mengundang anggota dan mengelola peran | Tidak diizinkan | Diizinkan | Diizinkan | Diizinkan |
| Mengedit profil lain, menonaktifkan akun, mereset kata sandi orang lain | Tidak diizinkan | Tidak diizinkan | Diizinkan | Diizinkan |
| Memberikan atau mencabut peran Owner | Tidak diizinkan | Tidak diizinkan | Diizinkan | Diizinkan |

Meskipun seorang Member biasa memiliki izin operasi tugas, aksesnya tetap dibatasi oleh **visibilitas proyek**—ia hanya dapat melihat proyek publik atau proyek tempatnya terdaftar sebagai anggota.

## Peran kustom

Untuk kontrol akses yang lebih terperinci, buka **Settings › Members & permissions › Roles** guna membuat peran baru atau menduplikasi peran bawaan sebagai titik awal, lalu sesuaikan izin di tiga dimensi: **Pages**, **Settings**, dan **Business actions**.

![Melihat dan mengelola peran tim](https://static-docs.nocobase.com/studio-en-roles-20261111-normal-2x.webp)

- **Cakupan tindakan bisnis**: Umumnya menyediakan pilihan **None**, **Related**, dan **All**. Arti pasti dari **Related** bergantung pada jenis operasinya dan dijelaskan langsung di editor izin (misalnya, hanya proyek di mana anggota tersebut menjadi pemimpin proyek).
- **Memadukan izin halaman dan pengaturan**: Izin halaman mengatur visibilitas menu navigasi, sedangkan izin tindakan bisnis dan pengaturan mengatur kemampuan baca/tulis yang sesungguhnya. Sebagai contoh, agar anggota dapat menggunakan halaman Agents, Runtimes, Skills, atau Usage, berikan akses ke halaman tersebut terlebih dahulu, lalu berikan izin baca atau kelola pada pengaturan tertentu (seperti harga model) sesuai kebutuhan.
- **Prasyarat menghapus peran**: Sebelum menghapus sebuah peran, pindahkan semua anggota yang masih memakainya dan pastikan peran tersebut tidak dipilih sebagai **Default role for new members**.
- **Lindungi izin pengelolaan peran**: Siapa pun yang memiliki izin definisi atau penetapan peran dapat memberikan hak akses lebih tinggi kepada dirinya sendiri maupun orang lain. Batasi izin ini hanya kepada administrator yang bertanggung jawab atas tata kelola akses.

<span id="agent-permission-boundaries"></span>

## Batasan izin Agen

Setiap kali Agen menjalankan tugas atau sesi, ruang geraknya dibatasi sekaligus oleh **izin inisiator saat ini** dan **daftar tindakan yang diizinkan untuk Agen** (tugas umumnya berjalan atas nama pemilik tugas; sesi berjalan atas nama anggota yang memulainya). Agen tidak pernah dapat melampaui izin inisiator maupun melakukan tindakan berisiko tinggi atau persetujuan yang khusus diperuntukkan bagi manusia:

| Kemampuan | Agen Utama (Lead Agent) | Agen Eksekusi (Execution Agent) | Keterangan |
| --- | --- | --- | --- |
| Transisi status tugas | Hanya di antara **In progress**, **Blocked**, dan **In review** | Tidak dapat mengubah status tugas | Tugas di Backlog memerlukan manusia untuk mengklik **Start**; penerimaan hasil memerlukan konfirmasi pemilik atau seluruh PR terkait sudah di-merge |
| Branch, push, dan PR | Mengoordinasikan dan mendistribusikan tugas | Dapat membuat commit branch, melakukan push kode, dan membuka PR | Tidak dapat menerima tugas atau melakukan merge PR atas nama manusia |
| Publikasi pratinjau PR | Mengoordinasikan dan mendistribusikan tugas | Bergantung pada konfigurasi repositori | Dipublikasikan oleh Agen Eksekusi ketika repositori menggunakan **Agent build**; lihat [Pratinjau PR](../configure/pr-previews.md) |
| Operasi basis pengetahuan | Membaca, mengedit, dan mengelola sesuai izin inisiator | Membaca, mengedit, dan mengelola sesuai izin inisiator | Tidak dapat mengarsipkan entri pengetahuan atas nama manusia; dapat menyarankan pengarsipan lampiran melalui `nb-studio kb offer`—lihat [Basis Pengetahuan](../project/knowledge-base.md) |
| Memori proyek | Membaca sebagai konteks | Memperbarui bersamaan dengan PR tugas | Berkembang secara berkelanjutan melalui tinjauan dan merge PR; lihat [Memori Proyek](../project/project-memory.md) |
| Anggota, peran, kunci API, dan log diagnostik | Tidak diizinkan | Tidak diizinkan | Hanya diperuntukkan bagi akun manusia berwenang melalui antarmuka web atau sesi CLI pribadi |

> [!TIP] Batasan yang sama berlaku untuk agen coding lokal
> Agen coding lokal yang terhubung ke Studio melalui `nb-studio` beroperasi menggunakan identitas dan izin akun pribadi Anda. Agen tersebut tidak dapat mengakses proyek tanpa izin maupun menjalankan tindakan di luar peran Anda. Lihat [Menggunakan di agen coding lokal](../join/local-agent.md).
