---
title: CLI dan MCP
metaDescription: "Hubungkan aplikasi NocoBase 3 yang sedang berjalan dengan aman ke Claude Code, Cursor, Codex, OpenCode, dan skrip CI: bandingkan App CLI vs. MCP Server, atur sakelar MCP, mode hanya-baca, serta akses modul, lalu pasang App CLI dinamis."
---

Selain [Agen bisnis](business-agents.md) di dalam aplikasi, tim juga dapat menghubungkan aplikasi NocoBase 3 yang sedang berjalan langsung ke klien AI lokal (Claude Code, Cursor, Codex, OpenCode) dan otomasi terminal. Dua jalur yang saling melengkapi sudah tersedia secara bawaan: **MCP Server** untuk akses klien tanpa instalasi dan **App CLI** untuk skrip terminal, transfer file, serta skill aplikasi bawaan. Keduanya menegakkan [peran dan izin](roles-and-permissions.md) serta cakupan baris data persis milik pemanggil, dan tidak pernah mengekspos tindakan bertanda `humanOnly` maupun yang dibatasi dari panggilan eksternal.

- **Administrasi MCP**: **System settings › AI › MCP** (`/main/settings/mcp`)
- **Penyiapan anggota**: Buka menu akun di kanan atas lalu pilih **Use in MCP client** atau **Use `<App>` in agent**

## Memilih antara MCP dan App CLI

| Dimensi | MCP Server (`Use in MCP client`) | App CLI (`Use <App> in agent`) |
| --- | --- | --- |
| **Instalasi lokal** | **Tanpa instalasi**—tempel URL endpoint dan API key ke klien MCP Anda | Pasang CLI aplikasi secara lokal (Node.js 24+, macOS / Linux / Windows WSL) |
| **Autentikasi** | **Khusus API key** (`X-API-Key` atau `Bearer`) | Login perangkat browser (keychain OS), API key, atau token runtime |
| **Kemampuan** | Baca/tulis JSON murni (tanpa unggah/unduh file), maks. 50 baris/halaman, batas respons `64 KiB` | Unggah/unduh file, output amplop `--json`, `--dry-run`, idempotency key, Skill bawaan, pembaruan mandiri |
| **Kontrol admin** | Sakelar utama (nonaktif secara default), **mode hanya-baca global**, daftar blokir modul + pemeriksaan ganda peran & key "Use MCP" | Izin peran "Use application CLI" + `cliRoute` / `humanOnly` tingkat rute |
| **Paling cocok untuk** | Pencarian data cepat dan tindakan ringan dari Cursor, Claude Code, atau Codex | Pekerjaan batch terminal, pipeline CI, alur kerja agen lokal mendalam, dan penanganan lampiran |

> [!TIP] App CLI vs. `pnpm nocobase`
> `pnpm nocobase` adalah **CLI pengembangan proyek** yang dijalankan di dalam repositori kode sumber Anda (`dev`, `build`, migrasi, pemeriksaan konfigurasi). **App CLI** `<bin>` (default `nocobase-app`, otomatis memakai nama merek tiap aplikasi) didistribusikan ke anggota dan agen eksternal untuk memanggil **aplikasi yang sedang berjalan** melalui HTTP.

## Mengaktifkan dan mengontrol akses MCP

Atur sakelar global, perlindungan hanya-baca, serta daftar modul yang diizinkan di **System settings › AI › MCP**:

![Halaman akses System settings › AI › MCP dengan penanda untuk sakelar utama dan mode hanya-baca, endpoint MCP dan panduan penyiapan, serta akses modul dengan pratinjau tindakan](https://static-docs.nocobase.com/v3/manual/foundation/ai-mcp.webp)

1. **Sakelar utama & mode hanya-baca**: Nonaktif secara default (`/main/api/mcp` mengembalikan `404` selama nonaktif)—pilih modul yang diizinkan terlebih dahulu, baru aktifkan. Menyalakan **Read-only operations only** memblokir seluruh tindakan tulis di sisi server, cocok untuk analitik atau tahap peluncuran awal.
2. **Endpoint MCP & panduan penyiapan**: Mengekspos tiga meta-tool dinamis (`list_modules`, `list_actions`, `invoke_action`) melalui Streamable HTTP stateless. Klik **Setup guide** (atau buka dari menu akun) untuk menyalin endpoint beserta cuplikan siap pakai bagi **Claude Code, Cursor, Codex, OpenCode**, atau prompt agen universal.
3. **Akses modul & tindakan**: Dikelompokkan menjadi modul bisnis dan sistem menggunakan model pengecualian (modul bisnis baru terbuka kecuali tanda centangnya dihapus); klik **View actions** pada modul mana pun untuk mengaudit setiap tindakan `READ` dan `WRITE`.

*(Jika penyimpanan konfigurasi runtime dinonaktifkan melalui `config.store.type: none`, halaman ini menjadi hanya-baca—konfigurasikan `agents.mcp` di `config.yml` lalu restart.)*

### Autentikasi MCP dengan pemeriksaan ganda

- Cookie browser dan token agen online tidak dapat memanggil `/main/api/mcp`; permintaan wajib memakai [API key](api-keys.md).
- Untuk key dengan cakupan terbatas, **baik peran pemilik maupun cakupan key itu sendiri harus sama-sama memberikan izin "MCP client › Use MCP"** selain tindakan bisnis yang dituju—jangan pernah memberikan key tanpa batas jika key terbatas sudah mencukupi.

## Memasang dan menggunakan App CLI

### 1. Beri akses dan hubungkan agen eksternal

1. Di **System settings › Roles and permissions › Business operations**, berikan izin **Application CLI › Use application CLI** ke peran yang dituju (aktif untuk admin, nonaktif untuk peran lain secara default).
2. Anggota yang berwenang membuka menu akun › **Use `<App>` in agent**, yang menerbitkan token unduhan berumur pendek (**30 menit, maks. 3 unduhan**, khusus sesi browser manusia).
3. Salin **Prompt for agent** ke Claude Code, Codex, atau Cursor agar otomatis memeriksa Node.js 24+, memasang `<bin>`, menjalankan `<bin> skills install` untuk mendaftarkan Skill aplikasi bawaan, memicu login browser `/device`, dan memverifikasi `whoami`. Untuk tugas CI tanpa UI, beralih ke **Manual setup** dan autentikasi menggunakan API key terbatas:

```bash
export NOCOBASE_APP_SERVER=https://your-app.example.com
export NOCOBASE_APP_API_KEY=<your-api-key>
nocobase-app whoami --json
```

*(Build produksi `pnpm build` otomatis menyertakan CLI universal; selama `pnpm dev` lokal, admin akan melihat arahan untuk menjalankan `pnpm nocobase cli build --universal` jika belum dibangun.)*

### 2. Penemuan perintah dinamis dan penggunaan sehari-hari

App CLI menemukan perintah secara dinamis dari server yang berjalan sesuai akun yang masuk:

```bash
# Periksa identitas aktif dan tindakan yang diizinkan
nocobase-app whoami --json

# Telusuri grup perintah bisnis dan dokumentasi per perintah
nocobase-app --help
nocobase-app docs orders

# Kueri data bisnis (difilter sesuai cakupan baris pemanggil, format JSON terstruktur)
nocobase-app orders list --json

# Ganti lingkungan atau perbarui CLI dan Skill bawaan secara mandiri setelah rilis baru
nocobase-app profile list
nocobase-app update
```

- **Penegakan izin yang identik**: Menjalankan `list` sebagai admin vs. spesialis mengembalikan cakupan baris yang persis sama dengan yang mereka lihat di browser; tindakan `humanOnly` dan yang dibatasi secara eksternal tidak pernah muncul di pohon perintah serta ditolak di sisi server.
- **Ramah skrip**: `--json` mengembalikan struktur amplop konsisten dengan kode keluar standar (`0` berhasil, `1` error runtime/server, `2` kesalahan pemakaian); perintah tulis idempoten mendukung `--operation-key <key>` dan `--dry-run`.

## Minta agen coding Anda mengekspos perintah bisnis

```prompt
Ekspos operasi list, get, create, dan update-notes untuk pesanan penjualan ke App CLI dan klien MCP agar tim bisa mencari dan mencatat informasi dari terminal atau alat AI lokal mereka.
Pastikan "Approve", "Reject", dan "Cancel order" tetap khusus manusia di browser dan jangan pernah diekspos lewat CLI maupun MCP.
```

## Dokumentasi terkait

- Membuat key pribadi atau sistem dengan hak paling minimal: [API key](api-keys.md)
- Memberikan izin "Use MCP" dan "Use application CLI": [Peran dan izin](roles-and-permissions.md)
- Berkolaborasi dengan agen bawaan di dalam browser: [Agen bisnis](business-agents.md)
- Mengonfigurasi `agents.mcp` di `config.yml`: [Konfigurasi aplikasi](../operations/configuration.md)
- Panduan pengembang untuk menyesuaikan App CLI: [Develop › Application CLI client](../../core/developing-apps/cli-client.md)
