---
title: 監査ログ
metaDescription: "サーバー開発者向けの NocoBase 3 監査ログガイドです。describeAudit() によるルート宣言型計装（単一対象、新規作成後の主キー取得、複数テーブル対象、マスキングと安全境界）から、audit.transports の設定とカスタムドライバー開発の契約まで詳しく解説します。"
---

NocoBase 3 の業務監査は独立したコアライブラリ `@nocobase/audit`（`@nocobase/app-server/audit` サブパスは存在しません）によって提供され、サーバー側で明確な 2 段構成を採用しています。

- **収集層（計装）**：ルート宣言型ミドルウェア `describeAudit()` と組み込み自動収集により、重要な書き込み操作を構造化およびマスク済みの `AuditEvent` へ集約します（業務サービス内から手動で `audit.log()` を呼び出す方式は提供していません）。
- **出力層（`audit.transports`）**：各 `AuditEvent` を `config.yml` で設定した 1 つ以上の出力先へ並列ファンアウトします。オープンソース内蔵の `file`、Enterprise 版の `database`、および独自実装の `AuditTransportDriver` に対応しています。

既定テンプレートには監査パイプラインが組み込まれていますが、**`config.yml` で少なくとも 1 つの `audit.transports` 出力先を設定するまでイベントは一切収集されません。**

> [!TIP]
> 実行時の障害調査、デバッグ出力、HTTP リクエスト履歴には [ログ](logging.md) を使用してください。管理者が **システム設定 › 監査ログ** で履歴の検索、保持期間の調整、Excel エクスポートを行う手順は [監査ログ](../../../manual/foundation/audit-logs.md) を参照してください。

## 1. 計装方法：ルート宣言型の監査

### 自動収集される操作と手動計装が必要な操作を区別する

いずれかの出力先を有効にすると、次の操作はフレームワークによって自動記録されるため重複宣言は不要です。

- **標準データ書き込み API**：`defineRepositoryApiRoutes` が生成する `createOne`、`updateOne`、`deleteOne`（`captureBody: false` を強制。参照系 API は自動除外）
- **実行時設定の変更**：設定ストア経由で行われる設定変更と再起動（`resource: 'config'`）
- **公式プラグインの重要書き込み操作**：認証、ユーザー、権限、API キー、スケジュールタスクなどの公式プラグインには `describeAudit()` 宣言が組み込み済みです。

それ以外の**カスタム業務書き込みルート**には、必要に応じて開発者が `describeAudit()` を装着します。さらに次の 3 つの補助制御が利用できます。

- **明示的な除外**：監査不要なルートに `describeAudit(false)` を装着します（Repository の既定ルールや `autoDetect` より優先されます）。
- **オプトインの全ルート自動検出**：`audit.autoDetect` の既定値は `false` です。`true` に設定すると、`operationId` が宣言済みかつ非表示でないすべての `POST`、`PATCH`、`PUT`、`DELETE` ルートも自動収集されます。
- **冪等リプレイの自動重複排除**：[ルート](routes.md) の `executeIdempotentMutation()` と組み合わせた場合、`2xx` / `3xx` を返しレスポンスヘッダーに `Idempotency-Replayed: true` を含むリトライリクエストは自動的に書き込みがスキップされます。

### よく使う 4 パターンの計装方法

#### 1. 操作前に主キーが判明している場合：`target(c)`

返金、ステータス更新、削除など、パス上に主キーが含まれる操作では `target(c)` で事前に対象を宣言します。

```ts
// server/routes/orders.ts（監査宣言に焦点を当てています。認証、認可、検証の完全な書き方はルートと認可のドキュメントを参照してください）
import { describeAudit } from '@nocobase/audit';

router.post(
  '/orders/:id/refund',
  auth.required({ scopedKeys: true }),
  authz.guard(ORDERS_REFUND),
  describeAudit({
    action: 'orders:refund',
    resource: 'orders',
    operationName: {
      ns: 'my-app',
      key: 'audit.orders.refund',
      defaultValue: 'Refund an order',
    },
    target: (c) => ({ collection: 'orders', key: c.req.param('id') }),
    captureBody: false,
  }),
  async (c) => {
    const record = await refundOrder(c.req.param('id'));
    return c.json({ data: record });
  },
);
```

- **`authz.guard()` の後ろに書いても `403` 時に対象主キーを記録できる理由**：`describeAudit()` の実体はルートへ付与する宣言マーカーであり、外側の監査ミドルウェアが認可ガードに入る前に宣言を読み取って `target(c)` を実行します。そのため、リクエストが拒否されたり例外を投げたりしても事前の対象情報が保持されます。

#### 2. 操作後に主キーが生成される場合：`resolveTargets(result, c)`

リソースの新規作成や非同期ジョブの起動など、処理成功後に初めてレコードの主キーが確定する操作では `resolveTargets` で対象を補完します（シグネチャは `(result, context) => AuditTarget | AuditTargets | undefined` で固定されており、配列ではなくオブジェクトを返します。コールバックが例外を投げた場合は自動的に `target()` の結果を保持してフォールバックします）。

```ts
import { auditRecordKey, describeAudit } from '@nocobase/audit';

// 方法 A：本文キャプチャを許可する場合は、auditRecordKey でレスポンス JSON から主キーを読み取り、機密項目をマスクする
router.post(
  '/orders',
  auth.required({ scopedKeys: true }),
  authz.guard(ORDERS_CREATE),
  describeAudit({
    action: 'orders:create',
    resource: 'orders',
    operationName: {
      ns: 'my-app',
      key: 'audit.orders.create',
      defaultValue: 'Create an order',
    },
    target: () => ({ collection: 'orders' }),
    captureBody: true,
    redact: { fields: ['customerMobile'] },
    resolveTargets: ({ response }) => {
      const id = auditRecordKey(response, 'data', 'id');
      return id === undefined ? undefined : { collection: 'orders', key: id };
    },
  }),
  async (c) => {
    const record = await createOrder(c);
    return c.json({ data: record }, 201);
  },
);

// 方法 B：レスポンスに秘密鍵などの機密情報が含まれる場合（captureBody: false）は、Hono コンテキスト変数で主キーを渡す
router.post(
  '/tokens',
  auth.required(),
  describeAudit({
    action: 'tokens:create',
    resource: 'tokens',
    captureBody: false,
    target: () => ({ collection: 'tokens' }),
    resolveTargets: (_result, c) => {
      const id = c.get('createdTokenId');
      return id ? { collection: 'tokens', key: id } : undefined;
    },
  }),
  async (c) => {
    const { id, secret } = await issueToken();
    c.set('createdTokenId', id);
    return c.json({ data: { id, secret } }, 201);
  },
);
```

#### 3. 関連付けや複数レコード操作：`{ source, targets }`

1 回の操作が起点オブジェクトを軸に複数の対象レコードへ影響を与える場合（キーのローテーション、ロールへのユーザー一括割り当てなど）は、`AuditTargets` オブジェクトを返します。

```ts
describeAudit({
  action: 'roles:assignUsers',
  resource: 'roles',
  target: (c) => ({ collection: 'roles', key: c.req.param('roleId') }),
  resolveTargets: (_result, c) => ({
    source: { collection: 'roles', key: c.req.param('roleId') },
    targets: (c.get('assignedUserIds') ?? []).map((id) => ({
      collection: 'users',
      key: id,
    })),
  }),
});
```

#### 4. 操作名の多言語対応、動的宣言、多層マージ

- **多言語の `operationName`**：固定文字列のほか `{ ns, key, defaultValue? }` も渡せます（自動的に `operationName` と `operationNameI18n` に分離されます）。名前空間 `ns` にはアプリまたはプラグインのパッケージ名を指定し、`server/locales/`（エクスポート時の翻訳用）と `client/locales/`（画面表示用）の両方に訳語を定義します。詳細は [多言語対応](i18n.md) を参照してください。`action` / `resource` を省略した場合は、権限アクション、OpenAPI の `operationId` / 先頭タグ、ルートパスの順にフォールバックされます。
- **動的宣言と多層マージ**：`describeAudit` には関数 `(c) => AuditRouteOptions | false | undefined` も渡せるため、リクエストパラメーターに応じて収集有無やメタデータを動的に切り替えられます。同一ルートに複数の `describeAudit()` を装着した場合は宣言順にマージされ、後続の `undefined` 以外のフィールドが前段を上書きし、`redact` ルールは階層ごとに累積されます。

### 計装のセキュリティ、トランザクション境界、操作主体の識別

- **業務トランザクションからの独立**：監査イベントはリクエスト完了後に非同期配信され、**業務データベースのトランザクションには参加しません**。業務処理がロールバックされても失敗や拒否の試行は確実に記録され、逆に監査の書き込みエラーが主系 API を遅延させたりロールバックさせたりすることもありません。
- **結果判定と `authenticationAttempt: true`**：HTTP `200..399` は `outcome: 'success'`、`401` / `403` は `'denied'`、その他のステータスコードや未捕捉例外は `'failure'` として記録されます。ログイン、二要素認証、パスワードリセットなどの資格情報検証ルートには必ず **`authenticationAttempt: true`** を設定してください。検証失敗時は一律 `'failure'` となり、主体を強制的に `anonymous` に固定、すべての `roles` をクリア、対象 `key` を消去し、本文キャプチャをスキップすることで、パスワード漏えいやアカウント列挙攻撃を防ぎます。
- **本文キャプチャ既定オフと 2 段階マスキング**：アプリ設定の `audit.captureBody` とルート設定の `captureBody` のうち少なくとも一方が `true` で、かつ**どちらも明示的に `false` にされていない**場合のみ JSON 本文を読み取ります（アプリレベルの `audit.captureBody: false` が全体のマスターオフスイッチになります）。書き込み前にパスワード、トークン、シークレット、`authorization`、Cookie、OTP などの機密フィールドおよび文字列内の `Bearer` / `Basic` / JWT、URL クエリ文字列、Webhook トークンを自動マスクし、`audit.redact` やルートレベルの `redact: { fields, paths }` を重ねて適用します（`paths` の名前セグメントは `members.mobile` のように配列要素へも自動的に適用されます）。生の本文が `256 KiB` を超える場合、またはスナップショットが `16 KiB` を超える場合は自動で切り詰められます。
- **操作主体と実クライアント IP**：フレームワークは `anonymous`、`user`、`apiKey`、`agentRun` の 4 種類の `AuditActor` を自動識別します。クライアントの実 IP は [認証](authentication.md) の `auth.advanced.ipAddress.trustedProxies` と `ipAddressHeaders` を再利用します。アプリ独自ヘッダーによる非標準認証を導入している場合は、`ServiceProvider.boot()` 内で `auditServiceToken` を使って主体リゾルバーを追加できます。

```ts
const audit = this.app.container.resolve(auditServiceToken);
audit.registerActorResolver((c) => {
  const apiKeyId = c.req.header('x-internal-key-id');
  const userId = c.req.header('x-internal-user-id');
  return apiKeyId && userId ? { type: 'apiKey', userId, apiKeyId } : undefined;
});
```

## 2. `audit.transports` の設定と拡張

### マルチ宛先ファンアウトと組み込みドライバー

`config.yml` の `audit.transports` は配列ではなく、宛先名をキーとする**オブジェクトマップ**です。複数の宛先を設定すると、コーディネーターは各宛先へ独立した `structuredClone(event)` コピーを並列配信するため、ローカルファイル、データベース、外部 SIEM への同時出力が可能です。

```yaml
# config.yml
audit:
  transports:
    localFile:
      driver: file
      options:
        path: logs/audit.jsonl
        maxFileSizeMB: 50
    # Enterprise プラグインを有効化するとデータベースへも並列書き込み可能（options は指定不可）
    history:
      driver: database
```

- **オープンソース内蔵 `file` ドライバー**：UTC 日付と `maxFileSizeMB`（既定 `50`）でローテーションしながら JSON Lines ファイル（`<stem>.<YYYY-MM-DD>.<000000>.jsonl`）へ書き出し、起動時およびローテーション後に `retentionDays` に従って期限切れアーカイブを自動削除します。相対 `path` は `storage/` を基準とし、ストレージルート外への逸脱は禁止されています（絶対パスも指定可能です）。**各ファイルパスは単一インスタンスで占有する必要があります。**複数プロセスで同一ファイルを共有すると書き込みが交錯して破損するため、クラスター環境では Enterprise 版の `database` ドライバーを使用するか、ノードごとに別パスへ出力して外部コレクターで集約してください。
- **Enterprise 版 `database` ドライバー（`@nocobase/app-plugin-audit`）**：必要に応じてプラグインをインストールし、`server/plugins.ts` の `defineServerPlugins([...])` に `@nocobase/app-plugin-audit/server` を登録します（管理画面が必要な場合は `client/plugins.ts` で `@nocobase/app-plugin-audit/client` のデフォルトエクスポート `audit()` を呼び出します）。その後、データベースマイグレーションを実行し、`config.yml` に `driver: database` を設定します。利用時は次の 4 点に注意してください。
  1. `driver: database` では **`options` の指定が厳禁** です（任意のキーを渡すと起動時にエラーになります）。また、1 アプリにつき `database` 宛先は 1 つだけ設定してください。
  2. 保持期間は実行時設定 `audit.retentionDays` から読み取られ、プラグインが [バックグラウンドジョブ](jobs.md) 経由で毎日 UTC `03:00` に期限切れログとエクスポートファイルを自動削除します。
  3. 非同期 Excel エクスポートでは、[ファイルストレージ](file-storage.md) に `visibility: 'private'` かつ公開 `url` を持たない非公開ディスクが必須です（マルチインスタンスのクラスターでは共有 S3 / OSS を使用してください。詳細は [クラスター構成概要](../../../manual/operations/cluster/overview.md) を参照）。
  4. プラグインは [認可](authorization.md) に `audit.logs` の `read`、`export`（`risk: 'sensitive'`）、`manage`（`risk: 'high'`。明示的に許可されたスコープ付き API キーから呼び出し可能ですが、呼び出し元に従う Agent では既定で除外されます）を登録します。拡張開発では `@nocobase/app-plugin-audit/server/tokens`（`auditStoreToken`、`auditExportsToken`）や `route-kit` を再利用でき、`pnpm nocobase plugin eject audit --list` でページやエンドポイントをイジェクトしてカスタマイズすることも可能です。

### ドライバーが受け取る `AuditEvent` データ契約

外部 SIEM、Kafka、ClickHouse、オブジェクトストレージ、Webhook 向けのカスタムトランスポートドライバーを実装する前に、`write(event, { signal })` に渡される標準化イベント構造（マスキングおよびサイズ制限適用済み）を確認しておきます。

```ts
// @nocobase/audit からエクスポート
export type AuditActor =
  | { readonly type: 'anonymous' }
  | { readonly type: 'user'; readonly userId: string }
  | { readonly type: 'apiKey'; readonly userId: string; readonly apiKeyId: string }
  | { readonly type: 'agentRun'; readonly userId: string; readonly runId: string };

export interface AuditTarget {
  readonly collection: string;
  readonly key?: unknown; // スカラー主キーまたは複合主キーオブジェクト
}

export interface AuditEvent {
  readonly requestId: string;
  readonly resource: string;
  readonly action: string;
  readonly operationName: string;
  readonly operationNameI18n?: { readonly ns: string; readonly key: string };
  readonly source?: AuditTarget;
  readonly targets: readonly AuditTarget[];
  readonly actor: AuditActor;
  readonly roles: readonly string[];
  readonly ip?: string;
  readonly userAgent?: string;
  readonly outcome: 'success' | 'failure' | 'denied';
  readonly status: number;
  readonly durationMs: number;
  readonly occurredAt: string; // ISO 8601 UTC タイムスタンプ
  readonly request?: unknown;  // captureBody 有効時のみ存在
  readonly response?: unknown; // captureBody 有効時のみ存在
  readonly metadata?: unknown; // 設定変更などの内部イベントで付与される場合あり
}
```

### 3 ステップでカスタム `AuditTransportDriver` を拡張する

#### ステップ 1：ドライバーファクトリーを実装する

`AuditTransportDriver` インターフェースを実装し、`createTransport(options, context)` で設定を同期検証、`write()` で `signal` をそのまま引き継ぎ、失敗時は規約に沿った機械可読コード `error.code` を付与して報告します。

```ts
// server/providers/audit-webhook.ts
import type { Application } from '@nocobase/app-server/application';
import {
  auditServiceToken,
  type AuditEvent,
  type AuditTransportDriver,
} from '@nocobase/audit';
import { ServiceProvider } from '@nocobase/service-provider';

const webhookAuditDriver: AuditTransportDriver = {
  name: 'webhook',
  createTransport(options, context) {
    const endpoint = options.endpoint;
    if (typeof endpoint !== 'string' || !endpoint.startsWith('https://')) {
      throw new Error('webhook audit driver requires an https endpoint.');
    }
    const headers: Record<string, string> = {
      'content-type': 'application/json',
    };
    if (typeof options.token === 'string' && options.token) {
      headers.authorization = `Bearer ${options.token}`;
    }

    const controller = new AbortController();
    return {
      async write(event: AuditEvent, { signal }) {
        const res = await fetch(endpoint, {
          method: 'POST',
          headers,
          body: JSON.stringify({ destination: context.name, event }),
          signal: AbortSignal.any([signal, controller.signal]),
        });
        if (!res.ok) {
          throw Object.assign(new Error('Audit webhook rejected event.'), {
            code: String(res.status),
          });
        }
      },
      close() {
        controller.abort();
      },
    };
  },
};
```

#### ステップ 2：ルート構築前にドライバーを登録する

カスタム `ServiceProvider` の `register()` または `boot()` で `auditServiceToken` を解決してドライバーを登録します（ルートミドルウェアの装着前に完了している必要があります。ドライバー名は英数字で始まり、`_`、`.`、`-` を含めることができ、最大 64 文字です）。

```ts
export default class AuditWebhookProvider extends ServiceProvider<Application> {
  readonly name = 'app/audit-webhook';

  override boot(): void {
    const audit = this.app.container.resolve(auditServiceToken);
    audit.registerDriver(webhookAuditDriver);
  }
}
```

#### ステップ 3：`config.yml` で有効化する

`audit.transports` にドライバー名を指定するだけで有効化できます。内蔵の `file` や Enterprise 版の `database` との並列二重書き込みも可能です。

```yaml
# config.yml
audit:
  transports:
    localFile:
      driver: file
      options:
        path: logs/audit.jsonl
    siem:
      driver: webhook
      options:
        endpoint: https://siem.example.com/ingest/audit
```

### 本番品質ドライバーで順守すべき 5 つの契約

1. **同期検証と遅延非同期接続**：`createTransport(options, context)` は同期関数でなければなりません。必須項目の不足や形式不正があれば即座に例外を投げ、設定不備のままアプリが起動するのを防ぎます。接続プール構築やリモートセッション初期化が必要な場合は初回の `write()` まで遅延させ、シングルトン Promise を再利用してください。`context` には `{ name, paths: { storageDir }, report? }` が渡されます。
2. **1 回あたり `1` 秒の書き込みタイムアウトと `AbortSignal` の順守**：`AuditCoordinator` は各 `write()` に **`1` 秒**の制限時間を課して `signal` を中断します。ドライバーは必ず `signal` を下流へ渡し、キャンセル時にネットワークやディスク I/O を速やかに解放して、遅延した宛先が実行中スロットを占有し続けないようにします。
3. **宛先ごと最大 `64` 件の並行バックプレッシャーへの対応**：各宛先で同時に許可される実行中書き込みは最大 **`64` 件**です。上限を超えた新規イベントは直接破棄され警告カウントへ計上されます。高スループットまたは高遅延なリモート宛先（HTTP SIEM、オブジェクトストレージ、Kafka など）では、ドライバー内部で**軽量なインメモリバッチバッファリング**を行い（`write()` は即座にキュー投入して返り、バックグラウンドで件数または時間窓ごとに一括送信）、`close()` で残余バッファをベストエフォートでフラッシュすることを推奨します。
4. **イベント原文を漏らさない安全なエラー報告**：`write()` が例外を投げた際、コーディネーターは機械可読コード形式（`EACCES` や `WEBHOOK_TIMEOUT` などの大文字識別子、または `503` のような数字のみ、最大 32 文字）に一致する `error.code` のみを抽出し、それ以外は一律 `UNKNOWN` として扱います。エラーは宛先ごとに `60` 秒間隔でスロットリングされて `audit` ロガーへ出力され、**`error.message` は一切出力されません**。ドライバーが自ら `context.report?.(message)` を呼び出す際も、イベント内容や認証情報を決して連結しないでください。
5. **`close()` のドレイン時間枠とシャットダウン順序**：アプリ停止時、コーディネーターは先に実行中の書き込みを中断してから、各宛先に **`1` 秒**の予算を与えて `close()` を実行します。カスタムアプリで `server/app.ts` を手動組み立てする場合は、既定テンプレートと同様にドライバー登録プロバイダー、データベースプロバイダー、`addRuntimeContributions(runtime)` の**後**に `AuditProvider` を登録し、シャットダウン時に監査トランスポートをドレインしてから基盤接続を閉じる順序を保証してください。

## 付録：`audit` 設定項目クイックリファレンス

設定階層と `config.locked` によるロックの仕組みは [設定](configuration.md) を参照してください。

| 設定項目 | 既定値 | 反映方式 | 説明 |
| --- | --- | --- | --- |
| `audit.retentionDays` | `180` | オンラインライブ反映（`read-on-use`） | 整数 `7..3650` 日、`AUDIT_RETENTION_DAYS` からマッピング。DB クリーンアップはリアルタイム読み取り、ファイル宛先は起動時のみ継承 |
| `audit.enabled` | `true` | 再起動が必要 | マスタースイッチ。`transports` 宛先が 1 つ以上設定されている場合のみ収集が有効化されます |
| `audit.autoDetect` | `false` | 再起動が必要 | `true` にすると、`operationId` を持ち非表示でない書き込みルートを追加で自動収集します |
| `audit.captureBody` | 未設定（オフ） | 再起動が必要 | アプリ全体の本文キャプチャスイッチ。`false` にするとすべてのルートレベル `captureBody: true` を上書きして無効化します |
| `audit.redact` | なし | 再起動が必要 | アプリレベルのマスキング規則（`{ fields?, paths? }`）。組み込み規則およびルートレベル規則に重ねて適用 |
| `audit.transports` | なし | 再起動が必要 | 名前付き宛先マップ（`<name>: { driver, options? }`）。同一イベントをすべての宛先へ並列配信 |

## 関連ドキュメント

- [ログ](logging.md)：構造化実行ログ、HTTP アクセスログ、Pino マスキング設定
- [ルート](routes.md)：カスタム業務 API、Repository データルート、冪等書き込み
- [認証](authentication.md)：本人確認、スコープ付き API キー、信頼プロキシによる IP 解決
- [認可](authorization.md)：ページおよび操作権限、`risk` 分類、API キーと Agent の権限境界
- [設定](configuration.md)：設定ファイルの階層、`AUDIT_RETENTION_DAYS` 環境変数、`config.locked` ロック
- [バックグラウンドジョブ](jobs.md)：非同期エクスポートワーカー、日次クリーンアップ定期ジョブ、Enterprise 版 Redis バックエンド
- [ファイルストレージ](file-storage.md)：監査エクスポート向けの非公開ローカルまたは S3 / OSS ディスク設定
- [サービストークン一覧](../../reference/service-tokens.md)：`auditServiceToken` などコアおよびプラグインのサービストークン一覧
- [監査ログ](../../../manual/foundation/audit-logs.md)：管理者がシステム設定で検索、絞り込み、エクスポート、保持期間の調整を行う操作ガイド
