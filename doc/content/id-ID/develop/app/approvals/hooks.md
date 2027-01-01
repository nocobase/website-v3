---
title: Event
metaDescription: "Momen pemicu dan batas kemampuan event persetujuan, menulis event baca/tulis data bisnis, penulisan balik basis data eksternal, dan mendaftarkan fungsi server."
---

Secara default, persetujuan hanya membaca dan menulis permohonannya sendiri. Saat Anda memerlukan validasi aturan bisnis sebelum pengajuan, pembaruan tabel bisnis setelah disetujui, atau sinkronisasi sistem eksternal, definisikan event (`hooks/<moment>.ts`) di dalam paket persetujuan.

> [!NOTE]
> Edisi Community mendukung penulisan dan eksekusi event dasar untuk membaca/menulis tabel basis data utama atau memanggil fungsi server sinkron, serta menampilkan tampilan Events hanya-baca di Desain alur. Pro menambahkan pembuatan event lewat Agen online, penulisan balik basis data eksternal, dan pemanggilan layanan eksternal asinkron.

## Momen pemicu dan batas kemampuan

Hook melekat pada titik-titik penting dalam siklus hidup persetujuan dan terbagi menjadi dua jenis—hook **intersepsi** (memvalidasi atau menghitung sebelum menyimpan; kegagalan memblokir tindakan dan menampilkan pesan kesalahan) serta hook **pasca** (membaca atau menulis tabel bisnis maupun memicu panggilan eksternal setelah menyimpan):

| Momen | Jenis | Kapan dijalankan |
| --- | --- | --- |
| Sebelum ajukan / ajukan ulang | Intersepsi | Memvalidasi aturan bisnis atau menghitung field non-edit untuk langkah tersebut |
| Setelah ajukan / ajukan ulang | Pasca | Menjalankan penulisan data bisnis setelah permohonan disimpan (seperti menahan anggaran) |
| Setelah memasuki node | Pasca | Saat node persetujuan, penanganan, atau tembusan dicapai dan tugas atau tembusan dibuat |
| Sebelum menangani tugas | Intersepsi | Memvalidasi atau menghitung sebelum tindakan penangan disimpan |
| Setelah menangani tugas | Pasca | Setelah tindakan tugas selesai (termasuk setujui otomatis, alihkan, tambah penandatangan, atau tugaskan) |
| Setelah meninggalkan node | Pasca | Saat node berakhir atau terhenti akibat dikembalikan, ditolak, ditarik kembali, atau dihentikan |
| Setelah permohonan berakhir | Pasca | Saat permohonan selesai dengan status disetujui, ditolak, dibatalkan, atau dihentikan |

Hook beroperasi dalam batasan ketat berikut:

- **Tidak dapat mengubah perutean**: hook tidak dapat mengubah rute alur, penangan, atau status permohonan. Node cabang kondisi dan sub-alur tidak memiliki hook. Node persetujuan paralel menjalankan `node.<key>.afterEnter` miliknya sendiri (sebelum `afterEnter` cabang, termasuk ketika tidak ada cabang yang berpartisipasi) dan `node.<key>.afterLeave` (`ctx.outcome`: `approved`, `rejected`, `returned`, `skipped`, atau `cancelled`), sambil menolak `beforeAct` dan `afterAct` (setiap node persetujuan cabang tetap memiliki keempat hook langkah).
- **Konsistensi transaksi**: hook basis data utama berjalan di dalam transaksi basis data tindakan persetujuan dan berbagi anggaran batas waktu 3 detik untuk seluruh hook sinkron dalam satu tindakan. Kegagalan atau batas waktu habis akan melakukan rollback seluruh tindakan.
- **Batasan keamanan**: hook berjalan di dalam sandbox server tanpa akses sistem file atau jaringan bebas, namun memegang hak istimewa basis data tingkat sistem pada tabel non-persetujuan (penulisan massal dibatasi maksimal 200 baris). Menulis atau mengimpor kode hook memerlukan izin berisiko tinggi **Edit approval code** (`approvalFlows.flows/code`)—berikan hanya kepada administrator sistem.

### Pengaruh penarikan kembali dan pembatalan terhadap data bisnis

Saat meminta Agen menahan anggaran atau inventaris ketika pengajuan dan melepaskannya jika permohonan tidak lolos, perhatikan perbedaan antara **Withdraw** dan **Cancel request**:

- **Withdraw**: pemohon menarik kembali permohonan untuk direvisi. Permohonan belum berakhir, sehingga hook "setelah permohonan berakhir" tidak dijalankan. Mengajukan ulang akan memicu hook sebelum/setelah ajukan kembali, jadi ingatkan Agen agar tidak menahan kuota dua kali.
- **Cancel request**: pemohon membatalkan permohonan secara permanen. Tindakan ini mengakhiri permohonan dan menjalankan hook "setelah permohonan berakhir" satu kali sehingga kuota yang ditahan dapat dilepaskan (hal yang sama berlaku untuk penolakan dan penghentian oleh administrator).

## Menulis event serta membaca atau menulis data bisnis

Hook persetujuan dieksekusi di dalam sandbox server terbatas tanpa akses sistem file atau jaringan. Baca atau tulis tabel basis data utama secara langsung melalui `ctx.db.repository(...)`, tulis balik ke basis data eksternal melalui `outbox` di Pro, atau daftarkan fungsi server di aplikasi dan panggil melalui `ctx.fn` atau `ctx.enqueue`.

Letakkan setiap hook di `approvals/<key>/hooks/<moment>.ts` dan lakukan default export `defineHook(...)` dari `@nocobase/app-plugin-approvals/hooks`. Hook berjalan di dalam transaksi basis data tindakan persetujuan saat ini dan melakukan rollback seluruh tindakan jika gagal.

```ts
// approvals/expense-claim/hooks/afterEnd.ts
import { defineHook } from '@nocobase/app-plugin-approvals/hooks';
import type { Values } from '../approval-env';

export default defineHook<Values, 'afterEnd'>({
  id: 'record-claim',
  title: 'hook.claim.title',
  description: 'hook.claim.description',
  kind: 'write',
  when: { outcome: ['approved'] },
  async run(ctx) {
    await ctx.db.repository('expenseRecords').createOne({
      values: {
        documentId: ctx.document.id,
        applicantId: ctx.document.applicant.id,
        title: ctx.values.title,
        amount: ctx.values.amount,
        spentOn: ctx.values.expenseDate,
      },
    });
  },
});
```

- **Metadata dan tipe**: jaga agar `id` unik dan stabil; `title` dan `description` adalah key lokalisasi; `kind` bernilai `validate`, `compute`, `write`, `function`, atau `custom`. Tipe seperti `Values` dihasilkan dari `model.json` dan `flow.json`; letakkan fungsi bantu murni bersama di `lib/*.ts`.
- **Momen**: hook intersepsi adalah `beforeStart` dan `node.<key>.beforeAct` (dapat memanggil `ctx.reject({ field, message })` atau menghitung field non-edit); hook pasca adalah `afterStart`, `node.<key>.afterEnter`, `node.<key>.afterAct`, `node.<key>.afterLeave`, dan `afterEnd`. Saring `afterLeave`/`afterEnd` berdasarkan `outcome`, serta `beforeAct`/`afterAct` berdasarkan `action`.
- **Nama hasil tarik kembali vs. pembatalan**: mengeklik **Withdraw** menjalankan `afterLeave` node saat ini dengan `outcome: 'cancelled'` tanpa menjalankan `afterEnd`, dan pengajuan ulang menjalankan kembali `beforeStart`/`afterStart`; mengeklik **Cancel request** mengakhiri permohonan dan menjalankan `afterEnd` satu kali dengan `outcome: 'withdrawn'`.
- **Akses basis data**: `ctx.db.repository(<table>)` mendukung `findOne`, `findMany`, `count`, dan `exists`; hook pasca juga mendukung `createOne`, `updateMany`, `upsertOne`, `deleteMany` (termasuk `{ increment }` / `{ decrement }` atomik), serta `ctx.writeBack(...)`. Penulisan massal mewajibkan filter dan gagal di atas 200 baris yang cocok; tabel persetujuan tidak dapat diakses; utamakan nama tabel statis agar dialog aktivasi Pro tidak menampilkan `*`. Di Pro, periksa koneksi, tabel, dan field yang tersedia melalui `nocobase-app approvals data options --json`.

## Penulisan balik basis data eksternal dan panggilan eksternal

Saat menulis ke basis data eksternal atau memanggil sistem eksternal (melalui fungsi server yang didaftarkan oleh developer), beri tahu Agen perilaku kegagalan yang dibutuhkan bisnis:

| Kebutuhan bisnis | Mekanisme | Perilaku saat kegagalan eksternal | Edisi |
| --- | --- | --- | --- |
| Membaca atau menulis tabel basis data utama aplikasi | Akses repositori transaksional | Di-rollback bersama tindakan persetujuan | Community |
| Layanan eksternal wajib berhasil sebelum persetujuan berlanjut | Fungsi server sinkron | Memblokir dan melakukan rollback tindakan persetujuan; pelaku melihat kesalahan | Community |
| Menulis ke basis data eksternal, atau pesan tidak boleh hilang | Penulisan balik eksternal / antrean asinkron | Persetujuan selesai; dicoba ulang otomatis 3 kali, lalu menampilkan "External sync failed" di aktivitas agar administrator dapat mengeklik **Retry external sync** setelah pulih | Pro |
| Pemberitahuan eksternal best-effort yang boleh hilang | Panggilan asinkron opsional | Persetujuan selesai; dicoba sekali dan mencatat kegagalan di log tanpa tombol coba ulang | Pro |

Sebelum mengaktifkan versi yang menggunakan hook, periksa koneksi, tabel, dan operasi yang ditambahkan maupun dihapus pada dialog konfirmasi Pro (atau ringkasan diff Agen lokal). Jika ada entri yang menampilkan `*` (nama tabel dinamis), minta developer memeriksa kode hook; [log audit](../server/audit-logs.md) mencatat penulisan aktual saat runtime.

- **Penulisan balik DB eksternal (Pro)**: hook pasca dapat menulis ke sumber data eksternal pasca-commit melalui `ctx.db.connection(...).outbox(...)`. Sebelum mengaktifkan, pastikan: (1) setiap basis data target memiliki `approvalHookReceipts` yang dibuat dan terdaftar (primary key string `id` ≥ 64 karakter, integer `affectedRows`); (2) akun DB aplikasi memiliki hak CRUD pada tabel tanda terima, hak minimum pada tabel bisnis target, dan lulus uji rollback atomik; (3) layanan konkurensi (backend kunci bersama), tugas latar belakang, dan transport audit dalam keadaan sehat. Setiap penulisan dicoba ulang maksimal 3 kali (jeda 1 detik, 2 detik); tanda terima terkonfirmasi yang lebih tua dari 30 hari dipangkas dalam batch hingga 100. Untuk mendeklarasikan koneksi dan menyimpan file pendampingnya, lihat [File koneksi eksternal](definition.md#file-koneksi-eksternal).
- **Memanggil fungsi terdaftar dari hook**: gunakan `ctx.fn(...)` untuk panggilan sinkron (Community/Pro; kegagalan atau batas waktu habis melakukan rollback dengan `HOOK_FAILED`, tidak dapat ditekan dengan `try/catch`) dan `ctx.enqueue(...)` untuk pengiriman asinkron pasca-commit (Pro, khusus hook pasca, argumen JSON biasa tanpa secret; dicoba ulang 3 kali, setelah itu admin mengeklik **Retry external sync** atau menjalankan `nocobase-app approvals documents retry-external-sync <request ID> <retryId>`; `{ optional: true }` mencoba sekali tanpa tombol coba ulang). Hook intersepsi hanya boleh memanggil fungsi `readOnly: true`.
- **Batas waktu dan fixture pengujian**: semua hook sinkron dalam satu tindakan (termasuk `ctx.fn`) berbagi anggaran waktu **3 detik**; pembacaan DB eksternal memiliki batas 1 detik (Pro); `ctx.enqueue` berjalan di luar anggaran tersebut. `pnpm nocobase approvals test` menggantikan fungsi server melalui `tests/fixtures/functions.json` (misalnya `{ "finance.reserveBudget": { "result": null } }` atau `{ "error": "Unavailable" }`) dan memverifikasi panggilan serta penulisan melalui `calls` dan `writes`.

```ts
// approvals/expense-claim/hooks/afterEnd.ts
import { defineHook } from '@nocobase/app-plugin-approvals/hooks';
import type { Values } from '../approval-env';

export default defineHook<Values, 'afterEnd'>({
  id: 'settle-claim',
  title: 'hook.settle.title',
  description: 'hook.settle.description',
  kind: 'function',
  when: { outcome: ['approved'] },
  async run(ctx) {
    const claim = { documentId: ctx.document.id, amount: Number(ctx.values.amount) };
    await ctx.fn('finance.reserveBudget', claim);
    await ctx.enqueue('finance.recordClaim', claim); // Pro
    await ctx.enqueue('chat.announce', { text: `${ctx.values.title}: approved` }, { optional: true }); // Pro
  },
});
```

## Mendaftarkan fungsi server untuk event

Definisikan fungsi dengan `defineApprovalFunction` dan daftarkan ke `approvalFunctionsToken` di dalam `ServiceProvider.register()`:

- Gunakan key `<namespace>.<name>` yang unik secara global; deklarasikan `args` dan `result` dengan Zod untuk validasi runtime serta pembuatan tipe hook saat build.
- Atur `delivery` menjadi `'sync'` (bawaan, untuk `ctx.fn`), `'async'` (Pro, untuk `ctx.enqueue` di hook pasca), atau `'both'` (dibedakan melalui `context.delivery`).
- Hook intersepsi hanya boleh memanggil fungsi `readOnly: true`. Fungsi yang menulis data menetapkan `readOnly: false` dan menerima `transaction` pada argumen konteks untuk bergabung dalam transaksi persetujuan.
- Daftarkan di dalam **`register()`**, jangan pernah di `boot()`: pemeriksaan build hanya berjalan melalui `register()`, sehingga mendaftarkan di `boot()` gagal dengan `HOOKS_UNKNOWN_FUNCTION`.

```ts
// server/providers/expense-policy.ts
import {
  approvalFunctionsToken,
  defineApprovalFunction,
} from '@nocobase/app-plugin-approvals/server';
import type { Application } from '@nocobase/app-server/application';
import { ServiceProvider } from '@nocobase/service-provider';
import { z } from 'zod';

const limits: Record<string, number> = { travel: 5000, meals: 2000, office: 1000 };

const limitFor = defineApprovalFunction({
  name: 'expense.limitFor',
  title: 'Expense limit',
  readOnly: true,
  args: z.object({ expenseType: z.string() }),
  result: z.object({ limit: z.number() }),
  run: (_context, { expenseType }) => ({ limit: limits[expenseType] ?? 0 }),
});

export default class ExpensePolicyProvider extends ServiceProvider<Application> {
  readonly name = 'app/expense-policy';

  override register(): void {
    this.app.container.resolve(approvalFunctionsToken).register(limitFor);
  }
}
```

Tambahkan provider tersebut ke `server/providers/index.ts` agar hook dapat memanggil `await ctx.fn('expense.limitFor', { expenseType })`. Build ulang aplikasi setiap kali tanda tangan fungsi berubah.

### Layanan eksternal dan idempotensi

Teruskan `idempotencyKey` dan `signal` dari konteks fungsi saat memanggil layanan HTTP eksternal:

```ts
// server/providers/finance-service.ts
import {
  approvalFunctionsToken,
  defineApprovalFunction,
} from '@nocobase/app-plugin-approvals/server';
import type { Application } from '@nocobase/app-server/application';
import { ServiceProvider } from '@nocobase/service-provider';
import { z } from 'zod';

const claimSchema = z.object({ documentId: z.string(), amount: z.number() });

async function post(path: string, body: unknown, key: string, signal: AbortSignal): Promise<null> {
  const res = await fetch(new URL(path, process.env.FINANCE_URL), {
    method: 'POST',
    headers: { 'content-type': 'application/json', 'idempotency-key': key },
    body: JSON.stringify(body),
    signal,
  });
  if (!res.ok) throw Object.assign(new Error('Service refused'), { status: res.status });
  return null;
}

export default class FinanceServiceProvider extends ServiceProvider<Application> {
  readonly name = 'app/finance-service';

  override register(): void {
    const functions = this.app.container.resolve(approvalFunctionsToken);
    functions.register(
      defineApprovalFunction({
        name: 'finance.reserveBudget',
        title: 'Reserve budget',
        readOnly: false,
        timeoutMs: 1500,
        args: claimSchema,
        result: z.null(),
        run: ({ idempotencyKey, signal }, args) => post('/reservations', args, idempotencyKey, signal),
      }),
    );
    functions.register(
      defineApprovalFunction({
        name: 'finance.recordClaim',
        title: 'Record claim',
        delivery: 'async',
        readOnly: false,
        args: claimSchema,
        result: z.null(),
        run: ({ idempotencyKey, signal }, args) =>
          post('/claims', args, idempotencyKey, AbortSignal.any([signal, AbortSignal.timeout(20_000)])),
      }),
    );
  }
}
```

- **Batas waktu dan pembatalan**: `timeoutMs` menerima 1–3000 ms; selalu teruskan `signal`. Fungsi `delivery: 'async'` dieksekusi pasca-commit tanpa `db`, `transaction`, `setRefKey`, atau `afterCommit` (ambil koneksi DB baru dari container jika diperlukan), dan sebaiknya menggabungkan `AbortSignal.timeout(...)` dalam batas 5 menit untuk endpoint yang lambat.
- **Idempotensi**: teruskan `idempotencyKey` agar layanan jarak jauh melakukan deduplikasi dalam transaksi yang sama. Beberapa panggilan `ctx.fn` di dalam satu hook berbagi key yang sama—sertakan indeks baris saat melakukan perulangan, dan tambahkan key bisnis untuk percobaan ulang `afterStart`.
- **Log kesalahan**: lampirkan `status` pada kesalahan yang dilempar agar log kegagalan mencatat kode status HTTP tanpa mencatat isi respons. `ctx.fn` di Community mendukung `afterCommit(...)` untuk pekerjaan pasca-commit best-effort, tetapi tidak melakukan percobaan ulang dan tidak boleh digunakan untuk pesan yang tidak boleh hilang.
