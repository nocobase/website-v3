---
title: "Model data"
description: "Tabel-tabel NocoITAM, bidang utama beserta nilainya, cara catatan saling berelasi, serta cara menambahkan bidang dan tabel."
---

Halaman ini menjelaskan tabel-tabel dan bidang utama NocoITAM, serta cara mengubah model datanya. Tabel didefinisikan melalui migrasi di `database/main/migrations/`; `server/providers/itam/collections.ts` mencantumkan bidang dan aksi setiap tabel sebagaimana dilihat oleh sistem otorisasi.

Konvensi umum:

- **Primary key**: `id` bertipe string. Catatan yang dibuat saat aplikasi berjalan menggunakan UUID; catatan pada data awal (seed) menggunakan ID yang mudah dibaca seperti `cat-laptop` dan `loc-hq`.
- **Relasi**: catatan saling terhubung melalui bidang ID seperti `modelId` dan `locationId`. Basis data tidak menggunakan constraint foreign key; lapisan layanan yang menjaga integritas relasi.
- **Bidang umum**: sebagian besar tabel memiliki `createdById`, `createdAt`, dan `updatedAt`; perangkat, stok, lisensi software, dan dokumen bisnis juga memiliki penanggung jawab, `ownerId`.
- **Status**: status perangkat, pesanan pembelian (PO), perbaikan, tugas stock opname, dan penghapusan hanya berubah melalui transisi siklus hidup (lifecycle). Transisi didefinisikan di `server/lifecycles/`, dan setiap transisi dicatat.
- **Bidang tambahan (extended fields)**: `fieldTemplate` milik kategori mendefinisikan bidang tambahan untuk jenis aset tersebut, dan nilainya disimpan di `attributes` pada perangkat, stok, serta lisensi software; `attributes` milik model menjadi nilai bawaan untuk perangkat baru.
- **Bidang biaya**: harga, nilai buku, dan bidang sejenis hanya dikembalikan kepada peran yang diizinkan melihatnya; bidang-bidang ini ditandai sebagai bidang biaya pada tabel di bawah.
- **Basis data**: SQLite secara bawaan (`storage/itam.sqlite`); PostgreSQL dan MySQL juga didukung.

## Tabel

**Data referensi**

| Tabel | Isi | Bidang utama |
| --- | --- | --- |
| `categories` | Kategori dalam bentuk pohon | `parentId`; `appliesTo`, jenis aset: `device` perangkat, `accessory` aksesori, `consumable` bahan habis pakai, `component` komponen, `entitlement` lisensi software; `requiresSerial`, `assignableToPerson`; siklus penyusutan, garansi, penggantian, dan stock opname; `fieldTemplate`, bidang tambahan |
| `models` | Model | `categoryId`, `manufacturerId`, `code`, `specification`, gambar, `warrantyMonths`, `releaseDate`, `eolDate`, `eosDate`, `attributes` |
| `softwareProducts` | Produk software | `manufacturerId`, `categoryId`, `deliveryMethod`, `website` |
| `manufacturers` | Produsen | `website`, `supportUrl`, `supportPhone`, `supportEmail` |
| `vendors` | Vendor | `types`, kontak, telepon, email, alamat, situs web |
| `locations` | Lokasi dalam bentuk pohon | `parentId`, `type`, `address` |
| `departments` | Departemen dalam bentuk pohon | `parentId`, `managerId`, `positions` (daftar jabatan) |
| `onboardingKits` | Perlengkapan onboarding | `departmentId`, `position`, `items` (model, kategori, atau produk software beserta jumlahnya) |
| `people` | Karyawan | `employeeNo`, `email`, `departmentId`, `position`, `locationId` (lokasi kantor), `userId` (akun pengguna tertaut), `employmentStatus`: `pending` akan masuk, `active` aktif, `left` keluar; `hireDate`, `leaveDate`, `onboardingOwnerId` (penanggung jawab onboarding) |

**Aset**

| Tabel | Isi | Bidang utama |
| --- | --- | --- |
| `devices` | Perangkat, satu catatan per unit | `deviceNo`, `serialNo`, `modelId` (serta `categoryId` dan `manufacturerId` yang diambil dari model); `status`: `inStock` di stok, `inUse` dipakai, `onLoan` dipinjamkan, `inRepair` dalam perbaikan, `retired` pensiun, `pendingDisposal` menunggu penghapusan, `disposed` dihapus, `lost` hilang; `ownership`: `owned` milik sendiri, `leased` sewa, `borrowed` pinjam, `byod` perangkat pribadi karyawan; `assigneeType` dan `assigneeId`, ditetapkan ke orang, lokasi, atau perangkat; tanggal jatuh tempo reservasi dan peminjaman; `locationId`, `departmentId`, `vendorId`, `purchaseOrderId`; `warrantyEndDate`, `plannedReplacementDate`, `lastAuditedAt`; bidang biaya `purchasePrice`, `bookValue`, `depreciatedAmount` |
| `stockItems` | Aksesori, bahan habis pakai, dan komponen, satu catatan per batch | `kind`: `accessory`, `consumable`, `component`; `categoryId`, `modelId`, `locationId`; `totalQuantity`, `usedQuantity`, `minimumQuantity` (batas minimum) |
| `stockHoldings`, `stockMovements` | Pemegang stok, serta setiap stok masuk, pengeluaran, pengembalian, dan penyesuaian | `holderType`, `holderId`, `quantity`; `type` dan sumber pergerakan |
| `entitlements` | Lisensi software; lisensi permanen dan langganan berbagi satu tabel | `kind`: `perpetual` permanen, `subscription` langganan; `softwareProductId`; `licensingModel`: `perUser` per pengguna, `perDevice` per perangkat, `site` lisensi situs, `free` gratis; `seatCount`, `assignedCount`, `complianceStatus`: `compliant` patuh, `overAllocated` kelebihan alokasi, `idle` tak terpakai; `productKey` (melihatnya memerlukan izin terpisah); `startDate`, `expiryDate`, `maintenanceExpiryDate`; untuk langganan, `billingModel`, `billingCycle`, `autoRenew`; bidang biaya `unitPrice`, `annualCost` |
| `entitlementSeats` | Penetapan seat | `entitlementId`, `holderType` (orang atau perangkat), `holderId`, `account`, waktu penetapan dan pelepasan |

**Dokumen bisnis**

| Tabel | Isi | Bidang utama |
| --- | --- | --- |
| `purchaseOrders` | Pesanan pembelian (PO) | `orderNo`, `reason`, `ownerId` (penanggung jawab), `departmentId`, `vendorId`, `neededBy`, `expectedAt`; `status`: `draft` draf, `pendingApproval` menunggu persetujuan, `approved` disetujui, `rejected` ditolak, `ordered` dipesan, `partiallyReceived` diterima sebagian, `completed` selesai, `cancelled` dibatalkan; bidang biaya `estimatedTotal` |
| `purchaseOrderLines`, `purchaseReceipts` | Item baris pembelian dan setiap penerimaan barang | Untuk baris: `itemType`, `modelId` atau `softwareProductId`, `quantity`, `receivedQuantity`, bidang biaya `unitPrice`; perangkat, stok, atau lisensi software yang dibuat oleh penerimaan |
| `approvals` | Persetujuan pesanan pembelian dan penghapusan. Plugin Approvals menjalankannya, dan setiap hasilnya juga ditulis ke tabel ini | `subjectType`, `subjectId`, `amount`, `approverIds`, `status`: `pending`, `approved`, `rejected`, `withdrawn`; `comment` |
| `repairs` | Perbaikan | `repairNo`, `deviceId`, `method`, `vendorId`, `faultCategory`, `faultDescription`, `result`: `inProgress`, `repaired`, `unrepairable`, `replaced`, `cancelled`, `scrapped`; penawaran dan saran perbaiki-atau-ganti; bidang biaya `cost`, `quoteAmount` |
| `auditTasks`, `auditItems` | Tugas stock opname dan hasil untuk setiap perangkat | Untuk tugas: `scope`, `executorIds`, `status`; untuk item: lokasi, pengguna, dan status di daftar aset versus kondisi temuan, `result`, serta `resolution` |
| `disposals`, `disposalDevices` | Penghapusan dan perangkat di dalamnya | `disposalNo`, `method`, `reason`, `status`: `draft`, `pendingApproval`, `approved`, `rejected`, `executed`; penerima, metode penghapusan data; bidang biaya `bookValueTotal`, `proceeds`, `expenses` |

**Riwayat catatan dan lampiran**

| Tabel | Isi |
| --- | --- |
| `historyEvents` | Riwayat: setiap operasi dan komentar, beserta sumbernya (impor, tugas terjadwal, sinkronisasi perangkat, saran AI, usulan Asset Steward) |
| `changeLogs` | Perubahan tingkat bidang: nilai lama dan nilai baru |
| `allocations` | Setiap periode penugasan, peminjaman, pemindahan, atau pengembalian |
| `attachmentLinks`, `itamFiles` | Tautan antara lampiran dan catatan, serta informasi file; isi file disimpan oleh plugin File |
| `reminders` | Pengingat "Needs attention" di **Workbench**, dihitung ulang oleh pemeliharaan harian |

**Tabel lainnya**

| Tabel | Isi |
| --- | --- |
| `itamSettings` | Pengaturan dalam bentuk pasangan kunci-nilai: pengaturan bisnis, business guidance, sakelar agen |
| `numberSequences` | Nomor urut saat ini untuk setiap jenis penomoran |
| `managedDevices`, `deviceSyncRuns` | Catatan perangkat yang dilaporkan platform MDM (tertaut ke perangkat di daftar aset), serta setiap eksekusi sinkronisasi |
| `deviceSyncConnections`, `deviceSyncDismissals`, `deviceSyncExemptions` | Koneksi MDM yang disimpan di halaman (secret terenkripsi), selisih yang diabaikan, dan perangkat yang dikecualikan dari pengelolaan |
| `itamAgentRuns` | Setiap eksekusi agen latar belakang beserta sarannya |
| `itamPlans`, `itamPlanSteps` | Rencana yang diusulkan Asset Steward dan MDM difference follow-up yang menunggu konfirmasi manusia, beserta langkah-langkahnya |
| `receiptRuns`, `onboardingRuns` | Setiap pembacaan untuk penerimaan dari surat jalan, dan setiap eksekusi pemilihan perlengkapan bagi karyawan baru |
| `demoRecords` | Catatan yang dibuat oleh data demo, digunakan untuk menghapusnya saat data dibersihkan |

Pengguna, peran, percakapan, skills, layanan model, alur persetujuan, notifikasi, pengaturan tabel, tugas terjadwal, dan transisi siklus hidup disimpan serta dikelola oleh plugin NocoBase sehingga tidak tercantum pada tabel di atas.

<span id="change-the-data-model"></span>
## Mengubah model data

**Periksa dulu apakah bidang tambahan sudah cukup**: jika Anda hanya perlu mencatat beberapa informasi tambahan pada satu jenis aset—seperti kapasitas memori dan penyimpanan laptop—edit **Extended fields** kategori tersebut di **Reference data › Categories**; tidak perlu mengubah kode. Tipe bidang yang tersedia adalah Text, Number, Date, Select, dan Yes / no, dan bidang dapat dibuat wajib diisi. Bidang yang sudah memiliki nilai hanya dapat disembunyikan, tidak dapat dihapus.

Jika kode memang perlu diubah, setiap perubahan model data dimulai dengan migrasi basis data:

- **Migrasi tidak boleh diubah**: migrasi yang sudah digabungkan (merged) adalah catatan sejarah, sehingga perbaikan hanya boleh dilakukan melalui migrasi baru. Migrasi harus berdiri sendiri, menuliskan setiap bidang dan indeks beserta `down` yang sesuai; nilai `name` yang diekspor harus sama dengan nama filenya.
- **Menjalankan migrasi**: jalankan `pnpm nocobase db apply`, atau mulai ulang `pnpm dev`. Selama migrasi belum digabungkan, Anda dapat mengulangnya dengan `pnpm nocobase db redo`.
- **Jangan ubah file hasil generasi**: `database/main/collections/` dihasilkan otomatis dari migrasi.
- **Pengujian**: uji fungsi `up` dan `down` migrasi pada basis data nyata.

Untuk cara menulis migrasi, lihat [Membuat tabel dan menginisialisasi data](../../core/developing-apps/data-models-and-migrations.md).

**Menambahkan bidang**, dengan contoh bidang perangkat baru:

1. **Tulis migrasi**: buat file di `database/main/migrations/` mengikuti format nama file yang ada; tambahkan bidang menggunakan `builder.alterCollection('devices', ...)` dan hapus kembali di `down`.
2. **Otorisasi**: tambahkan bidang ke `fields` tabel tersebut di `server/providers/itam/collections.ts`; jika berupa harga atau sejenisnya, tambahkan juga ke bidang biaya. Izin peran yang sudah tersimpan mencantumkan bidang-bidangnya secara eksplisit, jadi daftarkan juga bidang baru tersebut di `ADDED_FIELDS` pada `server/providers/itam/reconcile-grants.ts`, agar peran di sistem yang sudah ada dapat melihatnya.
3. **API**: terima bidang tersebut pada validasi API di `server/routes/itam/` (untuk perangkat, `device-schemas.ts`) dan pada layanan yang bersangkutan.
4. **Halaman**: tambahkan ke definisi bidang di `client/lib/itam/` serta ke formulir, daftar, dan halaman detail yang sesuai.
5. **Teks**: tambahkan nama bidang ke 12 file bahasa di `client/locales/`.
6. **Impor** (opsional): untuk mendukung impor CSV, tambahkan bidang ke `IMPORT_SPECS` di `server/providers/itam/imports.ts`.
7. **Pengujian**: uji API dalam kondisi sudah masuk, belum masuk, dan tanpa izin.

> [!NOTE]
> Saat Anda menghapus atau mengganti nama bidang, tulis juga migrasi yang memperbarui izin peran yang tersimpan. Plugin otorisasi memeriksa setiap izin tersimpan saat aplikasi dimulai, dan aplikasi tidak dapat berjalan jika ada izin yang merujuk ke bidang yang tidak ada.

**Mengubah status dan transisi**: siklus hidup didefinisikan di `server/lifecycles/`. Catatan yang sudah ada merujuk pada versi 1 definisi tersebut, jadi jangan ubah versi 1; untuk mengubah status, transisi, atau syaratnya, tambahkan versi baru dan arahkan catatan baru untuk menggunakannya.

**Menambahkan tabel**: tulis migrasi untuk membuat tabel, tulis layanan di `server/providers/itam/` untuk membaca dan menulisnya, lalu tambahkan API di `server/routes/itam/` yang melakukan pemeriksaan masuk dan izinnya sendiri. Jika berupa objek bisnis baru, tambahkan juga ke `collections.ts`—yang menjadi sumber daftar operasi pada halaman pengaturan peran—serta ke setiap file bahasa. Perubahan seperti ini menyentuh banyak tempat, sehingga kami menyarankan menyerahkannya kepada agen coding agar mengikuti jenis objek yang sudah ada sebagai acuan, dengan memanfaatkan `AGENTS.md` untuk menemukan semua bagian yang perlu ditambahkan.
