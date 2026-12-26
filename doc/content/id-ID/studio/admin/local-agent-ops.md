---
title: Mengoperasikan Studio dengan agen lokal
metaDescription: "Hubungkan agen coding lokal ke NocoBase Studio sekaligus ke seluruh host Runner melalui SSH untuk menangani provisi, pemeriksaan kesehatan armada, diagnostik log, penyetelan, dan respons insiden."
---

Seiring bertambahnya jumlah proyek dan host Runner di NocoBase Studio, tiga kendala operasional biasanya segera muncul:

- Sebuah tugas macet atau gagal, dan tidak langsung terlihat apakah tugas itu sedang mengantre, terkena batas laju (rate limit) model, gagal pada pemeriksaan kode, atau mengalami OOM kill di host Runner.
- Memeriksa status online, beban konkurensi, ruang kosong disk, autentikasi alat, dan log galat di beberapa host Runner sekaligus memakan banyak pekerjaan manual.
- Menyiapkan Runner baru, membersihkan ruang kerja (workspace) disk, atau menerapkan penyetelan OS memaksa Anda terus berpindah antara UI Studio dan terminal SSH—lambat dan rentan kesalahan.

Cara paling bersih mengoperasikan Studio bukanlah menghafal opsi CLI. Sebaliknya, **hubungkan agen coding lokal Anda (Claude Code, Codex, OpenCode, dan alat serupa) ke NocoBase Studio sekaligus ke setiap host Runner** dari workstation Anda, lalu biarkan agen tersebut menangani provisi, pemeriksaan armada, penelusuran log, penyetelan sistem, dan mitigasi cepat di satu tempat.

Jika Anda anggota tim yang hanya ingin mengecek tugas yang ditugaskan, mengajukan permintaan, dan memantau progres dari terminal lokal, lihat [Menggunakan Studio di agen coding lokal](../join/local-agent.md).

## Siapkan konsol operasional lokal dalam tiga langkah

Tiga langkah ini memungkinkan agen coding lokal mengambil alih sebagian besar administrasi harian:

1. **Hubungkan ke NocoBase Studio**: Klik avatar Anda di pojok kanan atas Studio, pilih **Use Studio in an agent**, lalu kirimkan perintah penyiapan yang dihasilkan ke agen coding lokal Anda. Agen akan menginstal `nb-studio` CLI yang sesuai, menyelesaikan proses masuk lewat browser, dan memasang skill resmi `nb-studio-cli`.
2. **Hubungkan ke seluruh host Runner**: Berikan alamat SSH, nama pengguna, port, dan jalur kunci SSH host Runner Anda (termasuk mesin baru) kepada agen lokal. Minta agen menata `~/.ssh/config` dengan alias singkat yang sama persis dengan nama runtime di Studio (seperti `runner-1`, `runner-2`, `runner-3`) serta memverifikasi koneksi SSH tanpa kata sandi ke setiap host.
3. **Jalankan pemeriksaan dasar atau provisi host baru**: Bagikan halaman ini dan [Penyetelan runtime](../configure/runtime-tuning.md) ke agen lokal Anda, lalu minta pemeriksaan armada bersifat baca-saja (read-only) atau penyiapan host baru:

```prompt
Saya sudah terhubung ke Studio. Baca https://docs.nocobase.com/studio/admin/local-agent-ops/, siapkan akses SSH ke host Runner kami, lalu jalankan pemeriksaan dasar:
1. Perbarui ~/.ssh/config menggunakan alias yang cocok dengan nama runtime Studio kami (seperti runner-1, runner-2, runner-3) dan uji SSH tanpa kata sandi ke setiap host: <alamat host, nama pengguna, dan jalur kunci>.
2. Jika ada host yang belum diinisialisasi, tunggu perintah instalasi runtime dan daftar alat dari saya agar Anda dapat menginstal alat, memandu proses masuk, dan mendaftarkan runner dari jarak jauh.
3. Setelah semua host terjangkau, jalankan pemeriksaan armada bersifat baca-saja yang merangkum status online, beban konkurensi, sumber daya sistem, autentikasi alat, dan log galat terbaru.
Biarkan tetap baca-saja dulu. Sebelum menginstal paket, me-restart layanan, menghapus data, atau mengubah konfigurasi sistem, sajikan rencana Anda dan tunggu konfirmasi saya.
```

## Menghubungkan Studio dan host Runner secara bersamaan

Agen coding lokal dapat menelusuri insiden dari gejala hingga akar masalah karena ia memegang akses ke Studio dan setiap host Runner dalam satu konteks percakapan yang sama:

::figure studio-local-ops-console | Agen coding lokal terhubung ke Studio melalui nb-studio CLI dan ke seluruh host Runner secara langsung melalui SSH

| Target | Mekanisme | Kemampuan |
| --- | --- | --- |
| Server Studio | `nb-studio` CLI + skill resmi `nb-studio-cli` | Memeriksa progres tugas, perutean Lead Agent dan Agen Pelaksana, status online runtime, slot konkurensi, autentikasi alat, dan ruang kosong disk; mengekspor log diagnostik gabungan; menghapus tanda kuota habis atau model tidak tersedia; membuat tugas bug dan mengirim komentar. |
| Host Runner | SSH tanpa kata sandi dengan `~/.ssh/config` terstandar (melalui VPN, Tailscale, atau WireGuard di jaringan privat) | Membaca log daemon Runner, log per eksekusi, puncak memori `journalctl`, catatan OOM kernel, pohon proses aktif, dan ruang kerja; menerapkan penyetelan OS, menghentikan proses liar, atau membebaskan ruang disk setelah konfirmasi. |

## Hubungkan ke Studio

Pastikan **Node.js 24+**, **npm**, dan minimal satu agen coding lokal sudah terinstal di workstation Anda.

1. Masuk ke Studio, klik avatar Anda di pojok kanan atas, lalu pilih **Use Studio in an agent**.
2. Salin instruksi penyiapan satu baris yang ditampilkan dan tempelkan ke agen coding lokal Anda.
3. Agen akan mengunduh `nb-studio` CLI yang sesuai dari instans Studio Anda lalu membuka layar otorisasi di browser. Verifikasi kodenya dan setujui akses; agen kemudian menjalankan `whoami` untuk memverifikasi identitas serta memasang skill `nb-studio-cli`.

![Salin instruksi penyiapan yang dibuat Studio lalu kirimkan ke agen coding lokal Anda](https://static-docs.nocobase.com/v3/studio/local-agent-connect-en-20261225.webp)

- **Penyimpanan kredensial yang aman**: Kredensial disimpan di keychain OS alih-alih berkas teks biasa, dan CLI sepenuhnya mewarisi izin akun Anda.
- **Penemuan perintah dinamis**: Perintah `nb-studio` yang tersedia menyesuaikan versi server dan izin Anda. Dengan skill terpasang, agen memeriksa `nb-studio --help` dan `nb-studio docs <command>` terlebih dahulu serta menggunakan `--json` untuk keluaran terstruktur.
- **Beberapa lingkungan dan pembaruan**: Saat mengelola instans Studio staging sekaligus produksi, ganti profil atau teruskan `--profile` secara eksplisit, dan jalankan `nb-studio update` setelah meningkatkan versi Studio:

```bash
nb-studio profile list
nb-studio profile use <profile-name>
nb-studio --profile <profile-name> runtime list --json
nb-studio update
```

### Perintah operasional `nb-studio` yang berguna

Anda tidak perlu mengetik perintah ini secara manual—mengetahui apa saja yang tersedia membantu Anda memberi instruksi yang tepat kepada agen (lihat [Referensi nb-studio CLI](../reference/cli.md) untuk daftar perintah lengkap):

| Tujuan | Perintah |
| --- | --- |
| Memeriksa identitas saat ini beserta izin yang dimiliki atau belum dimiliki | `nb-studio whoami --json`, `nb-studio whoami --missing` |
| Menampilkan seluruh runtime beserta status, slot, autentikasi alat, dan disk | `nb-studio runtime list --json` |
| Memeriksa eksekusi terbaru pada suatu runtime | `nb-studio runtime runs <runtime-id> --json` |
| Memeriksa pekerjaan aktif dan pemakaian disk ruang kerja pada suatu runtime | `nb-studio runtime work <runtime-id>`, `nb-studio runtime workspaces <runtime-id>` |
| Memeriksa perutean Agen dan konfigurasi Lead Agent | `nb-studio agent list --json`, `nb-studio project-manager get --json` |
| Menghapus tanda kuota atau model tidak tersedia yang sudah pulih | `nb-studio runtime quota clear ...`, `nb-studio runtime model clear ...` |
| Mengekspor log diagnostik untuk Studio dan Runner tertentu | `nb-studio logs export --out diag.tar.gz --days 1 --runner runner-1` |
| Menggabungkan arsip diagnostik menjadi satu linimasa JSONL terpadu | `nb-studio logs timeline diag.tar.gz --request-id <request-id>` |

## Konfigurasi SSH langsung ke host Runner

Tampilan status Studio tidak selalu menampilkan gangguan tingkat OS seperti OOM kill kernel, galat batas thread `EAGAIN`, dev server yatim yang menahan RAM, atau masalah izin direktori. SSH tanpa kata sandi memungkinkan agen lokal menelusuri eksekusi Studio langsung hingga ke mesin host.

Ikuti tiga konvensi saat mengonfigurasi SSH:

- **Samakan dengan nama runtime Studio**: Berikan tiap host di `~/.ssh/config` alias yang persis sama dengan namanya di **Agent Management › Runtimes** (seperti `runner-1`, `runner-2`, `runner-3`) agar agen dapat langsung menuju host yang disebut dalam peringatan.
- **Kunci khusus dan keepalive**: Gunakan kunci `ed25519` khusus, `IdentitiesOnly yes`, dan `ServerAliveInterval 30` untuk mencegah koneksi terputus saat menganggur selama pemeriksaan.
- **Jaringan privat**: Hubungkan ke Runner internal atau kantor melalui VPN perusahaan, Tailscale, atau WireGuard—jangan pernah membuka port SSH langsung ke internet publik.

Contoh `~/.ssh/config`:

```text
Host runner-1
    HostName <runner-1-host-or-ip>
    User <runner-user>
    IdentityFile ~/.ssh/id_ed25519
    IdentitiesOnly yes
    StrictHostKeyChecking accept-new
    ServerAliveInterval 30
    ServerAliveCountMax 6

Host runner-2
    HostName <runner-2-host-or-ip>
    User <runner-user>
    IdentityFile ~/.ssh/id_ed25519
    IdentitiesOnly yes
    StrictHostKeyChecking accept-new
    ServerAliveInterval 30
    ServerAliveCountMax 6

Host runner-3
    HostName <runner-3-host-or-ip>
    User <runner-user>
    IdentityFile ~/.ssh/id_ed25519
    IdentitiesOnly yes
    StrictHostKeyChecking accept-new
    ServerAliveInterval 30
    ServerAliveCountMax 6
```

## Empat lapisan log untuk pemecahan masalah

Mengelompokkan log Studio dan Runner ke dalam empat lapisan mempercepat penelusuran akar masalah, baik oleh manusia maupun agen:

| Lapisan | Cara mengakses | Penggunaan umum |
| --- | --- | --- |
| L1 Linimasa terpadu | `nb-studio logs export` + `nb-studio logs timeline` | Menggabungkan log server Studio dan log Runner menjadi satu linimasa JSONL untuk melacak satu permintaan atau serah terima tugas lintas host (lihat [Log diagnostik](logs.md)). |
| L2 Log daemon Runner | Di host remote `~/.nocobase-runner/logs/runner.YYYY-MM-DD.000000.log` (atau `nocobase-runner logs`) | Kegagalan heartbeat, timeout klaim tugas, kode keluar worker, garbage collection terjadwal, dan pembersihan cache. |
| L3 Log per eksekusi | Di host remote `~/.nocobase-runner/logs/runs/YYYY-MM-DD/<runId>.log` | Checkout repositori, branch dan submodule, injeksi kredensial alat, serta galat proses agen individual. |
| L4 Log OS dan kernel | Di host remote `journalctl --user -u nocobase-runner`, `dmesg` | Puncak memori cgroup dan swap, peristiwa OOM killer kernel, kode keluar layanan, dan jumlah restart. |

<span id="common-operations"></span>

## Operasi umum

Setelah Studio dan SSH terhubung, Anda dapat menyerahkan enam tugas harian berikut kepada agen coding lokal dalam bahasa sehari-hari.

### Provisi runtime bersama baru

```prompt
Konfigurasikan host baru runner-3 sebagai runtime bersama untuk NocoBase Studio:
1. Instal alat coding yang kami perlukan (<misalnya Claude Code, Codex, OpenCode, Antigravity CLI>) di bawah pengguna layanan runner dan pastikan semuanya berada di PATH layanan latar belakang.
2. Pandu proses masuk atau penyiapan kredensial untuk tiap alat—setiap kali otorisasi browser atau kode sekali pakai dibutuhkan, kirimkan tautan dan langkahnya kepada saya.
3. Instal, daftarkan, dan jalankan nocobase-runner menggunakan perintah ini: <tempel perintah instalasi dari Agent Management › Runtimes › Add runtime>.
4. Terapkan penyetelan OS dan systemd dari https://docs.nocobase.com/studio/configure/runtime-tuning/ (cantumkan seluruh rencana perubahan untuk persetujuan saya terlebih dahulu), lalu verifikasi dengan nb-studio runtime list bahwa runner-3 sudah online dan semua alat sudah masuk.
```

### Pemeriksaan kesehatan seluruh armada

```prompt
Periksa semua runtime bersama yang aktif (runner-1, runner-2, runner-3) menggunakan nb-studio sekaligus SSH:
1. Sisi Studio: status online, slot konkurensi vs. eksekusi aktif, alat yang aktif beserta status autentikasinya, dan sisa ruang disk.
2. Sisi host: beban CPU, pemakaian RAM dan Swap/ZRAM, pemakaian disk, serta ada tidaknya OOM kill atau restart layanan dalam 24 jam terakhir.
3. Ketidakselarasan konfigurasi: pastikan batas memori systemd, OOMPolicy, batas thread, TasksMax, dan NODE_OPTIONS seragam di semua host.
Tampilkan tabel ringkasan yang menyoroti anomali atau ketidakselarasan. Baca-saja—jangan ubah apa pun.
```

### Mendiagnosis tugas yang macet atau gagal

```prompt
Tugas PM-123 sudah cukup lama tidak menunjukkan progres. Selidiki secara baca-saja tanpa mengubah status tugas:
1. Gunakan nb-studio untuk membaca detail tugas, komentar, dan eksekusi terbaru, lalu identifikasi runtime mana yang menanganinya.
2. Jika perlu, ekspor log diagnostik hari ini untuk runtime tersebut lalu saring menggunakan logs timeline.
3. Masuk lewat SSH ke host runtime untuk memeriksa log per eksekusi, kondisi ruang kerja, dan pohon proses yang sedang aktif.
Beri tahu saya apakah akar masalahnya berasal dari pemeriksaan kode, batas laju model, atau sumber daya host, lalu sarankan langkah selanjutnya.
```

### Menerapkan penyetelan runtime ke seluruh host

Padukan dengan [Penyetelan runtime](../configure/runtime-tuning.md) untuk menyelaraskan pengaturan OS dan systemd di seluruh armada Anda:

```prompt
Bandingkan runner-1, runner-2, dan runner-3 terhadap https://docs.nocobase.com/studio/configure/runtime-tuning/ lalu laporkan pengaturan penyetelan OS atau systemd yang belum terpasang pada masing-masing host.
Tampilkan diff per host dan isi berkas lengkapnya terlebih dahulu. Setelah saya konfirmasi, terapkan perubahan, muat ulang layanan, dan verifikasi bahwa setiap pengaturan sudah berlaku.
```

### Mitigasi insiden cepat

- **Ruang disk menipis**: Minta agen menjalankan `nb-studio runtime workspaces <id>` untuk menemukan ruang kerja berukuran besar atau yang belum di-push, pratinjau pembersihan di host dengan `nocobase-runner gc`, lalu jalankan `nocobase-runner gc --ended --apply` setelah Anda menyetujuinya.
- **Proses dev atau pengujian yatim**: Minta agen memeriksa proses yang terkait dengan ruang kerja yang sudah selesai (seperti `vite`, `tsx`, atau test runner yang tertinggal) melalui SSH lalu menghentikan pohon proses tersebut saja tanpa mengganggu eksekusi aktif lain di host yang sama.
- **Menghapus blokir kuota atau model**: Setelah autentikasi alat atau kuota pulih di host, minta agen menjalankan `nb-studio runtime quota clear` atau `nb-studio runtime model clear` agar penjadwalan segera berlanjut.

### Membuat tugas bug dari hasil investigasi

Jika pemecahan masalah mengungkap bug pada kode proyek, skrip build, atau konfigurasi platform, catat langsung dari percakapan yang sama:

```prompt
Samarkan log galat dan langkah reproduksi yang baru saja kita temukan, lalu gunakan nb-studio untuk membuat tugas bug di proyek terkait (biarkan di tahap perencanaan—jangan mulai dulu) agar tim agen Studio dapat memperbaikinya.
```

## Disiplin keamanan dan operasional

Terapkan empat aturan pengaman berikut setiap kali agen coding lokal mengoperasikan armada Anda:

1. **Baca-saja dulu, konfirmasi setiap perubahan**: Pemeriksaan status, ekspor log, dan analisis akar masalah aman dijalankan langsung. Selalu wajibkan pratinjau dan persetujuan eksplisit sebelum me-restart `nocobase-runner.service` (yang memutus eksekusi aktif), menjalankan `gc --apply`, menyunting `/etc/sysctl.d`, mengubah batas konkurensi, atau mencabut kredensial.
2. **Samarkan rahasia**: Variabel lingkungan host dan berkas konfigurasi dapat memuat kredensial model atau kunci API. Instruksikan agen secara tegas untuk menyamarkan token, rahasia, kata sandi, dan alamat internal privat sebelum merangkum keluaran atau membuat tugas di Studio.
3. **Periksa profil aktif Anda**: Jika workstation Anda terhubung ke instans Studio staging dan produksi sekaligus, periksa `nb-studio whoami` atau sertakan `--profile` secara eksplisit sebelum menjalankan perintah.
4. **Jangan simpan kredensial pribadi di host bersama**: `nb-studio` lokal menyimpan kredensial administrator pribadi Anda. Simpan hanya di workstation yang Anda kendalikan—jangan pernah menyalinnya ke host Runner bersama.

Setelah konsol operasional lokal Anda siap, lanjutkan ke [Menyiapkan proyek pertama Anda](../setup/new-project.md) untuk menyiapkan proyek pertama tim Anda, atau buka [Penyetelan runtime](../configure/runtime-tuning.md) untuk memperkuat host Runner produksi dan menempatkan beberapa alat coding di host yang sama.
