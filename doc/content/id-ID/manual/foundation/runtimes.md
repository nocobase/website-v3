---
title: Runtime
metaDescription: "Hubungkan host nocobase-runner untuk menjalankan Agen Coding online di 22 alat coding dengan cakupan pribadi/bersama, batas konkurensi, jeda otomatis kuota, dan perlindungan ruang disk."
---

**Runtime (`nocobase-runner`)** adalah **fondasi host eksekusi dan alat coding** untuk **Agen Coding** online—berdampingan dengan [Layanan model](models.md) yang menggerakkan Agen Chat. Dengan menghubungkan server, VM, atau mesin pengembang Anda sendiri, Agen Coding online dapat mengoperasikan alat coding yang sudah masuk secara lokal untuk memeriksa kode, menjalankan pengujian, memanggil CLI aplikasi, dan menangani tugas rekayasa multi-langkah yang kompleks.

Jika tim Anda hanya menggunakan [Agen Chat](business-agents.md) berbasis LLM, Anda tidak memerlukan runtime apa pun.

- **Pengelolaan admin**: **System settings › AI › Runtimes** (`/main/settings/runtimes`)
- **Runtime pribadi**: Setiap anggota yang telah masuk dapat menghubungkan workstation pribadinya secara langsung di **Personal settings › Agent** (`/main/me/agent`) tanpa memerlukan hak admin.

![Daftar System settings › AI › Runtimes yang menampilkan server bersama dan workstation pribadi beserta status online, konkurensi aktif, alat coding yang masuk, cakupan berbagi, dan versi runtime](https://static-docs.nocobase.com/v3/manual/foundation/ai-runtimes.webp)

## Alat coding yang didukung dan cakupan

Sebanyak dua puluh dua alat coding utama didukung secara bawaan (termasuk Claude Code, Codex, OpenCode, Cursor, Gemini CLI, Antigravity CLI, Qwen Code, dan Kimi CLI, dengan Codex dan Claude Code dipilih secara default). Setiap runtime menetapkan cakupan secara eksplisit:

- **Personal**: Hanya menerima eksekusi yang dipicu oleh pemiliknya dan hanya menerima variabel lingkungan milik pemilik tersebut—cocok untuk menghubungkan workstation pribadi atau mesin pengembangan.
- **Shared**: Menerima eksekusi dari siapa saja di dalam tim. Hanya admin dengan izin pengelolaan runtime yang dapat membuat runtime bersama, atau pemilik dapat mempromosikan runtime pribadi setelah konfirmasi keamanan.

> [!WARNING] Runtime bukanlah sandbox
> Alat coding berjalan dengan izin lokal penuh milik pengguna OS host yang menjalankan `nocobase-runner`. Lakukan deployment runtime bersama atau produksi di VM khusus, kontainer, atau host terisolasi—jangan pernah di workstation dengan file pribadi sensitif atau server basis data produksi utama.

## Menghubungkan host dan mulai beroperasi

1. **Buat runtime dan terbitkan token sekali pakai**: Klik **Add runtime**, pilih cakupan (Personal / Shared), alat coding yang diizinkan, serta konkurensi maksimum (default `3`, rentang `1–64`, dengan batas opsional per alat) untuk membuat **token pendaftaran sekali pakai yang berlaku 10 menit**.
2. **Pasang dan daftarkan di mesin target**: Berikan prompt yang dihasilkan kepada agen di host tersebut untuk memverifikasi **Node.js 24+**, status masuk alat coding, dan pengaturan daemon (`launchd` di macOS / `systemd` di Linux), atau jalankan skrip pemasangan satu baris di `macOS`, `Linux`, atau `Windows (WSL)`.
3. **Aktifkan Agen Coding**: Setelah online, host secara otomatis melaporkan alat coding yang sudah masuk beserta model yang tersedia. Buka **[System settings › AI › Agents](business-agents.md)**, klik **Add agent**, pilih **Coding Agent**, lalu centang alat dan model yang ingin Anda sediakan.

> [!WARNING] Siapkan CLI aplikasi
> Runtime yang berstatus online hanya berarti host sudah terhubung. Untuk menangani percakapan, Agen Coding online juga memasang paket CLI aplikasi dari aplikasi Anda. Jika paket ini tidak ada, percakapan gagal sebelum ada balasan dengan `cliUnavailable`.
>
> - **Produksi**: `pnpm build` mengemas CLI aplikasi secara otomatis.
> - **Pengembangan lokal**: `pnpm dev` tidak mengemasnya. Jalankan `pnpm nocobase cli build --universal` di direktori root aplikasi terlebih dahulu; setelah itu aplikasi tidak perlu dimulai ulang.

## Pengaman operasional

- **Pemantauan kuota dan jeda otomatis**: Alat yang melaporkan jendela penggunaan akan menampilkan tingkat pemakaian langsung dan waktu reset; atur ambang **Pause at** (`1–100%`) per alat untuk berhenti mengambil eksekusi baru hingga kuota direset.
- **Perlindungan disk dan penyimpanan ruang kerja**: Host akan menjeda pengambilan eksekusi baru saat ruang disk kosong turun di bawah batas aman (tanpa menghentikan eksekusi yang sedang berjalan) dan tetap menyimpan ruang kerja dengan perubahan yang belum di-commit agar pekerjaan tidak pernah hilang.
- **Kebijakan sisi host dan pembaruan mandiri**: Repositori yang diizinkan dan nama variabel lingkungan yang diteruskan di `~/.nocobase-runner/policy.json` dikelola secara lokal di host dan ditampilkan secara baca-saja di UI (nilai rahasia tidak pernah diunggah). Daemon memperbarui diri secara otomatis di antara eksekusi, atau jalankan `nocobase-runner update`.
- **Pencabutan dan kepemilikan**: Host aktif harus **dicabut (revoked)** terlebih dahulu (membatalkan token dan mengantrekan ulang eksekusi tertunda) sebelum dapat dihapus. Perubahan nama, konkurensi, dan kuota dimiliki oleh pemilik host; admin dapat mengaktifkan atau menonaktifkan alat di host bersama, mencabut penahanan kuota, atau mencabut host mana pun dalam keadaan darurat.

## Dokumentasi terkait

- Aktifkan alat coding yang terdeteksi sebagai asisten online: [Agen bisnis](business-agents.md)
- Hubungkan LLM cloud dan lokal untuk Agen Chat dan Basis pengetahuan: [Layanan model](models.md)
- Atur harga atau aturan langganan `$0` untuk alat coding: [Penggunaan dan harga](usage.md)
- Kelola SOP dan aturan bersama yang dibaca oleh agen online: [Skills](skills.md)
- Pasang dan gunakan CLI aplikasi, atau hubungkan melalui MCP: [CLI dan MCP](cli-and-mcp.md)
- Panduan pengembang untuk mengonfigurasi, mengemas, dan mendistribusikan CLI aplikasi: [Develop › CLI aplikasi](../../develop/app/cli/app-cli.md)
