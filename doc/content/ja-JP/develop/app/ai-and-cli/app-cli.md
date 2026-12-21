---
title: アプリ CLI クライアントの提供
metaDescription: "@nocobase/app-cli-client で NocoBase 3 アプリ専用の単独 CLI を提供し、OpenAPI と cliRoute() による動的コマンド公開、scopedKeys と humanOnly の安全境界、ai/skills/ 同梱スキル、アカウントメニューからのワンクリック導入を解説します。"
---

NocoBase 3 アプリは、`my-app` のような独自ブランドの単独 CLI を提供できます。ユーザーや外部のコーディングエージェント（Claude Code、Codex、T3 Code など）は手元の端末からサインインし、ローカルにソースコードやデータベース設定を持たずに HTTP 経由で業務操作を実行できます。

`@nocobase/app-cli-client` はサインイン、`GET /api/cli/manifest` からの動的コマンド発見、統一された `--json` 出力、HTTP 呼び出しを担い、業務ロジック、検証、認可はすべてサーバー側で実行されます。

## 単独アプリ CLI を提供すべきとき

| シナリオ | 入口 |
| --- | --- |
| アプリ環境内でデータエクスポートや保守を実行する | [アプリコマンドとプラグインコマンド](commands.md)（例：`pnpm nocobase app statuses export`） |
| プラグインが提供するローカル保守や開発用コマンドを使う | [アプリコマンドとプラグインコマンド](commands.md)（例：`pnpm nocobase notice-cli preview`） |
| ユーザー、CI スクリプト、コーディングエージェントがネットワーク越しに稼働中アプリを操作する | 単独アプリ CLI（例：`my-app orders list`、`my-app user options`） |

単独 CLI はサーバーの OpenAPI 定義とコマンドマニフェストから業務コマンドを生成します。`cli/commands/` にファイルを追加してもリモート業務コマンドとしては公開されません。

## CLI ブランドとサーバー前提条件を設定する

### `package.json` を唯一の真実源にする

`package.json` の `nocobase.cli` を設定し、`devDependencies` に互換性のある `@nocobase/app-cli-client` を追加します。

```json
{
  "nocobase": {
    "cli": {
      "bin": "my-app",
      "displayName": "My App",
      "auth": {
        "clientId": "nocobase-cli"
      }
    }
  }
}
```

`package.json -> nocobase.cli` は CLI ブランド情報（`bin`、`displayName`、`stateDir`、`homeEnv`、`envPrefix`、`auth.clientId`、`skills`）の唯一の定義元です。

- `server/config/auth.ts` が `auth.clientId` を読み込み、ブラウザーのデバイス認可と `/device` 確認ページに反映します。
- `server/config/agents.ts` が `bin` を読み込み、Agents プラグインが一貫した名前で CLI を配布および案内します。
- `create-app` はプロジェクト名から競合しないコマンド名と同梱スキル（`ai/skills/<bin>-cli/SKILL.md`）を生成するため、同一端末で複数の NocoBase アプリ用 CLI を共存させられます。予約名 `nocobase` と `nocobase-runner` は使用できません。

全フィールドは [CLI 設定リファレンス](https://github.com/nocobase/nocobase/blob/7fb8311d89fb59468d9fac3d6263c3379c8c6083/packages/app/app-cli/README.md#the-applications-own-cli-cli-build-and-cli-link)、[既定テンプレートの認証設定](https://github.com/nocobase/nocobase/blob/7fb8311d89fb59468d9fac3d6263c3379c8c6083/packages/templates/app-template-default/server/config/auth.ts)、[Agents の CLI 身元統合](https://github.com/nocobase/nocobase/blob/7fb8311d89fb59468d9fac3d6263c3379c8c6083/packages/plugins/app-plugin-agents/server/cli/surface.ts) を参照してください。

### サーバー側で必要な統合

`nocobase.cli` に加え、サーバーには次の構成が必要です。

- **OpenAPI ルート宣言**：手書き `/api` ルートが `describeRoute()` と `apiValidator()` を備え、`/api/cli/manifest` を生成できること。
- **呼び出し元身元の解決**：`@nocobase/app-plugin-agents` が認証、ユーザー、認可プラグインと連携して個人ユーザーおよびエージェント実行の身元を CLI サービスへ接続すること。
- **デバイス認可と API キー**：既定テンプレートではデバイス認可、Bearer セッション、`/device` 確認ページ、API キーが有効化されています。

## `cliRoute()` で OpenAPI から業務コマンドを動的公開する

サーバーは、OpenAPI に宣言された各操作（Repository データエンドポイントと除外ルートを除く）を `GET <APP_BASE_PATH>/api/cli/manifest` として公開し、呼び出し元の身元と許可された操作に合わせて絞り込みます。

既定のコマンド名はタグ、パス、HTTP メソッドから自動導出されます。

- `GET /api/orders` → `orders list`
- `GET /api/orders/{orderId}` → `orders get`
- `POST /api/orders` → `orders create`
- `PATCH /api/orders/{orderId}` → `orders update`
- `DELETE /api/orders/{orderId}` → `orders delete`
- `POST /api/orders/{orderId}/cancel` → `orders cancel`

コマンド名、フラグ、ファイル入力、確認プロンプト、必要アクションを調整するには、`@nocobase/app-server/router` の `cliRoute()` を `describeRoute()` に展開します。

```ts
import {
  apiErrorResponses,
  cliRoute,
  dataResponse,
  describeRoute,
} from '@nocobase/app-server/router';

describeRoute({
  tags: ['Orders'],
  summary: 'Cancel an order',
  operationId: 'cancelOrder',
  ...cliRoute({
    command: 'order cancel',
    flags: {
      orderId: { name: 'order' },
      reason: { contentFile: true },
    },
    confirm: 'Cancel the order?',
    action: 'orders/cancel',
  }),
  responses: { 200: dataResponse(OrderSchema), ...apiErrorResponses },
});
```

`cliRoute()` の主なオプションは次のとおりです。

- **`command` と `args`**：コマンド名と位置引数（既定ではパスパラメーターが位置引数）を指定します。同じタグ内で 1 つのルートが先頭語を変更した場合（例：`user list`）、別語になる兄弟ルートも合わせる（例：`user get`）か `cliRoute(false)` で除外します。整合性は `pnpm nocobase openapi check` が検証します。
- **`flags`**：フラグ名変更（`name`）、短縮別名（`alias`）、ファイル読み込み（`contentFile`、JSON フィールドは JSON として解析）、`--from-env` による安全なシークレット受け渡し（`fromEnv`）、CI 環境変数や JSON イベントファイルからの既定値補完（`env`）、対話入力（`prompt`）、非表示設定を行えます。
- **ファイルと出力**：`bodyFile` で JSON ファイルからボディを渡し、`uploads`、`ticketUpload`、`changedFiles` でファイルアップロードや差分同期を扱えます。`columns` は一覧表示列、`confirm` は実行前確認、`examples` は使用例を指定します。
- **表示と権限条件**：`identities` で `'person'` または `'run'` に限定し、`action`、`requiresAll`、`requiresAny` でマニフェストおよびエージェント既定ポリシーの前提アクションを指定します。
- **除外指定**：個別ルートを HTTP エンドポイントを残したまま CLI から外すには `cliRoute(false)` を、領域ごと除外するには `cliToken` の `exclude({ tags, paths, operationIds })` を使います。

[HTTP ルートと API](../server/routes-and-apis.md)、[ユーザープラグインのルート](https://github.com/nocobase/nocobase/blob/7fb8311d89fb59468d9fac3d6263c3379c8c6083/packages/plugins/app-plugin-users/server/routes/index.ts)、[CLI ルート契約](https://github.com/nocobase/nocobase/blob/7fb8311d89fb59468d9fac3d6263c3379c8c6083/packages/app/app-server/src/router/cli/types.ts) も参照してください。

## 安全境界：`scopedKeys` と `humanOnly`

マニフェストによる絞り込みはコマンド発見を助けるものであり、**サーバー側の認可チェックの代わりにはなりません**。CLI から呼び出されるすべてのルートは独自の認証情報および権限境界を強制します。

- **`scopedKeys`**：`auth.required({ scopedKeys: true })` を宣言したルートのみがスコープ付き API キーや組み込みエージェントの `runToken` を受け付けます。機密管理ルートではスコープ付きキーを閉じたままにします。
- **`humanOnly`**：多言語の `humanOnly` 理由が付いた操作（アカウント作成、ロール割り当て、認証情報変更など）は「自分と同じ」キーを含むすべての API キーと組み込みエージェントを拒否し、人間のサインインセッションだけを許可します。
- **エージェントの読み書き分離**：`describeRoute().security` に `{ runToken: [] }` を含まないルートは、エージェント実行トークンを認証情報判定段階で `403 CREDENTIAL_NOT_ACCEPTED` として拒否します。
- **行とフィールドのポリシー**：CLI からの全呼び出しは、ブラウザー画面と同じく認証済みユーザーの業務権限と `RepositoryPolicy` に従って実行されます。

詳細は [認証、権限、行レベルデータ範囲](../server/auth-permissions-and-data-scopes.md) を参照してください。

## `ai/skills/` にコーディングエージェント向けスキルを同梱する

新規アプリでは `ai/skills/<bin>-cli/SKILL.md`（既定テンプレートは `ai/skills/nocobase-app-cli/SKILL.md`）に同梱スキルが生成されます。CLI を導入した端末で `<bin> skills install` を実行すると、このスキルがエージェントのワークスペースにインストールされます。

`ai/skills/<bin>-cli/SKILL.md` にアプリ固有の業務ワークフロー、用語、安全な変更ルールを追記しておくと、外部コーディングエージェントが一貫して次を守れるようになります。

1. 業務コマンド実行前に `<bin> whoami --json` で有効プロファイルを確認する（ヘッドレスや CI では `<ENV_PREFIX>_SERVER` と `<ENV_PREFIX>_API_KEY` を使用）。
2. エンドポイントを推測せず `<bin> --help` と `<bin> docs <command>` でライブコマンドを確認する。
3. `--json` を指定して標準の `cli-envelope`（`schemaVersion`、`ok`、`result`、`error`、`warnings`）を読み取り、権限拒否や確認プロンプトを尊重する。

## アカウントメニューのワンクリック導入と配布

### アカウントメニューからの導入（Use `<App>` in agent）

`agents.cli/use` 権限を持つサインイン済みユーザー（既定では管理者に付与、**ロールと権限** から任意ロールへ付与可能）には、アカウントメニューに **Use `<App>` in agent** が表示されます。開くと短命のダウンロードトークンが発行され、次の両方が提示されます。

- 外部コーディングエージェントへそのまま貼り付けてダウンロード、インストール、ログイン、`<bin> skills install` を完了できるプロンプト。
- macOS、Linux、Windows WSL 向けの手動セットアップコマンド、ブラウザーログイン、API キー環境変数、スキル導入手順。

### ローカル開発と自動パッケージング

ローカル開発（`pnpm dev`）では `node_modules/.bin` へリンクして稼働中サーバーに対して検証します。

```bash
pnpm nocobase cli link
pnpm exec my-app --help
pnpm exec my-app login --server https://your-app.example.com
pnpm exec my-app whoami --json
pnpm exec my-app docs
pnpm exec my-app user options --help
pnpm exec my-app user options --json
```

複数環境の切り替えには `--profile` を使い、ヘッドレス CI や自動化では `<ENV_PREFIX>_SERVER` と `<ENV_PREFIX>_API_KEY` を設定します。

`cli/plugins.ts` に `@nocobase/app-plugin-agents` が登録されていると、`pnpm build` の `afterServerBuild` フックがユニバーサルアーカイブ（`<bin>-v<version>-universal.tar.gz`、要 Node.js 24 以降）を自動で `dist/runners` へ同梱します。CI がプラットフォーム別アーカイブを別途ビルドする場合は `NOCOBASE_SKIP_CLI_BUILD=1` でスキップできます。

開発中やリリース CI で明示的にビルドするには次を実行します。

```bash
pnpm nocobase cli build --help
pnpm nocobase cli build --universal --json
```

既定の出力先は `storage/runners/dist/` です。実行時に `agents.dist.dir` が明示されていなければ、サーバーはまず `storage/runners/dist` を参照し、なければ組み込みの `dist/runners` へフォールバックします。配布前に別ディレクトリへ展開し、`bin/my-app --help`、`login`、`whoami`、認可済み業務コマンドの動作を確認してください。

## トラブルシューティング

| 症状 | 確認ポイント |
| --- | --- |
| `pnpm exec` でコマンドが見つからない | `nocobase.cli.bin`、`@nocobase/app-cli-client` のインストール、`pnpm nocobase cli link` の成否 |
| サインインが完了しない | ベースパスを含むサーバー URL、`app.publicOrigin`、デバイス認可設定、`auth.clientId`、`/device` ページ |
| サインイン後にコマンドマニフェストが空 | `/api/cli/manifest`、`@nocobase/app-plugin-agents` の登録、呼び出し元身元の接続 |
| 業務コマンドが表示されない | サーバーバージョン、`describeRoute()` 宣言、`cliRoute(false)` や `cliToken.exclude()`、`action` や `identities` の条件 |
| 表示されているコマンドが `403` になる | アカウント権限、行データ範囲、`scopedKeys`、`humanOnly`、エージェント実行時の `runToken` 欠落 |
| アカウントメニューに導入項目が出ない | `agents.cli/use` 権限の有無、`storage/runners/dist` と `dist/runners` のアーカイブ存在確認 |

ローカルとリモートの CLI 全体像は [CLI リファレンス](../../reference/cli.md) を参照してください。
