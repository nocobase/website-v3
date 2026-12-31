---
title: Definisi
metaDescription: "Struktur definisi persetujuan: tata letak direktori, file JSON inti, aturan data dan izin, node alur, ekspresi cabang, penugasan departemen, dan format pengujian otomatis."
---

Setiap persetujuan berupa sekumpulan file teks di bawah `approvals/<key>/` dalam repositori aplikasi, dengan nama direktori sebagai key-nya. Setelah menyunting file, jalankan `pnpm nocobase approvals check` untuk memvalidasi setiap file lengkap dengan nomor baris dan pointer JSON; jadikan output pemeriksaan tersebut sebagai acuan utama.

## Struktur paket dan file inti

Di repositori aplikasi, setiap persetujuan berada di bawah `approvals/<key>/`, dengan nama direktori sebagai key uniknya. Saat meninjau pull request atau memeriksa tampilan Code hanya-baca di desainer Pro, gunakan peta berikut untuk melihat bagian yang terpengaruh oleh suatu perubahan:

| File atau direktori | Fitur atau tab desainer terkait | Yang perlu diperiksa saat meninjau |
| --- | --- | --- |
| `approval.json` | Informasi dasar (nama, ikon, kategori, templat judul, field ringkasan, urutan formulir bawaan) | Field yang digunakan pada templat judul harus terlihat di setiap langkah |
| `model.json` | Field formulir (jenis field, opsi, validasi, relasi, lampiran) | Field baru secara bawaan bersifat hanya-baca di langkah berikutnya; periksa field rahasia |
| `flow.json` | Kanvas alur (node, cabang, aturan penangan, metode persetujuan, tindakan yang diizinkan) | Periksa batas cabang, aturan penangan, dan apakah ada `key` node yang berubah |
| `permissions.json` | Tab Fields pada node (tersembunyi, hanya-baca, dapat diedit, wajib per langkah) | Pastikan field rahasia disembunyikan pada langkah terbatas dan node tembusan |
| `locales/<lang>.json` | Label terlokalisasi (nama, judul field, opsi, nama langkah) | Pastikan key pada lokal bawaan lengkap; pertahankan key yang ada saat mengganti nama node |
| `env.json` | Pengguna tertentu (khusus akun pengembangan dan pengujian) | Pastikan tidak ada akun pengguna produksi yang di-commit ke repositori |
| `hooks/` | Event (`hooks/<moment>.ts`) | Periksa tabel bisnis yang dibaca/ditulis, momen pemicu, dan perilaku sinkronisasi eksternal |
| `tests/` | Kasus pengujian otomatis dan fixture | Pastikan aturan bisnis utama dan batas izin tercakup |
| `notifications.json` | Tab Notifications di Pro (penimpaan tingkat persetujuan) | Khusus Pro; verifikasi penerima, kanal, dan visibilitas field |
| `steps/` | Tab Interface pada node di Pro (halaman formulir kustom) | Khusus Pro; pastikan tidak ada field wajib yang terlewat |

Edisi Community mencakup file definisi persetujuan inti dan event dasar (baca/tulis basis data utama dan panggilan server sinkron). Mendaftarkan plugin Pro (`@nocobase/app-plugin-approvals-pro`) menambahkan penimpaan notifikasi tingkat persetujuan (`notifications.json`), halaman formulir kustom (`steps/`), penulisan balik basis data eksternal dan event asinkron, serta opsi alur lanjutan seperti pemungutan suara, transfer, penambahan penanda tangan, deduplikasi, dan pengalihan ke admin saat penangan kosong. Paket yang memanfaatkan ekstensi Pro ini memerlukan plugin Pro agar lolos validasi dan dapat diimpor.

```text
approvals/
  expense-claim/
    approval.json        Nama, ikon, kategori, judul permohonan, dan field ringkasan
    model.json           Field formulir permohonan
    flow.json            Node, cabang, penangan, dan tindakan yang diizinkan
    permissions.json     Izin field per langkah
    locales/<lang>.json  Teks terlokalisasi
    env.json             Pengguna tertentu (khusus akun pengembangan dan pengujian)
    hooks/<moment>.ts    Opsional: event
    lib/*.ts             Opsional: fungsi bantu murni bersama untuk hook dan halaman
    tests/               Opsional: kasus pengujian otomatis dan fixture
    notifications.json   Opsional, Pro: penimpaan notifikasi tingkat persetujuan
    steps/<node>.tsx     Opsional, Pro: halaman formulir kustom
```

Dengan `@nocobase/app-plugin-approvals-pro` terdaftar, paket persetujuan juga dapat menggunakan `notifications.json`, `steps/`, serta pengaturan seperti `mode: "vote"`, `settings.dedupe`, `onEmpty: "admin"`, `actions.transfer`, `actions.addSigner`, dan `notifications` di tingkat node. Jika aplikasi target tidak mengaktifkan Pro, hapus sepenuhnya file dan key tersebut (termasuk yang bernilai `false`) agar validasi dan impor berhasil.

- **`approval.json`**: mendeklarasikan `name` (wajib), `icon` (nama ikon Lucide), `category`, `title` (field yang direferensikan dengan `{{field}}` harus terlihat pada langkah start, resubmit, serta setiap langkah approve, handle, dan cc; `{{applicant.nickname}}` adalah satu-satunya placeholder pemohon yang didukung), `summary` (disarankan paling banyak tiga), `refKey` opsional (misalnya `"purchases:{{orderNo}}"`), dan `startFormOrder`.
- **`model.json`**: mendeklarasikan array `fields` yang terurut (`name`, `type`, ditambah `interface`, `ui`, dan `validation` opsional):
  - Nilai bawaan mendukung `{{today}}`, `{{now}}`, dan `{{actor.id}}` (untuk `belongsTo` yang menargetkan `users`).
  - Validasi mendukung `minimum` / `maximum`, `minLength` / `maxLength` / `pattern`, `minItems` / `maxItems`, dan `nullable: false` (wajib diisi bahkan saat menyimpan draf).
  - Pilihan tunggal menggunakan `type: "enum"`, multi-pilih menggunakan `type: "json"` dengan `interface: "multiSelect"`; relasi mendukung `belongsTo` (cuplikan), `hasOne`, dan tabel anak; lampiran menggunakan `belongsTo` / `hasMany` yang menargetkan `files`.
- **`permissions.json`**: mengatur setiap field tingkat atas per kolom (`start`, `resubmit`, serta setiap key node `approve`, `handle`, dan `cc`) menjadi `hide` (bawaan), `read`, `edit`, atau `req` (`cc` hanya menerima `hide` / `read`). Perbarui kolom saat menambah atau mengganti nama node.
- **`locales/<lang>.json`**: menyimpan terjemahan pasangan key-nilai datar per bahasa, dimulai dari lokal bawaan aplikasi (bawaan `en-US`); key lokal bawaan yang direferensikan `flow.json` namun tidak ditemukan akan gagal dengan `LOCALE_KEY_MISSING`.
- **`env.json`**: menyimpan nama pengguna pengembangan/pengujian untuk entri `{ "type": "env" }` (`start.users` dan `nodes.<key>.users`) dan tidak memengaruhi hash definisi; nama pengguna yang tidak cocok saat impor dicatat di bawah `unknownUsers`.

### Penimpaan file notifikasi tingkat paket

<span class="edition-badge professional" title="Tersedia di edisi Professional dan Enterprise">Professional+</span>

Di dalam paket persetujuan, timpa pengaturan bawaan aplikasi di tingkat persetujuan melalui `notifications.json` (`events`) atau per node melalui `notifications` di `flow.json` (penimpaan node diprioritaskan di atas penimpaan persetujuan). Pertahankan key lokalisasi yang ada saat mengganti nama atau memindahkan node agar penimpaan tetap terhubung; memerlukan `@nocobase/app-plugin-approvals-pro`.

## Aturan data, izin, dan lingkungan

### Penyimpanan terpisah dan cuplikan data bisnis

Permohonan persetujuan menyimpan datanya sendiri secara terpisah, sehingga Anda tidak perlu membuat tabel bisnis terlebih dahulu. Ketika sebuah field merujuk ke rekaman bisnis (seperti pelanggan atau pesanan pembelian yang sudah ada), pengajuan permohonan akan menyimpan cuplikan rekaman tersebut pada saat diajukan; perubahan pada rekaman bisnis di kemudian hari tidak mengubah permohonan yang sudah diajukan atau selesai.

Field lampiran file memerlukan [penyimpanan file](../server/file-storage.md) yang aktif dengan disk penyimpanan bawaan.

### Izin field yang ditegakkan di server

Field mana yang dapat dilihat atau diedit pada setiap langkah ditegakkan langsung di server, bukan sekadar disembunyikan di browser:

- **Konsisten di formulir dan API**: field tersembunyi tidak pernah dikirim ke klien untuk langkah tersebut, dan field hanya-baca tidak dapat diubah melalui permintaan API.
- **Konsisten pada judul dan ringkasan**: field yang direferensikan di templat judul permohonan harus terlihat pada langkah mulai, pengajuan ulang, serta setiap langkah persetujuan, penanganan, dan tembusan. Field yang disembunyikan dari suatu langkah tidak pernah muncul pada kartu ringkasan langkah tersebut.
- **Konsisten di notifikasi**: ketika templat notifikasi merujuk ke field formulir, field yang tersembunyi dari penerima akan dihilangkan dari pesan.

### Isolasi lingkungan untuk alur dan penangan

Definisi alur persetujuan berpindah melintasi lingkungan pengembangan, staging, dan produksi melalui kode atau paket ekspor, sedangkan penangan aktual dikelola per lingkungan:

- **Utamakan peran**: saat anggota tim bergabung atau berpindah posisi, perbarui keanggotaan peran tanpa mengubah atau merilis ulang alur.
- **Jangan simpan akun nyata di Git**: `env.json` di repositori sebaiknya hanya berisi akun pengembangan dan pengujian. Pengiriman tidak pernah menimpa penangan yang sudah dipilih secara online; pengiriman hanya mengisi langkah yang masih kosong.
- **Batasan penugasan departemen dan atasan**: pemeriksaan offline dan build repositori tidak memuat plugin departemen, dan ID departemen berbeda di setiap lingkungan. Kelola persetujuan yang menugaskan berdasarkan departemen atau atasan di desainer Pro pada lingkungan target, bukan melalui build repositori.

## Node alur, ekspresi cabang, dan penugasan departemen

`flow.json` mendeklarasikan `start` (`allUsers`, `initiators`, `draft`), `settings` global (`withdraw`, `onApplicant`, `onEmpty`, dan `dedupe` di Pro), serta pohon `nodes` yang terurut:

```json
{
  "start": { "allUsers": true, "draft": true },
  "settings": { "withdraw": "beforeFirstAction" },
  "nodes": [
    {
      "key": "mgr",
      "type": "approve",
      "name": "node.mgr",
      "assignee": { "type": "env" },
      "actions": { "return": ["applicant"] }
    },
    {
      "key": "big",
      "type": "branch",
      "name": "node.big",
      "branches": [
        {
          "key": "over1k",
          "name": "br.big.over1k",
          "when": "values.amount > 1000",
          "nodes": [
            {
              "key": "fin",
              "type": "approve",
              "name": "node.fin",
              "assignee": { "type": "env" },
              "actions": { "return": ["applicant", "previous"] }
            }
          ]
        },
        { "key": "other", "name": "br.big.other", "else": true, "nodes": [] }
      ]
    },
    { "key": "cc", "type": "cc", "name": "node.cc", "to": [{ "type": "env" }] }
  ]
}
```

- **Node dan mode**: `key` harus unik di seluruh pohon, diawali huruf kecil, dan tetap stabil. Jenis node bawaan adalah `approve`, `handle`, `branch`, dan `cc`; `approve` dan `handle` mendukung `mode: "any"` (bawaan), `"all"` (tambahkan `sequential: true` untuk persetujuan berurutan), dan `"vote"` di Pro (`passCount` / `passPercentage`).
- **Pengaturan tindakan**: `actions` pada node menerima `approveNeedsComment`, `reject`, `rejectNeedsComment`, `doneNeedsComment`, `return` (`applicant` / `previous` / node yang pernah dilewati), `transfer` dan `addSigner` (`next` / `back`) di Pro, serta tindakan kustom di bawah `extensions`.
- **Cabang kondisi**: setiap cabang memiliki ekspresi `when` atau `else: true` (tepat satu `else`, diletakkan paling akhir). Ekspresi mendukung `values.<field>`, `applicant.<field>`, `steps.<key>.outcome`, perbandingan, `and`/`or`/`not`, `in [...]`, dan aritmetika tanpa pemanggilan fungsi; kesalahan evaluasi menghasilkan `false`.
- **Format penangan**: `{ "type": "role", "params": { "roles": ["finance"] } }`, `{ "type": "env" }`, atau `{ "type": "users", "params": { "userIds": ["12"] } }` (`cc` juga menerima `{ "type": "applicant" }`; Pro menambahkan `envScope` dan field pengguna di formulir).

Saat plugin departemen aktif, aplikasi yang sedang berjalan dan `approvals check` tanpa `--offline` mendukung penangan berbasis organisasi (`check --offline`, `approvals test`, `approvals build`, dan `pnpm build` tidak memuat plugin departemen, sehingga paket dengan penugasan departemen tidak lolos pemeriksaan offline/build; didokumentasikan di bawah untuk meninjau definisi yang diekspor):

| `type` | `params` | Siapa yang menangani |
| --- | --- | --- |
| `department.leaders` | `{ "from": "subject", "up": 0, "onVacant": "ascend" }` | Kepala departemen utama pemohon (atau `up` tingkat di atasnya); `onVacant`: `ascend` / `stop` |
| `department.leaders` | `{ "departmentIds": ["<dept ID>"] }` | Kepala departemen tertentu |
| `department.members` | `{ "from": "subject", "up": 0, "includeDescendants": true }` | Anggota departemen utama pemohon (opsional menyertakan subdepartemen) |
| `department.members` | `{ "departmentIds": ["<dept ID>"], "includeDescendants": true }` | Anggota departemen tertentu (opsional menyertakan subdepartemen) |
| `department.subjectSuperiors` | `{ "level": 1, "type": "department" }` | Atasan tingkat ke-N dari pemohon; `type: "direct"` memprioritaskan atasan langsung (plugin departemen Enterprise) |

`department.subjectLeaders` hanya dipertahankan untuk definisi lama; gunakan `department.leaders` pada alur baru.

## Format pengujian otomatis

Setiap kali Agen lokal atau online membuat atau memperbarui persetujuan, Agen mengubah aturan bisnis menjadi kasus pengujian otomatis lalu menjalankannya:

- **Eksekusi terisolasi**: pengujian berjalan pada basis data SQLite sementara tanpa menyentuh data aplikasi yang sedang berjalan, dan panggilan layanan eksternal menggunakan fixture tiruan alih-alih menghubungi sistem nyata.
- **Yang perlu ditinjau**: Anda tidak perlu membaca file pengujian secara langsung. Pastikan setiap aturan inti memiliki kasus uji yang lulus untuk batas cabang (di bawah, sama dengan, di atas), penangan langkah, izin field tersembunyi dan dapat diedit, tembusan dan notifikasi, serta penulisan data bisnis untuk hasil yang cocok maupun tidak cocok.

Setiap file `tests/*.test.json` berjalan di basis data SQLite sementara yang terisolasi. `tests/fixtures/people.json` mendefinisikan aktor pengujian, peran, dan penimpaan `env`; `tests/fixtures/documents.json` menyimpan payload formulir yang dapat digunakan ulang:

```json
{
  "title": "A claim over $1,000 goes to finance",
  "steps": [
    { "action": "submit", "values": { "title": "Conference trip", "expenseType": "travel", "amount": 1850, "expenseDate": "2026-12-18" } },
    { "action": "approve", "as": "mike" },
    { "expect": "pendingExactly", "tasks": { "fin": ["fiona"] } }
  ]
}
```

- **Tindakan (`action`, dengan `as` bawaan ke pemohon)**: `submit`, `save`, `resubmit`, `withdraw`, `cancel`, `terminate`, `approve`, `reject`, `complete`, `return` (`target`: `applicant` atau key node), `markRead`, `executeAction` (tindakan kustom), dan `resumeNode` (node kustom); Pro menambahkan `transfer`, `assign`, `addSigners`, dan `opine`. Lampirkan `expectError` (misalnya `{ "reason": "FIELD_NOT_WRITABLE", "field": "amount" }`) untuk menguji kegagalan yang diharapkan.
- **Asersi (`expect`)**: `path` (`startable`/`nodes`/`assignees`), `pendingExactly`, `document` (`status`/`title`/`refKey`/`data`/`revision`), `visible`, `copies`, `notices`, `calls`, `writes`, dan `precheck`.
