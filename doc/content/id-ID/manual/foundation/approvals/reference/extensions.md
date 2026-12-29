---
title: Pengembangan ekstensi
metaDescription: "Perluas Persetujuan NocoBase 3 pada kode aplikasi atau plugin: entri pusat persetujuan, tindakan kustom, event notifikasi kustom, node alur kustom, dan kontrol dokumen terprogram."
---

Di luar file paket persetujuan, hook data bisnis, dan halaman formulir kustom, aplikasi dan plugin dapat menyesuaikan entri pusat persetujuan, menambahkan tindakan dan event notifikasi kustom, mendaftarkan jenis node alur kustom, serta memulai atau menghentikan dokumen persetujuan secara terprogram.

## Menyesuaikan entri pusat persetujuan dan menggunakan ulang komponen

Pusat persetujuan (`/approvals`) tampil di menu utama dengan jumlah tugas tertunda secara bawaan:

- Sembunyikan item menu utama di `client/config/app-menu.ts` dengan `hide('@nocobase/app-plugin-approvals:approvals')`.
- Tampilkan tombol lencana tertunda di header dengan menambahkan `headerAction('approval-flows-todo')` di `client/config/header-menu.ts`.
- Gunakan ulang `ApprovalTaskBoxView` dan `useTaskCounts` dari `@nocobase/app-plugin-approvals/client` di dalam halaman kustom tanpa menimpa halaman atau rute persetujuan bawaan.

## Tindakan persetujuan kustom

Ketika tindakan bawaan belum mencukupi—misalnya memungkinkan keuangan menanyakan sesuatu kepada peninjau sebelumnya tanpa mengembalikan permohonan—perluas persetujuan dalam tiga langkah (didukung di Community maupun Pro): daftarkan tindakan di server, daftarkan tombol di klien, lalu aktifkan di versi persetujuan. Lihat aplikasi contoh yang dapat dijalankan [approvals-expense-claim](https://github.com/nocobase/docs-examples-v3/tree/3123e46257239b0e93dac66ae5ea7091bddb4d24/apps/approvals-expense-claim).

![Keuangan memilih peninjau sebelumnya dan menulis pertanyaan pada dialog tindakan kustom di ruang kerja dua panel](https://static-docs.nocobase.com/v3/manual/foundation/approvals/custom-action-dialog-20261225.webp)

![Setelah manajer menjawab, percakapan tersebut muncul di linimasa aktivitas di sisi kanan](https://static-docs.nocobase.com/v3/manual/foundation/approvals/custom-action-activity-20261225.webp)

### Mendaftarkan tindakan di server

Panggil `registerApprovalAction` di dalam `boot()` provider server Anda (daftarkan terlebih dahulu event notifikasi yang diperlukan dengan `registerApprovalNoticeEvent`):

```ts
// server/providers/expense-feedback.ts (cuplikan dari aplikasi contoh)
import type { Application } from '@nocobase/app-server/application';
import {
  ApprovalFlowsError,
  registerApprovalAction,
  registerApprovalNoticeEvent,
  type ApprovalActionContext,
} from '@nocobase/app-plugin-approvals/server';
import { ServiceProvider } from '@nocobase/service-provider';
import { z } from 'zod';

function earlierReviewers(context: ApprovalActionContext): string[] {
  return [
    ...new Set(
      context.tasks
        .filter(
          (t) =>
            t.kind !== 'cc' &&
            t.nodeKey !== context.node.key &&
            t.status !== 'pending' &&
            !t.auto &&
            t.assigneeId &&
            t.assigneeId !== context.actorId &&
            context.participants.has(t.assigneeId),
        )
        .map((t) => t.assigneeId as string),
    ),
  ];
}

export default class ExpenseFeedbackProvider extends ServiceProvider<Application> {
  readonly name = 'app/expense-feedback';

  override async boot(): Promise<void> {
    await registerApprovalNoticeEvent(this.app, {
      event: 'expense.infoRequested',
      context: 'cc',
      contributor: 'approvals-expense-claim',
      contributorLabel: 'Expense claims',
      name: 'Information requested',
      trigger: 'A finance reviewer asks you about a claim',
      recipients: 'The earlier reviewer who was asked',
      locales: ['en-US'],
      variables: [],
      defaults: () => ({
        title: '{{actor.nickname}} asks about “{{document.title}}”',
        body: '{{actor.nickname}} needs more information about {{approval.name}} “{{document.title}}”. Open it to answer: {{document.url}}',
      }),
    });

    registerApprovalAction(this.app, {
      key: 'expense.requestInfo',
      label: { 'en-US': 'Request info', 'zh-CN': '请求补充说明' },
      target: 'task',
      nodes: ['approve'],
      roles: ['assignee'],
      statuses: ['running'],
      bumpRevision: false,
      schema: z.strictObject({
        recipientId: z.string().min(1),
        comment: z.string().trim().min(1).max(2000),
      }),
      available: (ctx) => earlierReviewers(ctx).map((userId) => ({ id: userId, userId })),
      execute: (ctx, input) => {
        if (!earlierReviewers(ctx).includes(input.recipientId)) {
          throw new ApprovalFlowsError('INVALID_ARGUMENT', 'Ask someone who reviewed an earlier step.');
        }
        return {
          data: { recipientId: input.recipientId, comment: input.comment },
          notify: { event: 'expense.infoRequested', userIds: [input.recipientId], comment: input.comment },
        };
      },
    });
  }
}
```

| Opsi | Keterangan |
| --- | --- |
| `key` / `label` | Key unik bernamespace dan label terlokalisasi |
| `target` | `task` (tugas pengguna saat ini) atau `document` (seluruh permohonan) |
| `nodes` / `roles` / `statuses` | Jenis node yang berlaku (`approve` / `handle`), peran (`applicant` / `assignee` / `cc` / `admin`), dan status permohonan |
| `bumpRevision` | Apakah eksekusi menaikkan revisi permohonan (mewajibkan pemanggil meneruskan revisi yang dibuka) |
| `schema` | Skema Zod untuk memvalidasi input tindakan |
| `available` | Fungsi murni opsional yang mengembalikan ketersediaan atau daftar pilihan; pilihan kosong menyembunyikan tombol |
| `execute` | Memvalidasi ulang input dan mengembalikan `data` linimasa publik ditambah `notify` opsional; tidak boleh mengubah tugas/perutean atau menimbulkan efek samping eksternal (pra-pemeriksaan akan di-rollback) |
| `switchKey` | Key opsional untuk berbagi sakelar node dengan tindakan berpasangan (misalnya Answer berbagi sakelar dengan Request info) |

> [!NOTE]
> Saat mendaftarkan dari provider aplikasi, jangan membatalkan pendaftaran di `shutdown()`: pendaftaran dilepas bersama container aplikasi, dan membatalkan pendaftaran lebih awal mencegah `approvals test` menemukan tindakan yang terdaftar.

### Mendaftarkan tombol di klien

Panggil `registerApprovalActionButton` saat `register()` di klien dengan `key` yang cocok:

```ts
import { registerApprovalActionButton } from '@nocobase/app-plugin-approvals/client';
import { AnswerInfoForm, RequestInfoActivity, RequestInfoForm } from './expense-feedback-forms.js';

registerApprovalActionButton({
  key: 'expense.requestInfo',
  label: { 'en-US': 'Request info', 'zh-CN': '请求补充说明' },
  position: 'taskMore',
  form: RequestInfoForm,
  activity: RequestInfoActivity,
});
registerApprovalActionButton({
  key: 'expense.answerInfo',
  label: { 'en-US': 'Answer request', 'zh-CN': '回复补充说明' },
  position: 'header',
  form: AnswerInfoForm,
});
```

`position` menerima `task`, `taskMore`, atau `header`. Kosongkan `form` untuk menggunakan input komentar bawaan; sediakan `form` kustom saat merender pilihan `available`, dan `activity` untuk menyesuaikan tampilan linimasa.

### Mengaktifkan di versi persetujuan dan menguji

Aktifkan tindakan di bawah `actions.extensions` pada node target di `flow.json` (atau di bagian Allowed actions pada desainer Pro; tindakan berpasangan yang memakai `switchKey` tidak memerlukan entri terpisah):

```json
{
  "key": "fin",
  "type": "approve",
  "name": "node.fin",
  "assignee": { "type": "env" },
  "actions": {
    "return": ["applicant", "previous"],
    "extensions": { "expense.requestInfo": true }
  }
}
```

Jalankan `pnpm nocobase approvals check` (tanpa `--offline`) untuk memastikan tindakan terdaftar dan valid bagi jenis node tersebut (tindakan yang belum terdaftar akan gagal validasi). Di `tests/*.test.json`, uji tindakan kustom dengan `executeAction` (merujuk aktor lewat `{ "$user": "mike" }` dan event tersimpan lewat `{ "$event": "request" }`); karena `pnpm nocobase approvals test` mem-boot aplikasi untuk memuat ekstensi, jalankan `pnpm nocobase config init` terlebih dahulu.

### Memanggil dari API HTTP

Detail permohonan mencantumkan tindakan kustom yang tersedia di bawah `actions.extensions`:

- **Pra-pemeriksaan**: `POST /api/approvalFlows/documents/{id}/precheck` dengan `event: "extension"`, `key`, `input`, ID tugas (untuk target `task`), dan revisi saat ini.
- **Eksekusi**: ganti `event` dengan `requestId` idempotensi yang unik. Memutar ulang `requestId` yang sama mengembalikan detail terkini dengan header `Idempotency-Replayed: true`.

## Event notifikasi kustom

Daftarkan event notifikasi persetujuan kustom (seperti pengingat keterlambatan atau pemberitahuan tindakan kustom) saat `boot()`:

```ts
import { registerApprovalNoticeEvent } from '@nocobase/app-plugin-approvals/server';

this.handle = await registerApprovalNoticeEvent(this.app, {
  event: 'expense.overdue',
  context: 'todo', // Mewarisi semantik peran penerima dari event bawaan
  contributor: 'expense-plugin',
  contributorLabel: 'Expense',
  name: 'Claim overdue',
  trigger: 'A claim exceeds its review SLA',
  recipients: 'Current reviewer',
  locales: ['en-US'],
  variables: [],
  defaults: () => ({
    title: 'Overdue: {{document.title}}',
    body: 'Please review {{document.title}}: {{document.url}}',
  }),
});
```

Event terdaftar otomatis muncul pada templat notifikasi sistem dan desainer Pro. Setelah transaksi bisnis Anda di-commit, panggil `handle.notify({ documentId, taskId, factId, variables })` (sertakan `taskId` untuk event berlingkup tugas, kosongkan untuk event pemohon, dan gunakan ulang `factId` saat percobaan ulang); Approvals menyelesaikan penerima, penimpaan versi terkunci, lokal, field terlihat, dan kanal. Panggil `handle.unregister()` di `shutdown()`.

## Node alur kustom

Di luar node bawaan `approve`, `handle`, `branch`, dan `cc`, plugin dapat mendaftarkan jenis node alur kustom (langkah plugin) seperti pemeriksaan kepatuhan eksternal atau sub-alur bersarang. Daftarkan `type` yang sama di server maupun klien sebelum mengimpor persetujuan, dan jaga kedua pendaftaran tetap dimuat selama versi yang menggunakannya masih aktif.

### Format konfigurasi node

Di `flow.json`, langkah plugin menggunakan `key`, `name`, dan `description` opsional standar, serta menyimpan pengaturan khusus plugin di `config`. Jangan tambahkan kolom di `permissions.json` atau entri di `env.json` kecuali jenis node mendeklarasikan `envUsers`:

```json
{
  "type": "verification",
  "key": "vendor",
  "name": "Verify vendor",
  "config": "Procurement"
}
```

### Mendaftarkan di server dan melanjutkan eksekusi

Di `ServiceProvider.register()` server plugin Anda (setelah Approvals mendaftarkan layanannya), resolve `approvalExtensionsToken` dari `@nocobase/app-plugin-approvals/server/tokens` lalu panggil `registry.nodeTypes.set(type, definition)`. Lanjutkan node yang menunggu nantinya melalui `kernel.resumeNode(...)` milik `approvalEngineToken`:

```ts
import {
  approvalEngineToken,
  approvalExtensionsToken,
} from '@nocobase/app-plugin-approvals/server/tokens';

// 1. Daftarkan jenis node sekali per aplikasi di Provider.register()
const registry = app.container.resolve(approvalExtensionsToken);
registry.nodeTypes.set('verification', {
  type: 'verification',
  schema: { type: 'string', minLength: 1 },
  outcomes: ['verified', 'unconfirmed'],
  resultFields: () => ({ score: 'number' }),
  compile: (team) => String(team).trim(),
  async preview(team) {
    return { description: String(team), outcome: 'verified', values: { score: 90 } };
  },
  async enter({ db, nodeRun, compiled, afterCommit }) {
    await saveVerification(db, String(nodeRun.id), compiled);
    afterCommit(() => notifyTeam(String(nodeRun.id)));
    return { kind: 'wait' };
  },
  async leave({ db, nodeRun }, reason) {
    await closeVerification(db, String(nodeRun.id), reason);
  },
  async view(run, viewer) {
    return visibleVerification(String(run.id), viewer.id);
  },
});

// 2. Lanjutkan langkah asinkron setelah pekerjaan eksternal selesai (gunakan ulang requestId saat percobaan ulang)
const { kernel } = app.container.resolve(approvalEngineToken);
await kernel.resumeNode({
  nodeRunId,
  requestId,
  result: { kind: 'complete', outcome: 'verified', values: { score: 90 } },
});
```

Kontrak utama:

- **Validasi dan ekspresi hilir**: validasi `config` melalui JSON Schema `schema` dan `check(config, context)` opsional (dengan akses hanya-baca ke `context.flow` dan `context.documentModel`). Ekspos `outcomes` dan `resultFields(config)` agar cabang berikutnya dapat mengevaluasi `steps.vendor.outcome == "verified"` serta `steps.vendor.values.score >= 80`.
- **Hasil sinkron vs. asinkron**: lakukan seluruh penulisan basis data di dalam `enter` dan `leave` menggunakan transaksi `db` yang disediakan, lalu jadwalkan pekerjaan eksternal dengan `afterCommit` atau outbox. Node sinkron langsung mengembalikan hasil akhir dari `enter`; node tunggu mengembalikan `{ kind: 'wait' }` dan selesai melalui `kernel.resumeNode`. Hasil mendukung `complete`, `reject`, `return`, dan `cancel` (mengakhiri permohonan sebagai `withdrawn`); penyelesaian normal memanggil `leave(..., 'completed')`, sedangkan penarikan kembali atau penghentian memanggil `leave(..., 'cancelled')`.
- **Penulisan balik field tepercaya (`save`)**: hasil `complete` boleh menyertakan `save: { ... }` untuk memperbarui field dokumen dan judul dalam transaksi yang sama. **`save` bersifat tepercaya**—ia melewati izin tulis field dan pemeriksaan kepemilikan lampiran, jadi lakukan otorisasi dan susun patch sepenuhnya di server.
- **Visibilitas per pemirsa dan penyebab terlokalisasi**: kembalikan hanya data yang berhak dilihat pemirsa dari `view(run, viewer)` (diekspos ke klien sebagai `node.pluginView`). Utamakan fakta `cause` terstruktur dibandingkan `comment` biasa agar `view` dan `describe(run, { userId, locale })` dapat menyesuaikan redaksi tiap penerima tanpa membocorkan detail terbatas.
- **Pengguna lingkungan dan pelacakan penarikan kembali**: deklarasikan `envUsers: { requiredWhen: { ... } }` untuk menyimpan pengguna per lingkungan di `env.json` di bawah `nodes.<key>.users` (ID terselesaikan diteruskan ke `compile`); implementasikan `hasProcessed(db, nodeRun)` agar pekerjaan eksternal terhitung sebagai tindakan pertama bagi aturan penarikan kembali.
- **Jenis yang hilang dan pengujian**: versi yang merujuk jenis node belum terdaftar tidak dapat diaktifkan, dan permohonan berjalan akan terjeda jika mencapai jenis yang hilang. Pengujian paket mensimulasikan kelanjutan dengan `{"action": "resumeNode", "node": "vendor", "result": ...}`.

### Mendaftarkan di klien dan memperluas slot UI

Impor `ApprovalClientNodeType`, `ApprovalSlotContext`, dan `useApprovalSlots` dari `@nocobase/app-plugin-approvals/client` lalu gabungkan ke slot yang ada melalui `ApprovalSlotContext.Provider`:

```tsx
import {
  ApprovalSlotContext,
  useApprovalSlots,
  type ApprovalClientNodeType,
} from '@nocobase/app-plugin-approvals/client';
import { BadgeCheck } from 'lucide-react';

const verificationNode: ApprovalClientNodeType = {
  type: 'verification',
  icon: BadgeCheck,
  name: 'Vendor verification',
  description: 'Confirm vendor eligibility',
  defaultConfig: () => 'Procurement',
  summary: (team) => String(team),
  tags: () => ['External check'],
  Settings: ({ config, readOnly, onChange }) => (
    <input
      aria-label='Team'
      value={String(config)}
      readOnly={readOnly}
      onChange={(e) => onChange?.(e.target.value)}
    />
  ),
  activity: (event) => String(event.data.outcome ?? 'Verification requested'),
  step: (node) => String(node.pluginView ?? node.description ?? 'Vendor verification'),
};

export function VerificationSlotsProvider({ children }: { children: React.ReactNode }) {
  const base = useApprovalSlots();
  return (
    <ApprovalSlotContext.Provider
      value={{
        ...base,
        nodeTypes: [...base.nodeTypes, verificationNode],
      }}
    >
      {children}
    </ApprovalSlotContext.Provider>
  );
}
```

- Ganti `activity` dengan `timelineRow({ document, event, last, view, node })` untuk kendali penuh atas nuansa linimasa, lencana, atau tindakan admin; implementasikan `returnReason(node)` untuk menampilkan alasan sebuah langkah mengembalikan permohonan.
- Langkah yang mendeklarasikan `envUsers` sebaiknya juga mengimplementasikan `people(config)` agar daftar node dan pemeriksaan pengguna yang belum terisi mengenali kondisinya.
- Selain `nodeTypes`, `ApprovalSlotContext` mendukung `documentBanners`, `documentBadges`, `confirmations`, `adminQueues`, dan `deleteDialog`.

## Memulai atau menghentikan dokumen secara terprogram

Kode server tepercaya dapat memulai atau menghentikan permohonan serta membuang draf buatan plugin melalui `kernel` milik `approvalEngineToken` (autentikasi dan otorisasi pemanggil terlebih dahulu, lalu berikan `requestId` idempoten yang stabil serta `source` tampilan yang aman):

```ts
const { kernel } = app.container.resolve(approvalEngineToken);

const { documentId } = await kernel.startDocument({
  key: 'equipment',
  applicantId,
  requestId,
  submit: false,
  values: { item: 'Laptop' },
  source: 'Procurement',
});

await kernel.terminateDocument({
  documentId,
  requestId: stopId,
  reason: 'Order canceled',
  source: 'Procurement',
});
```

- Berikan `submit: true` untuk langsung mengajukan. `skipEnabled`, `skipInitiator`, `skipDraft`, dan `trustedValues` merupakan flag khusus server (tidak pernah dapat diatur oleh klien HTTP); sertakan `versionId` dan `revision` untuk mencegah definisi usang, serta `onCreated(db, documentId)` untuk menyimpan tautan plugin dalam transaksi yang sama.
- Buang draf plugin dengan `kernel.deleteDraft({ documentId, source, onDelete })` guna membersihkan rekaman plugin secara atomik sebelum commit.

### Proteksi penghapusan dan listener status akhir

Untuk mencegah penghapusan persetujuan yang masih direferensikan atau bereaksi terhadap status akhir, daftarkan `registry.beforeDeleteFlow.add(async (db, key) => ...)` dan `registry.onDocumentEnd.add(async ({ documentId, actorId, status }) => ...)` pada `approvalExtensionsToken` (jaga handler `onDocumentEnd` tetap idempoten).
