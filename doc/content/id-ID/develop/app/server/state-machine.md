---
title: State machine
metaDescription: "Bangun state machine server berbasis kode di NocoBase 3 langkah demi langkah dengan @nocobase/lifecycle dan koordinasi multi-alur kerja Pro: luncurkan state machine minimal dalam tiga langkah, tambahkan efek asinkron dan pemicu waktu, kelola versi dan snapshot parameter, tangani intervensi admin, serta jalankan pengujian unit berjam virtual."
---

Ketika sebuah rekaman bisnis melintasi banyak permintaan dan berkembang melalui tindakan manusia, callback eksternal, serta kondisi batas waktu (seperti pembayaran dan pemenuhan pesanan, klaim biaya, atau tiket dukungan), gunakan mesin state machine berbasis kode milik NocoBase 3 yaitu `@nocobase/lifecycle`. Saat menunggu, hanya kolom status pada tabel bisnis yang perlu disimpan, tanpa memerlukan tugas latar belakang yang terus berjalan.

> [!TIP]
> Untuk persetujuan visual berbasis formulir dengan persetujuan kolektif dan penambahan peninjau yang ditujukan bagi administrator bisnis, gunakan plugin persetujuan (`@nocobase/app-plugin-approvals`, lihat [Ringkasan](../../../manual/foundation/approvals/overview.md)). Untuk memeriksa diagram alur kerja dan rekaman yang sedang berjalan di UI admin, lihat [Siklus hidup rekaman](../../../manual/foundation/lifecycles.md).

`@nocobase/lifecycle` tidak menyertakan `ServiceToken` inti bawaan; aplikasi dan plugin merakitnya sesuai kebutuhan menggunakan empat titik masuk:

- `@nocobase/lifecycle`: definisi state machine, runtime, adaptor penyimpanan `@nocobase/db`, pemetaan galat standar, dan penyimpanan parameter;
- `@nocobase/lifecycle/jobs`: `createLifecycleJobs`, mengintegrasikan efek asinkron dan penyapuan berkala dengan [Tugas latar belakang](jobs.md);
- `@nocobase/lifecycle/react`: `createLifecycleClient`, `useLifecycle`, dan `createLifecycleHook`;
- `@nocobase/lifecycle/testing`: `createLifecycleTestKit`, `MemoryLifecycleStore`, dan `InProcessDispatcher`.

Saat mengembangkan plugin, selalu deklarasikan `@nocobase/lifecycle` di dalam `peerDependencies` agar beberapa salinan kelasnya tidak dimuat lintas paket, sehingga pemeriksaan `instanceof LifecycleError` atau `instanceof EffectFailure` tidak rusak.

## Mulai cepat: bangun state machine pertama Anda dalam tiga langkah

Mulailah dengan alur pesanan sinkron minimal untuk melengkapi satu siklus penuh: **deklarasikan state machine → hubungkan basis data dan runtime → buat rekaman serta majukan status di dalam endpoint**.

### Langkah 1: Deklarasikan state machine minimal (`defineLifecycle`)

Gunakan `defineLifecycle()` untuk mendeklarasikan koleksi bisnis, array status, dan aturan transisi. Framework menjalankan validasi graf statis segera saat memuat definisi (setiap status harus dapat dijangkau dari `initial`, status `final: true` tidak boleh memiliki sisi keluar, status non-final wajib memiliki minimal satu sisi keluar, dan pengenal harus cocok dengan `/^[A-Za-z][A-Za-z0-9_.:-]*$/`):

```ts
// server/lifecycles/order.ts
import {
  defineLifecycle,
  type LifecycleRecord,
  type LifecycleTypes,
} from '@nocobase/lifecycle';

export interface OrderRecord extends LifecycleRecord {
  id: string;
  status: 'pending' | 'paid' | 'shipped' | 'cancelled';
  statusChangedAt: string;
  lifecycleVersion: number;
  amountCents: number;
  cancelReason?: string;
  cancelledBy?: string;
}

export interface OrderLifecycleTypes extends LifecycleTypes {
  state: OrderRecord['status'];
  record: OrderRecord;
}

export const orderLifecycleV1 = defineLifecycle<OrderLifecycleTypes>({
  name: 'order_v1',
  key: 'order',
  version: 1,
  collection: 'orders',
  initial: 'pending',
  stateField: 'status',
  changedAtField: 'statusChangedAt',
  versionField: 'lifecycleVersion',
  states: [
    { name: 'pending', title: 'Menunggu pembayaran' },
    { name: 'paid', title: 'Dibayar' },
    { name: 'shipped', title: 'Dikirim', final: true },
    { name: 'cancelled', title: 'Dibatalkan', final: true },
  ],
  transitions: {
    pay: {
      from: 'pending',
      to: 'paid',
      guard: ({ record }) =>
        record.amountCents > 0
          ? true
          : {
              code: 'ZERO_AMOUNT',
              message: 'Order amount must be greater than 0',
              kind: 'precondition',
            },
    },
    ship: { from: 'paid', to: 'shipped' },
    cancel: {
      from: ['pending', 'paid'],
      to: 'cancelled',
      accept: ['cancelReason'], // Nama bidang yang diizinkan disalin langsung dari input ke rekaman
      validate: (input) =>
        typeof input.cancelReason === 'string' && input.cancelReason.length > 200
          ? [{ field: 'cancelReason', message: 'Cancellation reason cannot exceed 200 characters' }]
          : null,
      set: ({ actor }) => ({ cancelledBy: actor.id }), // Bidang turunan server yang ditulis secara atomik
    },
  },
});
```

- **Peran `accept`, `validate`, dan `set`**: `accept` hanya mencantumkan nama bidang string yang boleh disalin langsung dari `input`; validasi input ditempatkan di `validate(input)`; bidang yang diturunkan server ditempatkan di `set()` (jika nama bidang muncul di keduanya, `set` menimpa `accept`). Tidak satu pun dari ketiganya, termasuk nilai awal yang diberikan ke `create`, boleh memodifikasi bidang milik siklus hidup (`stateField`, `changedAtField`, `versionField`, `definitionField`, `dueAtField`, dan sebagainya).
- Untuk mengekspor diagram alur kerja, panggil `toMermaid(describeLifecycle(orderLifecycleV1))`.

### Langkah 2: Hubungkan basis data dan daftarkan runtime

`@nocobase/lifecycle` tidak menyertakan file migrasi basis data. Aplikasi Anda harus menambahkan `stateField`, `changedAtField`, dan `versionField` (ditambah `definitionField` dan `dueAtField` sesuai kebutuhan) ke tabel bisnis di dalam migrasi, serta membuat tabel pendukung:

- Dua tabel inti yang diekspor di `LIFECYCLE_COLLECTIONS`: `lifecycleTransitions` (riwayat transisi) dan `lifecycleEffectRuns` (eksekusi efek asinkron);
- Jika menggunakan `runtime.create(..., { requestId })` untuk pembuatan idempoten, buat juga `lifecycleCreationRequests` (dapat dikustomisasi lewat `new LifecycleRuntime({ creationRequestsCollection })`).

Rakit `LifecycleRuntime` di dalam `ServiceProvider` dan daftarkan ke container:

```ts
// server/providers/order-lifecycle.ts
import type { Application } from '@nocobase/app-server/application';
import { databaseManagerToken } from '@nocobase/db';
import {
  LifecycleRuntime,
  createRepositoryLifecycleStore,
} from '@nocobase/lifecycle';
import { ServiceProvider, createServiceToken } from '@nocobase/service-provider';
import { orderLifecycleV1 } from '../lifecycles/order.js';

export const orderLifecycleRuntimeToken = createServiceToken<LifecycleRuntime>(
  'app/order-lifecycle-runtime',
);

export default class OrderLifecycleProvider extends ServiceProvider<Application> {
  readonly name = 'app/order-lifecycle';

  override boot(): void {
    const database = this.app.container.resolve(databaseManagerToken);
    const store = createRepositoryLifecycleStore(database);
    const runtime = new LifecycleRuntime({ store });

    runtime.register(orderLifecycleV1);
    this.app.container.instance(orderLifecycleRuntimeToken, runtime);
  }
}
```

- **Peringatan deadlock SQLite**: jika guard atau hook transaksional melakukan kueri basis data melalui `services`, selalu berikan fungsi pabrik `services: (txHandle) => ({ ... })` saat mendaftar agar kueri menggunakan ulang koneksi transaksi aktif. Masuk kembali melalui koneksi `database` luar di dalam transaksi SQLite akan menyebabkan deadlock.

### Langkah 3: Buat rekaman dan jalankan transisi di endpoint

Panggil `runtime.create()` dan `runtime.fire()` di rute bisnis atau layanan, lalu pasangkan dengan `lifecycleErrorFields(error)` untuk mengonversi penolakan bisnis menjadi respons `ApiError` standar (lihat [Rute](routes.md)):

```ts
import { ApiError } from '@nocobase/app-server/router';
import {
  LifecycleError,
  lifecycleErrorFields,
  type LifecycleRuntime,
} from '@nocobase/lifecycle';

export async function createAndPayOrder(
  runtime: LifecycleRuntime,
  userId: string,
  createKey: string,
  payKey: string,
) {
  try {
    // 1. Buat rekaman pada status awal (berikan requestId untuk pembuatan idempoten)
    const { record } = await runtime.create(
      'order_v1',
      { amountCents: 19_900 },
      { actor: { id: userId }, requestId: createKey },
    );

    // 2. Majukan transisi (manual: true menolak transisi khusus sistem bertanda manual: false)
    const moved = await runtime.fire('order_v1', record.id, 'pay', {
      actor: { id: userId },
      manual: true,
      requestId: payKey,
    });
    return moved.record;
  } catch (error) {
    if (error instanceof LifecycleError) {
      // Bug sisi server (seperti definisi tidak valid atau penulisan set yang dilarang) mengembalikan undefined; lempar ulang untuk 500
      const fields = lifecycleErrorFields(error);
      if (fields) {
        throw new ApiError({ ...fields, domain: 'orders' });
      }
    }
    throw error;
  }
}
```

- **Pemetaan kode galat**: `GUARD_REJECTED` dipetakan ke `PERMISSION_DENIED` (`403`) secara default; apabila seluruh pemblokir memiliki `kind: 'precondition'`, statusnya dipetakan ke `FAILED_PRECONDITION` (`400`).
- **Aturan `requestId` idempoten**: nilainya tidak boleh diawali `'$'` (dicadangkan untuk kunci versi internal). Memutar ulang `requestId` yang sama dengan payload berbeda akan melempar `REQUEST_REUSED` (`400`) pada `create()` / `fire()`, dan `CONFLICT` (`409`) pada `management.manage()`.

## Menambahkan kapabilitas inti sesuai kebutuhan

### Percabangan multi-target, guard lintas-aspek, dan hook transaksional

- **Percabangan multi-target dan transisi sistem**: ketika `to` berupa array status target (seperti `to: ['paid', 'cancelled']`), sediakan `route({ record, input })` untuk memilih tujuan secara dinamis. Transisi yang dijalankan secara eksklusif oleh kode server atau callback efek dapat menyetel `manual: false` untuk memblokir pemicu manual langsung. Plugin lain dapat menambahkan guard lintas-aspek saat runtime melalui `runtime.addGuard(lifecycle, transitions, guard)`.
- **Urutan eksekusi hook transaksional**: gunakan hook status atau transisi ketika menulis tabel terkait dalam transaksi yang sama (melempar galat dari hook mana pun akan me-rollback transisi; jangan pernah melakukan permintaan jaringan eksternal di dalam hook transaksional):
  1. `onLeaveState` (hook milik status terlebih dahulu, kemudian hook tingkat siklus hidup);
  2. `onEnterState` (hook milik status terlebih dahulu, kemudian hook tingkat siklus hidup; dapat mendaftarkan `afterEntry()`);
  3. `onTransition` (hook pada transisi saat ini);
  4. Simpan rekaman eksekusi efek asinkron yang dideklarasikan pada `onEnter` milik status tujuan;
  5. Jalankan callback `afterEntry()` yang didaftarkan pada langkah 2.

### Efek asinkron, pemicu waktu, dan penjadwalan latar belakang

Untuk gateway pembayaran eksternal atau email, deklarasikan efek asinkron dengan `defineEffect()` dan ikatkan melalui `onEnter` tingkat atas (atau `effects` tingkat transisi) di `defineLifecycle`. Deklarasikan pemajuan otomatis berbasis batas waktu melalui **peta objek** `triggers` tingkat atas:

```ts
// server/lifecycles/order-payment.ts
import {
  EffectFailure,
  defineEffect,
  defineLifecycle,
  type LifecycleRecord,
  type LifecycleTypes,
} from '@nocobase/lifecycle';

export interface OrderPaymentRecord extends LifecycleRecord {
  id: string;
  status: 'pending' | 'paying' | 'paid' | 'shipped' | 'cancelled';
  statusChangedAt: string;
  lifecycleVersion: number;
  amountCents: number;
  paidAmountCents?: number;
}

export interface OrderPaymentTypes extends LifecycleTypes {
  state: OrderPaymentRecord['status'];
  record: OrderPaymentRecord;
  services: {
    paymentGateway: {
      createCharge(orderId: string, amountCents: number): Promise<{ chargeId: string }>;
    };
  };
  parameters: { paymentTimeoutMinutes: number };
}

export const createPaymentCharge = defineEffect<OrderPaymentTypes>({
  name: 'createPaymentCharge',
  timeoutMs: 30_000, // Batas waktu per percobaan; leaseMs konkurensi dikonfigurasi di LifecycleRuntimeOptions (default 5 menit)
  retry: { attempts: 3, backoffMs: 2_000, factor: 2 },
  onSuccess: 'confirmPayment',
  onFailure: 'cancel',
  async run({ record, services }) {
    if (record.amountCents > 50_000_000) {
      // EffectFailure default retry: false, langsung menghentikan percobaan ulang dan masuk ke onFailure
      throw new EffectFailure('AMOUNT_LIMIT_EXCEEDED', 'Exceeds single payment limit');
    }
    const charge = await services.paymentGateway.createCharge(
      record.id,
      record.amountCents,
    );
    return { paidAmountCents: record.amountCents, chargeId: charge.chargeId };
  },
});

export const orderPaymentV1 = defineLifecycle<OrderPaymentTypes>({
  name: 'order_payment_v1',
  key: 'order_payment',
  version: 1,
  collection: 'orders',
  initial: 'pending',
  stateField: 'status',
  changedAtField: 'statusChangedAt',
  versionField: 'lifecycleVersion',
  parameters: { paymentTimeoutMinutes: 30 },
  states: [
    { name: 'pending', title: 'Menunggu pembayaran' },
    { name: 'paying', title: 'Memproses pembayaran' },
    { name: 'paid', title: 'Dibayar' },
    { name: 'shipped', title: 'Dikirim', final: true },
    { name: 'cancelled', title: 'Dibatalkan', final: true },
  ],
  onEnter: {
    paying: [createPaymentCharge],
  },
  transitions: {
    startPayment: { from: 'pending', to: 'paying' },
    confirmPayment: {
      from: 'paying',
      to: ['paid', 'cancelled'],
      manual: false,
      route: ({ record, input }) =>
        Number(input.paidAmountCents) >= record.amountCents ? 'paid' : 'cancelled',
      set: ({ input }) => ({ paidAmountCents: Number(input.paidAmountCents) }),
    },
    ship: { from: 'paid', to: 'shipped' },
    cancel: { from: ['pending', 'paying'], to: 'cancelled' },
  },
  triggers: {
    expireUnpaidOrder: {
      when: 'pending',
      after: (parameters) => parameters.paymentTimeoutMinutes * 60_000,
      transition: 'cancel',
    },
  },
});
```

Hubungkan pengiriman efek asinkron dan penyapuan berkala 60 detik (pengambilan ulang lease `reclaim` → pemicu waktu `runTriggers` → pembersihan `onSweep`) ke [Tugas latar belakang](jobs.md) menggunakan `createLifecycleJobs` dari `@nocobase/lifecycle/jobs` di dalam `ServiceProvider`:

```ts
// server/providers/order-payment-lifecycle.ts
import type { Application } from '@nocobase/app-server/application';
import { jobExecutorServiceToken } from '@nocobase/app-server/jobs';
import { databaseManagerToken } from '@nocobase/db';
import {
  LifecycleRuntime,
  createRepositoryLifecycleStore,
} from '@nocobase/lifecycle';
import {
  createLifecycleJobs,
  type LifecycleJobs,
} from '@nocobase/lifecycle/jobs';
import { ServiceProvider } from '@nocobase/service-provider';
import { orderPaymentV1 } from '../lifecycles/order-payment.js';

export default class OrderPaymentLifecycleProvider extends ServiceProvider<Application> {
  readonly name = 'app/order-payment-lifecycle';
  private runtime?: LifecycleRuntime;
  private lifecycleJobs?: LifecycleJobs;

  override boot(): void {
    const database = this.app.container.resolve(databaseManagerToken);
    const jobsService = this.app.container.resolve(jobExecutorServiceToken);
    const store = createRepositoryLifecycleStore(database);

    this.lifecycleJobs = createLifecycleJobs({
      jobs: jobsService.getJobExecutor('@my-app/orders-lifecycle'),
      schedule: jobsService.getScheduleExecutor('@my-app/orders-lifecycle'),
      jobName: 'orders/lifecycle-effect',
      sweepEveryMs: 60_000,
      onSweep: async () => {
        const cutoff = new Date(Date.now() - 30 * 86_400_000);
        await this.runtime?.prune({ olderThan: cutoff });
      },
    });

    this.runtime = new LifecycleRuntime({
      store,
      dispatcher: this.lifecycleJobs,
    });
    this.runtime.register(orderPaymentV1, {
      services: (txHandle) => ({
        paymentGateway: createPaymentGateway(txHandle),
      }),
    });
  }

  override async start(): Promise<void> {
    if (this.runtime && this.lifecycleJobs) {
      await this.lifecycleJobs.start(this.runtime);
    }
  }

  override async shutdown(): Promise<void> {
    await this.lifecycleJobs?.shutdown();
  }
}
```

- **`Error` biasa vs `EffectFailure`**: pengecualian biasa dicoba ulang dengan backoff sesuai `retry`; `EffectFailure` memiliki default `retry: false`, langsung menghentikan percobaan ulang dan memicu `onFailure` (berikan `{ retry: true }` secara eksplisit jika percobaan ulang diinginkan).
- **Kompensasi kelanjutan tertunda (pending continuation)**: jika pemanggilan `onSuccess` atau `onFailure` setelah efek selesai gagal akibat perebutan kunci, mesin menyimpan kelanjutan tertunda dan mencobanya ulang secara otomatis dengan backoff (default hingga 10 kali percobaan; setelah mencapai batas, operator tetap dapat melanjutkannya secara manual via `runtime.continueRun()`). `runtime.prune()` secara default hanya memangkas eksekusi `succeeded` dan `cancelled`, serta tidak pernah menghapus rekaman yang masih menyimpan kelanjutan tertunda.

## Lanjutan: pembuatan versi, manajemen in-flight, dan koordinasi multi-alur kerja

### Definisi multi-versi dan snapshot parameter

Ketika aturan mengalami perubahan yang tidak kompatibel, jangan pernah memodifikasi definisi yang sudah ada di tempat. Tambahkan definisi baru dengan `key` yang sama dan `version` yang dinaikkan (misalnya `order_payment_v2`), berbagi tabel bisnis dan `definitionField` yang sama. Rekaman baru terikat ke versi terbaru sementara rekaman yang sedang berjalan tetap tuntas menggunakan versi asalnya.

Ketika operator perlu menyetel parameter secara dinamis **tanpa memengaruhi rekaman yang sudah berjalan**, deklarasikan `parameterConfiguration` pada definisi (jika `triggers` juga digunakan, **`dueAtField` wajib dideklarasikan**, jika tidak pemuatan akan melempar `INVALID_DEFINITION`, dan pemindaian memakai indeks `(stateField, dueAtField)`; tanpa `parameterConfiguration`, `runTriggers()` hanya membaca parameter sinkron dan menghitung waktu jatuh tempo dari `changedAtField`). Setelah membuat 6 tabel parameter dari `LIFECYCLE_PARAMETER_COLLECTIONS` di migrasi, daftarkan dengan `StoredLifecycleParameters`:

```ts
import { StoredLifecycleParameters } from '@nocobase/lifecycle';

const paramStore = new StoredLifecycleParameters(store);
runtime.register(orderPaymentV2, {
  parameterConfiguration: {
    store: paramStore,
    scope: (context) => String(context.record?.tenantId ?? 'default'),
  },
});
```

### Manajemen in-flight administrator dan integrasi frontend realtime

- **Manajemen in-flight (`management`)**: mendeklarasikan kebijakan `management` membuka aksi berizin `suspend` / `resume` (memanggil `tx.fire()` di dalam `onResume` dilarang) serta `reset` / `restartAt` (dipasangkan dengan `onReenter` untuk pembersihan dan inisialisasi ulang). `runtime.history()` otomatis menyaring rekaman `$manage` administrator; baca detail dan riwayat manajemen melalui `await runtime.managementDetails(key, recordId, actor, authorize)`.
- **Peringatan event update no-op**: saat mengambil kunci baris di dalam transaksi, mesin menjalankan `UPDATE` no-op yang tidak mengubah bidang bisnis apa pun, yang memicu callback `updated` dari [Event perubahan data](../database/events.md). Listener bisnis harus memeriksa apakah bidang penting benar-benar berubah sebelum menjalankan logika hilir.
- **Pembaruan realtime dan integrasi frontend**: sambungkan `runtime.onChange(filter, listener)` ke topik [Realtime](realtime.md) untuk segera menyegarkan frontend. Di sisi frontend, konsumsi endpoint standar melalui `@nocobase/lifecycle/react` (`createLifecycleClient`, `useLifecycle`, `createLifecycleHook`), dan manfaatkan komponen `#components/lifecycle-diagram` dari templat bawaan untuk merender diagram status.

### Koordinasi multi-alur kerja Pro

Ketika sebuah rekaman induk pada status menunggu perlu memunculkan beberapa alur kerja anak (misalnya, pesanan yang masuk ke `fulfilling` mengirimkan rekaman anak pengambilan gudang dan peninjauan penipuan secara bersamaan) lalu maju secara otomatis setelah hasil anak memenuhi aturan, gunakan plugin Pro `@nocobase/app-plugin-lifecycle-coordination` (terpasang bawaan namun nonaktif di templat Professional dan Enterprise; daftarkan secara eksplisit di `server/plugins.ts` sebelum digunakan):

- **Status menunggu dan pengikatan anak**: deklarasikan status menunggu induk melalui `LifecycleCoordinator.waitingState(resolveCoordinator, stateName, key, planner)`. Tabel anak harus mencadangkan kolom JSON bernama `coordination`.
- **Melindungi transisi kesimpulan**: transisi kesimpulan induk wajib mendeklarasikan `manual: false`, dan panggil `coordinator.protect(parentLifecycle, [...])` setelah pendaftaran agar pemanggil eksternal tidak dapat melewati koordinator.
- **Agregasi dan cabang tersisa**: mendukung ambang keberhasilan `required` atau strategi kustom yang didaftarkan melalui `coordinator.registerStrategy(...)`. Status terminal anak memanggil `coordinator.complete()`, dan cabang saudara yang belum selesai mengikuti `remaining: 'retain' | 'cancel'`.
- **Masuk ulang dan pemulihan**: ketika induk menyediakan `reset` / `restartAt`, Anda wajib menghubungkan `waitingState.onReenter` ke `management.onReenter`. Panggil `coordinator.recover()` saat startup aplikasi dan di dalam `onSweep` milik `createLifecycleJobs`, serta bungkus transaksi bisnis yang menyentuh buku besar koordinasi dengan `coordinator.transaction()` untuk mencoba ulang konflik konkurensi secara otomatis.

## Pengujian unit

`@nocobase/lifecycle/testing` menyediakan penyimpan dalam memori, jam virtual, dan dispatcher sinkron dalam proses, sehingga Anda dapat menguji backoff percobaan ulang efek dan pembatalan batas waktu otomatis milik `orderPaymentV1` tanpa basis data nyata maupun antrean latar belakang:

```ts
import { createLifecycleTestKit } from '@nocobase/lifecycle/testing';
import { describe, expect, it } from 'vitest';
import { orderPaymentV1 } from '../server/lifecycles/order-payment.js';

describe('order payment lifecycle', () => {
  it('retries failed payment charge and expires unpaid orders', async () => {
    const kit = createLifecycleTestKit(orderPaymentV1, {
      now: '2026-06-01T00:00:00Z',
      services: {
        paymentGateway: {
          createCharge: async (orderId) => ({ chargeId: `chg_${orderId}` }),
        },
      },
      parameters: { paymentTimeoutMinutes: 15 },
    });

    const order = await kit.start({ amountCents: 12_000 }, { actor: 'customer-1' });

    // Simulasikan satu kegagalan pembayaran eksternal dan verifikasi percobaan ulang backoff
    kit.failEffect('createPaymentCharge', { times: 1 });
    await kit.fire(order, 'startPayment', {}, { actor: 'customer-1' });

    kit.advance({ seconds: 5 });
    expect(await kit.runDue()).toBe(1);
    expect(kit.get(order).status).toBe('paid');

    // Verifikasi pembatalan batas waktu otomatis
    const unpaid = await kit.start({ amountCents: 8_000 }, { actor: 'customer-2' });
    kit.advance({ minutes: 16 });
    expect(await kit.runTriggers()).toBe(1);
    expect(kit.get(unpaid).status).toBe('cancelled');
  });
});
```

## Dokumentasi terkait

- [Tugas latar belakang](jobs.md): penggunaan `jobExecutorServiceToken`, `JobExecutor`, dan `ScheduleExecutor`
- [Realtime](realtime.md): menjembatani `runtime.onChange()` ke langganan frontend langsung
- [Rute](routes.md): respons galat `ApiError` standar dan konvensi endpoint tulis idempoten
- [Transaksi](../database/transactions.md) dan [Event perubahan data](../database/events.md): batasan transaksi basis data dan peringatan listener mutasi repository
- [Siklus hidup rekaman](../../../manual/foundation/lifecycles.md) dan [Ringkasan](../../../manual/foundation/approvals/overview.md): melihat alur kerja di UI admin serta memilih antara siklus hidup dan plugin persetujuan
- [Pengujian](../testing.md): menyusun lingkungan pengujian aplikasi terisolasi
