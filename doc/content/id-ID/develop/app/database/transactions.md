---
title: Transaksi
metaDescription: "Tetapkan batas transaksi di NocoBase 3, gunakan savepoint bersarang serta callback afterCommit/afterRollback, tangani konflik 409 batasan unik dan optimistic-lock, serta bagi tanggung jawab antara transaksi, tanda terima idempotensi, kunci konkurensi, dan kunci migrasi."
---

Transaksi memastikan sekumpulan operasi pada koneksi basis data yang sama melakukan commit atau rollback secara bersamaan. Di bawah modifikasi konkuren atau percobaan ulang akibat timeout klien, transaksi saja tidak cukup: padukan transaksi dengan batasan unik basis data, pemeriksaan versi optimistic-lock, dan tanda terima idempotensi untuk menjaga konsistensi data.

## Menggunakan koneksi transaksi

Tempatkan pembacaan dan penulisan yang harus berhasil atau gagal bersama-sama di dalam satu transaksi, dan pastikan setiap operasi di dalam callback menggunakan koneksi transaksi `tx` yang diteruskan:

```ts
await db.transaction(async (tx) => {
  const orders = tx.repository('orders').withPolicy(orderPolicy);
  const customers = tx.repository('customers').withPolicy(customerPolicy);

  const order = await orders.findOne({ filter: { id: orderId } });
  if (!order) throw new Error('Pesanan tidak tersedia.');
  const customer = await customers.findOne({ filter: { id: customerId } });
  if (!customer) throw new Error('Pelanggan tidak tersedia.');

  await orders.updateOne({
    filter: { id: orderId },
    values: { customerId, updatedAt: new Date() },
  });
});
```

- **Jangan mencampur koneksi luar**: memanggil `db.repository()` atau `db.query()` dari luar di dalam transaksi akan berjalan di luar transaksi tersebut; menelan galat lalu kembali secara normal dapat menyebabkan commit parsial.
- **Teruskan `tx` ke bawah**: saat memecah layanan ke beberapa metode pembantu yang saling bekerja sama, teruskan `tx` sebagai parameter. Jangan pernah menyimpannya pada field singleton atau menyerahkannya ke pekerjaan latar belakang untuk dipakai ulang setelah transaksi selesai.
- **Transaksi bersarang otomatis membuat savepoint**: memanggil `tx.transaction(...)` di dalam transaksi secara otomatis membuat savepoint; melempar galat di dalam callback bagian dalam hanya melakukan rollback pada savepoint tersebut, sehingga transaksi luar dapat menangkap galat dan tetap melakukan commit atas perubahan lainnya.
- **Koneksi bernama dan batasan lintas koneksi**: gunakan `db.connection('analytics').transaction(...)` untuk koneksi bernama. Beberapa koneksi basis data **tidak** membentuk transaksi terdistribusi; lihat [Menghubungkan basis data eksternal](external-databases.md).
- **Isolasi cache saat perubahan skema**: hanya ketika transaksi memodifikasi skema tabel atau metadata, kirimkan `{ collectionCache: 'isolated' }` guna mencegah metadata yang belum di-commit mencemari cache bersama.

## Callback commit dan rollback

Ketika Anda perlu membatalkan validitas cache atau memberi tahu sistem hilir setelah transaksi di-commit, atau membersihkan sumber daya sementara saat rollback, daftarkan `afterCommit()` dan `afterRollback()` pada koneksi transaksi:

```ts
await db.transaction(async (tx) => {
  await tx.repository('orders').updateOne({
    filter: { id: orderId },
    values: { status: 'paid' },
  });

  tx.afterCommit(async () => {
    // Transaksi terluar sudah di-commit dan tx telah ditutup; jangan pernah memakai ulang tx di sini
    await invalidateOrderCache(orderId);
  });
});
```

- **`tx.afterCommit(callback)`**: berjalan hanya setelah transaksi terluar di-commit. Callback yang didaftarkan di dalam savepoint bersarang ikut di-commit bersama transaksi luar dan dibuang jika savepoint tersebut di-rollback. `transaction()` terluar menunggu seluruh callback `afterCommit` selesai sebelum resolve. Galat yang dilempar di dalam callback tidak membatalkan data yang sudah di-commit; jika Anda perlu menulis ke basis data lagi di dalam callback, buka transaksi baru melalui `db` luar.
- **`tx.afterRollback(callback)`**: menerima objek galat dan berjalan ketika transaksi atau savepoint pemiliknya melakukan rollback (termasuk kegagalan commit); diabaikan jika dipanggil di luar transaksi.

> **Callback commit bukan pengiriman yang andal**
>
> Email, panggilan HTTP eksternal, dan pesan asinkron tidak ikut di-rollback bersama basis data, dan crash proses dapat mencegah `afterCommit` dieksekusi. Jika pengiriman pada akhirnya wajib berhasil setelah data di-commit, tulis catatan keluar tertunda bersamaan dengan mutasi bisnis dalam transaksi yang sama (pola outbox), lalu biarkan [Pekerjaan latar belakang](../server/jobs.md) atau [Mesin status](../server/state-machine.md) yang dapat dipulihkan mengirimkannya secara asinkron.

## Transaksi dan konsistensi konkurensi

### Transaksi tidak menggantikan batasan bisnis

| Kebutuhan | Mekanisme yang diperlukan bersama transaksi |
| --- | --- |
| Kunci bisnis unik | Batasan unik basis data + penerjemahan konflik `409` |
| Referensi harus menunjuk ke catatan valid | Batasan foreign key dan aturan penghapusan yang sesuai aturan bisnis |
| Mencegah hilangnya pembaruan dari penulisan berikutnya | Optimistic lock `ifVersion` (`VERSION_CONFLICT`) atau kunci konkurensi |
| Mencegah penulisan ganda saat percobaan ulang timeout | Tanda terima `Idempotency-Key` pada koneksi yang sama |
| Hanya mengizinkan modifikasi catatan yang diotorisasi | Ikat `withPolicy()` pada Repository di dalam transaksi |

### Menangani konflik batasan unik dan optimistic-lock

Memeriksa duplikat sebelum menyisipkan tetap menyisakan celah balapan (race window) di bawah konkurensi. Andalkan batasan unik basis data sebagai pengaman akhir dan konversi pelanggaran menjadi HTTP `409` menggunakan `isUniqueConstraintViolation()` yang diekspor dari `@nocobase/db`:

```ts
import { isUniqueConstraintViolation } from '@nocobase/db';
import { ApiError } from '@nocobase/app-server/router';

try {
  await tx.repository('orders').withPolicy(policy).createOne({
    values: { orderNo, amount },
  });
} catch (error) {
  if (isUniqueConstraintViolation(error)) {
    throw new ApiError({
      status: 'ALREADY_EXISTS',
      reason: 'ORDER_NO_TAKEN',
      domain: 'orders',
      message: 'Pesanan dengan nomor ini sudah ada.',
    });
  }
  throw error;
}
```

`isUniqueConstraintViolation()` secara otomatis mengenali pelanggaran batasan unik di seluruh basis data yang didukung secara resmi (serta memeriksa rantai `cause` bersarang), sehingga Anda tidak perlu menulis pemeriksaan kode galat spesifik basis data secara manual.

Untuk bentrokan pembaruan optimistic-lock, Repository melempar `VERSION_CONFLICT`, yang dipetakan ke HTTP `409` (`ABORTED`); cukup biarkan galat tersebut merambat pada handler rute Anda (lihat [Rute](../server/routes.md)).

### Mencegah pengiriman ganda dengan tanda terima idempotensi

Terhadap percobaan ulang timeout jaringan atau klik kirim ganda yang tidak disengaja dari frontend, transaksi saja tidak dapat menghentikan permintaan bisnis yang sama tereksekusi dua kali. Rute penulisan Repository standar mengaktifkan perlindungan `Idempotency-Key` secara default. Untuk rute penulisan kustom, gunakan `executeIdempotentMutation()` dari `@nocobase/app-server/router` agar **catatan tanda terima dan penulisan bisnis melakukan commit atau rollback secara atomik di dalam transaksi `tx` yang sama** (kegagalan tidak meninggalkan tanda terima menggantung, dan pemutaran ulang konkuren otomatis membaca hasil yang menang). Lihat [Rute](../server/routes.md) untuk detail integrasi lengkap, format kunci, dan penyambungan formulir klien.

### Pembagian tanggung jawab dengan kunci konkurensi dan kunci migrasi

| Mekanisme | Apa yang dilindungi | Batasan dan titik masuk |
| --- | --- | --- |
| **Transaksi basis data** | Commit dan rollback atomik di beberapa pernyataan SQL pada satu koneksi | `db.transaction()`, khusus satu koneksi |
| **Batasan unik / optimistic lock** | Mencegah kunci bisnis duplikat dan hilangnya pembaruan konkuren | Batasan tabel + `ifVersion` |
| **Tanda terima idempotensi** | Mencegah percobaan ulang jaringan dan pengiriman ganda tereksekusi dua kali | `executeIdempotentMutation()` + `Idempotency-Key` |
| **Kunci konkurensi** | Menyerialisasi bagian kritis seperti sinkronisasi eksternal atau alokasi urutan | `@nocobase/app-plugin-concurrency`, dapat beralih ke backend Redis untuk deployment multi-instans; lihat [Kunci konkurensi](../server/concurrency.md) |
| **Kunci migrasi / seed** | Mencegah beberapa proses menjalankan migrasi skema atau inisialisasi secara bersamaan | `__nocobase_migration_lock` / `__nocobase_seed_lock`, dengan pengambilalihan otomatis saat usang kedaluwarsa; lihat [Migrasi basis data](migrations.md) |

## Dokumentasi terkait

- Operasi Repository berizin dan penguncian optimistik (`ifVersion`): [Membaca dan menulis dengan Repository](repositories.md)
- Peristiwa perubahan data di dalam transaksi dan setelah commit: [Event perubahan data](events.md)
- Kunci terdistribusi untuk bagian kritis di luar satu transaksi basis data: [Kunci konkurensi](../server/concurrency.md)
- Mutasi HTTP idempoten (`executeIdempotentMutation`) dan respons galat konflik: [Rute](../server/routes.md)
