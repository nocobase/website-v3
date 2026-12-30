---
title: Integrasi platform Git
metaDescription: "Hubungkan GitHub, GitLab, Gitee, dan Gitea ke Studio, serta konfigurasikan akses repositori, webhook, kunci SSH, urutan kredensial Git, dan otorisasi akun pribadi."
---

Menghubungkan platform Git memungkinkan Studio membuat dan meng-clone repositori secara otomatis, melakukan push branch pengembangan, membuka pull request atau merge request, serta menyinkronkan hasil pemeriksaan CI. Koneksi tim dikelola di bawah **Settings › Integrations › Git**, yang terbagi ke dalam dua tab: **Connections** dan **SSH keys**.

![Mengelola koneksi platform Git tim](https://static-docs.nocobase.com/studio-en-git-20261111-normal-2x.webp)

## Platform yang didukung

Studio terintegrasi dengan empat platform Git. Metode autentikasi, protokol transfer, dan CLI runner yang dibutuhkan tiap platform tercantum di bawah ini:

| Platform | Instans yang didukung | Metode koneksi tim | Transpor | CLI Runner |
| --- | --- | --- | --- | --- |
| GitHub | github.com, GitHub Enterprise Server | GitHub App | HTTPS | `gh` |
| GitLab | gitlab.com, GitLab self-hosted 14.1+ | Group access token atau personal access token | HTTPS / SSH | `glab` |
| Gitee | gitee.com | Personal access token | HTTPS / SSH | `gitee` |
| Gitea | Gitea self-hosted | Personal access token (OAuth2 opsional) | HTTPS / SSH | `gt` |

Jika instans GitHub Enterprise Server atau GitLab self-hosted Anda menggunakan jalur REST API non-default, timpa per nama host di bawah `studio.git.apiBaseUrls` pada `config.yml`. Lihat [Referensi konfigurasi](../reference/config.md). Untuk pemasangan dan verifikasi alat coding serta CLI platform di runner, lihat [Runtime](runtimes.md).

Setelah menyimpan koneksi, buka **Settings › Repository** di proyek Anda lalu pilih repositori untuk menautkannya. Untuk menghubungkan basis kode yang sudah ada, lihat [Pengaturan proyek](../project/settings.md). Jika beberapa grup berbagi server Git yang sama, perluas daftar repositori pada tiap kartu koneksi untuk memastikan koneksi mana yang dipakai suatu proyek.

## Menghubungkan GitHub

GitHub dan GitHub Enterprise Server terhubung melalui GitHub App. Anda dapat membuatnya langsung dalam satu alur atau memasukkan kredensial App yang sudah ada secara manual.

1. Buka **Settings › Integrations › Git**, klik **Add connection**, lalu pilih **GitHub**.
2. Pilih pemilik App: **My account** atau **Organization** (untuk organisasi, masukkan nama login-nya dari `github.com/<login>`).
3. Tentukan apakah webhook diaktifkan berdasarkan keterjangkauan jaringan: aktifkan jika GitHub dapat menjangkau Studio langsung melalui HTTPS; nonaktifkan untuk uji coba lokal atau jaringan privat agar Studio melakukan polling setiap menit sebagai gantinya.
4. Klik **Create on GitHub**, beri nama App di GitHub, lalu konfirmasi pembuatannya.
5. Pasang App pada akun atau organisasi tujuan, pilih akses repositori, lalu kembali ke Studio.

![Menghubungkan organisasi GitHub dan mengatur sakelar webhook sesuai kebutuhan](https://static-docs.nocobase.com/studio-en-github-connection-20261111-normal-2x.webp)

| Akses repositori | Kapan digunakan |
| --- | --- |
| All repositories | Anda ingin Studio otomatis membuat repositori baru dan mencakup repositori yang akan datang |
| Only select repositories | Anda hanya ingin menghubungkan repositori tertentu yang sudah ada |

Jika Anda sudah memiliki GitHub App, klik **Already have a GitHub App? Enter manually** untuk memasukkan kredensialnya. Untuk menghubungkan akun atau organisasi tambahan yang memasang App yang sama, gunakan **Add installation**. Jika repositori yang baru dibuat tidak muncul di Studio, periksa target instalasi App dan cakupan akses repositorinya.

## Menghubungkan GitLab, Gitee, dan Gitea

### GitLab

Group access token sangat disarankan (memerlukan peran **Owner** di grup; di GitLab.com, group token memerlukan paket Premium atau Ultimate). Pada GitLab 14.1 ke atas, Anda juga dapat menggunakan personal access token milik anggota grup yang memiliki akses ke repositori tujuan.

1. Di grup GitLab tujuan, buka **Settings › Access tokens**, buat token baru, dan pilih cakupan `api`.
2. Pilih peran yang dibutuhkan: **Developer** mengizinkan push branch, membuka merge request, dan membaca pipeline; **Maintainer** diperlukan jika Studio harus membuat webhook repositori secara otomatis.
3. Tambahkan koneksi GitLab di Studio dengan memasukkan URL host, jalur grup, dan token.

Menggunakan `https://git.example.com/gitlab/inventory-team/warehouse.git` sebagai contoh:

| Kolom di Studio | Contoh nilai |
| --- | --- |
| Host | `https://git.example.com/gitlab` (pertahankan subpath GitLab jika di-deploy di bawah subpath) |
| Group | `inventory-team`, yakni jalur URL grup; untuk subgrup, masukkan jalur lengkap seperti `inventory-team/apps` |
| Connection name | Label yang jelas bagi tim Anda, misalnya `Inventory team` |

![Memasukkan URL host GitLab dan jalur grup lengkap](https://static-docs.nocobase.com/studio-en-gitlab-20261119-49dfcbb2d9.webp)

Setelah disimpan, periksa nama grup dan tanggal kedaluwarsa token pada kartu koneksi, lalu tautkan repositori dari pengaturan proyek Anda.

### Gitee

Di `gitee.com`, buat personal access token menggunakan akun yang memiliki akses ke repositori tujuan dengan cakupan `user_info`, `projects`, `pull_requests`, dan `hook`, lalu tambahkan koneksi Gitee di Studio. Saat ini hanya `gitee.com` yang didukung, dan pull request menggunakan squash merge.

### Gitea

Saat menambahkan koneksi Gitea di Studio, masukkan URL instans (termasuk subpath deployment jika ada, tanpa `/api/v1`) beserta personal access token milik akun khusus.

- Token harus mencakup ruang lingkup `write:user`, `write:organization`, `write:repository`, dan `write:issue`.
- Akun tersebut harus memiliki akses ke repositori tujuan; pembuatan webhook otomatis juga memerlukan akses administrator repositori.
- Squash merge harus diaktifkan pada repositori tujuan.

Jika Anda ingin anggota mengotorisasi akun Gitea mereka melalui OAuth2 di browser, buat aplikasi OAuth2 di Gitea lalu masukkan callback URL yang ditampilkan Studio beserta client ID dan client secret-nya.

## Konfigurasi webhook

Bila platform Git Anda dapat menjangkau Studio melalui HTTPS, aktifkan webhook untuk menerima pembaruan langsung terkait pull/merge request, push tag, dan hasil pemeriksaan CI. Jika Studio berjalan di jaringan privat atau mesin lokal yang tidak dapat dihubungi balik oleh platform Git, nonaktifkan webhook pada koneksi tersebut agar Studio memeriksa pembaruan setiap menit secara otomatis.

Setiap kartu koneksi menampilkan status konektivitas, jumlah repositori yang dapat diakses, dan status webhook. Lakukan rotasi token akses platform sebelum kedaluwarsa agar sinkronisasi pipeline, deteksi versi, dan checkout tugas tidak terputus.

## Pengelolaan kunci SSH

Koneksi GitLab, Gitee, dan Gitea mendukung penggantian metode clone ke **SSH** agar runner melakukan pull dan push kode melalui SSH. Pull/merge request dan status pemeriksaan CI tetap menggunakan kredensial API platform.

1. Di bawah **Settings › Integrations › Git**, buat atau edit koneksi lalu atur metode clone ke **SSH**.
2. Pilih kunci yang sudah ada, atau buka tab **SSH keys**, klik **New key**, lalu masukkan nama kunci.
3. Salin kunci publik yang dihasilkan dan tambahkan ke akun bot di platform Git yang memiliki akses baca/tulis ke repositori tujuan.
4. Menyimpan koneksi baru akan langsung menjalankan pengujian SSH secara otomatis. Saat mengedit koneksi yang sudah ada, klik **Test SSH connection**, tunggu hingga lulus, lalu simpan. Proyek yang sudah terhubung tetap mempertahankan asosiasi repositorinya.

![Membuat kunci bersama di tab SSH keys di bawah pengaturan Git](https://static-docs.nocobase.com/studio-en-ssh-20261126-1bb7b5be4e.webp)

Jika kartu koneksi menampilkan **SSH test pending**, periksa izin repositori pada akun yang menyimpan kunci publik tersebut serta URL SSH repositori, lalu klik **Test SSH connection** lagi.

<span id="git-credential-order"></span>

## Urutan kredensial Git

Saat Agen menjalankan operasi Git (atau memanggil CLI platform seperti `gh`, `glab`, `gt`, atau `gitee`) dalam tugas atau **Sesi Saya**, Studio memilih kredensial dengan urutan berikut:

| Skenario | Urutan kredensial | Penjelasan |
| --- | --- | --- |
| Repositori yang terhubung di Studio (tugas, atau sesi dengan proyek terpilih) | **1. Otorisasi Git pribadi → 2. Koneksi Git tim / organisasi** | Mengutamakan otorisasi pribadi milik pemilik tugas atau pemulai sesi di **Account settings › Git**; jika belum ditautkan, beralih ke koneksi tim di **Settings › Integrations › Git**. Tidak pernah menggunakan login Git lokal pada host runner. |
| Repositori yang tidak terhubung di Studio (sesi tanpa proyek, atau repositori eksternal tanpa koneksi) | **Kredensial Git yang ada di host runner** | Studio tidak menyuntikkan kredensial untuk repositori ini, sehingga Git dan CLI platform langsung memakai kredensial yang sudah terpasang di mesin runner. |

Untuk repositori yang terhubung di Studio, jika otorisasi Git pribadi yang ditautkan kedaluwarsa, dicabut, atau tidak memiliki izin tulis saat operasi tulis dijalankan, eksekusi akan langsung gagal dengan galat—tidak diam-diam beralih ke koneksi tim maupun kredensial lokal runner.

## Otorisasi akun pribadi

Secara default, bila seorang anggota belum menautkan akun Git pribadi di pengaturan akunnya, tugas Agen yang dimulainya akan melakukan push kode dan membuka PR atau MR menggunakan identitas koneksi tim.

Agar anggota dapat melakukan commit serta membuka PR atau MR atas nama akun Git mereka sendiri, aktifkan otorisasi pribadi pada koneksi tim yang bersangkutan:

- **Allow personal tokens**: Jika diaktifkan, anggota dapat menempelkan personal access token di bawah **Account settings › Git** sehingga Studio beroperasi pada repositori sebagai anggota tersebut. Jika dinonaktifkan, otorisasi token pribadi diblokir.
- **Otorisasi OAuth / kode perangkat**: Setelah GitHub App dikonfigurasi dengan Client ID dan Client secret (atau Device Flow diaktifkan pada App), atau koneksi Gitea telah dikonfigurasi dengan aplikasi OAuth2, anggota dapat mengotorisasi akun pribadi mereka melalui login browser atau kode verifikasi perangkat.

Akun pribadi yang ditautkan tetap memerlukan akses tulis ke repositori tujuan. Akun dengan akses baca-saja tidak dapat melakukan push branch maupun membuat PR atau MR.
