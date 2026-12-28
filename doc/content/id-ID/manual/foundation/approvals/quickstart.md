---
title: Mulai cepat
description: Bangun persetujuan klaim biaya dengan Community. Jelaskan kepada Agen, aktifkan, lalu ajukan dan setujui satu permohonan. Pasang Pro saat dibutuhkan.
---

Bangun persetujuan klaim biaya menggunakan edisi Community, mulai dari membuat dan mengaktifkannya hingga satu permohonan selesai disetujui. Sebelum memulai, siapkan:

- Sebuah aplikasi NocoBase 3 beserta direktori sumbernya, ditambah Agen yang dapat bekerja di direktori tersebut, seperti Claude Code atau Codex.
- Akun di dalam aplikasi: administrator, karyawan, manajer, peninjau keuangan, dan staf utang usaha (accounts payable).

Hasilnya sesuai dengan aplikasi contoh [approvals-expense-claim](https://github.com/nocobase/docs-examples-v3/tree/3123e46257239b0e93dac66ae5ea7091bddb4d24/apps/approvals-expense-claim), sehingga Anda dapat membandingkannya di setiap langkah.

## Jelaskan kebutuhan Anda kepada Agen

Di dalam direktori sumber aplikasi, kirimkan permintaan berikut kepada Agen, dan ganti nama pengguna sesuai akun yang ada di aplikasi Anda:

```prompt
Buat persetujuan klaim biaya. Karyawan mengisi judul, jenis biaya (perjalanan, makan, atau perlengkapan kantor), nominal dalam dolar AS, tanggal, dan deskripsi. Manajer menyetujui terlebih dahulu. Jika nominal di atas 1.000 dolar, keuangan menyetujui berikutnya. Setelah disetujui, kirim tembusan ke bagian utang usaha. Manajernya adalah mike, keuangannya adalah fiona, dan utang usahanya adalah carol.
```

Agen akan mengaktifkan plugin Approvals, membuat persetujuan, menjalankan pemeriksaan dan pengujian, lalu mengembalikan:

- nama persetujuan serta temuan dari pemeriksaan dan pengujian;
- detail yang belum disebutkan di prompt dan diisi mengikuti praktik umum;
- keputusan yang masih memerlukan konfirmasi manusia, seperti siapa penangan pada langkah tertentu.

Terakhir, minta Agen me-restart aplikasi, dan persetujuan baru akan muncul di manajemen persetujuan.

Untuk mengaktifkan plugin saja, cukup katakan "Aktifkan plugin Approvals untuk saya". Jika ingin menjalankan perintah sendiri, lihat [Pasang dan daftarkan secara manual](../../../core/using-plugins/approvals/index.md).

## Aktifkan persetujuan

V1 dari persetujuan baru otomatis menjadi versi saat ini, tetapi persetujuan tersebut belum aktif sehingga orang lain belum bisa memulainya:

1. Sebagai administrator, buka **System settings › Approvals** dan, pada tab Flows, buka persetujuan yang baru saja dibuat (Expense claim pada contoh).
2. Periksa field, alur, dan penangannya.
3. Klik **Enable** di bagian header.

![Tab Flows di manajemen persetujuan, menampilkan kategori, versi saat ini, dan status setiap persetujuan](https://static-docs.nocobase.com/v3/manual/foundation/approvals/admin-flows-20261225.webp)

## Selesaikan satu permohonan

1. Masuk sebagai karyawan, buka **Approvals** di menu utama, klik **Start an approval**, lalu pilih klaim biaya.
2. Isi formulir, periksa langkah dan penangan yang tampil di sebelah kanan, lalu klik **Submit**.

   ![Formulir pengajuan klaim biaya, dengan langkah bernomor untuk nominal saat ini di sebelah kanan](https://static-docs.nocobase.com/v3/manual/foundation/approvals/start-form-20261225.webp)

3. Masuk sebagai manajer, buka permohonan di **Waiting for me**, tulis komentar, lalu klik **Approve**.
4. Jika nominal di atas 1.000 dolar, setujui sekali lagi sebagai akun keuangan.
5. Kembali ke akun karyawan, **Started by me** menampilkan permohonan tersebut telah disetujui. Bagian utang usaha dapat melihatnya di **Copied to me**.

Selanjutnya, pelajari cara [merancang alur dengan Agen](design-with-agent.md) untuk skenario bisnis nyata, atau cara [mengirimkan persetujuan ke lingkungan lain dengan Git](versions.md#git-delivery).

<span id="install-pro-optional"></span>
## Pasang Pro (opsional)

<span class="edition-badge professional" title="Tersedia di edisi Professional dan Enterprise">Professional+</span>

Pasang Pro saat Anda memerlukan desainer, Agen online, pengalihan, delegasi, atau pencetakan. Siapkan:

- lisensi komersial NocoBase;
- [registri paket komersial yang sudah dikonfigurasi](../../operations/upgrade.md#beralih-ke-professional-atau-enterprise) di mesin tempat Agen berjalan. Administrator harus mengatur token secara langsung dan tidak pernah mengirimkannya kepada Agen.

Lalu beri tahu Agen:

```prompt
Pasang plugin Pro Approvals untuk saya.
```

Setelah restart, Pro telah aktif apabila tombol **New approval** muncul di **System settings › Approvals**. Persetujuan dan permohonan yang sudah ada tetap terjaga.

### Simulasikan pengajuan di desainer

Lanjutkan dengan persetujuan klaim biaya yang dibuat di atas untuk mencoba desainer visual dan simulasi uji coba milik Pro:

1. Buka persetujuan klaim biaya di **System settings › Approvals** untuk masuk ke desainer alur, lalu tinjau langkah manajer dan cabang keuangan berdasarkan nominal.

   ![Diagram pada tab Flow design: tinjauan manajer dan tinjauan keuangan berdasarkan nominal, dengan pengaturan node mulai di sebelah kanan](https://static-docs.nocobase.com/v3/manual/foundation/approvals/designer-flow-20261225.webp)

2. Klik **Simulate** di bagian header, pilih akun karyawan sebagai pemohon, lalu masukkan `1500` sebagai nominal. Pastikan jalur di sebelah kanan melewati tinjauan manajer dan keuangan. Ubah nominal menjadi `800` dan pastikan jalur hanya melewati manajer. Simulasi tidak membuat permohonan nyata.

   ![Simulasi pengajuan: setelah data dimasukkan, langkah dan penangan yang dilalui akan ditampilkan](https://static-docs.nocobase.com/v3/manual/foundation/approvals/approvals-sim-20261225.webp)

### Tambahkan kemampuan Pro dengan Agen online

Agen online memerlukan model chat. Pertama, [tambahkan layanan dan aktifkan model chat](../models.md#setup-and-operational-essentials) di **System settings › AI › Model services**. Agen baru secara bawaan belum memiliki izin manajemen persetujuan, sehingga administrator juga perlu membukanya di **System settings › AI › Agents**, memilih **Custom scope** pada bagian **Action permissions**, lalu mencentang "View approval flows" dan "Manage approval flows"; lihat [Izin dan batasan Agen online](design-with-agent.md#online-agent-permissions-and-limits). Setelah itu, gunakan Agen online langsung di browser untuk menambahkan kemampuan Pro ke persetujuan yang ada:

1. Di desainer klaim biaya, klik **Ask Agent** lalu kirimkan:

   ```prompt
   Ubah batas tinjauan keuangan menjadi 1.500 dolar dan izinkan keuangan menambahkan penandatangan saat meninjau.
   ```

2. Karena V1 sudah memiliki permohonan, Agen online menyalinnya menjadi draf V2 dan menjalankan pengujian. Di desainer, verifikasi nomor versi, kondisi nominal yang diperbarui, serta langkah keuangan yang bertanda `Changed`.

   ![Draf V2 di desainer, dengan penanda pada nomor versi, kondisi nominal, dan tinjauan keuangan](https://static-docs.nocobase.com/v3/manual/foundation/approvals/agent-review-version-20261226.webp)

3. Tinjau hasil pengujian lalu klik **Use this version** untuk mengaktifkan V2. Ketika keuangan membuka tugas tertunda di pusat persetujuan, tindakan Pro seperti **Transfer** dan **Add signer** tersedia di bawah menu **More** pada kartu tugas.

   ![Kartu tugas Pro di pusat persetujuan dua panel: menu More menyediakan Transfer, dan tindakan kustom atau Add signer muncul saat diaktifkan pada langkah tersebut](https://static-docs.nocobase.com/v3/manual/foundation/approvals/task-more-menu-20261225.webp)

## Langkah selanjutnya

- Rancang dan kembangkan alur persetujuan bersama Agen lokal atau daring: [Merancang dengan Agen](design-with-agent.md)
- Konfigurasikan formulir, kondisi, penangan, dan notifikasi node secara visual: [Desainer alur](designer.md)
- Ajukan permohonan, proses tugas, dan cetak dokumen dalam operasional harian: [Pusat persetujuan](center.md)
