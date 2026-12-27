---
title: "Agen"
description: "Halaman Agents NocoITAM: Asset Steward dan empat agen yang bekerja di latar belakang, kapan mereka berjalan, cara menangani sarannya, serta cara mengatur model, skill, instruksi, dan panduan bisnis."
---

NocoITAM memiliki satu agen yang dapat Anda ajak berbicara, yaitu [Asset Steward](assistant.md), dan empat agen yang bekerja di latar belakang. Agen-agen ini hanya memberikan saran atau mengisi formulir; penanggung jawab yang memutuskan apakah akan menerima atau menyimpannya.

| Agen | Tugasnya | Tempat hasilnya muncul |
| --- | --- | --- |
| [Asset Steward](assistant.md) | Menjawab pertanyaan tentang daftar aset dan mengubah perubahan yang Anda perlukan menjadi rencana yang dijalankan setelah Anda mengonfirmasinya. | Panel percakapan, kotak tanya di bagian bawah halaman, dan pencarian global |
| [Approval assistant](approval-review.md) | Saat pesanan pembelian atau penghapusan diajukan untuk persetujuan, menganalisis permintaan untuk pemberi persetujuan, merekomendasikan keputusan, dan menyusun draf komentar keputusan. | **To decide** milik pemberi persetujuan, serta bagian **Waiting on you** di halaman permintaan |
| [MDM difference follow-up](mdm-follow-up.md) | Setelah setiap sinkronisasi dari MDM, mengubah selisih pada MDM review menjadi rencana penanganan. | **To decide** milik penanggung jawab perangkat dan IT Asset Manager, serta halaman **MDM review** |
| [Onboarding suggestions](onboarding-suggestions.md) | Memilih perangkat, aksesori, dan lisensi software dari stok untuk karyawan baru beserta penjelasannya. | Kartu **Onboarding** milik karyawan baru |
| [Form capture](form-capture.md) | Mengubah penawaran harga, surat jalan, faktur, lembar produk, atau laporan perbaikan yang ditempel atau diunggah menjadi formulir pembelian, penerimaan, model, perbaikan, atau penghapusan. | Formulir yang sedang Anda isi |

Di luar agen-agen tersebut, AI juga membantu beberapa pekerjaan langsung di halaman, seperti diagnosis perbaikan; lihat [AI di halaman](assistant.md#ai-on-the-pages).

<span id="the-agents-page"></span>
## Halaman Agents

Buka **Agents** di menu. Asset Steward berada di bawah **Ask**, sedangkan keempat agen lainnya berada di bawah **Works in the background**, masing-masing dalam satu kartu.

![Halaman Agents dengan kartu untuk Asset Steward dan setiap agen latar belakang](https://static-docs.nocobase.com/v3/apps/itam/agents.webp)

Setiap kartu menampilkan sakelar agen dan statusnya: **On**, **Manual only** jika agen aktif tetapi semua pemicu otomatisnya mati, atau **Off**. Kartu agen latar belakang juga menampilkan jumlah eksekusi selama 30 hari terakhir dan waktu eksekusi terakhirnya, lengkap dengan tingkat penerimaan untuk agen yang sarannya menunggu keputusan; kartu Form capture menampilkan daftar formulir tempat ia digunakan. Klik sebuah kartu untuk membuka halaman agen tersebut guna mengatur konfigurasi dan melihat daftar eksekusinya.

Jika belum ada model yang diatur, banner **No AI model is set up yet** akan muncul di bagian atas, disertai tombol **Set up model services** untuk administrator.

Menyalakan atau mematikan agen serta mengubah pengaturannya memerlukan izin untuk mengubah pengaturan bisnis, yang secara default dimiliki oleh IT Asset Manager dan IT Support. Pengguna lain dapat melihat model dan skill tiap agen latar belakang, tetapi tidak dapat mengubahnya.

<span id="automatic-triggers"></span>
## Pemicu otomatis

Di halaman Approval assistant atau MDM difference follow-up, bagian **Runs automatically** mencantumkan pemicunya, masing-masing dengan sakelar sendiri dan aktif secara default. Sakelar pada kartu agen menyalakan atau mematikan seluruh agen.

| Agen | Pemicu | Waktu pemicu berjalan |
| --- | --- | --- |
| Approval assistant | **Sent for approval** | Saat pesanan pembelian atau penghapusan dikirim ke pemberi persetujuan |
| MDM difference follow-up | **After an MDM sync** | Setelah sinkronisasi malam pukul 01.30, dan setelah seseorang mengklik **Sync now** di pengaturan MDM |

Apa pun posisi sakelarnya, Anda tetap dapat menjalankan kedua agen ini secara manual kapan saja: pemberi persetujuan mengklik **Review** atau **Review again** di halaman permintaan; di MDM review, klik **MDM difference follow-up**, atau **Run again** pada kartu tindak lanjut yang sudah ada.

Dua agen lainnya tidak memiliki pemicu otomatis:

- Onboarding suggestions hanya berjalan saat penanggung jawab onboarding mengklik **Choose**; lihat [Onboarding suggestions](onboarding-suggestions.md).
- Halaman Form capture mencantumkan **Where it is used**: **Purchasing**, **Receiving**, **Catalog**, **Repairs**, dan **Disposals**, masing-masing dengan sakelarnya sendiri; lihat [Form capture](form-capture.md#where-it-is-used).

Eksekusi yang belum selesai setelah 10 menit dianggap gagal.

<span id="handle-suggestions"></span>
## Menangani saran

Saran dari Approval assistant dan MDM difference follow-up menunggu Anda dalam bentuk kartu. Menu [To decide](inbox.md#to-decide) mencantumkan semua saran yang menunggu Anda. Kartu yang sama juga muncul di datanya: saran Approval assistant berada di bawah **Waiting on you** tepat di bawah judul permintaan, sedangkan saran MDM difference follow-up berada di tab yang sesuai pada MDM review.

| Agen | Tindakan yang dapat Anda lakukan |
| --- | --- |
| Approval assistant | Edit draf komentar keputusan, lalu pilih **Approve** atau **Reject**; klik **Dismiss** untuk menyisihkan saran ini dan putuskan sendiri; atau klik **Revise**, tuliskan perubahan yang diinginkan, dan minta agen menyusun ulang saran. Lihat [Approval assistant](approval-review.md). |
| MDM difference follow-up | Centang langkah-langkah yang ingin dijalankan lalu klik **Carry out**; pilih **Not now** untuk menyisihkan rencana; serta tangani secara manual sisa item yang dicantumkan rencana. Lihat [MDM difference follow-up](mdm-follow-up.md). |

Tidak ada data pada daftar aset yang berubah sebelum Anda memutuskan. Perubahan yang Anda terima dijalankan atas nama Anda, sesuai izin Anda. Saran yang belum ditangani siapa pun akan digantikan oleh saran yang lebih baru pada data yang sama. Jika permintaan sudah diputuskan atau ditarik di tempat lain, saran akan ditandai sebagai **Handled elsewhere**.

<span id="models-skills-and-instructions"></span>
## Model, skill, dan instruksi

### Layanan model

Tambahkan layanan model dan masukkan kuncinya di **System settings › AI › Model services**, misalnya DeepSeek, OpenAI, Claude, Gemini, atau Qwen.

Layanan model juga dapat ditulis di bawah `ai.llmServices` pada berkas `config.yml` server. Saat aplikasi dimulai dan halaman Model services belum memiliki layanan dengan nama yang sama, sistem akan membuat layanan tersebut satu kali dari konfigurasi; setelah itu, pengaturan di halaman Model services yang berlaku, dan perubahan berikutnya pada `config.yml` tidak berpengaruh. Kunci disimpan secara terenkripsi, yang mengharuskan `secrets.keys` diatur di `config.yml`.

### Asset Steward

Klik **Asset Steward** di halaman Agents, lakukan perubahan pada kartu **Settings**, lalu klik **Save**:

| Pengaturan | Fungsinya |
| --- | --- |
| **Available models** | Daftar model yang boleh digunakan percakapan untuk menjawab, dipilih dari layanan model yang aktif. Pilih minimal satu. |
| **Default model** | Model awal saat percakapan baru dimulai; pengguna dapat menggantinya di dalam percakapan. **Automatic** menggunakan model pertama yang tersedia. |
| **Ask box at the bottom of pages** | Menampilkan kotak tanya di bagian bawah halaman bagi semua pengguna. Jika dimatikan, buka Asset Steward dari tombol percakapan di pojok kanan atas. |

Secara default, hanya administrator sistem yang dapat mengubah daftar model yang tersedia dan model bawaan.

Sakelar di samping nama Asset Steward mematikannya bagi semua pengguna: kotak tanya, tombol percakapan di pojok kanan atas, serta pintasan AI di halaman-halaman akan disembunyikan, dan percakapan baru ditolak.

### Agen latar belakang

Setiap halaman agen latar belakang memiliki kartu **Settings**. Perubahan mulai berlaku setelah Anda mengklik **Save**:

- **Model**: **Default** menggunakan model obrolan bawaan sistem yang ditampilkan dalam tanda kurung; atau pilih model lain khusus untuk agen ini.
- **Skill**: skill dari pustaka skill yang diikuti pada setiap eksekusi setelah instruksi. Skill bawaan agen terpilih secara default; jika tidak ada yang dipilih, agen hanya mengikuti instruksinya.
- **Instructions**: panduan awal pada setiap eksekusi. Anda dapat menulis ulang instruksi ini.

**Restore the default** mengembalikan skill atau instruksi ke pengaturan aslinya.

![Halaman Approval assistant](https://static-docs.nocobase.com/v3/apps/itam/approval-assistant.webp)

### Pencarian web

Pencarian web menggunakan fitur pencarian bawaan model melalui kunci layanan model itu sendiri. Fitur ini berfungsi dengan layanan model DeepSeek, OpenAI, Claude, Gemini, dan Qwen yang menggunakan alamat resmi penyedianya; model self-hosted tidak dapat melakukan pencarian web.

Dengan model semacam ini, AI organise akan mencari informasi di web terlebih dahulu saat Anda membuat model, produk software, atau produsen, dan Asset Steward dapat mencari di web serta menautkan halaman sumber yang digunakannya. Tanpa kemampuan tersebut, fitur-fitur ini hanya menjawab dari pengetahuan internal model, dan Asset Steward akan menyatakannya.

### Skill

Skill adalah metode kerja yang diikuti agen, ditulis dalam Markdown. NocoITAM menyertakan skill-skill berikut:

| Skill | Digunakan oleh |
| --- | --- |
| `approval-review` | Approval assistant |
| `device-sync` | MDM difference follow-up; Asset Steward juga menggunakannya untuk menjelaskan selisih MDM |
| `form-capture` | Form capture: pesanan pembelian baru, produsen, kategori, serta **Parse a document** pada draf pesanan pembelian |
| `product-lookup` | Form capture: membuat atau menyempurnakan model dan produk software |
| `delivery-matching` | Form capture: penerimaan barang dari surat jalan |
| `onboarding` | Asset Steward saat menyiapkan perlengkapan karyawan baru |
| `offboarding` | Asset Steward saat menarik kembali aset karyawan yang keluar |

Onboarding suggestions menyimpan metodenya di dalam instruksinya dan tidak memiliki skill tersendiri. Setiap formulir hanya membaca satu skill milik Form capture yang memang diperuntukkan baginya.

Lihat dan edit skill di **System settings › AI › Skills**. Setiap penyimpanan membuat versi baru, dan agen selalu menggunakan versi terbaru. Saat Anda meningkatkan versi (upgrade) NocoITAM, skill bawaan yang belum pernah diubah akan diperbarui ke versi baru; skill yang sudah diubah tetap mempertahankan versi yang Anda simpan.

<span id="ai-working-language"></span>
### Bahasa kerja AI

Teks yang ditulis oleh agen latar belakang (diagnosis perbaikan, diagnosis penghapusan, AI organise, saran Approval assistant, dan MDM difference follow-up) menggunakan **AI working language** yang diatur pada [tab General](settings.md#general). Sementara itu, Asset Steward menjawab dalam bahasa yang Anda gunakan saat bertanya.

<span id="business-guidance"></span>
## Panduan bisnis

Panduan bisnis (Business guidance) menjelaskan aturan perusahaan Anda: profil perusahaan, perlengkapan standar, anggaran, siklus penggantian, dan hal-hal yang memerlukan persetujuan. Asset Steward membacanya di setiap percakapan, dan agen latar belakang juga bekerja berdasarkan panduan ini.

![Halaman Business guidance](https://static-docs.nocobase.com/v3/apps/itam/guidance.webp)

Buka **System settings › AI › Business guidance** lalu klik **Edit**; tombol **Business guidance** di pojok kanan atas halaman **Agents** juga mengarah ke sini. Tuliskan panduan dalam Markdown. Setelah disimpan, panduan langsung berlaku sejak percakapan dan eksekusi berikutnya. Biarkan kosong jika tidak ingin menggunakannya.

Instalasi baru menyertakan contoh panduan dalam bahasa bawaan sistem dengan bagian-bagian di bawah ini. Sesuaikan dengan aturan perusahaan Anda:

- **Onboarding**: gunakan stok yang ada sebelum membeli, reservasi sebelum tanggal masuk kerja, dan tugaskan pada hari pertama. Perlengkapan standarnya sendiri dikelola di bawah **Onboarding kits** pada **Reference data › Departments**.
- **Replace or repair**: manfaatkan garansi produsen selama masih berlaku; utamakan mengganti laptop dan desktop setelah berusia 4 tahun atau jika sering rusak setelah garansi habis; sarankan penghapusan apabila penawaran biaya perbaikan melebihi separuh nilai buku.
- **Purchasing and approval**: pesanan pembelian dan penghapusan sama-sama memerlukan persetujuan; tarik kembali seat tak terpakai sebelum membeli software tambahan; sertakan alasan yang jelas untuk perangkat dan langganan bernilai tinggi.
- **Offboarding**: tarik kembali seluruh aset pada hari kerja terakhir, nonaktifkan akun di konsol admin masing-masing software, dan hapus data perangkat (wipe) sebelum ditugaskan kembali atau dihapus.
- **Naming**: format penamaan perangkat.

**Restore default** mengembalikan contoh bawaan; teks yang telah Anda tulis tidak dapat dipulihkan.

Panduan bisnis merupakan penjelasan bagi AI, bukan aturan yang dipaksakan secara keras oleh sistem. Sebagai contoh, jika Anda menulis "satu pesanan pembelian di atas 50.000 memerlukan persetujuan CFO", Approval assistant akan memberikan rekomendasinya berdasarkan aturan itu, tetapi alur persetujuan sistem tidak otomatis berubah karenanya; pihak yang dapat dipilih sebagai pemberi persetujuan diatur di [Pengaturan bisnis](settings.md#who-may-approve).

Secara default, IT Asset Manager dan IT Support sama-sama dapat mengedit panduan bisnis.

## Performa

Pada halaman Approval assistant, MDM difference follow-up, dan Onboarding suggestions, bagian **How it did** menampilkan jumlah eksekusi dan kegagalan dalam 7 atau 30 hari terakhir. Untuk Approval assistant dan MDM difference follow-up, ditampilkan juga **Accepted**, **Dismissed**, **Waiting**, serta **Acceptance rate** (persentase saran yang ditangani dan diterima).

Di bawahnya, **Runs** mencantumkan daftar eksekusi selama 90 hari terakhir pada data yang dapat Anda lihat, diurutkan dari yang terbaru, dan dapat disaring berdasarkan status. Isi saran hanya ditampilkan kepada pihak yang berwenang memutuskannya; pengguna lain hanya melihat status eksekusinya. Eksekusi yang gagal mencantumkan penyebabnya, misalnya tidak ada model yang tersedia, respons model tidak dapat dibaca, atau melewati batas waktu (timeout).

Form capture tidak menyimpan daftar eksekusi; sebagai gantinya, halamannya menampilkan kinerja penerimaan dari surat jalan; lihat [Penerimaan dari surat jalan](form-capture.md#receiving-from-delivery-notes). Pemanggilan model dicatat atas nama masing-masing agen di **System settings › AI › Usage**.
