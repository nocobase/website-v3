---
title: MCP サービス連携
metaDescription: "@nocobase/app-plugin-agents のステートレス Streamable HTTP MCP サーバー（/api/mcp）で業務 API を公開し、describeRoute、cliRoute、scopedKeys、humanOnly による公開制御、API キー認可、外部クライアント接続と検証を解説します。"
---

`@nocobase/app-plugin-agents` は、`<APP_BASE_PATH>/api/mcp` にステートレスな Streamable HTTP 形式の MCP サーバーを備えています。HTTP ルートごとに個別の MCP ツールを並べるのではなく、アプリの OpenAPI ドキュメントと CLI コマンドカタログから導出した 3 つのメタツール（`list_modules`、`list_actions`、`invoke_action`）を提供します。各実行は呼び出し元の API キーを引き継いだ通常の内部 HTTP リクエストとしてディスパッチされるため、ルートミドルウェア、業務権限、行レベルポリシーが直接 API を呼ぶ場合とまったく同じに適用されます。

管理画面（**システム設定 › AI › MCP**）での有効化や運用手順は [アプリ CLI と MCP](../../../manual/foundation/agents/cli-and-mcp.md) を参照してください。ターミナル自動化、ファイル送受信、同梱スキル配布が必要な場合は [アプリ CLI クライアントの提供](app-cli.md) を利用します。

## MCP サーバーを有効化して設定する

MCP サーバーは既定で無効です。無効な状態では `/api/mcp` は `404 ROUTE_NOT_FOUND` を返します。

デプロイ基準値は `config.yml` の `agents.mcp` で設定します。

```yaml
agents:
  mcp:
    enabled: true
    readOnly: false
    excludedModules: []
```

- **`enabled`**：`/api/mcp` を公開するかどうか（既定 `false`）。
- **`readOnly`**：`true` にすると書き込み系アクションを非表示かつ拒否し、`invoke_action` を読み取り専用として注釈します（既定 `false`）。
- **`excludedModules`**：拒否リスト方式のモジュール ID 配列（CLI コマンドの先頭語と同じ kebab-case、例：`support-tickets`、`user`）。ここに含まれないモジュールは新規作成された業務モジュールも含めて公開されます。

ランタイム設定ストアが有効な環境では、管理者は次の API で設定を参照および即時反映できます。

- `GET /api/agents/mcp/settings`（`agents.mcp/read` が必要）
- `PATCH /api/agents/mcp/settings`（`agents.mcp/manage` が必要、`humanOnly`、`revision` による楽観的ロック対応）

`POST /api/mcp` はステートレス JSON-RPC リクエスト（`enableJsonResponse: true`）を処理します。セッションや SSE ストリームを持たないため、`GET /api/mcp` と `DELETE /api/mcp` は `Allow: POST` 付きの JSON-RPC `405` を返します。

## 業務エンドポイントを MCP ツールとして公開する

### OpenAPI と `cliRoute()` からの自動検出

MCP カタログ（`buildCatalog`）は、アプリの OpenAPI ドキュメントと CLI コマンド一覧（`CliService.commandsOf()`）から生成されます。`describeRoute()` と `apiValidator()` を備えた `/api` ルートが MCP アクションになり、CLI コマンドの先頭語でモジュールに分類されます（例：`orders:list` と `orders:cancel` は `orders` モジュールに所属）。

```ts
import {
  apiErrorResponses,
  apiValidator,
  cliRoute,
  dataResponse,
  describeRoute,
} from '@nocobase/app-server/router';

router.post(
  '/orders/:orderId/cancel',
  auth.required({ scopedKeys: true }),
  authorization.middleware(),
  requireOrderCancel,
  describeRoute({
    tags: ['Orders'],
    summary: 'Cancel an order',
    operationId: 'cancelOrder',
    ...cliRoute({
      command: 'orders cancel',
      confirm: 'Cancel the order?',
      action: 'orders/cancel',
    }),
    responses: { 200: dataResponse(OrderSchema), ...apiErrorResponses },
  }),
  apiValidator('param', OrderParams),
  apiValidator('json', CancelOrderInput),
  cancelOrderHandler,
);
```

公開時は次の 2 つの規則を守ってください。

- **同じタグ内でモジュール接頭辞をそろえる**：ある OpenAPI `tags` のルートで `cliRoute({ command })` の先頭語を変更したら、同じタグの兄弟ルートも先頭語を統一するか `cliRoute(false)` で除外します。分裂したグループは `pnpm nocobase openapi check` が検出します。
- **読み取り専用と破壊的操作の分類**：`GET` ルートとリポジトリ読み取り操作（`findMany`、`findOne`、`count`、`aggregate`、`groupBy`、`exists`）は `readOnly: true` とみなされ、`agents.mcp.readOnly` 有効時も利用できます。非読み取りのうち `DELETE`、`confirm` 指定、または末尾語が `delete`、`remove`、`destroy`、`revoke`、`reset`、`purge`、`clear` のアクションは `destructive: true` になります。

ルート宣言の詳細は [HTTP ルートと API](../server/routes-and-apis.md) を参照してください。

### 公開対象と除外対象を制御する

すべてのルートが MCP に公開されるわけではありません。自動除外ルールと明示的なオプトアウト手段を組み合わせて制御します。

| 仕組み | `/api/mcp` への影響 |
| --- | --- |
| `cliRoute(false)` | HTTP エンドポイントは維持したまま、単一ルートを CLI と MCP から除外 |
| `cliToken.exclude({ tags, paths, operationIds })` | タグ、パス、または `operationId` 単位で一括除外 |
| `action`（または全 `requiresAny`）が `humanOnly` | API キーに付与できないため自動除外 |
| `identities` に `'person'` を含まないルート（例：`['run']`） | 自動除外（MCP はユーザー向け操作のみ公開） |
| `security` に `apiKeyAuth` を含まないルート（例：`[{ cookieAuth: [] }]`） | 自動除外（MCP は API キー認証専用） |
| ダウンロード、`multipart/form-data`、必須の `in: 'file'` 入力 | 自動除外（MCP は純粋な JSON 入出力のみ対応） |
| `agents.mcp.excludedModules` | ルートコードを変更せずランタイム設定でモジュール単位に遮断 |

## 認証、認可、データスコープの適用

### API キー受付と `agents.mcpClient/use`

`/api/mcp` は JSON-RPC 処理に入る前に次の 3 段階のゲートを通過させます。

1. **API キー必須（`apiKeyOnly`）**：`X-API-Key` または `Authorization: Bearer <key>` を受け付けます。ミドルウェアは `Cookie` と `Authorization` ヘッダーを削除した上でキーを `x-api-key` に設定して下流へ渡すため、ブラウザーのセッション Cookie は一切使われません。キーがない場合は `401 MCP_API_KEY_REQUIRED` になります。
2. **発行済み実行トークンの拒否**：組み込みエージェントの実行トークン（run token）は `403 MCP_CREDENTIAL_FORBIDDEN` で拒否されます。
3. **業務権限 `agents.mcpClient/use`**：この権限を持たない呼び出し元は `403 MCP_FORBIDDEN` になります。スコープ付き API キーでは、**ユーザーのロールとキー自身のスコープの双方に `agents.mcpClient/use` が必要**です。設定管理権限（`agents.mcp/read` と `agents.mcp/manage`）は分離されており、クライアント接続には不要です。

### スコープ付き API キーと `auth.required({ scopedKeys: true })`

明示的な権限セットを持つスコープ付き API キー（自分の権限そのままのキーではないもの）で接続した場合、次の二重チェックが働きます。

- MCP カタログは、`action` または `requiresAny` を宣言し、かつそのキーが保持する権限に一致するコマンドだけを提示します。業務アクション宣言を持たないコマンドはスコープ付きキーから隠され、権限逸脱を防ぎます。
- 呼び出し先ルート側も `auth.required({ scopedKeys: true })` でスコープ付きキーを受け入れる宣言が必要です。通常の `auth.required()` のままのルートは実行時にスコープ付きキーを拒否します。

詳細は [API キー](../capabilities/api-keys.md) および [認証、権限、データスコープ](../server/auth-permissions-and-data-scopes.md) を参照してください。

### 内部ディスパッチと応答ガードレール

`invoke_action` は実行のたびに `enabled`、`excludedModules`、`readOnly`、呼び出し資格を再確認し、次の条件でアプリルーターへ内部 HTTP リクエストを送ります。

- 転送するヘッダーは `x-api-key`、`accept-language`、`origin`、`referer`、`sec-fetch-site`、`user-agent`、`x-forwarded-for`、`x-real-ip` のみ（Cookie は転送しない）で、`x-nocobase-client: mcp` を付与します。
- 冪等キーまたは操作キーヘッダーが宣言されているルートには `Idempotency-Key`（`<13桁ミリ秒>.<UUID>`）を自動生成します。
- `readBinding` が宣言されリビジョン項目が省略された更新では、同一資格情報で先に `GET` を 1 回実行して現在値を補完します。

実際の API キーでルートが動くため、ロール権限と `RepositoryPolicy` の行およびフィールド制約がそのまま適用されます。あわせて次のガードレールが組み込まれています。

- **`list_actions` の上限**：1 回につき最大 `50` 件まで返し、超過時は `truncated: true` を設定します（`modules` や `query` で絞り込みます）。
- **ページサイズ上限**：`pageSize` や `limit` などのページサイズ項目を `50` 以下に制限し、未指定時も `50` を適用します。
- **応答サイズ上限とマスキング**：`65536` 文字（`64 KiB`）を超える応答は読み込みを打ち切って省略通知を付与し、シークレットのマスキングを通してから返します。

## 外部 MCP クライアントを接続する

`agents.mcpClient/use` を持つサインイン済みユーザーは、アカウントメニューの **MCP クライアントで使用**（`GET /api/agents/mcp/info` で取得）からエンドポイント URL とクライアント別設定スニペットをコピーできます。

以下の `<APP_URL>` を実際のエンドポイント（例：`https://your-app.example.com/main/api/mcp`）に置き換え、`agents.mcpClient/use` と必要最小限の業務権限だけを付与したスコープ付き API キーを設定してください。

### Claude Code

```bash
claude mcp add --transport http nocobase-app \
  <APP_URL> \
  --header "Authorization: Bearer <YOUR_API_KEY>"
```

または `.mcp.json` に記述します。

```json
{
  "mcpServers": {
    "nocobase-app": {
      "type": "http",
      "url": "<APP_URL>",
      "headers": {
        "Authorization": "Bearer <YOUR_API_KEY>"
      }
    }
  }
}
```

### Cursor

`.cursor/mcp.json` に記述します。

```json
{
  "mcpServers": {
    "nocobase-app": {
      "url": "<APP_URL>",
      "headers": {
        "Authorization": "Bearer <YOUR_API_KEY>"
      }
    }
  }
}
```

### Codex

```bash
export NOCOBASE_API_KEY="<YOUR_API_KEY>"

codex mcp add nocobase-app --url <APP_URL> \
  --bearer-token-env-var NOCOBASE_API_KEY
```

### OpenCode

```json
{
  "$schema": "https://opencode.ai/config.json",
  "mcp": {
    "servers": {
      "nocobase-app": {
        "type": "remote",
        "url": "<APP_URL>",
        "oauth": false,
        "headers": {
          "Authorization": "Bearer {env:NOCOBASE_API_KEY}"
        }
      }
    }
  }
}
```

## ローカルで動作検証する

1. **起動前に OpenAPI 宣言と CLI グループ分けを確認する**：

   ```bash
   pnpm nocobase openapi check
   ```

2. **稼働中アプリの `/api/mcp` 入口を検証する**（ポートとベースパスは起動時の `Local:` URL に合わせます）：

   ```bash
   # MCP 有効時に API キーなしで送信 -> 401 MCP_API_KEY_REQUIRED
   curl -i -X POST http://127.0.0.1:13000/main/api/mcp \
     -H "Content-Type: application/json" \
     -d '{"jsonrpc":"2.0","id":1,"method":"tools/list"}'

   # agents.mcpClient/use を持つスコープ付きキーで送信 -> 3 つのメタツールを返す
   curl -s -X POST http://127.0.0.1:13000/main/api/mcp \
     -H "Content-Type: application/json" \
     -H "Accept: application/json, text/event-stream" \
     -H "X-API-Key: <YOUR_API_KEY>" \
     -d '{"jsonrpc":"2.0","id":1,"method":"tools/list"}'
   ```

3. **`list_modules`、`list_actions`、`invoke_action` を順に実行し、次の 4 点を確認する**：
   - `cliRoute(false)`、`humanOnly`、または Cookie 専用ルートが `list_actions` に現れないこと。
   - `invoke_action` が API キー所有者の `RepositoryPolicy` 行スコープ内のレコードだけを返すこと。
   - `agents.mcp.readOnly: true` の状態で書き込み系アクションを呼ぶと `MCP_READ_ONLY` エラーとなりデータが変更されないこと。
   - ロールまたは API キーのどちらかから `agents.mcpClient/use` を外すと即座に `403 MCP_FORBIDDEN` になること。
