---
title: プラグインのアセンブリ仕組み
metaDescription: NocoBase 3 の明示的な 3 ランタイム組み立てモデル、クライアントの React Provider 3 層整列とルート上書きパイプライン、サーバーのプラグイン解決と API ルート重複検査および上書き、CLI コマンドとビルドフックの組み立て、静的登録と eject 接収、Skills 同期ツールチェーンを解説します。
---

NocoBase 3 は、実行時に `node_modules` やディレクトリを暗黙的に走査するのではなく、**明示的な静的アセンブリ**モデルを採用しています。クライアント、サーバー、CLI の 3 つのランタイムはそれぞれ独立した組み立てルートを持ち、ビルド時および起動時にアプリ本体と登録済みプラグインの提供内容を決定的に統合します。

このページでは、プラグインが各ランタイムへ組み込まれる流れ、ルート競合と上書きの解決規則、そして CLI の登録ツールチェーンの動作を解説します。全体の起動順序は[起動ライフサイクル](startup-lifecycle.md)を、プラグインパッケージのディレクトリ構成とマニフェスト規約は[プラグイン構造](../plugins/start/plugin-structure.md)を参照してください。

## 明示的な 3 ランタイム組み立てモデル

アプリとプラグインは、パッケージの公開サブパスエクスポートと明示的な登録配列によって接続されます。パッケージをインストールしただけでは有効にならず、対応するランタイムの組み立てルート配列へ記述して初めてアセンブリに参加します。

### 組み立てルートとパッケージ命名規約

3 つのランタイムが使用する組み立てルート、登録ヘルパー、要素形式は `@nocobase/app-server/plugins/source-entries` に集約されています。

| ランタイム | アプリの組み立てルート | 登録ヘルパー | プラグインのエクスポート | 配列の要素形式 |
| --- | --- | --- | --- | --- |
| Client | `client/plugins.ts` | `defineClientPlugins()` | `<package>/client` | ファクトリー呼び出し（例：`users()`） |
| Server | `server/plugins.ts` | `defineServerPlugins()` | `<package>/server` | 値参照（例：`users`） |
| CLI | `cli/plugins.ts` | `defineCliPlugins()` | `<package>/cli` | 値参照（例：`agents`） |

アセンブリとツールチェーンは次の命名規約を共有します。

- **プラグインとポータルの共通規約**：`@nocobase/app-cli` の `isPluginPackageName()` は、`app-plugin-*` と Enterprise 版マルチポータルの `app-portal-*` の両方のスコープ付きパッケージ名（`^@[a-z0-9][a-z0-9-]*\/app-(?:plugin|portal)-[a-z0-9]+(?:-[a-z0-9]+)*$`）を受け入れます。`pluginShortName()` やローカル識別子生成関数 `localNameFor()` も両者を統一的に扱います。
- **配列順序がそのまま統合順序**：プラグインは配列に並ぶ順序で統合されます。配列要素とインポート文を削除すれば、そのランタイムでプラグインは無効になります。
- **必要な入口のみをエクスポート**：プラグインは自身が提供するランタイム入口だけをエクスポートします（サーバー専用プラグインは `./client` を持たず、Skills 専用パッケージはランタイム入口を持ちません）。`package.json` の `nocobase.deprecatedEntries` に非推奨入口を記載しておけば、登録ツールは自動的にスキップします。
- **非プラグインパッケージの明示的ラップ**：ロケールのみを提供する通常パッケージ（例：`@nocobase/audit`）も、`defineClientPlugin()` で明示的に包んで `client/plugins.ts` へ登録できます。

### 静的インポートと宣言の境界

組み立てルートで動的走査ではなく静的 ES インポートを必須としている理由は 3 つあります。

1. **ビルド時の解析可能性**：Vite、TypeScript、バンドラーがクライアントとサーバーの依存グラフを正確に追跡でき、未登録プラグインがビルド成果物へ混入しません。
2. **決定的な起動順序**：ファイルシステムの列挙順に左右されず、どの環境でも同じソースやビルド成果物が同一順序で組み立てられます。
3. **インポート時の副作用排除**：`defineClientPlugin()`、`defineServerPlugin()`、`defineCliPlugin()` は凍結された宣言とファクトリーを返すだけです。モジュールのトップレベルで DB 接続、バックグラウンド処理、DOM アクセスを行ってはいけません。

## クライアントプラグインの組み立て

ブラウザー側では、`@nocobase/app-client/runtime` の `resolveAppRuntime()` がアプリの `defineAppRuntime()` 宣言と `client/plugins.ts` の全プラグインを統合し、読み取り専用の `AppRuntimeContext` を生成します。

```text
defineAppRuntime() + client/plugins.ts
  → createAppConfig()                        実行時設定と HTML 注入の公開設定を解決
  → resolveAppClientContributions()          ルートツリー統合、除外剪定、React Provider 整列
  → createI18nRuntime()                      アプリとプラグインのロケール収集（対応言語はアプリ基準）
  → applyClientRouteComponentOverrides()     優先順位に従ってページコンポーネントローダーを置換
  → resolveHeaderActions() / UserMenuItems() ヘッダー操作とアカウントメニュー統合、routeId 検証
  → resolveLayoutExtensions()                ログイン後レイアウトの Provider とサイドパネル収集
  → AppRuntimeContext                        ClientApplication の起動と描画へ渡す
```

各提供内容の統合ルールは次のとおりです。

| 提供内容 | 提供元 | 統合と順序のルール |
| --- | --- | --- |
| `serviceProviders` | アプリ、プラグイン | アプリ側を先頭に置き、続いてプラグイン登録順に追加（各項目に `{ packageName, source, options }` を付与） |
| `reactProviders` | アプリ、プラグイン | `root`、`application`、`extension` の 3 層へ分類後、層内で `before` / `after` によるトポロジカルソートを実施 |
| `routes` | アプリ、プラグイン | アプリルート、`/settings`、`/me` の 3 面を単一のルートツリーへ統合 |
| `locales` | アプリ、プラグイン | 対応言語集合はアプリのロケールが決定し、プラグインは自身の `packageName` 名前空間へ登録 |
| `headerActions` | アプリ、プラグイン | 一意の `name` で統合し `order` 昇順（同値は登録順）に並べてから `headerActionOverrides` を適用 |
| `userMenuItems` | アプリ、プラグイン | 一意の `name` で統合し `order` 昇順に整列（独立 `overlay` コンポーネント対応）、`userMenuItemOverrides` を適用 |
| `layoutExtensions` | プラグインのみ | 登録順に一意の `name` で `provider`（ログイン後レイアウトを包む）と `aside`（`AppLayoutProviders` と `AppAsideOutlet` で描画）を収集 |

### React Provider の 3 層モデルと層内トポロジカルソート

クライアントの React Provider は、`normalizeReactProviderLayer()` と `sortReactProviders()` によって外側から内側へ 3 つの固定階層に整列されます。

```text
外側  root         アプリ専用（グローバルテーマ、エラーバウンダリーなどのルートコンテキスト）
  ↓
中間  application  アプリ専用（アプリ Provider の既定層）
  ↓
内側  extension    プラグイン専用（プラグイン Provider の既定層）
```

整列には次の厳格な制約が適用されます。

- **層所有権の強制**：プラグインが `root` や `application` を指定した場合、またアプリが `extension` を指定した場合は即座にエラーとなります。これによりプラグインのコンテキストが常にアプリの基盤コンテキストの内側に配置されます。
- **パッケージ修飾 ID**：各 Provider は `<packageName>:<name>` の ID を持ち、重複名は解決時に拒否されます。
- **同一層内の `before` / `after` 制約**：`before` と `after` 配列には完全な `<packageName>:<name>` ID を指定し、**同一層内**の Provider のみを参照できます。層をまたぐ参照、重複指定、存在しない対象はいずれもエラーになります。
- **安定トポロジカルソートと循環検出**：`sortReactProviderLayer()` は各層内で Kahn 法によるトポロジカルソートを実行し、入次数 0 の候補は元の登録インデックス昇順で取り出すため、制約のない部分の順序が安定します。循環依存が存在する場合は循環経路を明示したエラーを投げます。

### ルートツリーの統合、UI 上書き、ショートカット検証

`resolveAppClientContributions()` は 3 つのルート宣言ヘルパーを単一のルートツリーへ統合し、認証、認可、パンくず、遅延読み込みを共通化します。

- **`defineAppRoutes()`**：アプリ本体のページ面。アプリのルートパス直下にマウントされます。
- **`defineSystemSettingsRoutes()`**：システム設定面。既定で `/settings`（`SYSTEM_SETTINGS_ROUTE_PATH`）配下にマウントされ、`systemSettingsRoutes: false` で無効化できます。`account`、`ai`、`messages`、`automation`、`data`、`application`、`system`、`other` の 8 つの組み込みカテゴリー（`SYSTEM_SETTINGS_CATEGORIES`）を持ちます。
- **`definePersonalSettingsRoutes()`**：個人設定面。既定で `/me`（`PERSONAL_SETTINGS_ROUTE_PATH`）配下にマウントされ、`personalSettingsRoutes: false` で無効化できます。`account` と `integrations` の組み込みカテゴリー（`PERSONAL_SETTINGS_CATEGORIES`）を持ちます。
- **設定カテゴリーの編成権**：`defineSettingsCategories()` を使って設定カテゴリーを再編成できるのはアプリのみです。プラグインは独自カテゴリーを追加するか、既存カテゴリーへページを所属させます。

組み立て後のルートツリーと UI スロットは次の 3 段階を通過します。

1. **除外と無効化（`excludedRouteIds` と `disabled`）**：URL パスを占有する前に、`excludeRoutes()` がパッケージ修飾 ID に一致するノードとその子孫、および空になった非カテゴリーグループを剪定します（共有設定カテゴリーは残ります）。除外または無効化されたエントリは `excludedRoutes` に `'page'` または `'group'` として記録され、意図的な除外と指定ミスを区別できるようにします。
2. **ルートコンポーネント上書き（`applyClientRouteComponentOverrides()`）**：上書き定義は**プラグインの `routeComponentOverrides` → アプリの `routeComponentOverrides` → `sourceExtensions` のルート上書き**の順で連結され、除外済み `routeId` は自動的にスキップされます。同一 `routeId` への重複上書き、存在しないルートやグループ（`componentLoader` を持たないノード）への指定はエラーになります。パス、認証、権限メタデータを維持したままコンポーネントローダーと任意の `presentation`（`'inherit'` 指定可）のみを差し替えます。
3. **スロット上書きとショートカット検証**：
   - アプリは `headerActionOverrides` と `userMenuItemOverrides` により `name` 指定で非表示（`hidden: true`）や `component`、`order`、`badge`、`overlay` の置換を行えます。未登録の `name` を指定するとエラーになります。
   - `assertShortcutTargets()` は、`headerActions`、`userMenuItems`、およびルートサイドバーの `primaryAction` と `footerItems` が指定する `routeId` を起動時に検証します。対象は必ず実在するページである必要があり、グループ指定や未定義 ID は起動失敗となります。アプリが意図的に除外したページを指す場合は検証を通過し、最終的な表示リストから自動除外されます。サイドバーリンクでは表示タイトル（`link.title`、対象ページの `navigation.title`、または `breadcrumb.title`）の有無も検証されます。

## サーバープラグインの組み立て

サーバー側では、`@nocobase/app-server/plugins` の `resolveAppServerPlugins()`、`@nocobase/app-server/runtime` の `resolveAppRuntime()`、および `Application` が連携して組み立てを行います。

### サーバー提供内容の解決とデータベースタスクマニフェスト

サーバープラグインは `defineServerPlugin()` で `packageName`、絶対パス `baseDir`、各種提供内容を宣言します。

| サーバー提供内容 | 解決タイミングと場所 | 動作と制約 |
| --- | --- | --- |
| `configVariants` | `resolveAppRuntime()` 内の `registerPluginConfigVariants()` | `loadSectionEnvironment()` による環境変数読み込み**より前**に設定エンジンへ統合され、動的変種の環境変数やマスキング規則を有効化（詳細は[設定読み込みの仕組み](configuration-loading.md)） |
| `requiredConfigSections` | プラグイン定義または Provider クラスの静的プロパティ | Provider を生成せずに静的検査できる必須設定セクション（`config check` などで検証） |
| `serviceProviders` | `Application.addRuntimeContributions()` | プラグインの `serviceProviders` を登録順に登録し、その後にアプリ自身の `serviceProviders` を登録 |
| `routes` | `Application.registerRoutes()` | `scope: 'api'`（共通 `/api` ルーター配下）と `scope: 'root'`（ルート `/` 配下）に分離 |
| `httpMiddleware` / `apiMiddleware` | `Application.addHttpMiddleware()` / `addApiMiddleware()` | `httpMiddleware` はルート Hono ルーターへ登録、`apiMiddleware` は `/api` の `requestIdMiddleware` と `noSniffMiddleware` の後、`installApiLimits` とハンドラーの前に登録 |
| `locales` | `Application.addLocaleNamespace()` | DB 起動と設定ストア接続後に登録。起動時は既定言語のみ読み込み、他言語はリクエスト時に遅延読み込み |
| `database` | `resolveAppServerPlugins()` と `createAppDatabaseTaskContributions()` | 既定接続および名前付き接続のマイグレーションとシードディレクトリを解決 |

データベースタスクの組み立てには 2 つの重要な仕組みがあります。

- **既定接続と名前付き接続の解決**：`resolveAppServerPlugins()` は `baseDir` が絶対パスであることを検証し、上位ディレクトリをたどって一致する `package.json` を特定します。すべてのデータベース相対パスは `./` で始まり `..` を含まないことが必須です。既定接続用のフラットな `migrations` / `seeds` に加え、`database.connections.<name>` による名前付き接続（パス省略時は `./database/<name>/migrations` と `./database/<name>/seeds` を既定使用）も解決できます。
- **`nocobase-db-manifests` によるタスク整合性**：TypeScript のマイグレーションとシード履歴はソーステキストの SHA-256 チェックサムで管理されます。データベースタスクを持つプラグインはビルド後に `nocobase-db-manifests` を実行し、コンパイル済みタスクにマーカーを付与して各 `migrations` と `seeds` ディレクトリ隣に `.manifest.json`（`sourceChecksum` と `artifactChecksum` を記録）を出力する必要があります。ローダーはインポート前に成果物を検証し、`sourceChecksum` で履歴を照合するため、ソース実行とコンパイル済み実行で同一のタスク ID を共有できます。

旧式の `queue.jobs` 自動検出フィールドは非推奨となり無視されます（起動時に一度だけ警告を出力）。キューのハンドラーは Provider の `boot()` 内で `queueServiceToken` 経由で明示登録してください。

### API ルートの重複検査とインプレース上書きパイプライン

Hono は登録順にルートを照合するため、同一メソッドとパスの重複登録があると後続のルートは警告なく死蔵されます。これを防ぐため、`Application.registerRoutes()` は `/api` を公開する前に重複検査とインプレース上書きパイプラインを実行します。

```text
1. api 用 Hono ルーター生成（requestId、noSniff、apiMiddleware、installApiLimits、api.onError）
2. scope: 'api' と scope: 'root' の各ルートおよび apiRouteOverrides のルーターを構築
3. フレームワーク内蔵 API ルーターを追加（apiDocsToken があれば /swagger、cliToken があれば /cli と /api/cli/manifest）
4. boot() 中に apiDocsToken へ登録された実行時転送ルート forwardedApiRoutes を収集（例：Multi-portal の /api/portals/*）
5. assertNoDuplicateApiRoutes([...apiRouters, ...forwardedRouters])
     └─ パラメーター名を正規化（/users/:id と /users/:userId は同一扱い）、ミドルウェアを除外して競合時に起動を停止
6. planApiRouteOverrides({ routers: apiRouters, forwarded: forwardedRouters, overrides: overrideRouters })
     └─ 上書きルーターの形式と対象を検証し、インプレース配置計画を作成
7. overrides.mount(api) → apiNotFoundHandler → ルートへ /api マウント → root ルートマウント → apiDocs 接続
```

`planApiRouteOverrides()` は次の挙動を厳格に保証します。

- **元の位置でのインプレース置換**：同一メソッドと正規化パターンを持つ既存ルートを上書きする場合、元ルートのエントリを省き、その正確な位置へ上書き側のエントリをマウントします。そのため `/users/options` の後に `/users/:userId` が登録されている場合でも、後者の上書きが前者の静的ルート照合順を崩しません。
- **キャッチオールルートの前方差し込み**：完全一致するルートがなく `/auth/*` のようなキャッチオールルートが処理するパスを上書きする場合、そのキャッチオールの直前に上書きルートを挿入して該当パスだけを接収します。
- **上書きルーターの厳格な形状制約**：上書きルーターには具体的な HTTP メソッドのエンドポイントとそのインラインミドルウェアのみを記述でき、`use()`、ワイルドカード `all()`、別パスのミドルウェアは拒否されます。
- **安全なフェイルファスト検証**：一致先が存在しない上書き（プラグイン更新でルートが削除または改名された場合など）、アプリ自身のルート（`own: true`）への上書き、プラグインの実行時ディスパッチャー配下のルート（`mounted: false`）への上書き、同一エンドポイントへの二重上書きはいずれも起動失敗となります。
- **ドキュメントと検査の一貫性**：上書きは `apiDocs.attach()` より前に `api` ルーターへ反映されるため、Swagger（`/api/swagger`）、`/api/cli/manifest`、`inspectApiRoutes(app)` のすべてが上書き後の実ルートをそのまま報告します。また `/api` は `root` ルーターより先にマウントされるため、SPA の `/*` フォールバックが未知の API パスへ HTML を返すこともありません。

## CLI プラグインの組み立て

CLI ランタイムは `@nocobase/app-cli` が管理し、`defineCliPlugin()` で宣言したプラグインをアプリの `cli/plugins.ts` 内で `defineCliPlugins()` にまとめて登録します。

### トピック導出、コマンド、ビルド時トリミング

`defineCliPlugin()` はトピックの所有権とコマンド構造を組み立て時に検証します。

- **トップレベルトピックの自動導出**：`pluginTopicFor()` がパッケージ名からスコープと `app-plugin-` または `app-portal-` 接頭辞（非プラグインパッケージの場合は末尾の `-cli` 接尾辞）を取り除いてトピックを決定します。例えば `@nocobase/app-plugin-scheduler` は `scheduler`、`@nocobase/audit-cli` は `audit` となります。導出結果と異なる `topic` を明示するとエラーになります。
- **既存トピックの拡張（`extendsTopic`）**：コンパニオンや商用拡張プラグイン（例：`@nocobase/app-plugin-approvals-pro`）は `extendsTopic: 'approvals'` を指定することで、新しいトップレベル名を占有せず既存トピック配下へサブコマンドを追加できます。`extendsTopic` と `topic` は併用できません。
- **実行時コマンドと開発専用コマンドの分離**：
  - `commands`：ソース環境とビルド済み `dist/cli/index.js` の両方で利用できるコマンド。
  - `devCommands`：ソース環境専用のコマンド（コード生成、静的検証、コンパイル補助など）。ビルド時に `dist/` から自動的に除外されます。
  - `rootCommand` / `devRootCommand`（排他）：`nocobase <topic>` を直接実行したときに動くルートコマンド。`devRootCommand` もビルド時に除外されます。
- **ダックタイピング検証とネストトピック**：コマンドクラスは `instanceof` ではなく静的 `run` メソッドの有無で検証されるため、別コピーの `@oclif/core` でコンパイルされたプラグインも読み込めます。階層サブコマンドはコロン区切り（`'artifact:build'` は `nocobase <topic> artifact build`）で宣言し、`topics` に記述した説明は配下に実在するコマンドがあることを検証します。

### ビルドおよび開発パイプラインフック

CLI プラグインはアプリのビルドおよび開発パイプラインにもフックコマンドを差し込めます。

| パイプライン | フィールド | ステージ | 実行タイミング |
| --- | --- | --- | --- |
| `pnpm build` | `buildHooks` | `beforeBuild`、`afterClientBuild`、`afterServerBuild`、`afterBuild` | 成果物の準備段階に応じて実行。`beforeBuild` は `dist` のクリア**後**に走るため、`dist` への安全な書き出しが可能 |
| `pnpm dev` | `devHooks` | `beforeDev` | `pnpm dev` は常駐のクライアントとサーバーを並列起動して終了しないため、起動前ステージのみ存在 |

各 `AppCliHook` は `command: string[]` 配列と任意の `label` で定義します。シェルを介さず直接プロセスを起動するため、空白を含む引数でもプラットフォーム間で挙動が一致します。`&&` やパイプ、環境変数プレフィックスなどのシェル構文は意図的に非対応であり、複数手順が必要な場合はフックを分割するか専用コマンドとして実装します。

## 静的登録、Eject 接収、Skills 同期ツールチェーン

組み立てルートが明示的なソースファイルであるため、`@nocobase/app-cli` は手書きコードを壊さずにプラグイン登録、ソース接収、AI エージェント向け Skills 同期を自動化するツールチェーンを備えています。

### 最小テキストスプライスと設定セクションの自動配線

`pnpm nocobase plugin register`、`unregister`、`remove`、`inspect` は計画（plan）と適用（apply）を分離しており、`--dry-run` で正確な変更内容を事前確認できるほか、失敗時のロールバックにも対応します。

- **AST 位置に基づく最小テキストスプライス**：`@nocobase/app-server/plugins/source-entries` が `@babel/parser` で `client/plugins.ts`、`server/plugins.ts`、`cli/plugins.ts` の正確なバイトオフセットを解析し、対象のインポート文と配列要素だけを局所的に差し替えます（アプリ側に Prettier が入っていればアプリの Prettier 設定で整形）。開発者が書いたコメントや無関係な配列順序はバイト単位で保持されます。
- **エクスポート面に応じた安全な登録**：書き込み前にプラグインの `package.json` の `exports`（`./client`、`./server`、`./cli`）と `nocobase.deprecatedEntries` を確認し、存在しない入口や非推奨入口をスキップすることで解決不能なインポートの混入を防ぎます。
- **`nocobase.appConfig` の自動配線**：プラグインが `package.json` の `nocobase.appConfig`（`namespace`、`configFile`、任意の `replaces`）を宣言している場合、`planConfigRegistration()` が設定テンプレートを `server/config/<configFile>` へ配置し `server/config/index.ts` へ自動登録します。登録解除時の `planConfigUnregistration()` は、アプリ側で改変済み（`customized`）、他ファイルから参照中（`referenced`）、別プラグインと共有中（`shared`）の設定ファイルを保護し、自動削除を停止します。

### ソースの Eject 接収と Skills 同期

プラグインのページや API ルートをソースコードレベルでカスタマイズする場面では、CLI が上書きファイルと Skills を一貫して管理します。

- **Eject コピーとバージョンハッシュヘッダー**：`pnpm nocobase plugin eject` は宣言済みの接収可能ユニットを `client/overrides/<package>/...` または `server/overrides/<package>/...` へコピーします（Eject 対象外ルートに対するアプリ手書きの上書きは予約ディレクトリ `server/overrides/_app/` に配置します）。各コピーの先頭行には次の追跡ヘッダーが付与されます。

  ```ts
  // Ejected from @nocobase/app-plugin-users@1.0.0: client/pages/users/users.tsx (sha256:a1b2c3d4e5f6) units: users
  ```

- **登録モジュールの全体再生成**：`client/overrides/index.ts` と `server/overrides/index.ts` は差分パッチではなく、ディスク上のコピー群から毎回全体を再生成し、`client/runtime.ts` の `routeComponentOverrides` および `server/runtime.ts` の `apiRouteOverrides` へ接続されます。プラグイン更新後は `pnpm nocobase plugin eject --status` で記録済み SHA-256 ハッシュと最新版を比較できます。手順の詳細は[ソースのカスタマイズと Eject](../plugins/delivery/source-customization.md)を参照してください。
- **Skills 同期とシンボリックリンクミラー**：`pnpm nocobase skills sync` は直接依存関係と 3 つの組み立てルートから登録済みパッケージを読み取り、各パッケージの `skills/` 配下にある `nocobase-` 接頭辞のディレクトリを `.agents/skills/` へ同期し、所有権を `.agents/.skills-sync.json` に記録します（`.agents/rules/` やアプリ独自の非同期ドキュメントには一切触れません）。同時に `.claude/skills/` へ相対シンボリックリンクを作成し、各コーディングエージェントが単一の最新スキルを参照できるようにします。

## 関連ドキュメント

- クライアント、サーバー、CLI の起動順序とライフサイクルフック：[起動ライフサイクル](startup-lifecycle.md)
- 設定レイヤー、プラグインの `configVariants`、起動時検証：[設定読み込みの仕組み](configuration-loading.md)
- プラグインのディレクトリ構成、エクスポート、マニフェスト規約：[プラグイン構造](../plugins/start/plugin-structure.md)
- `plugin eject` によるページと API ルートの接収手順：[ソースのカスタマイズと Eject](../plugins/delivery/source-customization.md)
- コアパッケージと組み込みプラグインの一覧：[パッケージとプラグイン一覧](../reference/packages-and-plugins.md)
