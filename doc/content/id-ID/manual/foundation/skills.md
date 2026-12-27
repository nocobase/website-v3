---
title: Skills
metaDescription: "Kelola paket Agent Skills berversi di NocoBase 3: pahami cara skill terpasang ke Agen Chat dan Agen Coding melalui lampiran global atau cakupan bisnis, edit langsung atau impor/ekspor arsip zip, serta bandingkan atau kembalikan versi dengan aman."
---

**Skills** memungkinkan tim mengemas SOP bisnis, kebijakan SLA, daftar periksa persetujuan, standar balasan pelanggan, serta skrip bantu agar [Agen bisnis](business-agents.md) online (baik Agen Chat maupun Agen Coding) selalu mengikuti aturan yang sama secara konsisten—tanpa perlu mengulang prompt di setiap percakapan atau mengubah kode sumber setiap kali kebijakan berubah.

- **Pengelolaan admin**: **System settings › AI › Skills** (`/main/settings/skills`)

![Daftar System settings › AI › Skills yang menampilkan nama skill, deskripsi, lencana lampiran global, jumlah file, versi, dan stempel waktu](https://static-docs.nocobase.com/v3/manual/foundation/agents/skills-list.webp)

## Cara skill terpasang ke agen bisnis

Di NocoBase 3, skill tidak diaktifkan satu per satu pada setiap halaman detail agen. Sebaliknya, skill diterapkan berdasarkan **cakupan** melalui dua cara:

1. **Lampiran global sekali klik (berlaku untuk setiap agen online)**:
   Buka halaman detail skill mana pun lalu aktifkan **Global attachment** di bagian **Attachments** (langsung tersimpan). Sejak saat itu:
   - Setiap percakapan **Agen Chat** baru yang dimulai dari panel chat akan otomatis memuat seluruh skill yang terpasang secara global;
   - Setiap eksekusi **Agen Coding** baru yang dikirim ke runtime akan menerima seluruh skill yang terpasang secara global secara bawaan.
   Skill yang terpasang secara global menampilkan lencana **Global** di daftar.
2. **Lampiran bertarget berdasarkan modul, proyek, atau entri khusus**:
   Jika suatu aturan hanya boleh berlaku dalam satu konteks—misalnya memuat `order-approval-check` khusus untuk entri pratinjau persetujuan pesanan, atau memuat konvensi khusus proyek hanya di dalam satu proyek atau direktori kerja—biarkan **Global attachment** tetap nonaktif, lalu minta agen coding Anda mengaitkan skill tersebut ke cakupan bisnis, proyek, atau titik masuk target. Semua kaitan aktif ditampilkan di bagian **Attachments** pada halaman detail skill.

### Prioritas dan pembacaan sesuai kebutuhan

- **Urutan penimpaan tiga lapis**: Ketika beberapa lapisan melampirkan skill dengan `name` yang sama, lapisan yang lebih spesifik akan menimpa lapisan yang lebih luas:
  ```text
  Global attachment → Cakupan bisnis (modul, proyek, atau entri khusus) → Workdir
  ```
- **Dimuat sesuai kebutuhan**: Agen online pertama-tama hanya melihat `name` dan `description` dari front matter `SKILL.md` setiap skill yang terpasang, lalu membaca isi lengkap atau file di `references/` dan `scripts/` hanya saat tugas membutuhkannya—sehingga aturan yang tidak relevan tidak membebani konteks prompt.

## Struktur paket dan batasan

Skills mengikuti standar direktori terbuka **Agent Skills** serta mendukung penyuntingan langsung di workbench maupun impor/ekspor `.zip` untuk pencadangan atau migrasi:

- **`SKILL.md` (wajib)**: Front matter YAML yang mendeklarasikan `name` unik (nama folder) dan `description` (memberi tahu agen kapan harus membacanya), diikuti instruksi lengkap (maksimal `200 KB`).
- **`references/`, `scripts/`, `assets/` (opsional)**: Tabel referensi, skrip bantu yang dapat dieksekusi, dan file templat (hingga 200 file pendukung, maksimal `5 MB` per file, total `20 MB` per skill, dan unggahan `.zip` maksimal `25 MB`). File dideduplikasi di [Penyimpanan file](file-storage.md); direktori kosong tidak disimpan.

## Riwayat versi, pengembalian, dan izin

- **Versi tak berubah & pengembalian aman**: Setiap penyimpanan atau impor zip membuat versi baru dengan deteksi konflik optimistik, dan agen online selalu membaca versi terbaru. Gunakan **Compare** untuk melihat perbedaan file demi file; **Restore** menyimpan snapshot pilihan sebagai versi baru `vN+1` tanpa menghapus riwayat di antaranya.
- **Pembagian peran**: Melihat, mengekspor, dan membandingkan memerlukan izin lihat skill; membuat, mengimpor, menghapus, serta mengubah lampiran global memerlukan izin kelola skill; sementara penyuntingan skill yang sudah ada dapat diberikan tambahan kepada pemilik domain melalui izin bisnis.

## Skills vs. Basis pengetahuan

- **[Skills](skills.md)**: Aturan dan prosedur yang memberi tahu agen *cara bekerja* (daftar periksa persetujuan, batasan balasan, format keluaran, skrip bantu), dibaca sesuai kebutuhan berdasarkan cakupan dan deskripsi.
- **[Basis pengetahuan](knowledge.md)**: Dokumentasi referensi yang dapat dicari oleh *manusia maupun agen* sesuai izin (kebijakan perusahaan, panduan produk, file PDF/Office), diambil dan dikutip sesuai kebutuhan.

## Minta agen coding Anda membuat dan mengaitkan skill

```prompt
Buat skill bisnis bernama order-approval-check yang menginstruksikan Agen Persetujuan kami untuk memeriksa secara berurutan apakah diskon melebihi 15%, apakah pelanggan memiliki faktur yang menunggak lebih dari 30 hari, dan apakah stok memenuhi tanggal pengiriman, lalu kembalikan blok terstruktur Ringkasan / Risiko / Rekomendasi dan jangan pernah menyetujui atau menolak atas nama penyetuju.
Jangan pasang secara global—kaitkan hanya ke entri Agen Persetujuan di halaman detail Persetujuan Pesanan.
```

## Dokumentasi terkait

- Konfigurasi asisten online yang membaca skill: [Agen bisnis](business-agents.md)
- Simpan kebijakan tim dan file referensi yang dapat dicari: [Basis pengetahuan](knowledge.md)
- Konfigurasi disk penyimpanan untuk aset skill: [Penyimpanan file](file-storage.md)
- Panduan pengembang untuk pengaitan cakupan skill: [Develop › Agents plugin](../../core/using-plugins/agents-and-knowledge/agents.md)
