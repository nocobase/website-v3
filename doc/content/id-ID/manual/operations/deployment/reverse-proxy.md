---
title: Konfigurasi reverse proxy dan HTTPS
metaDescription: "Konfigurasikan public origin, terminasi HTTPS Nginx, dan penerusan WebSocket untuk deployment produksi NocoBase 3, tangani proxy multi-hop, serta atasi error 403/426/404."
---

Untuk akses produksi publik maupun internal tim, tempatkan Nginx, Caddy, atau cloud load balancer di depan NocoBase 3 guna menangani perutean domain dan HTTPS. Konfigurasi ini berlaku untuk deployment [Docker](docker.md) maupun [PM2](pm2.md).

## URL akses dan tiga pengaturan yang harus selaras

Misalkan pengguna membuka `https://apps.example.com/main/` (sertakan port non-standar seperti `:8443` secara konsisten jika digunakan), dan Nginx lokal meneruskan permintaan ke port `13000`. Tiga pengaturan berikut harus selaras:

| Pengaturan | Contoh | Fungsi |
| --- | --- | --- |
| `app.publicOrigin` (`config.yml`) atau `APP_PUBLIC_ORIGIN` | `https://apps.example.com` | Skema, host, dan port non-bawaan yang diakses browser (hilangkan `:443` untuk HTTPS standar); digunakan untuk callback, redirect, dan pemeriksaan origin |
| `APP_BASE_PATH` | `/main` | Path mount aplikasi (bawaan `/main`); halaman, API, dan WebSocket berada di `/main/`, `/main/api/…`, dan `/main/ws` |
| Upstream proxy | `http://127.0.0.1:13000` | Alamat upstream yang dapat dijangkau proxy (gunakan nama layanan seperti `http://app:13000` bila berbagi jaringan Docker) |

- **Docker**: Atur `APP_PUBLIC_ORIGIN` dan `APP_BASE_PATH` di bawah `environment` pada `docker-compose.yml`, batasi `ports` ke `127.0.0.1:13000:13000` jika Nginx berjalan di host yang sama, lalu buat ulang container.
- **PM2**: Berikan `--origin https://apps.example.com --base-path /main --host 127.0.0.1 --port 13000` saat instalasi, atau perbarui `app.env` di direktori instalasi lalu restart PM2.

## Template HTTPS dan WebSocket untuk Nginx

Arahkan domain ke server, siapkan sertifikat TLS Anda, lalu tambahkan konfigurasi berikut ke berkas situs Nginx Anda (definisikan blok `map` sekali per konteks `http` jika digunakan bersama oleh beberapa situs):

```nginx
map $http_upgrade $connection_upgrade {
    default upgrade;
    ''      close;
}

server {
    listen 443 ssl;
    server_name apps.example.com;

    ssl_certificate     /etc/nginx/tls/apps.example.com.fullchain.pem;
    ssl_certificate_key /etc/nginx/tls/apps.example.com.key;

    # Samakan atau melebihi disk maxFileSizeMb (bawaan 20 MB) untuk unggahan berkas
    client_max_body_size 50m;

    location /main/ {
        proxy_pass http://127.0.0.1:13000;
        proxy_http_version 1.1;

        proxy_set_header Host $http_host;
        proxy_set_header X-Forwarded-Proto $scheme;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection $connection_upgrade;
        proxy_read_timeout 300s;
    }
}
```

Detail penting untuk menghindari kesalahan umum:

- **Jangan tambahkan `/` di akhir `proxy_pass`** (`http://127.0.0.1:13000`), agar backend tetap menerima `/main/api/…` dan `/main/ws`. Jika path mount diubah ke `/crm`, perbarui `APP_BASE_PATH` sekaligus `location /crm/`.
- **Pertahankan host, port, dan skema**: `$http_host` menjaga port non-bawaan dan `$scheme` meneruskan HTTPS, sehingga callback login dan pemeriksaan origin WebSocket cocok dengan browser.
- **Selaraskan batas ukuran unggahan**: Pastikan `client_max_body_size` sama dengan atau lebih besar dari pengaturan `maxFileSizeMb` di [Penyimpanan berkas](../../foundation/file-storage.md) agar unggahan berukuran besar tidak diblokir Nginx.

Uji konfigurasi lalu muat ulang Nginx:

```bash
nginx -t && nginx -s reload
```

## Proxy multi-hop dan load balancer

Saat cloud load balancer (ALB / SLB) atau Kubernetes Ingress melakukan terminasi HTTPS sebelum meneruskan trafik lewat HTTP ke Nginx di lapisan dalam:

- **Lapisan terluar (outer edge)**: Lakukan terminasi HTTPS, teruskan halaman, API, dan WebSocket berdasarkan awalan path, timpa `X-Forwarded-Proto` yang dikirim klien dengan skema sebenarnya, dan atur idle timeout lebih besar dari interval heartbeat.
- **Nginx bagian dalam**: Karena `$scheme` bernilai `http` di jaringan internal, teruskan header yang ditetapkan oleh proxy luar tepercaya (dan batasi akses port internal hanya untuk proxy tersebut):

```nginx
proxy_set_header X-Forwarded-Proto $http_x_forwarded_proto;
```

Pada penyiapan multi-aplikasi, teruskan pula path mount setiap aplikasi anak; lihat [Multi-aplikasi](../../platform/multi-app.md).

## Verifikasi dan pemecahan masalah

1. **Health check**: Uji baik `http://127.0.0.1:13000/main/api/healthz` secara lokal maupun `https://apps.example.com/main/api/healthz` dari luar; keduanya harus mengembalikan JSON dengan `"ok": true`.
2. **Login dan refresh**: Masuk melalui domain publik, muat ulang halaman, lalu pastikan di DevTools **Network** bahwa permintaan API tetap berada pada origin dan base path yang sama serta sesi tetap bertahan.
3. **Upgrade WebSocket**: Di **Network → WS**, pastikan `wss://apps.example.com/main/ws` berhasil dengan `101 Switching Protocols` (uji sinkronisasi langsung di dua tab, misalnya dengan menandai notifikasi kotak masuk sebagai sudah dibaca).

| Gejala | Cara mengatasi |
| --- | --- |
| WebSocket mengembalikan `403` (`WebSocket origin is not allowed`) | Periksa kesesuaian `X-Forwarded-Proto` dan `Host` terhadap `Origin` browser; gunakan `$http_host` untuk port non-443 dan `$http_x_forwarded_proto` pada proxy internal |
| WebSocket mengembalikan `426` | Pastikan `proxy_http_version 1.1` beserta header `Upgrade` dan `Connection` terpasang pada blok `location` yang sesuai (HTTP GET biasa ke `/main/ws` memang mengembalikan 426; periksa permintaan WS dari browser) |
| Diarahkan ke host internal atau sesi terputus saat refresh | Selaraskan `app.publicOrigin` / `APP_PUBLIC_ORIGIN` dan `APP_BASE_PATH` dengan URL browser, lalu pastikan HTTPS sesuai dengan flag cookie |
| Halaman termuat, tetapi API atau aset statis mengembalikan `404` | Periksa apakah proxy menghapus atau menggandakan `/main`—terutama tanda `/` tambahan di akhir `proxy_pass` |
| Unggahan berkas mengembalikan `413` | Naikkan `client_max_body_size` di setiap hop proxy bersamaan dengan `maxFileSizeMb` disk |
| WebSocket terputus secara berkala | Naikkan timeout baca/idle proxy (`proxy_read_timeout`) di seluruh hop |

## Dokumentasi terkait

- Ringkasan deployment: [Ringkasan deployment produksi](overview.md)
- Panduan deployment: [Deploy dengan Docker](docker.md) dan [Deploy dengan PM2 (app-installer)](pm2.md)
- Menyesuaikan `app.publicOrigin` dan pengecekan konfigurasi: [Konfigurasi aplikasi](../configuration.md)
- Menyesuaikan batas ukuran unggahan: [Penyimpanan berkas](../../foundation/file-storage.md)
