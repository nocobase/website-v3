---
title: Agen bisnis
metaDescription: "Gunakan dan rangkai agen bisnis bawaan di NocoBase 3: sematkan AI ke dalam tombol, formulir, jadwal/event latar belakang, atau widget persona kustom di luar drawer chat default, didukung fondasi paralel Model services dan Runtimes serta batasan izin yang ketat."
---

**Agen bisnis** adalah komponen dasar AI yang dapat dirangkai dan sudah tertanam langsung di aplikasi NocoBase 3 Anda—tanpa perlu frontend chat terpisah atau lapisan autentikasi kustom. Anda dapat menyematkannya ke layar, tombol, formulir, atau alur kerja latar belakang mana pun untuk mengkueri data langsung, meninjau awal persetujuan, menyusun draf balasan pelanggan, menerjemahkan konten dengan sekali klik, atau menjalankan pemecahan masalah bertahap.

Tiga hal membedakannya dari alat chat yang berdiri sendiri: agen ini **memahami konteks bisnis secara langsung**, **tidak pernah melampaui izin pengguna aktif** (mematuhi setiap peran dan cakupan baris data), serta **menjeda tindakan sensitif untuk menunggu konfirmasi manusia** sebelum dieksekusi (sementara keputusan kritis tetap khusus untuk manusia).

- **Akses default**: Klik ikon chat di kanan atas (atau tekan `⌘J` / `Ctrl+J`) dari halaman mana pun untuk membuka panel samping; perluas ke `/main/chat` untuk **My chats**; kelola pengaturan pribadi di **Personal settings › Agent** (`/main/me/agent`).
- **Pengelolaan admin**: **System settings › AI › Agents** (`/main/settings/agents`).

## Cara menyematkan agen bisnis

Panel samping di kanan atas hanyalah **akses bawaan default**, bukan satu-satunya cara menggunakan agen bisnis. Saat membangun fitur bersama agen coding Anda, agen bisnis bisa disematkan ke berbagai alur kerja maupun bentuk UI:

| Bentuk interaksi | Perlu drawer chat? | Contoh nyata |
| --- | --- | --- |
| **Tindakan bisnis sekali klik** | **Tidak** | Tombol inline **"Draft reply"** di bawah email pelanggan (mengambil data pesanan dan stok langsung ke dalam draf yang menunggu disetujui), tombol **"Translate"** di bidang produk atau tiket, **"Extract clauses"** pada kontrak, atau **penyusunan draf formulir AI** (hanya mengisi draf lokal; manusia yang mengirim) |
| **Otomasi latar belakang tanpa UI** | **Tidak** | Ringkasan harian terjadwal pukul 08.00 yang dikirim lewat notifikasi; pratinjau diam-diam saat pesanan masuk persetujuan untuk menulis catatan risiko langsung ke rekaman; investigasi mendalam secara asinkron yang diteruskan ke runtime agen coding |
| **Widget & persona kustom** | **Terserah Anda** | **Asisten maskot merek** mengambang di sudut layar, **kartu tinjauan tersemat** di dalam halaman persetujuan, atau **bilah tanya-jawab eksekutif satu baris** di atas dasbor—karena komponen UI merupakan kode sumber proyek yang bisa diedit (lihat [Pustaka komponen UI](ui-components.md)), gaya interaksi apa pun bisa diwujudkan |
| **Panel samping default & chat layar penuh** | **Siap pakai** | Klik ikon kanan atas (`⌘J` / `Ctrl+J`) atau **Ask Agent** di layar mana pun untuk otomatis melampirkan rekaman aktif, lengkap dengan lampiran file, pencarian web terisolasi, kartu konfirmasi inline, serta berbagi cuplikan hanya-baca |

### Contoh 1: Disematkan langsung ke layar bisnis (tanpa drawer chat)

Di Team Mail, ketika pelanggan menanyakan tanggal pengiriman, Agen Sales memeriksa pesanan dan jadwal gudang lalu menuliskan draf balasan langsung di bawah email dengan tanda **Waiting for you**—staf tidak perlu membuka sidebar chat dan cukup meninjau lalu mengirim:

![Agen bisnis yang disematkan di dalam utas Mail: Agen Sales menyusun draf balasan pengiriman menggunakan data pesanan dan stok serta menandainya Waiting for you tanpa membuka drawer chat](https://static-docs.nocobase.com/v3/manual/foundation/ai-maildraft.webp)

### Contoh 2: Pratinjau panel samping dengan konfirmasi inline

Untuk tinjauan interaktif yang lebih dalam, klik **Ask Agent** di halaman persetujuan pesanan guna membuka panel samping. Agen Persetujuan otomatis memeriksa pesanan, batas kredit pelanggan, dan stok, lalu berhenti pada kartu **Waiting for your confirmation** sebelum melakukan tindakan tulis seperti membuat permintaan isi ulang stok:

![Halaman detail persetujuan pesanan dengan Agen Persetujuan di panel samping yang meninjau diskon, kredit pelanggan, dan stok, lalu berhenti pada kartu konfirmasi inline sebelum membuat permintaan isi ulang stok](https://static-docs.nocobase.com/v3/manual/foundation/ai-panel-context.webp)

Memperluas tampilan ke `/main/chat` tetap mempertahankan draf yang belum dikirim, hingga 10 lampiran, serta konteks halaman secara utuh. Model resmi yang didukung menyediakan pencarian web terisolasi sekali klik (data bisnis tidak pernah dikirim ke mesin pencari), dan giliran percakapan yang selesai dapat dibagikan sebagai **cuplikan hanya-baca** yang bisa dicabut kepada rekan tim yang sudah masuk.

![Ruang kerja layar penuh My chats dengan filter percakapan di sebelah kiri serta aliran percakapan aktif dan kontrol model di sebelah kanan](https://static-docs.nocobase.com/v3/manual/foundation/agents/chat-workspace.webp)

## Agen Chat dan Agen Coding

NocoBase 3 menyediakan dua jenis agen online—**Agen Chat** dan **Agen Coding**—yang ditopang dua fondasi paralel, yaitu **[Layanan model](models.md)** dan **[Runtime](runtimes.md)**. Anda bisa mengaktifkan salah satu atau menjalankan keduanya berdampingan:

| Jenis agen | Fondasi paralel | Tempat berjalan | Paling cocok untuk | Siklus hidup |
| --- | --- | --- | --- | --- |
| **Agen Chat** | Model chat dari **[Layanan model](models.md)** (LLM cloud atau Ollama / vLLM lokal) | Sandbox terisolasi bawaan di server aplikasi—**tanpa perlu mesin tambahan** | Tanya-jawab bisnis, tindakan sekali klik terjemah/ekstrak/draf, kueri sesuai cakupan izin, penyusunan draf formulir AI, pencarian web, penalaran terstruktur terjadwal/berbasis event | Dapat diedit, dinonaktifkan, atau dihapus (riwayat tetap hanya-baca) |
| **Agen Coding** | Alat coding dari **[Runtime](runtimes.md)** (Claude Code, Codex, dll. di server/VM/laptop) | Mesin host runtime yang terhubung | Investigasi teknis bertahap, menjalankan CLI aplikasi, membaca/mengedit kode dan log, menjalankan pengujian, eksekusi asinkron | Dapat diedit atau dinonaktifkan (tidak dapat dihapus) |

Keduanya berbagi batasan keamanan, [Skill](skills.md), [Basis pengetahuan](knowledge.md), serta pelacakan [Penggunaan dan harga](usage.md) yang sama.

## Penyiapan dan konfigurasi

### 1. Hubungkan fondasi

- **Mulai cepat dengan Agen Chat**: Tambahkan penyedia di **[Layanan model](models.md)** dan centang satu atau lebih model chat. Saat disimpan, **Agen Chat** yang sesuai otomatis dibuat dan langsung siap dipakai di panel chat default maupun tombol bisnis kustom dan alur latar belakang.
- **Aktifkan Agen Coding**: Hubungkan server, VM, atau workstation yang menjalankan alat coding yang sudah masuk di **[Runtime](runtimes.md)**, lalu klik **Add agent** di halaman Agents untuk mengaktifkan alat dan model yang terdeteksi.

### 2. Atur default, pengguna yang diizinkan, dan izin

Kelola seluruh Agen Chat dan Agen Coding di **System settings › AI › Agents**:

![Halaman System settings › AI › Agents dengan penanda untuk agen default tim, filter tipe dan status, serta daftar Agen Chat dan Agen Coding](https://static-docs.nocobase.com/v3/manual/foundation/ai-agents.webp)

1. **Agen default tim**: Digunakan untuk chat baru jika anggota belum menetapkan default pribadi. Hanya agen aktif yang terbuka bagi semua anggota yang bisa dipilih (jika tidak diatur, Agen Chat pertama yang tersedia akan digunakan).
2. **Filter tipe & status**: Filter berdasarkan tipe Chat / Coding serta status Enabled / Disabled. Menonaktifkan agen akan menyembunyikannya dari chat baru sambil menjaga riwayat tetap utuh dan memungkinkan pengaktifan kembali kapan saja.
3. **Pengaturan agen**: Buka agen mana pun untuk menyunting dua tab:
   - **Basic settings**: Nama tampilan, deskripsi keahlian (tampil di pemilih agar pengguna memilih asisten yang tepat), tingkat penalaran, **Who can chat** (semua anggota atau peran tertentu), ditambah **Web search** (khusus Agen Chat) atau **Coding tool permission mode** (`Read and plan` / `Edit code` / `Unrestricted`, khusus Agen Coding).
   - **Action permissions**: Default-nya **Follow current user (business actions only)**, mencerminkan hak bisnis pemanggil tanpa menyertakan pengaturan sistem. Beralihlah ke **Custom scope** (dilengkapi preset hanya-baca bawaan) untuk mempersempit tindakan yang diizinkan lebih jauh.

### 3. Padukan dengan Skill dan Basis pengetahuan

- **Lampirkan SOP bisnis ([Skill](skills.md))**: Halaman detail masing-masing agen **tidak memiliki pemilih skill per agen**. Skill dilampirkan berdasarkan **cakupan**: aktifkan **Global attachment** di **System settings › AI › Skills** agar setiap percakapan Agen Chat baru dan eksekusi Agen Coding otomatis menerima skill tersebut. Untuk membatasi skill pada satu modul, proyek, atau titik masuk khusus (seperti pratinjau persetujuan pesanan atau tombol tindakan tertentu), biarkan lampiran global nonaktif dan minta agen coding Anda mengikatnya ke cakupan bisnis tersebut.
- **Hubungkan dokumentasi tim ([Basis pengetahuan](knowledge.md))**: Simpan kebijakan, buku panduan, serta file PDF/Office di Basis pengetahuan agar agen otomatis mencari dan mengutip bagian yang sah sesuai izin pemanggil tanpa mengedit dokumen sumber secara langsung.
- **Preferensi pribadi**: Setiap anggota yang masuk dapat membuka **Personal settings › Agent** (`/main/me/agent`) untuk memilih agen default pribadi, tingkat penalaran, preferensi runtime, serta memeriksa pemakaian 30 hari terakhir miliknya.

## Batasan keamanan

Baik saat agen dijalankan dari drawer chat, tombol inline, widget asisten kustom, maupun alur kerja latar belakang, server memberlakukan tiga batas tegas di setiap eksekusi:

1. **Irisan izin, tidak pernah eskalasi**: Akses efektif selalu berupa irisan antara tindakan yang diizinkan bagi agen dan izin milik pengguna aktif. Apa pun yang tidak dapat dilihat atau dijalankan pemanggil secara langsung tetap tidak terjangkau.
2. **Cakupan data tingkat baris selalu berlaku**: Kueri difilter sesuai aturan data pemanggil—manajer wilayah hanya melihat pesanan di wilayahnya, dan staf dukungan hanya melihat tiket yang ditugaskan kepadanya.
3. **Konfirmasi manusia dan pembatas `humanOnly`**: Alat sensitif (seperti mengirim email, membuat permintaan isi ulang stok, atau mengubah rekaman penting) akan berhenti dan menunggu persetujuan eksplisit dari peminta. Tindakan berisiko tinggi yang ditandai `humanOnly` (seperti keputusan persetujuan akhir, menutup tiket, atau mengubah pengaturan keamanan) diblokir untuk semua agen.

## Minta agen coding Anda menyematkan agen bisnis

Sampaikan kepada agen coding Anda secara spesifik bagaimana dan di mana AI perlu hadir—Anda tidak perlu membatasi diri pada panel samping default:

```prompt
Tambahkan dua interaksi AI ringan tanpa membuka drawer chat:
1. Di formulir produk dan tiket dukungan, tambahkan tombol "Translate" yang memanggil Agen Chat di latar belakang untuk menerjemahkan judul dan deskripsi ke bahasa Inggris lalu mengisinya ke draf belum tersimpan untuk ditinjau manusia;
2. Di bawah email pelanggan yang masuk, buat Agen Sales otomatis menyusun draf balasan berdasarkan status pesanan dan stok langsung, ditandai "Waiting for you" agar staf meninjau dan mengklik kirim secara manual.
```

```prompt
Tambahkan tombol "Ask Agent" di halaman detail persetujuan pesanan agar Agen Persetujuan otomatis memuat pesanan aktif, batas kredit pelanggan, dan riwayat pembayaran untuk meninjau risiko awal lalu melampirkan catatan.
Jika stok kurang, izinkan agen mengusulkan permintaan isi ulang stok hanya setelah peminta mengklik Approve pada kartu konfirmasi inline. Persetujuan atau penolakan akhir harus tetap khusus manusia.
```

```prompt
Tambahkan avatar persona yang bisa diciutkan ("Sales Copilot") mengambang di kanan bawah ruang kerja Sales untuk pertanyaan tindak lanjut pelanggan cepat; jadwalkan juga Agen Analitik berjalan diam-diam setiap pagi pukul 08.00 dan mengirim ringkasan harian tiap cabang ke pimpinan lewat notifikasi dalam aplikasi.
```

## Dokumentasi terkait

- Menghubungkan LLM cloud dan lokal (fondasi Agen Chat): [Layanan model](models.md)
- Menghubungkan host dan alat coding (fondasi Agen Coding): [Runtime](runtimes.md)
- Mengelola SOP bisnis dan cakupan lampiran skill: [Skill](skills.md)
- Memungkinkan agen mencari dan mengutip dokumen tim sesuai izin: [Basis pengetahuan](knowledge.md)
- Melacak konsumsi token seluruh tim dan estimasi biaya dinamis: [Penggunaan dan harga](usage.md)
- Menyesuaikan komponen frontend dan tata letak interaksi: [Pustaka komponen UI](ui-components.md)
- Mengekspos API aplikasi ke klien AI eksternal: [CLI dan MCP](cli-and-mcp.md)
- Panduan pengembang untuk agen, konteks, dan alat kustom: [Develop › Agents plugin](../../core/using-plugins/agents-and-knowledge/agents.md)
