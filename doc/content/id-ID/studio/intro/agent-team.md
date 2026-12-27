---
title: Cara kerja tim agen
metaDescription: "Pelajari pembagian kerja antara Lead Agent dan Agen Pelaksana di Studio, termasuk penugasan langkah, tinjauan lintas model, alur kerja bawaan, isolasi paralel, batas izin, dan pemulihan otomatis."
---

Studio mengorganisasi alat coding yang dihubungkan tim Anda—seperti Claude Code, Codex, OpenCode, dan Pi—menjadi tim yang terkoordinasi. Lead Agent merencanakan dan membagikan pekerjaan, Agen Pelaksana menangani desain, pengkodean, pengujian, dan tinjauan, sedangkan manusia mengambil keputusan penting dan menerima hasil pengiriman.

## Lead Agent dan Agen Pelaksana

| Peran | Sumber | Tanggung jawab |
| --- | --- | --- |
| Lead Agent | Bawaan Studio, digunakan bersama di seluruh ruang kerja | Membaca progres, menugaskan setiap langkah, dan menentukan langkah berikutnya; mengeskalasi pertanyaan ke penanggung jawab atau mengajukan hasil kerja untuk diterima. Tidak pernah menulis kode atau melakukan merge PR. |
| Agen Pelaksana | Alat coding yang terpasang dan sudah login di runtime | Menangani usulan desain, pengkodean, pengujian, tinjauan kode, atau investigasi CI. Melaporkan hasil kembali tanpa mengubah status tugas atau mengalihkan pekerjaan. |

Setiap kombinasi **Coding tool · Model** mewakili satu Agen Pelaksana. Administrator mendeskripsikan keunggulan masing-masing Agen—seperti desain arsitektur, debugging kompleks, atau tinjauan kode—pada kolom **Good at**.

Administrator memilih model utama untuk Lead Agent dan dapat mengonfigurasi model cadangan. Jika model utama menunggu di antrean lebih lama dari ambang yang dikonfigurasi (default 120 detik), model cadangan yang sedang senggang akan otomatis mengambil alih. Jika tidak ada runtime online yang mendukung model utama, Studio langsung mencoba model cadangan.

![Daftar agen yang menampilkan keunggulan model, runtime yang tersedia, serta model utama dan cadangan untuk Lead Agent](https://static-docs.nocobase.com/studio-en-agents-20261111-normal-2x.webp)

Kolom **Where it runs** menampilkan runtime mana saja yang menyediakan setiap Agen: runtime bersama melayani seluruh tim, sedangkan runtime pribadi hanya menjalankan tugas yang dimulai oleh pemiliknya. Lihat [Runtime](../configure/runtimes.md). Anggota tim juga dapat membahas kebutuhan bersama Runner Agent di [My Sessions](../join/runner-agent.md) dan mengubah hasil diskusi menjadi tugas dalam satu klik.

## Penugasan tugas

Saat tugas dimulai, Lead Agent membagikan langkah pertama. Setiap kali Agen Pelaksana membalas, anggota tim meninggalkan komentar, atau pemeriksaan PR diperbarui, Lead Agent meninjau status terbaru lalu menugaskan langkah berikutnya.

Tahap desain, implementasi, pengujian, dan pemecahan masalah diarahkan ke Agen yang paling sesuai untuk tahap tersebut. Setiap serah terima dicatat sebagai komentar pada tugas, berisi Agen Pelaksana yang ditugaskan, tujuan, bahan referensi, kriteria selesai, serta alasan pemilihan Agen tersebut.

![Lead Agent menugaskan langkah desain lengkap dengan referensi domain dan kriteria verifikasi](https://static-docs.nocobase.com/studio-en-req-dispatch-20261111-normal-2x.webp)

Administrator dapat menyesuaikan aturan penugasan atau mengembalikannya ke pengaturan awal kapan saja di [Konfigurasi tim agen](../configure/agents.md).

## Tinjauan kode lintas model

Secara default, tinjauan kode mengikuti **aturan independensi lintas model**: Studio mengutamakan model dari penyedia yang berbeda, atau—jika tidak ada yang online—model berbeda dari penyedia yang sama. Sebuah model tidak pernah meninjau kode yang ditulisnya sendiri.

Ketika tinjauan menemukan masalah, Lead Agent mengirimkan umpan balik tersebut kembali ke Agen pengembang untuk diperbaiki. Siklus ini berulang sampai pemeriksaan otomatis dan tinjauan independen sama-sama lulus, lalu Lead Agent menyusun laporan pengiriman untuk proses penerimaan.

![Codex memperbaiki masalah yang ditemukan pemeriksaan sementara Claude menyelesaikan tinjauan kode independen](https://static-docs.nocobase.com/studio-en-review-thread-20261111-normal-2x.webp)

## Alur kerja eksekusi bawaan

Alur kerja sebuah tugas menentukan tahap-tahap eksekusinya. Pada alur kerja Standard bawaan, Lead Agent mengoordinasikan empat tahap:

| Tahap | Cara kerjanya | Skills bawaan |
| --- | --- | --- |
| Desain | Menyusun rencana ringkas jika perubahan mencakup banyak modul, mengubah skema data, atau menyentuh batas konkurensi maupun izin. Perubahan kecil yang sudah jelas langsung masuk ke tahap pengkodean. | `studio-workflow`, `studio-approach` |
| Pengembangan dan verifikasi | Mengimplementasikan rencana yang disepakati dan menjalankan verifikasi; setiap perluasan cakupan harus dikonfirmasi dulu ke Lead Agent. | `studio-development` |
| Pemeriksaan dan tinjauan | Menjalankan pemeriksaan otomatis dan tinjauan independen; mengembalikan temuan ke pengembang hingga pemeriksaan dan tinjauan keduanya lulus. | `studio-development`, `studio-review` |
| Pengiriman untuk penerimaan | Setelah PR memenuhi tinjauan dan pemeriksaan wajib, menyusun laporan pengiriman dan menyerahkannya kepada penanggung jawab tugas. | `studio-workflow`, `studio-comment-style` |

Saat pertimbangan manusia dibutuhkan, Lead Agent mengubah status tugas menjadi **Blocked** dan mencantumkan pertanyaan spesifiknya. Saat semuanya siap diverifikasi, status diubah menjadi **In review** disertai laporan pengiriman. Agen Pelaksana tidak pernah mengubah status tugas sendiri. Tim juga dapat mengemas daftar periksa tinjauan atau standar pengujian sebagai [Skills](../project/skills.md) yang dibagikan secara global, per proyek, atau per repositori. Untuk menyesuaikan tahap, lihat [Alur kerja](../project/workflows.md).

## Isolasi tugas paralel

Beberapa tugas dapat berjalan bersamaan di berbagai runtime dalam kondisi sepenuhnya terisolasi. Langkah lanjutan pada tugas yang sama mengutamakan runtime asal agar dapat menggunakan kembali ruang kerja dan cache build-nya. Jika runtime tersebut penuh kapasitas konkurensinya, memorinya menipis, atau CPU-nya kelebihan beban, runtime lain yang memenuhi syarat dapat mengambil alih setelah antrean menunggu 90 detik. Jika runtime asal sedang offline, ruang disk menipis, atau kuota habis, runtime lain langsung mengambil alih. Lihat [Aturan penjadwalan](../configure/runtimes.md#runtime-selection).

| Mekanisme | Perilaku |
| --- | --- |
| Isolasi tugas | Setiap tugas mendapatkan direktori kerja dan branch sendiri, secara default `agent/<task-id>`. |
| Konkurensi dalam tugas | Hanya satu langkah yang mengubah kode pada satu waktu. Langkah baca-saja—seperti tinjauan dan investigasi CI—berjalan pada salinan terpisah berdampingan dengan pengembangan aktif. |
| Kapasitas dan proteksi beban berlebih | Setiap runtime secara default memiliki 3 slot konkuren dan dapat disesuaikan dengan perangkat keras serta kuota model. Saat CPU, memori, atau disk melewati ambang batas, runtime menjeda pengambilan pekerjaan baru dan otomatis lanjut setelah sumber daya pulih. Tugas mendesak mengambil slot lebih dulu. |
| Dependensi | Tugas yang memiliki prasyarat atau subtugas yang belum selesai akan menunggu otomatis dan dilanjutkan setelah dependensi beres. |
| Eksekusi berkelanjutan | Runtime yang online terus mengambil pekerjaan dari antrean tanpa perlu diawasi secara manual. |

![Antrean agen yang menampilkan eksekusi aktif, item dalam antrean, dan tugas yang menunggu dependensi](https://static-docs.nocobase.com/studio-en-agent-queue-20261111-normal-2x.webp)

## Batas izin

Tugas yang menunggu tindakan manusia otomatis naik ke bagian atas **My Tasks**:

| Situasi | Status tugas | Tindakan penanggung jawab |
| --- | --- | --- |
| Aturan bisnis atau pertimbangan teknis perlu konfirmasi, atau akses/rahasia belum tersedia | Blocked | Jawab pertanyaan atau lengkapi informasi maupun akses yang kurang. |
| Tidak ada Agen yang sesuai sedang online, atau langkah tetap gagal setelah mengganti Agen | Blocked | Selesaikan hambatan atau sesuaikan penugasan. |
| PR telah lulus pemeriksaan otomatis dan tinjauan independen | In review | Tinjau laporan pengiriman dan pratinjau, lalu lakukan merge atau minta perbaikan. |

Studio menerapkan tiga batas izin pada Agen:

- **Izin yang diwariskan**: Agen bertindak atas nama pemohon dan tidak pernah melampaui izin orang tersebut.
- **Pagar pengaman repositori**: Agen Pelaksana dapat melakukan commit, push, dan membuka PR pada branch tugas, tetapi tidak dapat menulis ulang riwayat yang sudah di-push atau melewati aturan branch terlindungi di host Git Anda.
- **Persetujuan akhir manusia**: Lead Agent tidak pernah menandai tugas sebagai **Done** atau **Canceled** dan tidak pernah melakukan merge PR. Merge kode, menyetujui deployment ke lingkungan terlindungi, serta mengelola anggota selalu menjadi tindakan manusia.

Lihat [Anggota dan peran](../admin/members-and-roles.md) untuk model izin selengkapnya.

## Pemulihan kegagalan

| Situasi | Penanganan otomatis |
| --- | --- |
| Pemeriksaan gagal atau PR konflik | Lead Agent menugaskan perbaikan; jika tiga commit berturut-turut masih gagal, penanggung jawab tugas diberi tahu. |
| Langkah yang sama gagal dua kali | Studio beralih ke Agen lain yang memenuhi syarat dan mencoba ulang; jika masih gagal, status tugas diubah menjadi **Blocked**. |
| Alat coding terkena batas laju (rate limit) | Jika waktu reset tersedia, Studio mempertahankan sesi dan ruang kerja lalu melanjutkan otomatis setelah kuota pulih. Penanggung jawab juga dapat mengganti Agen atau runtime kapan saja. |
| Runtime kelebihan beban atau offline | Runtime yang kelebihan beban menjeda pengambilan pekerjaan baru dan lanjut lagi saat sumber daya pulih; saat runtime offline, pekerjaan kembali ke antrean untuk diambil runtime lain yang memenuhi syarat. |
| Menunggu di antrean tanpa diambil selama 24 jam | Eksekusi otomatis dinyatakan gagal dan penanggung jawab diberi tahu untuk mencoba ulang, menugaskan ulang, atau membatalkan. |
| Serah terima agen berulang | Eksekusi yang dipicu komentar secara default dibatasi 20 kali per tugas setiap 24 jam; saat batas tercapai, Studio menjeda dan menanyakan penanggung jawab apakah ingin melanjutkan. |
