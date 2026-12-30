---
title: Panduan praktik terbaik
metaDescription: Pisahkan My Sessions dan My Tasks secara tegas, ikuti alur tiga langkah desain, eksekusi, dan penerimaan, serta siapkan deskripsi tugas mandiri untuk NocoBase Studio.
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

Tanpa gerbang persetujuan berbelit atau serah terima manual—pengembangan harian diringkas menjadi tiga langkah jelas (lihat [Pratinjau PR](../configure/pr-previews.md) dan [Penerimaan dan merge](../use/accept.md)):

<div class="sbp-steps">
  <div class="sbp-step">
    <div class="sbp-step-num">01</div>
    <div class="sbp-step-body">
      <div class="sbp-step-head">
        <div class="sbp-step-title">Desain solusi bersama Agen</div>
        <span class="sbp-badge sbp-badge-primary">My Sessions</span>
      </div>
      <p>Diskusikan kebutuhan, batasan, dan rencana implementasi bersama Agen di <strong>My Sessions</strong>, serta lampirkan prototipe ringan sesuai konvensi frontend NocoBase jika menyangkut perubahan UI. <strong>Pastikan rencana implementasi sudah lengkap tanpa butir terbuka</strong> sebelum menyusun ringkasan mandiri, kriteria penerimaan, dan memulai tugas.</p>
    </div>
  </div>
  <div class="sbp-step">
    <div class="sbp-step-num">02</div>
    <div class="sbp-step-body">
      <div class="sbp-step-head">
        <div class="sbp-step-title">Eksekusi oleh Agen</div>
        <span class="sbp-badge sbp-badge-info">My Tasks</span>
      </div>
      <p>Mulai tugas agar Lead Agent mengoordinasikan pengkodean, pemeriksaan, dan build pratinjau secara otomatis. Hindari obrolan santai selama eksekusi—jika tugas masuk status <strong>Blocked</strong> atau perlu penyesuaian di tengah jalan, balas dengan arahan spesifik; selesaikan persoalan rumit di <strong>My Sessions</strong> terlebih dahulu.</p>
    </div>
  </div>
  <div class="sbp-step">
    <div class="sbp-step-num">03</div>
    <div class="sbp-step-body">
      <div class="sbp-step-head">
        <div class="sbp-step-title">Penerimaan berbantuan Agen</div>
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
          <p>Verifikasi halaman dan alur bisnis nyata di <strong>lingkungan pratinjau</strong>; manfaatkan Agen di <strong>My Sessions</strong> untuk mendiagnosis kasus tepi, lalu merge setelah terkonfirmasi.</p>
        </div>
      </div>
    </div>
  </div>
</div>

## Empat pedoman penting untuk desain solusi

<p class="sbp-desc">Batas atas kualitas eksekusi ditentukan oleh kualitas masukan dari langkah 1. Jaga keempat aturan ini:</p>

<div class="sbp-grid-2">
  <div class="sbp-rule">
    <div class="sbp-rule-head">
      <span class="sbp-rule-num">Aturan 01</span>
      <div class="sbp-rule-title">Jangan tinggalkan konteks apa pun</div>
    </div>
    <p>Setiap tugas berjalan mandiri dan tidak dapat menebak kesepakatan tersirat dari sesi jika tidak dituliskan dalam deskripsi tugas.</p>
    <div class="sbp-dodont">
      <div><span class="sbp-ok">Lakukan</span>Buat deskripsi mandiri: tujuan, cakupan, di luar cakupan, dan kriteria penerimaan.</div>
      <div><span class="sbp-no">Hindari</span>Menulis judul satu baris sambil berharap tugas menebak sendiri aturan dan batasannya.</div>
    </div>
  </div>
  <div class="sbp-rule">
    <div class="sbp-rule-head">
      <span class="sbp-rule-num">Aturan 02</span>
      <div class="sbp-rule-title">Tuntaskan rencana tanpa butir terbuka; hindari dokumen besar &amp; ZIP</div>
    </div>
    <p>Putuskan semua pilihan tanpa menyisakan butir TBD sebelum memulai. Tulis logika inti, aturan kolom, dan kriteria penerimaan langsung di isi tugas, maksimal ditemani prototipe ringan.</p>
    <div class="sbp-dodont">
      <div><span class="sbp-ok">Lakukan</span>Cantumkan rencana final langsung di isi tugas (nol TBD) + prototipe satu halaman yang ringan.</div>
      <div><span class="sbp-no">Hindari</span>Memulai dengan pertanyaan yang belum selesai atau melempar dokumen tebal maupun arsip <code>.zip</code>.</div>
    </div>
  </div>
  <div class="sbp-rule">
    <div class="sbp-rule-head">
      <span class="sbp-rule-num">Aturan 03</span>
      <div class="sbp-rule-title">Jangan menempelkan tautan eksternal mentah</div>
    </div>
    <p>Runtime terisolasi tidak memiliki sesi login pribadi Anda untuk membuka tautan terbatas, dan dokumen eksternal bisa berubah sewaktu-waktu.</p>
    <div class="sbp-dodont">
      <div><span class="sbp-ok">Lakukan</span>Pahami referensi eksternal di <strong>My Sessions</strong> terlebih dahulu lalu tempelkan kesimpulan final ke isi tugas.</div>
      <div><span class="sbp-no">Hindari</span>Menempelkan URL wiki, dokumen, atau Figma sebagai satu-satunya spesifikasi tugas.</div>
    </div>
  </div>
  <div class="sbp-rule">
    <div class="sbp-rule-head">
      <span class="sbp-rule-num">Aturan 04</span>
      <div class="sbp-rule-title">Ikuti konvensi frontend NocoBase pada prototipe</div>
    </div>
    <p>Selaraskan prototipe dengan sistem UI yang ada sejak awal agar terhindar dari gaya yang timpang, komponen buatan sendiri yang berlebihan, dan revisi berulang.</p>
    <div class="sbp-pills" aria-label="Konvensi frontend NocoBase">
      <span class="sbp-pill">Komponen shadcn/ui</span>
      <span class="sbp-pill">Token semantik</span>
      <span class="sbp-pill">Satu aksi utama di PageHeader</span>
      <span class="sbp-pill">DataTable + menu baris …</span>
      <span class="sbp-pill">Sheet / Dialog / AlertDialog</span>
    </div>
    <div class="sbp-dodont">
      <div><span class="sbp-ok">Lakukan</span>Gunakan ulang tata letak, komponen standar, dan token tema agar implementasi mengalir mulus.</div>
      <div><span class="sbp-no">Hindari</span>Membuat gaya khusus yang bertabrakan dengan bagian lain aplikasi.</div>
    </div>
  </div>
</div>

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
    </tbody>
  </table>
</div>

## Templat deskripsi tugas yang siap pakai

<p class="sbp-desc">Setelah desain selesai tanpa butir terbuka di <strong>My Sessions</strong>, gunakan templat ini agar konteks utuh dan pemeriksaan mandiri di Gerbang 1 memiliki acuan yang jelas.</p>

```markdown title="Templat deskripsi tugas (Markdown)"
## Latar belakang dan tujuan
- Masalah yang ingin diselesaikan dan hasil yang diharapkan (satu kalimat tentang nilai utamanya)

## Rencana implementasi (final, tanpa butir terbuka)
- Halaman / modul / API / tabel terdampak: sebutkan secara eksplisit
- Aturan bisnis inti dan logika interaksi (sepenuhnya ditetapkan, nol butir TBD):
  1. Aturan 1 (kolom utama, transisi status, izin)
  2. Aturan 2 (pesan validasi, kondisi kosong, kasus tepi)

## Di luar cakupan (Out of Scope)
- Sebutkan secara eksplisit hal yang tidak diubah untuk mencegah pelebaran cakupan

## Prototipe ringan (opsional)
- Lampirkan prototipe satu halaman yang ringkas sesuai konvensi frontend NocoBase (shadcn/ui, token semantik, tata letak standar)
- Jangan lampirkan PRD besar, arsip ZIP, atau tautan eksternal terbatas

## Kriteria penerimaan (pemeriksaan mandiri tugas + verifikasi pratinjau)
1. [Perilaku] Perilaku konkret yang dapat diverifikasi dan hasil yang diharapkan
2. [UI / konvensi] Mengikuti konvensi frontend NocoBase di tema terang/gelap dan layar sempit
3. [Kasus tepi / izin] Masukan tidak valid dan akses tanpa izin ditangani sesuai spesifikasi
4. [Pengiriman] Pemeriksaan wajib lulus dan lingkungan pratinjau dapat memverifikasi seluruh butir di atas
```

<div class="sbp-summary" aria-label="Ringkasan singkat">
  <div class="sbp-summary-item">
    <strong>My Sessions = Berpikir &amp; memutuskan</strong>
    <span>Bahas kebutuhan, telusuri masalah, matangkan rencana, dan bantu penerimaan di sini.</span>
  </div>
  <div class="sbp-summary-item">
    <strong>My Tasks = Sub-agen eksekusi</strong>
    <span>Kirim hanya rencana final dan arahan konkret—tanpa obrolan bebas atau pertanyaan terbuka.</span>
  </div>
  <div class="sbp-summary-item">
    <strong>Masukan bersih = Benar sejak awal</strong>
    <span>Nol butir terbuka, konteks lengkap, tanpa arsip besar atau tautan mentah, prototipe sesuai aturan UI NocoBase.</span>
  </div>
</div>
