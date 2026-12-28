---
title: Multi-app
metaDescription: "Pisahkan sistem bisnis yang independen dengan NocoBase Enterprise Multi-app: artefak build terpusat, node runtime, instance sesuai kebutuhan, SSO aplikasi eksternal, My Apps dan pengalih aplikasi di header, serta batas izin yang tegas."
minimumEdition: enterprise
---

Gunakan **Multi-app** ketika sistem bisnis seperti CRM, operasional gudang, dan keuangan membutuhkan tim terpisah, basis data dan konfigurasi independen, serta jadwal rilis masing-masing—sementara karyawan tetap cukup masuk sekali dengan satu akun platform dan berpindah antar-aplikasi dengan mulus.

## Peran dan konsep inti

Multi-app memadukan satu **aplikasi utama (Main app)** dengan sejumlah **aplikasi anak** dan **aplikasi eksternal** yang independen:

::figure architecture-style+architecture-apps | Aplikasi utama menangani akun, SSO, dan hosting; setiap aplikasi anak berjalan independen dengan basis datanya sendiri.

| Konsep | Tanggung jawab |
| --- | --- |
| **Aplikasi utama (Main app)** | Control plane dan titik masuk terpadu: akun platform, platform SSO berbasis OIDC, **My Apps**, dan **Settings › Application hosting** |
| **Aplikasi anak yang di-host** | Aplikasi Enterprise yang dikembangkan secara independen dengan basis kode, basis data, konfigurasi, dan versinya sendiri (juga dapat mengaktifkan [Multi-portal](multi-portal.md) di dalamnya) |
| **Artefak build & versi** | Arsip build yang diunggah dan bersifat tidak dapat diubah (immutable); satu versi dapat di-deploy ke beberapa instance yang terisolasi |
| **Node runtime** | Server yang menjalankan instance ter-host—meliputi **Local Host** bawaan serta **node jarak jauh** yang dihubungkan melalui daemon node ringan |
| **Aplikasi eksternal** | Aplikasi NocoBase mandiri, aplikasi pihak ketiga yang mendukung OIDC, atau aplikasi web biasa yang di-host di tempat lain lalu didaftarkan untuk akses terpadu dan platform SSO opsional |

Siklus hidup hosting standarnya adalah: **unggah artefak build immutable → buat instance terisolasi di node runtime → berikan akses peran → buka dari My Apps dengan sekali masuk**. Mengunggah versi baru tidak pernah mengubah instance yang sedang berjalan secara otomatis.

> Multi-app merupakan kapabilitas Enterprise (dapatkan lisensi komersial melalui NocoBase Customer Portal). Minta agen coding Anda untuk menginisialisasi aplikasi utama, aplikasi anak, atau mengaktifkan Multi-app pada proyek Enterprise yang sudah ada. Sebelum rilis ke produksi, tetapkan origin publik yang stabil dan teruskan jalur aplikasi utama maupun jalur mount aplikasi anak (termasuk WebSocket) melalui [reverse proxy](../operations/deployment/reverse-proxy.md) Anda.

## Menghosting aplikasi anak

Administrator mengelola **Build artifacts**, **Application instances**, **External applications**, **Runtime nodes**, dan **Deployment records** di bawah **Settings › Application hosting**.

### 1. Artefak build dan versi immutable

Di **Application hosting › Build artifacts**, unggah arsip aplikasi anak langsung melalui konsol atau kirim secara otomatis dari CI / CLI deploy:

![Settings › Application hosting › Build artifacts yang menampilkan daftar paket, versi terbaru, jumlah versi, jumlah instance, dan tombol Upload build artifact](https://static-docs.nocobase.com/v3/manual/platform/multi-app-build-artifacts.webp)

- Versi yang sudah dipublikasikan bersifat immutable; periksa target OS, arsitektur CPU, versi Node.js yang dibutuhkan, dan variabel yang dideklarasikan pada setiap versi.
- Tandai versi lama sebagai usang (deprecated) untuk mencegah pembuatan instance baru atau upgrade ke versi tersebut tanpa mengganggu instance yang sedang berjalan, pulihkan jika diperlukan, atau hapus versi setelah tidak ada lagi instance maupun riwayat yang merujuknya.

### 2. Instance: pembaruan konfigurasi tanpa restart, tidur sesuai kebutuhan, dan penghapusan aman

Saat membuat instance di **Application instances**, pilih paket, versi, dan node, lalu tetapkan **basis data terisolasi** (SQLite untuk uji coba cepat; basis data PostgreSQL atau MySQL khusus per instance di produksi). Setelah deployment pertama selesai, **catat kata sandi administrator awal** dari pemberitahuan di halaman detail instance (setelah dikonfirmasi, aplikasi utama tidak lagi menyimpannya).

Operasi siklus hidup harian dijalankan langsung dari halaman detail instance:

- **Jalankan, hentikan, restart & penskalaan sesuai kebutuhan**: Menghentikan instance tetap menyimpan seluruh data dan konfigurasi. Instance yang menganggur atau bertrafik rendah dapat berhenti otomatis untuk menghemat memori dan aktif kembali pada kunjungan berikutnya.
- **Pembaruan konfigurasi tanpa restart**: Lihat pratinjau dampak perubahan konfigurasi sebelum menyimpan—perubahan konfigurasi dinamis langsung diterapkan ke instance yang berjalan **tanpa restart**, sedangkan perubahan variabel lingkungan atau konfigurasi startup akan meminta konfirmasi cadangan lalu melakukan redeploy dengan aman.
- **Upgrade terkontrol, cadangan & migrasi**: Upgrade instance ke versi yang lebih baru sesuai jadwal Anda, jalankan pencadangan atau pemulihan penuh jika alat basis data tersedia di node, atau migrasikan instance antar-node yang sedang online.
- **Penghapusan aman**: Menghapus instance akan membersihkan sumber daya runtime sambil **menyimpan data persisten** secara default; penghapusan data lokal memerlukan pencentangan eksplisit pada opsi pembersihan dan pengetikan ulang ID instance.

### 3. Node lokal dan jarak jauh, persetujuan, serta log

Di **Application hosting › Runtime nodes**, pantau kesiapan setiap node, alamat listen, jumlah instance aktif, dan beban memori:

![Application hosting › Runtime nodes yang menampilkan Local Host dan beberapa node jarak jauh produksi dan staging beserta beban langsung, jumlah instance, dan tombol Add remote node](https://static-docs.nocobase.com/v3/manual/platform/multi-app-runtime-nodes.webp)

- **Local Host**: Berjalan otomatis bersama aplikasi utama untuk kebutuhan hosting siap pakai.
- **Node jarak jauh**: Klik **Add remote node** dan ikuti panduan untuk memasang daemon ringan di server Linux tambahan; trafik browser tetap diarahkan melalui titik masuk terpadu milik aplikasi utama.
- **Kebijakan node & persetujuan deployment**: Atur apakah node menerima deployment baru, konfigurasikan pembebasan memori saat beban tinggi, atau aktifkan **persetujuan deployment**—yang mewajibkan administrator berwenang **kedua** menyetujui pembuatan, upgrade, perubahan konfigurasi, dan penghapusan instance (pemohon tidak dapat menyetujui permintaannya sendiri).
- **Dua aliran log terpisah**: Periksa **Deployment records** / log deployment untuk kendala pembongkaran arsip, migrasi, dan aktivasi (deployment yang terhenti dapat dilanjutkan dari catatan tersebut); periksa **Runtime logs** milik instance untuk galat aplikasi.

## Menghubungkan aplikasi eksternal

Sistem yang berjalan mandiri di server lain tidak perlu dipindahkan ke hosting—cukup daftarkan di **Application hosting › External applications**:

![Application hosting › External applications yang menampilkan BI Analytics melalui Platform SSO dan Partner Portal melalui Own sign-in](https://static-docs.nocobase.com/v3/manual/platform/multi-app-external-apps.webp)

| Metode masuk | Paling sesuai untuk | Yang disediakan platform |
| --- | --- | --- |
| **Own sign-in** (tautan) | Aplikasi web, SaaS pihak ketiga, atau alat yang tetap menggunakan login sendiri | Kartu akses di **My Apps** yang membuka URL tujuan |
| **Platform SSO** | Aplikasi NocoBase mandiri atau sistem pihak ketiga yang mendukung OIDC | Kredensial klien OIDC khusus (secret hanya ditampilkan sekali saat diterbitkan) untuk sekali masuk |

Menonaktifkan entri eksternal akan menyembunyikan kartunya dan memblokir login SSO baru tanpa mengubah sistem eksternal tersebut; melepaskan keterkaitan (detach) akan mencabut klien SSO dan menghapus seluruh izin peran terkait.

## My Apps, pengalih aplikasi di header, dan batas izin

### Peluncur terpadu dan perpindahan mulus

Anggota membuka **My Apps** dari bilah samping utama untuk menjalankan setiap aplikasi anak ter-host maupun aplikasi eksternal yang diizinkan bagi mereka:

![Ruang kerja My Apps yang menampilkan aplikasi anak ter-host dan aplikasi eksternal dengan lencana Hosted/External serta Platform sign-in/Own sign-in](https://static-docs.nocobase.com/v3/manual/platform/multi-app-my-apps.webp)

Di dalam aplikasi anak mana pun yang terhubung melalui Platform SSO, klik **App switcher** di sudut kanan atas untuk langsung berpindah ke aplikasi berwenang lainnya atau kembali ke **My Apps** tanpa memasukkan ulang kredensial:

![Pengalih aplikasi di header dalam aplikasi anak ter-host untuk berpindah antar-aplikasi yang diizinkan, sementara aplikasi anak tetap mengelola pengguna dan perannya secara independen](https://static-docs.nocobase.com/v3/manual/platform/multi-app-child-switcher.webp)

### Izin aplikasi berbasis peran serta sakelar akses dan SSO independen

Di **Settings › Roles & permissions**, buka tab **Applications** pada suatu peran untuk mengaktifkan atau menonaktifkan akses per instance ter-host atau aplikasi eksternal:

![Tab Roles & permissions › Applications yang mengatur akses peran untuk instance ter-host dan aplikasi eksternal](https://static-docs.nocobase.com/v3/manual/platform/multi-app-role-applications.webp)

- Peran biasa yang baru dibuat tidak memperoleh akses ke aplikasi mana pun secara default; [API key](../foundation/api-keys.md) bercakupan terbatas hanya dapat memilih aplikasi yang boleh diakses pembuatnya.
- Pada kartu akses platform milik setiap instance atau aplikasi eksternal, **Platform entry** dan **Platform SSO** merupakan sakelar independen: menonaktifkan akses masuk menyembunyikan aplikasi, sedangkan menonaktifkan SSO tetap menjaga kredensial dan mengalihkan pengguna ke login lokal aplikasi anak.

### Batas keamanan: sekali masuk ≠ izin di aplikasi anak

- **Platform SSO hanya memverifikasi identitas—tidak pernah memberikan izin bisnis maupun izin admin di dalam aplikasi anak.** Administrator aplikasi utama tidak otomatis menjadi administrator aplikasi anak.
- Setelah masuk melalui SSO, hal yang dapat dilihat atau diubah anggota di dalam aplikasi anak sepenuhnya diatur oleh **Roles & permissions** milik aplikasi anak tersebut (seperti terlihat pada tangkapan layar pengalih aplikasi di atas).
- Setiap aplikasi anak ter-host tetap menyediakan halaman login pemulihan lokal agar administrator awalnya dapat menyiapkan peran atau memulihkan akses jika platform SSO sedang tidak tersedia.

## Minta agen coding Anda mem-build dan merilis aplikasi anak

Minta agen coding Anda dengan bahasa sehari-hari untuk mengemas, mengunggah, dan merilis secara bertahap dari repositori aplikasi anak:

```prompt
Build dan unggah aplikasi anak "Warehouse Ops" kami ke platform utama, perbarui instance staging di node pengujian terlebih dahulu, lalu pastikan aplikasi berjalan normal sebelum memberi tahu saya cara merilisnya ke produksi.
```

## Dokumentasi terkait

- Bandingkan Multi-portal, Multi-app, dan Multi-tenant: [Ringkasan platform](overview.md)
- Pisahkan ruang kerja dalam satu aplikasi: [Multi-portal](multi-portal.md)
- Pengiriman SaaS berbasis instance khusus: [Multi-tenant](multi-tenant/overview.md)
- Jalur proxy dan penerusan WebSocket: [Konfigurasi reverse proxy dan HTTPS](../operations/deployment/reverse-proxy.md)
- Kontrol akses peran dan API key: [Peran & izin](../foundation/roles-and-permissions.md), [API key](../foundation/api-keys.md)
