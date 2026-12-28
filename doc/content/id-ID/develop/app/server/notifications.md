---
title: Notifikasi
metaDescription: "Bangun kapabilitas notifikasi sisi server di NocoBase 3: panggil notify(), send(), dan sendTransient() serta lacak status pengiriman, perluas templat notifikasi (dengan teks yang dapat diedit online dan varian per kanal), dan perluas kanal notifikasi melalui ChannelInstance, defineConfigVariant, serta smsProviderRegistryToken."
---

Templat bawaan NocoBase 3 sudah menyertakan inti notifikasi beserta kanal bawaan termasuk kotak masuk dalam aplikasi, email, SMS, bot grup, dan push browser. Pengembangan sisi server berfokus pada tiga area: **mengirim notifikasi dan melacak status**, **memperluas templat notifikasi**, serta **memperluas kanal notifikasi**.

> [!TIP]
> Untuk mengonfigurasi kanal bawaan, melihat log pengiriman, atau mengelola preferensi pribadi di UI admin, lihat [Notifikasi](../../../manual/foundation/notifications.md). Bagi anggota yang menghubungkan kotak surat pribadi atau tim untuk mengirim dan menerima utas email, lihat [Email](../../../manual/foundation/mail.md). Untuk kode verifikasi SMS dan pengikatan nomor telepon, utamakan plugin verifikasi apabila `@nocobase/app-plugin-verification` terpasang.

## Mengirim notifikasi dan melacak status

Resolve `notificationServiceToken` (`@nocobase/app-plugin-notification/server`) dari container lalu pilih metode yang sesuai dengan tipe penerima dan tingkat sensitivitas pesan:

| Metode | Penerima | Mekanisme pengiriman dan kasus penggunaan |
| --- | --- | --- |
| `notify(kind, input)` | ID pengguna dalam aplikasi | **Disarankan**. Merutekan berdasarkan kebijakan templat notifikasi dan preferensi pengguna, mencoba ulang secara asinkron lewat [Tugas latar belakang](jobs.md), serta mencatat log pengiriman |
| `send(input)` | Alamat asli atau webhook grup | Menargetkan kanal bernama secara langsung; cocok untuk email eksternal, nomor telepon, atau bot grup tetap |
| `sendTransient(input)` | Alamat asli | **Tidak disimpan, tidak dimasukkan ke antrean, dan tidak dicoba ulang otomatis**. Gunakan khusus untuk kredensial sensitif sekali pakai atau tautan masuk sementara |

```ts
import { notificationServiceToken } from '@nocobase/app-plugin-notification/server';

const notifications = app.container.resolve(notificationServiceToken);

// 1. Untuk pengguna sistem: gunakan templat notifikasi (disarankan)
await notifications.notify('orders.approved', {
  to: [order.ownerId],
  data: { orderNo: order.orderNo },
  target: { type: 'route', path: `/orders/${order.id}` },
  source: {
    type: 'orders',
    referenceId: order.id,
    label: order.orderNo,
    path: `/orders/${order.id}`,
  },
  idempotencyKey: `orders.approved:${order.id}:${order.version}`,
});

// 2. Untuk alamat eksternal atau bot grup tetap: kirim langsung berdasarkan nama kanal
await notifications.send({
  idempotencyKey: `deploy:${releaseId}`,
  messages: {
    'ops-feishu': {
      title: 'Deployment selesai',
      text: `Rilis ${releaseTag} kini telah aktif.`,
      target: { type: 'url', url: 'https://apps.example.com/deployments/42' },
    },
  },
});

// 3. Kredensial sensitif sekali pakai: kirim langsung di memori saja (jangan pernah gunakan notify / send)
const [result] = await notifications.sendTransient({
  channel: 'system-sms',
  message: {
    to: '+8613800138000',
    template: 'code',
    params: { code: oneTimeCode },
  },
});
```

- **Idempotensi dan perlindungan konflik**: Kejadian duplikat harus menggunakan ulang `idempotencyKey` yang sama. Menggunakan ulang kunci yang sama dengan penerima, data, atau payload pesan yang berubah akan melempar `NotificationIdempotencyConflictError` (`IDEMPOTENCY_KEY_CONFLICT`).
- **Tautan dalam (deep link) dan atribusi sumber**: Berikan jalur relatif dalam aplikasi pada `target` tanpa prefiks mount deployment; setelah `app.publicOrigin` dikonfigurasi, platform secara otomatis membangun `targetUrl` lengkap untuk templat email. `source.label` dipakai untuk pencarian dan tampilan log pengiriman; jangan letakkan di dalam isi pesan.
- **Pemantauan status dan percobaan ulang**: Berhasil masuk antrean tidak berarti pesan sudah terkirim. Lacak status pengiriman dengan `getByIdempotencyKey()`, `getNotification()`, dan `onStatusChanged()`. Hanya pengiriman terminal berstatus `failed` yang dapat dicoba ulang melalui `retryDelivery({ deliveryId, reason })`; untuk hasil `unknown` akibat batas waktu jaringan, verifikasi hasil eksternal terlebih dahulu sebelum memutuskan untuk mengirim ulang.

## Memperluas templat notifikasi

**Templat notifikasi (disebut `kind` di dalam kode dan API)** didaftarkan di kode oleh modul pemilik kejadian bisnis. Setelah terdaftar, templat muncul otomatis di bawah **System settings › Notifications › Notification templates** dan **Personal settings › Notifications**.

### 1. Mendaftarkan templat notifikasi dasar

Di `ServiceProvider.boot()`, resolve `notificationTemplateRegistryToken` (beralias `notificationKindRegistryToken`), panggil `register()`, lalu jalankan callback pembatalan pendaftaran yang dikembalikan di `shutdown()`:

```ts
// server/providers/order-notifications.ts
import { ServiceProvider } from '@nocobase/service-provider';
import type { AppPluginApplication } from '@nocobase/app-server/plugins';
import { notificationTemplateRegistryToken } from '@nocobase/app-plugin-notification/server';

export class OrderNotificationProvider extends ServiceProvider<AppPluginApplication> {
  public readonly name = 'orders.notifications';
  private unregister?: () => void;

  public override boot(): Promise<void> {
    const registry = this.app.container.resolve(
      notificationTemplateRegistryToken,
    );
    this.unregister = registry.register({
      id: 'orders.approved',
      contributor: 'orders',
      category: 'Orders',
      categoryKey: 'orders',
      name: 'Order approved',
      trigger: 'Sent when an order is approved',
      recipients: 'Order owner',
      businessRule: 'Triggered every time an approval completes',
      locales: ['en-US', 'zh-CN'],
      languagePolicy: "Sent in the recipient's language, falling back to English by default",
      variables: [{ name: 'orderNo', description: 'Order number' }],
      channels: { 'in-app': 'required', email: 'on', 'web-push': 'off' },
      content: ({ locale, data, channelType, targetUrl }) => {
        const orderNo = String(data.orderNo);
        const link =
          channelType === 'email' && targetUrl ? `\n${targetUrl}` : '';
        if (locale === 'zh-CN') {
          return {
            title: `订单 ${orderNo} 已审批通过`,
            body: `订单 ${orderNo} 已通过审批，可继续后续处理。${link}`,
          };
        }
        return {
          title: `Order ${orderNo} approved`,
          body: `Order ${orderNo} has been approved and is ready for the next step.${link}`,
        };
      },
      sample: { orderNo: 'ORD-2026-0001' },
    });
    return Promise.resolve();
  }

  public override shutdown(): Promise<void> {
    this.unregister?.();
    this.unregister = undefined;
    return Promise.resolve();
  }
}
```

- **Persyaratan `content()` dan `sample`**: `content()` wajib berupa fungsi murni (hanya mengembalikan `{ title, body, html? }`, tanpa kueri basis data atau panggilan API eksternal). Anda juga harus menyediakan data pratinjau sintetis melalui `sample` (atau menyediakan `render` / `applicationTemplate`); jika tidak, `register()` akan melempar galat validasi.
- **`categoryKey`**: Digunakan untuk memfilter pesan dalam aplikasi berdasarkan kategori. Jika diabaikan, nilainya diturunkan dari teks default `category`; tetapkan secara eksplisit jika label tampilan mungkin berubah.

### 2. Mengatur mode perutean kanal dan lokal

Templat notifikasi mendukung tiga mode deklarasi kanal sesuai skenario bisnis:

| Mode | Sintaks `channelSelection` dan `channels` | Kasus penggunaan |
| --- | --- | --- |
| **Preferensi pengguna (default)** | Diabaikan atau `'recipient'`, `channels: { 'in-app': 'required', email: 'on', 'web-push': 'off' }` | Peringatan pengguna standar; `'required'` selalu dikirim, `'on'` / `'off'` dapat diatur pengguna, dan **`in-app` selalu wajib** |
| **Ditentukan pengirim** | `channelSelection: 'sender'`, `channels: ['in-app', 'email']` | Kanal ditentukan tiap pengiriman oleh aturan bisnis atau node alur kerja; `notify()` mewajibkan `channelTypes` dan templat tidak tampil di preferensi pribadi |
| **Khusus katalog** | `channels: () => [...]` ditambah `render(locale, 'definition' \| 'sample', channelType?)` | Menargetkan email eksternal tanpa akun pengguna (seperti undangan pengguna); kode bisnis memanggil `send()` langsung sementara UI admin menampilkan dan mempratinjau templat |

Bidang tampilan UI admin (`category`, `name`, `trigger`, `variables[].description`, `variables[].group`) menerima string biasa atau objek `{ ns, key, defaultValue }` yang diterjemahkan oleh sumber daya namespace terkait di frontend sesuai bahasa UI aktif. Jika satu isi notifikasi menggabungkan seluruh lokal yang dideklarasikan sekaligus, atur `localeMode: 'combined'`.

### 3. Mengaktifkan penyuntingan teks online di UI admin (`applicationTemplate`)

Secara default, teks templat terdaftar bersifat baca-saja di kode. Agar administrator dapat menyempurnakan judul dan isi, menyisipkan variabel, serta mempratinjau draf secara langsung di bawah **System settings › Notifications › Notification templates**, sediakan `applicationTemplate` saat mendaftar:

```ts
applicationTemplate: {
  byChannel: true, // Opsional: simpan versi terpisah per tipe kanal + lokal
  async read(locale, channelType) {
    // Kembalikan penimpaan tersimpan saat ini, default bawaan, dan nomor revisi
    const stored = await loadOverride('orders.approved', locale, channelType);
    return {
      revision: stored.revision,
      defaults: defaultText(locale, channelType),
      overrides: stored.overrides, // { title?, body? }
    };
  },
  async save(locale, overrides, revision, actor, channelType) {
    // Validasi placeholder dan simpan dengan penguncian optimistik berbasis revisi
    if (!isValidPlaceholders(overrides)) return 'invalid';
    const updated = await saveOverride({
      id: 'orders.approved',
      locale,
      channelType,
      overrides,
      expectedRevision: revision,
      updatedBy: actor?.userId,
    });
    return updated ? 'saved' : 'conflict';
  },
  sample(locale, source, channelType) {
    // Substitusikan data contoh sintetis ke source dengan logika rendering yang sama (untuk pratinjau draf)
    return renderWithData(source, { orderNo: 'ORD-2026-0001' }, channelType);
  },
}
```

- Mengosongkan `title` atau `body` di UI admin akan memulihkan teks bawaan. Penyimpanan oleh admin menyertakan `revision` untuk mencegah penimpaan bersamaan; mengembalikan `'conflict'` membuat API merespons dengan HTTP `409`.
- Penyimpanan penimpaan dan penerapannya saat pengiriman merupakan tanggung jawab kontributor templat: `content()` harus membaca penimpaan yang tersimpan sebelum merender.

## Memperluas kanal notifikasi

Kanal notifikasi kustom mendaftarkan kelas yang mengimplementasikan antarmuka `ChannelInstance` ke inti notifikasi, tanpa memerlukan pewarisan kelas dasar abstrak. Runtime inti secara otomatis mengelola caching instans per kanal, penjadwalan antrean, lease, dan percobaan ulang.

### 1. Mengimplementasikan dan mendaftarkan kanal kustom minimal

Kanal kustom minimal mendefinisikan `type` statis, `validateConfig()` sinkron opsional, serta tiga metode instans: `validateMessage()`, `prepare()`, dan `send()`:

```ts
// server/channels/team-webhook.ts
import {
  notificationExtensionRegistryToken,
  type ChannelConfig,
  type ChannelContext,
  type ChannelInstance,
  type ChannelPreparationInput,
  type ChannelSendInput,
  type ChannelSendResult,
  type ValidatedChannelMessage,
} from '@nocobase/app-plugin-notification/server';
import type { AppPluginApplication } from '@nocobase/app-server/plugins';
import { ServiceProvider } from '@nocobase/service-provider';

export interface TeamWebhookConfig extends ChannelConfig {
  readonly type: 'team-webhook';
  readonly endpoint: string;
  readonly apiKey: string;
}

export interface TeamMessage {
  readonly text: string;
}

export interface TeamRecipient {
  readonly webhook: true;
}

export class TeamWebhookChannel implements ChannelInstance<
  TeamMessage,
  TeamRecipient,
  TeamMessage
> {
  static readonly type = 'team-webhook';
  static readonly label = 'Team Webhook';

  static validateConfig(config: TeamWebhookConfig): void {
    const url = new URL(config.endpoint);
    if (url.protocol !== 'https:' || url.hostname !== 'hooks.example.com') {
      throw new Error('Webhook endpoint must use a trusted HTTPS domain.');
    }
    if (!config.apiKey?.trim()) {
      throw new Error('apiKey configuration is required.');
    }
  }

  constructor(
    private readonly context: ChannelContext,
    private readonly config: TeamWebhookConfig,
  ) {}

  validateMessage(
    input: unknown,
  ): ValidatedChannelMessage<TeamMessage, TeamRecipient> {
    const text =
      input && typeof input === 'object' ? Reflect.get(input, 'text') : null;
    if (typeof text !== 'string' || !text.trim()) {
      throw new Error('Message text must not be empty.');
    }
    return { message: { text: text.trim() }, recipients: [{ webhook: true }] };
  }

  async prepare({
    message,
  }: ChannelPreparationInput<TeamMessage, TeamRecipient>): Promise<TeamMessage> {
    return message;
  }

  async send({
    message,
    deliveryId,
    signal,
  }: ChannelSendInput<TeamMessage>): Promise<ChannelSendResult> {
    try {
      const res = await fetch(this.config.endpoint, {
        method: 'POST',
        redirect: 'error',
        signal,
        headers: {
          'content-type': 'application/json',
          authorization: `Bearer ${this.config.apiKey}`,
          'x-notification-delivery-id': deliveryId,
        },
        body: JSON.stringify(message),
      });
      await res.body?.cancel();
      if (res.ok) return { status: 'accepted' };
      if (res.status >= 400 && res.status < 500) {
        return {
          status: 'failed',
          disposition: res.status === 429 ? 'same_provider' : 'never',
          error: {
            code: res.status === 429 ? 'TEAM_RATE_LIMITED' : 'TEAM_REJECTED',
            category: res.status === 429 ? 'rate_limit' : 'provider',
            message: 'The team webhook rejected the message.',
          },
        };
      }
      return {
        status: 'submission_unknown',
        error: { category: 'provider', message: 'No explicit acceptance confirmation was received.' },
      };
    } catch {
      return {
        status: 'submission_unknown',
        error: { category: 'network', message: 'Network error; delivery outcome is unknown.' },
      };
    }
  }
}

// Daftarkan di ServiceProvider.boot() (registerChannel / registerProvider lawas sudah usang)
export class TeamChannelProvider extends ServiceProvider<AppPluginApplication> {
  public readonly name = 'app/team-channel';

  public override boot(): Promise<void> {
    this.app.container
      .resolve(notificationExtensionRegistryToken)
      .registerChannelType(TeamWebhookChannel);
    return Promise.resolve();
  }
}

// Augmentasi modul untuk inferensi tipe pesan
declare module '@nocobase/app-plugin-notification' {
  interface NotificationChannelSchemas {
    'team-webhook': {
      readonly message: TeamMessage;
      readonly recipient: TeamRecipient;
    };
  }
}
```

`send()` wajib mengembalikan salah satu dari tiga status secara ketat sesuai respons eksternal:

| `status` yang dikembalikan | Arti | Perilaku percobaan ulang |
| --- | --- | --- |
| `accepted` | Layanan eksternal secara eksplisit mengonfirmasi penerimaan (boleh menyertakan `providerMessageId`) | Pengiriman selesai |
| `failed` | Ditolak secara eksplisit atau tidak pernah terkirim; wajib menentukan `disposition` | `'same_provider'` mencoba ulang pada interval terkonfigurasi (opsional `retryAfterMs`); `'never'` langsung gagal secara terminal |
| `submission_unknown` | Permintaan mungkin sudah terkirim tanpa konfirmasi (seperti 5xx, timeout, koneksi terputus) | **Tidak pernah dicoba ulang otomatis**, guna mencegah pengiriman ganda |

- **Konteks dan siklus hidup**: `ChannelContext` menyediakan `channelName`, `container` (untuk me-resolve layanan host), `publicOrigin`, dan `publicBasePath`. Implementasikan `initialize()` untuk penyiapan koneksi asinkron dan `close()` untuk membersihkan sumber daya milik kanal (jangan pernah menutup layanan container host). Deklarasikan `capabilities: { idempotency: { supported: true, retentionMs? } }` hanya jika layanan eksternal benar-benar melakukan deduplikasi berdasarkan `deliveryId`.
- **Keamanan galat**: Pertahankan `error.code` sebagai pengenal stabil maksimal 64 karakter; log hanya menyimpan `code` dan `category` (jangan pernah menulis kredensial, alamat penerima, atau respons mentah pihak ketiga ke dalam galat).

### 2. Mengintegrasikan dengan templat notifikasi dan perutean pengguna (`resolveUsers` dan `compose`)

Kanal yang hanya mengimplementasikan tiga metode di atas hanya bisa dipanggil melalui `send()` berdasarkan nama kanal. Agar templat notifikasi dapat merutekan secara otomatis ke kanal tersebut melalui `notify()`, tambahkan tiga metode instans pada kelas kanal:

```ts
// Tambahkan pada kanal kustom yang menargetkan pengguna dalam aplikasi:
async resolveUsers(
  userIds: readonly string[],
): Promise<ReadonlyMap<string, readonly ChatRecipient[]>> {
  // Cari ID IM eksternal tiap pengguna secara batch; abaikan pengguna yang tidak ditemukan agar framework melewatinya sebagai no_recipient
  return lookupChatIds(this.context.container, userIds);
}

compose(
  content: NotificationContent,
  recipients: readonly ChatRecipient[],
): ChatMessage {
  // Petakan judul / isi / target templat terender ke bentuk pesan send() milik kanal ini
  return {
    to: recipients,
    title: content.title,
    text: content.body,
  };
}

recipientKey(recipient: ChatRecipient): string {
  // Pengenal penerima yang digunakan untuk pemfilteran dan tampilan tersensor pada log pengiriman
  return recipient.chatUserId;
}
```

- Kanal ber-audiens tetap seperti bot grup tidak memerlukan `resolveUsers()`; mengimplementasikan `compose(content)` saja sudah mengaktifkan **Test send** pada halaman pengaturan admin.

### 3. Mengintegrasikan dengan UI pengaturan admin dan panduan galat

Agar administrator dapat menambah, mengubah, memeriksa mandiri, dan melihat panduan kegagalan untuk kanal di bawah **System settings › Notifications › Channels**, tambahkan varian konfigurasi dan metadata kanal statis.

Pertama, deklarasikan keterulisan bidang dan penyensoran secret dengan `defineConfigVariant()` dari `@nocobase/app-server/config`, lalu pasang pada `configVariants` plugin Anda:

```ts
import { defineConfigVariant } from '@nocobase/app-server/config';

export const teamWebhookVariant = defineConfigVariant({
  section: 'notification',
  group: 'channels.*',
  variant: 'team-webhook',
  fields: {
    enabled: { type: 'boolean', default: true, writable: true },
    endpoint: { type: 'string', required: true, writable: true },
    apiKey: { type: 'string', required: true, secret: true, writable: true },
  },
});
// Daftarkan di defineServerPlugin({ ..., configVariants: [teamWebhookVariant] })
```

Selanjutnya, deklarasikan formulir admin `fields` (mendukung `'text' | 'secret' | 'number' | 'switch' | 'select'`, dengan `optionsFrom` / `optionsWhere` untuk mereferensikan bagian konfigurasi lain seperti `auth.authenticators`), ringkasan tersensor lewat `summarize()`, pemeriksaan mandiri lewat `diagnose()`, serta panduan galat lewat `describeError()` pada kelas kanal:

```ts
static readonly fields: readonly NotificationSettingField[] = [
  { key: 'endpoint', label: 'Webhook URL', input: 'text', required: true },
  { key: 'apiKey', label: 'API Key', input: 'secret', required: true },
];

static summarize(config: TeamWebhookConfig): readonly ChannelConfigSummaryItem[] {
  return [
    { label: 'Endpoint', value: new URL(config.endpoint).origin },
    { label: 'API Key', value: '***', status: config.apiKey ? 'set' : 'unset' },
  ];
}

diagnose(): readonly ChannelIssue[] {
  // Pemeriksaan ringan tanpa efek samping; blocksTest: true menonaktifkan tombol uji dan menampilkan alasannya
  return this.config.apiKey
    ? []
    : [{ message: 'API key belum dikonfigurasi.', blocksTest: true }];
}

static describeError({ code }: ChannelErrorInput): ChannelErrorGuidance | undefined {
  if (code !== 'TEAM_RATE_LIMITED') return undefined;
  return {
    summary: 'Batas laju API eksternal terlampaui',
    action: 'Coba lagi nanti, atau hubungi penyedia untuk menaikkan kuota laju webhook ini.',
  };
}
```

### 4. Ekstensi ringan: Menambahkan penyedia SMS saja

Jika Anda hanya perlu mengintegrasikan platform SMS selain Alibaba Cloud dan Tencent Cloud, **Anda tidak perlu menulis kelas kanal notifikasi secara penuh**. Resolve `smsProviderRegistryToken` dari `@nocobase/app-plugin-notification-providers/sms` di `ServiceProvider.boot()` untuk mendaftarkan penyedia Anda dan memakai ulang pemetaan templat, resolusi nomor telepon, dan penyensoran log milik kanal bawaan `type: sms`:

```ts
import {
  maskedSecret,
  smsProviderRegistryToken,
  SmsProviderError,
} from '@nocobase/app-plugin-notification-providers/sms';

this.app.container.resolve(smsProviderRegistryToken).register({
  service: 'acme',
  validate(options) {
    if (!options.apiKey) throw new Error('acme.apiKey is required.');
  },
  summarize: (options) => [
    {
      label: 'API Key',
      value: maskedSecret(options.apiKey),
      status: options.apiKey ? 'set' : 'unset',
    },
  ],
  create: (options) => ({
    async send({ phone, templateId, params, signName, signal }) {
      const ok = await callAcmeSms({
        apiKey: String(options.apiKey),
        phone,
        templateId,
        params,
        signName,
        signal,
      });
      if (!ok) throw new SmsProviderError('SMS_REJECTED');
      return { messageId: 'msg_123' };
    },
  }),
});
```

Setelah terdaftar, konfigurasikan `type: sms`, `service: acme`, beserta blok opsi `acme:` yang sesuai di `config.yml`. Penyedia SMS kustom tidak boleh pernah mencatat atau menyertakan `params` di pesan galat, karena bisa memuat kode verifikasi.

## Titik ekstensi lanjutan dan batasan runtime

### Titik ekstensi opsional tambahan

- **Pengirim email transaksional bersama (`mailSenderFactoryToken`, `@nocobase/app-server/mailers`)**: Saat Anda membutuhkan email transaksional langsung tingkat rendah tanpa antrean notifikasi atau log pengiriman, panggil `factory.create(name?)` untuk memperoleh `MailSender` khusus yang memuat ulang secara otomatis mengikuti konfigurasi `mailers` (pemanggil bertanggung jawab memanggil `close()`).
- **Direktori pengguna kustom**: Saat mengganti plugin pengguna atau verifikasi bawaan, ikat `notificationUserLocalesToken` (menyediakan lokal penerima bagi `notify()`) atau `userPhoneDirectoryToken` (menyelesaikan nomor telepon E.164 terverifikasi bagi kanal SMS).
- **Hook server Web Push (`webPushServiceToken`)**: Daftarkan `beforeSend(name, hook)` untuk menjalankan otorisasi bisnis atau penekanan foreground sebelum setiap pengiriman (jika pesan menyebut hook yang belum terdaftar, pengiriman gagal secara tertutup), dan `afterSubscribe(name, hook)` untuk menjalankan inisialisasi setelah langganan browser disimpan.
- **Titik ekstensi frontend pendamping**: Untuk menambahkan ikon kanal kustom, petunjuk uji, atau bagian preferensi khusus di UI, gunakan `notificationChannelTypesToken` dan `notificationPreferenceSectionsToken` dari `@nocobase/app-plugin-notification/client`. Untuk mengustomisasi kartu detail kotak masuk dalam aplikasi atau sumber tugas tertunda bagi templat, gunakan `inboxRenderersToken` dan `inboxSourcesToken` dari `@nocobase/app-plugin-notification-in-app/client` bersama topik realtime `notifications:in-app` dari `@nocobase/app-plugin-notification-in-app/realtime`.

### Batasan integrasi dan runtime

- **Urutan pendaftaran plugin**: Di `server/plugins.ts`, `@nocobase/app-plugin-notification/server` **harus ditempatkan sebelum seluruh plugin kanal**, dan eksekutor [Tugas latar belakang](jobs.md) host harus tersedia.
- **Pembaruan langsung vs. batasan restart**: `notification.channels.**` (dengan `inbox` dilindungi dan tidak dapat dihapus), `notification.retry.*`, dan `notification.rateLimits.*` langsung berlaku tanpa restart. **`notification.jobs` (pemilihan backend tugas latar belakang untuk pengiriman notifikasi) tidak dapat ditulis secara online dan memerlukan restart setelah diubah.**
- **Izin dan eject**: Plugin inti mendaftarkan sumber daya pengaturan `notification` dengan tiga aksi: `read`, `manage` (sensitif), dan `configure` (sensitif). Jika Anda membutuhkan kustomisasi mendalam pada rute atau halaman bawaan, jalankan `pnpm nocobase plugin eject notification` untuk melakukan eject sesuai kebutuhan.

## Dokumentasi terkait

- [Tugas latar belakang](jobs.md): Eksekutor dan pengaturan multi-instans Redis Enterprise di balik pengiriman notifikasi asinkron dan percobaan ulang berbatas
- [Realtime](realtime.md): Sinyal invalidasi WebSocket yang menggerakkan lencana pesan belum dibaca kotak masuk dalam aplikasi secara langsung
- [Konfigurasi](configuration.md): `defineConfigVariant`, penyensoran secret, dan pembaruan konfigurasi langsung secara online
- [Otorisasi](authorization.md): Kontrol akses untuk sumber daya pengaturan `notification`
- [Internasionalisasi](i18n.md): Rendering notifikasi sisi server dan sumber daya lokal klien
- [Service token](../../reference/service-tokens.md): Referensi cepat jalur impor service token notifikasi dan mailer
- [Notifikasi](../../../manual/foundation/notifications.md): Panduan admin untuk pengaturan kanal bawaan, pratinjau templat, log pengiriman, dan preferensi pribadi
- [Email](../../../manual/foundation/mail.md): Plugin sinkronisasi kotak surat mandiri untuk utas email pribadi dan tim
