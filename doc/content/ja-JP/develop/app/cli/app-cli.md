---
title: アプリ専用 CLI
metaDescription: "OpenAPI、cliRoute()、@nocobase/app-cli-client を使って NocoBase 3 アプリ専用のブランド CLI を提供する仕組みと、外部 CLI アクセスの動的制御、クロスプラットフォーム配布、検証手順を解説。"
---

NocoBase 3 アプリケーションごとに独自ブランド名の独立 CLI クライアント（例：`my-app`）を提供できます。ユーザーや外部 Coding Agent（Claude Code、Codex、T3 Code など）はローカル環境からログインし、ソースコードや DB 接続情報を持たずに HTTP 経由で業務操作を実行できます。

アプリディレクトリ内で使う保守用コマンド `pnpm nocobase app ...`（[アプリコマンドの作成](app-commands.md)）とは異なり、アプリ専用 CLI はサーバーの OpenAPI マニフェストからコマンドを動的生成し、業務ロジック・入力検証・行レベル権限・アクセス制御をすべてサーバー側で実行します。管理者画面での操作手順は [CLI と MCP](../../../manual/foundation/cli-and-mcp.md) を参照してください。

## アーキテクチャとコマンド導出の仕組み

サーバー側では `@nocobase/app-server/router` の `CliService`（`cliToken`）がコマンドマニフェストを公開し、クライアント側では `@nocobase/app-cli-client` が認証や共通サブコマンドを提供しながら業務コマンドを動的にマウントします。

### OpenAPI から /api/cli/manifest と llms.txt への変換

サーバーは `describeRoute()` で登録されたルートを走査し、2 つのディスカバリーエンドポイントを公開します。

- **`GET /api/cli/manifest`**：バージョン 4（`CLI_MANIFEST_VERSION = 4`）のコマンドマニフェストを `ETag` / `304 Not Modified` 対応で返します。呼び出し元の `identity`、実行可能な `commands`、および `identity` または `action` により除外された `withheld` 項目を含みます。
- **`GET /api/cli/llms.txt`**：外部 Coding Agent 向けにコマンド構文や説明をまとめたコンパクトな Markdown リファレンスを出力します。`cli.describe()` でアプリ固有の案内を追加できます。

`@nocobase/app-cli-client` にあらかじめ組み込まれているサブコマンドは次のとおりです。

| 組み込みサブコマンド | 役割 |
| --- | --- |
| `login` / `logout` / `whoami` | デバイス認証ログイン、サインアウト、現在のユーザーと接続先の確認 |
| `profile` | 複数のサーバー接続プロファイルと既定先の管理 |
| `docs` | コマンドヘルプとサーバー `llms.txt` の取得 |
| `skills` | CLI 同梱の Agent Skills の導入と更新 |
| `completion` / `logs` / `acp` | シェル補完生成、ローカルログ確認、ACP 連携 |
| `update` | CLI の自己更新および管理者がオンライン変更したコマンド名の自動反映 |

### cliRoute による引数、readBinding、べき等キーのカスタマイズ

`describeRoute()` 内に `...cliRoute(options)` を展開してコマンド形状を定義します。CLI マニフェストから除外したいルートには `...cliRoute(false)` を指定します。

```ts
import {
  apiErrorResponses,
  apiValidator,
  cliRoute,
  dataResponse,
  describeRoute,
} from '@nocobase/app-server/router';

router.post(
  '/orders/:id/approve',
  authz.guard(ORDERS_APPROVE),
  describeRoute({
    tags: ['Orders'],
    operationId: 'approveOrder',
    summary: 'Approve or return a sales order',
    security: [{ cookieAuth: [] }, { apiKeyAuth: [] }, { runToken: [] }],
    ...cliRoute({
      command: 'orders approve',
      action: 'orders/approve',
      args: [{ name: 'id', from: 'path', param: 'id', description: 'Order ID' }],
      flags: {
        decision: { name: 'decision', alias: 'd', description: 'approved or draft' },
      },
      confirm: 'Approve this sales order?',
      examples: ['orders approve ord_123 --decision approved'],
    }),
    responses: { 200: dataResponse(OrderSchema), ...apiErrorResponses },
  }),
  apiValidator('json', ApproveBody),
  handler,
);
```

基本オプション（`command`、`args`、`flags`、`columns`、`confirm`、`identities`、`examples`、`action`、`requiresAll`、`requiresAny`、`hidden`）に加え、次の拡張機能を備えています。

- **ファイル入力とアップロード**：`bodyFile`、`uploads`、`ticketUpload`、`changedFiles` でファイル読み込みやチケット方式アップロードを宣言できます。
- **`readBinding`（更新前の自動読み取り）**：楽観ロックのバージョンや `ETag` が必要な更新 API で指定すると、CLI が事前に対象レコードを読み取ってバージョンを自動付与します。
- **べき等キーの自動導出（`x-idempotency: true`）**：非読み取り専用ルートの必須ヘッダースキーマに `x-idempotency: true` を付けると、50 文字（`timestamp.UUID`）形式の `--operation-key` フラグが自動生成されます。`GET` / `HEAD` / `OPTIONS` および複数リクエストを伴う `readBinding` / `uploads` / `ticketUpload` / `changedFiles` とは併用できません。

詳細は [HTTP ルートと API](../server/routes.md) および [認証](../server/authentication.md) を参照してください。

## 外部 CLI アクセスの有効化と制御

外部 CLI のランタイム制御は `@nocobase/app-plugin-agents` が担当します。5 つの設定項目はすべて動的反映（`apply: 'live'`、`liveMode: 'read-on-use'`）され、再起動は不要です。

### システム設定のスイッチ、読み取り専用モード、モジュール除外

> **既定では無効**：`agents.cli.enabled` のデフォルト値は `false` です。管理者が明示的に有効化するまで、マニフェスト取得やインストールスクリプトのダウンロードは拒否され、一般ユーザーのアカウントメニューにも入口は表示されません。

管理者は **システム設定 › AI › CLI**（`/settings/cli`、API `GET / PATCH /api/agents/cli/settings`、権限 `agents.cliAccess/read` および高リスク権限 `agents.cliAccess/manage`）で次を設定できます。

| 設定項目 | デフォルト | 説明 |
| --- | --- | --- |
| `agents.cli.enabled` | `false` | 外部 CLI のログイン、配布取得、API 呼び出しを許可するマスタースイッチ |
| `agents.cli.readOnly` | `false` | 書き込みコマンドをマニフェストから隠し、直接の更新リクエストも遮断 |
| `agents.cli.bin` | `''` | `package.json` の既定値を上書きするオンラインのコマンド名 |
| `agents.cli.displayName` | `''` | CLI 表示名。未設定時はオンラインの `client.app.title`、次いでパッケージ時の `displayName` を参照 |
| `agents.cli.excludedModules` | `[]` | モジュール ID（コマンド ID の先頭語、例：`users`、`orders`）単位で外部 CLI アクセスを遮断 |

### オンラインでのコマンド名変更と多層防御の拒否コード

- **コマンド名バリデーション**：`agents.cli.bin` は 2〜32 文字の小文字英数字とハイフン（`/^[a-z][a-z0-9-]{1,31}$/`）である必要があり、`node`、`npm`、`pnpm`、`git`、`sh`、`bash`、`sudo`、`nocobase` など 37 種以上の予約語は拒否されます。npm 配布モードではパッケージ側でバイナリ名が固定されるためオンライン改名は無効です。
- **多層防御の適用範囲**：ルールはディスカバリーエンドポイント（`/api/cli/manifest`、`/api/cli/llms.txt`）だけでなく、`createCliAccessMiddleware` によりデバイスログインの `Authorization: Bearer` トークンまたは `X-Nocobase-Client: cli` ヘッダーを持つ `/api/*` 直接リクエストにも適用されます。ホスト Runner トークン、オンライン Agent、ブラウザ Cookie、MCP、CLI タグのない通常 API キーには影響しません。

拒否時は HTTP `403` と次の理由コードが返ります。

| 拒否コード | 原因 |
| --- | --- |
| `CLI_DISABLED` | `agents.cli.enabled` が `false` |
| `CLI_FORBIDDEN` | 呼び出し元にセンシティブ権限 `agents.cli/use` がない |
| `CLI_MODULE_CLOSED` | 対象モジュールが `agents.cli.excludedModules` に含まれている |
| `CLI_READ_ONLY` | `agents.cli.readOnly` が `true` で書き込み操作が遮断された |

詳細は [認可](../server/authorization.md) および [API キー](../../../manual/foundation/api-keys.md) を参照してください。

## CLI ブランド設定、パッケージング、配布

ブランド既定値はルート `package.json` に宣言し、`cli build` または `pnpm build` で配布物を生成して、インストールスクリプトまたは npm 経由で配布します。

### package.json の nocobase.cli ブランド設定

ルート `package.json` の `nocobase.cli` にクライアントの既定ブランド情報を記述し、`devDependencies` に `@nocobase/app-cli-client` を追加します。

```json
{
  "nocobase": {
    "cli": {
      "bin": "my-app",
      "displayName": "My App",
      "description": "Command line for My App",
      "stateDir": ".my-app",
      "homeEnv": "MY_APP_HOME",
      "envPrefix": "MY_APP",
      "keychainEnv": "MY_APP_KEYCHAIN",
      "keychainService": "my-app-cli",
      "runCredentialsFile": "credentials.json",
      "exampleServer": "https://app.example.com",
      "auth": {
        "clientId": "my-app-cli",
        "basePath": "/api/auth"
      },
      "manifestPath": "/api/cli/manifest",
      "skills": "ai/skills"
    }
  }
}
```

`stateDir`、`homeEnv`、`envPrefix`、`keychainEnv`、`keychainService`、`runCredentialsFile` により複数アプリの認証状態を分離できます。`skills` は CLI に同梱する `ai/skills/` ディレクトリを指定します。

### cli build によるクロスプラットフォーム生成と installScript インストール

- **ビルドフックによる自動生成**：`pnpm build` 実行時、`@nocobase/app-plugin-agents/cli` の `afterServerBuild` フックがユニバーサル CLI 成果物と `runner-npm.json` を `dist/runners/` に出力します。不要な場合は `NOCOBASE_SKIP_CLI_BUILD=1` でスキップできます。
- **手動ビルドとターゲット指定**：`pnpm nocobase cli build` でユニバーサル版または Node 同梱のプラットフォーム別アーカイブを作成できます。

```bash
# Node.js 24+ 環境向けの軽量ユニバーサルパッケージを生成
pnpm nocobase cli build --universal

# プラットフォーム別パッケージを生成（既定：darwin-arm64,darwin-x64,linux-x64,linux-arm64。Windows は WSL を利用）
pnpm nocobase cli build --targets darwin-arm64,linux-x64 --node-version 24
```

ほかに `--host-node`、`--runner`、`--package <pkg>`、`--out`、`--channel`、`--version`、`--skip-build` を指定できます。サーバー配信時は `storage/runners/dist/` を優先し、存在しない場合は `dist/runners/` にフォールバックします。

- **`installScript` によるインストール**：公開エンドポイント `GET /api/agents/dist/installScript` は `~/.local/share/<cli>` に展開して `~/.local/bin/<bin>` へリンクし、`brand.json` を書き込むシェルスクリプトを返します。`--token`、`--runner`、`--prefix`、`--bin-dir`、`--dry-run` をサポートし、`agents.cli.enabled` が `false` の間は `--runner` を除きダウンロードを拒否します。

### アカウントメニュー入口と npm 配布モード

- **アカウントメニューの表示条件**：フロントエンドの `offersCli()` は、ログインユーザーが `agents.cli/use` を保持し、かつ「`enabled: true` で配布物が利用可能（または管理権限あり）」または「`enabled: false` で `agents.cliAccess/manage` を持つ管理者」の場合にのみ CLI 入口を表示します。
- **npm 配布モード**：サーバーからアーカイブを配信する代わりに、`agents.dist.npm` で厳密なバージョン固定の npm パッケージを指定できます（`accept=npm` でネゴシエーション）。npm モードでは案内画面に npm インストールコマンドが表示され、オンラインの `agents.cli.bin` 改名は無効になります。

## ローカル検証、更新、トラブルシューティング

新しく追加した API をブランド CLI から確認する手順は次のとおりです。

1. `pnpm dev` でアプリを起動し、管理者で **システム設定 › AI › CLI** を開いて外部 CLI アクセス（`agents.cli.enabled = true`）を有効化します。
2. `pnpm nocobase openapi check` を実行し、`{ runToken: [] }` を持つ全ルートに `cliRoute({ action: '...' })` が設定されていることを確認します。
3. 配布物を作成（`pnpm nocobase cli build --universal` または `pnpm build`）してローカル導入し、動作を確認します。

```bash
my-app login --server http://127.0.0.1:13000/main
my-app whoami
my-app docs --json
my-app orders approve ord_123 --decision approved --json
```

管理者が `agents.cli.bin` を変更（例：`my-app` から `sales-cli` へ）したり新版を公開したりした場合、利用者は次を実行するだけで追従できます。

```bash
my-app update
```

`update` はローカルの `brand.json` を読み込み、最新版の取得と新しいコマンド名へのリンク更新を自動で行い、既存のログイン認証情報とプロファイルをそのまま維持します。

主なトラブルシューティングは以下のとおりです。

| 症状 | 原因と対処 |
| --- | --- |
| `/api/cli/manifest` やコマンド実行で `403 CLI_DISABLED` | `agents.cli.enabled` の既定値が `false` のため、**システム設定 › AI › CLI** で有効化する |
| アカウントメニューに CLI 入口が表示されない | `agents.cli/use` 権限の有無、CLI の有効化状態、`dist/runners` または `storage/runners/dist` の成果物有無を確認する |
| 新規ルートが `my-app --help` に出ない | `describeRoute()` の有無と `cliRoute(false)` 未指定、ユーザー権限、`excludedModules`、`readOnly` を確認する |
| `pnpm nocobase openapi check` で CLI action 不足エラー | `{ runToken: [] }` を宣言したルートに `...cliRoute({ action: '<resource>/<action>' })` を追記する |
| Windows ネイティブ環境でビルド・インストールできない | 対応ターゲットは macOS と Linux（`darwin-*`、`linux-*`）のみのため、WSL 上で実行する |

## 関連ドキュメント

- `cli/commands/` に運用および開発者向けのアプリコマンドを書く：[アプリコマンドの作成](app-commands.md)
- サーバールートでの `describeRoute`、`cliRoute`、`credentialRouteSecurity` 宣言：[ルート](../server/routes.md)、[認証](../server/authentication.md)
- `pnpm build` での配布成果物ビルドとクロスプラットフォーム検証：[ビルド](../build.md)
- 管理画面でのアプリ CLI および MCP 有効化と利用ガイド：[マニュアル › CLI と MCP](../../../manual/foundation/cli-and-mcp.md)
