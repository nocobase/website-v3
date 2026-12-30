---
title: プラグインのアセンブリ仕組み
metaDescription: "NocoBase 3 の明示的な 3 ランタイム静的アセンブリモデル、クライアントの 3 層 React Provider とページ上書き、サーバーの設定と /api インプレース置換パイプライン、CLI トピックのトリミングとビルドフック、静的登録、Eject、Skills 同期ツールチェーンを解説します。"
---

NocoBase 3 は**明示的な静的アセンブリ**モデルを採用しており、実行時に `node_modules` やアプリディレクトリを暗黙的に走査しません。アプリケーションのクライアント、サーバー、CLI の 3 つのランタイムはそれぞれ独立した組み立てルートを持ち、ビルド時および起動時にホスト宣言とすべてのプラグイン提供内容を決定的に統合します。

> [!TIP]
> このページは、プラグインが 3 つのランタイムへどのように組み込まれるか、競合や上書きがどのように防御されるか、そして CLI のソースコード自動編成ツールチェーンがどのように動作するかを理解したい開発者向けです。実際にプラグインを記述する場合は [プラグイン構成](../plugins/start/plugin-structure.md) および [プラグインの設定拡張](../plugins/extensions/configuration.md) を、起動と終了のフェーズ順序は [起動ライフサイクル](startup-lifecycle.md) を、5 層設定の読み込みは [設定読み込みの仕組み](configuration-loading.md) を参照してください。

## 明示的な 3 ランタイム静的アセンブリモデル

依存パッケージをインストールしただけではプラグインは有効になりません。プラグインの公開エクスポートを対応するランタイムの組み立てルート配列へ記述して初めて、そのランタイムのアセンブリに参加します。

::figure plugin-assembly-overview | NocoBase 3 の明示的な 3 ランタイム静的アセンブリとツールチェーン循環

### 組み立てルートとパッケージ命名規約

3 つのランタイムはそれぞれ独立した組み立てルートファイル、登録関数、配列エントリの形式を持ちます。

| ランタイム | アプリの組み立てルート | 登録関数 | プラグインのエクスポートサブパス | 配列エントリの形式 |
| --- | --- | --- | --- | --- |
| Client | `client/plugins.ts` | `defineClientPlugins()` | `<package>/client` | 呼び出し形式（例：`users()`） |
| Server | `server/plugins.ts` | `defineServerPlugins()` | `<package>/server` | 値形式（例：`users`） |
| CLI | `cli/plugins.ts` | `defineCliPlugins()` | `<package>/cli` | 値形式（例：`agents`） |

アセンブリとツールチェーンは次の 4 つの統一規約に従います。

- **2 つの接頭辞を共通認識**：スコープ付きの `app-plugin-*` とエンタープライズ版マルチポータルの `app-portal-*` の両パッケージ名を認識し、短縮名およびローカルインポート識別子の導出ルールを共有します。
- **配列順序がそのまま統合順序**：プラグインは組み立てルート配列の先頭から順にマージされます。インポート文と配列項目を削除すれば、そのランタイムでプラグインを無効化できます。
- **必要な入口のみをエクスポートし非推奨を宣言**：プラグインは自身が提供するランタイム入口のみをエクスポートすれば十分です（サーバー専用プラグインは `./client` 不要、Skills 専用パッケージはランタイム入口不要）。`package.json` の `nocobase.deprecatedEntries` に記載された廃止済み入口は、登録ツールが自動的にスキップします。
- **非プラグインパッケージの明示的なラップ**：言語パックや軽量拡張のみを提供する通常パッケージ（`@nocobase/audit` など）も、`defineClientPlugin()` で明示的にラップして組み立てルートへ登録できます。

静的な ES インポートを必須とすることで、**ビルド時に解析可能な境界**（バンドラーが未登録プラグインを成果物へ含めない）、**環境を問わず完全に決定的な起動順序**、そして**モジュール読み込み時の副作用ゼロ**（`define*Plugin()` は凍結された宣言オブジェクトまたはファクトリのみを返し、トップレベルでの DB 接続、タイマー起動、DOM 操作を禁止）の 3 つの利点が得られます。

## クライアントプラグインのアセンブリ

クライアントランタイムでは、`resolveAppRuntime()` が `defineAppRuntime()` のホスト宣言と `client/plugins.ts` のプラグインを統合し、読み取り専用の `AppRuntimeContext` を生成します。

| クライアント提供内容 | 提供元 | 統合と順序のルール |
| --- | --- | --- |
| `config` | アプリ、プラグイン | テンプレート不要のクライアント既定設定セクション。プラグイン間置換は `{ factory, replaces }` を明示宣言し、ホストの `client/config/` の同名セクションが自然に上書き |
| `serviceProviders` | アプリ、プラグイン | アプリのプロバイダーを先頭に配置し、続いてプラグイン登録順に `{ packageName, source, options }` コンテキスト付きで追加 |
| `reactProviders` | アプリ、プラグイン | `root`、`application`、`extension` の 3 層へ分類した後、同一層内で `before` / `after` による安定トポロジカルソートを実施 |
| `routes` | アプリ、プラグイン | メインルート `/`、システム設定 `/settings`、個人設定 `/me` の 3 面を統合 |
| `routeComponentOverrides` | アプリ、プラグイン、Eject | 「プラグイン → アプリ → Eject」の順で連結し、ページコンポーネントのローダーと表示方式のみを置換 |
| `locales` | アプリ、プラグイン | アプリが対応する言語集合を基準とし、プラグインはそれぞれの `packageName` を名前空間として登録 |
| `headerActions` / `userMenuItems` | アプリ、プラグイン | 一意の `name` で統合して `order` 昇順に整列（同値は登録順を保持）し、対応する `Overrides` で非表示または置換を適用 |
| `layoutExtensions` | プラグインのみ | 登録順に一意の `name` でログイン後レイアウトの `provider` とサイドドロワー `aside` を収集 |

### React Provider の 3 層分離と同一層内トポロジカルソート

クライアントの React Provider は外側から内側へ 3 つの固定層に分かれています。**外層の `root`**（アプリ専用。グローバルテーマやエラーバウンダリーなど）、**中層の `application`**（アプリ専用の既定層）、そして**内層の `extension`**（プラグイン専用。常にアプリの基盤コンテキストの内側に配置され、ルート層を奪えない）です。プラグインがアプリ層を指定した場合や、アプリが拡張層を指定した場合は起動時に即座にエラーとなります。

各プロバイダーは完全修飾された一意 ID `<packageName>:<name>` を持ちます。層内の `before` / `after` 制約は同一層内の既存 ID のみを参照でき、安定した Kahn 法のトポロジカルソートで整列されます（制約がない場合は元の登録順で取り出されます）。層をまたぐ参照、存在しないターゲット、循環依存はいずれも即座に起動を中断します。

### 3 面ルートの統合、剪定、上書き検証

`defineAppRoutes()`（アプリルート）、`defineSystemSettingsRoutes()`（既定 `/settings`。アプリ側で `systemSettingsRoutes: false` とすれば無効化可）、`definePersonalSettingsRoutes()`（既定 `/me`。アプリ側で `personalSettingsRoutes: false` とすれば無効化可）は単一のルートツリーへ統合され、認証、認可、遅延読み込みの仕組みを共有します。設定カテゴリーを編成する `defineSettingsCategories()` を呼び出せるのはアプリのみであり、プラグインは新カテゴリーの追加か既存カテゴリーへの所属のみ行えます。

統合後のルートツリーと UI 拡張は次の 3 段階の処理を通過します（下図の左カラムに対応）。

1. **ルート剪定（`excludedRouteIds` と `disabled`）**：パッケージ修飾 ID に一致するノードとそのサブツリーを除外し、空になった非カテゴリーグループを自動削除します（共有設定カテゴリーは維持）。除外項目は除外表へ記録され、「意図的な除外」と「指定ミス」を区別します。
2. **ページコンポーネント上書き（`routeComponentOverrides`）**：上書きソースは「プラグイン → アプリ → Eject」の順で連結され、除外済みの `routeId` は自動スキップされます。同一 `routeId` への重複上書きは禁止され、対象は実在するページでなければなりません（グループや未定義ルートへの指定は不可）。上書きではコンポーネントローダーと任意の `presentation` のみを差し替え、元のパスと権限メタデータは保持されます。
3. **ヘッダー / メニュー上書きとショートカット検証**：`headerActionOverrides` と `userMenuItemOverrides` が未登録の `name` を参照すると即座にエラーとなります。起動時にはヘッダーアクション、アカウントメニュー、サイドバーショートカットが参照するすべての `routeId` も検証され、対象は実在するページである必要があります。アプリが意図的に除外したページを指している場合は検証を通過し、該当ショートカットが自動的に除外されます。

## サーバープラグインのアセンブリ

サーバー側では `resolveAppServerPlugins()`、`resolveAppRuntime()`、`Application` が連携して解析と組み立てを行います。プラグインは `defineServerPlugin()` で `packageName`、絶対パス `baseDir`、および各種提供内容を宣言します。

| サーバー提供内容 | 組み立てタイミング | 主な制約と挙動 |
| --- | --- | --- |
| `config` | `resolveAppRuntime()`（DB 接続前） | テンプレート不要の既定設定セクション。`{ factory, replaces }` で他プラグインの同名セクションを明示置換でき、ホストの `server/config/` が自然に上書き。`config`、`database`、`secrets`、`server`、`snowflake` などの予約ブートストラップセクションの宣言は禁止 |
| `configVariants` | 環境変数読み込み前 | `env` 層の解決より前に設定エンジンへ統合し、動的変種フィールドの環境変数マッピングとマスキング規則を有効化（詳細は [設定読み込みの仕組み](configuration-loading.md)） |
| `requiredConfigSections` | プラグイン定義または Provider の静的プロパティ | 依存する設定セクションを静的宣言し、`config check` がプロバイダーを生成せずに検証できるようにする |
| `serviceProviders` | `Application.addRuntimeContributions()` | まずすべてのプラグインのプロバイダーを登録順に追加し、その後にアプリ自身のプロバイダーを登録 |
| `routes` | `Application.registerRoutes()` | `scope: 'api'`（共通の `/api` ルーター配下）と `scope: 'root'`（ルートルーター `/` 配下）を分離 |
| `locales` | DB と設定ストア接続後 | 起動時は既定言語のみ読み込み、他言語はリクエストに応じて遅延読み込み |
| `database` | データベースタスク解決段階 | 既定接続および名前付き接続のマイグレーションとシードディレクトリを解決 |

> [!NOTE]
> グローバルな HTTP ミドルウェアと API ミドルウェアはアプリ側の機能であり、ホストが `Application` の `addHttpMiddleware()` と `addApiMiddleware()` で登録します。`defineServerPlugin()` のプラグイン宣言フィールドではありません。

### マルチ接続データベースパスと `nocobase-db-manifests`

サーバープラグイン解析では `baseDir` が絶対パスであることを必須とし、すべてのデータベースサブパスが `./` で始まり `..` を含まないことを検証します。プラグインはフラットな既定接続用の `migrations` / `seeds` に加え、`database.connections.<name>` で名前付き接続のタスクを宣言できます（パス省略時は既定で `./database/<name>/{migrations,seeds}` を解決します）。

マイグレーションとシードの履歴は TypeScript ソーステキストの SHA-256 チェックサムで管理されるため、データベースタスクを含むプラグインはビルド後に `nocobase-db-manifests` を実行し、コンパイル済み `migrations` と `seeds` ディレクトリの隣に `.manifest.json`（`sourceChecksum` と `artifactChecksum` を併記）を生成する必要があります。実行時ローダーはインポート前に成果物の完全性を検証し、`sourceChecksum` で履歴テーブルを照合することで、ソース実行とビルド済み実行が同じタスク ID を共有できるようにします。

### `/api` ルートの重複排除とインプレース上書きパイプライン

Hono ルーターは登録順にリクエストを照合するため、同名のルートが後から重複登録されると警告なく無効化されてしまいます。これを防ぐため、`Application.registerRoutes()` は `/api` をマウントする前に完全な重複排除とインプレース上書きパイプラインを実行します。下図では前述のクライアント側防御ラインとサーバー側 `/api` 上書きパイプラインを左右対比で示しています。

::figure plugin-override-pipelines | クライアントおよびサーバーの競合防御と上書きパイプライン

`assertNoDuplicateApiRoutes()` と `planApiRouteOverrides()` は次の 4 つの保証を担保します。

- **パラメーター名正規化による重複検出**：すべての `scope: 'api'` ルート、組み込みの `/swagger` および `/cli` ルート、`boot()` 中に登録された実行時転送ルート `forwardedApiRoutes` を集約し、`/users/:id` と `/users/:userId` を同一パターンへ正規化します（ミドルウェアではなくエンドポイントのみを検査）。競合が見つかると即座に起動を中断します。
- **順序を保つインプレース置換とワイルドカード前方差し込み**：通常ルートを上書きする場合、新しいエンドポイントが**元ルートの位置をそのまま置き換えます**（例えば `/users/:userId` を上書きしても、その前に登録された静的ルート `/users/options` の照合順を乱しません）。対象がワイルドカードルート（`/auth/*` など）で処理される場合は、ワイルドカード直前に上書きエンドポイントを挿入して該当パスのみを引き継ぎます。
- **暗黙の失効を防ぐ厳格な境界**：一致先のない宙ぶらりんの上書き（プラグイン更新でパス名が変更された場合など）、アプリ自身のルートの上書き（アプリソースを直接修正すべき）、実行時転送ルートの上書き、同一エンドポイントへの重複上書き、または上書きルーター内での `use()` やワイルドカード `all()` の使用は、いずれも即座に起動を中断します。
- **マウント順とドキュメント自省の一致**：上書き適用済みの `/api` と `apiNotFoundHandler` を先にマウントし、その後に `root` 級ルートをマウントします（SPA の `/*` が未知の API パスを吸い込むのを防ぐため）。最後に `apiDocs.attach()` を呼び出すことで、`/api/swagger`、`/api/cli/manifest`、`inspectApiRoutes(app)` がすべて実際に有効なルートを参照するようにします。

## CLI アセンブリとビルドフック

コマンドラインプラグインは `defineCliPlugin()` で宣言し、`cli/plugins.ts` で `defineCliPlugins()` により集約します。アセンブリ時には次の 3 種類の制約が適用されます。

- **トピック導出と拡張**：パッケージ名のスコープと `app-plugin-` / `app-portal-` 接頭辞（非プラグインパッケージは末尾の `-cli`）を自動除去してトップレベルトピックを決定します。明示指定した `topic` が導出結果と一致しない場合は即座にエラーとなります。拡張プラグインは `extendsTopic`（`topic` と排他）を宣言して既存プラグインのトピック配下へサブコマンドを追加でき、新しいトップレベル名前空間を消費しません。
- **2 系統のコマンドと開発専用トリミング**：`commands` と `rootCommand` はソースワークスペースとビルド成果物 `dist/cli/index.js` の両方で利用できます。一方、`devCommands` と `devRootCommand`（`rootCommand` と排他）はソースワークスペースのみに残され、アプリのビルド時に `dist/` から自動的に除外されます。コマンドクラスはバージョン違いによる `instanceof` 不一致を避けるためダックタイピングで検証され、コロン区切りの階層サブコマンドにも対応します。
- **ビルドおよび開発パイプラインフック**：

| パイプライン | フィールド | 利用可能ステージ | 発火セマンティクス |
| --- | --- | --- | --- |
| `pnpm build` | `buildHooks` | `beforeBuild`、`afterClientBuild`、`afterServerBuild`、`afterBuild` | 成果物の準備ポイントごとに発火。`beforeBuild` は `dist` クリア**後**に実行されるため、フックから直接 `dist` へ書き出し可能 |
| `pnpm dev` | `devHooks` | `beforeDev` | 開発モードではフロントエンドとサーバーの常駐プロセスを並列起動するため、起動前ステージのみ存在 |

各フックは `command: string[]` 配列で宣言しシェルを介さず直接子プロセスを起動するため、空白文字のエスケープやクロスプラットフォーム差異を回避できます。なお `&&`、パイプ、インライン環境変数プレフィックスは意図的に非対応としています。

## ソースコード編成ツールチェーン：登録、Eject、Skills 同期

明示的な組み立てルートを中心に、CLI は手書きコードを壊さずにプラグイン登録、ソースコード引き継ぎ、AI 支援ガイドの同期を自動化する 3 つの仕組みを備えています。

- **`plugin register` / `unregister` による AST ベースの局所テキスト編集**：コマンドは `plan/apply` の 2 段階設計（`--dry-run` プレビューと失敗時のスナップショットロールバックに対応）を採用し、AST のバイトオフセットを使って `client/plugins.ts`、`server/plugins.ts`、`cli/plugins.ts` の該当箇所のみを局所編集します。手書きのコメント、空行、既存順序をそのまま保持しつつ、`exports` と `nocobase.deprecatedEntries` を照合して無効なインポートの書き出しを防ぎます。設定セクションは `defineServerPlugin({ config })` / `defineClientPlugin({ config })` によるテンプレート不要の直接登録を優先し、旧式の `nocobase.appConfig` を宣言するプラグインについては登録時に `server/config/` へ自動コピーおよび接続し、解除時にカスタマイズ済み、参照中、共有中のいずれかに該当するファイルは誤削除を防ぐため自動保持します。
- **`plugin eject` によるソース引き継ぎと全体再生成**：プラグインが宣言した引き継ぎ可能ユニットを `client/overrides/<package>/...` または `server/overrides/<package>/...` へコピーし（アプリ側で手書きする非プラグインルートの上書きは予約ディレクトリ `server/overrides/_app/` へ配置）、先頭行へバージョンと SHA-256 の追跡ヘッダーを自動付与します。

  ```ts
  // Ejected from @nocobase/app-plugin-users@1.0.0: client/pages/users/users.tsx (sha256:a1b2c3d4e5f6) units: users
  ```

  `client/overrides/index.ts` と `server/overrides/index.ts` は部分パッチせず、常にディスク上のコピーから全体を再生成して `routeComponentOverrides` / `apiRouteOverrides` へ接続します。プラグイン更新後は `pnpm nocobase plugin eject --status` で上流側の変更を検出できます（詳細は [ソースコードカスタマイズ](../plugins/delivery/source-customization.md)）。
- **`skills sync` によるスキル同期とミラーリング**：アプリの直接依存関係および 3 ランタイムの登録済みプラグインから `skills/nocobase-*` ディレクトリを読み取り、`.agents/skills/` へ同期して `.agents/.skills-sync.json` に所有権を記録します（`.agents/rules/` やアプリ固有ファイルには一切触れません）。同時に `.claude/skills/` へ相対シンボリックリンクを作成し、異なる AI コーディングエージェントが同一の最新ガイドを参照できるようにします。

## 関連ドキュメント

- フェーズバリアと 3 ランタイムの起動順序：[起動ライフサイクル](startup-lifecycle.md)
- コンテナ状態機械とパッケージ間のトークン統一：[依存性注入コンテナ](dependency-injection.md)
- 5 層設定マージ、テンプレート不要のプラグイン設定と変種：[設定読み込みの仕組み](configuration-loading.md)
- プラグイン設定宣言、プラグイン間置換、マイグレーション：[プラグイン開発 › 設定拡張](../plugins/extensions/configuration.md)
- プラグインパッケージのディレクトリ構成、エクスポート面、メタデータ規約：[プラグイン構成](../plugins/start/plugin-structure.md)
- `plugin eject` を使ったプラグインページとサーバー API の引き継ぎ：[ソースコードカスタマイズ](../plugins/delivery/source-customization.md)
- コアパッケージ一覧と組み込みプラグイン概要：[コアパッケージとプラグイン一覧](../reference/packages-and-plugins.md)
