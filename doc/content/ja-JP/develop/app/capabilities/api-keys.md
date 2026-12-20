---
title: API キー
metaDescription: "NocoBase 3 アプリで個人キーとシステムキーを導入し、auth.required({ scopedKeys: true })、humanOnly 制御、テンプレート、動的ルールを設定する方法を解説します。"
---

`@nocobase/app-plugin-api-keys` は Better Auth の API Key プラグインを土台に、NocoBase のスコープ付き権限検証、システムキー、動的キールールを追加し、スクリプトや外部連携が `x-api-key` ヘッダーで API を呼び出せるようにします。**個人設定 › 個人 API キー** や **システム設定 › API キー** の操作手順は[API キー](../../../manual/foundation/api-keys.md)を参照してください。

## 組み込みとセットアップ

ランタイム登録と Better Auth 設定の両方が必要です。

1. `server/plugins.ts` に `@nocobase/app-plugin-api-keys/server`、`client/plugins.ts` に `@nocobase/app-plugin-api-keys/client` を登録します。
2. `server/config/auth.ts` の `plugins` に `apiKey()`、`client/config/auth.ts` の `plugins` に `apiKeyClient()` を追加します。
3. `server/config/` で `@nocobase/app-plugin-api-keys/config` の `defineApiKeysConfig()` を `apiKeys` として宣言し、`pnpm nocobase db apply` を実行します。

サーバープラグイン登録だけでは `apikey` テーブルが作られるのみでエンドポイントが有効にならず、マイグレーションなしで `apiKey()` だけ追加するとデータベース書き込みが失敗します。`apiKey()` は 4 つの上書き可能な既定値（`enableSessionForAPIKeys: true`、`rateLimit: { enabled: false }`、`requireName: true`、`maximumNameLength: 100`）を設定します。セッション解決のため `enableSessionForAPIKeys: true` を維持してください。

クライアントプラグインはイジェクト可能な **個人 API キー**（`/me/api-keys`）と **システム API キー**（`/settings/api-keys`、`members`、`rules` を含む）ページを登録します。標準ページを省く場合は `apiKeys({ routes: false })` を渡し、個別カスタマイズには `pnpm nocobase plugin eject api-keys --list` を使用します（[プラグインのイジェクトと上書き](plugin-eject.md)を参照）。

## スコープ付きキーのオプトインと `humanOnly` 制限

### 対象ルートでスコープ付きキーを明示的に許可する

スコープ付き API キーの実効権限は、所有者の現在権限とキーに付与された権限（および任意のレコード制限）の積集合になります。ルートは既定でスコープ付きキーを拒否し、`auth.required({ scopedKeys: true })` を明示したエンドポイントのみ受け入れます。

```ts
router.get(
  '/api/reports',
  auth.required({ scopedKeys: true }),
  authz.guard(REPORT_ACTIONS.view),
  async (c) => {
    const policy = await c.var.authz.policy(REPORT_ACTIONS.view);
    const data = await db.repository('reports').withPolicy(policy).findMany();
    return c.json({ data });
  },
);
```

`{ scopedKeys: true }` は、認可ガードとデータポリシーを完全に適用しているルートにのみ指定してください。未対応ルートでは省略したままにして安全側へ倒します。

### `humanOnly` と `requireSignInSession()` でキー利用を遮断する

- **アクション単位の `humanOnly`**：`authz.resources.define(...)` で機密アクションに多言語理由付きの `humanOnly` を指定すると、無制限キー（Same as me）を含む**すべての** API キーとアプリ内 Agent が `KEY_HUMAN_ONLY` で拒否され、人間のサインインセッションのみ実行できます。
- **サインインセッション専用の管理エンドポイント**：API キーから別のキーを作成、ローテーション、失効させることはできません。標準のキー管理 API は `@nocobase/app-plugin-api-keys/server` の `requireSignInSession()` を適用し、キー認証リクエストを `403 API_KEY_SESSION_FORBIDDEN` で拒否します。独自の資格情報エンドポイントでも再利用してください。

## キー権限テンプレートと動的ルール

### 資格情報テンプレートと対象レコードソース

キー権限は権限セットと同じ付与形式（`POST /api/apiKeys` の `permissions`）で保存され、リクエストごとに発行者の現在権限と突き合わせられます。サーバー ServiceProvider の `boot()` で次を登録できます。

- `authz.credentials.templates.add(...)`：キー作成画面に権限プリセット（例：読み取り専用レポート）を追加します。
- `authz.credentials.objectSources.add(...)`：特定レコードへの絞り込みピッカーを提供します（複数テーブル操作では `objectSlot` を指定し、候補と件数は発行者自身の可視範囲に制限されます）。

### 書き込み可能な動的キールール

`defineApiKeysConfig()` は `/settings/api-keys/rules`、`/api/apiKeys/rules`、環境変数、CLI から管理できる 4 つの動的ルールを宣言します（[動的設定、外観、多言語](config-appearance-and-i18n.md)を参照）。

| 設定項目 | 環境変数 | 用途 |
| --- | --- | --- |
| `apiKeys.allowSameAsMe` | `API_KEYS_ALLOW_SAME_AS_ME` | 所有者と同等の無制限個人キー（Same as me）の作成可否 |
| `apiKeys.personalMaxDays` | `API_KEYS_PERSONAL_MAX_DAYS` | 個人キーの最大有効日数（`0` で無制限、旧 `maxScopedKeyDays` の後継） |
| `apiKeys.personalDefaultDays` | `API_KEYS_PERSONAL_DEFAULT_DAYS` | 新規個人キー作成時の既定有効日数 |
| `apiKeys.idleDisableDays` | `API_KEYS_IDLE_DISABLE_DAYS` | N 日間未使用のキーを自動無効化（`0` で無効） |

`apiKeys.systemApiKeyRoutes: false` で `/api/systemApiKeys` ルートを省略でき、`apiKeys.keyAdministrationRoutes: false` でメンバーキー監査とルール管理ルートを省略できます。

## HTTP エンドポイントとサーバーサービス

| エンドポイント | 用途 |
| --- | --- |
| `GET /api/apiKeys/scopeOptions` | 利用可能な権限候補、テンプレート、有効期限ルールを取得 |
| `POST /api/apiKeys` / `GET /api/apiKeys` | 個人キー発行（シークレットは発行時のみ返却）と一覧取得 |
| `POST /api/apiKeys/:keyId/rotate` / `DELETE /api/apiKeys/:keyId` | ローテーション（旧シークレットを即時無効化）と失効 |
| `/api/systemApiKeys/*` | システム連携用キーの管理 |
| `/api/apiKeys/members/*` と `/api/apiKeys/rules` | メンバーキー監査と動的キールール管理 |

`x-api-key` ヘッダーで許可済みエンドポイントや OpenAPI ドキュメントを呼び出します。

```bash
curl -H 'x-api-key: <your-key>' https://app.example.com/api/reports
curl -H 'x-api-key: <your-key>' https://app.example.com/api/swagger
```

信頼済みサーバーコード向けには、`@nocobase/app-plugin-api-keys/server` から `scopedApiKeysToken`、`systemApiKeysToken`、`memberApiKeysToken`、`idleApiKeysToken`、および非セッション専用構成を扱う `new ApiKeyService(authentication, configId)`（`withConnection(tx)` 対応）が公開されています。

## シナリオと Coding Agent プロンプト

### 例：スコープ付きルート許可による読み取り専用レポートキー

```text
@nocobase/app-plugin-api-keys を使って、読み取り専用レポートスクリプト向けの
スコープ付き API キーを組み込んでください。
server/config/auth.ts と client/config/auth.ts の apiKey() / apiKeyClient() を保持し、
読み取り専用のレポート GET ルートにのみ auth.required({ scopedKeys: true }) を追加して
authz.guard() と withPolicy() を適用してください。
機密更新や管理アクションには humanOnly を設定して API キーから実行できないようにし、
authz.credentials.templates.add と authz.credentials.objectSources.add でテンプレートと
レコード範囲を登録してください。
許可範囲の読み取り成功、範囲外レコードと書き込みの拒否、humanOnly の KEY_HUMAN_ONLY、
ローテーション直後の旧キー無効化、失効および所有者無効化時の拒否を検証してください。
```

**完了条件**：スクリプトは所有者権限とキースコープの双方を満たすレコードだけを読み取れ、書き込み、人間専用操作、ローテーション前のシークレット、失効済みキーはすべて拒否されること。

## 開発上の制約と検証

- **無制限キーよりスコープ付きキーを優先する**：無制限キーは所有者の権限をそのまま引き継ぎ、既定で読み取り専用ではありません。Better Auth の `bearer()` を併用するアプリでは無制限キーが `/api/auth/list-sessions` に到達できるため、`apiKeys.allowSameAsMe` を無効にするか、`x-api-key` 付きリクエストで `/list-sessions` を拒否してください。
- **`apikey` テーブルへ直接書き込まない**：保存されるのはハッシュのみで、平文シークレットは作成時とローテーション時に一度だけ返却されます。ログやソースに保存しないでください。
- **エラー理由と無効化連動を検証する**：拒否時は標準エラー（`401 KEY_EXPIRED`、`401 KEY_NOT_FOUND`、`403 KEY_HUMAN_ONLY`、`403 API_KEY_SESSION_FORBIDDEN`、`429 USAGE_EXCEEDED`）を返します。所有者ユーザーを無効化すると、そのユーザーの全キーが即座に無効になります。

関連ガイド：[認証とユーザー](authentication-and-users.md)、[権限とデータアクセスルール](authorization-and-data-rules.md)、[プラグイン管理](plugin-management.md)、[アプリの開発を続ける](../../../getting-started/develop-your-first-app.md#改善して開発を続ける)、[テストと検証](../engineering/testing-and-checks.md)。
