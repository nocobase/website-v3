---
title: 起動ライフサイクル
metaDescription: NocoBase 3 のサーバー、クライアント、CLI における起動順序、フェーズバリア、ルート組み立て、失敗時ロールバック、およびグレースフルシャットダウンの仕組みを解説します。
---

NocoBase 3 はアプリケーションを実行環境ごとにサーバー、クライアント、CLI の 3 つのランタイムへ分離し、統一されたフェーズバリアによってサービス登録、非同期初期化、バックグラウンド処理の開始、逆順解放を制御します。このページでは、実装ソースコードに基づいて 3 ランタイムの起動シーケンス、失敗時ロールバック、スコープ破棄、およびホスト境界を解説します。

## 3 つのランタイムの概要

各ランタイムはプロセスやブラウザーの境界を明確に保ちながら、共通のサービスコンテナとライフサイクル規約を採用しています。

| ランタイム | コアパッケージと入口クラス | 実行環境 | 起動方式と責務 |
| --- | --- | --- | --- |
| サーバー | `@nocobase/app-server`（`Application`） | Node.js プロセス | 設定検証、ストレージロック取得、DB 優先起動、設定ストア接続、ルート登録、バックグラウンド処理開始を実行 |
| クライアント | `@nocobase/app-client`（`ClientApplication`） | ブラウザー画面 | HTML 注入設定とクライアント拡張を解決し、ブラウザー側サービス起動と描画設定の凍結を経て React ルートをマウント |
| CLI | `@nocobase/app-cli`（`AppCommand`） | 端末コマンドプロセス | アプリルートを検出してコマンドツリーを組み立て、`withApp()` が明示的に呼ばれた場合のみサーバー `Application` を遅延生成 |

サーバーとクライアントはいずれも `@nocobase/service-provider` の `ServiceContainer` と `ServiceProviderRegistry` を基盤としますが、プロセスおよびブラウザー境界は厳密に分離されています。両端はそれぞれ独立したコンテナ、インスタンス、ライフサイクルを持ち、型やトークン定義を共有してもネットワーク越しにメモリオブジェクトを共有することはありません。

関連するフレームワーク基盤の詳細は、[依存性注入コンテナ](dependency-injection.md)、[プラグイン組み立ての仕組み](plugin-assembly.md)、[設定読み込みの仕組み](configuration-loading.md)、および [App Host ホスティングアーキテクチャ](app-host.md)を参照してください。

## サーバー起動とフェーズ順序

サーバーランタイムは「ランタイム組み立て」「アプリ内部起動」「ネットワークポート待ち受け」を 3 層に分離しており、同一の `Application` を単体プロセス、組み込みホスト、CLI コマンド、ポートレスなテストのいずれでも動作させられます。

### ランタイム組み立てと組み込みプロバイダー

サーバーアプリケーションは次のパイプラインで起動へ進みます。

```text
server/runtime.ts (defineAppRuntime)
  → resolveAppRuntime(appRuntime, scope)
  → createAppFromRuntime(runtime) / createApp(runtime)
  → startApplicationInScope(scope, app)
  → app.start()
```

1. `server/runtime.ts` が `defineAppRuntime()` で設定ファクトリ、既定設定、サーバープラグイン、アプリ側 `ServiceProvider`、ルート、`apiRouteOverrides`、およびロケールを宣言します。
2. `resolveAppRuntime()` がパス、環境変数、デプロイ設定ファイル、プラグイン一覧、設定セクション規約を解決して `AppRuntimeContext` を構築します。
3. `createAppFromRuntime()` が `Application` を生成します（`config`、`mode`、`nodeEnv`、`strictStartup`、`paths`、`configurationFile`、`runtimeLogging`、`managedConfig`、`consoleLogStream` を引き継ぎ、ホストの `scope.restartOrchestrator` が存在する場合は `restartOrchestratorToken` をコンテナへバインドします）。その後アプリ側の `createApp(runtime)` がフレームワークプロバイダー、HTTP ミドルウェア、組み込みルート、および `app.addRuntimeContributions(runtime)` を登録します。
4. `startApplicationInScope(scope, app)` が `app.shutdown()`（`onceAsync` で重複排除）をホストの `scope` へディスポーザー登録してから `await app.start()` を呼び出します。

アプリコードがプロバイダーを追加するより先に、`Application` コンストラクタは次の組み込みプロバイダーを `ServiceProviderRegistry` へ自動登録します。

| 組み込みプロバイダー | 登録条件 | 責務 |
| --- | --- | --- |
| `MailSenderFactoryProvider` | 常に登録 | メール送信ファクトリサービスを登録 |
| `ConfigStoreProvider` | 常に登録 | 実行時設定ストアのレジストリとアクティブストア解決を管理 |
| `ConfigNotifierProvider` | 常に登録 | インスタンス間の設定変更通知アダプターを管理 |
| `ConfigCapabilityProvider` | 常に登録 | `app.config` へエラー変換と再起動調整の機能を付与 |
| `RouterProvider` | 常に登録 | ルート Hono ルーター（`routerToken`）をコンテナへ登録 |
| `RealtimeProvider` | 既定 WebSocket 利用時のみ登録 | コンストラクタ引数にカスタム `websocket` ファクトリが渡されていない場合に既定のリアルタイムサービスを登録 |

### startServiceProviders() の 7 段階実行シーケンス

`app.start()` が最初に呼ばれた時点で `startPromise` がメモ化され、`startServiceProviders()` が次の 7 段階を厳密な順序で実行します。

```text
1. validateConfig({ storeIndependent })
     ↓
2. enterRunningApplication(paths)        [drive または database セクションが存在する場合に共有ストレージロックを取得]
     ↓
3. registerProviders()                   [registerAll() + 既定 WebSocket リアルタイムルート登録]
     ↓
4. bootAll({ first: '@nocobase/app-server/database', afterFirst })
     ├─ 最初の boot：database 接続確立とマイグレーション実行
     ├─ afterFirst：attachConfigStore() → registerLocales()
     └─ 残りの全 registered プロバイダーを順に boot()
     ↓
5. reportConfigWarnings() + reportQueueJobPlugins()
     ↓
6. registerRoutes()
     ├─ ルート Router へ httpMiddleware を登録
     ├─ /api サブルーター構築（requestId → noSniff → apiMiddleware → installApiLimits → apiErrorHandler）
     ├─ API ルート、apiRouteOverrides、/swagger、/cli ルート生成、forwardedApiRoutes 収集
     ├─ assertNoDuplicateApiRoutes() → planApiRouteOverrides() → apiNotFoundHandler
     └─ /api をルート側（SPA /* 等）より先にマウントし、最後に apiDocs.attach()
     ↓
7. startAll() → readyAll() → subscriptionIssues() → buildSampleData()
```

各ステップの具体的な処理と失敗時の挙動は次のとおりです。

| ステップ | 実行処理 | 主な制約と境界 |
| --- | --- | --- |
| 1. ブートストラップ設定検証 | `validateConfig({ storeIndependent })` | 設定に `attachStore` がある場合はストア非依存ルールのみを事前検証します。`error` が 1 件でもあれば `AppConfigInvalidError` を投げて起動を中断し、警告はステップ 5 でまとめて出力します |
| 2. ストレージロック取得 | `enterRunningApplication(paths)` | 書き込み可能設定の早期読み取りを避けるため `config.raw()` で `drive` または `database` セクションの有無のみを確認し、いずれかが存在する場合は `.nocobase-backup/application.sqlite` に対して共有ストレージロックを取得します。リストア実行中であれば `RESTORE_IN_PROGRESS` で起動を拒否します |
| 3. 同期サービス登録 | `registerProviders()` | `providerRegistry.registerAll()` で全プロバイダーの同期 `register()` を実行します。既定 WebSocket を使用し `routerToken` が登録済みの場合は `registerRealtimeWebSocketRoutes(this.router)` を呼び出します。`config.attachStore` がない場合は `bootAll()` の直前に `registerLocales()` を実行します |
| 4. 2 段階の非同期 boot | `bootAll({ first, afterFirst })` | 最初に `@nocobase/app-server/database` の `boot()` を実行して DB 接続とマイグレーションを完了させます。続いて `afterFirst` で `attachConfigStore()`（実行時設定ストアの接続と全体設定検証）および `registerLocales()`（アプリとプラグインのロケールローダー登録と既定言語確定）を実行した後、残りの全プロバイダーの `boot()` を登録順に呼び出します |
| 5. 起動時警告の出力 | `reportConfigWarnings()` と `reportQueueJobPlugins()` | ステップ 1 の設定警告を出力し、廃止済みの `queue.jobs` 宣言を残しているプラグインごとに非推奨警告を 1 回出力します |
| 6. ルート組み立てと検証 | `registerRoutes()` | `boot()` 後かつ `start()` 前にルートファクトリを実行します。ルート側 `httpMiddleware` を適用後、統一 `/api` ルーターを作成して `requestIdMiddleware`、`noSniffMiddleware`、`apiMiddleware`、`installApiLimits`、フォールバック `apiErrorHandler` を組み込みます。API ルート群、`apiRouteOverrides`、OpenAPI（`/swagger`）、CLI マニフェスト（`/cli`）、およびランタイムディスパッチャーの `forwardedApiRoutes` を集約し、マウント前に `assertNoDuplicateApiRoutes()` と `planApiRouteOverrides()` を検証してから `apiNotFoundHandler` を付与します。SPA の `/*` などに未定義 API が吸われないよう `/api` をルート側より先にマウントし、最後に `apiDocs.attach()` を呼び出します |
| 7. 開始、準備完了、サンプルデータ | `startAll()`、`readyAll()`、`subscriptionIssues()`、`buildSampleData()` | 全プロバイダーの `start()` と `ready()` を順に実行し、ライブ購読リスナー未登録の警告を出力した後、`sampleDataToken` が登録されていればサンプルデータビルダーを実行します。サンプルデータの失敗はエラーログに記録されるのみで起動を中断せず、後から `nocobase db sample` で再実行できます |

### リクエスト入口とホスト待ち受け境界

`Application` はホスト非依存の入口として `app.fetch` と `app.websocket` を公開しています。どちらもリクエスト振り分け前に自動で `await this.start()` を待機し、それぞれ `this.router.fetch()` または WebSocket ハンドラー（カスタム `options.websocket` もしくは `createDefaultWebSocketHandler()`）へ委譲します。`start()` は同一の `startPromise` を共有するため、起動中に並行到達したリクエストは同じ起動処理の完了を待ちます。

`Application` 自体は TCP ソケットを開かず、OS シグナルも捕捉しません。ポート待ち受け、TLS、WebSocket アップグレード、プロセス管理はすべてホスト側（単体起動の `server/standalone.ts` や `@nocobase/app-host`）の責務です。したがってプロバイダーの `ready()` はアプリ内部の起動完了を意味するだけであり、外部ポートが開放済みであることとは同義ではありません。ルート仕様は [HTTP API リファレンス](../reference/http-api.md)、ホスト管理は [App Host ホスティングアーキテクチャ](app-host.md)、本番ヘルスチェックは[デプロイ概要](../../manual/operations/deployment/overview.md)を参照してください。

## クライアント起動とレンダリング境界

クライアントランタイムはブラウザー内で公開設定の解析、クライアントサービスの起動、描画設定の凍結を完了させてから React レンダリングツリーへ処理を引き渡します。

### ランタイム解決と ClientApplication のフェーズ

クライアントは次の順序で起動します。

```text
client/runtime.ts (defineAppRuntime)
  → resolveAppRuntime(appRuntime)
  → createApp(runtime, createRenderConfig)
  → app.start()
      1. providerRegistry.registerAll()
      2. providerRegistry.bootAll()
      3. resolvedRenderConfig = Object.freeze(createRenderConfig(this))
      4. runtime.validate?.(this)
      5. providerRegistry.startAll()
      6. providerRegistry.readyAll()
  → root.render(<AppClientRoot app={app} />)
```

1. **ランタイム解決**（`resolveAppRuntime()`）：DOM 上の `<script id="nocobase-runtime-config" type="application/json">` からバージョン 1 のペイロード（`config` と任意の `public`、DOM 要素単位でキャッシュ）を読み取り、`AppClientConfig` と `I18nRuntime` を生成します。続いてアプリおよびプラグインの `serviceProviders`、`reactProviders`、`routes`、`headerActions`、`userMenuItems` をマージし、`excludedRouteIds` と `routeComponentOverrides` を適用します。
2. **アプリ生成**（`createApp()` / `ClientApplication`）：`ClientApplication` コンストラクタは最初に組み込みの `CoreClientServiceProvider`（`@nocobase/app-client/core`）を登録し、その後に `runtime.serviceProviders` を追加します。
   - `register()`：リクエストごとに動的に `Accept-Language: i18n.getLocale()` ヘッダーを付与する `apiClientToken`（インプロセステスト向けにカスタム `fetch` を注入可能）と、`api.realtimeURL` または `${baseURL}/../ws` を解決する `realtimeClientToken` をバインドします。
   - `start()`：`applyDocumentLocale()` でドキュメント言語を同期し、`i18n` の `languageChanged` イベントを購読して変更へ追従します。
   - `shutdown()`：`languageChanged` リスナーを解除し、`container.resolveIfCreated(realtimeClientToken)?.close()` で生成済みのリアルタイムクライアントのみを閉じます。
3. **起動状態機械**（`app.start()`）：`ClientApplication` は `created`、`starting`、`started`、`failed`、`shutting-down`、`shutdown` の 6 状態を持ちます。起動時は `registerAll()`、`bootAll()`、`resolvedRenderConfig` の凍結、任意の `runtime.validate?.(this)`、`startAll()`、`readyAll()` の順に実行して `started` へ遷移します。`started` 到達前に `app.renderConfig` を読むと即座に例外が発生します。途中で失敗すると `failed` となり、`shutdownAfterFailure()` によるロールバックが自動実行されます。

### React マウント境界とテスト用ルーター

ブラウザーのエントリーポイント（`client/index.tsx`）は `await app.start()` の完了後に `<AppClientRoot app={app} />` をマウントします。起動または起動後のマウントに失敗した場合は、起動済みアプリをシャットダウンした上でエラー画面を表示します。

`AppClientRoot` と `AppClientProviders` が構築するツリー構造は次のとおりです。

```text
AppClientRoot
  └─ BrowserRouter (basename)
       └─ AppClientProviders
            └─ ClientApplicationContext.Provider (value={app})
                 └─ NavigationGuardProvider
                      └─ reactProviders (解決済み順序で外側から内側へネスト)
                           └─ RoutesQueryClientProvider (マウントごとに新しい QueryClient)
                                └─ routes / children
```

`AppClientRoot` は内部に `BrowserRouter` を含むため、テストで独自ルーター（`MemoryRouter` など）を使いたい場合は二重の `BrowserRouter` を避けるために独自ルーター配下へ直接 `AppClientProviders` を配置します。ルート定義は[ページとメニュー](../app/client/pages-and-menus.md)、クライアントテスト支援は[テストと検証](../plugins/delivery/testing.md)を参照してください。

## CLI ランタイムとオンデマンド起動

`@nocobase/app-cli` は組み込みコマンド、アプリ固有コマンド、プラグインコマンドを 1 つのツリーへ統合し、実行ディレクトリに応じて利用可能なコマンド範囲を切り替えつつ、サーバー起動をオンデマンドへ遅延します。

### アプリルート検出と環境ごとのコマンド振り分け

`runAppCli()` は次の優先順位で対象アプリケーションのルートディレクトリを特定します。

1. 入口から明示指定された `options.root`：ビルド済み `dist/cli/index.js` は自身の配置パスを渡すため、グローバル CLI や `pnpm` なしで自己完結的に起動できます。
2. 環境変数 `NOCOBASE_APP_ROOT`：対象アプリを指定しつつ `process.cwd()` は変更しないため、フラグで渡された相対パスは引き続き呼び出し元の作業ディレクトリ基準で解決されます。
3. `process.cwd()` から親ディレクトリ方向へ最も近い `package.json` を探索します。

見つかった `package.json` の `nocobase` フィールドにより、実行環境は次の 3 種へ分類されます。

| マニフェストの目印 | 位置種別（`AppLocationKind`） | 読み込まれるコマンド範囲 |
| --- | --- | --- |
| `nocobase.buildTarget` が存在 | `deployment`（ビルド済み `dist/`） | 実行時トピック（`backup`、`collections`、`config`、`db`、`info`、`locales`、`openapi`、`secrets`、`app`、プラグインの `commands`）のみ登録し、開発専用トピックおよびプラグインの `devCommands` / `devRootCommand` を除外 |
| `nocobase.templateKind` が存在 | `source`（ソースワークスペース） | 実行時トピックに加え、開発専用トピック（`authorization`、`build`、`cli`、`dev`、`dist`、`package`、`plugin`、`screenshot`、`skills`、`start`）とプラグイン開発コマンドを登録 |
| いずれも存在しない | `none`（アプリ外ディレクトリ） | アプリ前提のトピックを除外し、`commands` や対象パスをフラグで受け取るコマンドのみ利用可能 |

### AppCommand.withApp() による遅延初期化

コマンド探索、`--help`、`commands` 実行時にはサーバー `Application` の生成も DB やネットワーク接続も行われません。コマンドモジュールのトップレベルでは宣言のみを行い、インポート時の I/O 副作用を避ける必要があります。

`AppCommand` を継承したコマンドは次の 2 つの境界でアプリへアクセスします。

- `this.rootDir`：特定済みアプリルートを同期かつ無コストで取得します。
- `this.withApp(async ({ app, env }) => ...)`：スタンドアロンランタイムを遅延読み込みして `createApp(runtime)` で `Application` を生成し、コールバック完了後（成功または例外送出のいずれでも）に `app.shutdown()`（`createApp` 途中の失敗で残った `runtime.app` を含む）と `runtime.scope.destroy()` を確実に実行します。

`withApp()` が渡す `Application` は**生成済みだが未起動**の状態です。

- 設定参照や軽量サービスの解決だけで済むコマンドは `app.registerProviders()` のみを呼び出し、マイグレーション済み DB から設定を読む場合も `app.attachConfigStore()` のみで対応します。
- 完全なライフサイクルやバックグラウンドサービスが必須のコマンドに限り `await app.start()` を実行します。
- コールバック完了後のクリーンアップで失敗した場合は `onCleanupFailure` を経由して警告として報告され、すでに成功した処理結果を失敗へ書き換えたり元の業務エラーを隠蔽したりしません。

コマンド実装の詳細は[アプリコマンド開発](../app/cli/app-commands.md)、[CLI 拡張](../plugins/extensions/cli.md)、[CLI リファレンス](../reference/cli.md)を参照してください。

## 失敗ロールバック、スコープ破棄、およびグレースフルシャットダウン

起動途中でエラーが発生した場合やホストが停止を要求した場合、NocoBase 3 はプロバイダーレジストリ、ホストスコープ、`Application` の 3 層で連携して確保済みリソースを逆順に解放します。

### ServiceProviderRegistry.shutdownAfterFailure による自動ロールバック

`bootAll()`（`first` プロバイダー、`afterFirst` コールバック、残りのプロバイダーのいずれか）、`startAll()`、または `readyAll()` で例外が発生した場合、`ServiceProviderRegistry` は次のロールバックを実行します。

1. 失敗したプロバイダーとレジストリ自身のフェーズを `failed` に遷移させます。
2. 即座に `shutdownAfterFailure(startupError)` から `shutdown()` を呼び出します。
3. `shutdown()` はプロバイダーを**登録の逆順**に走査し、未初期化の `new` または解放済みの `shutdown` をスキップして、初期化へ入ったプロバイダーのみをシャットダウンします。
4. ロールバックが正常終了すれば元の `startupError` を再送出し、ロールバック自体でもエラーが起きた場合は `[startupError, shutdownError]` を束ねた `AggregateError` を送出します。

クライアント側の `ClientApplication.startApplication()` も `registerAll()` や `createRenderConfig()` を含む起動処理全体を同様に `shutdownAfterFailure()` で保護しており、起動と停止の両方が失敗した場合は `AggregateError` を返します。

### AppScopeLifecycle とホストスコープ破棄

サーバーホスト側のキャンセル通知とリソース破棄は `AppScopeLifecycle` が担います。`destroy()` は `onceAsync` で重複排除されており、次の順序で進行します。

```text
scope.destroy()
  1. abortController.abort(abortReason)      scope.signal 経由で全タスクへキャンセルを通知
  2. onBeforeDestroy ハンドラー（登録正順）    エラーを収集し、途中で後続を打ち切らない
  3. registerDisposer 破棄関数（登録逆順）     各ディスポーザーは onceAsync で重複排除しリソース名付きで記録
  4. エラー送出：1 件ならそのまま、複数件なら AggregateError を送出
```

`destroy()` 開始後に `onBeforeDestroy()` や `registerDisposer()` を呼ぶと即座に例外が発生します。`startApplicationInScope(scope, app)` は `app.start()` より前に `app.shutdown()` を `'application'` ディスポーザーとして登録するため、起動途中の中断や失敗でもホストのスコープ破棄時に確実にシャットダウンが走ります。

### Application.shutdown() とリソース所有権の原則

サーバーの `Application.shutdown()` は `shutdownPromise` によりべき等に設計されており、次の 3 段階で終了します。

1. `await this.startPromise?.catch(() => undefined)`：実行中の起動処理が収束するのを待ち、起動と停止の競合を防ぎます。
2. `await this.providerRegistry.shutdown()`：初期化済みプロバイダーを登録逆順に終了します。複数エラーが発生した場合は `AggregateError` に集約されます。
3. `finally` ブロックで `this.releaseStorage`（共有ストレージロック）を無条件に解放し、プロバイダー終了失敗時にもロックを残しません。

`ServiceProvider.shutdown()` の実装では次の 3 つの所有権原則を守ってください。

- **シャットダウン中の新規生成を防ぐため `resolveIfCreated()` を使う**：遅延 `singleton` は起動失敗前に未生成の可能性があります。解放時は `resolve()` ではなく `this.app.container.resolveIfCreated(token)` で取得してください。
- **自身が所有するリソースのみを閉じる**：自分のプロバイダーが作成した購読、タイマー、コンシューマーループ、専用接続のみを解放します。コンテナから取得した `DatabaseManager` やロガーなどの共有ホストサービスを閉じてはいけません。
- **部分初期化を許容し、エラーを握りつぶさない**：未初期化フィールドを安全に扱いながら、実際の解放失敗は例外として上位へ伝え、レジストリとホストが終了状態を正しく判断できるようにします。

## 関連ドキュメント

- コンテナ状態機械、トークン同一性、プロバイダー規約：[依存性注入コンテナ](dependency-injection.md)
- 3 ランタイムのプラグイン宣言と組み立て：[プラグイン組み立ての仕組み](plugin-assembly.md)
- 5 層設定マージ、ストア接続、ライブ更新：[設定読み込みの仕組み](configuration-loading.md)
- マルチアプリ分離、ホストスコープ、プロセス管理：[App Host ホスティングアーキテクチャ](app-host.md)
- コアパッケージ責務と既定テンプレートのプラグイン一覧：[パッケージとプラグインリファレンス](../reference/packages-and-plugins.md)
- 組み込みサービストークン一覧：[サービストークンリファレンス](../reference/service-tokens.md)
- サーバー既定設定と環境変数：[設定リファレンス](../reference/configuration.md)
