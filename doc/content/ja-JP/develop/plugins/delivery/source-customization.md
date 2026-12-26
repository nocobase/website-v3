---
title: ソースコードカスタマイズ
metaDescription: package.json の nocobase.ejectable マニフェスト、page-kit と route-kit の公開エクスポート、ソース同梱ルール、validateEjectableManifest() と testEjectableRoutes() の検証を通じて、NocoBase 3 プラグインのページと API を nocobase plugin eject で安全に上書きできるようにします。
---

上書き可能ユニットを宣言すると、利用側アプリは `pnpm nocobase plugin eject` でプラグイン内の特定のページまたは API エンドポイントのソースだけを `client/overrides/` や `server/overrides/` にコピーしてカスタマイズでき、プラグイン全体をフォークする必要がなくなります。残りのページ、サービス、データモデル、および今後のバージョンアップグレードはインストール済みパッケージから継続して提供されます。

## 仕組みと互換性契約

利用側アプリが `pnpm nocobase plugin eject <plugin> <unit>` を実行すると、CLI はコピーしたファイルの先頭行に由来ヘッダー（上流パッケージ名、バージョン、ソースパス、SHA-256 ハッシュの先頭 12 文字、ユニット名）を書き込み、`client/overrides/index.ts` または `server/overrides/index.ts` を再生成します。

```bash
pnpm nocobase plugin eject <plugin> --list     # プラグインが宣言する上書き可能ユニット一覧を表示
pnpm nocobase plugin eject <plugin> <unit>     # 単一のページまたは API エンドポイントをイジェクト
pnpm nocobase plugin eject --status            # イジェクト済みコピーと上流バージョンの変化を確認
pnpm nocobase plugin eject --check             # 上書き登録の整合性を検証
```

イジェクトされたソースが利用側アプリですぐに動作し、プラグインのアップグレード後も円滑にマージできるようにするため、プラグインは次の 3 つの契約を守る必要があります。

- **コピーしてそのまま動作する**：マニフェストに記載した各ファイルは、アプリディレクトリへコピーされた状態でインポートパスを手修正せずに型検査を通過し実行できること。
- **共通処理は公開エクスポートに置く**：データ取得、状態管理、Zod スキーマ、権限ガード、エラーマッピングをプラグインの公開サブパスエクスポートに置いておくことで、イジェクト済みコピーもプラグインの不具合修正を自動で引き継げること。
- **公開互換性契約**：マニフェストのユニットキー名、API の HTTP メソッドとパス、およびユニットファイルがインポートする公開シンボルはすべて公開契約の一部です。これらを破壊すると、対象ユニットをイジェクト済みのアプリでビルドや実行が失敗します。

## `package.json` に `nocobase.ejectable` を宣言する

プラグインの `package.json` の `nocobase.ejectable` 配下に、上書きを許可するページと API を宣言します。

- **`nocobase.ejectable.client`**：キーに登録済みの Client ルート `name`、値にプラグインルートからの相対パスとなる `client/` 配下のソースパス（`.ts`、`.tsx`、`.js`、`.jsx` のいずれか、`.d.ts` は不可）を指定します。ユニット名は有効な識別子（クライアント側ではハイフンを許可）とし、新規作成ページと編集ページのような関連ルートは同一のソースファイルを指すこともできます。
- **`nocobase.ejectable.server`**：キーに API の OpenAPI `operationId`、値にプラグインルートからの相対パスとなる `server/` 配下のソースパスを指定します。アプリが生成するサーバー上書きインデックスがその名前をインポート変数名として使うため、ユニット名は有効な JavaScript 識別子（**ハイフン不可**）である必要があります。
- 同一プラグイン内では、`client` と `server` の両側を通じてユニット名が重複してはいけません。

```json
{
  "name": "@my-company/app-plugin-announcements",
  "nocobase": {
    "ejectable": {
      "client": {
        "announcementsList": "client/pages/announcements/list.tsx",
        "announcementDetail": "client/pages/announcements/detail.tsx"
      },
      "server": {
        "announcementsList": "server/routes/announcements/list.ts",
        "announcementsCreate": "server/routes/announcements/create.ts"
      }
    }
  }
}
```

## 上書き可能ソースの作成規約

`validateEjectableManifest()` はプラグインのコードを実行したり事前に依存関係をインストールしたりせず、AST による静的解析でマニフェスト記載ファイルを検証します。上書き可能として宣言する各ファイルは、次の 4 つの規約を満たす必要があります。

### サーバー側：1 エンドポイントにつき 1 ファイル

`nocobase.ejectable.server` に記載する各ファイルは、`defineApiRoutes(({ container }) => new Hono()...)` をデフォルトエクスポートし、**単一のエンドポイントのみを登録**します。

- `/api` 以降のフルパス（例：`/announcements` や `/announcements/:id`）を記述します。
- すべてのミドルウェアをエンドポイントメソッド（`.get()`、`.post()`、`.patch()`、`.put()`、`.delete()`）に直接インラインで並べ、認証と認可のガードを先頭に配置します（意図的に公開するエンドポイントを除く）。
- **`.use()` の呼び出し禁止**、およびワイルドカードルートの登録禁止です。ルーターレベルの `.onError()` は使用できます。
- `server/routes/index.ts` はマウント順にルート定義の配列を列挙するだけとし、固定パスセグメント（`/announcements/options` など）を同階層のパラメータパス（`/announcements/:id`）より前に配置します。

```ts
// server/routes/announcements/list.ts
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
  AnnouncementSchema,
  guardAnnouncements,
  handleAnnouncementApiError,
  ListAnnouncementsQuery,
  requireSignIn,
} from '@my-company/app-plugin-announcements/server/route-kit';
import { announcementServiceToken } from '@my-company/app-plugin-announcements/server/tokens';

const announcementsList: AppApiRouteContribution<AppPluginApplication> =
  defineApiRoutes(({ container }) => {
    const service = container.resolve(announcementServiceToken);
    return new Hono()
      .onError(handleAnnouncementApiError)
      .get(
        '/announcements',
        requireSignIn(container, { scopedKeys: true }),
        guardAnnouncements(container, 'view'),
        describeRoute({
          tags: ['Announcements'],
          summary: 'List announcements',
          operationId: 'announcementsList',
          responses: {
            200: listResponse(AnnouncementSchema),
            ...apiErrorResponses,
          },
        }),
        apiValidator('query', ListAnnouncementsQuery),
        async (context) => {
          const query = context.req.valid('query');
          const result = await service.list(query);
          return context.json({
            data: result.items,
            meta: { total: result.total },
          });
        },
      );
  });

export default announcementsList;
```

### クライアント側：ページは軽量な組み立てに徹する

データ取得、フォーム送信状態、バリデーションロジック、再利用ブロックは公開エクスポートするフックやコンポーネントに集約します。ページファイル自体はそれらを組み合わせてページコンポーネントをデフォルトエクスポートする役割に留め、フック側には列の追加や `extraFields` / `validate` の受け渡しといった拡張ポイントを用意しておきます。

### パッケージ名でインポートし `page-kit` と `route-kit` を再利用する

ファイルがアプリディレクトリへコピーされると、プラグイン内の非公開モジュールを指す相対パスは即座に無効になります。

- **非公開モジュールへの相対インポート禁止**：共通機能はフルパッケージ名を使ってプラグインの公開サブパスからインポートします。クライアントでは `<package>/client` または `<package>/client/page-kit`、サーバーでは `<package>/server/route-kit` と `<package>/server/tokens` を公開するのが一般的です。リクエストとレスポンスのスキーマは、アプリ側が `.extend()` でフィールドを拡張できるよう Zod オブジェクトとしてエクスポートします。
- **`#` エイリアスはクライアント側のみ使用可能**：クライアントページはアプリ共通の `#components/*`、`#hooks/*`、`#lib/*` をインポートできます。アプリ側にはサーバー向けの `#` エイリアスが存在しないため、サーバールートファイルでの `#` エイリアス使用は厳禁です（検証で `server-package-import` エラーになります）。
- 本パッケージの `exports` で宣言された公開エントリへの相対インポートは、`plugin eject` のコピー時に自動でパッケージ名へ書き換えられます。ただし、プラグインソースとイジェクト後のコピーを一致させておくため、最初からパッケージ名で記述することを推奨します。

### 翻訳名前空間を明示する

自身で翻訳テキストを描画するページコンポーネントでは、必ずプラグインパッケージ名を `useTranslation()` の名前空間として明示的に渡します。

```tsx
import { useTranslation } from '@nocobase/i18n/client';

export default function AnnouncementsListPage() {
  const { t } = useTranslation('@my-company/app-plugin-announcements');
  // ...
}
```

ページがアプリの `client/overrides/` にコピーされると、ディレクトリパスから既定の名前空間を推測できなくなります。明示的に指定しておくことで、翻訳が正しく読み込まれ、アプリ側のローカライズ検証にも認識されます。子コンポーネントの組み合わせやリダイレクトのみを行い、自身でテキストを描画しないページでは `useTranslation()` を呼び出す必要はありません。

### 上書き対象に適さないルート境界

業務ページと通常の `/api` 業務エンドポイントはすべて `nocobase.ejectable` に含めることを推奨します。低レベルの WebSocket アップグレードルート、実行時の動的ディスパッチャー、ネイティブの OAuth/OIDC プロトコルコールバック、および静的ビルド成果物エンドポイントのみを `nocobase.ejectable.server` の対象外にします。

## ソースと `dist` のパッケージング規則

`nocobase.ejectable` を宣言したプラグインをパッケージ化して公開する際は、`client/` と `server/` のソースおよびコンパイル済み `dist/` を同梱しつつ、**`database/` のソースは常に除外**します。

| `package.json` フィールド | 上書き対応プラグインの要件 |
| --- | --- |
| `files` | `"client"`、`"server"`、`"dist"`（必要に応じて `"shared"`、`"skills"`）を含め、`"!dist/client/**/*.js"` と `"!dist/client/**/*.js.map"` を除外する。**`"database"` と `"CHANGELOG.md"` は常に除外する** |
| `exports` | 開発時のソースエントリ（`./server`、`./server/route-kit`、`./client`、`./client/page-kit`、`./package.json`） |
| `publishConfig.exports` | 各 `./client*` エントリは `types` に `./dist/client/...d.ts` を残し、`import` は `./client/...ts` のソースを指す。各 `./server*` エントリは `types` と `import` の双方でコンパイル済みの `./dist/server/...` を指す |
| `imports` と `publishConfig.imports` | `#components/*`、`#hooks/*`、`#lib/*` を `./client/.../*.js` にマッピングし、ワークスペースとインストール済みパッケージで解決結果が一致するようにする |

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

> **`server/` ソースは同梱できるのに `database/` ソースを必ず除外する理由**：サーバーランタイムはファイルパス走査で `server/` を自動読み込みしなくなったため、同梱された `server/` は `nocobase plugin eject` のコピー用途のみに使われ、`dist/server/` を覆い隠しません。一方、データベースマイグレーションとシードは `baseDir` からの相対パスで読み込まれるため、公開パッケージにはコンパイル済みの `dist/database/` と `.manifest.json` だけが含まれるようにする必要があります。

## 自動検証

プラグインのテストで `validateEjectableManifest()` と `testEjectableRoutes()` を組み合わせて使うことで、静的マニフェスト規約と単一エンドポイントの匿名アクセス安全性を同時に検証できます。

```ts
// tests/server/ejectable.test.ts
import path from 'node:path';
import { validateEjectableManifest } from '@nocobase/app-testing/cli';
import { testEjectableRoutes } from '@nocobase/app-testing/server';
import { authenticationToken } from '@nocobase/app-plugin-authentication';
import { authorizationToken } from '@nocobase/app-plugin-authorization';
import { describe, expect, it } from 'vitest';
import packageMetadata from '../../package.json' with { type: 'json' };
import plugin from '../../server/plugin.js';

describe('ejectable units', () => {
  it('passes static ejectable manifest validation', async () => {
    const problems = await validateEjectableManifest(
      path.resolve(import.meta.dirname, '../..'),
    );
    expect(problems).toEqual([]);
  });

  // 上書き可能なエンドポイントを 1 つずつ単独でマウントし、匿名リクエストが認証を回避して業務サービスへ到達しないことを検証
  testEjectableRoutes({
    units: packageMetadata.nocobase.ejectable.server,
    load: (file) => import(/* @vite-ignore */ `../../${file}`),
    mounted: plugin.routes,
    authentication: authenticationToken,
    authorization: authorizationToken,
  });
});
```

`validateEjectableManifest()` が返す構造化エラーコードは次のとおりです。

| エラーコード | 意味 |
| --- | --- |
| `manifest-missing` / `manifest-invalid` | `nocobase.ejectable` の欠落、不正なグループ名、ユニット名形式違反またはクライアントとサーバー間の重複、範囲外のファイルパス |
| `file-missing` / `file-unreadable` | マニフェストに記載されたファイルが存在しない、または構文エラーがある |
| `relative-import` | 公開エントリ以外への相対パスインポートを含んでいる |
| `server-package-import` | サーバー側の上書き可能ファイルが `#` エイリアスをインポートしている |
| `server-use` | サーバー側の上書き可能ファイルが、単一エンドポイントへのインライン記述ではなく `.use()` を呼び出している |

## 関連ドキュメント

- アプリ側のイジェクトと上書きルール：[ルート](../../app/server/routes.md)、[ページとメニュー](../../app/client/pages-and-menus.md)、[CLI リファレンス](../../reference/cli.md)
- プラグインのテストとパッケージ公開：[テスト](testing.md)、[ビルドと公開](build-and-publish.md)
