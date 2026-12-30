---
title: "Tentang NocoITAM"
description: "NocoITAM adalah sistem manajemen aset TI open source yang dibangun di atas NocoBase 3. Sistem ini mengelola perangkat, stok, dan lisensi software mulai dari pembelian hingga penghapusan, serta dilengkapi Agen yang membantu tim TI meninjau pembelian, menyelesaikan selisih MDM, dan menyiapkan perangkat untuk karyawan baru."
---

<figure class="crm-banner itam-banner">
<div class="cb-text">
<img src="https://static-docs.nocobase.com/v3/apps/itam/nocoitam-logo.svg" alt="NocoITAM" width="152" height="22">
<p><span>Agen yang urus.</span> <span>Aset TI <b>tetap rapi</b>.</span></p>
</div>
<img class="cb-art" src="https://static-docs.nocobase.com/v3/apps/itam/nocoitam-banner.svg" alt="" width="640" height="340">
</figure>

NocoITAM adalah **sistem manajemen aset TI open source** yang dibangun di atas NocoBase 3. Sistem ini menyimpan perangkat, aksesori, barang habis pakai, komponen, dan lisensi software dalam satu daftar aset yang mencakup pembelian, penerimaan barang, penugasan, peminjaman, perbaikan, stock opname, hingga penghapusan, dengan riwayat lengkap yang tersimpan pada setiap data.

## Pembagian kerja antara Agen dan tim Anda

| Agen | Tim Anda |
| --- | --- |
| Saat PO atau permintaan penghapusan diajukan untuk persetujuan, memeriksa apakah stok atau perangkat tak terpakai bisa menutupinya, membandingkan harga sebelumnya dan permintaan serupa, lalu memberikan rekomendasi beserta draf komentar | Menyetujui atau menolak |
| Setelah sinkronisasi malam dari Intune dan Jamf, mengubah perangkat yang datanya berbeda dengan daftar aset menjadi rencana tindak lanjut, lalu mengirimkannya ke penanggung jawab perangkat atau pengelola aset | Mencentang langkah yang akan dijalankan, atau mengesampingkan rencana |
| Merapikan permintaan pembelian, penawaran harga, dan surat jalan yang ditempel atau diunggah menjadi PO atau formulir penerimaan barang | Memeriksa, lalu menyimpan atau menerima barang |
| Memilih perangkat dari stok untuk karyawan baru beserta alasannya | Memesan, menugaskan, atau memilih perangkat lain |
| Mendiagnosis permintaan perbaikan dan penghapusan, menimbang antara perbaikan atau penggantian berdasarkan penawaran vendor, serta membaca laporan perbaikan dan sertifikat daur ulang | Memutuskan apakah perbaikan dilanjutkan atau dihapus, lalu menjalankan penghapusan |
| Melengkapi spesifikasi dan detail dukungan dari web saat Anda membuat model perangkat atau produk software | Memeriksa dan menyimpan |
| Menjawab pertanyaan dan mengusulkan perubahan dalam percakapan | Mengonfirmasi rencana pada kartunya |

Saran dari Agen latar belakang menunggu Anda di [To decide](inbox.md#to-decide) dan pada data yang bersangkutan, dan tidak ada yang berubah sebelum ada keputusan dari tim Anda. Pengetahuan Agen mengenai perusahaan Anda berasal dari [panduan bisnis](agents.md#business-guidance) yang ditulis oleh administrator Anda.

## Cakupan NocoITAM

- **Daftar aset**: [perangkat](devices.md) yang dikelola satu per satu; [aksesori, barang habis pakai, dan komponen](stock.md) yang dikelola berdasarkan jumlah; serta [software dan lisensi](entitlements.md), mencakup lisensi permanen dan langganan.
- **Operasional**: [pembelian](purchases.md) dengan persetujuan, [perbaikan](repairs.md), [stock opname](audits.md), dan [penghapusan](disposals.md).
- **Karyawan**: aset yang tercatat atas nama setiap karyawan, penyiapan perlengkapan untuk karyawan baru, dan penarikan kembali aset dari karyawan yang keluar; lihat [Karyawan, karyawan masuk & keluar](people.md).
- **Meja kerja dan laporan**: risiko yang perlu perhatian, daftar tugas tim, dan sepuluh laporan; lihat [Meja kerja dan laporan](workbench-and-reports.md).
- **Data referensi**: kategori, model, produk software, produsen, vendor, lokasi, departemen, dan karyawan; lihat [Data referensi](master-data.md).
- **AI dan Agen**: [Agen](agents.md), [berbincang dengan Asset Steward](assistant.md), serta [Approval assistant](approval-review.md), [tindak lanjut selisih MDM](mdm-follow-up.md), dan [saran onboarding](onboarding-suggestions.md) yang bekerja di latar belakang, ditambah [AI organise](form-capture.md) yang membaca dokumen langsung ke dalam formulir.
- **Platform manajemen perangkat**: hubungkan Microsoft Intune dan Jamf Pro, lalu cocokkan perangkatnya dengan daftar aset berdasarkan nomor seri; lihat [Menghubungkan Intune dan Jamf](device-sync.md).
- **Administrasi**: [peran dan izin akses](roles-and-permissions.md), [pengaturan bisnis](settings.md), [impor dan ekspor](import-and-export.md), dan [data demo](demo-data.md).

Tekan ⌘K (Ctrl+K di Windows) di halaman mana saja untuk mencari seluruh data.

NocoITAM berjalan di server Anda sendiri dan menggunakan model AI pilihan Anda. Karena merupakan aplikasi NocoBase, Anda dapat memodifikasinya seperti aplikasi NocoBase lainnya, baik melalui [Studio](../../studio/index.md) maupun dengan agen coding; lihat [Ringkasan pengembangan](development.md).

## Coba secara online

[Demo online](https://solutions.nocobase.com/itam/) menjalankan NocoITAM dengan data demo. Anda akan masuk secara otomatis, datanya bersifat baca-saja, dan sistem akan direset setiap hari.

Untuk men-deploy NocoITAM Anda sendiri, lihat [Mulai cepat](get-started.md).
