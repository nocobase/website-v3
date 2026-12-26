---
title: "Model data"
description: "Tabel, field, dan nilai NocoCRM, cara rekaman saling berelasi, serta cara menambahkan field, mengubah opsi, dan menambahkan tabel."
---

Halaman ini menjelaskan tabel, field, relasi antarrekaman di NocoCRM, serta cara mengubah model data. Definisi field lengkap berada di `server/providers/crm/schema.ts` dalam repositori.

## Konvensi umum

- **Tabel**: masing-masing dari enam objek bisnis memiliki tabel sendiri: `crmLeads`, `crmCompanies`, `crmContacts`, `crmOpportunities`, `crmTasks`, `crmApprovals`.
- **Relasi**: rekaman saling merujuk melalui field ID. Basis data tidak menggunakan constraint foreign key; `CrmService` yang menjaga keutuhan relasi.
- **Definisi field**: berada di `schema.ts`. Formulir, daftar, validasi, dokumen API, serta impor dan ekspor semuanya dihasilkan dari definisi tersebut.
- **Field kustom**: field yang ditambahkan administrator ke perusahaan dan kontak melalui antarmuka. Definisinya disimpan di baris `customFields` pada `crmSettings`, nilainya berupa JSON di field `customFields` milik rekaman, dan tidak memerlukan migrasi; lihat [Field kustom](custom-fields.md).
- **Opsi**: juga berada di `schema.ts` dan tidak dapat ditambah atau dihapus melalui antarmuka; nama tampilannya berada di `client/locales/crm/`. AI memiliki salinan tersendiri untuk nama tahap peluang, topik persetujuan, status persetujuan, dan peran kontak peluang di `server/locales/crm-ai/texts/`.
- **Basis data**: SQLite secara bawaan; PostgreSQL dan MySQL juga didukung. Nama tabel dan kolom di basis data menggunakan garis bawah (underscore), misalnya `crm_leads` dan `owner_id`.

## Relasi antarrekaman

| Rekaman | Berelasi dengan | Field |
| --- | --- | --- |
| Kontak | Perusahaan | `companyId` |
| Peluang | Perusahaan, kontak yang terlibat | `companyId`, `contacts` |
| Persetujuan | Peluang | `opportunityId` |
| Tugas | Prospek, perusahaan, peluang | `leadId`, `companyId`, `opportunityId` |
| Prospek | Perusahaan, kontak, dan peluang hasil konversinya | `convertedCompanyId`, `convertedContactId`, `convertedOpportunityId` |
| Linimasa | Rekaman apa pun | `entity`, `recordId` |

## Objek bisnis

### Prospek

Prospek (`crmLeads`) menyimpan calon peluang atau calon pelanggan yang belum terkonfirmasi.

| Field | Deskripsi |
| --- | --- |
| `name`, `phone`, `email`, `linkedin`, `jobTitle`, `gender` | Nama kontak, nomor telepon, email, LinkedIn, jabatan, dan jenis kelamin |
| `company`, `website`, `industry`, `employees`, `annualRevenue`, `currency`, `country`, `state`, `city`, `address`, `companyDescription` | Nama perusahaan, situs web, industri, jumlah karyawan, pendapatan tahunan beserta mata uangnya, negara / wilayah, negara bagian / provinsi, kota, alamat, dan profil singkat |
| `message`, `attachments` | Pesan asli dan file lampiran |
| `source` | Sumber |
| `status`, `invalidReason` | Status: `New`, `Working`, `Nurturing`, `Converted`, `Invalid`; alasan tidak valid wajib diisi saat statusnya `Invalid` |
| `pooledAt` | Waktu prospek masuk ke pool prospek; prospek dengan `ownerId` kosong berada di dalam pool |
| `customFields` | Nilai field kustom milik perusahaan sekaligus kontak, yang masing-masing diteruskan saat prospek dikonversi |
| `convertedAt`, `convertedCompanyId`, `convertedContactId`, `convertedOpportunityId` | Waktu prospek dikonversi, serta ID perusahaan, kontak, dan peluang hasil konversinya |

### Perusahaan

Perusahaan (`crmCompanies`) menyimpan organisasi atau bisnis yang menjalin hubungan bisnis dengan Anda.

| Field | Deskripsi |
| --- | --- |
| `name`, `website`, `linkedin`, `industry`, `employees`, `annualRevenue`, `currency`, `country`, `state`, `city`, `address`, `description` | Nama perusahaan, situs web, LinkedIn, industri, jumlah karyawan, pendapatan tahunan beserta mata uangnya, negara / wilayah, negara bagian / provinsi, kota, alamat, dan profil singkat |
| `type` | Tipe: `Direct customer`, `Partner`, `Reseller`, `Other` |
| `source` | Sumber |
| `status`, `churnReason` | Status: `Prospect`, `Qualified`, `Customer`, `Inactive`, `Churned`; alasan berhenti (churn) wajib diisi saat statusnya `Churned`. Perusahaan hasil konversi prospek berstatus `Qualified`, lalu berubah menjadi `Customer` ketika salah satu peluangnya dimenangkan |
| `attachments` | File lampiran |
| `customFields` | Nilai field kustom |
| `signalsWatched`, `signalsCheckedAt` | Apakah sinyal perusahaan dipantau, dan kapan terakhir kali diperiksa |

### Kontak

Kontak (`crmContacts`) menyimpan orang-orang yang bekerja di perusahaan pelanggan.

| Field | Deskripsi |
| --- | --- |
| `name`, `phone`, `email`, `linkedin`, `jobTitle`, `gender` | Nama kontak, nomor telepon, email, LinkedIn, jabatan, dan jenis kelamin |
| `companyId`, `employed`, `primary` | Perusahaan, apakah orang tersebut masih bekerja di sana, dan apakah ia kontak utama perusahaan |
| `customFields` | Nilai field kustom |
| `source` | Sumber |

### Peluang

Peluang (`crmOpportunities`) menyimpan kesepakatan yang sedang berjalan atau sudah ditutup, dan melacak seluruh proses dari kontak awal hingga closing.

| Field | Deskripsi |
| --- | --- |
| `name` | Nama peluang |
| `companyId` | Perusahaan |
| `contacts` | Kontak di perusahaan beserta perannya dalam pengambilan keputusan peluang ini: `Decision maker`, `Champion`, `Evaluator`, `Influencer`, `End user`, `Blocker`, `Other` |
| `description`, `attachments` | Deskripsi dan file lampiran |
| `stage`, `lostReason`, `pauseReason`, `resumeAt`, `closedAt` | Tahap: `Initial contact`, `Qualification`, `Validation`, `Proposal`, `Negotiation`, `Contract`, `Won`, `Lost`, `Paused`. Alasan kalah wajib diisi saat tahapnya `Lost`; alasan jeda wajib diisi saat tahapnya `Paused`, dan tanggal lanjut dapat ditentukan. Tanggal penutupan dicatat saat tahap menjadi `Won` atau `Lost` |
| `amount`, `currency`, `expectedCloseAt` | Nilai, mata uang, dan perkiraan tanggal closing; mata uang mengikuti nilai bawaan pada pengaturan sistem |
| `source` | Sumber |
| `businessType` | Tipe bisnis: `New business`, `Expansion`, `Cross-sell`, `Renewal`, `Tender`, `Other` |

### Tugas

Tugas (`crmTasks`) menyimpan daftar pekerjaan yang harus dilakukan.

| Field | Deskripsi |
| --- | --- |
| `name` | Judul tugas |
| `status` | Status: `Not done`, `Completed`, `Cancelled` |
| `dueAt`, `completedAt` | Tenggat waktu dan waktu selesai |
| `leadId`, `companyId`, `opportunityId` | Prospek, perusahaan, dan peluang terkait |
| `internalParticipants` | Rekan kerja yang ikut serta |
| `description`, `result`, `attachments` | Deskripsi, hasil, dan file lampiran |

### Persetujuan

Persetujuan (`crmApprovals`) menyimpan permintaan persetujuan untuk suatu peluang.

| Field | Deskripsi |
| --- | --- |
| `name` | Judul persetujuan |
| `opportunityId` | Peluang terkait |
| `topic`, `description`, `attachments` | Topik, detail permintaan, dan file lampiran; topik: `Discount`, `Payment terms`, `Contract terms`, `Commitment`, `Other` |
| `approverId` | Orang yang mengambil keputusan; kosong saat permintaan masih menunggu, sementara tugas tertunda pada plugin Approvals mencatat siapa yang ditunggu |
| `status` | Status: `Draft`, `Pending approval`, `Approved`, `Rejected`, `Withdrawn` |
| `decisionComment`, `submittedAt`, `decidedAt`, `statusChangedAt` | Komentar keputusan, waktu pengajuan, waktu keputusan, dan waktu terakhir status berubah |
| `lifecycleVersion`, `lifecycleDefinition` | Versi proses peninggalan rilis terdahulu; tidak lagi digunakan |

<span id="common-fields"></span>
### Field umum

Keenam objek memiliki field berikut yang tidak dicantumkan pada tabel-tabel di atas. Setiap objek juga memiliki field `name`, tetapi maknanya berbeda untuk setiap objek dan telah dijelaskan pada tabel masing-masing.

| Field | Deskripsi |
| --- | --- |
| `id` | Kunci utama: string UUID 36 karakter, bukan angka auto-increment |
| `ownerId` | Penanggung jawab; hanya prospek yang boleh tidak memilikinya |
| `createdById`, `createdAt`, `updatedAt` | Pembuat, waktu pembuatan, dan waktu pembaruan |

### Opsi bersama

- **Sumber** (prospek, perusahaan, kontak, peluang): `Website`, `Marketing`, `Exhibition`, `Search engine`, `AI`, `Customer referral`, `Employee referral`, `Partner`, `Outbound`, `Other`.
- **Jumlah karyawan**: `1-10`, `11-50`, `51-200`, `201-500`, `501-1000`, `1001-5000`, `5000+`.
- **Industri**: 23 opsi.
- **Mata uang**: `USD`, `CNY`, `EUR`, `GBP`, `JPY`, `HKD`, `SGD`, `AUD`, `CAD`.

## Tabel lainnya

Selain keenam objek bisnis, NocoCRM memiliki tabel-tabel di bawah ini. Seluruh namanya diawali `crm`, dan menyimpan data linimasa, lampiran, pengaturan, rencana perubahan agen, sinyal perusahaan, WhatsApp, dan lainnya. Data mengenai pengguna, izin akses, email, tugas terjadwal, dan agen itu sendiri disimpan serta dikelola oleh plugin NocoBase sehingga tidak tercantum dalam tabel ini.

| Tabel | Isi |
| --- | --- |
| `crmHistory` | Linimasa: perubahan field, komentar dan balasan, kartu saran AI beserta statusnya, utas email, percakapan WhatsApp, sinyal perusahaan |
| `crmFiles`, `crmFileUploads` | Informasi file lampiran dan siapa yang mengunggahnya. Plugin File NocoBase menyimpan isi file pada drive penyimpanan; rekaman merujuk ke file ini lewat ID di `attachments`, dan file yang tidak dirujuk oleh rekaman mana pun selama 7 hari akan dibersihkan setiap pagi |
| `crmSettings` | Pengaturan dalam format baris kunci-nilai (key-value): baris `business` menyimpan pengaturan bisnis dan panduan bisnis, sedangkan baris `customFields` menyimpan definisi field kustom; baris lainnya menyimpan sakelar agen, model dan instruksi agen latar belakang, app secret WhatsApp, dan sebagainya |
| `crmUserPreferences` | Bahasa antarmuka yang terakhir kali digunakan setiap orang di NocoCRM, dicatat otomatis saat mereka membuka halaman; sistem memakainya saat memproses rekaman atas nama orang tersebut ketika mereka sedang tidak aktif |
| `crmPlans`, `crmPlanRows` | Rencana perubahan yang diusulkan agen dan dikonfirmasi pengguna, beserta setiap langkah di dalamnya |
| `crmAiWatches` | Tindak lanjut, saran persetujuan, atau persiapan tugas yang diminta percakapan agar dijalankan agen akan dicatat di sini hingga selesai; hasilnya kemudian dikirim kembali ke percakapan tersebut dan barisnya dihapus |
| `crmSignals`, `crmSignalChecks` | Sinyal yang ditemukan agen sinyal perusahaan (`Funding`, `Hiring`, `Executives`, `Major news`, `Risk`) serta catatan setiap pemeriksaan |
| `crmWa*` | Nomor WhatsApp, kontak beserta identitas WhatsApp-nya, percakapan, pesan, dan webhook yang diterima |

## Cara email dan WhatsApp berelasi dengan rekaman

- **Email**: pesan email sendiri disimpan di tabel milik plugin Mail dan tidak menunjuk ke rekaman NocoCRM. Setiap menit NocoCRM membaca kotak surat setiap anggota dan menulis satu entri `mail` per utas ke linimasa rekaman terkait: prospek yang belum dikonversi dan kontak dicocokkan berdasarkan alamat email, sedangkan perusahaan berdasarkan domain situs web. Jika sebuah kontak cocok, utas tersebut juga tampil pada perusahaannya dan pada peluang yang melibatkan kontak tersebut. Email yang dikirim dari sebuah rekaman juga dicatat sebagai tugas selesai.
- **WhatsApp**: kontak WhatsApp terhubung ke prospek atau kontak melalui `leadId` atau `contactId`, lalu dialihkan ke kontak baru saat konversi; setiap percakapan menulis satu entri `whatsapp` ke linimasa.

<span id="changing-the-data-model"></span>
## Mengubah model data

Setiap perubahan pada model data dimulai dari migrasi basis data, dengan aturan berikut:

- **Migrasi bersifat immutable**: migrasi yang sudah digabung menjadi bagian dari riwayat, dan perbaikan hanya boleh dilakukan melalui migrasi baru. Migrasi harus berdiri sendiri dengan menuliskan secara eksplisit setiap field, indeks, dan `down` pasangannya; `name` yang diekspor harus sama dengan nama file. Migrasi ditulis secara manual; tidak ada perintah generator.
- **Menjalankan migrasi**: jalankan `pnpm nocobase db apply`, atau mulai ulang `pnpm dev`. Selama migrasi belum digabung, Anda dapat menjalankannya ulang dengan `pnpm nocobase db redo`.
- **Jangan mengedit file hasil generate**: `database/main/collections/` dihasilkan otomatis dari migrasi.
- **Pengujian**: uji `up` dan `down` migrasi pada basis data nyata; lihat `tests/logic/ai-watches-migration.test.ts`.

Untuk panduan menulis migrasi, lihat [Membuat tabel dan menginisialisasi data](../../core/developing-apps/data-models-and-migrations.md).

<span id="add-a-field"></span>
### Menambahkan field

Untuk menambahkan field ke perusahaan atau kontak, periksa dulu apakah [field kustom](custom-fields.md) sudah memadai karena tidak memerlukan kode. Jika field memang harus dibuat di kode, ambil contoh penambahan field "Contract no." (`contractNo`) pada peluang:

1. **Tulis migrasi**: buat file di `database/main/migrations/` sesuai format penamaan yang ada, misalnya `202612010001_crm_opportunity_contract_no.ts`. Pada `up`, tambahkan field menggunakan `builder.alterCollection('crmOpportunities', ...)`; pada `down`, hapus field tersebut. Lalu jalankan migrasi.
2. **Tambahkan definisi field**: tambahkan field ke `definitions.opportunities.fields` di `server/providers/crm/schema.ts`, lengkap dengan tipe, status wajib diisi, dan opsinya; untuk menampilkannya di daftar, tambahkan juga ke `columns`. Setelah selesai, validasi server, dokumen API, formulir buat dan edit, kolom daftar, serta impor dan ekspor akan langsung menyertakannya.
3. **Aturan bisnis** (opsional): validasi lintas field ditulis pada cabang peluang di `CrmService.save`. Lempar `CrmError` dengan kode galat, lalu tambahkan pesan galatnya ke teks antarmuka.
4. **Halaman detail**: bagian detail pada halaman rekaman disusun secara manual. Tambahkan field ke grup detail peluang di `client/pages/crm-entity-detail.tsx`; ikon field berada di `client/components/crm/field-icons.tsx`.
5. **Teks**: tambahkan `contractNo: ['Contract no.', '合同编号']` ke `fields` di `client/locales/crm/index.ts`, lalu tambahkan entri yang sesuai ke 10 file bahasa lainnya.
6. **AI** (opsional): penangkapan formulir dan tindak lanjut peluang hanya mengisi field dalam daftar tetap. Agar AI mengenali atau memperbarui field ini, tambahkan ke daftar field di `opportunity-capture.ts` dan `opportunity-evaluation.ts`. Demikian pula, konversi prospek hanya menyalin field yang terdaftar; lihat `conversion.ts`.
7. **Pengujian**: untuk API, lihat `tests/logic/crm/records.test.ts`; untuk formulir dan halaman detail, lihat `tests/components/crm-form.test.tsx`.

Izin akses tidak perlu diubah: izin peran penjualan terhadap peluang mencakup semua field, sehingga field baru otomatis disertakan.

### Mengubah opsi

Opsi seperti sumber, tahap, status, dan tipe disimpan di `schema.ts` dan tidak memerlukan migrasi. Untuk menambah atau menghapus opsi, ubah opsi pada definisi field, `defaultSettings.options`, dan nama opsi di 12 file bahasa secara bersamaan. Untuk tahap peluang, topik persetujuan, atau status persetujuan, ubah juga nama yang digunakan AI (`stageNames`, `topicNames`, `statusNames`) di 12 file pada `server/locales/crm-ai/texts/`. Nilai lama pada rekaman yang sudah ada tidak berubah otomatis; tangani rekaman-rekaman tersebut sebelum menghapus suatu opsi.

Peran kontak peluang merupakan pengecualian: opsi ini tidak berada di `schema.ts`, melainkan ditulis terpisah di validasi server, formulir, halaman detail, dan prompt AI, dengan nama yang dipakai AI adalah `roleNames`. Untuk mengubahnya, kami menyarankan menyerahkan tugas ini kepada agen coding agar semua lokasi penggunaannya ditemukan.

### Menambahkan tabel

Tentukan terlebih dahulu jenis tabelnya:

**Hanya menyimpan data untuk fiturnya sendiri**, seperti tabel sinyal perusahaan (`crmSignals`) atau pekerjaan AI yang ditunggu percakapan (`crmAiWatches`):

1. Tulis migrasi yang membuat tabel menggunakan `builder.createCollection('crm<Name>', ...)`; nama tabel diawali `crm`.
2. Buat layanan di `server/providers/crm/` untuk membaca dan menulis tabel tersebut.
3. Jika halaman membutuhkannya, tambahkan API di `server/routes/`, daftarkan di `server/routes/crm.ts`, dan tambahkan path-nya ke `server/routes/crm-paths.ts` agar tercakup dalam pemeriksaan masuk akun.

**Jenis objek bisnis baru** yang memerlukan daftar, halaman detail, izin akses, serta impor dan ekspor, seperti prospek dan peluang. Perubahan ini berskala lebih besar:

1. Tulis migrasi yang membuat tabel lengkap dengan [field umum](#common-fields).
2. Tambahkan ke tipe `Entity` dan ke `definitions` di `schema.ts`. API, dokumen API, formulir, daftar, impor dan ekspor, serta sumber daya izin akses semuanya dihasilkan dari definisi ini.
3. Tambahkan nama bahasa Inggris dan parameter path-nya ke `objectNames` di `server/routes/schemas/records.ts`.
4. Tambahkan objek beserta ikonnya ke daftar halaman rekaman di `client/routes.ts`; bagian detail pada halaman detailnya disusun secara manual di `client/pages/crm-entity-detail.tsx`.
5. Objek ini akan otomatis muncul di daftar objek pada halaman pengaturan peran. Halaman-halamannya dimasukkan ke `crmPages` di `server/providers/crm/resources.ts`, dan pada sistem yang sudah berjalan, administrator juga perlu memberikan izinnya di **System settings › Roles & permissions**.
6. Tambahkan nama objek, field, dan opsinya ke 12 file bahasa.

Pencarian global, linimasa, Sales Expert, To decide, dan fitur lainnya juga menyimpan daftar keenam objek tersebut. Kami menyarankan menyerahkan pekerjaan ini kepada agen coding dan memintanya menjadikan objek yang sudah ada (misalnya persetujuan) sebagai acuan agar semua bagian yang perlu ditambahkan tercakup.
