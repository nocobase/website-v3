---
title: Kunci API
metaDescription: "Bandingkan kunci API pribadi dan kunci sistem di NocoBase, terbitkan kredensial dengan prinsip hak akses minimal, tinjau kunci anggota, tetapkan aturan kunci global, dan atasi galat autentikasi API."
---

Ketika skrip, pipeline CI/CD, sinkronisasi BI, layanan pihak ketiga, [CLI aplikasi](cli-and-mcp.md), atau klien MCP memanggil aplikasi Anda tanpa sesi peramban, autentikasi dilakukan melalui header `x-api-key`. Seluruh permintaan dengan kunci API melewati pemeriksaan sisi server yang sama seperti [Peran & izin](roles-and-permissions.md).

- **Kunci pribadi**: **Personal settings › Personal API keys** (`/main/me/api-keys`)
- **Pengelolaan admin**: **System settings › API keys** (`/main/settings/api-keys`)

## Kunci pribadi vs. kunci sistem

Jangan pernah menjalankan integrasi produksi menggunakan kunci pribadi (integrasi akan langsung terhenti begitu karyawan tersebut keluar), dan jangan pernah memberikan kunci sistem untuk skrip pribadi (tidak memiliki isolasi data per pengguna):

| Aspek | Kunci pribadi | Kunci sistem |
| --- | --- | --- |
| **Identitas** | Bertindak sebagai pengguna: **izin pengguna saat ini ∩ cakupan terpilih** | Akun layanan & himpunan izin khusus (tidak menyamar sebagai pemilik) |
| **Perubahan staf** | Otomatis tidak berlaku atau menyempit jika pengguna dinonaktifkan atau kehilangan peran | Pemilik yang ditugaskan hanya menerima pemberitahuan kedaluwarsa/idle; **tetap berjalan jika pemilik keluar** |
| **Ubah izin di kemudian hari** | Tidak bisa (terbitkan kunci baru lalu cabut kunci lama) | Dapat diubah langsung secara online kapan saja lengkap dengan riwayat perubahan |
| **Cakupan tingkat baris** | Mengikuti pengguna, opsional dipersempit ke rekaman tertentu | **All** atau **Specific records** (aturan pembatasan tetap berlaku) |
| **Penggunaan umum** | Skrip pribadi, debugging lokal, akses CLI / MCP pribadi | Sinkronisasi ERP/CRM, umpan data BI, CI/CD produksi bersama |

Kedua jenis kunci memiliki tiga batasan mutlak: **tidak dapat mengakses halaman**, **tidak dapat menjalankan tindakan `humanOnly`**, dan **tidak dapat membuat, merotasi, atau mencabut kunci lain**.

## Penerbitan, rotasi, dan tata kelola

### Kunci pribadi

Setiap pengguna yang masuk dapat melihat dan mencabut kuncinya sendiri; membuat dan merotasi memerlukan izin **Create personal API keys**. Pilih hanya tindakan yang diperlukan—teks biasa hanya ditampilkan satu kali saat pembuatan atau rotasi, jadi rotasikan kunci di tempat jika hilang.

### Kunci sistem dan peninjauan kunci anggota

Administrator mengelola kunci sistem tingkat situs di **System settings › API keys** serta mengaudit atau mencabut kunci anggota yang berisiko/tidak aktif melalui **Review member keys** (tanpa menampilkan teks biasa).

![System settings › API keys untuk mengelola kunci sistem integrasi, pemilik, dan riwayat perubahan](https://static-docs.nocobase.com/v3/manual/foundation/api-keys-system-v2.webp)

### Aturan kunci global

Di tab **Key rules**, terapkan standar dasar tingkat organisasi untuk kunci yang baru dibuat atau dirotasi (bersifat baca-saja apabila dikunci oleh variabel lingkungan atau `config.locked`):

![System settings › API keys › Key rules untuk mengatur kebijakan cakupan izin, masa berlaku maksimum/bawaan, dan penonaktifan otomatis kunci idle](https://static-docs.nocobase.com/v3/manual/foundation/api-keys-rules-v2.webp)

- Nonaktifkan opsi kunci pribadi "Same permissions as me" secara bawaan agar cakupan izin wajib dipilih secara eksplisit;
- Batasi masa berlaku maksimum dan bawaan untuk kunci pribadi (bawaannya `90` hari);
- Opsional nonaktifkan otomatis kunci yang tidak aktif setelah 30–180 hari, dengan pemberitahuan kepada pemilik satu minggu sebelumnya.

## Memanggil API dan memecahkan galat

```bash
# Memanggil endpoint yang diaktifkan untuk kunci API bercakupan
curl -H "x-api-key: <your-api-key>" https://your-app.example.com/api/orders

# Mengambil OpenAPI JSON (Swagger UI tersedia di /api/swagger/docs)
curl -H "x-api-key: <your-api-key>" https://your-app.example.com/api/swagger
```

| Alasan galat | Arti & cara mengatasi |
| --- | --- |
| `401 KEY_EXPIRED` / `KEY_NOT_FOUND` | Kunci kedaluwarsa, dicabut, dinonaktifkan, atau akun pemilik nonaktif—rotasikan kunci atau periksa statusnya |
| `403 SCOPED_KEY_FORBIDDEN` | Endpoint belum diaktifkan untuk kunci bercakupan—minta agen coding Anda membukanya jika memang diperlukan |
| `403 KEY_SCOPE` | Tindakan tidak diberikan ke kunci atau izin pengguna hilang—periksa melalui [Pemeriksaan izin](roles-and-permissions.md) |
| `403 KEY_HUMAN_ONLY` | Tindakan berisiko tinggi yang dibatasi hanya untuk sesi peramban—tidak dapat dipanggil dengan kunci API mana pun |

## Meminta agen coding membuka endpoint untuk kunci API

Endpoint bisnis menolak kunci API bercakupan secara bawaan sampai secara eksplisit dihubungkan dengan pengaman dan kebijakan data:

```prompt
Aktifkan akses kunci API untuk Pesanan Penjualan: izinkan membaca daftar pesanan dan memperbarui status pengiriman melalui kunci API sambil tetap mematuhi cakupan peran atau rekaman terpilih; pertahankan tindakan "Batalkan pesanan" dan "Pengembalian dana" agar hanya bisa dijalankan manusia di peramban.
```

## Dokumentasi terkait

- Verifikasi izin efektif kunci: [Peran & izin](roles-and-permissions.md)
- Menggunakan kunci API pada CI headless dengan CLI: [CLI dan MCP](cli-and-mcp.md)
- Variabel lingkungan & penguncian konfigurasi: [Konfigurasi aplikasi](../operations/configuration.md)
- Referensi pengembang: [Pengembangan › Kunci API dan akun layanan](../../develop/app/server/authentication.md#kunci-api-dan-akun-layanan)
