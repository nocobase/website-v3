---
title: Runtime
metaDescription: "Hubungkan dan kelola host Runner bersama maupun pribadi, konfigurasikan 22 alat coding, batas konkurensi dan kuota, pemeriksaan CLI Git, jeda otomatis saat beban berlebih, variabel lingkungan, dan aturan penjadwalan."
---

Runtime (host Runner) adalah mesin tempat Agen benar-benar menjalankan alat coding, memakai sesi login model, serta mengerjakan pengembangan, build, dan pengujian. Studio mendukung 22 alat coding baik pada runtime bersama yang dikelola tim maupun mesin pribadi, sembari menjaga kestabilan eksekusi lewat batas konkurensi, ambang kuota, dan proteksi beban sumber daya berlebih.

> [!WARNING]
> Jalankan setiap Runner bersama maupun pribadi di dalam mesin virtual atau lingkungan terisolasi. Agen berjalan dengan izin penuh di host—runtime bukanlah sandbox.

![Daftar Runtimes yang menampilkan build-01 dijeda untuk pekerjaan baru akibat beban CPU tinggi](https://static-docs.nocobase.com/studio-en-runtimes-20261220-cd700c43ab.webp)

Untuk penggunaan CLI runner (registrasi, log, pembaruan, dan pencopotan), lihat [Perintah nocobase-runner](../reference/runner.md). Untuk penyetelan systemd, cgroup, dan memori Linux pada host produksi, lihat [Penyetelan runtime](runtime-tuning.md).

## Runtime bersama vs. pribadi

Runtime memiliki dua cakupan: **Shared** dan **Personal**:

| Cakupan | Siapa yang dapat menambahkan | Pekerjaan yang dapat dijalankan | Variabel dan privasi |
| --- | --- | --- | --- |
| Shared | Anggota dengan izin pengelolaan runtime | Menjalankan tugas untuk anggota mana pun, dengan menyuntikkan variabel dan rahasia milik pemohon tersebut | Menerima variabel bersama; ideal untuk model dan kapasitas build yang dikelola tim |
| Personal | Anggota mana pun yang sudah login | Hanya menjalankan langkah tugas dan sesi Runner Agent yang dimulai atas nama pemiliknya | Variabel bertanda **Shared runtimes only** tidak pernah dikirim ke runtime pribadi; jika orang lain ingin suatu langkah di tugas Anda memakai runtime pribadi Anda, Anda harus mengonfirmasinya |

Hanya **pemilik** runtime yang dapat mengedit nama, batas konkurensi, alat yang aktif, kebijakan lokal, atau cakupannya (pengguna lain akan melihat pemberitahuan bahwa hanya pemilik yang dapat mengubah pengaturan).

Jika beberapa runtime menyediakan alat coding dan model yang sama, **Agents** menggabungkannya ke dalam satu entri. Untuk melihat host mana yang benar-benar menjalankan suatu langkah, buka **Run history** di halaman tugas.

## Memasang dan menghubungkan runtime

### Prasyarat host

| Kebutuhan | Detail |
| --- | --- |
| Perangkat keras | Mulailah host Runner khusus pada 16 vCPU, 32 GB RAM, dan disk 200 GB+ (disarankan SSD 300 GB untuk produksi), dengan anggaran 4 GB RAM per sesi konkuren. Untuk uji coba lokal, gunakan konkurensi 2 dan 8 GB RAM. Lihat [Perencanaan perangkat keras dan kapasitas](../setup/hardware.md). |
| Sistem operasi | macOS atau Linux (gunakan WSL pada Windows). |
| Alat dasar | Node.js 24+, Git, dan pnpm 11 (`npm install -g pnpm@11`) untuk aplikasi NocoBase. |
| Alat coding | Pasang minimal satu alat coding yang didukung, login menggunakan pengguna OS yang menjalankan layanan latar belakang, lalu pastikan alat merespons normal. |
| Jaringan dan browser | Akses jaringan ke Studio, host Git Anda, endpoint model, dan registri paket. Tugas yang memerlukan verifikasi UI juga membutuhkan Chromium beserta dependensi OS-nya. |

### Menambahkan dan memasang

1. Buka **Agent Management › Runtimes** lalu klik **Add runtime**.
2. Pilih cakupan **Shared** atau **Personal** dan centang alat coding yang terpasang di mesin tersebut.
3. Atur **Max concurrency** (default 3; mulai dari 1 pada host yang benar-benar baru lalu naikkan setelah kestabilannya teruji).
4. Klik **Generate install command** dan pilih sistem operasi host.

![Memilih cakupan bersama, alat coding terpasang, dan konkurensi maksimum](https://static-docs.nocobase.com/studio-en-runtime-connect-20261111-normal-2x.webp)

Pasang menggunakan salah satu opsi berikut di host tujuan:

- **Delegasikan ke agen lokal**: Salin prompt instalasi dari dialog dan berikan ke agen coding di mesin tersebut.
- **Jalankan manual**: Salin perintah shell dan jalankan di bawah pengguna OS yang sudah login ke alat coding Anda.

Perintah ini mengunduh `nocobase-runner` dan CLI `nb-studio` dari server Studio Anda, mendaftarkan host, serta memasang layanan latar belakang. Di dalamnya tertanam token sekali pakai berumur pendek—buat ulang jika kedaluwarsa, dan jangan pernah menempelkan perintah lengkapnya ke dokumen, tangkapan layar, atau obrolan publik.

### Memverifikasi koneksi

Kembali ke **Runtimes** dan tunggu hingga status host berubah menjadi **Online**. Buka detailnya untuk memeriksa status setiap alat:

| Status alat | Tindakan |
| --- | --- |
| Signed in | Siap menerima pekerjaan. |
| Sign-in required | Login ke alat tersebut di host sebagai pengguna layanan, lalu klik **Recheck**. |
| Not installed | Pasang alat tersebut dan pastikan berada di `PATH` layanan latar belakang. |

Setelah alat berstatus **Signed in**, buka [Konfigurasi tim agen](agents.md) untuk mengaktifkan Agen yang sesuai.

![Runtime bersama online dengan Claude Code dan Codex dalam status Signed in](https://static-docs.nocobase.com/studio-en-runtimes-20261220-cd700c43ab.webp)

## Alat coding yang didukung

Studio mendukung koneksi dan perpindahan di antara **22 alat coding** pada runtime yang sama:

- Claude Code, Codex, OpenCode, Pi, Antigravity CLI, DeepSeek Harness
- GitHub Copilot, Cursor, Qwen Code, Kimi CLI, CodeBuddy Code, Qoder CLI
- Goose, Auggie, Factory Droid, Kilo Code, Cline, Amp
- Mistral Vibe, Command Code, Gemini CLI, TRAE CLI

Pemilik runtime dapat mengaktifkan atau menonaktifkan masing-masing alat kapan saja dari halaman detail runtime. Jika suatu alat menampilkan **Model unavailable**, perluas kegagalan terbaru untuk memeriksa pesan galat dan log eksekusinya. Setelah kendala akun atau model beres, pemilik runtime cukup mengklik **Restore model**.

> [!TIP] Tempatkan alat dari dua atau lebih penyedia di runtime yang sama
> Hindari mendedikasikan mesin terpisah untuk masing-masing alat. Memasang alat coding yang dipakai untuk koordinasi, implementasi, dan tinjauan silang independen di host Runner yang sama memungkinkan tiap tahap tugas menggunakan kembali checkout repositori, dependensi, dan artefak build yang sama—menghemat waktu tunggu sekaligus daya komputasi. Lihat [Menempatkan beberapa alat di satu runtime](runtime-tuning.md#multi-tool-same-host).

## Batas konkurensi dan kuota

### Batas konkurensi

Di detail runtime, pemilik menentukan **Max concurrency** tingkat host (default 3) serta **Advanced: per-tool limits** opsional. Pembatasan per alat mencegah satu langganan atau alat lokal menghabiskan seluruh slot meskipun host masih memiliki kapasitas sisa.

Sebelum menaikkan konkurensi, periksa ketersediaan memori mengacu pada [Perencanaan perangkat keras dan kapasitas](../setup/hardware.md) (4 GB per sesi konkuren) di samping kebutuhan build dan kuota model. Untuk penentuan slot produksi Linux dan penyetelan OS, lihat [Penyetelan runtime](runtime-tuning.md).

### Kuota alat dan ambang jeda

Klik angka kuota di daftar runtime—atau buka detail runtime—untuk melihat pemakaian dan waktu reset tiap alat coding.

Setiap baris alat menyediakan **Pause threshold (%)**: ketika pemakaian mencapai persentase tersebut, runner berhenti mengambil pekerjaan baru untuk alat itu tanpa memutus langkah yang sedang berjalan, lalu otomatis melanjutkan kembali setelah kuota direset.

## Pemeriksaan CLI platform Git

Detail runtime menampilkan kesiapan **Git platform tools** dengan mengecek apakah CLI yang cocok dengan tiap penyedia Git terhubung sudah terpasang dan mutakhir di host. Jika ada CLI yang belum terpasang atau usang, Studio akan memberi tahu Anda untuk memasang atau memperbaruinya.

Jalankan perintah pengecekan yang sesuai sebagai pengguna layanan OS runner—munculnya nomor versi memastikan pengguna tersebut dapat memanggilnya:

| Platform Git | Panduan instalasi resmi | Perintah cek |
| --- | --- | --- |
| GitHub | [GitHub CLI](https://cli.github.com/) | `gh --version` |
| GitLab | [GitLab CLI](https://docs.gitlab.com/cli/) | `glab --version` |
| Gitea | [Gitea CLI](https://docs.gitea.com/cli/installation/) | `gt --version` |
| Gitee | [Gitee CLI](https://gitee.com/oschina/gitee-cli) | `gitee --version` |

Anda cukup memasang CLI yang sesuai di runner—tidak perlu login ke Git secara manual di mesin tersebut. Studio menyuntikkan kredensial secara otomatis untuk repositori yang terhubung (otorisasi Git pribadi lebih dulu, lalu koneksi tim). Kredensial Git lokal di runner hanya digunakan untuk repositori yang tidak terhubung atau sesi tanpa proyek; lihat [Urutan kredensial Git](git.md#git-credential-order).

<span id="resource-overload"></span>
<span id="set-resource-thresholds"></span>

## Jeda otomatis saat beban berlebih

Buka tab **System resources** di detail runtime untuk memantau pemakaian CPU, load average, memori tersedia, dan ruang kosong pada disk ruang kerja secara langsung (penanda oranye pada bilah disk menunjukkan cadangan ruang kosong minimum). Melihat tab ini memerlukan izin melihat runtime; perbarui runner versi lama jika metrik belum dilaporkan.

![System resources yang menampilkan beban CPU tinggi beserta kondisi pemulihan otomatisnya](https://static-docs.nocobase.com/studio-en-resources-20261220-c0677c94a7.webp)

Saat memori menipis, CPU penuh, atau ruang disk turun di bawah cadangan, runner otomatis menjeda pengambilan tugas dan build baru sambil membiarkan pekerjaan yang sedang berjalan hingga rampung. Runner akan aktif kembali otomatis setelah metrik kembali ke batas aman.

Pemilik dapat mengaktifkan/menonaktifkan tiap pemeriksaan serta mengubah nilainya di **System resources › Thresholds for new work**, memastikan kondisi pemulihan terhitung yang tampil di bawahnya, lalu mengklik **Save thresholds** (**Restore defaults** menyetel ulang semua pemeriksaan dan kembali menggunakan `min-free-disk` lokal host):

| Pemeriksaan | Kondisi jeda default | Kondisi pemulihan default |
| --- | --- | --- |
| Jeda kelebihan beban memori (aktif default hanya di Linux) | Memori tersedia < 2 GiB, atau memori terpakai ≥ 90% | Memori tersedia ≥ 3.0 GiB dan memori terpakai ≤ 85% |
| Jeda kelebihan beban CPU | Load 1 menit per core ≥ 1.5 dan pemakaian CPU ≥ 85% (atau pemakaian CPU ≥ 90% pada dua laporan beruntun bila load tidak tersedia) | Load per core ≤ 1.0, atau pemakaian CPU ≤ 75% |
| Jeda disk menipis | Ruang kosong disk ruang kerja turun di bawah batas minimum (dapat diatur dalam GiB atau %) | Ruang kosong kembali naik di atas batas minimum |

![Mengatur memori tersedia minimum ke 4 GiB dan memastikan kondisi pemulihan sebelum menyimpan](https://static-docs.nocobase.com/studio-en-thresholds-20261220-3601cb3acd.webp)

Ketika runtime asal suatu tugas dijeda akibat beban berlebih, langkah tersebut menunggu di antrean hingga **90 detik** sebelum Studio mengarahkannya ke runtime lain yang memenuhi syarat.

## Variabel lingkungan

Di bawah **Local variables** pada detail runtime, Studio hanya menampilkan nama variabel—nilainya tetap tersimpan di host Runner dan tidak pernah diunggah ke Studio.

Untuk menambahkan, menghapus, atau meneruskan variabel lingkungan host pada runner, gunakan `nocobase-runner env set NAME` atau `--pass-env NAME`. Lihat [Variabel lingkungan nocobase-runner](../reference/runner.md#environment-variables) untuk sintaksis lengkap dan urutan prioritasnya.

## Kebijakan lokal dan pemeliharaan

Detail runtime menampilkan kebijakan lokal aktif milik runner (seperti `min-free-disk`) dalam mode baca-saja; ubah pengaturan tersebut langsung melalui CLI di host.

### Pengelolaan ruang kerja

Gunakan tab **Workspaces** untuk memfilter direktori tugas berdasarkan status. Selalu pastikan setiap perubahan yang ingin disimpan sudah di-push ke repositori remote sebelum menghapus ruang kerja secara manual.

<span id="inspect-and-maintain"></span>

### Pemeliharaan harian dan pencopotan

Periksa status layanan, jalankan/hentikan, atau perbarui langsung di host (perlu diingat bahwa `stop` memutus eksekusi yang sedang berlangsung):

```bash
nocobase-runner status
nocobase-runner stop
nocobase-runner start
nocobase-runner update
```

Jika suatu alat coding berfungsi di shell interaktif Anda tetapi berstatus **Not installed** di Studio, pasang ulang layanan latar belakang dari shell tersebut agar menangkap lingkungan dan `PATH` yang tepat:

```bash
nocobase-runner service install
```

Ketika runtime berstatus **Paused**, periksa tag alasan di samping statusnya lalu cek **System resources** untuk melihat kelonggaran memori, CPU, dan disk.

Untuk memensiunkan runtime, cabut kredensialnya di Studio sebelum menghapus entri runtime (riwayat eksekusi tetap terjaga), lalu jalankan `nocobase-runner uninstall` di host untuk menghapus layanan dan binernya. Selalu daftarkan host pengganti dengan kredensial baru—jangan pernah menyalin kredensial dari mesin lain.

<span id="runtime-selection"></span>

## Aturan penjadwalan

Studio memilih runtime untuk setiap langkah dengan urutan berikut:

- **Penugasan awal**: Saat tugas dimulai, Studio menyaring runtime yang dapat diakses oleh penanggung jawab pengembangan tugas tersebut, mendukung alat dan model yang dibutuhkan, serta memiliki slot kosong.
- **Preferensi pribadi**: Di bawah **Account settings › Agent › Runtime preference**, pilih **Automatic**, **Personal runtimes first**, atau **Shared runtimes first**. Menetapkan preferensi umumnya membuat jenis runtime yang tidak diprioritaskan menunggu 1 detik lebih lama sebelum mengambil pekerjaan.
- **Penyeimbangan beban otomatis**: Pada mode **Automatic**, Studio menilai kandidat runtime berdasarkan slot kosong, sisa kuota alat, memori tersedia, ruang kosong disk, dan kapasitas CPU senggang, dengan mengutamakan host yang bebannya lebih ringan dan sumber dayanya lebih lega.
- **Afinitas langkah**: Satu tugas tidak pernah berjalan di dua runtime secara bersamaan. Langkah berikutnya mengutamakan runtime asal agar dapat memanfaatkan ulang direktori kerja dan cache build-nya. Jika runtime asal penuh, memorinya menipis, atau CPU-nya kelebihan beban, Studio menunggu hingga **90 detik** sebelum berpindah host. Jika runtime asal offline, ruang disk menipis, kuota alat habis, atau tidak memiliki alat maupun model yang diperlukan, runtime lain yang memenuhi syarat langsung mengambil alih.
