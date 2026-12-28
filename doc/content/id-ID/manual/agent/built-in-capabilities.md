---
title: Menggunakan kembali dan menyesuaikan kapabilitas bawaan
metaDescription: Pelajari cara agen coding menggunakan kembali kapabilitas bawaan NocoBase dari prompt bisnis biasa, cara mengecek ulang penggunaannya di System settings, serta cara mengaktifkan atau menyesuaikan fitur standar secara lokal.
---

Saat membangun aplikasi di atas NocoBase, Anda **tidak** perlu menghafal nama plugin atau menyebutkan tabel basis data, API, maupun modul internal di dalam prompt. Jelaskan saja kebutuhan bisnis dengan bahasa sehari-hari, dan agen coding Anda akan menggunakan kembali fondasi yang tersedia secara otomatis.

## Penggunaan kembali secara otomatis

NocoBase dilengkapi dengan konvensi proyek dan Skills bawaan. Jelaskan aturan bisnis seperti biasa, lalu agen coding Anda akan menghubungkannya ke modul fondasi yang tepat:

| Yang Anda minta | Kapabilitas bawaan yang digunakan | Hasil yang Anda peroleh di produksi |
| --- | --- | --- |
| Tenaga penjualan hanya melihat pesanan mereka sendiri; manajer melihat semua dan memberi persetujuan (sensitif) | [Peran & izin](../foundation/roles-and-permissions.md) | Izin muncul di System settings dan berlaku di seluruh UI, agen bisnis, dan CLI—dapat disesuaikan tanpa mengubah kode |
| Beri tahu tenaga penjualan saat pesanan disetujui, dengan opsi pengiriman email atau IM | [Notifikasi](../foundation/notifications.md) | Pemberitahuan masuk ke Inbox di bilah atas; admin dapat mengedit template, mengatur kanal, memeriksa log, dan mencoba ulang pengiriman |
| Unggah, pratinjau, dan periksa izin lampiran pada pesanan dan kontrak | [Penyimpanan berkas](../foundation/file-storage.md) | Beralih dari disk lokal ke S3 atau OSS di kemudian hari cukup lewat konfigurasi tanpa mengubah kode bisnis |
| Periksa pesanan yang jatuh tempo setiap pagi dan beri tahu penanggung jawabnya | [Tugas terjadwal](../foundation/schedules.md) | Admin dapat melihat jadwal, riwayat eksekusi, pemicu manual, percobaan ulang, dan tombol jeda di satu tempat |

## Pengecekan ulang penggunaan kapabilitas bawaan

Dalam pengembangan normal, agen coding menghubungkan fitur ke kapabilitas bawaan secara otomatis melalui Skills. Namun, **halusinasi model sesekali atau pergeseran konteks yang panjang** tetap bisa membuat agen melewatkan modul bawaan dan membuat pengganti sederhana sendiri. Pemeriksaan cepat di **System settings** saat uji penerimaan sudah cukup untuk menangkap hal ini tanpa perlu membaca kode:

| Area fitur | Penggunaan kapabilitas bawaan yang diharapkan | Tanda untuk dikembalikan ke agen |
| --- | --- | --- |
| **Izin & cakupan** | Halaman dan operasi muncul di bawah **Roles & permissions**, dan akun non-admin tetap dibatasi sesuai cakupannya | Hanya menyembunyikan tombol di frontend; tidak ada operasi bisnis yang sesuai di Roles |
| **Notifikasi** | Template muncul di bawah **Notifications › Notification templates** dan dikirim ke Inbox di bilah atas | Membuat tabel notifikasi kustom atau popup sendiri yang tidak muncul di pengaturan Notifications |
| **Lampiran** | Entri muncul di bawah **File storage › Features** lengkap dengan disk dan kebijakan akses | Menulis berkas langsung ke folder yang tidak terlacak di luar File storage |
| **Tugas terjadwal** | Pekerjaan muncul di bawah **Schedules** lengkap dengan aturan cron, riwayat eksekusi, dan tombol aktif/nonaktif | Menggunakan timer in-process yang tidak terlihat oleh administrator |

![Template notifikasi bisnis yang terdaftar otomatis di bawah System settings › Notifications › Notification templates](https://static-docs.nocobase.com/v3/manual/agent/verify-notifications-v2.webp)

![Tabel lampiran, disk penyimpanan, dan kebijakan akses yang terdaftar di bawah System settings › File storage › Features](https://static-docs.nocobase.com/v3/manual/agent/verify-file-storage-v2.webp)

Jika sebuah fitur tampak berjalan di permukaan tetapi tidak tercatat di System settings, kembalikan ke agen dengan bahasa yang jelas:

```prompt
Pengingat persetujuan pesanan belum terhubung ke pusat Notifications bawaan. Hapus implementasi pesan kustom tersebut dan gunakan notifikasi bawaan aplikasi agar admin dapat mengelola template dan kanal melalui System settings.
```

## Mengaktifkan kapabilitas opsional sesuai kebutuhan

Selain modul bawaan default, NocoBase menyediakan plugin opsional seperti Approvals, Knowledge Base, Template Printing, dan Audit Logs. Sebutkan saja kebutuhan bisnisnya kepada agen coding Anda agar plugin yang tepat diaktifkan; Anda dapat memeriksa plugin yang aktif maupun tersedia kapan saja di halaman [Plugin](../foundation/plugins.md).

## Kustomisasi lokal (Eject)

Kapabilitas bawaan langsung siap pakai tanpa membatasi kustomisasi. Saat halaman atau API standar perlu disesuaikan—misalnya menambahkan kolom ID Karyawan pada tabel Users—jangan pernah mengedit `node_modules`. Minta agen coding Anda untuk menyesuaikan bagian tersebut saja:

```prompt
Tambahkan kolom ID Karyawan pada daftar Users dan drawer edit dengan melakukan eject hanya pada UI manajemen Users, sehingga kapabilitas bawaan lainnya tetap dapat di-upgrade seperti biasa.
```

Agen hanya akan melakukan eject pada halaman atau rute API tersebut ke dalam repositori Anda agar dapat dikembangkan dengan leluasa, sementara bagian fondasi lainnya tetap mengikuti pembaruan NocoBase.

## Langkah selanjutnya

- Periksa status plugin yang aktif, prainstal, dan komersial: [Plugin](../foundation/plugins.md)
- Salin templat prompt untuk kebutuhan, verifikasi, dan upgrade: [Prompt umum](prompts.md)
- Referensi pengembang untuk kontrak `plugin eject` dan kompatibilitas upgrade: [Pengembangan › Kustomisasi kode sumber](../../develop/plugins/delivery/source-customization.md)
