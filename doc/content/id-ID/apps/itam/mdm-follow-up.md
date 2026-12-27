---
title: "MDM difference follow-up"
description: "Setelah setiap sinkronisasi dari MDM, MDM difference follow-up mengubah selisih antara daftar aset dan MDM menjadi rencana penanganan agar dapat dikonfirmasi dan dijalankan oleh penanggung jawabnya."
---

Halaman [MDM review](device-sync.md#mdm-review) mencantumkan perangkat yang datanya berbeda antara daftar aset dan MDM, dan MDM difference follow-up menyusun langkah penanganan untuk Anda, perangkat demi perangkat. Perangkat yang penggunanya di MDM berbeda dengan daftar aset diarahkan ke penanggung jawab perangkat tersebut; data yang hanya ada di MDM dan belum masuk daftar aset, serta perangkat tanpa penanggung jawab, diarahkan ke IT Asset Manager. Setiap item dilengkapi alasannya, dan hal-hal yang masih meragukan diserahkan kepada manusia untuk diputuskan. Agen ini menggunakan skill `device-sync` serta mengikuti [panduan bisnis](agents.md#business-guidance). Model, skill, dan instruksinya diatur pada halamannya di **Agents**; lihat [Model, skill, dan instruksi](agents.md#models-skills-and-instructions).

**Waktu berjalan**: setelah setiap sinkronisasi penuh dari MDM (pemicu **After an MDM sync**, yang mencakup sinkronisasi malam pukul 01.30 dan saat Anda mengklik **Sync now**); untuk pengaturan sakelarnya, lihat [Pemicu otomatis](agents.md#automatic-triggers). Agen tidak berjalan jika sinkronisasi terhenti di tengah jalan. Anda juga dapat menjalankannya secara manual kapan saja: saat sebuah tab pada MDM review belum memiliki kartu tindak lanjut, klik **MDM difference follow-up** di samping deskripsi tab; jika kartu sudah ada, klik **Run again** pada kartu tersebut. Eksekusi yang Anda jalankan manual hanya memproses bagian Anda sendiri; jika Anda seorang IT Asset Manager, eksekusi ini juga memproses ulang bagian bersama untuk seluruh IT Asset Manager.

**Tempat hasilnya muncul**: ketiga tab MDM review (Mismatched, Only in MDM, Only on the register) diproses secara terpisah dan dibagi menurut penanggung jawabnya:

- **Your devices**: selisih pada perangkat yang Anda tangani.
- **For the asset managers**: data yang hanya ada di MDM serta perangkat tanpa penanggung jawab. Setiap IT Asset Manager menerima salinannya masing-masing.

![Rencana tindak lanjut pada halaman MDM review](https://static-docs.nocobase.com/v3/apps/itam/mdm-review-plan.webp)

Setiap rencana tampil sebagai satu item di [To decide](inbox.md#to-decide); buka item tersebut, maka tab MDM review yang sesuai akan terbuka di sampingnya. Di daftar MDM review, baris yang tercakup dalam rencana ditandai ikon ✨. Arahkan kursor ke ikon tersebut untuk melihat "Asset Steward suggests: …" beserta alasannya, dan tindakan yang disarankan akan muncul sebagai tombol pada baris itu.

Langkah dalam rencana yang dapat dijalankan secara langsung:

| Selisih | Langkah |
| --- | --- |
| Only in MDM | Daftarkan perangkat baru dan tugaskan ke pengguna di MDM dengan lokasi penyimpanan di kantor pengguna tersebut; tautkan ke perangkat yang sudah ada; kecualikan dari daftar aset |
| Pengguna berbeda | Transfer atau tugaskan perangkat ke pengguna di MDM |
| Status berbeda | Koreksi status perangkat, tidak pernah menjadi hilang (lost) |
| Only on the register | Tandai perangkat sebagai tidak perlu dikelola MDM |
| Selisih apa pun | Pertahankan data di daftar aset dan abaikan selisih ini |

Hal-hal yang perlu diperiksa terlebih dahulu, harus ditangani di MDM (seperti mendaftarkan perangkat ke platform), atau tidak dapat ditentukan lokasi penyimpanannya karena pengguna tidak memiliki lokasi kantor akan dicantumkan di bawah **For a person to handle**, masing-masing disertai alasannya.

**Menangani rencana**:

1. Periksa setiap langkah; klik **Show details** untuk melihat parameternya, dan hapus centang pada langkah yang tidak ingin Anda jalankan.
2. Klik **Carry out N steps**, maka langkah-langkah yang dicentang akan dijalankan atas nama Anda, sesuai izin Anda. Atau klik **Not now** untuk menyisihkan rencana tersebut.
3. Tangani sisa item secara manual sesuai penjelasan di **For a person to handle**.

Anda juga dapat melewati rencana dan langsung mengambil tindakan pada baris-baris di MDM review. Begitu suatu item hilang dari daftar, langkah yang sesuai di dalam rencana akan ditandai **Settled** dan tidak lagi dijalankan; saat semua item selesai ditangani, rencana menutup sendiri dengan status **All settled**. Langkah yang sebelumnya Anda hapus centangnya dapat dicentang kembali dan dijalankan dari kartu yang sama selama perangkatnya masih ada dalam daftar.

Rencana kedaluwarsa setelah satu hari, dan sinkronisasi berikutnya akan mengganti rencana yang belum ditangani dengan rencana baru. Sistem tidak mencatat selisih mana yang "sudah pernah dilihat": setiap eksekusi memproses seluruh selisih yang saat itu masih tercatat di MDM review. Selisih yang sudah dijalankan telah keluar dari daftar, sedangkan yang sempat disisihkan akan muncul kembali.

IT Asset Manager juga dapat melihat tindak lanjut milik penanggung jawab lain, yang terlipat di bawah **Other owners’ follow-ups**. Mereka hanya dapat melihatnya; setiap penanggung jawab menangani bagiannya sendiri.

MDM difference follow-up tidak pernah menandai perangkat sebagai hilang dan tidak pernah mengubah apa pun di platform MDM.
