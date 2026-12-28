---
title: ポータル構成
metaDescription: NocoBase 3 エンタープライズ版ポータルの App ワークスペース内配置、@nocobase/create-portal が生成する完全なディレクトリ構成、標準プラグインとの違い、package.json メタデータ規約、登録順序、依存分類、ポータル固有の #imports を解説します。
---

[最初のポータルを書く](first-portal.md)を終えたら、このリファレンスでポータルパッケージの配置、標準プラグインとの違い、`package.json` メタデータ規約、クライアントとサーバー両側の明示的登録順序、依存分類、ポータル固有の `#imports` 境界を整理してください。共通のビルド階層やパッケージ規約は[プラグイン構成](../../plugins/start/plugin-structure.md)を引き継ぎます。

## App 内でのポータル配置

ポータルはホスト App が所有するワークスペースパッケージとして `packages/app-portal-<name>/` に配置され、ホスト App 側で `workspace:*` 依存と両ランタイムの明示的登録を管理します。

```text
my-app/
├── client/plugins.ts                          # 先に multi-portal/client、続けて各ポータルの ./client を登録
├── server/plugins.ts                          # 先に multi-portal/server、続けて各ポータルの ./server を登録
├── packages/
│   └── app-portal-inventory/                  # App 所有のポータルパッケージ（@nocobase/app-portal-inventory）
│       ├── client/                            # レイアウト、ルート、ページ、ロゴ、翻訳
│       ├── server/                            # ポータルセンター登録、認可リソース、業務 API
│       ├── database/main/                     # ポータル所有マイグレーションと 1 回限りの導入シード
│       └── package.json                       # マニフェスト、nocobase.portal メタデータ、エクスポート、#imports
├── package.json                               # workspace:* でポータルパッケージを参照
└── pnpm-workspace.yaml                        # packages/* を pnpm ワークスペースに含める
```

標準プラグインと同様に読み込み制御はホスト App の `client/plugins.ts` と `server/plugins.ts` が持ちますが、ポータルは必ず `@nocobase/app-plugin-multi-portal` の**後ろ**に登録する必要があります。

## 生成されるディレクトリ構成と標準プラグインとの違い

`@nocobase/create-portal` で `inventory` ポータルを生成したときのディレクトリ構成は次のとおりです（ポータル名にハイフンを含む場合、シードファイル名ではアンダースコアに変換されます。例：`quality-checks` → `portal_quality_checks_installation.ts`）。

```text
packages/app-portal-inventory/
├── package.json                                 # パッケージ識別、ポータルメタデータ、エクスポート対、#imports
├── package.ts                                   # 基礎コンパイル用マーカー
├── client/
│   ├── index.ts                                 # 公開 ./client エントリー（クライアントプラグインファクトリ出力）
│   ├── plugin.ts                                # defineClientPlugin({ packageName, locales, routes })
│   ├── routes.ts                                # definePortalRoutes と pageAccess(...) のページ定義一覧
│   ├── layout.tsx                               # PortalLayout 枠（ロゴ、切替器、ナビゲーション）
│   ├── assets/
│   │   └── logo.tsx                             # 差し替え前提のプレースホルダーロゴ
│   ├── pages/
│   │   └── overview.tsx                         # PortalPage ベースの初期ホーム画面
│   ├── locales/
│   │   └── index.ts                             # 12 言語の遅延読み込みクライアント翻訳
│   └── styles.css                               # shadcn / Tailwind スタイルエントリー
├── server/
│   ├── index.ts                                 # 公開 ./server エントリー（サーバープラグイン出力）
│   ├── plugin.ts                                # defineServerPlugin、baseDir、database.connections.main
│   ├── access.ts                                # PORTAL_ID と業務リソース／アクション定数
│   ├── routes.ts                                # definePortalApiRoutes（/api/portals/<key> 配下）
│   └── providers/
│       ├── index.ts                             # サーバー ServiceProvider 一覧
│       └── portal-provider.ts                   # ポータル登録と portalSurface 上の業務リソース定義
├── database/
│   └── main/
│       ├── migrations/
│       │   └── .gitkeep                         # ポータル所有スキーマ変更（初期状態は空）
│       └── seeds/
│           ├── .gitkeep
│           └── portal_inventory_installation.ts # 1 回限りのシード：seedPortalInstallation(..., false)
├── components.json                              # ポータル固有の shadcn（base-nova）設定
├── tsconfig.json                                # TypeScript ビルド／型検査設定
├── oxlint.config.ts                             # @nocobase/dev-config/oxlint ベースの Lint 設定
├── vitest.config.ts                             # Vitest テスト設定
├── AGENTS.md                                    # ポータルソース開発ガイド（ポータル権限規約を含む）
├── CLAUDE.md                                    # AGENTS.md を参照
├── README.md                                    # ポータル概要と検証コマンド
├── CHANGELOG.md                                 # 変更履歴
├── .gitignore
└── .prettierignore
```

生成される `minimal` テンプレートには業務テーブル、サービス、および `tests/` は含まれません。機能追加に応じて `server/services/`、`database/main/migrations/`、`tests/` を追加してください。

[標準プラグイン](../../plugins/start/plugin-structure.md)との主な違いは次のとおりです。

| 観点 | 標準プラグイン（`create-plugin`） | ポータルパッケージ（`create-portal`） |
| --- | --- | --- |
| パッケージ名と配置 | `packages/app-plugin-<name>/` | `packages/app-portal-<name>/`（`@nocobase/app-portal-<name>`） |
| 生成される能力 | `--with` または `--empty` で 12 能力から選択 | Client、Server、Database 固定の `minimal` 構成（既定で `cli/` や初期 `tests/` は含まれず、必要に応じて全プラグイン拡張を追加可能） |
| `package.json` メタデータ | `nocobase.title`、`description`、`appConfig`、`ejectable` | 厳格オブジェクト `nocobase.portal`（`icon`、`tone`、任意 `key`）が必須で `portalFromPackage` が検証 |
| クライアント枠とルート | `defineAppRoutes` でホスト App レイアウト内に配置 | `definePortalRoutes` が `layout: 'none'` で `/portals/<key>` をマウントし `client/layout.tsx` が `PortalLayout` を描画 |
| サーバー API ルート | `defineApiRoutes` で `/api/...` に直接配置 | `definePortalApiRoutes` で `/api/portals/<key>/...` に配置し、前段ディスパッチャーが認証、導入、総スイッチを検証 |
| 権限モデル | App のページ権限、業務操作、設定リソース | 総スイッチ `portalAccess(id)`、ポータルページ `portal:<id>/<key>`、専用認可サーフェス `portalSurface(id)` |
| DB 構成とシード | `database/{migrations,seeds}` に `.ts.example` 下書き | `database/main/{migrations,seeds}` に有効な 1 回限りの `portal_<id>_installation.ts` シードを配置 |

### 6 つの拡張機能の継承と追加規約

ポータルパッケージは標準プラグインの 6 つの拡張機能をすべて継承し、各レイヤーにマルチポータル固有の規約を追加します。

| 拡張領域 | 標準プラグインからの継承 | マルチポータルの追加規約 | ポータルガイド |
| --- | --- | --- | --- |
| **サーバー** | `defineServerPlugin`、`ServiceProvider`、`ServiceToken`、Hono と Zod ルート、バックグラウンドジョブとキュー | `portalCenterServiceToken.register(...)`、`definePortalApiRoutes`（`/api/portals/<key>/*` ディスパッチャーと `operationId` 接頭辞）、`portalSurface(id)`、`start(onStop)`、ポータル間依存 | [サーバー拡張](../extensions/server.md) |
| **クライアント** | `defineClientPlugin`、遅延読み込み React Router ルート、UI Library コンポーネント、TanStack Query、`useCan` | `definePortalRoutes`（`/portals/<key>`、`layout: 'none'`）、`PortalLayout` / `PortalPage` / `PortalSwitcher`、`usePortal()` / `usePortalApi()` / `portalQueryKey`、`PortalGate` | [クライアント拡張](../extensions/client.md) |
| **データベース** | `defineServerPlugin({ baseDir, database })`、名前付き接続のマイグレーションとシード、Repository と `withPolicy`、`nocobase-db-manifests` | インストール済みポータルのみマイグレーションとシードを実行、1 回限りの導入シード `seedPortalInstallation`、アンインストール時もデータと履歴を保持 | [データベース拡張](../extensions/database.md) |
| **CLI** | `./cli` エントリーと `defineCliPlugin`、`AppCommand`、`devCommands`、`buildHooks`、`devHooks`、`cli/plugins.ts` 登録 | `minimal` テンプレートでは既定で `cli/` を生成しない（必要時に追加）。`pluginTopicFor()` がスコープと `app-portal-` 接頭辞を自動除去して既定トピックを生成 | [CLI 拡張](../extensions/cli.md) |
| **設定** | 純粋な `defineAppConfig()` ファクトリ、`templates/server/config/*.ts` と `nocobase.appConfig` の自動配線、`writable` ライブ更新 | ホスト App の設定基盤を共有。完全パッケージ名で `plugin register @nocobase/app-portal-<name>` を実行すると設定ファイルが自動配線される | [設定拡張](../extensions/configuration.md) |
| **多言語** | 12 言語の遅延読み込み `client/locales/` と `server/locales/`、`AppI18nError`、`package.json` の `nocobase.title` と `description` | `PortalLayout` が `<NamespaceScope ns={context.portal.namespace}>` を自動適用（ポータル内の `useTranslation()` は既定で自身の名前空間を参照）。`usePortalText(portal)` でパッケージメタデータを取得 | [多言語拡張](../extensions/i18n.md) |

## `package.json` ポータルメタデータ規約

ポータルの表示名、説明、URL キー、アイコン、チャートトーンは `package.json` の `nocobase` ブロックに宣言し、`@nocobase/portal-metadata` でスキーマ検証します。

```json
{
  "name": "@nocobase/app-portal-inventory",
  "nocobase": {
    "title": {
      "en-US": "Inventory",
      "zh-CN": "库存管理",
      "ja-JP": "在庫管理"
    },
    "description": {
      "en-US": "Manage materials and stock.",
      "zh-CN": "管理物料与库存。"
    },
    "portal": {
      "key": "inventory",
      "icon": "Warehouse",
      "tone": 1
    }
  }
}
```

### フィールド仕様とフォールバック規則

| フィールド | 必須 | 検証ルールとフォールバック動作 |
| --- | --- | --- |
| `name` | 必須 | 有効な npm パッケージ ID（最大 214 文字）。不変のポータル `id` とクライアント翻訳 `namespace` の両方を兼ねる |
| `nocobase.title` | 必須 | 空でない単一行文字列（1〜256 文字、改行不可、空白のみ不可）、または BCP 47 キー（最大 64 文字）を持つ非空の言語マップ。フォールバック順：要求言語 → `en-US` → パッケージ `name` |
| `nocobase.description` | 任意 | 文字列（最大 8192 文字）または BCP 47 言語マップ。空白のみの値は未翻訳扱い。フォールバック順：要求言語 → `en-US` → 省略 |
| `nocobase.portal` | 必須 | **厳格オブジェクト**（`key`、`icon`、`tone` 以外の未知プロパティは拒否） |
| `nocobase.portal.key` | 任意 | `^[a-z][a-z0-9]*(?:-[a-z0-9]+)*$` に一致する小文字スラッグ（最大 40 文字）。省略時はスコープと先頭 `app-portal-` を除いたパッケージ名を使用。`/portals/<key>`、`/api/portals/<key>`、および `operationId` のキャメルケース接頭辞を決定するため、**公開後は変更しないでください** |
| `nocobase.portal.icon` | 必須 | 対応する 12 種類の組み込み Lucide アイコン名のいずれか |
| `nocobase.portal.tone` | 必須 | `1`〜`5` の整数。CSS テーマ変数 `--chart-<tone>` に対応 |

### 対応アイコンとチャートトーン

`nocobase.portal.icon` で指定できる Lucide アイコン名は次の 12 種類のみです（大文字と小文字を区別します）。

- `FlaskConical`
- `ShieldAlert`
- `Monitor`
- `ClipboardCheck`
- `Leaf`
- `Package`
- `Warehouse`
- `Bot`
- `LayoutGrid`（`@nocobase/create-portal` の既定値）
- `ShoppingCart`
- `Users`
- `Boxes`

`nocobase.portal.tone` は `1` から `5` の整数（既定は `1`）を取り、**マイポータル**や**システム設定 › ポータル**のカードアイコン色 `var(--chart-<tone>)` と淡色背景に適用されます。

### 起動時検証（`portalFromPackage`）

クライアント（`definePortalRoutes`）とサーバー（`PortalProvider.register()` および `definePortalApiRoutes`）は、いずれも `@nocobase/app-plugin-multi-portal/shared` の `portalFromPackage(manifest)` でマニフェストを読み取り検証します。正常時は `{ id, namespace, entry, icon, tone, packageText }` を返し、必須項目欠落、未対応アイコン、範囲外トーン、`nocobase.portal` 内の未知キー、または不正な導出 `key` を検出した場合は `PortalManifestError`（`field` と `derivedKey` を保持）を投げて起動を即座に停止します。

## 両ランタイムの明示的登録、依存分類、内部インポート

### クライアントとサーバーの入口と登録順序

ポータルは標準プラグインと同じ静的宣言と `exports` / `publishConfig.exports` 対（開発時は `.ts` ソース、公開とビルド時は `./dist/.../*.js` と `.d.ts`）を採用します。

- **クライアント入口（`client/plugin.ts`）**：`defineClientPlugin({ packageName, locales, routes })` を定義し、`client/index.ts` からファクトリをエクスポートします。
- **サーバー入口（`server/plugin.ts`）**：`defineServerPlugin({ packageName, baseDir: path.resolve(import.meta.dirname, '..'), serviceProviders, routes: [routes], database: { connections: { main: {} } } })` を定義し、`server/index.ts` からエクスポートします。
  - `baseDir` により、ソース実行時（パッケージルート）でもビルド後 `dist/server/plugin.js`（`dist/`）でもマイグレーションとシードマニフェストを確実に解決できます。
  - `database: { connections: { main: {} } }` はホスト App の `main` 接続に対する既定ディレクトリ `database/main/migrations/` と `database/main/seeds/` を宣言するものであり、接続文字列や新規 DB 作成指示ではありません（詳細は[データベース拡張](../extensions/database.md)）。

ホスト App の `client/plugins.ts` と `server/plugins.ts` では、必ず `@nocobase/app-plugin-multi-portal` をすべてのポータルパッケージより先に登録します。

```ts
// server/plugins.ts（例）
import { defineServerPlugins } from '@nocobase/app-server/plugins';
import multiPortal from '@nocobase/app-plugin-multi-portal/server';
import inventory from '@nocobase/app-portal-inventory/server';

export default defineServerPlugins([
  // ...その他の基盤プラグイン
  multiPortal,
  inventory,
]);
```

ポータルを `multi-portal` より先に並べると、`PortalProvider.register()` の `portalCenterServiceToken` 解決や `definePortalApiRoutes` のチェックが起動時に失敗します。

### `peerDependencies` と `dependencies` の分類

ポータルはホスト App と同じランタイム内で動作するため、シングルトン重複を防ぐ依存分類を厳守します。

| マニフェスト区分 | 対象パッケージ | ポータルでの代表例 |
| --- | --- | --- |
| `peerDependencies` | ホストランタイム、共有 `ServiceToken`、React コンテキスト、すべてのクライアント値インポート（動的含む） | `@nocobase/app-plugin-multi-portal`、`@nocobase/app-plugin-authorization`、`@nocobase/authorization`、`@nocobase/app-client`、`@nocobase/app-server`、`@nocobase/db`、`@nocobase/i18n`、`@nocobase/service-provider`、および画面が利用する `react`、`react-router`、`@tanstack/react-query`、`lucide-react`、`cn` |
| `dependencies` | ホスト共有シングルトンではない通常のサーバー／DB 実行時ライブラリ | `hono`、`zod`、ポータル固有のサーバー業務ライブラリ |
| `devDependencies` | ビルド、Lint、テストツール、およびコンパイル時に消去される型専用パッケージ | `@nocobase/dev-config`、`@nocobase/app-skills`、`@nocobase/app-testing`、`typescript`、`oxlint`、`vitest`、`shadcn`、`@types/react` |

ローカルワークスペースパッケージには `workspace:*`、外部パッケージには App から解決した具体バージョンを使用し、NocoBase ソースリポジトリ固有の `catalog:` はコピーしないでください。

### ポータル固有の `package.json#imports`

生成された `package.json` には `imports` と `publishConfig.imports` が対で定義されています。

```json
{
  "imports": {
    "#components/*": {
      "development": "./client/components/*.js",
      "default": "./dist/client/components/*.js"
    },
    "#hooks/*": {
      "development": "./client/hooks/*.js",
      "default": "./dist/client/hooks/*.js"
    },
    "#lib/*": {
      "development": "./client/lib/*.js",
      "default": "./dist/client/lib/*.js"
    },
    "#extensions/*": {
      "development": "./client/extensions/*.js",
      "default": "./dist/client/extensions/*.js"
    }
  },
  "publishConfig": {
    "imports": {
      "#components/*": "./dist/client/components/*.js",
      "#hooks/*": "./dist/client/hooks/*.js",
      "#lib/*": "./dist/client/lib/*.js",
      "#extensions/*": "./dist/client/extensions/*.js"
    }
  }
}
```

- `#components/*`、`#hooks/*`、`#lib/*`、`#extensions/*` は常に**そのポータル自身**の `client/`（ビルド後は `dist/client/`）へ解決され、ホスト App のプライベートな `client/` ファイルは参照しません。
- ポータルディレクトリ内で `shadcn add` により追加した UI Library コンポーネントはポータル側で保守します。`#components/data-table` のようなディレクトリ単位のインポートを使う場合は、`imports` と `publishConfig.imports` の両方へ明示エントリを追加してください。

## 次のステップ

- ポータル業務 API 規約、サーバーサービス、ポータル間依存を学ぶ：[サーバー拡張](../extensions/server.md)
- ポータル画面、メニュー、`PortalLayout`、`usePortalApi()` を設計する：[クライアント拡張](../extensions/client.md)
- コレクション永続化、名前付き接続のマイグレーションとシードを追加する：[データベース拡張](../extensions/database.md)
- CLI コマンド、アプリ設定セクション、ポータル多言語スコープを再利用する：[CLI 拡張](../extensions/cli.md)、[設定拡張](../extensions/configuration.md)、[多言語拡張](../extensions/i18n.md)
- 認可サーフェス、レコード範囲ポリシー、ホスト統合とライフサイクルを整理する：[権限と境界](../permissions-and-isolation.md)、[ライフサイクルとホスト](../lifecycle-and-host.md)
- テスト作成とアプリ一体のビルド検証を行う：[テスト](../delivery/testing.md)、[ビルドと公開](../delivery/build-and-publish.md)
