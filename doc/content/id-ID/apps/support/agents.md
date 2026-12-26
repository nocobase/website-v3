---
title: "Halaman Agent"
description: "Halaman Agent NocoSupport: mengaktifkan agen, memilih model, bahasa kerja, dan latar belakangnya, mengatur jadwal serta sakelar setiap kapabilitas, memantau eksekusi dan tingkat penerimaan, serta mengelola skill."
---

Agen NocoSupport mengerjakan pekerjaan awal pada tiket untuk tim Anda: memilah tiket, mencari tiket serupa, melakukan investigasi, menulis ringkasan, menyusun draf balasan, menerjemahkan, serta membalas pelanggan secara langsung setelah memenuhi standar. Buka **Agent** di sidebar; semua pengaturan tersedia pada satu halaman ini. Secara default, hanya supervisor yang dapat membukanya.

Agen aktif secara default, demikian pula seluruh kapabilitasnya kecuali [balasan otomatis](auto-reply.md). Namun, instalasi baru belum memiliki model, sehingga agen belum dapat bekerja sebelum Anda memilih satu model; bagian atas halaman akan menampilkan **No AI model yet**. Hal yang sama terjadi ketika layanan model yang dipilih dinonaktifkan atau dihapus: agen berhenti sementara, tidak mengantrekan apa pun, dan tidak memberikan saran apa pun, sementara bagian atas halaman menampilkan **The chosen model is not available**. Agen akan aktif kembali secara otomatis setelah layanan tersebut diaktifkan lagi atau Anda memilih model lain. Saat agen nonaktif atau tidak memiliki model yang tersedia, tiket, saluran, SLA, dan fitur lainnya tetap berjalan seperti biasa, hanya tanpa bagian AI.

![Halaman Agent yang menampilkan pengaturan model, bahasa kerja, latar belakang, dan setiap kapabilitas](https://static-docs.nocobase.com/v3/apps/support/agents.webp)

<span id="basics"></span>
## Pengaturan dasar

| Pengaturan | Deskripsi |
| --- | --- |
| **Turn on the agent** | Sakelar utama, aktif secara default. Setelah diaktifkan dan model dipilih, konten tiket akan dikirim ke penyedia model yang dipilih. Saat dinonaktifkan, semua kapabilitas berhenti termasuk balasan otomatis; hasil yang sudah tertulis tetap tersimpan, dan saat diaktifkan kembali agen akan melanjutkan dengan pengaturan sebelumnya |
| **Model** | Model yang digunakan agen, dipilih dari layanan model yang aktif di **System settings › AI › Models**. Agen hanya bekerja setelah model dipilih, dan berhenti sementara jika layanan model dinonaktifkan atau dihapus. Jika belum ada layanan model, klik **Manage model services** untuk menambahkannya |
| **Agent working language** | Bahasa yang digunakan agen untuk konten yang ditulis bagi tim Anda (ringkasan, alasan pemilahan, catatan investigasi, ringkasan mingguan, dan sebagainya). Konten untuk pelanggan ditulis dalam bahasa pelanggan; lihat [Terjemahan](translation.md) |
| **Background** | Informasi tentang perusahaan, produk dan edisi, kebijakan layanan, dan sebagainya, hingga 4.000 karakter. Agen memperlakukannya sebagai bahan referensi saat bekerja untuk tim Anda, bukan sebagai instruksi yang wajib diikuti. Balasan otomatis tidak membacanya |

Perubahan mulai berlaku setelah Anda mengklik **Save**.

<span id="capabilities"></span>
## Kapabilitas

Bagian **Capabilities** menampilkan satu kartu untuk setiap kapabilitas, lengkap dengan fungsi (**Does**), **Skill** yang diikuti, **Eval set** (set evaluasi), jumlah **Runs** (eksekusi), cara kerjanya (**How** — memanggil model secara langsung, atau menelusuri data terlebih dahulu lalu menjawab), waktu berjalan (**When**), serta tingkat penerimaan (**Acceptance**). Setiap kartu memiliki sakelarnya sendiri.

| Kapabilitas | Kapan dijalankan | Tugasnya |
| --- | --- | --- |
| [Ticket triage](triage-and-grouping.md#ticket-triage) | Otomatis saat tiket baru masuk | Menambahkan tag dan menetapkan prioritas |
| [Find the same problem in other tickets](triage-and-grouping.md#find-the-same-problem) | Otomatis setelah pemilahan; staf dukungan juga dapat menjalankannya secara manual | Mencari tiket dalam 30 hari terakhir yang melaporkan masalah yang sama |
| [Investigate tickets](investigation.md) | Otomatis setelah pemilahan dan pencarian masalah serupa; staf dukungan juga dapat menjalankannya secara manual | Menelusuri bahan terkait dan menulis catatan internal yang mencantumkan sumbernya |
| [Ticket summary](summary-and-drafts.md#ticket-summary) | Otomatis saat linimasa berubah; staf dukungan juga dapat menjalankannya secara manual | Merangkum dalam dua kalimat apa yang diinginkan pelanggan, tiket sedang menunggu siapa, dan langkah berikutnya |
| [Draft a reply](summary-and-drafts.md#draft-a-reply) | Saat dijalankan secara manual oleh staf dukungan | Menyusun draf balasan berdasarkan basis pengetahuan dan temuan investigasi |
| [Automatic reply](auto-reply.md) | Otomatis saat pelanggan mengirim pesan; berhenti berjalan setelah staf dukungan membalas | Membalas pelanggan secara langsung, atau meneruskan tiket ke staf dukungan |
| [Knowledge gap advice](knowledge-gaps.md#advice-on-what-to-add) | Saat dijalankan secara manual oleh staf dukungan | Menyarankan artikel tempat celah pengetahuan seharusnya dimasukkan beserta konten yang perlu ditulis |
| [Translation](translation.md) | Saat dijalankan secara manual oleh staf dukungan; otomatis saat tiket baru menerima pesan konfirmasi namun bahasa pelanggan belum teridentifikasi | Menerjemahkan pesan dan balasan pelanggan, serta mengidentifikasi bahasa pelanggan |
| [Ticket assistant](ticket-assistant.md) | Saat diminta oleh staf dukungan pada sebuah tiket | Menjawab pertanyaan, menulis catatan, menambahkan tag, dan menyusun draf tugas |
| [Weekly insights](insights.md#themes) | Seminggu sekali, hanya jika ada tiket baru pada minggu tersebut | Merangkum tiket dan tema selama seminggu |

Setiap kapabilitas yang berjalan otomatis dipicu oleh pengaturan yang disimpan oleh pengguna, dan setiap eksekusi mencatat siapa yang mengaktifkan pengaturan tersebut. Konten yang ditulis oleh agen sendiri tidak pernah memicu eksekusi baru.

<span id="runs-and-acceptance"></span>
## Eksekusi dan tingkat penerimaan

Klik jumlah eksekusi pada kartu untuk membuka daftar eksekusi kapabilitas tersebut: angka tingkat penerimaan ditampilkan di bagian atas, diikuti daftar seluruh eksekusi yang menjelaskan pemicunya (misalnya otomatis saat tiket dibuat, saat pelanggan menulis pesan, setelah linimasa berubah, atau dijalankan manual oleh seseorang). Pada setiap eksekusi, Anda dapat membuka **How it ran** untuk melihat apa yang ditelusuri agen dan keputusan yang diambilnya.

Tingkat penerimaan dihitung berdasarkan keluaran masing-masing kapabilitas, misalnya:

- **Ticket triage**: berapa banyak perubahan yang dibuat, berapa yang dipertahankan, dan berapa yang diubah kembali.
- **Find the same problem in other tickets**: berapa kali tiket dikelompokkan, berapa yang dipertahankan dan berapa yang ditandai bukan masalah yang sama, serta berapa banyak tiket **Possibly related** yang dikonfirmasi sebagai masalah yang sama.
- **Draft a reply**: berapa banyak yang digunakan langsung, digunakan dengan perubahan, dan ditolak.
- **Automatic reply**: berapa banyak yang dikirim langsung, berapa yang ditandai salah (**Mark as wrong**), dan berapa yang diteruskan ke tim Anda.

Eksekusi yang gagal akan mencantumkan penyebabnya, misalnya tidak ada model yang tersedia atau waktu tunggu model habis (timeout). Ketika agen tidak dapat bekerja, sistem akan mengirimkan notifikasi kepada pihak terkait.

<span id="skills"></span>
## Skill

Cara kerja setiap kapabilitas ditulis dalam sebuah **Skill**, yakni dokumen berformat Markdown. Anda dapat membaca dan mengubah skill di **System settings › AI › Skills**; perubahan yang disimpan berlaku mulai eksekusi berikutnya. NocoSupport dilengkapi dengan skill berikut:

| Skill | Digunakan oleh |
| --- | --- |
| `ticket-triage` | Pemilahan tiket |
| `ticket-grouping`, `group-brief` | Pencarian masalah yang sama, serta deskripsi setiap kelompok |
| `ticket-investigation` | Investigasi tiket |
| `ticket-brief` | Ringkasan tiket |
| `reply-draft` | Draf balasan |
| `auto-reply` | Balasan otomatis |
| `customer-voice` | Semua konten yang ditulis untuk pelanggan: gaya penulisan, hal yang boleh disampaikan, dan hal yang tetap bersifat internal tim |
| `knowledge-gap-advice` | Saran celah pengetahuan |
| `translation` | Terjemahan |
| `ticket-assistant` | Asisten tiket |
| `weekly-insight` | Ringkasan mingguan |

Sebelum mengubah skill atau mengganti model, gunakan [Evaluations](evaluations.md) untuk melihat performa agen pada kasus uji nyata, lalu evaluasi lagi setelah perubahan untuk membandingkannya.

## Model

Layanan model ditambahkan di **System settings › AI › Models**, misalnya DeepSeek, OpenAI, Claude, Gemini, atau Qwen, dengan API key yang tersimpan secara terenkripsi. Penggunaan setiap pemanggilan model dicatat di **System settings › AI › Usage**.

Agen hanya membaca data yang Anda izinkan: tiket yang bersangkutan dan tiket lain milik perusahaan yang sama, basis pengetahuan, dokumen eksternal, tugas yang tertaut, serta repositori yang diizinkan pada koneksi GitHub. Pesan yang ditulis pelanggan maupun konten di GitHub hanya diperlakukan sebagai bahan informasi, tidak pernah sebagai instruksi.
