---
title: ビルド成果物、インスタンス管理、デプロイ拡張
metaDescription: ビルド成果物とバージョンの公開管理、ホスト型アプリインスタンスの作成と運用、バージョン公開拡張とデプロイフック、plugin eject によるページと API ルートの上書きを説明します。
---

ビルド成果物から変更不可の子アプリバージョンを公開し、実行ノード上でホスト型インスタンスを作成・運用する手順と、`@nocobase/app-plugin-deployment` の公開フックやルート上書きによる拡張方法を説明します。

## ビルド成果物の管理

### アプリパッケージ、バージョン、成果物

`package.json.name` がアプリパッケージを識別します。バージョンは変更不可の配布単位、成果物はアップロードするアーカイブです。1 パッケージに複数バージョンを持て、1 バージョンから複数インスタンスを作れます。

開発プロジェクトを作る `sub-app` テンプレートと、配置するビルド済みバージョンは別です。

### 成果物をアップロードして公開する

子アプリで実行します。

```bash
pnpm nocobase deploy artifact upload --build --yes
```

初回はパッケージも作成します。画面を使う場合は `pnpm build --tar` で `storage/exports/dist.tar.gz` を生成し、Main の **System settings → Deployment management → Build artifacts** で **Upload build artifact** を選択します。名前、バージョン、検証結果を確認して送信します。

公開だけではインスタンスは作成・更新されません。変更したコードは新しいバージョンにし、旧成果物を削除して同じ番号で置き換えないでください。

![アップロードした child-app パッケージに、公開済みバージョンと関連インスタンス数が表示されます。](https://static-docs.nocobase.com/v3/core/multi-app/hd-build-artifacts.png)

### ビルド情報と設定項目を確認する

バージョン詳細で OS、CPU、libc、Node.js、DB ドライバー、SSO 依存関係、設定例、変数宣言を確認します。これらの宣言が作成フォームに反映されます。

不足するドライバーやプラグインは子アプリに追加・登録して再ビルドします。インスタンス設定の変更では依存パッケージを追加できません。DB、アップロード、秘密情報、インスタンスの `config.yml` は成果物に含めません。

![バージョン詳細でビルドの互換情報と関連インスタンスを確認します。](https://static-docs.nocobase.com/v3/core/multi-app/hd-artifact-version.png)

### 同じバージョンから複数インスタンスを作る

バージョンやパッケージの追加メニューで **Create application instance** を選び、別々の ID、名前、ノード、DB、設定を指定します。SSO 資格情報もインスタンスごとに発行されます。

同じコードを再ビルドせず繰り返し配置できます。手順は下の[バージョンとノードを選んで作成する](#バージョンとノードを選んで作成する)を参照してください。

### 関連するインスタンスを確認する

パッケージの **Application instances** タブで配置状況を確認し、詳細で実際のバージョンを照合します。更新可能の表示は更新完了を意味しません。実行状態と操作記録で判断します。

### バージョンを非推奨・復元・削除する

追加メニューから古い版を非推奨にできます。実行中のインスタンスは停止しません。復元すると再び利用できます。

削除前に参照を確認します。CLI では `artifact delete 0.0.1 --confirm-delete 0.0.1 --yes` のように対象を再指定します。実際の番号に置き換え、不要と確認してから実行してください。サーバーの参照・状態チェックは引き続き適用されます。成果物削除はインスタンス削除の代わりにはなりません。

## アプリインスタンスの管理

### バージョンとノードを選んで作成する

**System settings → Deployment management → Application instances** の **Create instance**、または成果物バージョンの追加メニューから開始します。

パッケージ、バージョン、利用可能なノード、表示名、固有 ID を選び、DB、設定、初期管理者、プラットフォーム接続を設定します。ID はパスに使われ、`main` は予約されています。

必須項目と互換性を確認して送信します。承認対象なら承認後に進みます。操作完了と正常な実行状態を確認してから実際にアクセスします。

![バージョン、実行ノード、データベースを選び、作成前にアクセス URL を確認します。](https://static-docs.nocobase.com/v3/core/multi-app/hd-create-instance.png)

### 状態を確認してアプリを開く

詳細に実際のバージョン、ノード、URL が表示されます。**Open application** で開き、保守操作は追加メニューから選びます。一般ユーザーはワークベンチを使います。

実行中はログインや業務機能の正常性を保証しません。初回、更新後、ログイン設定変更後は実際の画面を確認します。

![インスタンス一覧で実行状態と現在のバージョンを確認します。](https://static-docs.nocobase.com/v3/core/multi-app/hd-application-instances.png)

### 初期管理者を保存する

生成された管理者は **View and save** で権限を持つ人が確認・保存します。保存済みと確認すると Main はパスワードを保持しなくなります。CLI では取得できません。

初期管理者は初期化時のみ作成されます。初期設定の変更で既存パスワードはリセットされません。以後は子アプリのアカウント回復機能を使います。

![生成された管理者の資格情報を保存してから確認します。画像ではパスワードを非表示にしています。](https://static-docs.nocobase.com/v3/core/multi-app/hd-save-initial-admin.png)

### 名前と設定を変更する

追加メニューで変更する名前は表示名です。ID やアクセスパスは変わりません。

**Configuration** で有効値を確認・編集します。インストール後の DB 種類は変更できません。SSO 資格情報は Main が管理します。新しいドライバーやプラグインは対応した版を先に公開します。

変更内容とバックアップを確認して適用します。再起動が伴う場合は操作記録と実際の設定を確認してください。

![Configuration で実行条件と現在有効なインスタンス設定を確認します。](https://static-docs.nocobase.com/v3/core/multi-app/hd-instance-configuration.png)

### 起動・停止・再起動する

追加メニューから実行し、完了後に状態を更新します。停止してもデータと入口設定は保持されます。再起動は接続を中断するため、利用状況を考慮します。

入口の無効化はアクセス制御、停止はプロセス制御です。

### バージョンを更新する

[新しいバージョンを公開](#成果物をアップロードして公開する)してから更新を選びます。版、設定差分、変数、DB 要件を確認し、競合を解決してバックアップを確認します。

完了後に実際の版、ログイン、データ、主要操作を確認します。ダウングレードでは DB マイグレーションを戻せません。

### 承認を処理する

承認対象ノードでは、別の承認権限を持つ管理者が内容と影響を確認して承認・拒否します。申請者自身は承認できません。

ノード設定や状態が変わった場合は案内に従って再確認・再申請します。承認待ちは成功ではなく、承認回避のためにノードを変更してはいけません。

### 操作記録とログを確認する

インスタンスの **Deployment history** と全体の **Deployment records** で、操作の段階、エラー、デプロイログを確認します。**Logs** は実行中アプリの出力です。

調査にはインスタンス ID、操作 ID、時刻、エラーコードを記録します。保持期間やサイズ制限でログがない場合も、操作未実行とは限りません。

![Deployment records に各インスタンスの操作結果が集まります。](https://static-docs.nocobase.com/v3/core/multi-app/hd-deployment-records.png)

![デプロイログで展開、起動、有効化、完了の各段階を確認します。](https://static-docs.nocobase.com/v3/core/multi-app/hd-deployment-logs.png)

![実行ログでアプリの出力を確認し、問題を調べます。](https://static-docs.nocobase.com/v3/core/multi-app/hd-runtime-logs.png)

### 失敗を調べて中断した操作を回復する

ノード、互換性、DB 接続、必須変数、コールバック設定など、実際の原因をログから確認します。原因を直して元の操作の再試行・回復を使います。

タイムアウトや結果不明では、まず元の記録を照会します。同名で再作成したり操作ファイルを消したりせず、現在状態と承認規則に従って回復します。CLI については[子アプリの開発とデプロイ](develop-sub-apps.md#agent-と-ci-でデプロイする)を参照してください。

### 削除とデータ保持

対象 ID とバックアップを確認します。既定の削除は永続データを保持し、明示的な消去と追加確認を行った場合のみ対象データを削除します。保持は自動移行やワンクリック復旧を意味しません。

Main はアクセスを撤回してから実行リソースを除去します。失敗時は元の記録で確認します。外部接続アプリの稼働とデータは、元の運用者が管理します。

## デプロイ拡張とルートの上書き

`@nocobase/app-plugin-deployment` を組み込むホストアプリでは、バージョン公開時のトランザクションフック、独自ワークフローの認可、ホスト型プロキシアドレス変更の連携、およびデプロイ用ページ・API ルートの個別上書きを利用できます。

### バージョン公開拡張とデプロイフック

- **トランザクション内のバージョン確定フック（`onVersionCommit`）**：`DeploymentOptions` に `onVersionCommit` を指定すると、バージョンとミューテーション受領と同じ `DatabaseConnection` トランザクション内でアプリのカタログを更新できます。コールバックは `{ version, artifact }`（`version.packageId`、`version.version`、`artifact.portalPackages`）を受け取り、カタログ更新にはそのトランザクション接続のみを使用します。バージョン確定はアプリ単位で直列化され、例外を送出するとコミット内のすべての DB 変更がロールバックされて再試行可能になります。リプレイや同一ラベルでの同一内容の再公開ではコールバックがスキップされます。
- **ポータルパッケージ検出スナップショット（`artifact.portalPackages`）**：アーカイブのルート実行時依存関係のうち、マニフェストに `nocobase.portal` を宣言しているパッケージ一覧を保持します。空配列（`[]`）は完全スキャンでポータルがなかったことを示し、`null` は不明（検出以前のアーカイブまたは宣言された依存関係マニフェストの欠落）を示します。不明な場合は既存のカタログ項目を保持します。同じダイジェストを別のバージョンラベルでアップロードするとトランザクション内で不明なスナップショットを補完できますが、一度記録された配列は変更不可となり、保存済み成果物を直接公開する場合は記録済みのスナップショットがそのまま使われます。
- **ホスト認可によるデプロイ元登録（`registerOrigin`）**：ホスト独自のワークフローからキュー投入するデプロイ操作では、処理開始前に `deployment.registerOrigin(namespace, { subject, authorize })` でソースを登録し、投入時のオプションに `{ origin: { namespace, operation, objects } }` を渡します。固定サブジェクトに必要なプラグイン権限のみを付与し、システム操作とユーザー操作を分けて認可します。フックは `submit`、`approve`、`execute` の各段階で認可を再確認します。
- **ホスト型プロキシアドレスの変更**：稼働中のプロキシに対する明示的に許可されたソース付き設定変更では、サーバー側統合の `prepare` から `proxyUrl` を返せます。ユーザー変数に変更がない場合でも `prepare` が走るように `changesConfiguration(origin)` で対象操作を宣言し、`origin` と `previousIntegrationVariables` を参照します（受領やレスポンスにこれらの変数を含めないでください）。Deployment は Host の再試行に向けて `proxyUrl` を固定し、アクティベーショントランザクション内で確定します。

### デプロイページと API ルートの上書き

`plugin eject` を使うと、Deployment の個別ページや HTTP エンドポイントを `client/overrides/` と `server/overrides/` へコピーして上書きできます。

```bash
pnpm nocobase plugin eject @nocobase/app-plugin-deployment --list
pnpm nocobase plugin eject @nocobase/app-plugin-deployment deploymentPackages deploymentListPackages
pnpm nocobase plugin eject --check
```

ページには camelCase のルート名（例：`deploymentPackages`）、API ルートには OpenAPI の `operationId`（例：`deploymentListPackages`）を指定します。コピーを編集した後は `pnpm nocobase plugin eject --check` で検証してください。

- **クライアントページの上書き**：`@nocobase/app-plugin-deployment/client/page-kit/*` を利用してデータ取得と状態を維持します。一覧には `DeploymentListTable` に独自列を渡し、ライフサイクルや承認ダイアログには `DeploymentActionEditor` の `extendRequest` でアプリ固有の入力を追加できます。
- **サーバー API の上書き**：`@nocobase/app-plugin-deployment/server/route-kit` のガードとスキーマを使用します。管理ルートでは入力検証より前に `requireDeploymentSignIn` と `requireDeploymentPermission` を維持し、HTTP メソッド、パス、`operationId`、冪等性処理を保持してください。
- **Daemon 管理と HTTP プロトコルルート**：6 つの Daemon 管理ユニット（`deploymentIssueDaemonRegistration`、`deploymentGetDaemonRegistration`、`deploymentRevokeDaemonRegistration`、`deploymentUpdateDaemonPolicy`、`deploymentCheckDaemonAccess`、`deploymentRevokeDaemonCredential`）およびコピー可能な Daemon HTTP プロトコルルートも上書きできます。`deployment.nodes/manage` とチケット所有者・ノード範囲の確認を維持し、インストーラースクリプトは公開のままにし、`daemonDistributionOptions(app)` でマニフェスト・ターゲット解決・ダウンロードの認可と保存先を共有して route-kit の `noStoreDaemonDistribution` を適用します。WebSocket のアップグレードは引き続き Deployment が処理します。
