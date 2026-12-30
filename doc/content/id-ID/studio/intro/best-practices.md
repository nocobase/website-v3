---
title: Panduan praktik terbaik
metaDescription: Pisahkan My Sessions dan My Tasks, pahami ekspektasi waktu pengerjaan Studio, padukan Coding Agent lokal dengan penerimaan di Studio, serta gunakan templat tugas pengembangan dan penerimaan PR.
---

<p class="sbp-lead">Kolaborasi efektif di Studio bertumpu pada batasan yang jelas: <strong>My Sessions digunakan untuk membahas kebutuhan, mematangkan rencana, dan membantu penerimaan; My Tasks dikhususkan untuk eksekusi.</strong> Perlakukan setiap tugas sebagai sub-agen khusus eksekusi, maka pengembangan harian menyusut menjadi siklus cepat tiga langkah.</p>

## Dua ruang kerja utama dengan batasan jelas

Mengetahui kapan berdiskusi di [My Sessions](../join/runner-agent.md) dan kapan menugaskan ke [My Tasks](../use/my-tasks.md) adalah fondasi penggunaan Studio yang efektif.

<div class="sbp-grid-2">
  <div class="sbp-card sbp-card-session">
    <div class="sbp-card-head">
      <div class="sbp-card-title">My Sessions</div>
      <span class="sbp-badge sbp-badge-primary">Obrolan utama · Berpikir &amp; memutuskan</span>
    </div>
    <p class="sbp-card-sub">Untuk <strong>kebutuhan, analisis masalah, desain solusi, dan pendampingan tinjauan</strong>.</p>
    <ul class="sbp-list">
      <li>Mengklarifikasi permintaan yang masih samar, konteks bisnis, cakupan, dan non-tujuan</li>
      <li>Menyelidiki akar masalah serta membandingkan opsi teknis maupun UX</li>
      <li>Mematangkan rencana eksekusi, prototipe ringan, dan kriteria penerimaan</li>
      <li>Memecah dan membuat tugas, serta membantu memeriksa temuan saat penerimaan</li>
    </ul>
    <div class="sbp-card-foot"><strong>Gaya komunikasi:</strong> Eksplorasi bebas, ajukan pertanyaan lanjutan, dan tuntaskan semua ketidakpastian di sini.</div>
  </div>
  <div class="sbp-card sbp-card-task">
    <div class="sbp-card-head">
      <div class="sbp-card-title">My Tasks</div>
      <span class="sbp-badge sbp-badge-info">Sub-agen · Eksekusi murni</span>
    </div>
    <p class="sbp-card-sub">Untuk <strong>menerima rencana yang jelas dan menuntaskan pengiriman dari awal hingga akhir</strong>.</p>
    <ul class="sbp-list">
      <li>Lead Agent mengatur alur langkah dan menugaskan Agen Pelaksana</li>
      <li>Menjalankan pemeriksaan, build, dan men-deploy lingkungan pratinjau PR</li>
      <li>Melakukan pemeriksaan mandiri terlebih dahulu terhadap kriteria penerimaan tugas</li>
      <li>Menerbitkan laporan pengiriman dan tautan pratinjau lalu beralih ke <strong>In Review</strong></li>
    </ul>
    <div class="sbp-card-foot"><strong>Gaya komunikasi:</strong> Berikan arahan konkret dan tegas—<strong>hindari pertanyaan terbuka</strong>.</div>
  </div>
</div>

<div class="sbp-callout" role="note">
  <div class="sbp-callout-title">Aturan inti: perlakukan setiap tugas sebagai sub-agen khusus eksekusi—jangan bahas kebutuhan di dalam tugas</div>
  <p>Tugas berjalan secara asinkron melalui tahapan yang terorkestrasi. Membahas kebutuhan, memperdebatkan detail kecil, atau melontarkan pertanyaan terbuka di dalam tugas menimbulkan <strong>waktu tunggu panjang di setiap putaran</strong> dan sering memicu perubahan prematur yang <strong>meleset dari sasaran serta menyebabkan pekerjaan ulang</strong>.</p>
  <p><strong>Yang sebaiknya dilakukan:</strong> bawa kembali semua diskusi, investigasi, dan pertimbangan ke <strong>My Sessions</strong>; kembali ke tugas hanya dengan arahan yang pasti.</p>
</div>

## Model kolaborasi: satu sesi utama mendistribusikan beberapa tugas eksekusi

::figure studio-best-practices-style+studio-sessions-and-tasks | My Sessions merangkum kebutuhan menjadi rencana final lalu mendistribusikannya; Tugas 1, 2, dan 3 dieksekusi secara mandiri.

## Alur pengembangan sederhana tiga langkah

Pengembangan harian mengikuti tiga langkah jelas (lihat [Pratinjau PR](../configure/pr-previews.md) dan [Penerimaan dan merge](../use/accept.md)):

<div class="sbp-steps">
  <div class="sbp-step">
    <div class="sbp-step-num">01</div>
    <div class="sbp-step-body">
      <div class="sbp-step-head">
        <div class="sbp-step-title">Desain solusi</div>
        <span class="sbp-badge sbp-badge-primary">My Sessions</span>
      </div>
      <p>Diskusikan kebutuhan, batasan, dan rencana implementasi bersama Agen di <strong>My Sessions</strong>, serta lampirkan prototipe ringan sesuai konvensi frontend proyek Anda jika menyangkut perubahan UI. <strong>Pastikan rencana sudah lengkap tanpa butir terbuka</strong> sebelum menyusun ringkasan mandiri, kriteria penerimaan, dan memulai tugas.</p>
    </div>
  </div>
  <div class="sbp-step">
    <div class="sbp-step-num">02</div>
    <div class="sbp-step-body">
      <div class="sbp-step-head">
        <div class="sbp-step-title">Eksekusi oleh Agen</div>
        <span class="sbp-badge sbp-badge-info">My Tasks</span>
      </div>
      <p>Mulai tugas agar Lead Agent mengoordinasikan pengkodean, pemeriksaan, dan build pratinjau secara otomatis. Hindari obrolan santai selama eksekusi—jika tugas masuk status <strong>Blocked</strong> dan memerlukan keputusan, bahas opsinya di <strong>My Sessions</strong> terlebih dahulu, lalu balas ke tugas dengan arahan yang tegas.</p>
    </div>
  </div>
  <div class="sbp-step">
    <div class="sbp-step-num">03</div>
    <div class="sbp-step-body">
      <div class="sbp-step-head">
        <div class="sbp-step-title">Pemeriksaan mandiri dan penerimaan manusia</div>
        <span class="sbp-badge sbp-badge-success">My Tasks &amp; My Sessions</span>
      </div>
      <p>Penerimaan melewati dua gerbang—pemeriksaan mandiri Agen di dalam tugas terlebih dahulu, lalu persetujuan manusia di pratinjau:</p>
      <div class="sbp-substeps">
        <div class="sbp-substep">
          <div class="sbp-substep-label">Gerbang 1 · Pemeriksaan mandiri di dalam tugas</div>
          <p>Sebelum beralih ke <strong>In Review</strong>, Agen mengecek setiap butir dalam <strong>kriteria penerimaan</strong> tugas, memastikan pemeriksaan lulus, serta melampirkan laporan pengiriman dan tautan pratinjau.</p>
        </div>
        <div class="sbp-substep">
          <div class="sbp-substep-label">Gerbang 2 · Tinjauan pratinjau oleh manusia (dibantu Agen)</div>
          <p>Pastikan pratinjau mencerminkan commit terbaru, lalu uji alur utama dan izin menggunakan <strong>peran bisnis sebenarnya</strong> (manfaatkan <strong>My Sessions</strong> untuk mendiagnosis kasus tepi). Jika mengembalikan tugas, sebutkan <strong>akun yang dipakai, langkah pengujian, hasil aktual, dan hasil yang diharapkan</strong>; merge setelah terkonfirmasi.</p>
        </div>
      </div>
    </div>
  </div>
</div>

## Empat pedoman penting untuk desain solusi

<p class="sbp-desc">Kualitas eksekusi sangat bergantung pada masukan dari langkah 1. Periksa empat hal ini sebelum memulai tugas:</p>

<div class="sbp-grid-2">
  <div class="sbp-rule">
    <div class="sbp-rule-head">
      <span class="sbp-rule-num">Aturan 01</span>
      <div class="sbp-rule-title">Deskripsi mandiri tanpa TBD—lengkapi izin dan kasus tepi</div>
    </div>
    <p>Setiap tugas berjalan mandiri dan tidak mengingat kesepakatan tersirat dalam sesi. Putuskan seluruh hal tanpa butir TBD sebelum mulai, serta cantumkan secara eksplisit <strong>batasan izin, dampak pada data lama, di luar cakupan (Out of Scope), dan kriteria penerimaan yang dapat diuji</strong>.</p>
    <div class="sbp-dodont">
      <div><span class="sbp-ok">Lakukan</span>Tulis tujuan, cakupan, aturan izin dan data lama, serta kriteria penerimaan terukur langsung di isi tugas.</div>
      <div><span class="sbp-no">Hindari</span>Hanya menulis judul satu baris atau alur normal lalu menyisakan pertanyaan terbuka untuk ditebak Agen.</div>
    </div>
  </div>
  <div class="sbp-rule">
    <div class="sbp-rule-head">
      <span class="sbp-rule-num">Aturan 02</span>
      <div class="sbp-rule-title">Baca kode yang ada dulu dan utamakan pemakaian ulang kapabilitas bawaan</div>
    </div>
    <p>Pilih proyek tujuan di <strong>My Sessions</strong> lalu minta Agen meninjau tabel, komponen, dan kapabilitas bawaan yang sudah ada (seperti izin, persetujuan, dan penyimpanan berkas) sebelum merancang perubahan—agar rencana cocok dengan arsitektur nyata dan tidak membangun ulang hal yang sudah ada.</p>
    <div class="sbp-dodont">
      <div><span class="sbp-ok">Lakukan</span>Minta Agen sesi memeriksa basis kode terkini dan mengidentifikasi modul yang dapat digunakan ulang sebelum mematangkan rencana.</div>
      <div><span class="sbp-no">Hindari</span>Merancang tanpa memilih proyek atau menebak API dan tabel berdasarkan ingatan.</div>
    </div>
  </div>
  <div class="sbp-rule">
    <div class="sbp-rule-head">
      <span class="sbp-rule-num">Aturan 03</span>
      <div class="sbp-rule-title">Cerna materi di My Sessions; hindari dokumen besar, ZIP, dan tautan terbatas</div>
    </div>
    <p>Runtime terisolasi tidak memiliki sesi login pribadi Anda untuk membuka tautan terbatas, dan dokumen eksternal bisa berubah sewaktu-waktu; PRD puluhan halaman atau arsip <code>.zip</code> juga mengubur batasan inti dan memicu salah tafsir.</p>
    <div class="sbp-dodont">
      <div><span class="sbp-ok">Lakukan</span>Pahami dokumen eksternal, desain, atau arsip di <strong>My Sessions</strong> terlebih dahulu lalu tempelkan kesimpulan ringkas yang sudah final ke isi tugas.</div>
      <div><span class="sbp-no">Hindari</span>Melampirkan PRD tebal atau berkas <code>.zip</code>, atau hanya menempelkan URL wiki, dokumen, maupun Figma sebagai spesifikasi.</div>
    </div>
  </div>
  <div class="sbp-rule">
    <div class="sbp-rule-head">
      <span class="sbp-rule-num">Aturan 04</span>
      <div class="sbp-rule-title">Buat prototipe ringan dulu untuk perubahan UI dan ikuti konvensi proyek</div>
    </div>
    <p>Tata letak halaman dan interaksi kompleks sulit disepakati hanya lewat teks—untuk perubahan UI, buat dulu prototipe HTML satu halaman yang ringan di <strong>My Sessions</strong> dan selaraskan dengan sistem UI proyek Anda. Untuk aplikasi NocoBase, biasanya menggunakan kembali:</p>
    <div class="sbp-pills" aria-label="Contoh konvensi frontend proyek">
      <span class="sbp-pill">Komponen shadcn/ui</span>
      <span class="sbp-pill">Token tema semantik</span>
      <span class="sbp-pill">Tata letak halaman yang ada</span>
      <span class="sbp-pill">Pola formulir &amp; tabel standar</span>
      <span class="sbp-pill">Penggunaan Dialog / Sheet konsisten</span>
    </div>
    <div class="sbp-dodont">
      <div><span class="sbp-ok">Lakukan</span>Selaraskan tata letak lewat prototipe satu halaman yang memakai ulang komponen dan token tema proyek untuk menekan revisi.</div>
      <div><span class="sbp-no">Hindari</span>Menjelaskan UI kompleks hanya dengan teks atau membuat gaya khusus yang bertabrakan dengan bagian lain aplikasi.</div>
    </div>
  </div>
</div>

## Skenario praktis dan ekspektasi waktu pengerjaan

<p class="sbp-desc">Memahami mengapa satu tugas Studio memakan waktu lebih lama—serta memadukan Coding Agent lokal dengan <strong>My Sessions</strong> pada tahap yang tepat—mengurangi rasa menunggu dan pekerjaan ulang.</p>

### Mengapa satu tugas di Studio memakan waktu lebih lama

Coding Agent lokal berhenti begitu selesai menulis kode untuk satu orang. Tugas standar di Studio mengotomatiskan seluruh jalur pengiriman tim di latar belakang (lihat [Alur kerja](../project/workflows.md)):

- **Alur pengiriman otomatis ujung ke ujung**: Menyiapkan branch terisolasi dan memuat skills serta memori proyek, menyusun rencana bila diperlukan, mengkode serta memperbaiki kegagalan pemeriksaan secara otomatis, menjalankan **tinjauan lintas model independen dari penyedia lain**, men-deploy pratinjau PR langsung, lalu melakukan pemeriksaan mandiri terhadap kriteria penerimaan dan menyusun laporan pengiriman.
- **Nilai yang diperoleh**: Waktu tunggu asinkron yang lebih lama per tugas memberikan eksekusi paralel tanpa perlu menunggui terminal dan keandalan pengiriman tingkat tim, sehingga manusia bisa berfokus pada desain dan penerimaan.
- **Cara mempercepat perubahan kecil**: Alihkan perubahan berisiko rendah (seperti teks atau label) ke alur kerja **Lightweight** pada properti tugas, dan aktifkan **No preview required** jika perubahan tidak memerlukan pratinjau UI langsung (lihat [Pratinjau PR](../configure/pr-previews.md)).

### Bangun fondasi dengan Coding Agent lokal, lalu terima di Studio

Tiap tahap pengembangan menuntut keseimbangan berbeda antara kecepatan umpan balik dan tata kelola:

- **Fondasi 0-ke-1 dan eksplorasi intensif**: Rangka arsitektur, tata letak halaman inti, dan prototipe cepat lebih efektif diiterasi secara langsung bersama Coding Agent lokal. Setelah fondasi berjalan, push ke repositori dan buka PR agar Studio menjalankan pemeriksaan otomatis, tinjauan independen, dan penerimaan lewat pratinjau PR langsung (lihat [Templat tugas penerimaan untuk PR yang sudah ada](#templat-tugas-penerimaan-untuk-pr-yang-sudah-ada)).
- **Iterasi berkelanjutan 1-ke-N dan kolaborasi tim**: Setelah fondasi stabil, jalankan fitur harian, perbaikan bug, dan pekerjaan paralel tim melalui siklus **My Sessions → My Tasks → Penerimaan pratinjau** di Studio. Anda juga dapat menghubungkan Coding Agent lokal melalui `nb-studio` untuk mengecek dan membuat tugas (lihat [Menggunakan Coding Agent lokal](../join/local-agent.md)).

### Pecah pekerjaan besar menjadi irisan bisnis yang dapat diterima secara mandiri

Hindari menumpuk satu modul penuh ke dalam satu tugas raksasa (PR terlalu besar, tinjauan berulang kali dikembalikan, pratinjau sulit diverifikasi) maupun memecah secara mekanis menurut lapisan teknis ("Tugas 1 backend, Tugas 2 frontend", yang membuat Tugas 1 tak bisa diverifikasi utuh di pratinjau sementara Tugas 2 menunggu).

- **Pecah berdasarkan alur vertikal yang bisa diuji utuh**: Usahakan tiap tugas menghasilkan irisan fitur lengkap berukuran kecil yang dapat didemokan dan diterima mandiri di pratinjau langsung.
- **Atur urutan dengan prasyarat, jalankan paralel hanya jika tidak bertabrakan**: Untuk bagian yang berurutan, atur **ketergantungan prasyarat** di properti tugas (lihat [Ajukan permintaan](../use/raise-a-request.md)), dan jalankan paralel hanya untuk tugas yang menyentuh berkas berbeda.

### Tangani banyak tugas kecil secara massal bersama Agen

Setelah satu putaran pengujian, sering muncul banyak perbaikan kecil (teks, perataan tampilan, filter tambahan). Alih-alih mengisi formulir dan memantau satu per satu secara manual, serahkan seluruh daftarnya kepada Agen di **My Sessions** (atau Coding Agent lokal yang terhubung lewat `nb-studio`):

- **Gabungkan perbaikan kecil di halaman atau modul yang sama ke dalam satu tugas**: Menghindari beberapa PR bersamaan yang menyentuh berkas sama sehingga memicu konflik merge berulang serta melipatgandakan waktu tinjauan dan build pratinjau.
- **Pecah item yang saling independen secara massal untuk eksekusi paralel**: Biarkan Agen menyusun deskripsi dan kriteria penerimaan lalu membuat tugas sekaligus, padukan perubahan berisiko rendah dengan alur kerja **Lightweight**, dan minta Agen di **My Sessions** merangkum status serta item yang menunggu penerimaan dari daftar tugas tertaut.

### Saat tugas terblokir, tanyakan solusinya kepada Agen di My Sessions

Ketika tugas masuk status **Blocked** dengan kartu **Needs you** dan Anda belum yakin soal dampak aturan bisnis, pilihan teknis, atau akar masalahnya, jangan membalas dengan pertanyaan terbuka di komentar tugas—setiap putaran tanya jawab di dalam tugas memicu orkestrasi ulang yang lama.

- **Konsultasi langsung dengan konteks tugas**: Klik **Ask Agent** di sudut kanan atas halaman tugas (otomatis memuat konteks tugas tersebut; lihat [Memantau progres](../use/follow-progress.md)), atau ketik `#<ID-tugas>` di sesi topik Anda untuk menarik tugas yang terblokir ke dalam diskusi.
- **Putuskan dulu, baru beri arahan**: Minta Agen di sesi membaca kode dan log eksekusi, menjelaskan hambatan, serta membandingkan opsi beserta untung ruginya; setelah Anda memutuskan, kirimkan keputusan yang tegas kembali ke tugas yang terblokir.

### Simpan aturan jangka panjang ke Skills, Basis Pengetahuan, dan Memori Proyek

Mengulang standar pengkodean dan batasan bisnis yang sama di setiap deskripsi tugas membuang waktu dan rawan terlewat. Simpan aturan berulang di tempat yang tepat agar tugas berikutnya langsung mewarisinya:

- **Standar kode, UI, dan tinjauan**: Simpan sebagai [Skills](../project/skills.md) lalu pasang sebagai skill tetap proyek agar tidak perlu diulang pada tiap tugas.
- **Kebijakan bisnis dan dokumen referensi jangka panjang**: Kelola di [Basis Pengetahuan](../project/knowledge-base.md) agar tim dan Agen berbagi sumber acuan yang sama dengan kontrol izin.
- **Batasan detail dan catatan penting dari pengembangan serta penerimaan**: Catat ke [Memori Proyek](../project/project-memory.md) bersama PR agar konteks tetap terjaga lintas penanggung jawab maupun model, lalu bersihkan entri usang secara berkala.

## Berkomunikasi di dalam tugas: arahan tegas vs pertanyaan terbuka

<p class="sbp-desc">Sebelum membalas di dalam tugas, tanyakan pada diri sendiri: "Apakah pesan ini mengandung pertanyaan terbuka atau pilihan yang belum diputuskan?" Jika ya, bawa dulu ke <strong>My Sessions</strong>.</p>

<div class="sbp-table-wrap">
  <table class="sbp-table">
    <thead>
      <tr>
        <th style="width:18%">Situasi</th>
        <th style="width:40%">Hindari (bertanya / mengobrol di tugas)</th>
        <th style="width:42%">Utamakan (putuskan di sesi, kirim arahan)</th>
      </tr>
    </thead>
    <tbody>
      <tr>
        <td>Interaksi UI</td>
        <td class="sbp-bad"><span class="sbp-mark-bad">✕</span>"Formulir pembuatan ini enaknya pakai dialog atau laci samping? Menurutmu mana yang lebih nyaman?"</td>
        <td class="sbp-good"><span class="sbp-mark-good">✓</span>"Ubah formulir pembuatan dari Dialog menjadi Sheet sisi kanan berukuran sedang dengan kolom tetap; tutup dan muat ulang daftar setelah berhasil dikirim."</td>
      </tr>
      <tr>
        <td>Bug di pratinjau</td>
        <td class="sbp-bad"><span class="sbp-mark-bad">✕</span>"Klik Simpan di pratinjau tidak terjadi apa-apa—apakah API gagal atau frontend tidak mengirimnya? Bisa tolong cek?"</td>
        <td class="sbp-good"><span class="sbp-mark-good">✓</span>Diagnosis dulu di <strong>My Sessions</strong>, lalu beri arahan: "Perbaiki tombol Simpan: tampilkan pesan validasi di bawah kolom yang tidak valid, dan kirim permintaan API hanya ketika form valid."</td>
      </tr>
      <tr>
        <td>Perubahan cakupan</td>
        <td class="sbp-bad"><span class="sbp-mark-bad">✕</span>"Sekalian bisa lihat apakah ekspor massal bisa ditambahkan? Kalau repot tidak usah dulu."</td>
        <td class="sbp-good"><span class="sbp-mark-good">✓</span>Putuskan di <strong>My Sessions</strong> apakah masuk tugas ini atau dipecah; jika masuk, nyatakan tegas: "Tambahkan tombol ekspor CSV di toolbar daftar yang hanya mengekspor baris terfilter dengan izin yang sama seperti tampilan daftar."</td>
      </tr>
      <tr>
        <td>Keputusan saat terblokir</td>
        <td class="sbp-bad"><span class="sbp-mark-bad">✕</span>"Ini sedang terblokir—di antara Opsi A dan Opsi B, mana yang dampaknya paling kecil ke API lama? Saya belum yakin."</td>
        <td class="sbp-good"><span class="sbp-mark-good">✓</span>Bandingkan opsi terlebih dahulu di <strong>My Sessions</strong>, lalu balas keputusannya: "Pilih Opsi A: pertahankan kolom API lama agar kompatibel ke belakang, buat kolom baru opsional, dan tambahkan unit test."</td>
      </tr>
    </tbody>
  </table>
</div>

## Templat deskripsi tugas yang siap pakai

### Templat tugas pengembangan standar

Setelah desain selesai tanpa butir terbuka di **My Sessions**, gunakan templat ini agar konteks utuh dan pemeriksaan mandiri di Gerbang 1 memiliki acuan yang jelas.

```markdown title="Templat tugas pengembangan standar (Markdown)"
## Latar belakang dan tujuan
- Masalah yang ingin diselesaikan dan hasil yang diharapkan (satu kalimat tentang nilai utamanya)

## Rencana implementasi (final, tanpa butir terbuka)
- Halaman / modul / API / tabel terdampak: sebutkan secara eksplisit (penanggung jawab non-teknis dapat meminta Agen sesi melengkapinya dari basis kode)
- Aturan bisnis inti dan logika interaksi (sepenuhnya ditetapkan, nol butir TBD):
  1. Aturan 1 (kolom utama, transisi status, izin)
  2. Aturan 2 (pesan validasi, kondisi kosong, kasus tepi)

## Di luar cakupan (Out of Scope)
- Sebutkan secara eksplisit hal yang tidak diubah untuk mencegah pelebaran cakupan

## Prototipe ringan (opsional, saat ada perubahan UI)
- Lampirkan prototipe satu halaman yang ringkas sesuai konvensi frontend proyek (untuk aplikasi NocoBase, gunakan komponen shadcn/ui dan token semantik)
- Jangan lampirkan PRD besar, arsip ZIP, atau tautan eksternal terbatas

## Kriteria penerimaan (pemeriksaan mandiri tugas + verifikasi pratinjau)
1. [Perilaku] Perilaku konkret yang dapat diverifikasi dan hasil yang diharapkan
2. [UI / konvensi] (Saat ada perubahan UI) Mengikuti konvensi frontend proyek pada tema dan layar sempit
3. [Kasus tepi / izin] Masukan tidak valid dan akses tanpa izin ditangani sesuai spesifikasi
4. [Pengiriman] Semua pemeriksaan wajib lulus dan lingkungan pratinjau dapat memverifikasi seluruh butir di atas
```

### Templat tugas penerimaan untuk PR yang sudah ada

Setelah implementasi dasar selesai di lokal bersama Coding Agent lokal lalu di-push sebagai PR, buat tugas penerimaan dengan struktur ini dan tautkan PR tersebut ke tugas agar Agen **menjalankan pemeriksaan, tinjauan lintas model independen, verifikasi pratinjau, dan perbaikan langsung di branch PR yang sudah ada tanpa membuat PR baru**:

```markdown title="Templat tugas penerimaan untuk PR yang sudah ada (Markdown)"
## PR yang sudah ada dan latar belakang
- Repositori dan PR tujuan: <repositori> #<nomor-PR> (branch: <branch-asal> -> <branch-tujuan>)
- Arahan eksekusi: Implementasi dasar sudah di-push ke PR ini; jalankan pemeriksaan, tinjauan lintas model independen, dan perbaikan langsung di branch PR ini—jangan buat branch baru atau mengimplementasikan ulang dari awal
- Tujuan: Satu kalimat yang menjelaskan masalah yang diselesaikan dan nilai bisnis PR ini

## Cakupan perubahan dan prasyarat verifikasi
- Halaman / modul / API / tabel terdampak: daftar area perubahan utama
- Prasyarat verifikasi dan titik masuk uji: variabel lingkungan atau data contoh yang dibutuhkan, halaman/menu awal, serta akun peran pengujian
- Sudah diverifikasi lokal: mis. unit test dan alur UI inti di lokal
- Fokus verifikasi Studio: mis. izin multi-peran, masukan tepi, dan pengujian pada pratinjau PR langsung

## Ketentuan tinjauan dan perbaikan
- Fokus tinjauan lintas model: ketepatan aturan bisnis, risiko eskalasi izin, kompatibilitas data dan regresi, konvensi kode dan UI proyek
- Penanganan temuan: Jika pemeriksaan wajib gagal atau tinjauan menemukan masalah pemblokir, perbaiki dan push langsung ke branch PR ini hingga seluruh pemeriksaan lulus dan pratinjau mencerminkan commit terbaru
- Di luar cakupan (Out of Scope): Sebutkan secara eksplisit bagian yang tidak perlu direfaktor pada PR ini

## Kriteria penerimaan (pemeriksaan mandiri tugas + verifikasi pratinjau)
1. [Perilaku] Alur bisnis inti dan hasil yang diharapkan untuk diverifikasi satu per satu
2. [Izin / kasus tepi] Uji visibilitas menu, cakupan data, dan pemblokiran aksi tak berizin memakai peran bisnis sebenarnya (bukan hanya admin)
3. [UI / konvensi] (Saat ada perubahan UI) Mengikuti konvensi frontend proyek pada tema dan layar sempit
4. [Pengiriman] Semua pemeriksaan wajib lulus, tinjauan independen tanpa temuan pemblokir, pratinjau PR dapat diakses lengkap dengan laporan pengiriman dan bukti verifikasi
```
