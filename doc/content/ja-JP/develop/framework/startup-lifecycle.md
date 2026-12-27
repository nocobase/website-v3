---
title: 起動ライフサイクル
metaDescription: "NocoBase 3 の ServiceProvider 5 段階ライフサイクルとグローバルフェーズバリア、サーバー、クライアント、CLI の 3 ランタイムにおける起動順序、ホストスロット、失敗時ロールバック、およびグレースフルシャットダウンの仕組みを解説します。"
---

NocoBase 3 はアプリケーションを実行環境ごとにサーバー、クライアント、CLI の 3 つのランタイムへ分離し、「サービス組み立て」「アプリ起動」「ホストの待ち受け」を明確な境界で疎結合化しています。サーバーとクライアントは同一の `@nocobase/service-provider` フェーズバリアモデルを共有するため、同じ `Application` インスタンスを単体プロセス、マネージドホスト、CLI コマンド、ポートレスなテスト環境のいずれでも動作させられます。

> [!TIP]
> このページは、基盤となる起動と終了の仕組みを理解したい開発者、起動順序のトラブルシューティングを行う開発者、またはカスタム `ServiceProvider` を作成する開発者向けです。業務サービスを手順に沿って記述したい場合は [サーバーのサービスとコンテナ](../app/server/services-and-container.md) および [クライアントのサービスとコンテナ](../app/client/services-and-container.md) を、コンテナの状態機械とトークン同一性の規約は [依存性注入コンテナ](dependency-injection.md) を、マルチアプリのプロセスホスティングは [App Host ホスティングアーキテクチャ](app-host.md) を参照してください。

## `ServiceProvider` のライフサイクルとフェーズバリア

`ServiceProvider` は 5 つの標準フック（`register`、`boot`、`start`、`ready`、`shutdown`）を通じてサービス登録とリソースの起動および解放をアプリライフサイクルへ組み込みます。`ServiceProviderRegistry` は登録済みのすべてのプロバイダーに対して**グローバルフェーズバリア（Phase Barrier）**を強制します。

- **全プロバイダーが関門を通過してから次へ進む**：単一のプロバイダーで 4 つの起動メソッドを連続実行するのではなく、登録順に**すべて**のプロバイダーで現在のフェーズを完了させてから一斉に次フェーズへ移行します。
- **起動開始とともにレジストリを凍結する**：`registerAll()` に入った後はプロバイダーを動的に追加できず、同名のプロバイダー重複登録も禁止されます。
- **終了とロールバックは登録の逆順で実行する**：後から登録された業務サービスは、依存する基盤（データベースや設定ストアなど）より必ず先に終了され、`new` 状態のままのエントリや既に `shutdown` 済みのエントリはスキップされます。

::figure service-provider-lifecycle | NocoBase 3 ServiceProvider のライフサイクルとグローバルフェーズバリア

5 つのライフサイクルフックの責務と境界は次のとおりです。

| フック | 実行方式 | 実行タイミング | 主な責務 | 遵守すべき境界 |
| --- | --- | --- | --- | --- |
| `register()` | 同期 | 起動の最初のフェーズ | コンテナへ `instance()` / `singleton()` を登録し、設定ストアや通知などの拡張ポイントを登録 | 非同期 I/O を禁止し、サーバー側で書き込み可能な設定セクションを早期読み取りしない |
| `boot()` | 非同期 | 全 `register()` 完了後 | 依存関係の解決、外部接続の確立、全体設定の読み込み、キューハンドラー登録、設定や業務イベントの購読 | サーバー側では `database` と設定ストアの接続を優先完了させてから業務プロバイダーを実行 |
| `start()` | 非同期 | ホストスロット（ルート組み立てまたは描画設定凍結）完了後 | キューコンシューマー、定期タスク、常時接続リスナーの開始、クライアント側のドキュメント言語同期 | この時点で全サービスの `boot()` が終わり、ルートまたは描画設定が確定済み |
| `ready()` | 非同期 | 全 `start()` 完了後 | 全サービスの稼働を前提とした後処理フックと起動仕上げを実行 | アプリ内部の準備完了のみを意味し、外部ポートの待ち受け開始は意味しない |
| `shutdown()` | 逆順非同期 | グレースフルシャットダウンまたは起動失敗時の自動ロールバック | タイマー停止、購読解除、このプロバイダーが生成した専用接続のクローズ | 逆生成を防ぐため `resolveIfCreated()` を使い、自身が所有するリソースのみを解放し、部分初期化を許容しつつエラーを握りつぶさない |

`bootAll()` と `startAll()` の間では、各ランタイム固有の**ホストスロット**が挿入されます。サーバー側では HTTP ミドルウェアとルートツリーを組み立て、クライアント側では描画設定を凍結して実行時検証を行うことで、バックグラウンド処理や初回レンダリングの開始前にアプリ契約を完全に確定させます。

## 3 つのランタイムと起動シーケンス

3 つのランタイムはプロセスモデルと起動戦略がそれぞれ異なり、サーバープロセスとブラウザーの境界で厳密に分離されています（両端のコンテナは独立しており、メモリ上のオブジェクトはネットワーク越しに共有されません）。

| ランタイム | コアパッケージと入口クラス | ホスト環境 | 起動方式と責務 |
| --- | --- | --- | --- |
| サーバー | `@nocobase/app-server`（`Application`） | Node.js プロセス | 起動ガード、2 段階の `bootAll`（DB と設定ストア優先）、ルート組み立て、バックグラウンドサービス開始、耐障害性のあるサンプルデータ構築を実行 |
| クライアント | `@nocobase/app-client`（`ClientApplication`） | ブラウザー画面 | 初期注入設定を解析し、状態機械に沿ってサービス起動と描画設定の凍結を完了させてから React へルートマウントを委譲 |
| CLI | `@nocobase/app-cli`（`AppCommand`） | 端末コマンドプロセス | アプリルートを特定して実行環境に応じてコマンドツリーを整理し、コマンドが明示的に `withApp()` を呼んだ場合のみサーバー `Application` を遅延生成 |

::figure startup-lifecycle | NocoBase 3 のサーバー起動シーケンスと 3 ランタイム境界

### サーバー：階層的な組み立て、5 段階起動、ホスト境界

サーバーは実行パイプラインを **ランタイム組み立て** → **アプリ内部起動** → **ホストのポート待ち受け** の 3 層に分離しています。

1. **ランタイム組み立て**：`server/runtime.ts` が `defineAppRuntime()` で設定、プラグイン、アプリのプロバイダー、ルート、上書きルールを宣言します。`resolveAppRuntime()` がパス、環境変数、デプロイソースを解決してコンテキストを生成し、`createApp()` が `Application` を生成（コンストラクタでメール送信ファクトリ、設定ストアと通知、ルートルーター、既定リアルタイム通信などの組み込みフレームワークプロバイダーを先行登録）してプラグインとアプリの提供内容を集約します。最後に `startApplicationInScope(scope, app)` が重複排除された `app.shutdown()` をホストスコープのディスポーザーへ登録してから `await app.start()` を呼び出します。
2. **アプリ内部起動（5 つのコア段階）**：初回の `app.start()` 呼び出しで `startPromise` をキャッシュし、次の順序で厳密に進行します。

| 段階 | 主な処理 | 設計意図と制約 |
| --- | --- | --- |
| 1. 起動ガード | `validateConfig({ storeIndependent })` と `enterRunningApplication(paths)` | 設定ストア対応時はまず `bootstrap` ルールのみを検証します（`error` は即座に起動を中断し、警告は後段で出力）。早期読み取りを避けるため `config.raw()` で `drive` または `database` セクションの有無を確認し、存在する場合は共有ストレージロックを取得します。リストア実行中であれば即座に `RESTORE_IN_PROGRESS` を送出します |
| 2. 同期登録 | `registerProviders()` | `providerRegistry.registerAll()` を実行してレジストリを凍結します。既定の WebSocket を使用しルートルーターが登録済みの場合はリアルタイムルートを同期登録します。設定ストアを使用しない場合は直後に `registerLocales()` を実行します |
| 3. 2 段階 `bootAll` | `bootAll({ first: '@nocobase/app-server/database', afterFirst })` | 既定の設定ストアは業務データベース内に存在するため、先にデータベースプロバイダーを `boot` して接続とマイグレーションを完了させます。続いて `afterFirst` で `attachConfigStore()`（ストア接続と全体設定検証）と `registerLocales()`（既定言語の確定）を順に実行し、残りのプロバイダーの `boot()` を順次実行したうえで起動時の設定警告をまとめて出力します（2 段階設定の詳細は [設定読み込みの仕組み](configuration-loading.md) を参照） |
| 4. ルート組み立てスロット | `registerRoutes()` | `boot()` 後かつ `start()` 前に実行することで、ルートファクトリが起動済みサービスと全体設定を安全に参照でき、かつバックグラウンド処理やトラフィック流入前にルート表を確定できます。マウント前に重複ルート検出と上書き計画を実行し、SPA のワイルドカードが未知の API パスを吸い込まないよう `/api`（`/swagger` と `/cli` を含む）をルート級ルートより先にマウントします。ミドルウェアと上書きの詳細は [プラグインのアセンブリ仕組み](plugin-assembly.md) および [HTTP API 規約](../reference/http-api.md) を参照してください |
| 5. 起動、準備完了、サンプルデータ | `startAll()` → `readyAll()` → 購読チェック → `buildSampleData()` | キュー、スケジューラー、イベントリスナーを開始し、ライブ更新購読を宣言しつつリスナー未登録の設定警告を検査した後、`sampleDataToken` 経由でサンプルデータを構築します。サンプルデータの失敗はエラーログ出力にとどめ起動を中断せず、後から `nocobase db sample` で再実行できます |

3. **リクエスト入口とホスト待ち受け境界**：`Application` はホスト非依存の `app.fetch` と `app.websocket` を公開しており、どちらもリクエスト処理前に自動で `await this.start()` を待機します。内部で同一の `startPromise` を共有するため、起動直後に並行到着したリクエストは同じ起動処理の完了を待ち合わせます。`Application` 自体は TCP ポートを開かず OS シグナルも監視しません。ポートのバインド、HTTP サーバー、WebSocket アップグレード、プロセス管理はすべてホスト側（単体プロセスの `server/standalone.ts` やマネージド基盤 `@nocobase/app-host` など。詳細は [App Host ホスティングアーキテクチャ](app-host.md) および [本番デプロイ概要](../../manual/operations/deployment/overview.md) を参照）の責務です。

### クライアント：状態機械、設定凍結、React レンダリング境界

クライアントはブラウザー上で制御された注入設定の解析、フロントエンドサービスの起動、描画設定の凍結を行い、すべての段階が `started` に到達して初めて React へ制御を渡します。

1. **初回注入設定の解析**：`resolveAppRuntime()` は DOM 上の `<script id="nocobase-runtime-config" type="application/json">` からシェル設定（`config`）と公開ホワイトリスト（`public`）ペイロードを読み取り（DOM 要素ごとにキャッシュして重複解析を防止）、`AppClientConfig` と `I18nRuntime` を構築してアプリおよびプラグインのプロバイダー、ルート、UI 拡張を統合します。
2. **6 状態ステートマシンと設定凍結**：`ClientApplication` は組み込みのコアプロバイダー（`apiClientToken`、`realtimeClientToken`、ドキュメント言語同期、シャットダウン時の接続解放を提供）を先行登録し、内部で `created`、`starting`、`started`、`failed`、`shutting-down`、`shutdown` の 6 状態を管理します。`app.start()` を呼ぶと `registerAll()` → `bootAll()` → `Object.freeze(createRenderConfig(this))` → `runtime.validate?.(this)` → `startAll()` → `readyAll()` を順に実行してから `started` へ遷移します。`started` 到達前に `app.renderConfig` へアクセスすると即座に例外が発生します。
3. **React マウント境界とテスト用ルーター**：フロントエンドのエントリポイントは `await app.start()` の成功を待ってから `<AppClientRoot app={app} />` をマウントします。起動またはマウント時にエラーが発生した場合はアプリをクリーンアップしたうえでエラー画面を描画します。`AppClientRoot` の内部では `BrowserRouter` → `AppClientProviders`（`ClientApplicationContext`、`NavigationGuardProvider`、解決順にネストされた `reactProviders`、および独立した `QueryClient` を含む）→ ルートツリーの順に構成されます。`AppClientRoot` が `BrowserRouter` を内蔵しているため、テストで独自ルーター（`MemoryRouter` など）を使う場合は `AppClientProviders` を直接マウントしてください。ページ宣言とフロントエンドのテスト支援は [ページとメニュー](../app/client/pages-and-menus.md) および [プラグインのテスト](../plugins/delivery/testing.md) を参照してください。

### CLI：ルート特定、コマンドのトリミング、オンデマンド起動

`@nocobase/app-cli` は組み込みコマンド、アプリコマンド、プラグインコマンドを単一のコマンドツリーへ統合します。最大の設計原則は、**完全なサービス起動が不要な場面で起動コストを支払わないこと**です。

- **ルートディレクトリの特定とコマンドのトリミング**：`runAppCli()` は `options.root`（ビルド成果物の自己特定。グローバル CLI や `pnpm` 不要）> `NOCOBASE_APP_ROOT`（対象アプリを明示指定しつつ呼び出し元の `cwd` を維持して相対パス引数を正しく解決）> `process.cwd()` から上位方向へ最も近い `package.json` を探索、の優先順位で対象ディレクトリを決定し、その中の `nocobase` フィールドに応じて次のように振り分けます。

| 判定条件 | 位置種別（`AppLocationKind`） | 読み込まれるコマンド範囲 |
| --- | --- | --- |
| `nocobase.buildTarget` が存在 | `deployment`（デプロイ成果物 `dist/`） | 実行時コマンドおよびプラグインの実行時 `commands` のみを読み込み、開発用トピックとプラグインの開発コマンドを自動除外 |
| `nocobase.templateKind` が存在 | `source`（ソースワークスペース） | 実行時コマンドと開発用コマンド、およびプラグインの開発コマンドの両方を読み込み |
| どちらも存在しない | `none`（アプリ外ディレクトリ） | アプリコンテキストを必要とするトピックを除外し、カレントアプリ不要または明示ターゲット指定のコマンドのみを残す |

- **`AppCommand.withApp()` による 3 段階の遅延初期化**：コマンド探索、一覧表示、`--help`、および `this.rootDir` の参照は初期化コストゼロであり、`Application` の生成や DB 接続を行いません（そのためコマンドモジュールのトップレベルでは DB やネットワークの副作用を禁止します）。アプリへアクセスする必要がある場合は `this.withApp(async ({ app, env }) => ...)` を呼び出して**未起動の** `Application` を遅延生成します。
  - 設定の読み取りや軽量サービスの解決のみで十分な場合：`app.registerProviders()` を呼び出し、マイグレーション済み DB を参照する必要がある場合のみ `app.attachConfigStore()` を追加実行します。
  - 完全なライフサイクルやバックグラウンドサービスが必要な場合：さらに `await app.start()` を実行します。
- **自動クリーンアップとエラー保護**：コールバックが成功しても例外を投げても、必ず `app.shutdown()`（生成途中で失敗した半端なインスタンスを含む）と `runtime.scope.destroy()` を順に実行します。クリーンアップ中に発生した例外は `onCleanupFailure` 経由で警告として記録され、成功済みのコマンドを失敗扱いへ変えたり元の業務エラーを隠蔽したりしません。コマンド開発と一覧は [アプリコマンドの作成](../app/cli/app-commands.md)、[CLI 拡張](../plugins/extensions/cli.md)、[CLI リファレンス](../reference/cli.md) を参照してください。

## 失敗ロールバック、スコープ破棄、グレースフルシャットダウン

起動途中で例外が発生した場合やホストが終了シグナルを受信した場合、レジストリ、ホストスコープ、アプリインスタンスの 3 層が連携して確保済みリソースを逆順に解放します。

### `ServiceProviderRegistry.shutdownAfterFailure` による自動ロールバック

- **サーバー非同期フェーズの自動ロールバック**：`ServiceProviderRegistry` では、`bootAll()`（`first` プロバイダー、`afterFirst` コールバック、残りのプロバイダーを含む）、`startAll()`、`readyAll()` のいずれかで例外が発生すると、失敗したエントリとレジストリ自身を `failed` に設定し、即座に `shutdownAfterFailure(startupError)` を呼んで逆順 `shutdown()` を実行します（`new` または既に `shutdown` のエントリはスキップ）。ロールバック自体も失敗した場合は `[startupError, shutdownError]` を含む `AggregateError` を投げ、ロールバックがすべて成功した場合は元の `startupError` を再送出します。
- **クライアント全フェーズの自動ロールバック**：`ClientApplication.startApplication()` は `registerAll()` と `createRenderConfig()` を含む起動処理全体を外側で捕捉し、状態を `failed` へ遷移させたうえで同一の逆順ロールバックと `AggregateError` 統合規則を適用します。

### `AppScopeLifecycle` とホストスコープの破棄

サーバーホストのキャンセル通知と外部リソース解放は `AppScopeLifecycle` が一元管理します。`scope.destroy()` は `onceAsync` で重複排除されており、複数回呼ばれても同一の破棄処理を共有して次の 4 段階で収束します（破棄開始後は新しいフック登録を禁止します）。

1. `abortController.abort(abortReason)` を発火し、`scope.signal` を監視するすべての非同期タスクへキャンセルを通知します。
2. 登録**正順**に `onBeforeDestroy` ハンドラーを実行し、1 件の失敗で途中終了せず全例外を収集します。
3. 登録**逆順**に `registerDisposer` のクリーンアップ関数を実行します（各クリーンアップ関数も `onceAsync` で重複排除され、エラー時はリソース名を付与）。
4. エラーを集約します。1 件であればそのまま再送出し、複数件であれば `AggregateError` にまとめます。

`startApplicationInScope(scope, app)` は `app.start()` を呼ぶ前に `app.shutdown()` をスコープのディスポーザーとして登録しているため、サーバーが同期の `registerAll()` や `registerRoutes()` で失敗した場合でも、ホストがスコープを破棄する際にクリーンアップ経路が漏れなく実行されます。

### `Application.shutdown()` のべき等収束とクリーンアップ原則

サーバー側の `Application.shutdown()` は `shutdownPromise` によってべき等性を保証し、次の 3 段階で安全に収束します。

1. `await this.startPromise?.catch(() => undefined)`：進行中の起動処理があれば完了を待ち、起動と終了の並行競合を防ぎます。
2. `await this.providerRegistry.shutdown()`：初期化済みの全プロバイダーを登録逆順でシャットダウンし、複数の終了エラーは `AggregateError` に集約します。
3. `finally` ブロックで `this.releaseStorage`（共有ストレージロック）を無条件に解放し、プロバイダーの終了に失敗してもロックハンドルを残さないようにします。

`ServiceProvider.shutdown()` を実装する際は、[依存性注入コンテナ](dependency-injection.md) で示す「`resolveIfCreated()` を使って逆生成を避ける」「自身のプロバイダーが所有するリソースのみ解放する」という制約に加え、**部分的にしか初期化されていない状態を許容しつつエラーを黙って握りつぶさない**ことが重要です。実際の終了失敗を上位へ伝播させることで、レジストリとホストが正確な終了ステータスを判断できます。

## 関連ドキュメント

- コンテナ状態機械、トークン同一性、テストダブル：[依存性注入コンテナ](dependency-injection.md)
- プラグインの 3 ランタイム組み立て、ルート競合と上書き：[プラグインのアセンブリ仕組み](plugin-assembly.md)
- 5 層設定マージ、2 段階読み込み、ホットリロード：[設定読み込みの仕組み](configuration-loading.md)
- マルチアプリ分離、マネージドスコープ、プロセス管理：[App Host ホスティングアーキテクチャ](app-host.md)
- コアパッケージの責務と既定テンプレートのプラグイン一覧：[コアパッケージとプラグイン一覧](../reference/packages-and-plugins.md)
- フレームワーク組み込みサービストークン一覧：[サービストークン一覧](../reference/service-tokens.md)
- サーバーの既定設定項目と環境変数：[設定リファレンス](../reference/configuration.md)
