---
title: Menyiapkan proyek pertama Anda
metaDescription: "Hubungkan penyedia Git, tambahkan runtime bersama, konfigurasi Lead Agent, dan inisialisasi proyek pertama Anda setelah melakukan deployment Studio."
---

Setelah menyelesaikan [Deployment produksi](install.md) dan menyiapkan [Mengoperasikan Studio dengan agen lokal](../admin/local-agent-ops.md), ikuti empat langkah berikut untuk menghubungkan penyedia Git, mengaktifkan runtime bersama, memverifikasi Lead Agent, dan menginisialisasi proyek pertama Anda.

![Kelola aplikasi bisnis, pantau progres tugas, dan buat proyek baru dari daftar proyek](https://static-docs.nocobase.com/v3/studio/projects-list-en-20261225.webp)

## Jalankan penyiapan dengan agen coding lokal Anda (disarankan)

Agen coding lokal Anda dapat menjalankan keempat langkah tersebut melalui `nb-studio` dan SSH—menghubungkan Git (GitHub, GitLab, Gitea, atau Gitee), menginstal serta menyetel Runner bersama, memeriksa pengaturan Lead Agent, hingga membuat dan memantau proyek pertama. Anda hanya perlu turun tangan pada titik otorisasi seperti menyetujui instalasi GitHub App (atau menyediakan token) serta masuk ke alat coding di Runner untuk pertama kalinya.

```prompt
Baca https://docs.nocobase.com/studio/setup/new-project/ dan bantu saya menyiapkan proyek Studio pertama saya:
1. Periksa atau buat koneksi Git saya dengan nb-studio (<GitHub / GitLab / Gitea / Gitee, akun atau URL>) lalu verifikasi akses repositori.
2. Periksa dan hubungkan host runtime bersama <runner-1> melalui SSH, pastikan alat coding yang diperlukan sudah masuk (signed in) dan runtime berstatus online.
3. Verifikasi pengaturan model pilihan utama (first choice) dan cadangan (fallback) pada Lead Agent.
4. Buat proyek pertama saya <nama-proyek>, pantau tugas Initialize project hingga selesai, lalu konfirmasi pengaturan pemeriksaan dan pratinjau PR.
```

Bagian di bawah mendokumentasikan tiap langkah di antarmuka web agar Anda dapat menjalankannya secara manual atau memverifikasi hasil kerja agen.

## Integrasi platform Git

Untuk penyedia berbasis token (GitLab, Gitea, Gitee, atau token GitHub), agen coding lokal Anda dapat langsung membuat dan menguji koneksi dengan `nb-studio git connection create`. Untuk mengonfigurasinya di UI, buka **Settings › Integrations › Git**, klik **Add connection**, lalu pilih **GitHub** (untuk GitLab, Gitee, atau Gitea, lihat [Integrasi platform Git](../configure/git.md)):

1. Pilih **My account** atau **Organization** tujuan. Jika Studio berjalan di jaringan internal atau localhost yang tidak dapat dijangkau webhook publik, matikan webhook dan gunakan polling terjadwal.
2. Klik **Create on GitHub**, ikuti petunjuk untuk membuat dan menginstal GitHub App, lalu berikan akses **All repositories** di bawah **Repository access** agar Studio dapat membuat dan mengakses repositori baru secara otomatis.
3. Kembali ke Studio dan pastikan kartu koneksi menampilkan status **Connected** beserta jumlah repositori yang dapat diakses.

## Hubungkan runtime bersama

Siapkan host Linux atau macOS khusus (disarankan 16 vCPU, 32 GB RAM, dan disk 200 GB+—lihat [Perencanaan perangkat keras dan kapasitas](hardware.md); gunakan WSL di Windows). Di bawah pengguna non-root yang akan menjalankan layanan latar belakang, instal **Node.js 24+**, **pnpm 11.11+**, **Git**, CLI penyedia Git yang sesuai (seperti `gh`), dan minimal satu alat coding (Claude Code, Codex, OpenCode, atau Pi).

Di Studio, buka **Agent Management › Runtimes**:

1. Klik **Add runtime** dan atur **Scope** ke **Shared**.
2. Pilih alat coding yang terinstal di host tersebut, mulai dengan nilai **Max concurrency** yang konservatif untuk verifikasi awal, lalu klik **Generate install command**.
3. Berikan perintah yang dihasilkan kepada [agen coding lokal](../admin/local-agent-ops.md#common-operations) Anda untuk dijalankan melalui SSH (atau jalankan langsung di host), lalu tunggu hingga runtime berstatus **Online** dan tiap alat menampilkan **Signed in**.

> [!TIP] Instal alat dari dua penyedia atau lebih di runtime yang sama
> Tempatkan alat coding yang dipakai untuk koordinasi, implementasi, dan tinjauan silang independen pada host Runner yang sama. Saat sebuah tugas berganti model antar-tahap, setiap langkah memanfaatkan ulang checkout repositori, dependensi, dan artefak build yang sama alih-alih memulai lingkungan baru dari nol di mesin lain.

Setelah runtime bersama produksi Anda aktif, terapkan pengaturan tingkat OS di [Penyetelan runtime](../configure/runtime-tuning.md). Untuk opsi runtime selengkapnya, lihat [Runtime](../configure/runtimes.md).

## Konfigurasi Lead Agent

Begitu runtime aktif, kombinasi **Coding tool · Model** yang umum otomatis terdaftar. Buka **Agent Management › Agents**:

1. Pastikan **Where it runs** mencantumkan runtime bersama baru Anda. Deskripsi peran bawaan sudah memadai untuk memulai.
2. Pada kartu **Lead Agent** di bagian atas halaman, klik **Settings**, pilih model dengan kemampuan penalaran dan perencanaan yang kuat sebagai **First choice**, tambahkan **Fallback** jika Anda memiliki model lain yang tersedia, lalu simpan.

![Konfigurasi model pilihan utama dan cadangan untuk Lead Agent](https://static-docs.nocobase.com/studio-en-coordinator-20261111-normal-2x.webp)

Untuk menyesuaikan tanggung jawab model dan batas eksekusi, lihat [Mengonfigurasi tim agen](../configure/agents.md).

## Buat proyek pertama Anda

Buka **Development › Projects** lalu klik **New project** (pembuat proyek secara bawaan menjadi penanggung jawab proyek):

1. Masukkan nama dan deskripsi proyek (misalnya **Supplier Management**).
2. Di bawah **Code location**, pilih **New repository**, tentukan akun atau organisasi Git yang terhubung, masukkan nama repositori yang belum digunakan, dan biarkan **Private repository** tetap aktif.
3. Pilih **NocoBase app** untuk inisialisasi, pertahankan **Default template**, lalu klik **Create**.

![Buat repositori privat yang diinisialisasi dengan templat aplikasi NocoBase bawaan](https://static-docs.nocobase.com/studio-en-new-project-20261111-normal-2x.webp)

Studio otomatis membuat tugas **Initialize project**. Lead Agent menugaskan Agen Pelaksana untuk menyiapkan kerangka aplikasi NocoBase, menginstal dependensi, dan mendorong commit awal ke branch utama. Proyek siap digunakan jika:

- Status tugas **Initialize project** berubah menjadi **Done**.
- Branch utama repositori berisi kode aplikasi NocoBase yang lengkap.
- Ringkasan proyek tidak lagi menampilkan banner **Complete project initialization**.

![Ringkasan proyek yang menampilkan progres tugas dan pintasan pengaturan](https://static-docs.nocobase.com/studio-en-supplier-overview-20261111-normal-2x.webp)

Untuk menautkan repositori yang sudah ada, pilih repositori tersebut saat pembuatan proyek dan biarkan opsi inisialisasi tidak dicentang—lihat [Pengaturan proyek](../project/settings.md).

Setelah inisialisasi selesai, tinjau dua sakelar independen di bawah **Project settings › Repository**:

- **Checks**: Secara bawaan bernilai **Agent self-check** agar tugas menjalankan verifikasi sebelum pengiriman tanpa CI eksternal. Jika Anda sudah menggunakan GitHub Actions atau sistem CI lain, beralihlah ke CI eksternal—lihat [Pemeriksaan repositori](../configure/checks.md).
- **Preview environment**: Pertahankan **Agent build** jika peninjau perlu menguji UI sebelum merge, atau pilih **Do not build** untuk repositori yang tidak memerlukan pratinjau—lihat [Pratinjau PR](../configure/pr-previews.md).

Setelah inisialisasi tuntas, mulai kerjakan kebutuhan melalui [My Sessions](../join/runner-agent.md) atau [Ajukan permintaan](../use/raise-a-request.md). Saat Anda siap mengundang rekan tim, buka [Anggota dan peran](../admin/members-and-roles.md).
