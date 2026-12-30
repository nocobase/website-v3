---
title: Apa itu Studio
metaDescription: "NocoBase Studio adalah platform tata kelola pengembangan AI untuk tim yang mengoordinasikan agen coding seperti Claude Code, Codex, dan OpenCode di seluruh tahap desain, pengkodean, pengujian, tinjauan, hingga rilis."
---

NocoBase Studio adalah platform tata kelola pengembangan AI untuk tim. Studio menyatukan agen coding, manajemen proyek, tinjauan kode, pengujian kualitas, dan pengiriman rilis ke dalam satu alur kerja bersama agar tim produk dan rekayasa dapat membangun serta memelihara aplikasi bisnis dengan standar yang konsisten.

![Studio mengoordinasikan Agen di berbagai aplikasi saat permintaan dan umpan balik baru masuk ke alur kerja tugas](https://static-docs.nocobase.com/studio-en-architecture-20261119-61e212f336.svg)

## Kapabilitas inti

Agen coding lokal memang mempercepat pekerjaan individu, tetapi saat tim memelihara beberapa aplikasi dalam jangka panjang, sesi yang terisolasi memicu kebutuhan yang kabur, serah terima berulang, standar yang melenceng, dan konteks yang hilang. Studio mengubah pengkodean AI individual menjadi pengiriman tim yang terstruktur melalui empat kapabilitas:

- **Pengiriman multi-agen**: Hubungkan alat coding seperti Claude Code, Codex, OpenCode, dan Pi bersama model dari berbagai penyedia. Lead Agent membagi tahap desain, implementasi, pengujian, dan tinjauan independen lintas model sesuai keunggulan masing-masing.
- **Visibilitas menyeluruh**: Anggota tim mengajukan permintaan dari **My Sessions** atau daftar tugas. Diskusi, serah terima antaragen, log eksekusi, pemeriksaan PR, pratinjau aplikasi, dan laporan pengiriman semuanya tersimpan rapi dalam satu tugas yang sama.
- **Manajemen kualitas berkelanjutan**: Jalankan pengujian langsung secara otomatis pada skenario bisnis inti di enam dimensi—fungsionalitas, izin, keamanan, performa, kualitas kode, dan pengalaman pengguna—serta catat temuan secara otomatis sebagai tugas tindak lanjut.
- **Standar bersama dan wawasan pengiriman**: Dokumentasikan praktik rekayasa dan tinjauan di **Skills**, simpan aturan domain di **Knowledge Base** dan **Project Memory**, serta pantau produktivitas dan biaya model melalui analitik efisiensi dan penggunaan.

<figure class="map concept-map" aria-label="Proyek mengelola tugas dan repositori; Agen dan runtime menjalankan pekerjaan; Skills, Knowledge Base, dan Project Memory menyediakan konteks bersama">
<div class="row"><div class="box brand"><b>Proyek</b><span>Mengelola tugas, repositori, dan sumber daya tim</span></div></div>
<div class="down">Tugas dan repositori berada dalam proyek yang sama</div>
<div class="row c2"><div class="box human"><b>Tugas</b><span>Kebutuhan, penanggung jawab, progres, dan hasil pengiriman</span></div><div class="box"><b>Repositori</b><span>Kode, PR, dan rilis</span></div></div>
<div class="down">Tim agen mengeksekusi tugas dan mengirimkan perubahan kode</div>
<div class="row c2"><div class="box agent"><b>Agen</b><span>Lead Agent menugaskan; Agen Pelaksana menyelesaikan langkah kerja</span></div><div class="box agent"><b>Runtime</b><span>Menyediakan alat coding, model, dan komputasi</span></div></div>
<div class="row"><div class="box knowledge"><b>Skills · Knowledge Base · Project Memory</b><span>Menyediakan standar, dokumen domain, dan konteks proyek</span></div></div>
</figure>

## Pembagian kerja antara manusia dan Agen

Di Studio, manusia menentukan arah produk, mengonfirmasi aturan penting, menerima hasil pengiriman, dan memutuskan waktu rilis. Tim agen menangani usulan desain, pengkodean, verifikasi otomatis, perbaikan bug, serta tinjauan kode independen.

::figure roles | Manusia memegang keputusan dan penerimaan; Lead Agent mengoordinasikan Agen Pelaksana untuk menyelesaikan tugas

Setiap kali ada aturan bisnis atau pertimbangan teknis yang memerlukan keputusan manusia, Lead Agent menjeda langkah tersebut dan langsung bertanya kepada penanggung jawab. Setelah pemeriksaan otomatis dan tinjauan independen lulus, Lead Agent menyusun laporan pengiriman untuk proses penerimaan. Lihat [Cara sebuah permintaan diselesaikan](intro/how-a-request-gets-done.md) untuk panduan lengkapnya.

## Hubungan dengan NocoBase

Studio mengorkestrasi tim agen yang membangun dan mengirimkan aplikasi, sementara aplikasi itu sendiri berjalan di atas [NocoBase](../manual/index.md). NocoBase menyediakan fondasi aplikasi bersama—pengguna, izin, struktur organisasi, persetujuan, dan penyimpanan berkas—sehingga Agen dapat berfokus pada logika bisnis dan UI Anda.

<figure class="map studio-architecture" aria-label="Tim Anda menggunakan Studio untuk mengoordinasikan Agen dalam membangun aplikasi bisnis di atas NocoBase">
<div class="row"><div class="box team"><b>Tim Anda</b><span>Ajukan permintaan · Konfirmasi aturan · Terima &amp; rilis</span></div></div>
<div class="down">Kelola tugas melalui Studio</div>
<div class="delivery"><div class="delivery-title"><b>NocoBase Studio</b><span>Kelola pengembangan &amp; pengiriman</span></div><div class="row c2"><div class="box"><b>Lead Agent</b><span>Bagi langkah · Pantau hasil · Eskalasi keputusan</span></div><div class="box"><b>Agen Pelaksana</b><span>Desain · Kembangkan · Uji · Tinjau</span></div></div><div class="delivery-tools">Proyek &amp; tugas · Git &amp; CI/CD · Skills &amp; Project Memory</div></div>
<div class="down">Bangun, verifikasi, dan rilis</div>
<div class="application"><div class="app-title"><b>Aplikasi bisnis Anda</b><span>Fitur domain &amp; UI</span></div><div class="core-base"><b>NocoBase</b><span>Data · Izin · Persetujuan · Berkas</span></div></div>
</figure>

## Edisi

Baik Studio maupun aplikasi yang dibangunnya dapat dijalankan secara self-hosted pada infrastruktur Anda sendiri. Organisasi Anda memegang kendali penuh atas kode, kredensial, dan data, serta bebas menggunakan alat coding dan model apa pun yang didukung.

| Edisi | Paling cocok untuk |
| --- | --- |
| Community Edition (CE) | Gratis digunakan. Mencakup alur kerja Standard dan Lightweight serta pengiriman tim inti, dengan penanggung jawab tugas bertindak sebagai penerima hasil pengiriman. |
| Professional | Menambahkan [kolaborasi multi-peran](use/multi-role-workflow.md) dan alur kerja kustom, sehingga pemohon dan penanggung jawab tugas dapat dipisahkan. |
| Enterprise (EE) | Mencakup seluruh fitur Professional ditambah [manajemen kualitas](quality/overview.md) berkelanjutan: pengelolaan skenario inti, pengujian langsung enam dimensi, dan pemantauan tren kualitas. |

## Langkah selanjutnya

- [Uji coba lokal cepat](setup/quick-try.md): Jalankan lingkungan lokal Studio Community Edition di laptop Anda dalam hitungan menit.
- [Deployment produksi](setup/install.md): Deploy Studio di server Anda sendiri dan siapkan operasional agen lokal.
- [Cara sebuah permintaan diselesaikan](intro/how-a-request-gets-done.md): Ikuti contoh alur lengkap dari permintaan hingga rilis.
- [My Sessions](join/runner-agent.md): Diskusikan kebutuhan bersama Runner Agent di browser dan ubah menjadi tugas dalam satu klik.
