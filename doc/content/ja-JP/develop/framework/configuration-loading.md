---
title: 設定読み込みの仕組み
metaDescription: NocoBase 3 の 5 層設定読み込みとマージモデル、起動およびストア接続シーケンス、compose/diff/reconcile リコンサイルエンジン、4 層マスキングと AES-256-GCM 暗号化、マルチインスタンス同期拡張ポイント、ブラウザー注入分離の仕組みを解説します。
---

NocoBase 3 の設定基盤は、`@nocobase/config`（層マージ・ソース読み込み・ストア抽象）、`@nocobase/app-server/config`（セクション規約・リコンサイルエンジン・マスキング・同期拡張点）、`@nocobase/app-plugin-config`（既定データベースストアとマルチインスタンス同期実装）、`@nocobase/app-client`（ブラウザー側 2 系統分離）の 4 パッケージで構成されています。

このページでは内部動作と外部ストア／通知アダプターの拡張方法を解説します。アプリやプラグインでカスタム設定を追加する手順は[カスタム設定](../app/configuration.md)および[設定拡張](../plugins/extensions/configuration.md)を、組み込みセクション・環境変数・エラーコード一覧は[設定リファレンス](../reference/configuration.md)を参照してください。

## 設定レイヤーとマージモデル

設定システムは「宣言スキーマ」「デプロイ基準値」「実行時上書き」「環境変数による強制上書き」「単一プロセス上書き」を 5 つの層に分離し、各パスの書き込み可否と反映モードをコード宣言であらかじめ規定します（運用側が環境変数や `config.locked` でさらに制限することはできますが、コードで読み取り専用の項目を緩和することはできません）。

::figure config-layers | NocoBase 3 設定レイヤーと優先順位

### 5 層の優先順位とマージ規則

設定値は低い層から高い層へ順にマージされ、上位層が下位層を上書きします。

```text
1. defaults    server/config/*.ts とプラグイン設定ファクトリのコード既定値
2. deployment  config.{yml,yaml,toml,json}、APP_CONFIG_FILE、カスタム loadDeployment ソース
3. store       実行時設定ストア（例：@nocobase/app-plugin-config の database ドライバー）
4. env         各セクションの env に明示マッピングされた環境変数
5. runtime     起動前に app.config.overrideRuntimeValues() で注入する単一プロセスのメモリ上書き
```

マージは次の規則に従います。

- **プレーンオブジェクトは再帰マージ、スカラーと配列は全体置換**：オブジェクト内の子キーだけを上書きしても同階層の既定キーは残りますが、配列は丸ごと置き換わります。
- **明示宣言された環境変数のみ反映**：セクションの `env` に宣言された変数だけが対応パスを上書きします。変数名からの自動推測は行いません。YAML / TOML / JSON 内の `${VAR}` は展開されずリテラル文字列として扱われます（`config check` が警告を出力します）。
- **単一プロセス `runtime` 上書きの制約**：`overrideRuntimeValues()` は現在のプロセスのメモリ内にのみ効き、ファイルやストアを変更しません。`attachStore()` より前に呼び出す必要があり、組み込みホストやテストハーネス向けです。

### ファイル探索・環境変数読み込みとデプロイモード

起動モードによって環境変数と設定ファイルの探索ルールが異なります。

| 実行モード | 環境変数の読み込み元 | 設定ファイルの読み込み |
| --- | --- | --- |
| **単体プロセス（Standalone）** | `codeRoot/.env` → `deployRoot/.env` → `deployRoot/.env.local` → `process.env`（後勝ち、`.env` 内では `${VAR}` 展開可） | `APP_CONFIG_FILE` 指定時はそのパス（相対パスはデプロイルート基準）、未指定時は `config.yml`、`config.yaml`、`config.toml`、`config.json` を順に探索 |
| **分離開発／テスト** | `NOCOBASE_DEV_ISOLATED=true` 指定時はローカル `.env` と `.env.local` をスキップし、明示環境のみ使用 | 同上、またはテストで渡すカスタムソース |
| **組み込みホスト（Embedded）** | ホストが明示的に渡す `env` マップのみ使用（作業ディレクトリの `.env` は読まない） | ホストが `loadDeployment` または明示デプロイソース経由で注入 |

`server/runtime.ts` の `loadDeployment` で追加のデプロイソースを登録すると、`deployment` 層内で宣言順にマージされます。`pnpm dev` 実行時は、`config.*` の変更ではサーバーのみ再起動、`.env` / `.env.local` の変更では Vite を含むフル再起動を行います。`NOCOBASE_STRICT_STARTUP=true` を設定すると開発監視は無効化され、起動失敗時に即座に非ゼロ終了します。

## 起動とライフサイクルのシーケンス

設定の初期化は 2 段階で進行します。DB 接続前にブートストラップ設定を検証し、DB マイグレーション完了後に実行時ストアを接続して完全なリコンサイルを実行します。全体の起動順序は[起動ライフサイクル](startup-lifecycle.md)と連動しています。

### resolveAppRuntime と設定の事前読み込み

`Application` 生成前に、`resolveAppRuntime()` が次の順序で設定を組み立てます。

```text
1. createAppConfig()               主設定ファイルとカスタムデプロイソースで AppConfig を生成
2. config.loadAll()                deployment 層のスナップショットを読み込み
3. 組み込みルールと config 登録      drive/caching/backup/database の規約を登録し、bootstrap セクション config を自動登録
4. defaultConfigs とルールの統合    server/config/index.ts の既定値・env・fields・writable・検証関数を統合
5. registerPluginConfigVariants()  プラグインが configVariants で宣言した動的エントリ変種を統合
6. loadSectionEnvironment()        宣言済み env マッピングに従って環境変数を解決し env 層へ反映
7. store.type フォールバック判定    @nocobase/app-plugin-config または既定 DB 接続がない場合、既定の database を none へ降格
8. prepareRuntimeDatabaseDrivers() （任意）有効な DB 方言の実行時ドライバーを検証・準備
```

`config` セクションはランタイムが `defineConfigStoreSettings`（`bootstrap: true`）で自動登録するため、`server/config/index.ts` に手動で重複宣言しないでください。

### 段階検証・ストア接続と早期読み取り警告

`Application.startServiceProviders()` 内では、プロバイダー群と設定が次の順序で連携します。

```text
1. validateConfig({ storeIndependent: true })
   └─ ストア非依存のルールを検証。bootstrap: true セクションの error のみ起動を停止
2. registerProviders()
   └─ 全プロバイダーの register() を実行（この時点ではストア未接続）
   └─ ここで writable ルールを持つセクションを読むと earlyReads に記録
3. @nocobase/app-server/database を最初に boot
   └─ 既定 DB 接続を確立しマイグレーションを実行（configEntries/configMeta/configNodes テーブルを用意）
4. afterFirst コールバック：attachConfigStore() + registerLocales()
   └─ 選択された ConfigStore を生成しスナップショット読込・全体検証・初期有効値の確定を実行
   └─ earlyReads があれば CONFIG_READ_BEFORE_STORE 警告を発行
5. 残りのプロバイダーを boot → ルート登録 → startAll() → readyAll()
6. subscriptionIssues() チェック
   └─ apply: 'live' かつ liveMode: 'subscribe' なのに subscribe() リスナー未登録のセクションがあれば警告
```

書き込み可能な設定に依存するサービスは `register()` で値をキャッシュせず、`boot()` またはリクエスト処理時に `app.config` から読み取ってください。

## ライブ更新とリコンサイルエンジン

実行時の設定更新、リモートリビジョンの再読み込み、設定ファイルプレビューはすべて `AppConfig` 内部のリコンサイルエンジンを通過し、並行実行時の整合性を保ちます。

### compose・diff・reconcile パイプライン

リコンサイルは次の 3 段階で実行されます。

1. **Compose（候補生成）**：`defaults`・`deployment`・最新 `store` スナップショット・`env`・`runtime` を統合して目標設定 `desired` を構築します。対応する宣言がない孤立エントリやブートストラップ／非リーフへの保存値はスキップして `CONFIG_STORE_ORPHAN` 警告を出し、復号できない暗号化エントリは `CONFIG_STORE_UNSEALABLE` 警告を出して下位層へフォールバックします。
2. **Diff（差分分類）**：稼働中の `current` と `desired` を比較し、各パスの `apply` ポリシーと起動時の環境変数スナップショットに基づいて 3 系統へ振り分けます。
   - `applied`：即座にインプレース反映されるパス
   - `pendingRestart`：現在のインスタンス再起動後に反映されるパス
   - `pendingRestartAll`：クラスター全インスタンスの再起動後に反映されるパス
3. **Reconcile（原子切替と通知）**：すべての書き込みと再読み込みは内部キュー `enqueue()` で直列化され、並行する `reload()` は末尾 1 回分に集約されます。`current` を原子的に差し替えた後、実際に変化した名前空間のみ `subscribe(namespace, listener)` コールバックを発火します。コールバック内は `AsyncLocalStorage` でガードされており、`reload()`・`update()`・`attachStore()` の再入呼び出しを拒否します。

### 反映モード・遷移二重検証と動的エントリ隔離

ライブ更新時の破損を防ぐため、次の 4 つの保護機構が組み込まれています。

- **強制再起動判定**：ルールが `restart` / `restart-all`、セクションが `bootstrap: true`、起動後に環境変数が変化した、またはパスが「オブジェクト ↔ スカラー」の構造変化を起こした場合、必ず `pendingRestart` / `pendingRestartAll` に分類されます。
- **遷移二重検証（`validateTransition`）**：書き込み確定前に、完全な `desired` だけでなく「ライブ反映分＋未反映の旧再起動待ち値」を合成した過渡状態 `nextCurrent` も検証し、未再起動の設定に依存するライブ更新を未然に防ぎます。
- **動的エントリの全体置換（`expandEntryChanges`）**：`mailers.<name>` や `auth.authenticators.<name>` のような動的エントリで識別子（`type` 等）を切り替える際は、`{ op: 'set', path: '<group>.<name>', value: fullEntry }` としてエントリ全体を書き込む必要があります。エンジンが自動でリーフ展開・旧変種リーフの掃除・暗号化再判定・`config.locked` チェックを行います。
- **破損エントリの隔離（`dynamicEntries.isolated: true`）**：`isolated: true` を有効化した動的エントリ群では、既存の破損エントリによる検証エラーが警告へ降格され、起動全体や無関係なエントリの編集を妨げません（ただし新規の不正な書き込みは引き続き拒否されます）。

## マスキング保護と実行時ストアの安全性

機密値がログ・エラーメッセージ・コピー先フィールドへ漏洩しないよう、表示層と永続化層の両面で防御を行っています。

### 4 層マスキングとパス折りたたみ

`items()`、`layers()`（既定 `redacted: true`）、CLI 出力、検証診断では次の 4 層でマスキングします。

1. **明示宣言層**：セクションの `secret` パターン、`secret: true` の `env` マッピング、`defineConfigVariant` で `secret: true` とした変種フィールド。
2. **名称ヒューリスティック層（`isSecretPath()`）**：`password`・`secret`・`token`・`apiKey`・`privateKey` などの機密語を含むセグメントを自動判定します。`publicKey`・`primaryKey`・`foreignKey`・`sortKey`・`partitionKey`、AI トークン数（`maxTokens` などの `*Tokens`）、有効な動的エントリのルート、`fields` で明示的に `secret: false` とした厳密パスは自動除外されます。
3. **接続文字列マスキング層（`redactConnection()`）**：URL 資格情報（`user:pass@host`）、`jdbc:` URI、クエリパラメーター、SQL Server セミコロン形式、ADO / ODBC、`libpq` 形式の認証情報を自動マスクします。
4. **コピー追跡層（`secretCopies`）**：長さ 4 以上の機密値が別パスへコピーされた場合も表示時に `[redacted]` へ伏せます。`validateCandidate()` はカスタム検証関数のエラー文からも機密値を除去します。

マップ全体が機密扱いとなるノードでは、`publicPath()` が子パスを最寄りの公開親パスへ折りたたみ、資格情報を含み得るキー名自体が露出するのを防ぎます。なお、`requiresSealing()` は 1〜3 層のみを参照し `secretCopies` を意図的に除外しています。

### DB ストアの暗号化・楽観ロックと書き込み制限

`@nocobase/app-plugin-config` の既定データベースストアは 3 つの内部テーブルで動作します。

| テーブル名 | 役割 |
| --- | --- |
| `configEntries` | ドット区切りパスごとのリーフ上書き値（平文は `value`、暗号文は `sealedValue`）と `updatedAt` / `updatedBy` |
| `configMeta` | 単一行（`id = 'store'`）で単調増加する `revision` を保持し、トランザクション内で行ロックして書き込みを直列化 |
| `configNodes` | 各インスタンスのハートビート、`storeRevision`、`deploymentRevision` / `envRevision` ハッシュ、再起動待ちパス、最新エラー |

セキュリティと容量の上限は次のとおりです。

- **パス紐付け AES-256-GCM 暗号化**：`requiresSealing()` が真となるパスは、保存前に `secretsServiceToken` で `purpose: '@nocobase/app-plugin-config/entry'` かつ `aad: [path]`（追加認証データ）として暗号化され、別パスへの暗号文移設を防ぎます。`secrets.keys` 未準備で暗号化読み書きを行うと `CONFIG_SECRET_REQUIRES_SEALED_STORE` となります。個別行の復号失敗（`keyMismatch`・`corrupted`・予期しない `plaintext`）は起動を止めず、`CONFIG_STORE_UNSEALABLE` 警告を出して下位層へフォールバックします。
- **CAS 楽観ロック**：すべての `app.config.update()` に `expectedRevision` が必須です。他インスタンスやマイグレーションが先に `configMeta.revision` を進めていた場合、最新リビジョン付きの `CONFIG_REVISION_CONFLICT` で拒否されます。
- **パスと容量の上限**：保存エントリ上限 `2000` 件（`maxConfigStoreEntries` 超過で `CONFIG_STORE_FULL`）、1 値あたり JSON 換算 `64 KiB`（65,536 バイト超過で `CONFIG_VALUE_TOO_LARGE`）、パス形式 `/^[A-Za-z0-9_-]+(?:\.[A-Za-z0-9_-]+){0,15}$/u` かつ `300` 文字以内。オブジェクト書き込みは `dynamicEntries` 宣言配下の展開時のみ許可されます。

## マルチインスタンス同期と拡張ポイント

複数インスタンス構成では、あるノードが共有ストアへ書き込んだ変更を他ノードへ伝播させ、設定ドリフトや再起動待ちを可視化します。外部設定センターや運用基盤と統合する場合は、コンテナトークンから各アダプターを差し替えられます。

### ConfigSyncService・ノード状態と再起動調整

`@nocobase/app-plugin-config` は 2 つの協調サービスを登録します。

- **`ConfigSyncService`**：
  - `update()` 成功後に `configNotifierToken` 経由で設定値を含まない `{ revision, nodeId }` イベントを発行します。受信ノードは自身の `nodeId` を無視し、他ノードの新リビジョンを受け取ると `app.config.reload()` を呼び出します。
  - 既定通知器 `inProcess` は `sharing: 'local'` です。オンラインノードが複数ある状態でローカル通知器のまま運用すると、`config status` が `CONFIG_NOTIFIER_LOCAL` 警告を出します。
  - フォールバックポーリングは既定 `30000` ms（`config.sync.pollIntervalMs`、`0` で無効）で実行されます。
  - 各ノードは 60 秒ごとに `configNodes` へハートビートを更新し、3 分超過（`configNodeOfflineAfterMs`）でオフライン判定、24 時間経過した古い行は自動削除されます。ノードごとに `deploymentRevision` と `envRevision`（`config.node` 除外）のハッシュを記録し、静的設定のドリフトを検出します。
- **`ConfigCapabilityProvider`**：
  - `app.config` に `toApiError()`（設定・ストア系エラーを標準 `ApiError` へ変換）と `requestRestart()` を組み込みます。
  - `requestRestart({ scope: 'auto' })` はオフラインノードを除外し、オンラインノードのいずれかに `pendingRestartAll` があれば `'all'`、それ以外は `'rolling'` を選んで値を含まない `config.restart` 監査イベントを記録します。オーケストレーター未登録時は `CONFIG_RESTART_UNAVAILABLE` を送出します。

### カスタムストア・通知器・再起動オーケストレーターの登録

`@nocobase/app-server/config` は `ServiceProvider.register()` から利用できる 4 つのトークンを公開しています。

| トークン | 役割 | 選択設定キー |
| --- | --- | --- |
| `configStoreRegistryToken` | カスタム `ConfigStore` ファクトリの登録（`requiresDatabase`、`createNodeStatusReader`、ストア側の `supportsSecrets` / `shutdown()` に対応） | `config.store.type` |
| `configNotifierRegistryToken` | インスタンス間通知アダプター（Redis Pub/Sub、Nacos 監視等）の登録（`{ sharing: 'shared' }` を宣言） | `config.notifier.adapter` |
| `restartOrchestratorToken` | プロセスマネージャー、Kubernetes、App Host 等の再起動フック連携 | `app.config.requestRestart()` から呼び出し |
| `configNodeStatusReaderToken` | 有効ストアが自動バインドし、`pnpm nocobase config status` のオフライン参照に利用 | 有効な `config.store.type` に連動 |

以下は、サーバープラグインの `ServiceProvider.register()` で外部設定センター（例として Nacos）のカスタムストアと共有通知器を登録する例です。

```ts
import type { ConfigChange, ConfigStore, ConfigStoreSnapshot } from '@nocobase/config';
import {
  configNotifierRegistryToken,
  configStoreRegistryToken,
  type ConfigChangeListener,
} from '@nocobase/app-server/config';
import { ServiceProvider } from '@nocobase/service-provider';

export class NacosConfigProvider extends ServiceProvider {
  override register(): void {
    const stores = this.app.container.resolve(configStoreRegistryToken);
    stores.register(
      'nacos',
      ({ settings }) => {
        const client = createNacosClient(settings.store);
        return {
          name: 'nacos',
          shared: true,
          // 外部バックエンドで暗号化保存を扱わない場合は false、
          // 保存前に secretsServiceToken で暗号化する場合は true にします。
          supportsSecrets: true,
          async read(): Promise<ConfigStoreSnapshot> {
            return client.readSnapshot();
          },
          async write(changes: readonly ConfigChange[], options) {
            return client.compareAndSwap(changes, options);
          },
          async shutdown() {
            await client.close();
          },
        } satisfies ConfigStore;
      },
      { requiresDatabase: false },
    );

    const notifiers = this.app.container.resolve(configNotifierRegistryToken);
    notifiers.register(
      'nacos',
      ({ namespace, config }) => {
        const subscriber = createNacosListener(namespace, config);
        return {
          publish: (event) => subscriber.publish(event),
          subscribe: (listener: ConfigChangeListener) => subscriber.subscribe(listener),
          shutdown: () => subscriber.close(),
        };
      },
      { sharing: 'shared' },
    );
  }
}
```

`config.yml` で `config.store.type: nacos` と `config.notifier.adapter: nacos` を指定すれば、上位のセクション宣言・マスキング・リコンサイルエンジン・各設定ルートを変更せずに差し替えられます。

## ブラウザー注入とクライアント分離

サーバーとブラウザーは異なる信頼境界にあります。NocoBase 3 はサーバー側の機密情報がクライアントへ漏れないよう厳格に分離しつつ、ビルド時の静的環境変数に依存せずデプロイ先パスを動的に供給します。

### HTML 実行時設定注入とヘッド事前レンダリング

SPA サーバーハンドラーはエントリー HTML を返す際、XSS エスケープ済みの `<script id="nocobase-runtime-config" type="application/json">` を埋め込みます（`window` オブジェクトへのグローバル公開は行いません）。

```json
{
  "version": 1,
  "config": {
    "app": { "basePath": "/main", "title": "Acme Workspace" },
    "api": { "baseURL": "/main/api" },
    "systemSettings": { "entry": "sidebar" },
    "layout": { "sidebarVariant": "sidebar" }
  },
  "public": {
    "i18n": { "defaultLocale": "ja-JP" },
    "app": { "displayName": "Acme Workspace", "version": "1.0.0" },
    "auth": { "emailAndPassword": { "disableSignUp": false } }
  }
}
```

- **`config` ペイロード**：`server/config/client.ts` の全体と、実行時に解決された `app.basePath` / `api.baseURL` を含みます。これにより同一の `dist/` ビルドを任意の `APP_BASE_PATH` で再ビルドなしに稼働できます。あわせて `client.app.title`・`favicon`・`og:image` が `<head>` に事前レンダリングされます。
- **`public` ペイロード**：各サーバーセクションの `defineAppConfig({ public: [...] })` に明示列挙されたリーフパスと、ランタイムが付与する `i18n.defaultLocale`・`app.displayName`・`app.version` のみを含みます。同じパスを `public` と `secret` の両方に指定すると起動検証でエラーとなります。

### クライアント 2 系統アクセスと開発時チェック

ブラウザー側の `@nocobase/app-client` は注入 JSON を 2 つの独立したアクセサーへ分離します。

- **`app.config.get(path)`**：アプリの `client/config/` 既定値とサーバー注入 `config`（`client.*`）をマージして読み取ります。開発モードでは、サーバー `public` 空間のキーを `app.config.get()` で読むと即座に例外を投げ、系統の取り違えを防ぎます。
- **`app.config.public.get(path)`**：サーバー公開の `public` ペイロードを読み取り専用で取得し、`PublicAppConfig` のモジュール拡張で型補完を得られます。開発モードで未公開キーを読むと警告が出力されます。

## 関連ドキュメント

- アプリ開発でのカスタム設定データ管理：[カスタム設定](../app/configuration.md)
- プラグインでの設定ファクトリ・変種・移行処理：[設定拡張](../plugins/extensions/configuration.md)
- 運用向けの `config.yml` 設定とキーローテーション：[アプリ設定](../../manual/operations/configuration.md)
- 既定テンプレートの全セクション・環境変数・エラーコード：[設定リファレンス](../reference/configuration.md)
- サーバー／クライアント全体の起動順序：[起動ライフサイクル](startup-lifecycle.md)
