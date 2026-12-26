---
title: Konfigurasi aplikasi
metaDescription: "Mulai dari config.yml yang dihasilkan saat instalasi, pahami penyimpanan konfigurasi runtime (config.store.type=database), lihat pengaturan yang dapat diedit secara daring, serta pelajari model prioritas empat lapisan, kunci operasional, perintah CLI, dan rotasi secrets.keys."
---

Konfigurasi aplikasi mengatur cara kerja NocoBase 3—mulai dari koneksi basis data, kunci enkripsi utama, penyimpanan berkas, tampilan, metode masuk, hingga kanal notifikasi. Panduan ini membahasnya sesuai urutan yang Anda temui setelah memasang aplikasi.

## Instalasi dan config.yml

Saat Anda membuat dan menginisialisasi aplikasi, NocoBase menghasilkan berkas `config.yml` di root proyek (bersama template rujukan beranotasi `config.example.yml`). Jika berkas tersebut belum ada, jalankan `pnpm nocobase config init` untuk membuatnya.

Bagian yang paling sering Anda ubah di `config.yml` meliputi:

| Bagian | Kegunaan |
| --- | --- |
| `app.publicOrigin` | Skema, host, dan port publik yang dipakai browser (tanpa path mount seperti `/main`), digunakan untuk callback dan tautan |
| `database` | Dialek dan koneksi basis data default (SQLite, PostgreSQL, MySQL, dll.); wajib diisi sebelum pertama kali dijalankan |
| `secrets.keys` | Kunci utama untuk menurunkan secret sesi dan mengenkripsi pengaturan sensitif yang tersimpan |
| `users.initialAdmin` | Akun administrator awal yang hanya dibuat saat mengisi tabel pengguna yang kosong (mengeditnya kemudian tidak mereset pengguna yang sudah ada) |
| `drive` | Disk penyimpanan berkas—lokal `storage/` secara default, atau S3 / Alibaba Cloud OSS di produksi (lihat [Penyimpanan berkas](../foundation/file-storage.md)) |
| `logging` / `api` | Level dan rotasi log, batas ukuran body permintaan, timeout, serta rate limit |
| `config` | Penyimpanan konfigurasi runtime, kunci baca saja `config.locked`, dan pengaturan sinkronisasi multi-instans |

Ingat tiga aturan berikut saat mengedit `config.yml`:

- **Jangan pernah commit ke Git**: `config.yml` umumnya berisi kata sandi basis data dan kunci utama; simpan hanya di lingkungan target.
- **YAML tidak mengekspansi `${VAR}`**: Menulis `${DB_PASSWORD}` di `config.yml` hanya menyimpan teks literal. Untuk menyuntikkan nilai dari lingkungan, atur variabel lingkungan yang didukung secara langsung (jalankan `pnpm nocobase config env` untuk melihat daftar nama yang tersedia).
- **Validasi sebelum restart**: Perubahan pada level startup memerlukan restart; jalankan `pnpm nocobase config check` terlebih dahulu untuk memverifikasi sintaks, aturan, dan konektivitas basis data.

## Mengaktifkan penyimpanan konfigurasi runtime

Dengan `config.yml` saja, mengubah judul aplikasi, opsi masuk, atau kanal email mengharuskan Anda mengedit berkas di server lalu melakukan restart. Agar administrator dapat **mengedit pengaturan secara daring**—tersimpan permanen lintas restart dan tersinkronisasi ke seluruh instans—NocoBase menggunakan penyimpanan konfigurasi runtime (runtime configuration store).

Template resmi mendaftarkan `@nocobase/app-plugin-config` dengan koneksi basis data default, sehingga **`database` aktif secara default**. Pada penyiapan kustom atau saat ingin mengonfigurasinya secara eksplisit, atur di `config.yml`:

```yaml
config:
  store:
    type: database # Aktif secara default; ubah ke none untuk menonaktifkan pengeditan daring
```

Anda juga dapat mengaktifkan atau menonaktifkannya lewat `APP_CONFIG_STORE=database` atau `APP_CONFIG_STORE=none`. Poin pentingnya:

- **Secret dienkripsi otomatis**: Nilai sensitif yang disimpan daring (kata sandi SMTP, secret OAuth, private key web-push) disegel dengan `secrets.keys` sebelum ditulis ke basis data dan disamarkan di UI maupun keluaran CLI, jadi pastikan `secrets.keys` terkonfigurasi dan dicadangkan dengan baik.
- **Sinkronisasi multi-instans**: Setelah satu instans menyimpan perubahan, instans lain mengambil revisi baru melalui polling setiap 30 detik secara default (`config.sync.pollIntervalMs`), atau seketika jika adaptor notifier bersama (`config.notifier.adapter`) dikonfigurasi.
- **Pusat konfigurasi eksternal**: Di luar store `database` bawaan, plugin dapat mendaftarkan backend eksternal seperti Nacos atau Consul.
- **Menonaktifkan tidak menghapus baris tersimpan**: Mengubah `config.store.type` menjadi `none` hanya menjeda override daring dan kembali menggunakan `config.yml`, tanpa menghapus baris tersimpan di basis data—mengaktifkannya lagi akan menerapkan ulang nilai tersebut. Jalankan `pnpm nocobase config store clear` untuk menghapusnya secara permanen.

## Pengaturan yang dapat diedit secara daring

Saat store aktif, setiap fitur mengelola pengaturannya masing-masing di halaman System settings khusus sesuai izin aksesnya:

| Halaman System settings | Dapat diedit daring | Cara penerapan perubahan |
| --- | --- | --- |
| [Tampilan](../foundation/appearance.md) (`/settings/appearance`) | Judul aplikasi, bahasa default, logo / favicon / watermark, skema warna & tema default, tata letak sidebar & footer | Langsung |
| [Autentikasi](../foundation/authentication.md) (`/settings/authentication`) | Tombol daftar dan masuk email/kata sandi, reset kata sandi, autentikator OAuth / SSO / LDAP | Opsi umum langsung; opsi tingkat rendah setelah restart |
| [Kunci API](../foundation/api-keys.md) (`/settings/api-keys`) | Masa berlaku maksimum/default kunci pribadi, opsi "izin sama seperti saya", batas hari nonaktif otomatis saat idle | Langsung |
| [Notifikasi](../foundation/notifications.md) (`/settings/notifications`) | Inbox dalam aplikasi, kanal & mailer email, webhook, SMS, serta kanal web-push | Langsung |
| [Kotak surat](../foundation/mail.md) (`/settings/mail`) | Penyedia surat (OAuth / IMAP / SMTP), interval sinkronisasi, dan pengaturan batch | Langsung |
| [Tugas terjadwal](../foundation/schedules.md) (`/settings/automation/schedules`) | Masa simpan riwayat eksekusi dan batas kejadian maksimum per jadwal | Langsung (perubahan backend perlu restart) |
| [CLI dan MCP](../foundation/cli-and-mcp.md) (`/settings/mcp`) | Mengekspos aplikasi sebagai server MCP, batas permintaan, dan alat yang diizinkan | Langsung |
| [Log audit](../foundation/audit-logs.md) (`/settings/system/audit-logs`, Enterprise) | Lama penyimpanan log audit | Langsung |

Beberapa pengaturan yang dapat ditulis namun tidak memiliki halaman khusus (seperti `logging.level` atau `concurrency.default`) juga bisa diperbarui secara daring lewat `pnpm nocobase config set`. Setiap override daring dapat dikembalikan kapan saja melalui **Reset to default** di UI atau `pnpm nocobase config unset <path>`—**jangan mencoba menghapus override dengan menyimpan string kosong**.

## Lapisan konfigurasi dan urutan prioritas

Ketika default kode, `config.yml`, Store runtime, dan variabel lingkungan hadir bersamaan, diagram berikut menunjukkan cara pelapisannya dan lapisan mana yang menang:

::figure config-layers | Lapisan konfigurasi dan kepemilikan di NocoBase 3

### Empat lapisan dan tiga tingkat izin

Lapisan digabungkan dari **kiri ke kanan (prioritas terendah ke tertinggi)**, di mana lapisan berikutnya menimpa lapisan sebelumnya:

1. **Default kode (`server/config/*.ts`)**: Mendefinisikan nilai default bawaan dan mengelompokkan setiap pengaturan ke dalam salah satu dari tiga tingkat (operator dapat memperketat izin, tetapi tidak pernah melonggarkannya):
   - **Bootstrap**: Diperlukan sebelum terhubung ke basis data (`database`, `secrets`, `server`, `config`, `snowflake`)—**tidak pernah bisa diedit daring**;
   - **Read-only (default)**: Pengaturan deployment statis (`app.publicOrigin`, `drive`, `api`)—hanya dikonfigurasi lewat `config.yml` atau variabel lingkungan;
   - **Writable**: Secara eksplisit diizinkan diubah saat runtime melalui UI atau CLI ketika Store diaktifkan.
2. **`config.yml`**: Garis dasar deployment yang dikelola operator. Menyimpan kunci bootstrap dan read-only, serta nilai dasar opsional untuk kunci writable.
3. **Store (`database` secara default, atau backend plugin eksternal)**: Lapisan overlay runtime yang **hanya menyimpan kunci writable yang benar-benar diubah secara daring**. Melakukan reset atau unset akan mengembalikannya ke `config.yml` atau default kode.
4. **Variabel lingkungan (`ENV`)**: Prioritas tertinggi—menimpa baik `config.yml` maupun Store (ideal untuk menyuntikkan secret kontainer atau override darurat). Hanya nama variabel yang dideklarasikan secara eksplisit yang dibaca, dan field yang ditimpa akan tampil read-only di UI.

*(Catatan: pemanggilan CLI luring juga dapat menerapkan override `runtime` sementara untuk satu proses saja yang tidak pernah disimpan ke disk.)*

### Dua mode deployment: terpisah vs. statis

- **Mode terpisah (default, disarankan)**: Pertahankan `config.store.type: database`. Tim operasional mengelola basis data, kunci utama, penyimpanan, dan pengaturan startup di `config.yml` (atau variabel lingkungan kontainer), sementara admin menyesuaikan tampilan, metode masuk, notifikasi, dan email secara daring dengan enkripsi otomatis dan sinkronisasi multi-instans.
- **Mode statis saja (opsional)**: Tetapkan `config.store.type: none` (atau `APP_CONFIG_STORE=none`). Cocok untuk alur kerja GitOps ketat yang melarang perubahan runtime—semua pengaturan kustom berada di `config.yml` dan variabel lingkungan, berlaku saat restart tanpa drift.

Di lingkungan kontainer minimal atau PaaS, Anda juga bisa meniadakan `config.yml` sepenuhnya dan melakukan bootstrap murni melalui variabel lingkungan bersama Store.

### Kunci operasional, override lingkungan, dan pemecahan masalah

- **Mengunci kunci writable (`config.locked`)**: Untuk mencegah admin mengubah pengaturan writable tertentu secara daring, cantumkan path-nya di `config.yml`:

```yaml
config:
  locked:
    - audit.retentionDays
    - apiKeys.personalMaxDays
```

Field yang dikunci akan menjadi read-only baik di UI maupun penulisan ke Store.

- **Mengapa perubahan `config.yml` saya tidak berlaku?** Penyebab terseringnya adalah Store basis data masih menyimpan override daring, atau ada variabel lingkungan yang menimpanya. Jalankan satu pemeriksaan explain untuk melihat nilai di tiap lapisan dan lapisan mana yang menang:

```bash
pnpm nocobase config get logging.level --explain
```

Jika Store menimpa nilai dasar Anda, jalankan `pnpm nocobase config unset logging.level --target store` untuk kembali menggunakan `config.yml`.

- **Tips multi-instans**: Jangan mengelola berkas `config.yml` terpisah untuk setiap server—bagikan satu berkas `config.yml` identik (atau set variabel lingkungan yang sama) ke seluruh klaster, suntikkan hanya variabel per-instans (`APP_CONFIG_NODE_ID`, `SNOWFLAKE_WORKER_ID`), dan biarkan Store bersama menyinkronkan perubahan runtime.

## Perintah CLI umum dan rotasi kunci

Jalankan `pnpm nocobase ...` pada proyek sumber (atau `node dist/cli/index.js ...` pada bundel produksi hasil build):

```bash
# 1. Validasi sebelum start (aturan konfigurasi, field wajib, dan konektivitas basis data)
pnpm nocobase config check

# 2. Periksa nilai/sumber efektif dan cek variabel lingkungan yang wajib ada
pnpm nocobase config get <path> --explain
pnpm nocobase config env --missing-required

# 3. Edit atau reset dengan aman (--target auto mengarahkan kunci writable ke Store, lainnya ke config.yml)
pnpm nocobase config set logging.level=debug --dry-run
pnpm nocobase config set --from-env database.connections.main.password=DB_PASSWORD
pnpm nocobase config unset logging.level

# 4. Periksa sinkronisasi multi-instans, status butuh restart, dan drift konfigurasi
pnpm nocobase config status

# 5. Ekspor, impor, atau bersihkan Store runtime (bersihkan setelah mengkloning basis data ke lingkungan lain)
pnpm nocobase config store export --file config-store.json
pnpm nocobase config store import config-store.json --dry-run
pnpm nocobase config store clear
```

> [!IMPORTANT]
> **Merotasi `secrets.keys`**: Tempatkan kunci baru dengan versi lebih tinggi (dibuat dengan `openssl rand -hex 32`) di posisi pertama `secrets.keys` sambil **tetap mempertahankan kunci lama** (format env: `SECRETS_KEYS=2:<baru>,1:<lama>`). Jalankan `pnpm nocobase secrets rotate --dry-run`, lalu `pnpm nocobase secrets rotate` untuk mengenkripsi ulang secret yang tersimpan, dan verifikasi dengan `pnpm nocobase secrets status` sebelum menghapus kunci lama. Mengubah kunci aktif akan membatalkan sesi yang sedang berjalan sehingga pengguna perlu masuk kembali.

Jika memulihkan basis data ke lingkungan lain mencatat pesan `CONFIG_STORE_UNSEALABLE`, berarti `secrets.keys` di lingkungan target tidak dapat mendekripsi nilai yang disegel di tempat lain—pulihkan kunci asli lalu lakukan rotasi, atau ganti/bersihkan nilainya dengan `config set --target store --from-env` atau `config store clear`.

## Dokumentasi terkait

- Mengedit merek dan bahasa default secara daring: [Tampilan](../foundation/appearance.md)
- Mengonfigurasi disk lokal dan penyimpanan objek: [Penyimpanan berkas](../foundation/file-storage.md)
- Rilis produksi dan penyiapan multi-instans: [Deployment produksi](deployment/overview.md) dan [Deployment klaster](cluster/overview.md)
- Referensi lengkap field konfigurasi, variabel lingkungan, dan CLI: [Referensi konfigurasi](../../core/reference/configuration.md) dan [Referensi CLI](../../core/reference/cli.md)
- Mendefinisikan bagian konfigurasi kustom atau backend Store eksternal dalam kode: [Pengembangan konfigurasi aplikasi](../../core/developing-apps/configuration-and-settings.md)
