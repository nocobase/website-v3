---
title: 設定読み込みの仕組み
metaDescription: "NocoBase 3 の設定システムの中核アーキテクチャを解説します。階層マージと動作形態、2 段階起動と早期読み取りの制約、安全なホットリロードと暗号化ストレージ、マルチインスタンス同期、ブラウザーの 2 系統分離、およびカスタムストアと通知の拡張ポイントを網羅します。"
---

NocoBase 3 の設定システムは、連携する 4 つのレイヤーで構成されています。`@nocobase/config`（下層のマージ、ソース読み込み、ストア抽象）、`@nocobase/app-server/config`（宣言規約、リコンサイルエンジン、マスキング、拡張ポイント）、`@nocobase/app-plugin-config`（既定のデータベースストアとマルチインスタンス同期）、および `@nocobase/app-client`（ブラウザー側の 2 系統分離）です。

> [!TIP]
> このページは、内部メカニズムを理解したい開発者や、カスタムの設定ストアおよび通知アダプターを拡張したい開発者向けです。アプリやプラグインで設定を記述する手順は [サーバー設定](../app/server/configuration.md) と [プラグインの設定拡張](../plugins/extensions/configuration.md) を、デプロイ時の運用ガイドは [アプリ設定](../../manual/operations/configuration.md) を、組み込みセクション、容量上限、エラーコード一覧は [設定リファレンス](../reference/configuration.md) を参照してください。

## 階層モデルと動作形態

設定システムは「コード規約」「デプロイ基準値」「実行時上書き」「環境変数による接収」を明確な階層に分離し、各パスの権限境界をコード宣言であらかじめ規定します（運用側は環境変数や `config.locked` で制限を強化することはできますが、緩和することはできません）。

::figure config-layers | NocoBase 3 の設定レイヤーと所有権

### 3 種類のパス権限と 2 つの動作形態

- **3 種類のパス権限**（図の左側カードに対応）：
  - **ブートストラップ項目（`bootstrap: true`）**：DB 接続前に準備が必要な基盤パラメーター（`config`、`database`、`secrets`、`server`、`snowflake`）。**常に読み取り専用**であり、デプロイファイルまたは環境変数からのみ供給できます。
  - **通常項目（既定で読み取り専用）**：一般的なデプロイパラメーターであり、実行時ストアには格納されません。
  - **書き込み可能項目（`writable`）**：管理者が管理画面または CLI からオンラインで変更し、実行時ストアへ永続化できるパラメーターです。
- **2 つの動作形態**（図の下部に対応）：
  - **動的と静的の分離（既定 `config.store.type: database`）**：運用担当者が `config.yml` と環境変数で基準値とブートストラップ項目を管理し、管理者がオンライン変更した書き込み可能項目はデータベースへ保存されてインスタンス間で同期されます。既定値へ戻すか `unset` すると自動的に下位層へフォールバックします。
  - **純粋な静的モード（`config.store.type: none`）**：実行時ストアを無効化し、すべての管理設定ページを読み取り専用に切り替えます。設定がすべてデプロイファイルと環境変数へ集約されるため、厳格な GitOps に適しています。

### 5 層マージ順序とルール

図に示した通常デプロイの 4 層に加えて、フレームワークは組み込みホストやテスト専用のプロセス内第 5 層 `runtime`（`overrideRuntimeValues()`）を備えています。5 つの層は下位から上位へ順にマージされ、上位層が下位層を上書きします。

| 層 | 提供元 | 適用範囲 |
| --- | --- | --- |
| **1. `defaults`** | プラグインの `defineServerPlugin({ config })` およびホストの `server/config/*.ts` | コード上の初期既定値と規約 |
| **2. `deployment`** | `config.{yml,yaml,toml,json}`、`APP_CONFIG_FILE`、カスタム `loadDeployment` ソース | 静的なデプロイ基準値 |
| **3. `store`** | 実行時設定ストア（既定は `database`、外部設定センターへ差し替え可能） | オンライン保存された書き込み可能項目の上書き値 |
| **4. `env`** | 各セクションの `env` で明示的にマッピング宣言された環境変数 | 永続層の中で最優先。接収された項目は管理画面で読み取り専用化 |
| **5. `runtime`** | 起動前に `app.config.overrideRuntimeValues()` で注入するメモリ上の値 | 現在のプロセス内のみで有効、ディスクへ永続化しない |

マージは次の 3 つの基本ルールに従います。

- **プレーンオブジェクトは再帰マージ、スカラーと配列は全体置換**：オブジェクト内の子キーを上書きしても同階層の既定値は維持されますが、配列を上書きすると配列全体が置き換わります。
- **環境変数は明示宣言されたもののみ有効**：セクションの `env` にマッピングが宣言された変数だけが読み込まれます。YAML / TOML / JSON ファイル内の `${VAR}` は常にリテラル文字列として扱われ、自動展開されません（`config check` が警告します）。
- **設定ファイルと `.env` の自動検出**：単体プロセスモードでは `.env < .env.local < process.env` の順で環境変数を自動読み込みし（`.env` 内では `${VAR}` の展開に対応）、設定ファイルは `APP_CONFIG_FILE` または `config.yml`、`config.yaml`、`config.toml`、`config.json` の順に探索します。組み込みホストモードではホストから明示的に渡された `env` とデプロイソースのみを消費します。

## 2 段階起動と早期読み取りの境界

既定の設定ストアが業務データベース上に置かれるため、設定の読み込みは [起動ライフサイクル](startup-lifecycle.md) のフェーズバリアと連携して 2 段階で進行します。

1. **フェーズ 1（DB 接続前、ブートストラップ設定の準備）**：`deployment` 層を読み込んで `bootstrap` セクション `config` を自動登録 → プラグインの `config`（`replaces` を含む）とホストの `server/config` 上書きを解決して `configVariants` を統合 → 宣言に従って `env` 層を解析 → ブートストラップ検証を実行（`bootstrap` セクションのエラーのみ起動を中断）→ 全プロバイダーの `ServiceProvider.register()` を実行。
2. **フェーズ 2（テーブル準備後、ストア接続と全体リコンサイル）**：データベースプロバイダーが最初に `boot()` してマイグレーションを完了（`configEntries` / `configMeta` / `configNodes` を用意）→ `afterFirst` スロットで実行時設定ストアを接続し、全量スナップショットを読み込んで全体検証を実行 → `register()` で書き込み可能セクションを誤読していた場合は早期読み取り警告を出力 → 残りのプロバイダーを順次 `boot()` し、ルートを組み立てて購読チェックを完了。

設定を利用する開発者は、次の 2 つの原則を必ず守ってください。

1. **`ServiceProvider.register()` 内で書き込み可能セクションを読み取らない**：この時点ではデータベースストアが未接続のため、オンライン上書きが反映されない古い値を取得してしまううえ、ストア接続時に `CONFIG_READ_BEFORE_STORE` 警告が発生します。書き込み可能設定は必ず `boot()` またはリクエスト処理時に読み取ってください。
2. **`liveMode` の既定値は `'read-on-use'`**：業務処理で使用するたびに `app.config.get()` を読み取る実装であれば、購読コードを書かなくてもホットリロードが自動的に反映されます。サービス内部で常時接続、クライアントインスタンス、タイマーをメモリキャッシュしている場合にのみ `liveMode: 'subscribe'` を明示宣言し、`boot()` で購読、`shutdown()` で解除してください。起動チェックは `'subscribe'` を明示宣言しながらリスナー未登録のセクションに対してのみ漏れ警告を出します。

## ホットリロード、ストアの安全性、マルチインスタンス同期

### 3 段階リコンサイルとクラッシュ防止保護

すべての実行時書き込みとリモート再読み込みは、直列キュー経由で **Compose → Diff → Reconcile** パイプラインを原子的に通過します。

1. **Compose（候補ビューの合成）**：5 層のデータを統合して候補ビューを生成します。ストア内に廃止済みパスや鍵変更により復号できないエントリが残っていても起動は止めず、`CONFIG_STORE_ORPHAN` / `CONFIG_STORE_UNSEALABLE` 警告を記録して下位層の値へ安全にフォールバックします。
2. **Diff（反映ポリシー別の分類）**：各パスの `apply` 宣言に基づき、即座に反映される `applied`、現在ノードの再起動が必要な `pendingRestart`、クラスター全体の再起動が必要な `pendingRestartAll` へ振り分けます（`bootstrap` 項目、起動後の環境変数ドリフト、オブジェクトとスカラー間の構造変化は強制的に再起動待ちへ分類されます）。
3. **Reconcile（原子切替と通知）**：有効スナップショットを原子的に差し替えた後、変化があった名前空間のみに `subscribe()` リスナーを発火します（再入デッドロックを防ぐため、リスナー内から `update()` や `reload()` を逆呼び出しすることは禁止されています）。

オンライン変更による稼働中クラッシュを防ぐため、エンジンには 2 つの重要な保護機能が組み込まれています。

- **過渡状態の二重検証**：書き込み前に最終的な目標ビューだけでなく、「即座に反映される `live` 変更 + 再起動まで残る旧 `restart` 値」からなる過渡状態も検証し、半反映状態が不整合を起こすのを防ぎます。
- **破損した動的エントリの隔離**：名前付きエントリ群で `dynamicEntries.isolated: true` を有効化している場合（複数の認証器やメール送信器など）、既に存在する単一の破損レコードは警告へ降格され、アプリ全体の起動や他の正常エントリの修復を妨げません。同時に、新規に送信された不正な書き込みは引き続き厳格に拒否されます。

### 自動マスキングと暗号化ストレージ

- **多層防御マスキング**：API レスポンス、CLI 出力、検証エラーにおいて、システムは次の 3 種類の機密情報を自動的にマスクします。`secret: true` と明示宣言されたフィールド、機密語に一致するパス（`password`、`secret`、`token`、`apiKey` など。ただし `publicKey`、`*Tokens`、明示的な `secret: false` パスは自動除外）、およびデータベース / URL 接続文字列の資格情報です。あわせて検証器のエラー文に含まれる機密値の漏洩も遮断します。
- **データベース暗号化と楽観ロック**：`@nocobase/app-plugin-config` は次の 3 つの内部テーブルで実行時設定を永続化します。

| テーブル名 | 役割 |
| --- | --- |
| `configEntries` | ドット区切りパスごとにリーフの上書き値（平文は `value`、暗号文は `sealedValue`）と更新者を保存 |
| `configMeta` | 単一行でグローバル単調増加の `revision` を管理し、トランザクション内でロックして書き込みを直列化 |
| `configNodes` | マルチインスタンスのハートビート、適用済み `storeRevision`、静的設定ハッシュ、再起動待ち項目を記録 |

機密パスはデータベース保存前にアプリのマスターキー（`secrets.keys`）を用いて **完全な設定パスへ紐付けた AES-256-GCM** で暗号化され、別パスへの暗号文流用を防ぎます。すべての書き込みには楽観ロック `expectedRevision` が必須であり、並行競合時は即座に `CONFIG_REVISION_CONFLICT` を返します。容量のハード上限と全エラーコード一覧は [設定リファレンス](../reference/configuration.md) を参照してください。

### マルチインスタンス同期と再起動調整

- **軽量ブロードキャストとポーリングのフォールバック**：書き込みを確定したノードは、通知器を通じて `{ revision, nodeId }` という軽量イベントのみを配信し（**設定値は一切含まない**）、受信した他ノードが `reload()` を呼んで最新スナップショットを取得します。既定では組み込みのローカル `inProcess` 通知器と 30 秒間隔のポーリング（`config.sync.pollIntervalMs`）が組み合わされており、クラスター構成では共有通知アダプターを接続することで秒単位の同期を実現できます。
- **ドリフト検出と再起動編成**：各ノードは定期的にハートビートとノード識別子を除外した `deployment` / `env` ハッシュを報告するため、運用担当者は `pnpm nocobase config status` で静的ファイルや環境変数のドリフトを一目で把握できます。再起動オーケストレーターが接続されている場合、`app.config.requestRestart({ scope: 'auto' })` がオンラインノードの状態に応じてローリング再起動か全体再起動かを自動選択します。

## ブラウザー分離とカスタム拡張ポイント

### ブラウザー実行時注入と 2 系統分離

サーバーが SPA の初回 HTML を返す際、制御された実行時設定を XSS エスケープして `<script id="nocobase-runtime-config" type="application/json">` へ埋め込み（`window` へグローバルオブジェクトを露出しない）、次の 2 つのチャネルへ厳格に分離します。

- **`config` チャネル（シェル設定）**：`server/config/client.ts` の外観およびレイアウト上書きと、実行時に導出された `app.basePath`、`api.baseURL` を格納します。これにより、**同一の `dist/` ビルド成果物を再ビルドなしで任意の `APP_BASE_PATH` 配下にデプロイして稼働できます**。ブラウザー側では `app.config.get()` を通じて `プラグイン client config < ホスト client/config/ < サーバー client.*` の順でマージ取得できます（`ClientAppConfig` による型安全に対応）。
- **`public` チャネル（サーバー公開ホワイトリスト）**：サーバーフィールドで `public: true`（またはトップレベルの `public` リスト）を明示許可した安全なパスと、`i18n.defaultLocale`、`app.displayName`、`app.version` のみを含みます。`secret: true` とはコンパイル時および実行時の両方で排他です。ブラウザー側では `app.config.public.get(path, defaultValue?)` からのみ読み取れ、誤って `app.config.get()` で公開パスを読むと開発モードで即座に例外が発生します。

初回注入 JSON の全体形式とフロントエンド側の利用方法は [クライアント設定](../app/client/configuration.md) を参照してください。

### カスタムストア、通知器、再起動オーケストレーター

外部設定センター（Nacos や Consul など）やホスティング基盤の再起動編成機能と連携する場合でも、上位の規約、マスキング、リコンサイルエンジンを変更する必要はありません。サーバープラグインの `ServiceProvider.register()` 内で次のコンテナトークンから実装を登録するだけです。

| コンテナトークン | 拡張の責務 | 対応する設定キー |
| --- | --- | --- |
| `configStoreRegistryToken` | カスタム `ConfigStore` バックエンドファクトリを登録（`read` / `write` / `supportsSecrets` / `shutdown`） | `config.store.type` |
| `configNotifierRegistryToken` | インスタンス間変更通知アダプターを登録（`{ sharing: 'shared' }` を宣言） | `config.notifier.adapter` |
| `restartOrchestratorToken` | プロセスマネージャーや Kubernetes の再起動編成を連携 | `app.config.requestRestart()` から呼び出し |
| `configNodeStatusReaderToken` | 有効ストアに連動して自動バインドされ、`config status` のオフライン状態照会に利用 | `config.store.type` に連動 |

カスタムストアと共有通知器を登録する最小構成は次のとおりです。

```ts
import {
  configNotifierRegistryToken,
  configStoreRegistryToken,
} from '@nocobase/app-server/config';
import { ServiceProvider } from '@nocobase/service-provider';

export class ExternalConfigProvider extends ServiceProvider {
  override register(): void {
    this.app.container.resolve(configStoreRegistryToken).register(
      'nacos',
      ({ settings }) => createNacosStore(settings.store), // ConfigStore を実装
      { requiresDatabase: false },
    );

    this.app.container.resolve(configNotifierRegistryToken).register(
      'nacos',
      ({ namespace, config }) => createNacosNotifier(namespace, config),
      { sharing: 'shared' },
    );
  }
}
```

その後、`config.yml` で `config.store.type` と `config.notifier.adapter` に `'nacos'` を指定すれば切り替えが有効になります。

## 関連ドキュメント

- アプリ側での設定宣言と読み取り：[サーバー › 設定](../app/server/configuration.md)、[クライアント › 設定](../app/client/configuration.md)
- プラグインのテンプレート不要設定、動的変種、マイグレーション：[プラグイン開発 › 設定拡張](../plugins/extensions/configuration.md)
- 本番運用の `config.yml` とマスターキーのローテーション：[マニュアル › アプリ設定](../../manual/operations/configuration.md)
- 既定テンプレートの全 29 組み込みセクション、容量上限、エラーコード：[設定リファレンス](../reference/configuration.md)
- サーバーの 2 段階起動とフェーズバリア：[起動ライフサイクル](startup-lifecycle.md)
- プラグインの 3 ランタイム設定と提供内容のアセンブリ：[プラグインのアセンブリ仕組み](plugin-assembly.md)
- マネージドモードでのオンライン設定プレフライト公開：[App Host ホスティングアーキテクチャ](app-host.md)
