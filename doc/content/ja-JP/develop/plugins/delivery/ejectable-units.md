---
title: 上書き可能ユニットの宣言
metaDescription: package.json の nocobase.ejectable マニフェスト、page-kit と route-kit 公開エントリ、ソース同梱ルール、plugins:check と pack:check により、NocoBase 3 プラグインのページと API を nocobase plugin eject に対応させます。
---

上書き可能ユニットを宣言すると、利用側アプリは `pnpm nocobase plugin eject` でプラグイン内の特定ページまたは API エンドポイントだけを `client/overrides/` や `server/overrides/` にコピーしてカスタマイズできます。プラグイン全体をフォークする必要はなく、残りのページ、サービス、スキーマ、アップグレードはパッケージから引き続き提供されます。アプリ側のイジェクト手順と上流マージは [プラグインソースの上書き](../../app/capabilities/plugin-eject.md) を参照してください。

## 上書き可能ユニットを宣言する理由

アプリがプラグインのページやエンドポイントを上書きするとき、CLI はコピー先ファイルの先頭行に元パッケージ名、バージョン、ファイルパス、SHA-256 ハッシュ、ユニット名を記録し、生成された上書きインデックスを更新します。プラグインのアップグレードを壊さずにこの運用を成り立たせるため、次の前提が求められます。

- 列挙された各ユニットファイルは `node_modules/` からアプリ側へコピーされた状態のまま変更なしでコンパイルおよび実行できること。
- 共通の状態管理、フック、Zod スキーマ、権限ガード、エラー変換はプラグインの公開エントリに置き、コピー側も不具合修正を引き継げるようにすること。
- **公開契約**：ユニットのキー名、ルートの HTTP メソッドとパス、およびファイルが参照する公開エクスポートは互換性契約の一部になります。これらを変更すると上書き済みのアプリが壊れます。

`@nocobase/app-plugin-users` と `@nocobase/app-plugin-audit` が標準的な参照実装です。

## `package.json` にユニットを宣言する

プラグインの `package.json` の `nocobase.ejectable` に、アプリが引き継げるページと API ルートを列挙します。

- **`nocobase.ejectable.client`**：登録済みの Client ルート `name` をキーとし、パッケージルートからの相対パス（`client/` 配下の `.ts`、`.tsx`、`.js`、`.jsx`、`.d.ts` は不可）を指定します。Client ユニット名は JavaScript 識別子に加えハイフンも許可されます。新規作成と編集など関連ルートが同じページファイルを共有する場合は、複数キーから同一ファイルを指せます。
- **`nocobase.ejectable.server`**：API エンドポイントの OpenAPI `operationId` をキーとし、`server/` 配下のソースパスを指定します。アプリ側で生成されるサーバー上書きインデックスがその名前でインポートするため、Server ユニット名はハイフンなしの有効な JavaScript 識別子である必要があります。
- ユニット名は同一パッケージ内の `client` と `server` を通じて一意でなければなりません。

```json
{
  "name": "@nocobase/app-plugin-audit",
  "nocobase": {
    "ejectable": {
      "client": {
        "auditLogs": "client/pages/audit-logs/index.tsx",
        "auditLogsList": "client/pages/audit-logs/logs.tsx",
        "auditLogDetail": "client/pages/audit-logs/detail.tsx",
        "auditLogsSettings": "client/pages/audit-logs/settings.tsx"
      },
      "server": {
        "auditListLogs": "server/routes/logs/list.ts",
        "auditGetLog": "server/routes/logs/get.ts",
        "auditGetSettings": "server/routes/settings/get.ts",
        "auditUpdateSettings": "server/routes/settings/update.ts"
      }
    }
  }
}
```

## ページと API ルートの作成ルール

`validateEjectableManifest()` はプラグインのコードを実行したり依存をインストールしたりせず、AST パーサーで静的検証を行います。列挙したすべてのファイルは次の 4 ルールを満たす必要があります。

### サーバー側：1 エンドポイントにつき 1 ファイル

`nocobase.ejectable.server` に記載する各ファイルは、`defineApiRoutes(({ container }) => new Hono()...)` をデフォルトエクスポートし、**1 つのエンドポイントだけ**を登録します。

- `/api` 配下のフルパス（例：`/users` や `/users/:userId`）を記述します。
- すべてのミドルウェアをメソッド呼び出し（`.get()`、`.post()`、`.patch()`、`.put()`、`.delete()`）にインラインで並べ、サインインと権限チェックを先頭に置きます（招待照会など意図的に公開するルートを除く）。
- `.use()` やワイルドカードは使用しません。ルーターレベルの `.onError()` は許可されます。
- `server/routes/index.ts` はマウント順にルートを列挙するだけとし、固定セグメント（`/users/options`、`/users/invitations` など）を同階層のパラメータルート（`/users/:userId`）より前に置きます。

```ts
// server/routes/users/list.ts
import type { AppPluginApplication } from '@nocobase/app-server/plugins';
import {
  apiErrorResponses,
  apiValidator,
  defineApiRoutes,
  describeRoute,
  listResponse,
  type AppApiRouteContribution,
} from '@nocobase/app-server/router';
import { Hono } from 'hono';
import {
  guardUsers,
  handleUsersApiError,
  ListUsersQuery,
  ManagedUserSchema,
  requireSignIn,
  UsersPageMeta,
} from '@nocobase/app-plugin-users/server/route-kit';
import { userManagementServiceToken } from '@nocobase/app-plugin-users/server/tokens';

const usersListUsers: AppApiRouteContribution<AppPluginApplication> =
  defineApiRoutes(({ container }) => {
    const users = container.resolve(userManagementServiceToken);
    return new Hono()
      .onError(handleUsersApiError)
      .get(
        '/users',
        requireSignIn(container, { scopedKeys: true }),
        guardUsers(container, 'view'),
        describeRoute({
          tags: ['Users'],
          summary: 'List users',
          operationId: 'usersListUsers',
          responses: {
            200: listResponse(ManagedUserSchema, UsersPageMeta),
            ...apiErrorResponses,
          },
        }),
        apiValidator('query', ListUsersQuery),
        async (context) => {
          const filters = context.req.valid('query');
          const page = await users.list(filters, context.get('userPolicies')[0]);
          return context.json({
            data: page.items,
            meta: { page: page.page, pageSize: page.pageSize, total: page.total },
          });
        },
      );
  });

export default usersListUsers;
```

### クライアント側：ページファイルは組み立てに徹する

データ取得、保存状態、検証ロジック、再利用コンポーネントは公開するフックやコンポーネントにまとめます。ページファイル自体はそれらを組み立ててデフォルトエクスポートする薄い構成にし、アプリ側がテーブル列を追加したりフォームフックへ `extraFields` や `validate` を渡したりできるように設計します。

### パッケージ名インポートと `page-kit`、`route-kit`

コピーされたファイルはアプリ側のディレクトリへ移動するため、プラグイン内部への相対インポートは即座に壊れます。

- **非公開モジュールへの相対インポート禁止**：プラグイン自身の機能はフルパッケージ名の公開エントリからインポートします。Client は `<package>/client` または `<package>/client/page-kit`、Server は `<package>/server/route-kit` と `<package>/server/tokens` を公開するのが標準です。リクエストとレスポンスのスキーマはアプリが `.extend()` できるよう Zod オブジェクトとしてエクスポートします。
- **`#` エイリアスはクライアントのみ**：Client ページファイルは `#components/*`、`#hooks/*`、`#lib/*` から汎用 UI を読み込めます。アプリにはサーバー側 `#` エイリアスがないため、Server ルートファイルで `#` を使うと `server-package-import` エラーになります。
- パッケージ自身の `exports` に公開されたエントリファイルへの相対インポートは `plugin eject` 実行時にパッケージ名へ自動書き換えされますが、元ファイルとコピーを一致させるため最初からパッケージ名で書くことを推奨します。

### 翻訳名前空間の明示

自身で翻訳テキストを描画するページコンポーネントでは、`useTranslation()` にプラグインパッケージ名を明示します。

```tsx
import { useTranslation } from '@nocobase/i18n/client';

export default function UsersPage() {
  const { t } = useTranslation('@nocobase/app-plugin-users');
  // ...
}
```

`client/overrides/` にコピーされたページはプラグインの既定名前空間を継承できなくなるため、明示指定によって翻訳読み込みとアプリのロケール検証を維持します。コンポーネントの組み立てやリダイレクトのみを行い自身のテキストを持たないページでは `useTranslation()` を呼び出す必要はありません。

## ソースと `dist` のパッケージング規約

上書き対応プラグインはコンパイル済み `dist/` に加えて `client/` と `server/` のソースを同梱し、`database/` ソースは必ず tarball から除外します。詳細は [マニフェストと公開エントリ](../start/manifest-and-exports.md) および [ビルドと公開](build-and-publish.md) を参照してください。

| `package.json` フィールド | 上書き対応プラグインの要件 |
| --- | --- |
| `files` | `"client"`、`"server"`、`"dist"`（必要に応じ `"shared"`、`"locales"`、`"skills"`）を含める。`"!dist/client/**/*.js"` と `"!dist/client/**/*.js.map"` を除外。**`"database"` と `"CHANGELOG.md"` は常に除外** |
| `exports` | 開発用ソースエントリ（`./server`、`./server/route-kit`、`./client`、`./client/page-kit`、`./package.json`） |
| `publishConfig.exports` | 各 `./client` および `./client/*` は `types` を `./dist/client/...d.ts` に保ち `import` を `./client/...ts` ソースへ向ける。各 `./server` および `./server/*` は `types` と `import` ともに `./dist/server/...` のコンパイル済み出力を維持 |
| `imports` と `publishConfig.imports` | `#components/*`、`#hooks/*`、`#lib/*` を `./client/.../*.js` にマップし、workspace 内とインストール済みパッケージの両方で同一解決できるようにする |

```json
{
  "files": [
    "client",
    "server",
    "shared",
    "dist",
    "!dist/client/**/*.js",
    "!dist/client/**/*.js.map",
    "README.md",
    "skills"
  ],
  "publishConfig": {
    "access": "public",
    "exports": {
      "./server": {
        "types": "./dist/server/index.d.ts",
        "import": "./dist/server/index.js"
      },
      "./server/route-kit": {
        "types": "./dist/server/route-kit.d.ts",
        "import": "./dist/server/route-kit.js"
      },
      "./client": {
        "types": "./dist/client/index.d.ts",
        "import": "./client/index.ts"
      },
      "./client/page-kit": {
        "types": "./dist/client/page-kit.d.ts",
        "import": "./client/page-kit.ts"
      },
      "./package.json": "./package.json"
    }
  }
}
```

`server/` ソースが許可され `database/` ソースが禁止される理由：

- 共通の `pack:check` は `nocobase.ejectable` を宣言するパッケージに限り `dist/` と並べて `server/` ソースの同梱を許可します。現在のサーバーランタイムはファイルパス走査で `server/` 配下を自動読み込みしないため、`dist/server/` を覆い隠さずに `nocobase plugin eject` やエージェントへソースを提供できます。
- 一方、マイグレーションとシードは引き続き `baseDir` 相対パスで解決され、`nocobase-db-manifests` が生成する `.manifest.json` でチェックサムを検証します。`database/` ソースを tarball から外すことで、公開パッケージは常に `dist/database/` 配下のコンパイル済みタスクのみを実行します。

## トランスポートとディスパッチャーの適用除外

業務ページと標準 `/api` エンドポイントはすべて `nocobase.ejectable` に列挙します。フレームワーク基盤に属するトランスポート、実行時ディスパッチャー、モジュール資産配信、認証コールバックのみが `nocobase.ejectable.server` の対象外となります。

- **WebSocket アップグレードエンドポイント**：例として `@nocobase/app-plugin-deployment` のデーモン向け WebSocket 接続ルート（`server/routes/daemons.ts`）。通常 HTTP には `426` を返し、実際のアップグレードはアプリの WebSocket レジストリーが処理します。
- **実行時 API ディスパッチャー**：例として `@nocobase/app-plugin-multi-portal` の `/api/portals/<key>` 実行時ディスパッチャー（`server/portal-api/dispatcher.ts`）。ポータルアクセス権を検証し、各ポータルの `definePortalApiRoutes` へ転送します。
- **プロトコルコールバックとモジュール成果物ルート**：ネイティブ認証の OIDC コールバック、ブラウザー SSO エントリのリダイレクト（`@nocobase/app-plugin-platform-sso`）、事前ビルド済みモジュール資産配信ルート（`@nocobase/app-plugin-approvals-pro`）など。

NocoBase 製品リポジトリではこれらの基盤ルートが `scripts/check-plugin-policies.mjs` に明示的な除外対象として登録されており、通常の業務 API ルートは除外されません。

## テスト、`plugins:check`、`pack:check` による検証

### 静的マニフェスト検証とルート単体テスト

`@nocobase/app-testing/cli` の `validateEjectableManifest()` を使って Vitest テストを追加します。

```ts
// tests/plugin.test.ts
import path from 'node:path';
import { validateEjectableManifest } from '@nocobase/app-testing/cli';
import { describe, expect, it } from 'vitest';

describe('ejectable manifest', () => {
  it('passes static ejectable validation', async () => {
    expect(
      await validateEjectableManifest(path.resolve(import.meta.dirname, '..')),
    ).toEqual([]);
  });
});
```

`validateEjectableManifest()` が報告する問題コード：

| コード | 内容 |
| --- | --- |
| `manifest-missing` / `manifest-invalid` | `nocobase.ejectable` の欠落、不正なサイド名、不正または重複したユニット名、対象外のファイルパス |
| `file-missing` / `file-unreadable` | 指定ファイルが存在しない、または構文解析に失敗 |
| `relative-import` | パッケージ公開エントリ以外の相対パスインポートを検出 |
| `server-package-import` | サーバー側の上書き対象ファイルが `#` エイリアスをインポート |
| `server-use` | サーバー側の上書き対象ファイルが単一エンドポイントへのインライン記述ではなく `.use()` を呼び出し |

あわせて各サーバールートファイルを個別にマウントし、匿名リクエストの応答（保護ルートなら `401`、意図的な公開ルートなら期待レスポンス）を検証します（[ルートと HTTP API](../server/routes-and-apis.md)）。

### リポジトリポリシーと tarball の検証

リリース前にワークスペースルートで次を実行します。

```bash
pnpm plugins:check
pnpm pack:check
```

- `pnpm plugins:check` は `validateEjectableManifest()` を実行し、登録済みのすべての Client ページ名が `nocobase.ejectable.client` に含まれること、および除外対象以外のすべての登録済み API ルートが `nocobase.ejectable.server` にソースエントリを持つことを検証します。
- `pnpm pack:check` は実際にパッケージをパックし、`files` の衛生チェック（`nocobase.ejectable` 宣言時のみ `server/` を許可、`database/` ソースと `CHANGELOG.md` は禁止）、`exports` と `publishConfig.exports` の整合性、`workspace:` と `catalog:` の未解決プロトコル不在、`publint`、`@arethetypeswrong/cli` を一括確認します。

## 次のステップ

- アプリ側でのコピー、状態確認、上流マージ手順は [プラグインソースの上書き](../../app/capabilities/plugin-eject.md) を参照してください。
- テストおよび公開ゲート全体は [テストと検証](testing-and-verification.md) と [ビルドと公開](build-and-publish.md) を参照してください。
