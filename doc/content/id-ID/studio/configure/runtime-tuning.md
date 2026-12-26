---
title: Penyetelan runtime
metaDescription: "Tentukan ukuran perangkat keras dan slot konkurensi untuk Runner Linux produksi, konfigurasikan systemd, batas memori cgroup, ZRAM, dan batas thread, serta tempatkan beberapa alat coding di satu host."
---

Di lingkungan produksi, cara Anda menyetel host Runner secara langsung menentukan kapasitas konkurensi, stabilitas, dan efisiensi perangkat keras. Penyetelan berfokus pada dua hal utama:

1. **Penyetelan OS dan layanan Runner**: Naikkan batas thread, deskriptor berkas, dan heap Node.js, lalu padukan batas memori cgroup dengan `OOMPolicy=continue` agar satu tugas yang bermasalah tidak pernah menjatuhkan seluruh eksekusi lain di host yang sama.
2. **Menempatkan beberapa alat di satu runtime**: Pasang alat coding dan model yang dipakai untuk koordinasi, pengembangan, serta tinjauan silang independen pada host yang sama agar satu tugas menggunakan kembali checkout, pohon dependensi, dan cache build yang sama dari awal hingga akhir tanpa cold start berulang di banyak mesin.

Panduan ini ditujukan bagi Runner bersama di VM atau server Linux khusus. Untuk penyiapan dasar dan kontrol UI, lihat [Runtime](runtimes.md); untuk perintah CLI, lihat [Perintah nocobase-runner](../reference/runner.md).

## Mengotomatiskan penyetelan dengan agen coding lokal

Anda tidak perlu masuk lewat SSH ke setiap host dan menyunting berkas satu per satu. Siapkan [Mengoperasikan Studio dengan agen lokal](../admin/local-agent-ops.md) terlebih dahulu (sudah terhubung ke Studio dan siap SSH ke host Runner Anda), lalu berikan panduan ini kepada agen coding lokal agar ia mengaudit tiap host secara baca-saja, menunjukkan diff perubahannya, lalu menerapkan dan memverifikasi perubahan setelah Anda menyetujuinya:

```prompt
Baca https://docs.nocobase.com/studio/configure/runtime-tuning/ lalu audit dan setel runtime berikut (<runner-1, runner-2>):
1. Periksa secara baca-saja di setiap host: CPU, RAM, disk, Swap/ZRAM, pengaturan sysctl (vm.swappiness, vm.page-cluster, kernel.threads-max), drop-in systemd (MemoryHigh, MemoryMax, MemorySwapMax, OOMPolicy, LimitNPROC, TasksMax, NODE_OPTIONS), status linger, min-free-disk, serta status instalasi dan login untuk alat coding kami (<daftar alat>), CLI penyedia Git, dan nocobase-runner.
2. Jika ada alat coding yang belum terpasang atau belum login, atau host belum terdaftar, pandu saya memasang, login, dan mendaftarkannya terlebih dahulu.
3. Susun rencana penyetelan per host beserta isi berkas pastinya berdasarkan aturan ukuran di dokumentasi. Tunggu konfirmasi saya sebelum menerapkan perubahan, memuat ulang layanan, dan memverifikasi dengan systemctl --user show, swapon --show, dan nb-studio runtime list.
```

Bagian-bagian di bawah ini merinci alasan teknis dan parameter rujukan untuk pemeriksaan manual maupun eksekusi agen.

## Ukuran perangkat keras dan slot konkurensi

### Isolasi host dan spesifikasi dasar

- **Pisahkan Runner dari Studio**: Deploy Runner pada VM Linux khusus (disarankan Ubuntu 24.04 LTS) atau host terpisah agar build dan pengujian paralel tidak pernah mengganggu responsivitas web Studio.
- **Hindari memecah host terlalu kecil**: Setiap Runner bersama menangani beberapa sesi konkuren sekaligus, termasuk build lokal, pemeriksaan tipe, dan pengujian E2E. Mulailah Runner produksi dari **16 vCPU, 32 GB RAM, dan disk 200 GB+** (lihat [Perencanaan perangkat keras dan kapasitas](../setup/hardware.md)). Pada host fisik dengan RAM 64 GB+, bagi VM minimal 16 vCPU / 32 GB RAM sambil menyisakan 6–8 GB untuk hypervisor.
- **Ukuran disk**: **SSD 300 GB** mampu menangani beban produksi berkelanjutan dengan nyaman berkat cache Git bare bersama, penggunaan ulang `.pnpm-store` via hard-link, serta garbage collection otomatis bawaan. Uji coba di laptop lokal tetap mengacu pada konkurensi 2 dan RAM 8 GB.

### Menentukan jumlah slot konkurensi

**Max concurrency** di **Agent Management › Runtimes** (secara internal dan di CLI disebut `slots`) membatasi berapa banyak instans eksekusi Agen yang berjalan bersamaan pada satu host. Setiap langkah—koordinasi, implementasi, tinjauan, atau giliran sesi—memakai 1 slot dan melepaskannya setelah selesai. Saat seluruh slot penuh, langkah baru menunggu di antrean atau diarahkan ke host lain yang sedang senggang.

Karena pekerjaan rekayasa silih berganti antara menunggu respons model dan menjalankan build atau pengujian lokal, anggarkan sekitar 4 GB RAM per sesi konkuren dan gunakan patokan berikut untuk `slots` serta batas cgroup:

| Spesifikasi host | Disk disarankan | `slots` disarankan | `MemoryHigh` | `MemoryMax` | `MemorySwapMax` | Kasus penggunaan |
| --- | --- | --- | --- | --- | --- | --- |
| 16 vCPU / 32 GB RAM | SSD 200–300 GB | 6–8 (hingga 10–12 setelah memantau beban) | `24G` | `26G` | `10G` | Runner bersama produksi standar |
| 16–32 vCPU / 64 GB RAM | SSD 300 GB | 12–14 | `50G` | `56G` | `16G` | Runner bersama konkurensi tinggi (atau pecah menjadi dua VM 32 GB) |

Pedoman penentuan ukuran:

- Sisakan minimal **4–6 GB RAM fisik** untuk OS, SSH, dan daemon inti—jangan pernah menyetel `MemoryMax` tepat menyentuh total RAM host. Pastikan juga `total RAM yang dapat digunakan − MemoryMax` tetap nyaman di atas batas jeda memori Studio (default 2 GiB), dan beri ruang cadangan tambahan jika host juga menjalankan basis data lokal (seperti PostgreSQL) atau layanan persisten lain.
- Mulai host baru dengan angka konkurensi konservatif, pantau puncak memori di `journalctl` dan beban CPU pada trafik nyata, lalu naikkan secara bertahap.

## Penyetelan OS dan systemd

Jalankan `nocobase-runner.service` di bawah pengguna non-root khusus melalui `systemd --user`, dan simpan semua pengaturan tambahan di dalam berkas drop-in di `~/.config/systemd/user/nocobase-runner.service.d/*.conf`. Berkas drop-in tetap bertahan saat runner melakukan pembaruan otomatis maupun saat menjalankan `nocobase-runner service install`.

### Mengaktifkan linger dan restart pemulihan mandiri

Pastikan layanan pengguna otomatis menyala saat boot dan tetap berjalan tanpa sesi login interaktif:

```bash
sudo loginctl enable-linger "$USER"
loginctl show-user "$USER" | grep -E 'State|Linger'
# Output yang diharapkan: State=active / Linger=yes
```

Pertahankan direktif restart inti berikut pada unit utama:

```ini
[Unit]
Description=NocoBase runner
After=network-online.target
StartLimitIntervalSec=0

[Service]
Restart=always
RestartSec=60
StandardOutput=null
StandardError=journal
KillMode=mixed
```

- `StartLimitIntervalSec=0` bersama `Restart=always` mencegah kegagalan sementara menyentuh batas ledakan restart systemd yang membuat layanan berhenti permanen.
- `KillMode=mixed` menghentikan proses utama secara halus terlebih dahulu, lalu membersihkan sisa pohon proses anak.
- Di `~/.nocobase-runner/settings.json`, pertahankan `"autoUpdate": true` dan `"agentTools": "runner"` agar setiap host menggunakan toolchain Node dan pnpm yang dikelola runner secara konsisten.

### Batas memori cgroup dan isolasi OOM

Ketika beberapa tugas menjalankan kompilasi TypeScript (`tsc`), bundling Vite, atau pengujian browser Playwright bersamaan, satu proses yang lepas kendali dapat memicu lonjakan memori:

- **Tanpa batas cgroup**: Build yang mengalami kebocoran memori dapat menghabiskan seluruh RAM host, mengunci akses SSH, dan melumpuhkan seluruh VM.
- **Hanya dengan `MemoryMax` (tanpa `OOMPolicy=continue`)**: systemd secara default menggunakan `OOMPolicy=stop`, yang mematikan seluruh `nocobase-runner.service`—beserta semua tugas paralel lain yang sehat di host tersebut—begitu OOM cgroup terjadi.

Untuk host Runner 32 GB, buat dua berkas drop-in berikut (sesuaikan secara proporsional untuk ukuran host lain mengacu pada tabel di atas):

`~/.config/systemd/user/nocobase-runner.service.d/memory.conf`:

```ini
[Service]
MemoryHigh=24G
MemoryMax=26G
MemorySwapMax=10G
```

`~/.config/systemd/user/nocobase-runner.service.d/oom.conf`:

```ini
# Saat OOM, hentikan hanya proses penyebabnya tanpa mematikan seluruh layanan runner
[Service]
OOMPolicy=continue
```

- `MemoryHigh` adalah batas lunak yang memicu reklamasi memori proaktif dan pelambatan.
- `MemoryMax` adalah plafon keras agar OS tetap responsif dan dapat dijangkau lewat SSH.
- `OOMPolicy=continue` memastikan kernel hanya menghentikan proses anak yang bermasalah sementara daemon Runner dan semua tugas lain yang berjalan bersamaan tetap lanjut.

### ZRAM dan penyangga swap disk

Untuk meredam lonjakan memori sesaat dari TypeScript, Node.js, dan Vite secara mulus, gabungkan ZRAM berprioritas tinggi dengan swapfile disk berprioritas lebih rendah:

1. **Aktifkan `zram-tools`** (`/etc/default/zramswap`):

   ```ini
   ALGO=zstd
   PERCENT=50
   PRIORITY=100
   ```

   Mengalokasikan 50% RAM sebagai swap terkompresi `zstd` pada prioritas `100` memadatkan halaman memori JS/build secara efisien dengan latensi sangat rendah dan tanpa membebani I/O disk.

2. **Tambahkan `/swapfile` disk sebesar 4–8 GB** dengan prioritas lebih rendah (misalnya `10` atau `-2`) sebagai jaring pengaman bagi lonjakan ekstrem sebelum OOM keras terpicu.
3. **Setel swappiness dan readahead** (`/etc/sysctl.d/99-swappiness.conf`):

   ```ini
   vm.swappiness = 20
   vm.page-cluster = 0
   ```

   `vm.swappiness = 20` menjaga set kerja aktif tetap di RAM hingga tekanan memori meningkat; `vm.page-cluster = 0` menonaktifkan readahead multi-halaman sehingga tidak ada dekompresi sia-sia saat membaca ZRAM secara acak.

> [!NOTE]
> Banyak image cloud dan template VM minimal hadir tanpa swap (`SWAP: 0B`), yang membuat `MemorySwapMax` tidak berpengaruh. Setelah menyiapkan host, jalankan `swapon --show` untuk memastikan `zram0` dan `/swapfile` keduanya aktif.

### Batas thread, proses, dan pemantau berkas

Setiap slot aktif melahirkan seluruh pohon proses dan thread (`nb-r-worker`, agen coding, `pnpm`, `tsx`, `vite`, beberapa worker `esbuild`, `tsc` multi-thread, serta proses pengujian). Pada sejumlah image VM 28–32 GB, Linux menetapkan `kernel.threads-max` default di kisaran `6800`, sehingga batas `TasksMax` default 15% milik systemd mentok di sekitar `1022`—memicu galat `EAGAIN` pada `fork` atau `pthread_create` saat konkurensi meningkat.

Naikkan batas kernel sekaligus drop-in layanan (hindari `systemctl --user set-property` untuk `TasksMax`, karena mudah terlewat saat meng-clone VM atau menyinkronkan folder drop-in):

1. Naikkan batas thread kernel global di `/etc/sysctl.d/99-nocobase-runner-threads.conf` lalu terapkan dengan `sudo sysctl --system`:

   ```ini
   kernel.threads-max = 65536
   ```

2. Naikkan batas proses dan tugas cgroup di `~/.config/systemd/user/nocobase-runner.service.d/tasks.conf`:

   ```ini
   [Service]
   LimitNPROC=8192
   TasksMax=4096
   ```

Pastikan juga nilai dasar standar berikut terpenuhi:

- `LimitNOFILE=1048576` untuk I/O berkas paralel pada repositori besar.
- `vm.max_map_count=1048576` untuk pemetaan memori besar yang dipakai basis data dan runtime.
- Jika host sering menjalankan beberapa instans `vite` atau `tsx watch` bersamaan, tambahkan `fs.inotify.max_user_instances = 1024` dan `fs.inotify.max_user_watches = 524288` di bawah `/etc/sysctl.d/`.

### Batas heap Node.js

Monorepo TypeScript berukuran besar kerap menyentuh batas heap default Node.js sekitar ~4 GB saat menjalankan build penuh atau pemeriksaan tipe. Naikkan batasnya melalui drop-in:

`~/.config/systemd/user/nocobase-runner.service.d/node-heap.conf`:

```ini
[Service]
Environment="NODE_OPTIONS=--max-old-space-size=8192"
```

Dengan adanya `MemoryMax` cgroup dan `OOMPolicy=continue` di lapisan luar, langkah build yang berat memiliki ruang cukup untuk berhasil tanpa membahayakan stabilitas host.

### Muat ulang dan verifikasi

Setelah menulis semua berkas drop-in, muat ulang systemd, restart runner, lalu verifikasi nilai aktifnya:

```bash
systemctl --user daemon-reload
systemctl --user restart nocobase-runner.service
systemctl --user show nocobase-runner.service \
  -p OOMPolicy -p MemoryHigh -p MemoryMax -p MemorySwapMax \
  -p TasksMax -p LimitNPROC -p LimitNOFILE -p KillMode
```

## Cache dependensi dan pembersihan disk

`nocobase-runner` dilengkapi mekanisme penggunaan ulang cache dan garbage collection bawaan agar pemakaian disk tetap stabil dari waktu ke waktu:

- **Penyimpanan dependensi bersama (`.pnpm-store`)**: Berada di `~/.nocobase-runner-work/.pnpm-store`, menautkan paket lewat hard-link lintas semua tugas di host guna memangkas pemakaian disk maupun waktu instalasi.
- **Cache repositori bare bersama (`repos`)**: Berada di `~/.nocobase-runner/repos`, menyediakan objek Git lokal untuk checkout dan inisialisasi submodule tanpa mengambil ulang seluruh riwayat berkali-kali.
- **GC otomatis terjadwal**:
  - Menghapus direktori `.task` dan `.manager.task` secara otomatis setelah tugas selesai dan memangkas `.pnpm-store` bersama.
  - Menghapus direktori yang dapat dibuat ulang (`node_modules`, `.next`, `.turbo`, dan sejenisnya) dari ruang kerja yang menganggur lebih lama dari `artifact-ttl` (default 24 jam) sambil menjaga berkas sumber tetap utuh.
  - Melewati ruang kerja mana pun yang masih memiliki commit belum di-push atau perubahan lokal agar pekerjaan tidak pernah hilang.
  - Atur ruang cadangan disk sesuai kapasitas SSD Anda—misalnya `nocobase-runner config set min-free-disk 15G`—untuk melengkapi [jeda otomatis saat beban berlebih](runtimes.md#resource-overload) di Studio.

<span id="multi-tool-same-host"></span>

## Menempatkan beberapa alat di satu runtime

Penyetelan OS menjaga stabilitas setiap host; **menempatkan dua atau lebih alat coding dan model di setiap host Runner** membuat eksekusi harian berjalan cepat. Ketika koordinasi, desain, pengkodean, dan tinjauan silang independen berjalan di host yang sama, setiap tahap memanfaatkan kembali checkout repositori, dependensi terpasang, serta artefak build yang sudah ada—menghilangkan cold start berulang dan menekan latensi maupun pemborosan sumber daya.

### Mengapa sebaiknya tidak memisahkan host berdasarkan Agen

Memisahkan host menurut alat atau model (misalnya host A khusus alat tinjauan dan host B khusus alat pengkodean) memaksa setiap tugas berpindah-pindah mesin sepanjang alur kerja standar (koordinasi → desain → implementasi → tinjauan silang independen → perbaikan → pengujian penerimaan):

::figure studio-runtime-co-location | Perbandingan estafet lintas host per agen dengan penempatan beberapa alat dalam satu ruang kerja di satu host runtime

| Aspek | Memisahkan host per Agen (estafet lintas host) | Menempatkan alat bersama di satu host (siklus satu ruang kerja) |
| --- | --- | --- |
| Kecepatan | Setiap perpindahan host mengalami cold start: checkout baru, inisialisasi submodule, `pnpm install`, dan build ulang—menambah beberapa menit per putaran. | Lingkungan diinisialisasi sekali; tinjauan, perbaikan, dan pengujian langsung memanfaatkan dependensi serta hasil build yang sudah ada. |
| Disk dan cache | Satu tugas menggandakan ruang kerja dan `node_modules` di berbagai mesin sehingga tingkat hit cache terpecah. | Satu ruang kerja per tugas, pemanfaatan `.pnpm-store` tinggi, dan pembersihan GC tunggal setelah selesai. |
| Pemakaian token | Perpindahan host dan konteks dingin memaksa Agen membaca ulang struktur repo dan skrip build. | Penugasan sesuai tahap ditambah penggunaan ulang sesi hangat meminimalkan pembacaan repo berulang. |
| Ketersediaan | Jika satu host khusus mati atau penuh, seluruh tahap tinjauan atau pengkodean tim ikut terhenti. | Semua host Runner saling dapat menggantikan dan mampu menjalankan tugas dari awal sampai akhir, termasuk tinjauan lintas model. |

### Panduan perutean tahap dan tinjauan silang

Padukan alat komersial atau open source sesuai anggaran dan kebijakan kepatuhan Anda. Kuncinya adalah menetapkan tanggung jawab yang jelas di [Konfigurasi tim agen](agents.md) dan memasang rangkaian alat lengkap di setiap host:

| Tahap | Hal terpenting | Panduan perutean |
| --- | --- | --- |
| Koordinasi | Kepatuhan alur kerja yang andal, pembacaan akurat atas umpan balik tinjauan dan status CI | Tetapkan satu Lead Agent utama yang andal ditambah alat/model kedua sebagai cadangan. |
| Desain dan debugging mendalam | Penalaran kuat dan cakupan kasus tepi menyeluruh | Arahkan ke model berpenalaran tinggi untuk mematangkan rencana sebelum menulis kode. |
| Pengkodean rutin dan refactoring | Eksekusi rekayasa yang stabil, penanganan konteks panjang, rasio biaya terhadap kecepatan yang baik | Arahkan ke Agen implementasi utama Anda; tugaskan pekerjaan sarat UI ke model yang kuat pada detail frontend. |
| Tinjauan silang independen dan penerimaan | Sudut pandang segar bebas bias implementasi | Jangan pernah membiarkan model meninjau kodenya sendiri—gunakan penyedia atau model berbeda untuk meninjau langsung di ruang kerja yang sama. |

Contoh kombinasi alat:

- **Tumpukan multi-komersial**: Pasang Claude Code, Codex, dan Antigravity CLI di setiap host—misalnya, Codex untuk implementasi skala besar dan koordinasi, Claude Code untuk pekerjaan frontend dan tinjauan penting, serta Antigravity CLI untuk desain arsitektur, debugging berat, dan tinjauan silang independen.
- **Tumpukan open source atau hibrida**: Padukan OpenCode atau DeepSeek Harness (menjalankan model open-weights) dengan alat penalaran kuat di setiap host—gunakan model terbuka untuk implementasi rutin dan pengujian, sementara model kedua menangani desain dan tinjauan silang di tempat yang sama.

Terapkan kebiasaan penggunaan ulang sesi berikut agar pemakaian token tetap hemat:

- **Perbaikan beruntun oleh pengembang yang sama**: Gunakan kembali sesi hangat di ruang kerja yang sama saat menanggapi komentar tinjauan atau kegagalan CI pada PR/branch yang sama.
- **Tinjauan independen pertama atau kebutuhan baru**: Mulai dari awal dengan `--fresh-session` untuk mencegah pembengkakan konteks dan bias konfirmasi.
- **Meninjau ulang temuan penghambat pada siklus tinjauan yang sama**: Gunakan kembali sesi tinjauan awal hanya untuk diff inkremental (`old_sha..new_sha`), maksimal hingga 2 putaran.

### Memverifikasi penyiapan multi-alat di tiap host

- **Pengguna OS dan `PATH` yang sama**: Pasang semua alat coding (seperti `claude`, `codex`, `agy`, `opencode`, `dsh`) di bawah pengguna OS yang sama dengan yang menjalankan `nocobase-runner`, lalu pastikan semuanya ada di `PATH` layanan (misalnya `~/.local/bin`).
- **Autentikasi non-interaktif**: Login ke tiap alat—atau suntikkan kredensial melalui `nocobase-runner env set` maupun variabel lingkungan host yang terkelola—di bawah pengguna layanan tersebut. Jangan pernah melakukan commit kredensial ke repositori.
- **Verifikasi keseragaman di Studio**: Buka **Agent Management › Runtimes** dan pastikan setiap host bersama mengaktifkan semua alat alur kerja serta berstatus **Signed in**.

## Daftar periksa peluncuran runtime baru

Berikan daftar periksa ini kepada agen coding lokal atau engineer operasional setiap kali menyiapkan host Runner baru:

- [ ] **Isolasi dan perangkat keras**: VM Linux khusus (disarankan Ubuntu 24.04 LTS), terpisah dari Studio, dengan minimal 16 vCPU, 32 GB RAM, dan disk 200 GB+ (disarankan SSD 300 GB).
- [ ] **Pengguna layanan dan linger**: Pengguna non-root khusus dengan `sudo loginctl enable-linger "$USER"` terverifikasi (`State=active`, `Linger=yes`).
- [ ] **Penyangga memori bertingkat**: `zramswap` (`ALGO=zstd`, `PERCENT=50`, `PRIORITY=100`), `/swapfile` 4–8 GB, `vm.swappiness=20`, dan `vm.page-cluster=0` aktif di `swapon --show`.
- [ ] **Batas thread kernel dan watch**: `/etc/sysctl.d/99-nocobase-runner-threads.conf` (`kernel.threads-max = 65536`) telah diterapkan melalui `sudo sysctl --system`, ditambah peningkatan `fs.inotify.max_user_instances` dan `fs.inotify.max_user_watches` bila perlu.
- [ ] **Seluruh alat coding dan CLI Git**: Setiap alat untuk koordinasi, pengkodean, dan tinjauan beserta CLI Git yang sesuai (`gh`, `glab`, `gt`, dsb.) terpasang, terautentikasi non-interaktif, dan tersedia di `PATH` layanan.
- [ ] **Registrasi dan konfigurasi dasar**: Terdaftar menggunakan token Studio baru; `settings.json` berisi `"autoUpdate": true` dan `"agentTools": "runner"`; `nocobase-runner config set min-free-disk 15G` telah diatur (default-nya hanya `5G`).
- [ ] **Empat drop-in systemd**: `memory.conf` (menyisakan cadangan 4–6 GB di atas batas jeda memori Studio), `oom.conf` (`OOMPolicy=continue`), `tasks.conf` (`LimitNPROC=8192`, `TasksMax=4096`), dan `node-heap.conf` (`NODE_OPTIONS=--max-old-space-size=8192`).
- [ ] **Dimuat ulang dan terverifikasi**: `systemctl --user show nocobase-runner.service` memastikan `OOMPolicy`, `MemoryHigh`, `MemoryMax`, `MemorySwapMax`, `TasksMax`, dan `LimitNPROC` aktif.
- [ ] **Pengaturan Studio**: Cakupan disetel ke **Shared**, semua alat alur kerja aktif, dan `slots` sesuai kapasitas RAM host.
- [ ] **Uji asap menyeluruh**: `nb-studio runtime list --json` menampilkan host online dengan `authenticated: true` untuk semua alat, dan satu tugas uji berhasil menuntaskan implementasi sekaligus tinjauan silang independen dalam satu ruang kerja di host tersebut.
