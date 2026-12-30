---
title: Notifikasi
metaDescription: Konfigurasikan layanan email SMTP dan Resend, notifikasi HTTPS Web Push, serta kanal webhook Feishu/DingTalk melalui config.yml di Studio.
---

Studio memberi tahu anggota terkait setiap kali sebuah tugas masuk tahap tinjauan, Agen mengajukan pertanyaan, atau persetujuan diperlukan agar kolaborasi tidak terhenti. Selain pengingat bawaan di dalam aplikasi, pengiriman email, Web Push, dan kanal bot grup semuanya dikonfigurasi di sisi server melalui `config.yml`:

| Kanal | Pengaturan server yang diperlukan | Paling cocok untuk |
| --- | --- | --- |
| Pengingat dalam aplikasi | Tidak ada | Angka lencana **My tasks**, peringatan suara, dan notifikasi desktop browser |
| Email | `app.publicOrigin` dan `mailers` di `config.yml` | Email undangan tim dan alur reset kata sandi |
| Web Push | HTTPS, `app.publicOrigin`, dan `push` di `config.yml` | Mengirimkan pengingat tugas dan sesi saat browser ditutup atau ponsel terkunci |

Untuk panduan mengaktifkan peringatan suara, notifikasi desktop, serta mendaftarkan ponsel atau browser desktop di **Account settings › Notifications**, lihat [Anggota dan peran](members-and-roles.md#personal-settings).

![Mengaktifkan peringatan dan mendaftarkan perangkat di preferensi notifikasi](https://static-docs.nocobase.com/studio-en-notifications-20261111-normal-2x.webp)

<span id="invitation-email"></span>

## Konfigurasi layanan email

Pengiriman email undangan anggota dan reset kata sandi memerlukan konfigurasi origin eksternal `app.publicOrigin` (skema, hostname, dan port opsional—tanpa `/main`) sekaligus layanan email di bawah `mailers` pada `config.yml`. Jika Anda mengonfigurasi `mailers` tanpa `app.publicOrigin`, Studio tidak akan mengirim email, meskipun administrator tetap dapat menyalin tautan undangan secara manual dari dialog undangan.

### Contoh konfigurasi SMTP

```yaml
app:
  publicOrigin: https://studio.example.com

mailers:
  default: system
  system:
    provider: smtp
    host: smtp.example.com
    port: 587
    secure: false
    auth:
      user: notifications@example.com
      pass: replace-with-smtp-password
    from: "Studio <notifications@example.com>"

auth:
  emailAndPassword:
    enabled: true
    autoSignIn: false
    disableSignUp: true
  passwordReset:
    enabled: true
```

- Pastikan `port`, mode TLS (`secure`), dan alamat pengirim (`from`) sesuai dengan ketentuan penyedia email Anda.
- Di lingkungan produksi, berikan kata sandi SMTP melalui variabel lingkungan `MAILERS_SYSTEM_PASSWORD`. Lihat [Referensi konfigurasi](../reference/config.md) untuk daftar lengkap variabel lingkungan penimpa (override).

### Contoh konfigurasi Resend

Untuk menggunakan Resend sebagai pengganti SMTP, ganti bagian `mailers` dengan konfigurasi berikut (jangan mencampurkan field SMTP ke dalam mailer Resend):

```yaml
mailers:
  default: system
  system:
    provider: resend
    apiKey: replace-with-resend-api-key
    from: "Studio <notifications@example.com>"
```

Email undangan maupun reset kata sandi secara bawaan menggunakan `mailers.default`. Untuk mengarahkan keduanya melalui mailer terpisah, atur `users.invitations.mailer` dan `auth.passwordReset.mailer` di `config.yml`.

### Menerapkan dan memverifikasi pengiriman email

Simpan `config.yml`, pastikan pengguna kontainer dapat membacanya, lalu buat ulang kontainer Studio:

```bash
docker compose up -d --force-recreate studio
```

Verifikasi kedua alur email berikut:

1. Buka **Settings › Members & permissions › Members** dan kirim undangan ke kotak masuk uji. Pastikan email diterima dan tautannya mengarah ke URL Studio yang benar.
2. Keluar dari akun, klik **Forgot password** pada halaman masuk, lalu pastikan Anda menerima email reset dan dapat menetapkan kata sandi baru.

> [!NOTE]
> Konfirmasi **Submitted** di antarmuka hanya menandakan Studio telah menerima permintaan—bukan jaminan pesan sudah masuk ke kotak masuk penerima. Jika email tidak kunjung datang, periksa otorisasi pengirim, folder spam, dan log server, serta jangan pernah membagikan potongan log yang berisi kata sandi atau tautan reset secara publik.

## Konfigurasi Web Push

Web Push menggunakan protokol VAPID standar sehingga anggota tetap menerima pengingat tindakan meskipun tab browser ditutup atau ponsel terkunci. Ada dua prasyarat yang wajib dipenuhi:

1. **Layani Studio melalui HTTPS**: `app.publicOrigin` harus berupa origin `https://` yang dapat dijangkau dari luar. Alamat LAN `http://` biasa tidak dapat mendaftarkan langganan push (`localhost` hanya berfungsi untuk pengembangan lokal).
2. **Konfigurasikan kunci privat VAPID persisten dan alamat kontak**: Buat kunci privat P-256 berukuran 32 byte (dikodekan dalam base64url atau 64 karakter heksadesimal), atur `push.privateKey` di `config.yml` (atau berikan melalui `WEB_PUSH_PRIVATE_KEY`), lalu atur `push.contact` ke email operasional (`mailto:`) atau URL HTTPS.

```yaml
push:
  privateKey: replace-with-32-byte-p256-private-key
  contact: mailto:admin@example.com
  # Proxy opsional jika server Anda memerlukannya untuk menjangkau gateway push browser:
  # proxyUrl: socks5://proxy.example.com:1080
```

Tanpa `push.privateKey`, anggota tidak dapat mendaftarkan perangkat di pengaturan notifikasi mereka. Setelah diaktifkan, browser seluler dan desktop yang mendukung pemasangan ke layar utama (PWA) juga akan menampilkan lencana jumlah item tertunda pada ikon aplikasi. Anggota dapat mengirim push uji dari **Account settings › Notifications** untuk memverifikasi konektivitas gateway.

> [!WARNING] Jaga kunci privat push Anda
> Mengubah `push.privateKey` akan membatalkan seluruh langganan perangkat yang sudah ada dan mengharuskan semua anggota mendaftar ulang. Simpan dan cadangkan kunci ini bersama `secrets.keys`, serta jangan pernah memasukkannya ke repositori.

## Bot grup dan kanal lainnya

Selain kanal bawaan dalam aplikasi (`type: in-app`) dan kanal email (`type: email`), `notification.channels` di `config.yml` mendukung webhook bot grup Feishu (`feishu-webhook`) dan DingTalk (`dingtalk-webhook`):

```yaml
notification:
  channels:
    inbox:
      type: in-app
    # Mengonfigurasi mailers tidak otomatis membuat kanal notifikasi email; deklarasikan secara eksplisit jika diperlukan:
    # system-email:
    #   type: email
    #   mailer: system
    # ops-feishu:
    #   type: feishu-webhook
    #   webhookUrl: https://open.feishu.cn/open-apis/bot/v2/hook/replace-with-token
    # ops-dingtalk:
    #   type: dingtalk-webhook
    #   webhookUrl: https://oapi.dingtalk.com/robot/send?access_token=replace-with-token
```

Peringatan kolaborasi bawaan Studio menggunakan pengingat dalam aplikasi, email, dan Web Push secara bawaan. Lihat [Referensi konfigurasi](../reference/config.md) untuk skema lengkap saat menghubungkan kanal kustom atau tambahan.
