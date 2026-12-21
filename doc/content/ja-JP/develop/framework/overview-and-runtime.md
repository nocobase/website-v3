---
title: 概要とランタイムライフサイクル
metaDescription: NocoBase 3 の主要パッケージの役割と、クライアント、サーバー、CLI の各ランタイム、起動ライフサイクル、プラグインの読み込み、React Provider の仕組みを解説します。
---

このセクションでは、アプリとプラグインが共有する仕組みと、主要な `@nocobase/*` パッケージの役割、使い方、実行時の境界を説明します。実装の流れは [アプリ開発](../index.md) または [プラグイン開発](../plugins/start/when-to-write.md) から始め、基盤の仕組みを知りたいときにここに戻ってきてください。

## アーキテクチャと主要なパッケージ

アプリは、クライアント、サーバー、CLI のランタイムを組み立てます。プラグインは公開の入口を通じて機能を提供します。どちらも同じサービスの取り決めを使い、登録する場所が異なります。

| 疑問 | 読むページ |
| --- | --- |
| アプリはどう起動し、プラグインはどう参加し、React のコンテキストはどうページのツリーに加わるのか | このページ（クライアント、サーバー、CLI、ライフサイクル、プラグイン、React の Provider） |
| 業務サービスはどう登録、共有、解放されるのか | [サービスコンテナ、トークン、DI](service-container.md) |
| HTTP の API はどう宣言され、呼び出されるのか | [HTTP ルート、ミドルウェア、Repository ルート、API Client](http-and-repository-routes.md) |
| データベースの接続、モデル、照会、マイグレーションはどう動くのか | [データベースエンジンとクエリ構文](database-engine.md) |

コンテナと依存性注入は両側に適用されます。ブラウザーとサーバーは、それぞれ別のコンテナ、インスタンス、ライフサイクルを持ちます。トークンの定義を共有しても、メモリ上のオブジェクトが両者で共有されるわけではありません。ランタイムをまたぐ呼び出しには、引き続き API を使います。

### 主要なパッケージ

このセクションの各ページは機能ごとに分かれており、パッケージの仕組みとホストへの組み込みを説明します。

| パッケージ | 役割 | 読むページ |
| --- | --- | --- |
| `@nocobase/service-provider` | コンテナ、トークン、依存性注入、Provider のライフサイクル | [サービスコンテナ、トークン、DI](service-container.md) |
| `@nocobase/db` | 接続、モデル、照会、トランザクション、スキーマの進化 | [データベースエンジンとクエリ構文](database-engine.md) |
| `@nocobase/caching` | 名前空間付きのキャッシュ、カウンター、ブルームフィルター | [キャッシュ、ストレージドライバ、ログ、ID 生成](support-utilities.md) |
| `@nocobase/drive` | ファイルの操作とストレージのドライバー | [キャッシュ、ストレージドライバ、ログ、ID 生成](support-utilities.md) |
| `@nocobase/jobs` | バックグラウンドでの実行と定期的なスケジュール | [バックグラウンドジョブ、メッセージキュー、Worker スレッド](background-queues-and-workers.md) |
| `@nocobase/queue` | ジョブのキューイング、遅延、優先度、レート制限 | [バックグラウンドジョブ、メッセージキュー、Worker スレッド](background-queues-and-workers.md) |
| `@nocobase/message-broker` | コミット後のイベント公開、独立した購読、外部システムとのメッセージ | [バックグラウンドジョブ、メッセージキュー、Worker スレッド](background-queues-and-workers.md) |
| `@nocobase/realtime` | リアルタイムのトピック、公開、購読 | [リアルタイム通信と WebSocket](realtime-and-websocket.md) |
| `@nocobase/logging` | 構造化ログ、出力先、ローテーション | [キャッシュ、ストレージドライバ、ログ、ID 生成](support-utilities.md) |
| `@nocobase/snowflake` | 時刻、ワーカー、シーケンスに基づく ID | [キャッシュ、ストレージドライバ、ログ、ID 生成](support-utilities.md) |

データベースの解説では、接続とダイアレクト、モデリング、読み書き、リレーション、トランザクション、マイグレーションとシードを扱います。アプリのファイルについては [マイグレーションとシード](../app/database/migrations-and-seeds.md) を、プラグインのリソースの宣言については [データベースのリソースとマイグレーション](../plugins/server/database-and-migrations.md) を参照してください。

### アプリとプラグインでパッケージを使う

基本のパッケージが機能を定義し、アプリのランタイムが設定とインスタンスをホストに組み込みます。サーバーのサービスの多くは、公開のトークンで `app.container` から解決します。データベースのトークンは `@nocobase/db` から、キャッシュ、ストレージ、ジョブなどのホストのトークンは、対応する `@nocobase/app-server/*` の入口から取得します。

アプリとプラグインは、ホストのインスタンスを再利用すべきです。業務サービスはコンストラクターで依存関係を受け取り、Provider がそれを解決して組み立てられます。プラグインは自分が登録したエグゼキューター、購読、トピックを管理し、データベースの接続やキューのサービスなどの共有のインスタンスはホストが閉じます。リソースの所有者は各ガイドで説明しています。登録の場所については [サービスコンテナ、トークン、DI](service-container.md) を参照してください。

単独のスクリプトやテストでは、独自のインスタンスを作成し、その設定、起動、後片付けを自分で担うことがあります。「単独」と書かれた例はそのライフサイクルを示すものです。リクエストごとに作成しないでください。

### プラグインの機能との関係

ストレージのパッケージはディスクとファイルの操作を提供し、ファイルプラグインがレコード、アップロード、認可されたアクセスを加えます。Jobs は実行とスケジュールを提供し、定期タスクプラグインが管理ページと実行記録を加えます。Realtime は変更を届け、通知のプラグインは永続的な通知と個人の受信トレイを提供できます。

既存の機能を組み込むには [プラグイン管理](../app/capabilities/plugin-management.md) を読みます。より低レベルの動作を実装するには、このセクションを使います。公開の入口とパラメーターの索引は [API と HTTP の規約](../reference/api-and-http-conventions.md) にあります。

## クライアントのランタイム

クライアントのランタイムは、設定、サービス、プラグイン、ルート、React の拡張を組み合わせて、ブラウザーのアプリにします。アプリとプラグインは同じランタイムに提供内容を加え、最終的なレイアウトとコンポーネントはアプリが決めます。

### 組み立てとレンダリング

```text
client/runtime.ts
  → resolveAppRuntime()
  → ClientApplication
  → app.start()
  → AppClientRoot
  → React Providers + routes
```

`client/runtime.ts` は、アプリの提供内容と `client/plugins.ts` のプラグインを集めます。`resolveAppRuntime()` は宣言と公開の HTML の設定を解決します。`ClientApplication` は、設定、そのサービスコンテナ、ライフサイクルを所有します。ホストは、`app.start()` が成功したあとに `AppClientRoot` をレンダリングします。

起動時に必要な宣言は静的にインポートします。ページのコンポーネント、大きな SDK、ロケールのメッセージは遅延読み込みします。宣言のモジュールは、インポート時に接続を開いたり DOM にアクセスしたりすべきではありません。

### アプリのリソース

| リソース | 役割 |
| --- | --- |
| `app.config` | マージされた公開のブラウザーの設定 |
| `app.services` / `app.container` | アプリのサービスの解決と登録 |
| `apiClientToken` | HTTP クライアント |
| `realtimeClientToken` | リアルタイムの接続とトピックの購読 |
| ルートの宣言 | パス、ローダー、認証、アクセスの制約 |
| `reactProviders` | ページのツリーを包むコンテキスト |

これらのリソースは、1 つのブラウザーのアプリのインスタンスに属します。ほかのウィンドウ、サーバー、アプリは、それぞれ独立したコンテナを持ちます。

### 拡張ポイント

ページは `client/routes.ts` で、サービスはクライアントの ServiceProvider で、ツリーのコンテキストは React の Provider の宣言で追加します。テンプレートがすでにこれらの集約のファイルをランタイムに接続している場合は、起動の処理を作り直すのではなく、該当するファイルを更新します。

`AppClientRoot` はブラウザーのルーターを提供します。独自のルーターが必要なテストでは、`AppClientProviders` を包むか、`@nocobase/app-testing/client` のレンダリングのツールを使います。BrowserRouter のネストは避けてください。

### 状態と破棄

サービスの値を変えても、React は自動では再レンダリングされません。状態、Context、購読を使ってください。破棄の際、ホストは React のルートをアンマウントし、`app.shutdown()` を呼び出して Provider が所有するリソースを解放します。

クライアントのサービス登録とページルーティングについては、[サービスコンテナ、トークン、DI](service-container.md) と [ページ、ルート、ナビゲーション](../app/client/pages-routes-and-navigation.md) を参照してください。

## サーバーのランタイム

サーバーのランタイムは、設定、リソースのパス、サービスのライフサイクル、HTTP/WebSocket の組み込みを担います。業務のアプリと待ち受けるホストを分けることで、同じアプリを単独のサーバー、コマンド、テストで動かせます。

### ランタイムとアプリ

```text
server/runtime.ts + server/config/
  → 解決済みのランタイム
  → createApp(runtime)
  → Application + ServiceProviders
  → app.start()
  → HTTP / WebSocket host
```

`server/runtime.ts` は、設定の読み込み、プラグイン、ServiceProvider、ルート、ロケールを宣言します。`server/app.ts` の `createApp(runtime)` が、アプリとフレームワークのサービスを組み立てます。`Application` は、`config`、`paths`、`container`、リクエストの処理を所有します。

`app.start()` は内部の起動を完了させます。ネットワークのリスナーを開くのはホストなので、Provider の `ready()` はポートに到達できることを意味しません。テストでは、リスナーなしにアプリの `fetch` の境界でリクエストを送れます。

### 業務の機能を登録する

| 提供内容 | 入口 |
| --- | --- |
| 設定のセクション | `server/config/` とその集約の入口 |
| 業務サービス | `server/providers/` またはプラグインの `serviceProviders` |
| HTTP のエンドポイント | アプリのルートの配列またはプラグインの `routes` |
| データベースのリソース | `database/<connection>/` またはプラグインの宣言 |
| プラグイン | `server/plugins.ts` |

既存のデータベース、ログ、ジョブのサービスは、ホストのコンテナから解決します。プラグインは、別のアプリのコンテナを作成したり、ホストのサービスを重複させたりすべきではありません。接続、状態、破棄の所有が分裂してしまいます。

### リクエストと共有の状態

コンテナは通常プロセスと同じ寿命を持ち、身元と入力はリクエストごとに属します。現在のユーザーをシングルトンのフィールドに保存しないでください。身元はルートの境界で検証し、必要な入力をサービスに渡し、トランザクションの接続は明示的に渡します。

作業ディレクトリを仮定するのではなく、`app.paths` を使います。アップロードされたファイルと SQLite のデータベースには、置き換えられるビルドの出力の外にある、永続的な場所が必要です。

### 失敗と終了

リソースは、非同期のライフサイクルのフックで作成、確認、解放します。後片付けは、初期化が途中までの場合にも耐え、所有するリソースだけを閉じる必要があります。ホストの起動の方針、ヘルスチェック、プロセスの監視でも、内部の準備状態を考慮すべきです。

サーバーのサービスとデプロイ方法については、[サービスコンテナ、トークン、DI](service-container.md) と [デプロイ](../../manual/operations/deployment/overview.md) を参照してください。

## コマンドラインのランタイム

`@nocobase/app-cli` は、フレームワークのコマンド、アプリの業務コマンド、プラグインのコマンドを 1 つのツリーにまとめます。アプリのメタデータによって、ソースとデプロイのどちらの入口を読み込むかが決まります。

### アプリの場所を特定する

ソースの入口は、作業ディレクトリから上に向かってアプリの `package.json` を探します。`nocobase.templateKind` はソースを、`nocobase.buildTarget` はデプロイの出力を示します。`NOCOBASE_APP_ROOT` を使うと、作業ディレクトリを変えずにアプリを選べます。

デプロイの `dist/cli/index.js` は自分の場所を知っているため、グローバルな CLI も pnpm も必要ありません。別のプロジェクトのコマンドのバージョンを解決しないよう、実際のリリースの入口を使ってください。

```bash
pnpm nocobase commands --json
node dist/cli/index.js commands --json
```

### 業務コマンドの名前空間

| 取得元 | 宣言 | 例 |
| --- | --- | --- |
| アプリ | `cli/commands/orders/sync.ts` | `nocobase app orders sync` |
| プラグイン | `cli/plugins.ts` の CLI の提供内容 | `nocobase orders info` |
| 開発用のツール | プラグインの `devCommands` とフック | ソースの環境にだけ残る |

プラグインのトピックは通常、スコープと `app-plugin-` の接頭辞を取り除いたものになります。同じトピックを生成するパッケージは競合し、登録の順序は上書きの仕組みではありません。

### 必要なサービスだけを起動する

`AppCommand` を継承したコマンドは、`withApp()` でアプリを作成、使用、破棄できます。設定の読み取りやマイグレーションには、通常すべてのバックグラウンドのコンシューマーは必要ありません。業務の動作が完全なライフサイクルを必要とする場合にだけ、`app.start()` を呼び出します。

モジュールのインポートでは、コマンドを宣言するだけにすべきです。トップレベルでデータベースに接続すると、ヘルプやコマンドの発見でも処理が実行されてしまいます。開発用のフックは登録された CLI を通じて集められます。その周りで内部のビルドのスクリプトを呼び出さないでください。

### 出力と引き渡し

コマンドが返したデータは、JSON の包みの `result` になります。進捗は stderr に出します。呼び出し側は、終了コード、`ok`、`status`、警告を確認します。コマンドを追加したら、デプロイの出力に含めるためにビルドし直します。

アプリ側でのコマンド作成とプラグインコマンドの組み込みについては [コマンド開発](../app/ai-and-cli/commands.md) を、プラグインでの宣言については [CLI 拡張](../plugins/delivery/cli-extensions.md) を、組み込みのオプションについては [CLI リファレンス](../reference/cli.md) を参照してください。単独の HTTP クライアントについては [アプリ CLI クライアント](../app/ai-and-cli/app-cli.md) を参照してください。

## アプリの起動とライフサイクル

ライフサイクルの段階は、サービスの宣言、非同期の初期化、コンシューマーの起動、後片付けを分けます。アプリとプラグインはこの順序を共有し、依存関係の準備のタイミングを明確にします。

### 段階の順序

```text
Server: validate → register → locales → boot → routes → start → ready
Client: register → boot → render configuration → validation → start → ready
Shutdown: reverse Provider order
```

各段階では、次の段階が始まる前にすべての Provider をたどります。サーバーは、準備完了後にテンプレートのサンプルデータの動作も扱います。これは業務のリクエストのトランザクションとは別のものです。

| フック | 適した作業 |
| --- | --- |
| `register()` | インスタンスや遅延評価の同期のファクトリーを結び付ける |
| `boot()` | 依存関係を解決し、非同期に準備し、ハンドラーを登録する |
| `start()` | リスナー、購読、コンシューマーを開始する |
| `ready()` | すべての Provider の起動後に、内部の準備を終える |
| `shutdown()` | 所有するリソースを停止し、それを待つ |

サーバーのルートのファクトリーは、`boot()` のあと、`start()` の前に実行されます。サービスを解決できますが、コンシューマーが動いているとは考えられません。ブラウザーのホストは、アプリの起動が成功してから React をレンダリングします。

### 依存関係と所有

先にファクトリーを登録し、適切な段階で依存関係を解決します。必要な起動の順序は、偶然のファイル名に頼るのではなく、集約の入口で表します。

終了時に初めてサービスが作られることのないよう、後片付けでは `resolveIfCreated()` を使います。データベースなどの共有のリソースは所有者が閉じ、利用側は自分の購読、ハンドラー、ハンドルだけを解放します。

### 失敗と検証

後片付けは、初期化が途中までしか行われていない場合や、繰り返し呼び出された場合にも耐える必要があります。ホストが終了が完了したかどうかを判断できるよう、後片付けの失敗は握りつぶさずに報告してください。通常の起動、依存関係がない場合、初期化の失敗、作業中の終了を検証します。

`ready()` は内部の準備ができたことを表します。リスナー、プロキシ、データベースが使えるかどうかは、それぞれのヘルスチェックで確認する必要があります。完全な ServiceProvider の例は [サービスコンテナ、トークン、DI](service-container.md) を参照してください。

## プラグインの読み込みと拡張

プラグインは公開の入口で提供内容を宣言し、対象のアプリが明示的に組み立てます。依存関係のインストール、実行時の登録、業務への組み込みは、それぞれ別のステップです。

### ランタイムごとに独立した登録

| ランタイム | プラグインの入口 | アプリの入口 |
| --- | --- | --- |
| クライアント | `package/client` | `client/plugins.ts` |
| サーバー | `package/server` | `server/plugins.ts` |
| CLI | `package/cli` | `cli/plugins.ts` |

入口は任意です。スキルだけのパッケージには入口がないこともあります。クライアントで登録してもサーバーの入口は有効にならず、サーバーで登録してもページのコンポーネントはインストールされません。

### 宣言を解決する

`defineClientPlugin()`、`defineServerPlugin()`、`defineCliPlugin()` は提供内容を記述します。アプリはファクトリーをインポートし、その結果を各ランタイムの宣言に加えます。続いてランタイムの解決が、適切な段階でサービスの登録、ルートの組み立て、リソースの読み込み、React の Provider のマウントを行います。

インポート時に業務データを照会したり、タスクを始めたり、接続を開いたりすべきではありません。プラグインのオプションは、固定の組み立ての設定を記述するものです。デプロイの認証情報はサーバーの設定に置き、クライアントのプラグインのオプションには絶対に入れないでください。

### 依存関係と拡張の境界

ほかのプラグインが公開の入口から利用できるよう、サービスのインターフェースとトークンをエクスポートします。依存関係がない場合は、別のパッケージの非公開のファイルへの相対インポートを求めるのではなく、組み立てや起動の段階ではっきりと失敗すべきです。

クライアントのルートのコンポーネントの上書きは、プラグインが所有するパスと、身元やアクセスのメタデータを保ったまま、ページのローダーを置き換えます。独立して配布される Registry のアセットは編集可能な UI のソースを提供するもので、実行時のプラグインは登録しません。

### 組み込みを検証する

実際のランタイムでの登録、データベースのリソースの実行、ルートへのアクセス、ビルドしたアプリの動作を確認します。`plugin inspect` は静的な宣言を読み取るだけで、業務機能を確認するものではありません。登録のスナップショットは宣言されたプラグインを示すもので、実際に使われているすべての機能を示すわけではありません。

[プラグイン管理](../app/capabilities/plugin-management.md) と [コンポーネントとトークン](../plugins/client/components-and-tokens.md) を参照してください。

## React の Provider

React の Provider は、フォーム、テーマ、共有の操作の状態など、ページのツリーのコンテキストを提供します。`children` を受け取る React コンポーネントで、アプリのサービスを登録する ServiceProvider とは役割が異なります。

### Provider を宣言する

このモジュールをアプリの集約の入口に置くか、プラグインの `reactProviders` で提供します。

```tsx
import { createContext, useState, type PropsWithChildren } from 'react';
import { defineClientReactProviders } from '@nocobase/app-client/plugins';

export const CompactContext = createContext({
  compact: false,
  setCompact: (_value: boolean) => {},
});

function CompactProvider({ children }: PropsWithChildren) {
  const [compact, setCompact] = useState(false);
  return <CompactContext.Provider value={{ compact, setCompact }}>
    {children}
  </CompactContext.Provider>;
}

export default defineClientReactProviders([
  { name: 'orders.compact', layer: 'extension', component: CompactProvider },
]);
```

この例の設定はこの React のツリーの中にだけあり、再読み込みでリセットされます。保存が必要な場合は、ブラウザーのストレージや API を別に追加します。

### 順序とマウント

ランタイムは、`layer` と明示的な `before` / `after` の制約で、Provider を外側から内側へ並べます。別のコンテキストが実際に必要な場合は、固定の、衝突しない名前を使って順序を宣言します。

宣言を解決しても、コンポーネントは実行されません。Provider は、起動後にホストが `AppClientRoot` をレンダリングするときにマウントされます。エフェクトは購読を片付け、React の開発時の再マウントのチェックに耐える必要があります。

### サービスとの連携

アプリのサービスの登録とライフサイクルは ServiceProvider が担います。React の Provider はそれらのサービスを解決し、購読した状態をコンポーネント向けに合わせられます。レンダリング中に共有の接続を作成したり、`useService()` がオブジェクトの変化を購読すると考えたりしないでください。

コンテキストが使えること、更新後に再レンダリングされること、アンマウント時に後片付けされることをテストします。切り離されたページのツリーを作るのではなく、既存の集約の入口を拡張してください。

続けて [サービスコンテナ、トークン、DI](service-container.md) と [コンポーネントとトークン](../plugins/client/components-and-tokens.md) を読んでください。

## インターフェースと実装

- [クライアントのランタイム、プラグイン組み立て、React の Provider の取り決め](https://github.com/nocobase/nocobase/blob/015404ecd0dbed33cc46831f73907329c577d375/packages/app/app-client/README.md)
- [既定のクライアントランタイム宣言](https://github.com/nocobase/nocobase/blob/015404ecd0dbed33cc46831f73907329c577d375/packages/templates/app-template-default/client/runtime.ts)
- [サーバーの Application とライフサイクル](https://github.com/nocobase/nocobase/blob/015404ecd0dbed33cc46831f73907329c577d375/packages/app/app-server/src/application/index.ts)
- [既定のサーバーランタイム宣言](https://github.com/nocobase/nocobase/blob/015404ecd0dbed33cc46831f73907329c577d375/packages/templates/app-template-default/server/runtime.ts)
- [サーバーのプラグインの取り決め](https://github.com/nocobase/nocobase/blob/015404ecd0dbed33cc46831f73907329c577d375/packages/app/app-server/src/plugins/index.ts)
- [CLI ランタイムと提供内容](https://github.com/nocobase/nocobase/blob/015404ecd0dbed33cc46831f73907329c577d375/packages/app/app-cli/README.md)
- [Provider のレジストリー](https://github.com/nocobase/nocobase/blob/015404ecd0dbed33cc46831f73907329c577d375/packages/libs/service-provider/src/registry.ts)
