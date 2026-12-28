---
title: Keamanan & izin
metaDescription: "Perkuat keamanan login konsol NocoBase Multi-tenant Platform dan kelola tata kelola tim penyedia dengan lima peran bawaan, isolasi cakupan tenant, dan log audit 180 hari."
minimumEdition: enterprise
---

Administrator sistem menerapkan kebijakan keamanan tingkat konsol di **System settings › Login & security**, serta mengelola peran tim penyedia dan jejak audit melalui **Accounts**, **Roles & permissions**, dan **Logs**.

## Kebijakan login dan keamanan

Buka **System settings › Login & security** untuk menerapkan kontrol keamanan tingkat organisasi pada konsol penyedia (perubahan langsung berlaku pada permintaan berikutnya):

![Multi-tenant Platform System settings › Login & security yang menampilkan status 2FA, aturan dan masa berlaku kata sandi, penguncian akun dan batas waktu sesi idle, serta daftar izin IP](https://static-docs.nocobase.com/v3/manual/platform/multi-tenant-security.webp)

- **Autentikasi dua faktor (TOTP)**: Anggota mengaktifkan 2FA di Personal settings; administrator dapat mereset perangkat yang hilang dari menu Accounts.
- **Aturan & masa berlaku kata sandi**: Wajibkan panjang minimum dan kombinasi jenis karakter (huruf besar, huruf kecil, angka, simbol). Mengatur **validity period (days)** memaksa pengguna memperbarui kata sandi yang kedaluwarsa sebelum melanjutkan pekerjaan (`0` menonaktifkan masa berlaku).
- **Penguncian akun & batas waktu idle**: Bawaannya mengunci akun selama **30 menit** setelah **5 kali gagal login berturut-turut** (mencakup login dengan nama pengguna maupun email; admin dapat membuka kunci lebih awal). Mengatur **idle timeout (hours)** akan mencabut sesi yang tidak aktif di seluruh tab peramban.
- **Daftar izin IP konsol**: Biarkan kosong untuk mengizinkan semua alamat, atau masukkan alamat IPv4/IPv6 maupun rentang CIDR yang dipisahkan koma (selalu sertakan alamat IP Anda saat ini).

## Akun dan peran tim

Kelola staf penyedia di menu **Accounts** (mendukung impor massal CSV dan tanggal kedaluwarsa akun sementara; menonaktifkan anggota yang sudah keluar langsung mencabut aksesnya ke platform dan semua tenant; **biarkan peran platform kosong** untuk akun admin tenant milik pelanggan), lalu tetapkan tanggung jawab di **Roles & permissions**.

Lima peran bawaan dirancang sesuai struktur tim penyedia pada umumnya dan dapat langsung ditetapkan atau diduplikasi:

| Peran bawaan | Penanggung jawab umum | Cakupan utama |
| --- | --- | --- |
| **Operations** | Customer success / operasional penjualan | Menyediakan tenant, menyesuaikan portal dan batas pengguna, memperpanjang lisensi, serta mengelola admin tenant |
| **Release** | Manajer produk / rilis | Mengunggah dan merilis versi aplikasi, mengelola bundel portal, serta menjalankan upgrade/rollback tenant |
| **SRE / Ops** | Engineer infrastruktur | Mengelola node deployment, peringatan, serta backup/pemulihan |
| **Support** | Dukungan pelanggan | Memeriksa tenant yang ditugaskan dan masuk ke sesi pemecahan masalah baca-saja yang teraudit |
| **Vendor support** | Dukungan eksternal sementara | Pemecahan masalah baca-saja berbatas waktu (kombinasikan dengan masa berlaku akun) |

- **Cakupan tenant operasional**: Di luar izin menu dan tindakan, setiap peran menentukan **tenant mana yang boleh dioperasikan**—**All tenants** (diperlukan untuk membuat tenant baru), **Specific applications** (hanya satu lini produk), atau **Specific tenants** (hanya akun yang ditugaskan kepada engineer dukungan). Gunakan **Permissions by user** untuk memverifikasi gabungan izin efektif setiap anggota.
- **Log audit 180 hari**: Menu **Logs** menyimpan riwayat login dan operasional selama 180 hari (penyediaan tenant, perpanjangan, perubahan lisensi, upgrade, dan sesi pemecahan masalah) lengkap dengan filter dan ekspor.

## Dokumentasi terkait

- Kembali ke ringkasan arsitektur multi-tenant dan peta panduan 7 langkah: [Multi-tenant](overview.md)
- Lakukan penelusuran hanya-baca beraudit dan kelola siklus hidup tenant: [Manajemen tenant](tenants.md)
- Kelola jadwal pencadangan, pemulihan, dan kebijakan peringatan terkelompok: [Cadangan & peringatan](backups-and-alerts.md)
