---
title: Permintaan perangkat dan persetujuan
metaDescription: "Karyawan mengajukan permintaan perangkat, permintaan yang memerlukan persetujuan diteruskan ke manajer aset, lalu dukungan TI menyerahkan perangkat dan mencatatnya di daftar perangkat; alur kerja dan notifikasi menggunakan plugin alur kerja dan notifikasi bawaan Core."
deprecated: true
---

Bab ini mengerjakan langkah 2 dari [dokumen desain](https://github.com/nocobase/docs-examples-v3/blob/main/apps/itam-lite/docs/design.md): karyawan mengajukan permintaan perangkat; permintaan untuk laptop dan ponsel, serta permintaan dari pengguna yang sudah mencapai batas maksimum jumlah perangkat, diteruskan ke manajer aset untuk disetujui; kemudian dukungan TI menyerahkan perangkat tersebut, dan daftar perangkat mencatat penggunanya secara otomatis.

## 1. Ajukan permintaan

```prompt
Kerjakan langkah 2 dari docs/design.md: permintaan perangkat dan persetujuan. Kirim notifikasi ke pihak terkait di setiap langkah; administrator dapat mengatur kategori mana yang memerlukan persetujuan serta batas perangkat per orang.
Buat peran Employee, IT support, dan Asset manager sekarang; aturan siapa dapat melihat data mana akan dikerjakan di langkah 3.
```

Apa yang dibangun oleh agen:

| Bagian | Kapabilitas Core yang digunakan |
| --- | --- |
| Alur kerja permintaan: Draft → Pending approval / Ready to issue → Issued, ditambah Rejected dan Withdrawn | Alur kerja (`@nocobase/lifecycle`): status hanya berubah mengikuti transisi yang dideklarasikan, setiap langkah mencatat pelaku dan waktunya, dan halaman yang sudah usang tidak dapat menimpa keputusan orang lain |
| Aturan persetujuan: kategori yang memerlukan persetujuan dan batas perangkat per orang | Parameter alur kerja, diatur administrator di **System settings › Workflow management** dan dibaca saat permintaan diajukan |
| Pesan dalam aplikasi: perlu persetujuan, siap diserahkan, disetujui, ditolak, telah diserahkan | Plugin notifikasi dan pesan dalam aplikasi; dikirim sebagai aksi tindak lanjut alur kerja dan dicoba ulang secara otomatis bila gagal |
| Peran Employee, IT support, dan Asset manager | Plugin izin: setiap aksi menjadi izin bisnis terpisah |
| Halaman **Device requests**, entri **Inbox** di bilah samping, dan halaman **Workflow management** | Komponen diagram proses dan manajemen alur kerja yang disertakan bersama templat |

Untuk daftar kapabilitas, lihat [NocoBase Core](../core/using-plugins/overview.md); untuk paket yang menyediakan alur kerja, lihat [Indeks paket Core dan perkakas](../core/reference/packages.md); untuk notifikasi, lihat [Notifikasi](../core/using-plugins/notifications/notification.md). Jika Anda membutuhkan persetujuan bertingkat, tanda tangan bersama, atau delegasi, gunakan [Persetujuan](../manual/foundation/approvals/overview.md).

## 2. Siapkan tiga akun

```prompt
Buat tiga pengguna uji: Alice Wang sebagai karyawan, Ben Zhou sebagai dukungan TI, dan Cathy Liu sebagai manajer aset. Beri tahu saya nama pengguna dan kata sandi mereka.
```

Agen membuat ketiga akun berikut:

| Pengguna | Peran |
| --- | --- |
| Alice Wang | Karyawan |
| Ben Zhou | Dukungan TI |
| Cathy Liu | Manajer aset |

## 3. Jalankan alur kerja

Masuk sebagai masing-masing akun di peramban yang berbeda (atau jendela privat):

1. **Alice** membuka **Device requests › New request**, memilih laptop, menuliskan keperluannya, lalu mengirimkannya. Permintaan masuk ke status **Pending approval**. Alice kemudian mengajukan permintaan monitor, yang langsung menuju **Ready to issue**.

   ![Mengajukan permintaan perangkat](https://static-docs.nocobase.com/20261030-itam-lite-requests-new-request.webp)

2. **Cathy** membuka **Inbox**, mengklik pesan untuk membuka permintaan tersebut, lalu mengklik **Approve**.

   ![Manajer aset menerima pesan dalam aplikasi tentang permintaan yang memerlukan persetujuan](https://static-docs.nocobase.com/20261030-itam-lite-requests-inbox-approval.webp)

3. **Ben** membuka pesan "is ready to issue" di **Inbox**, mengklik **Issue**, lalu memilih laptop yang tersedia di stok.

   ![Dukungan TI memilih perangkat untuk diserahkan](https://static-docs.nocobase.com/20261030-itam-lite-requests-issue-device.webp)

4. Buka **Devices**: laptop tersebut kini berstatus **In use** dan ditugaskan kepada Alice. Alice menerima pesan dalam aplikasi "your device was issued".

## 4. Sesuaikan aturan persetujuan

Administrator membuka **System settings › Workflow management** lalu mengklik **Device requests**: diagram proses berada di sebelah kiri dan aturan persetujuan berada di sebelah kanan. Setelah desktop dicentang dan disimpan, permintaan desktop baru akan masuk ke Pending approval; permintaan yang sudah diajukan sebelumnya tidak terpengaruh.

![Definisi alur kerja dan aturan persetujuan](https://static-docs.nocobase.com/20261030-itam-lite-requests-workflow-definition.webp)

**Executions** menampilkan satu entri untuk setiap permintaan, memperlihatkan tiap langkah yang dilalui, siapa pelakunya, serta apakah setiap pesan dalam aplikasi berhasil terkirim.

![Catatan eksekusi dari satu permintaan](https://static-docs.nocobase.com/20261030-itam-lite-requests-workflow-execution.webp)

**Selesai jika**: setelah manajer aset menyetujui permintaan laptop dan dukungan TI menyerahkannya, perangkat pada daftar perangkat berstatus In use dan ditugaskan kepada pemohon; permintaan monitor langsung menuju Ready to issue; Cathy, Ben, dan Alice masing-masing menerima pesan dalam aplikasi yang sesuai; **Workflow management** menampilkan diagram proses, aturan persetujuan, dan daftar eksekusi.
