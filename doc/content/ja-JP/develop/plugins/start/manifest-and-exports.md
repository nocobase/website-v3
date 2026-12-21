---
title: マニフェストと公開エントリ
metaDescription: NocoBase 3 プラグインの package.json メタデータ（edition、pluginPolicy、ejectable）、Client/Server/CLI の提供宣言、公開エクスポート境界、プラグイン間連携を整理します。
---

プラグインのページ、API、サービス、コマンドは、静的な提供宣言と `package.json` のメタデータを通じてアプリへ組み込まれます。アプリやほかのプラグインから直接利用するコンポーネント、型、Token、設定ファクトリーには、意図的に設計されたパッケージの公開エクスポートも必要です。

ディレクトリの役割は [プラグインの作成とディレクトリ構成](create-and-structure.md) で説明しています。このページでは `package.json` のマニフェスト項目、実行時エントリ、提供宣言、エクスポート境界ルール、プラグイン間連携を扱います。実装の一連の流れは [最初のプラグインを書く](write-your-first-plugin.md) を参照してください。

例では Client のルートとロケール、Server のルートと ServiceProvider、任意の CLI エントリを持つ `@nocobase/app-plugin-announcements` を使用します。

```bash
pnpm create @nocobase/plugin@beta announcements \
  --with client.routes --with client.locales \
  --with server.routes --with server.service-providers --with cli
```

以下のプラグインファイルパスは `packages/app-plugin-announcements/` からの相対パス、アプリの登録ファイルはアプリルートにあります。

## パッケージマニフェストのメタデータ（`nocobase`）

標準の npm フィールドに加え、NocoBase は `package.json` の `nocobase` ブロックからプラグインメタデータを読み取ります。

### 表示用メタデータとプラグイン依存関係

アプリの「システム設定 › システム › プラグイン」画面は、人向けの `nocobase.title`、1 行説明の `nocobase.description`、任意の `nocobase.docs` リンクで各プラグインを表示します。各フィールドは単一文字列またはロケールマップを受け付けます。`nocobase.title` を省略すると短いパッケージ名が表示され、開発者向けのトップレベル `description` は画面に表示されません。

```json
{
  "nocobase": {
    "title": {
      "en-US": "Announcements",
      "zh-CN": "公告栏"
    },
    "description": {
      "en-US": "Publish and read workspace announcements",
      "zh-CN": "发布和查看工作区公告"
    },
    "docs": "https://example.com/docs/announcements"
  }
}
```

`packages/plugins/` 配下の製品プラグインでは、`nocobase.title` と `nocobase.description` の両方に空でない `en-US` と `zh-CN` の値を指定する必要があります。プラグイン画面はさらに `peerDependencies` の `app-plugin-*` パッケージを読み取り、先に有効化すべき依存プラグインを案内します。有効化後に必須の peer プラグインが欠けている場合は問題として報告されます。

### エディションと導入ポリシー（`edition` と `pluginPolicy`）

製品プラグインは最低対応エディションとテンプレート導入ポリシーを `package.json` で宣言します。

- **`nocobase.edition`**：適用対象の最低エディションを指定します。省略すると Community プラグインとして扱われ、Community、Professional、Enterprise のすべてにポリシーが適用されます。`"pro"` は Professional と Enterprise の両方に適用され、`"enterprise"` は Enterprise のみに適用されます。下位エディションのテンプレートには含まれません。
- **`nocobase.pluginPolicy`**：対応エディション以上のアプリテンプレートでそのプラグインをどう導入、登録するかを定義します。

| `nocobase.pluginPolicy` | テンプレートの依存グループ | テンプレートでの既定登録 |
| --- | --- | --- |
| `preinstall-and-enable` | `dependencies` のみ | エクスポートされている `./client`、`./server`、`./cli` をすべて登録 |
| `preinstall-only` | `devDependencies` のみ | すべての実行時エントリを未登録のままにする |
| `do-not-preinstall` | どちらの依存グループにも含めない | すべての実行時エントリを未登録のままにする |
| `deprecated` | どちらの依存グループにも含めない | すべての実行時エントリを未登録のままにする（廃止プラグインを示す） |

たとえば `"edition": "pro"` と `"pluginPolicy": "preinstall-only"` を設定した商用プラグインは、Professional と Enterprise の両テンプレートの `devDependencies` に入り、どちらも未登録となり、Community テンプレートには含まれません。

```json
{
  "nocobase": {
    "title": { "en-US": "Audit exports", "zh-CN": "审计导出" },
    "description": { "en-US": "Export audit histories", "zh-CN": "导出审计记录" },
    "edition": "pro",
    "pluginPolicy": "preinstall-only"
  }
}
```

製品リポジトリではルートから `pnpm plugins:check` を実行し、マニフェストとテンプレートの依存配列や登録配列が一致していることを検証します。アプリの `packages/` 配下のローカルプラグインはアプリ側で独自に構成するため、`edition` や `pluginPolicy` は必須ではありません。

### イジェクト可能なユニット（`nocobase.ejectable`）

アプリが `nocobase plugin eject` でプラグインのページや HTTP エンドポイントをコピーして差し替えられるようにする場合は、Client ページをルート名で、Server エンドポイントを `operationId` で `nocobase.ejectable` に列挙します。

```json
{
  "nocobase": {
    "ejectable": {
      "client": {
        "settingsUsers": "client/pages/users/users.tsx"
      },
      "server": {
        "usersListUsers": "server/routes/users/list.ts"
      }
    }
  }
}
```

ここに挙げたユニットは公開契約の一部となり、キー名、メソッドとパス、パッケージ名経由のインポートを変更するとイジェクト済みのアプリが壊れます。作成、パッケージング、検証の詳細は [イジェクト可能なページと API ルート](../delivery/ejectable-units.md) を参照してください。

## 実行時エントリ

1 つのパッケージは最大 3 つの実行時エントリを提供でき、アプリはそれぞれ個別に登録します。

| ランタイム | プラグインの公開パス | 既定エクスポート | アプリの登録ファイル |
| --- | --- | --- | --- |
| Client | `@nocobase/app-plugin-announcements/client` | `defineClientPlugin()` が返すファクトリー | `client/plugins.ts` |
| Server | `@nocobase/app-plugin-announcements/server` | `defineServerPlugin()` が返す宣言オブジェクト | `server/plugins.ts` |
| CLI | `@nocobase/app-plugin-announcements/cli` | `defineCliPlugin()` が返す宣言オブジェクト | `cli/plugins.ts` |

アプリの構成ルート（`defineClientPlugins()`、`defineServerPlugins()`、`defineCliPlugins()`）では、Client ファクトリーを `announcements()` のように呼び出して渡し、Server と CLI は宣言オブジェクトをそのまま渡します。

Client と Server の宣言は通常 `plugin.ts` に記述し、隣の `index.ts` から再エクスポートします。

```ts
export { default } from './plugin.js';
```

CLI の宣言は `cli/index.ts` に直接記述し、別の `cli/plugin.ts` は設けません。

ローカルプラグインが workspace 依存として解決可能になったら、アプリルートからプレビューして登録します。

```bash
pnpm nocobase plugin register @nocobase/app-plugin-announcements --no-install --dry-run --json
pnpm nocobase plugin register @nocobase/app-plugin-announcements --no-install --json
```

`client/plugins.ts`、`server/plugins.ts`、`cli/plugins.ts` の変更を確認し、既存プラグインの登録を保持してください。依存関係のインストールでインポート可能になり、実行時登録で機能が読み込まれます。片方だけでは完結せず、旧来の `nocobase.plugins` マップは実行時検出に使われません。詳細は [プラグイン管理](../../app/capabilities/plugin-management.md) を参照してください。

実際に提供するエントリだけを用意してください。コンポーネント専用パッケージには Client プラグインエントリは不要で、Skill 専用パッケージには実行時エントリ自体が不要です。データベースリソースを提供する場合は Server エントリが必要です。

## 静的な提供宣言

プラグイン宣言モジュールをインポートしただけで副作用が発生してはなりません。モジュールトップレベルでの外部接続、リスナー登録、タイマー起動、React 描画、ジョブ実行は禁止です。アプリの構成ルートが静的にインポートするため、トップレベルの副作用は Provider のライフサイクル外で走ってしまいます。

### Client の提供宣言

`client/plugin.ts` は `defineClientPlugin()` で Client の提供内容をまとめます。

```ts
import {
  defineClientPlugin,
  type AppClientPluginFactory,
} from '@nocobase/app-client/plugins';
import locales from './locales/index.js';
import routes from './routes.js';

const announcements: AppClientPluginFactory = defineClientPlugin({
  packageName: '@nocobase/app-plugin-announcements',
  routes,
  locales,
});

export default announcements;
```

指定できる提供フィールドは `routes`、`locales`、`serviceProviders`、`reactProviders`、型付きファクトリーオプション、およびルートを再宣言せずページコンポーネントだけ差し替える `routeComponentOverrides` です。Client プラグインに `config` フィールドや独立した設定ローダー、コンポーネント登録ローダーはありません。ページコンポーネントと言語辞書は末端の境界で遅延読み込みのまま保ちます。

詳細は [ページ、ルート、メニュー](../client/pages-and-menus.md)、[コンポーネント、スタイル、テーマトークン](../client/components-and-tokens.md)、[React Context と Provider](../client/context-and-providers.md)、[クライアントサービスと多言語対応](../client/services-and-i18n.md) を参照してください。

### Server の提供宣言

`server/plugin.ts` は `defineServerPlugin()` で Server の提供内容をまとめます。

```ts
import path from 'node:path';
import {
  defineServerPlugin,
  type AppServerPlugin,
} from '@nocobase/app-server/plugins';
import serviceProviders from './providers/index.js';
import routes from './routes/index.js';

const announcements: AppServerPlugin = defineServerPlugin({
  packageName: '@nocobase/app-plugin-announcements',
  baseDir: path.resolve(import.meta.dirname, '..'),
  serviceProviders,
  routes,
});

export default announcements;
```

データベースリソースがなくても、すべての Server プラグインに絶対パスの `baseDir` が必要です。`serviceProviders` は集約モジュール（`./providers/index.js`）からインポートして省略記法で渡し、宣言内にコンストラクター配列をインライン記述しないでください。

Server プラグインは `locales` と `database` も宣言できます。

| フィールド | 宣言方法 | 役割 |
| --- | --- | --- |
| `locales` | `server/locales/index.ts` からローダーマップをインポート | 遅延読み込みのサーバー側言語リソースを提供 |
| `database` | `{ migrations: './database/migrations', seeds: './database/seeds' }` | `baseDir` からの相対パスでマイグレーションとシードのディレクトリを宣言 |

リソースパスは `./` で始め、`baseDir` より上位へ遡れません。`path.resolve(import.meta.dirname, '..')` はソースではプラグインルートを、コンパイル後の `dist/server/plugin.js` では `dist/` を指します。コンパイル済みデータベースリソース向けに `.manifest.json` を生成するビルドスクリプトを保持してください。詳細は [データベースリソース、マイグレーション、シード](../server/database-and-migrations.md) を参照してください。

バックグラウンドジョブ実行器は所有する ServiceProvider から登録する必要があり、`server/jobs/` に置いただけでは自動検出されません。詳細は [ルートと HTTP API](../server/routes-and-apis.md)、[ビジネスサービス、ServiceProvider、権限宣言](../server/services-and-permissions.md)、[バックグラウンドジョブとサーバー多言語対応](../server/background-jobs-and-i18n.md) を参照してください。

### CLI の提供宣言

`cli/index.ts` で `defineCliPlugin()` を使ってコマンドを直接宣言します。

```ts
import { defineCliPlugin, type AppCliPlugin } from '@nocobase/app-cli';
import PluginInfo from './info.ts';

const announcements: AppCliPlugin = defineCliPlugin({
  packageName: '@nocobase/app-plugin-announcements',
  commands: { info: PluginInfo },
});

export default announcements;
```

登録すると `pnpm nocobase announcements info` で呼び出せます。業務処理はコマンド実行時に行い、必要な場合のみアプリサービスを起動します。詳細は [CLI 拡張](../delivery/cli-extensions.md) を参照してください。

## プラグインの設定

プラグインは設定の契約を提供し、アプリが具体的な値を決めてランタイムへ接続します。

- 再利用可能な Server 設定では、プラグインの公開エントリから設定ファクトリー（`defineAuthConfig()` など）と型をエクスポートします。アプリは `server/config/<module>.ts` でそれを呼び出し、`server/config/index.ts` の `defaultAppConfigs()` に加えます。`defineServerPlugin()` に独自の `config` フィールドを追加して自動読み込みを期待しないでください。
- Client 設定では、登録単位の安定した選択肢を Client ファクトリーの型付きオプションで受け取り、アプリ全体で共有するブラウザー向け公開設定はアプリの `client/config/` に置きます。シークレットは常に Server 側に保持します。

詳細は [プラグイン設定とシステム設定](../delivery/configuration-and-settings.md) および [設定とシークレット](../../app/engineering/configuration-and-secrets.md) を参照してください。

## 公開エクスポートと境界ルール

### ソース用と公開用のエクスポート対応を揃える

`index.ts` が公開シンボルを決め、`package.json` の `exports` と `publishConfig.exports` が利用側に許可するインポートパスを定義します。

```json
{
  "exports": {
    "./client": { "types": "./client/index.ts", "import": "./client/index.ts" },
    "./server": { "types": "./server/index.ts", "import": "./server/index.ts" },
    "./cli": { "types": "./cli/index.ts", "import": "./cli/index.ts" }
  },
  "publishConfig": {
    "access": "public",
    "exports": {
      "./client": { "types": "./dist/client/index.d.ts", "import": "./dist/client/index.js" },
      "./server": { "types": "./dist/server/index.d.ts", "import": "./dist/server/index.js" },
      "./cli": { "types": "./dist/cli/index.d.ts", "import": "./dist/cli/index.js" }
    }
  }
}
```

すべての公開エクスポートで次の境界ルールを守ります。

- **`exports` と `publishConfig.exports` を対にして維持する。** workspace 開発ではソースエントリが使われ、公開パッケージとアプリ本番ビルドが収集する `dist/vendor/` では `publishConfig.exports` が使われます。ビルド後に対応する `.js` と `.d.ts` が存在することを確認します。
- **ワイルドカードによる深いインポートを許可しない。** ソースファイルの存在は公開契約ではありません。`./*` のように広く開けず、`./server/route-kit` や `./shared` のように必要なサブパスだけを明示します。
- **ブラウザーと Node のランタイムを分離する。** `./client` とそのサブパスはブラウザー互換に保ち、`./server` と `./cli` のみ Node.js API を利用します。両端で共有する型は中立なモジュールに分離し、サーバー依存をブラウザーへ持ち込む混在ルートエントリを避けます。
- **`isolatedDeclarations` の要件を満たす。** 公開ライブラリーではエクスポートする値や関数に明示的な型注釈を付け、公開 `.d.ts` に残る型は利用側で解決可能な契約にします。
- **`nocobase.ejectable` 宣言時のソース公開ルールを守る。** イジェクト対応プラグインでは `files` に `client` と `server` を含め、`publishConfig.exports` の `./client*` で `types` を `dist` に保ちつつ `import` を `.ts` ソースへ向け（`files` から `dist/client/**/*.js` を除外）、Server エントリはコンパイル済みを維持します。`database/` のソースはマイグレーションとシードが `dist/` から解決されるよう常にパッケージに含めません。詳細は [イジェクト可能なページと API ルート](../delivery/ejectable-units.md) と [ビルドと公開](../delivery/build-and-publish.md) を参照してください。
- **機能削除時は関連箇所をまとめて片付ける。** 宣言、両方のエクスポートマップ、不要な依存とスクリプト、テスト、ドキュメントを同時に削除します。

### 依存関係の分類ルール

| インポートの用途 | `package.json` の分類 |
| --- | --- |
| ホストランタイム、共有 Token、React Context、シングルトン、依存プラグイン | `peerDependencies` |
| プラグイン Client での値インポート（動的インポートを含む） | `peerDependencies` |
| 通常の Server、データベース、CLI 実行時依存（共有 peer を除く） | `dependencies` |
| テスト、ビルドツール、コンパイル時に消去される型インポート | `devDependencies` |
| 公開 `.d.ts` 宣言に残る型参照 | 利用側で解決できる `dependencies` または `peerDependencies` |

peer 依存を任意（optional）にするのは利用側が本当に不要な場合のみです。Server 専用デプロイにフロントエンドツールがないという理由だけで Client peer を任意にしないでください。

### サービスを公開する

プロセス内で共有する Server サービス（[ビジネスサービス、ServiceProvider、権限宣言](../server/services-and-permissions.md) の `AnnouncementPreviewService` など）を公開するときは、`server/index.ts` に既定のプラグインエクスポートを残したまま元の `ServiceToken` と契約型を名前付きエクスポートします。

```ts
export { default } from './plugin.js';
export { announcementPreviewToken } from './tokens.js';
export type { AnnouncementPreview, AnnouncementPreviewService } from './tokens.js';
```

利用側は `@nocobase/app-plugin-announcements/server` から Token と型をインポートします。Provider と実装クラスは内部に留められます。Token をエクスポートしてもサービス自体は登録されないため、ホストアプリで Server プラグインを登録する必要があります。Client サービスも独立したコンテナで同じパターンを使います。詳細は [クライアントサービスと多言語対応](../client/services-and-i18n.md) を参照してください。

## プラグイン間連携

### peer 依存を宣言して両方のプラグインを登録する

レポートプラグインが `announcementPreviewToken` を利用する場合、ホストアプリが提供する同一のサービス実体を共有できるよう `peerDependencies` に `@nocobase/app-plugin-announcements` を宣言します。

```json
{
  "peerDependencies": {
    "@nocobase/app-plugin-announcements": "workspace:^"
  }
}
```

モノレポ workspace 内では `workspace:^` を使います（公開時にパッケージツールが具体的なバージョン範囲へ変換します）。独立アプリ内ではインストール済みパッケージから解決された具体的な範囲を保ちます。ホストアプリで互換バージョンのインストールと `server/plugins.ts` への提供プラグイン登録を行う必要があり、npm 依存を追加しただけでは Provider は登録されません。

### 公開サービスを解決する

利用側の `server/services/announcement-preview.ts` では、提供元プラグインの公開エントリから元の Token をインポートして解決します。

```ts
import {
  announcementPreviewToken,
  type AnnouncementPreview,
} from '@nocobase/app-plugin-announcements/server';
import type { ServiceContainer } from '@nocobase/service-provider';

export function previewAnnouncement(
  container: ServiceContainer,
  text: string,
): AnnouncementPreview {
  return container.resolve(announcementPreviewToken).preview(text);
}
```

同じ文字列キーで別の Token を作り直したり、相対パスで別プラグインの内部ファイルへ直接アクセスしたりしないでください。利用側の Provider では `register()` で自身のファクトリーを登録し、依存の解決はそのファクトリー内または後続のライフサイクル（`boot()` など）で行います。パッケージ依存関係は Provider の起動順序を自動決定しません。詳細は [フレームワーク概要とランタイム](../../framework/overview-and-runtime.md) と [サービスコンテナと ServiceProvider](../../framework/service-container.md) を参照してください。

### 公開エントリを検証する

プラグインのテストで公開エントリを直接インポートし、登録時の正常動作と未登録時の明確な失敗の両方を検証したうえで、プラグインとアプリ全体を検証します。

```bash
pnpm --filter @nocobase/app-plugin-announcements typecheck
pnpm --filter @nocobase/app-plugin-announcements test
pnpm --filter @nocobase/app-plugin-announcements build
pnpm nocobase announcements info --json
pnpm build
```

workspace のソースだけでなく、コンパイル済み成果物の公開パス、型宣言、データベース資産やイジェクト対象資産も確認します。検証と公開の詳細は [テストと検証](../delivery/testing-and-verification.md) および [ビルドと公開](../delivery/build-and-publish.md) を参照してください。
