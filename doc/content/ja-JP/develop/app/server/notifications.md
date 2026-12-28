---
title: 通知
metaDescription: "NocoBase 3 サーバーで通知機能を開発する方法：notify()、send()、sendTransient() の呼び出しと配信状態の追跡、通知テンプレートの拡張（オンライン編集可能な文面とチャネル別バージョン対応）、および ChannelInstance、defineConfigVariant、smsProviderRegistryToken による通知チャネル拡張。"
---

NocoBase 3 のデフォルトテンプレートには、通知コアに加え、アプリ内通知、メール、SMS、グループボット、ブラウザー通知などの標準通知チャネルが組み込まれています。サーバー側の開発は、**送信呼び出しと状態追跡**、**通知テンプレートの拡張**、および**通知チャネルの拡張**の 3 つを中心に進めます。

> [!TIP]
> 管理画面で組み込みチャネルを設定したり、配信履歴や個人の受信設定を確認したりする場合は [通知](../../../manual/foundation/notifications.md) を参照してください。メンバーが個人またはチームの業務メールボックスを接続してメールを送受信する場合は [メール](../../../manual/foundation/mail.md) を参照してください。SMS 認証コードや電話番号連携については、`@nocobase/app-plugin-verification` を導入している場合は認証プラグインを優先的に使用してください。

## 通知の送信と状態追跡

コンテナから `notificationServiceToken`（`@nocobase/app-plugin-notification/server`）を解決し、宛先の種類と機密度に応じて送信メソッドを選択します。

| メソッド | 宛先 | 配信方式と主な用途 |
| --- | --- | --- |
| `notify(kind, input)` | アプリ内ユーザー ID | **推奨**。通知テンプレートの方針と個人設定に従ってルーティングし、[バックグラウンドジョブ](jobs.md) 経由で非同期リトライと配信履歴の記録を行う |
| `send(input)` | 生の宛先アドレスまたはグループ Webhook | 名前付きチャネルを直接指定する。外部メールアドレス、電話番号、固定グループボットに適している |
| `sendTransient(input)` | 生の宛先アドレス | **DB 永続化なし、キュー投入なし、自動リトライなし**。ワンタイム機密資格情報や一時ログインリンク専用 |

```ts
import { notificationServiceToken } from '@nocobase/app-plugin-notification/server';

const notifications = app.container.resolve(notificationServiceToken);

// 1. システムユーザー向け：通知テンプレート経由（推奨）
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

// 2. 外部アドレスまたは固定グループボット向け：チャネル名指定で直接送信
await notifications.send({
  idempotencyKey: `deploy:${releaseId}`,
  messages: {
    'ops-feishu': {
      title: 'リリース完了',
      text: `バージョン ${releaseTag} が公開されました。`,
      target: { type: 'url', url: 'https://apps.example.com/deployments/42' },
    },
  },
});

// 3. ワンタイム機密資格情報：メモリ内直接送信のみ（notify / send の使用厳禁）
const [result] = await notifications.sendTransient({
  channel: 'system-sms',
  message: {
    to: '+8613800138000',
    template: 'code',
    params: { code: oneTimeCode },
  },
});
```

- **冪等性と競合保護**：同一イベントの重複処理では必ず同じ `idempotencyKey` を再利用してください。同じキーで宛先、データ、またはメッセージ内容を変更して送信すると、`NotificationIdempotencyConflictError`（`IDEMPOTENCY_KEY_CONFLICT`）が送出されます。
- **遷移先 URL と発生元の紐付け**：`target` にアプリ内相対パスを指定する際はデプロイのマウントプレフィックスを含めないでください。`app.publicOrigin` を設定すると、メールテンプレート向けに完全な `targetUrl` が自動生成されます。`source.label` は配信履歴の検索と表示に使う項目であり、本文には含めないでください。
- **状態監視と再送**：キュー投入の成功は相手への到達を意味しません。`getByIdempotencyKey()`、`getNotification()`、`onStatusChanged()` で配信状態を追跡します。`retryDelivery({ deliveryId, reason })` を呼び出せるのは終端状態 `failed` のみです。ネットワークタイムアウトによる `unknown` 状態では、外部側の結果を先に確認してから再送を判断してください。

## 通知テンプレートの拡張

**通知テンプレート（コードおよび API 上では `kind` と呼びます）**は、業務イベントを所有するモジュールがコードで登録します。登録すると、**システム設定 › 通知 › 通知テンプレート** と **個人設定 › 通知** に自動で表示されます。

### 1. 基本的な通知テンプレートを登録する

`ServiceProvider.boot()` で `notificationTemplateRegistryToken`（エイリアス：`notificationKindRegistryToken`）を解決して `register()` を呼び出し、`shutdown()` で返された登録解除関数を呼び出します。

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
      category: '注文',
      categoryKey: 'orders',
      name: '注文承認完了',
      trigger: '注文が承認されたときに送信',
      recipients: '注文担当者',
      businessRule: '承認が完了するたびに発火',
      locales: ['ja-JP', 'en-US'],
      languagePolicy: '受信者の言語で送信し、既定で日本語にフォールバック',
      variables: [{ name: 'orderNo', description: '注文番号' }],
      channels: { 'in-app': 'required', email: 'on', 'web-push': 'off' },
      content: ({ locale, data, channelType, targetUrl }) => {
        const orderNo = String(data.orderNo);
        const link =
          channelType === 'email' && targetUrl ? `\n${targetUrl}` : '';
        if (locale === 'en-US') {
          return {
            title: `Order ${orderNo} approved`,
            body: `Order ${orderNo} has been approved.${link}`,
          };
        }
        return {
          title: `注文 ${orderNo} が承認されました`,
          body: `注文 ${orderNo} は承認され、次の処理へ進めます。${link}`,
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

- **`content()` と `sample` の制約**：`content()` は純粋関数である必要があります（`{ title, body, html? }` のみを返し、DB クエリや外部 API 呼び出しを行わないこと）。あわせて合成プレビューデータ `sample`（または `render` / `applicationTemplate`）の指定が必須で、欠落すると `register()` が検証エラーを送出します。
- **`categoryKey`**：アプリ内受信箱でのカテゴリ絞り込みに使用されます。省略時は `category` の既定テキストから自動導出されるため、表示文言が変わり得る場合は明示的に固定することを推奨します。

### 2. チャネルルーティング方式と多言語を制御する

業務要件に応じて、通知テンプレートは 3 通りのチャネル宣言方式に対応しています。

| 方式 | `channelSelection` と `channels` の書き方 | 適用シーン |
| --- | --- | --- |
| **ユーザー設定（既定）** | 省略または `'recipient'`、`channels: { 'in-app': 'required', email: 'on', 'web-push': 'off' }` | 通常のユーザー向け通知。`'required'` は必須送信、`'on'` / `'off'` はユーザーが切替可能。**`in-app` は常に必須** |
| **送信側指定** | `channelSelection: 'sender'`、`channels: ['in-app', 'email']` | 業務ルールやフローノードが送信ごとにチャネルを決定。`notify()` で `channelTypes` の指定が必須となり、個人設定画面には表示されない |
| **カタログ登録のみ** | `channels: () => [...]` に加え `render(locale, 'definition' \| 'sample', channelType?)` を提供 | アカウントを持たない外部メール宛て（ユーザー招待など）。業務側が直接 `send()` を呼び出し、管理画面では一覧表示とプレビューのみ提供 |

管理画面の表示項目（`category`、`name`、`trigger`、`variables[].description`、`variables[].group`）には、プレーン文字列のほか `{ ns, key, defaultValue }` も指定でき、フロントエンドの対応名前空間の言語リソースによって画面言語へ翻訳されます。1 通の本文に宣言済み全言語を併記する場合は、`localeMode: 'combined'` を指定します。

### 3. 管理画面での文面オンライン編集に対応する（`applicationTemplate`）

既定では登録したテンプレート文面はコード上の読み取り専用です。管理者が **システム設定 › 通知 › 通知テンプレート** で件名と本文をオンライン調整し、変数を挿入してリアルタイムプレビューできるようにしたい場合は、登録時に `applicationTemplate` を提供します。

```ts
applicationTemplate: {
  byChannel: true, // 任意：「チャネル種別 + 言語」ごとに独立したバージョンを保存
  async read(locale, channelType) {
    // 現在の永続上書き、組み込み既定文面、リビジョン番号を返す
    const stored = await loadOverride('orders.approved', locale, channelType);
    return {
      revision: stored.revision,
      defaults: defaultText(locale, channelType),
      overrides: stored.overrides, // { title?, body? }
    };
  },
  async save(locale, overrides, revision, actor, channelType) {
    // プレースホルダーの妥当性を検証し、revision による楽観ロックで保存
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
    // 下書きプレビュー用に同一の描画ロジックで合成サンプルデータを差し込む
    return renderWithData(source, { orderNo: 'ORD-2026-0001' }, channelType);
  },
}
```

- 管理者が `title` または `body` を空にすると組み込み文面へ復元されます。管理画面からの保存には同時上書き防止の `revision` が付与され、`'conflict'` を返すと API は自動的に HTTP `409` を返却します。
- 上書き文面の永続化と配信時の適用はテンプレート提供側の責務です。`content()` 内では保存済みの上書き文面を優先的に読み込んでから描画してください。

## 通知チャネルの拡張

通知チャネルは `ChannelInstance` インターフェースを実装したクラスをコアへ登録するだけで拡張でき、抽象基底クラスを継承する必要はありません。名前付きチャネルごとのインスタンスキャッシュ、キュースケジューリング、リース、リトライはコアランタイムが自動管理します。

### 1. 最小構成のカスタムチャネルを実装して登録する

最小構成のカスタムチャネルは、静的識別子 `type`、任意の同期設定検証 `validateConfig()`、および `validateMessage()`、`prepare()`、`send()` の 3 つのインスタンスメソッドで構成されます。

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
  static readonly label = 'チーム Webhook';

  static validateConfig(config: TeamWebhookConfig): void {
    const url = new URL(config.endpoint);
    if (url.protocol !== 'https:' || url.hostname !== 'hooks.example.com') {
      throw new Error('Webhook URL には信頼された HTTPS ドメインを指定してください。');
    }
    if (!config.apiKey?.trim()) {
      throw new Error('apiKey 設定が不足しています。');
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
      throw new Error('メッセージ本文 text は空にできません。');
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
            message: 'チーム Webhook がこのメッセージを拒否しました。',
          },
        };
      }
      return {
        status: 'submission_unknown',
        error: { category: 'provider', message: '明確な受理確認を受信できませんでした。' },
      };
    } catch {
      return {
        status: 'submission_unknown',
        error: { category: 'network', message: 'ネットワーク異常のため到達有無を確認できません。' },
      };
    }
  }
}

// ServiceProvider.boot() で登録（旧 registerChannel / registerProvider は非推奨）
export class TeamChannelProvider extends ServiceProvider<AppPluginApplication> {
  public readonly name = 'app/team-channel';

  public override boot(): Promise<void> {
    this.app.container
      .resolve(notificationExtensionRegistryToken)
      .registerChannelType(TeamWebhookChannel);
    return Promise.resolve();
  }
}

// モジュール拡張を宣言し、型付き呼び出しでメッセージ構造を推論させる
declare module '@nocobase/app-plugin-notification' {
  interface NotificationChannelSchemas {
    'team-webhook': {
      readonly message: TeamMessage;
      readonly recipient: TeamRecipient;
    };
  }
}
```

`send()` は外部サービスの応答に応じて、次の 3 種類のステータスを厳密に返す必要があります。

| 戻り値 `status` | 意味 | リトライ挙動 |
| --- | --- | --- |
| `accepted` | 外部サービスが受理を明確に確認した（`providerMessageId` を付与可能） | 配信を完了する |
| `failed` | 明確に拒否された、または送信前の失敗。`disposition` の指定が必須 | `'same_provider'` は設定間隔でリトライ（任意で `retryAfterMs`）、`'never'` は即座に終端失敗とする |
| `submission_unknown` | リクエスト送出済みかもしれないが確認応答を得られない（5xx、タイムアウト、切断など） | 重複送信を防ぐため**自動リトライしない** |

- **コンテキストとライフサイクル**：`ChannelContext` は `channelName`、`container`（ホストサービスの解決用）、`publicOrigin`、`publicBasePath` を提供します。非同期の接続初期化には `initialize()`、自前接続の破棄には `close()` を実装できます（ホストコンテナのサービスは閉じないでください）。外部サービスが実際に `deliveryId` で重複排除を行う場合にのみ、`capabilities: { idempotency: { supported: true, retentionMs? } }` を宣言します。
- **エラーの安全性**：`error.code` は 64 文字以内の安定した識別子とし、ログには `code` と `category` のみを永続化します（資格情報、宛先アドレス、サードパーティの生レスポンス本文をエラーへ含めないでください）。

### 2. 通知テンプレートとユーザールーティングへ連携する（`resolveUsers` と `compose`）

上の 3 メソッドのみを実装したチャネルは、`send()` でチャネル名を直接指定して送信する場合にのみ利用できます。業務通知テンプレートから `notify()` 経由で自動ルーティングできるようにするには、チャネルクラスに次の 3 つのインスタンスメソッドを追加します。

```ts
// アプリ内ユーザー向けカスタムチャネルクラスに追加：
async resolveUsers(
  userIds: readonly string[],
): Promise<ReadonlyMap<string, readonly ChatRecipient[]>> {
  // 各ユーザーの外部 IM ID を一括照会。見つからないユーザーは省略すればフレームワークが no_recipient としてスキップ
  return lookupChatIds(this.context.container, userIds);
}

compose(
  content: NotificationContent,
  recipients: readonly ChatRecipient[],
): ChatMessage {
  // テンプレートが描画した title / body / target を本チャネルの send() 用メッセージ構造へ組み立てる
  return {
    to: recipients,
    title: content.title,
    text: content.body,
  };
}

recipientKey(recipient: ChatRecipient): string {
  // 配信履歴の絞り込みおよびマスク表示に使う受信者識別子
  return recipient.chatUserId;
}
```

- グループボットのような固定宛先チャネルでは `resolveUsers()` は不要です。`compose(content)` のみを実装すれば管理画面の「テスト送信」に対応できます。

### 3. 管理画面の設定ページとエラー対処ガイドに対応する

管理者が **システム設定 › 通知 › チャネル** からそのチャネルを直接追加、編集、自己診断し、分かりやすいエラー対処ガイドを確認できるようにするには、設定バリアントとチャネルの静的メタデータを追加します。

まず `@nocobase/app-server/config` の `defineConfigVariant()` でフィールドの書き込み可否とシークレットのマスキング規則を宣言し、プラグインの `configVariants` に登録します。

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
// defineServerPlugin({ ..., configVariants: [teamWebhookVariant] }) に登録
```

続いてチャネルクラス上に、管理フォームの `fields`（`'text' | 'secret' | 'number' | 'switch' | 'select'` に対応し、プルダウン選択肢は `optionsFrom` / `optionsWhere` で `auth.authenticators` などの他設定セクションを参照可能）、マスク済みサマリー `summarize()`、設定自己診断 `diagnose()`、エラー対処ガイド `describeError()` を宣言します。

```ts
static readonly fields: readonly NotificationSettingField[] = [
  { key: 'endpoint', label: 'Webhook URL', input: 'text', required: true },
  { key: 'apiKey', label: 'API キー', input: 'secret', required: true },
];

static summarize(config: TeamWebhookConfig): readonly ChannelConfigSummaryItem[] {
  return [
    { label: 'エンドポイント', value: new URL(config.endpoint).origin },
    { label: 'API キー', value: '***', status: config.apiKey ? 'set' : 'unset' },
  ];
}

diagnose(): readonly ChannelIssue[] {
  // 低コストかつ副作用なしの検査。blocksTest: true でテスト送信ボタンを無効化し理由を表示
  return this.config.apiKey
    ? []
    : [{ message: 'API キーが未設定です。', blocksTest: true }];
}

static describeError({ code }: ChannelErrorInput): ChannelErrorGuidance | undefined {
  if (code !== 'TEAM_RATE_LIMITED') return undefined;
  return {
    summary: '外部 API のレート制限に達しました',
    action: 'しばらくしてから再試行するか、提供元へこの Webhook の呼び出し上限引き上げを依頼してください。',
  };
}
```

### 4. 軽量拡張：SMS プロバイダーのみを追加する

Alibaba Cloud や Tencent Cloud 以外の SMS プラットフォームを接続したいだけであれば、**完全な通知チャネルクラスを書く必要はありません**。`ServiceProvider.boot()` で `@nocobase/app-plugin-notification-providers/sms` の `smsProviderRegistryToken` を解決してプロバイダーを登録すれば、組み込み `type: sms` チャネルのテンプレートマッピング、電話番号解決、ログマスキングをそのまま再利用できます。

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

登録後、`config.yml` に `type: sms`、`service: acme`、および対応する `acme:` パラメーターセクションを設定するだけで利用できます。カスタム SMS プロバイダーでは、認証コードを含み得る `params` をログやエラーメッセージに絶対に出力しないでください。

## 高度な拡張ポイントと実行時の制約

### その他の任意拡張ポイント

- **共有トランザクションメーラー（`mailSenderFactoryToken`、`@nocobase/app-server/mailers`）**：通知キューや配信履歴を介さず、低レベルで直接トランザクションメールを送信したい場合は、`factory.create(name?)` を呼び出して `mailers` 設定のライブ更新に追従する専用 `MailSender` を取得します（`close()` の呼び出しは利用側の責務です）。
- **カスタムユーザーディレクトリ**：既定のユーザーまたは認証プラグインを差し替える場合は、`notificationUserLocalesToken`（`notify()` へ受信者言語を提供）や `userPhoneDirectoryToken`（SMS チャネル向けに E.164 検証済み電話番号を解決）を独自にバインドできます。
- **Web Push サーバーフック（`webPushServiceToken`）**：`beforeSend(name, hook)` で個別配信前の業務認可やフォアグラウンド抑止を実装でき（メッセージが明示指定したフック名が未登録の場合は fail-closed で拒否）、`afterSubscribe(name, hook)` でブラウザー購読保存後の初期化を実行できます。
- **対応するフロントエンド拡張ポイント**：カスタムチャネルのアイコン、テスト送信ヒント、個人設定ページの専用セクションを追加するには、クライアント側で `@nocobase/app-plugin-notification/client` の `notificationChannelTypesToken` と `notificationPreferenceSectionsToken` を使用します。通知テンプレート向けにアプリ内受信箱の詳細カードや未処理ソースをカスタマイズするには、`@nocobase/app-plugin-notification-in-app/client` の `inboxRenderersToken`、`inboxSourcesToken`、および `@nocobase/app-plugin-notification-in-app/realtime` のトピック `notifications:in-app` を使用します。

### 統合と実行時の制約

- **プラグインの登録順序**：`server/plugins.ts` では、`@nocobase/app-plugin-notification/server` を**必ずすべてのチャネルプラグインより前に登録**し、ホストの [バックグラウンドジョブ](jobs.md) エグゼキューターが利用可能であることを確認してください。
- **ライブ更新と再起動の境界**：`notification.channels.**`（うち `inbox` は保護対象で削除不可）、`notification.retry.*`、`notification.rateLimits.*` はオンラインで即時反映されます。**`notification.jobs`（通知配信に使うバックグラウンドジョブバックエンド名の指定）はオンライン書き込み不可であり、変更後に再起動が必要です。**
- **権限とイジェクトによるカスタマイズ**：コアプラグインは設定リソース `notification` を登録し、`read`、`manage`（機密）、`configure`（機密）の 3 アクションを備えます。組み込みルートや画面を深くカスタマイズしたい場合は、`pnpm nocobase plugin eject notification` を実行して必要な単位をイジェクトできます。

## 関連ドキュメント

- [バックグラウンドジョブ](jobs.md)：通知の非同期配信と上限付きリトライを支えるエグゼキューターおよび Enterprise 版 Redis マルチインスタンス構成
- [リアルタイム通信](realtime.md)：アプリ内受信箱の未読バッジをリアルタイム更新する WebSocket 無効化通知
- [設定](configuration.md)：`defineConfigVariant`、シークレットマスキング、およびオンラインライブ更新の仕組み
- [認可](authorization.md)：設定リソース `notification` の権限管理
- [多言語対応](i18n.md)：サーバー側の通知文面レンダリングとクライアント側の多言語リソース
- [サービストークン一覧](../../reference/service-tokens.md)：通知およびメーラー関連サービストークンのインポートパス早見表
- [通知](../../../manual/foundation/notifications.md)：組み込みチャネル設定、通知テンプレートプレビュー、配信履歴、および個人設定の操作ガイド
- [メール](../../../manual/foundation/mail.md)：個人およびチームの業務メールを送受信するための独立したメール同期プラグイン
