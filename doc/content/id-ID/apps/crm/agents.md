---
title: "Mengelola agen"
description: "Sales Expert dan enam agen latar belakang NocoCRM: kapan mereka berjalan, cara menangani sarannya, serta cara administrator mengatur model, skill, instruksi, dan panduan bisnis."
---

NocoCRM memiliki satu agen yang dapat Anda ajak berdiskusi, yaitu [Sales Expert](assistant.md), serta enam agen yang bekerja di latar belakang. Setiap agen latar belakang menangani satu jenis pekerjaan dan menyajikan hasilnya sebagai saran agar diputuskan oleh tim Anda.

Buka **AI › Agents** di menu. Sales Expert berada di bawah **Ask**, sedangkan enam agen kerja berada di bawah **Works in the background**. Setiap agen memiliki kartu yang menampilkan status aktifnya, jumlah eksekusi yang sedang berjalan, jumlah eksekusi dan tingkat penerimaan selama 30 hari terakhir, serta waktu eksekusi terakhirnya. Form capture hanya bekerja saat Anda membuat rekaman, sehingga kartunya tidak menampilkan angka-angka tersebut.

![Halaman Agents dengan kartu untuk Sales Expert dan setiap agen kerja](https://static-docs.nocobase.com/v3/apps/crm/agent-work.webp)

| Agen | Tugasnya |
| --- | --- |
| [Lead follow-up](lead-follow-up.md) | Meninjau prospek dan menyarankan langkah selanjutnya, mencari informasi perusahaan prospek di web bila diperlukan, serta mengusulkan cara menggabungkan prospek duplikat. |
| [Opportunity follow-up](opportunity-follow-up.md) | Meninjau peluang dan menyarankan langkah selanjutnya, mencari informasi perusahaan peluang di web bila diperlukan, serta memeriksa ketentuan dan menyarankan persetujuan yang perlu diajukan. |
| [Approval review](approval-review.md) | Menganalisis permintaan persetujuan untuk pemberi persetujuan, lengkap dengan rekomendasi dan draf komentar keputusan. |
| [Task preparation](task-preparation.md) | Mempersiapkan penanggung jawab pada pagi hari sebelum tugas berlangsung, serta merapikan hasil tugas setelah Anda menyelesaikannya. |
| [Company signals](company-signals.md) | Memeriksa web setiap hari untuk mencari berita tentang perusahaan pelanggan, mencatatnya di halaman perusahaan, dan memberi tahu orang-orang yang terkait. |
| [Form capture](form-capture.md) | Mengubah teks yang ditempel menjadi formulir prospek atau peluang baru, serta melengkapi formulir perusahaan baru dari web hanya dengan namanya. |

<span id="automatic-triggers"></span>
## Pemicu otomatis

Halaman setiap agen mencantumkan pemicunya di bawah **Runs automatically**, masing-masing dilengkapi sakelar sendiri. Sakelar di sebelah kanan judul halaman mengendalikan seluruh agen, dan Anda juga dapat menyalakan atau mematikannya langsung dari kartunya. Jika semua pemicu dimatikan, kartu akan menampilkan **Manual only**. Secara default, hanya administrator yang dapat mengubah sakelar tersebut.

Semua pemicu aktif secara default kecuali **The daily check**. Pemeriksaan harian ini berjalan sekali setiap pagi dan nonaktif secara default; hal-hal yang diperiksanya tercantum di halaman masing-masing agen. Form capture tidak memiliki pemicu dan diaktifkan per formulir; lihat [Form capture](form-capture.md#when-to-use-it).

Apa pun pengaturan sakelarnya, Anda dapat menjalankan agen secara manual kapan saja: pada suatu rekaman, klik tombol bernama **Run** diikuti nama agennya, misalnya **Run Lead follow-up**. Untuk Company signals, klik **Check now** di bawah nama perusahaan.

<span id="handle-suggestions"></span>
## Menangani saran

Saran muncul sebagai kartu di linimasa rekaman dan menunggu di halaman [To decide](inbox.md) milik penanggung jawabnya.

- Tombol terima menjelaskan tindakan yang akan dilakukan, seperti **Accept and plan the contact** atau **Accept and advance**. **Accept all** terlebih dahulu mencantumkan setiap tindakan yang akan dijalankan. Sebelum menerima, Anda dapat mengubah nama, waktu, penanggung jawab, dan deskripsi tugas yang direncanakan.
- **Ignore** mengabaikan saran tersebut.
- Tulis perubahan yang Anda inginkan di **Tell AI what to change**, dan agen akan menyusun ulang kartu sesuai permintaan Anda.
- **Discuss** membuka [Sales Expert](assistant.md) dengan rekaman dan kartu ini sudah terlampir. Tindakan ini tidak mengubah data apa pun.

Perubahan yang Anda terima akan dicatat pada rekaman sebagai usulan AI yang telah Anda konfirmasi. Kartu yang belum ditangani akan digantikan oleh saran yang lebih baru.

<span id="models-skills-and-instructions"></span>
## Model, skill, dan instruksi

Secara default, administrator mengubah pengaturan ini di bawah **Settings** pada halaman agen:

- **Model**: agen menggunakan model yang dipilih di sini. Jika tidak ada yang dipilih, agen akan menggunakan model pertama di layanan model. Pada halaman Sales Expert, Anda memilih model mana saja yang dapat digunakan dalam percakapan dan model mana yang dipakai secara default untuk percakapan baru; lihat [Memilih model percakapan](assistant.md#choose-the-conversation-models).
- **Skills**: skill yang diikuti pada setiap eksekusi. Anda dapat memilih beberapa skill dari pustaka skill. Skill bawaan agen dipilih secara default; jika tidak ada yang dipilih, agen bekerja hanya berdasarkan instruksinya.
- **Instructions**: panduan utama yang diikuti agen pada setiap eksekusi. Instruksi yang sudah diubah dapat dikembalikan dengan **Restore the default**.

Pengguna lain dapat melihat model dan skill yang digunakan agen, tetapi tidak dapat melihat instruksinya dan tidak dapat mengubahnya.

Model harus merespons dalam waktu 8 menit, jika tidak, eksekusi dianggap gagal. Model yang membutuhkan waktu penalaran lama cenderung mengalami batas waktu (timeout). Jika hal ini sering terjadi, beralihlah ke model yang lebih cepat.

<span id="web-search"></span>
### Pencarian web

Empat agen melakukan pencarian web: Company signals memeriksa berita perusahaan, Form capture melengkapi informasi perusahaan baru, sedangkan Lead follow-up dan Opportunity follow-up mencari informasi perusahaan dari rekaman sebelum menindaklanjutinya. Setiap agen melakukan pencarian menggunakan modelnya sendiri, dan penggunaan pencariannya dicatat atas nama agen tersebut. [Sales Expert](assistant.md#ask-and-look-things-up) juga dapat mencari di web dalam percakapan jika Anda mengaktifkan **Search the web**, menggunakan model yang dipilih di sana.

Pencarian web hanya berfungsi bila layanan model berasal dari OpenAI, Anthropic, Google, DeepSeek, Alibaba Cloud (Qwen), atau Ollama Cloud menggunakan alamat resmi penyedianya. Pencarian dengan model dari penyedia lain akan gagal.

<span id="business-guidance"></span>
## Panduan bisnis

Panduan bisnis menjelaskan cara perusahaan Anda berjualan: produk atau layanan yang Anda tawarkan, harganya, kapan harus menindaklanjuti, dan kapan persetujuan diperlukan. Semua agen kecuali Company signals mengacu pada panduan ini.

![Halaman Business guidance](https://static-docs.nocobase.com/v3/apps/crm/guidance.webp)

Buka **System settings › AI › Business guidance** lalu klik **Edit**; tombol **Business guidance** di pojok kanan atas halaman **AI › Agents** juga mengarah ke sana. Panduan ini ditulis dalam Markdown. Panduan bawaan berbentuk templat yang mencakup:

- **Company profile**: nama perusahaan Anda, produk dan layanan, edisi beserta harganya, target pelanggan, dan pengambil keputusan pada umumnya. AI tidak akan pernah menyebutkan harga kepada pelanggan yang tidak tertulis di sini.
- **Follow-up and approvals**: seberapa cepat prospek baru harus dihubungi, kapan prospek atau peluang dianggap mandek, kapan harus memeriksa perkiraan tanggal closing, dan kapan menyarankan pengajuan persetujuan. Jumlah harinya mengikuti [Batas waktu](settings.md#time-limits).
- **Record boundaries**: hal-hal yang tidak boleh ditebak atau dijanjikan oleh AI, serta aturan bahwa setiap perubahan harus menunggu konfirmasi manusia.

**Restore the default** mengembalikan templat bawaan, dan teks yang telah Anda tulis tidak dapat dipulihkan. Secara default, hanya administrator yang dapat mengedit panduan bisnis.

<span id="ai-working-language"></span>
## Bahasa kerja AI

Pilih bahasa kerja di [Pengaturan bisnis](settings.md#defaults), dari salah satu dari 12 bahasa yang didukung antarmuka. Agen latar belakang menulis kartu saran, analisis persetujuan, balasan yang dirapikan AI, serta judul tugas dalam bahasa ini agar seluruh catatan AI tim terbaca seragam. Sebelum Anda menulis panduan bisnis sendiri, panduan bawaan juga mengikuti bahasa ini. Sementara itu, Sales Expert menjawab dalam bahasa yang Anda gunakan saat berbicara dengannya.

<span id="skills"></span>
## Skill

Skill adalah metode kerja yang diikuti oleh agen, ditulis dalam Markdown. NocoCRM menyertakan skill bawaan berikut:

| Skill | Digunakan oleh |
| --- | --- |
| `lead-follow-up` | Lead follow-up |
| `opportunity-follow-up` | Opportunity follow-up, termasuk tahapan penjualan dan bukti yang dibutuhkan tiap tahap |
| `approval-review` | Approval review, termasuk standar persetujuan |
| `task-preparation` | Task preparation |
| `company-signals` | Company signals |
| `form-capture` | Form capture |

Lihat dan edit skill di **System settings › AI › Skills**, atau klik nama skill pada halaman agen untuk membukanya. Setiap penyimpanan membuat versi baru, dan Anda dapat membandingkan serta memulihkan versi sebelumnya. Setelah disimpan, agen langsung menggunakan versi terbaru.

Saat Anda meningkatkan versi (upgrade) NocoCRM, skill bawaan yang belum pernah diubah akan diganti dengan versi terbaru. Jika seseorang sudah pernah menyimpan, memulihkan, mengganti nama, atau menghapus suatu skill bawaan, proses upgrade tidak akan mengubahnya.

## Performa

Bagian **How it did** pada halaman agen mencakup rentang 7 hari terakhir, 30 hari terakhir, atau sepanjang waktu: **Runs**, diterima, diabaikan, gagal, serta **Acceptance rate** (persentase saran yang ditangani dan diterima). Khusus Company signals menampilkan **Checks**, **Signals found**, **Dismissed**, **Failed checks**, dan **Dismiss rate**.

Di bawahnya, **Runs** mencantumkan setiap eksekusi pada rekaman yang dapat Anda lihat, diurutkan dari yang terbaru. Anda dapat memfilternya menurut status, misalnya **Waiting** untuk menemukan saran yang masih menunggu keputusan.

Saat eksekusi sedang berlangsung, menu **Agents** dan kartu agen sama-sama menampilkan jumlah eksekusi aktif. Pemanggilan model dicatat atas nama masing-masing agen di **System settings › AI › Usage**.
