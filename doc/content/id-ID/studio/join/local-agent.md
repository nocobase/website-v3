---
title: Menggunakan Studio dari agen coding lokal
metaDescription: "Hubungkan Claude Code, Codex, OpenCode, atau agen coding lokal lainnya ke NocoBase Studio melalui nb-studio untuk memeriksa tugas, mengajukan permintaan, dan memantau pengiriman dalam bahasa alami."
---

Jika Anda lebih nyaman bekerja di dalam **agen coding di komputer Anda sendiri** (seperti Claude Code, Codex, OpenCode, atau Pi yang terpasang secara lokal), Anda dapat menghubungkannya ke NocoBase Studio tim Anda menggunakan CLI `nb-studio`. Setelah terhubung, Anda cukup tetap berada di percakapan lokal untuk mengecek tugas yang tertunda, mengubah dokumen lokal menjadi permintaan Studio, mendiagnosis hambatan, atau mengirim balasan dalam bahasa alami—sementara pengkodean aktual, pemeriksaan otomatis, dan tinjauan lintas model tetap berjalan di runtime bersama milik tim Anda.

Jika Anda adalah administrator tim yang ingin men-deploy runner, memeriksa klaster, menelusuri log, dan menyetel Studio dari agen coding lokal, lihat [Mengoperasikan Studio dengan agen lokal](../admin/local-agent-ops.md).

## Prasyarat

- **Node.js 24+** dan **npm** terpasang di komputer lokal.
- Minimal satu agen coding lokal sudah terpasang dan masuk ke akunnya.
- Akses jaringan ke URL Studio tim Anda dan akun Studio yang aktif.

## Terhubung dalam satu langkah

1. Masuk ke Studio, buka menu avatar di pojok kanan atas, lalu pilih **Use Studio in your agent**.
2. Salin prompt penyiapan yang dihasilkan dan tempelkan langsung ke agen coding lokal Anda.
3. Agen akan mengunduh versi CLI `nb-studio` yang sesuai dari instans Studio Anda lalu menampilkan URL otorisasi browser. Buka tautan tersebut di browser untuk mengonfirmasi login (biarkan perintah terminal tetap berjalan sampai proses otorisasi selesai).
4. Setelah terotorisasi, Agen memverifikasi identitas Anda dan memasang skill resmi `nb-studio-cli` secara otomatis.

![Salin instruksi penyiapan Studio ke agen coding lokal Anda](https://static-docs.nocobase.com/v3/studio/local-agent-connect-en-20261225.webp)

> [!NOTE] Masa berlaku tautan dan izin
> Tautan unduhan pada prompt penyiapan berlaku selama 30 menit; buat tautan baru dari menu avatar jika masa berlakunya habis. Kredensial login disimpan di keychain sistem operasi Anda, bukan dalam berkas teks biasa. `nb-studio` menerapkan izin akun pribadi Anda secara ketat dan tidak dapat mengakses proyek yang tidak diizinkan.

## Alur kerja bahasa alami sehari-hari

Setelah terhubung, Anda tidak perlu menghafal flag CLI—cukup berkomunikasi dengan agen coding lokal dalam bahasa sehari-hari:

```prompt
Periksa tugas Studio mana saja yang sedang menunggu saya, lalu urutkan berdasarkan tingkat urgensinya.
```

```prompt
Baca docs/supplier-rating.md dan buat tugas untuk setiap kebutuhannya di proyek Manajemen Pemasok. Biarkan di Backlog dulu tanpa langsung dimulai.
```

```prompt
Periksa apa yang menghambat PUR-23 dan beri tahu saya aturan bisnis mana yang perlu diklarifikasi. Jangan kirim komentar dulu.
```

Anda juga dapat menempelkan URL tugas Studio langsung dari browser agar agen lokal membaca konteks tugas, menganalisis situasinya, atau menyiapkan draf balasan.

## Memeriksa status dan berpindah lingkungan

Untuk memverifikasi login secara manual, melihat perintah yang didukung server terhubung, atau beralih antar-instans Studio dari terminal, jalankan:

```bash
nb-studio whoami
nb-studio docs
nb-studio profile list
nb-studio profile use <profile-name>
nb-studio update
```

Lihat [Referensi CLI nb-studio](../reference/cli.md) untuk daftar lengkap subperintah dan opsi. Jika Anda lebih memilih berdiskusi langsung di browser dengan Agen yang berjalan di runtime tim Anda, gunakan [My Sessions](runner-agent.md).
