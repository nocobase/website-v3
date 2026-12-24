---
title: テナントアプリの開発と対応
metaDescription: Enterprise の tenant 機能でテナントアプリを作成・更新し、サインイン、ポータル権限、ユーザー上限を確認して、ステップ 4 の同期エラーに対処します。
---

Enterprise の `tenant` を使うと、ライセンス同期のコードを書かずに[マルチテナントプラットフォーム](overview.md)でホストするアプリを作成できます。プラットフォームサインイン用の `sub-app` も自動で有効になります。`sub-app` 単独ではライセンスは同期されません。

## テナントアプリを新規作成する

### ポータルの有無を選ぶ

Enterprise パッケージを取得できるよう npm レジストリを設定します。以下は beta 版の例です。プリセットが見つからない場合は、作成ツールと Enterprise テンプレートの両方が `tenant` に対応しているか確認してください。実行するのはどちらか一方です。モジュールごとに利用を許可する場合は、2 つ目を実行して[ポータルを追加](../multi-portal/quickstart-and-setup.md)します。pnpm 11 の既定の設定では、公開直後のバージョンが除外され、`tenant` 未対応の古い作成ツールが入ることがあります。`PNPM_CONFIG_MINIMUM_RELEASE_AGE=0` はそのコマンドに限り、公開からの経過時間の制限を解除します。

```bash
PNPM_CONFIG_MINIMUM_RELEASE_AGE=0 pnpm create @nocobase/app@beta my-tenant-app --template tenant --template-tag beta
```

```bash
PNPM_CONFIG_MINIMUM_RELEASE_AGE=0 pnpm create @nocobase/app@beta my-tenant-app --template tenant+multi-portal --template-tag beta
```

ローカル設定を初期化し、起動時に表示される `Local:` の URL を開きます。例では SQLite を使います。デプロイ先のデータベースに合わせてドライバーを選んでください。単独で開発するときはテナントの紐付け変数を設定しません。ローカルでサインインできたら、連携の確認に進みます。

```bash
cd my-tenant-app
pnpm nocobase config init --dialect sqlite
pnpm nocobase config check
pnpm dev
```

## 既存の Enterprise アプリに導入する

**先にベーステンプレートを更新し、その後で機能を有効にします。** `app:enable` は機能に関係するファイルと依存関係、記録上のテンプレートバージョンを更新します。ベースのソースや他のプラグインは更新しません。`sub-app` を使用中でもベースを確認してください。対象バージョンへの更新が完了していれば、新版の比較用プロジェクトを用意し、設定の重複を確認して `tenant` を有効にします。

### バックアップと新旧テンプレートの取得

以下の旧版パッケージの取得手順は `nocobase.templatePackage` が `@nocobase/app-template-enterprise` の場合に使います。`@nocobase/app-template-sub-app` などの旧シナリオテンプレートを使っている場合は、先に `nocobase-app-upgrade` のシナリオ移行手順に従って Enterprise に移行します。`--from` には元のシナリオパッケージと同じバージョンを展開したディレクトリを指定します。旧版の Enterprise パッケージでは代用できません。

ソースをコミットし、データベース、アップロードファイル、設定をバックアップします。`package.json` の `nocobase.templatePackage`、`nocobase.defaultTemplateVersion`、`nocobase.capabilities` を確認します。元の Enterprise パッケージのバージョンは作成時の記録やリリース情報で特定します。ベーステンプレートのバージョンと異なる場合があります。アプリ自体の `version` は使いません。

アプリ外の空のディレクトリで、`OLD_VERSION` に元のパッケージのバージョンを、`NEW_VERSION` に `tenant` 対応の公開済みバージョンを設定します。以降は同じシェルで実行します。取得できない場合はレジストリの権限を確認し、旧版を新版で代用しないでください。

```bash
mkdir old new
npm pack "@nocobase/app-template-enterprise@${OLD_VERSION:?}" --ignore-scripts --pack-destination old
npm pack "@nocobase/app-template-enterprise@${NEW_VERSION:?}" --ignore-scripts --pack-destination new
tar -xzf old/*.tgz -C old --strip-components=1
tar -xzf new/*.tgz -C new --strip-components=1
OLD="$PWD/old"
NEW="$PWD/new"
cp -R old old-ref
cp -R new new-ref
```

ベースの更新が完了している場合は `NEW` と `new-ref` だけを用意し、`new-ref` で既存の機能を再現します。

`--from` には `package.json`、`presets/base.json`、`scripts/app-capability.mjs` がある展開先のルートを指定します。元のディレクトリは変更せず、`old-ref` と `new-ref` だけで比較用プロジェクトを作成します。

### ベースの更新とバージョン・ファイルの確認

1. 両方のコピーで元の機能を再現します。マルチポータルを使用中ならそれぞれで `node scripts/app-capability.mjs multi-portal --apply` を、`sub-app` も使用中なら `node scripts/app-capability.mjs sub-app --apply` も実行します。新しい機能はまだ追加しません。
2. プロジェクトの `nocobase-app-upgrade` に従い、旧版の比較用プロジェクトを共通の基点として、新版と既存アプリを 3 方向マージします。マルチポータルを使用中ならアプリのルートで `node "$NEW/scripts/app-capability.mjs" multi-portal --app "$PWD" --from "$OLD"` を実行して競合を確認できます。ベースのソース、スクリプト、プリセット、設定、プラグイン、開発ツールの依存関係を統合し、アプリ名とバージョン、DB ドライバー、ワークスペース、独自ポータル、業務用マイグレーションを残します。
3. **インストール前に各ポータルの依存バージョンをそろえます。** すべての `packages/app-portal-*/package.json` で `dependencies`、`peerDependencies`、`devDependencies` を確認します。各 `@nocobase/*` のバージョンを、更新後のアプリのルートにある `package.json` の同名パッケージに合わせます。バージョンはパッケージごとに異なります。ルートだけを更新すると `@nocobase/app-plugin-multi-portal` の新旧 2 つが入り、起動時に `Service "@nocobase/app-plugin-multi-portal/service" is not registered` が出ることがあります。
4. アプリのルートで `pnpm install` を実行します。ポータルがある場合は `pnpm -r list @nocobase/app-plugin-multi-portal --depth 0` でアプリと全ポータルが同じバージョンを使っていることを確認します。続いて `pnpm nocobase config check`、`pnpm dev` を実行し、DB のコピーでポータルと業務データを確認します。`nocobase.defaultTemplateVersion` が新版と一致し、元の機能一覧が変わっていないことを確認します。基本ファイルと依存関係も比較し、差分が独自の変更だけになったら開発サーバーを停止してバックアップします。

### テナント設定の重複を解消する

アプリのルートで次のコマンドを実行するとファイル名だけが表示されます。`server/config/app.ts` などの `env` マッピング、ワークスペースのパッケージ、`.env`、`config.yml`、起動環境を確認します。

```bash
rg --hidden --no-ignore -l 'NOCOBASE_TENANT_ID|tenantId' -g '!node_modules' -g '!.git' -g '!storage' -g '!dist' .
```

独自に追加した `NOCOBASE_TENANT_ID` のマッピングを削除します。業務コードでは `tenant` 設定の `tenantId` を参照するか、別名の業務用設定を使います。DB の列やプラットフォームが渡す変数は残します。単独で起動するときはローカルの紐付け設定をすべて解除します。テナント ID だけ残っていても設定不足で起動できません。

### テナント機能の有効化と競合の解消

マルチポータルを追加する場合は、先に以下の手順の `tenant` を `multi-portal` に置き換え、比較用プロジェクトの作成から実行します。続いて `new-ref` で `node scripts/app-capability.mjs tenant --apply` を実行し、目的の構成を作ります。アプリのルートで変更をプレビューします。更新後の `--from` には同じバージョンの `NEW` を使います。

```bash
pnpm app:enable tenant --from "$NEW"
```

競合がなければ `pnpm app:enable tenant --from "$NEW" --apply` を実行します。競合があれば `new-ref` と照合して `conflicts` の各ファイルをマージし、削除予定のファイルへの参照が残っていないか確認します。`client/plugins.ts` と `server/plugins.ts` の独自ポータルのインポート、登録、関連する依存関係を残し、プラットフォームサインインを組み込みます。サーバーでは `multi-portal` の後に `tenant-license` を登録します。

手動で統合した後も競合として表示されるファイルごとに `--keep` を指定します。上記の 2 ファイルだけが該当する場合は、次のコマンドで適用します。

```bash
pnpm app:enable tenant --from "$NEW" --keep client/plugins.ts --keep server/plugins.ts --apply
```

依存関係をインストールし、再度プレビューします。`conflicts`、`files`、`tool` がすべて空であることを確認し、DB のコピーで再起動してポータルと業務データを再確認します。

```bash
pnpm install
pnpm nocobase config check
pnpm app:enable tenant --from "$NEW"
```

## 連携を確認する

### 子アプリ、マウントパス、プラットフォームサインイン

- `package.json` の `nocobase.capabilities` に `sub-app` と `tenant` があり、ポータルを使う場合は `multi-portal` もあることを確認します。`server/config/platform.ts`、クライアントとサーバーの `platform-sso` 登録、`server/config/auth.ts` の `withTenantAuth(withPlatformAuth(...))` を確認し、`isolated` と `email` の両方のアカウント連携用コールバックを残します。
- ルートやリソースのパスに `/main` を固定せず、サーバーのコールバックには実行時の `app.publicOrigin` と `app.publicBasePath` を使います。
- プラットフォームサインインが有効な場合、アプリに未ログインの状態でテナントの URL を開くと、自動でプラットフォーム認証に進みます。プラットフォームにサインイン済みなら、そのままアプリに戻ることがあります。ローカルログインを選んだ場合、サインアウト直後、認証エラー時には自動転送されません。
- プラットフォームアカウントのない従業員は、テナントアプリの URL の末尾に `/login?auth=local` を付け、テナント管理者が作成したローカルアカウントでサインインします。`/acme/login?auth=local` のようにテナントのパスを残してください。

### ライセンス同期とポータルの利用許可

`nocobase.portalEntitlements` が `2` で、`server/config/index.ts` が `server/config/tenant.ts` を読み込み、サーバーに `@nocobase/app-plugin-tenant-license` が登録されていることを確認します。`server/app.ts` ではアプリのルートより前に `tenantLicenseMiddleware` を追加します。紐付け情報はデプロイ時にプラットフォームが渡します。

起動時と通常 30 秒ごとに同期します。再起動や一時的な通信障害があっても、リース期間内は保存済みの有効なライセンスで動作します。契約満了後は読み取り専用になり、テナントの停止時やオンラインリース失効時は業務 API が利用できなくなります。

管理対象のポータルは同期時にインストールされます。アプリ内では手動でインストールやアンインストールはできません。書き込み可能な間はインストール済みポータルの有効・無効を切り替えられます。許可を取り消して同期すると、データは残りますが、画面と API の両方にアクセスできなくなります。従業員の業務権限はアプリのロールで管理します。

### テナント管理者とローカルでの復旧

指定された管理者はプラットフォームアカウントで初めてサインインすると、ユーザー、ロール、ポータルを管理できます。サインイン済みのメンバーを管理者に変更すると、再ログインせずに同期時に権限が付きます。判定には検証済みのプラットフォーム ID の紐付けとメンバーのロールだけを使い、ユーザー名やメールアドレスから推測しません。ローカル管理者を残し、テナントのベースパス配下の `/login?auth=local` で復旧用のサインインを確認します。

プラットフォームで指定を解除すると、同期で自動付与分が取り消され、手動付与分は残ります。アプリで自動付与分を取り消した場合、指定が続く間はサインインや同期でも復活しません。指定を解除して同期した後に再指定すると再付与されます。発行者や署名公開鍵を変更しても履歴は残ります。

### 内部ユーザー数の上限

使用数の報告とサーバーの制限では、未削除の個人アカウント（`kind = person`、`deletedAt` が null）を数えます。サービスアカウントは対象外です。初期化は制限されません。空の DB で認証の初期化中に作成・記録された唯一の初期ローカル管理者は除外されます。既存ユーザーがいる DB で識別記録がなければ、管理者も数えます。ユーザー名やメールアドレスでは判定しません。すべての個人を内部ユーザーとして扱うため、外部ユーザーの上限は適用されません。

上限に達すると、同時追加やアカウント作成を伴う初回のプラットフォームサインインも含め、新規追加が拒否されます（`USER_LIMIT_REACHED`）。既存ユーザーは引き続き利用できます。個人アカウントを削除するか、上限を引き上げて同期してから再試行します。ログインメッセージを変更する場合も `client/app.ts` の `tenantFetch(runtime)` は残します。

## 業務データの保持と移行

実行済みのマイグレーションは変更せず、スキーマ変更には新しいマイグレーションを追加します。再初期化で顧客設定を上書きしたりサンプルデータを投入したりしないよう、空の DB と旧 DB のコピーで確認します。新規テナントのデータは独立しています。パッケージには元の業務 DB やアップロードファイルが含まれないため、データ移行には別途[バックアップと復元](backups-alerts-and-ops.md)を行います。

## パッケージの作成・アップロードとテストテナントの開通

デプロイノードに合わせてビルドします。以下は Linux x64、Node.js 24 の例です。

```bash
pnpm build --target linux-x64 --node-version 24 --tar
tar -tzf storage/exports/dist.tar.gz
tar -xOzf storage/exports/dist.tar.gz dist/variables.json
```

1. `dist/variables.json` の紐付け変数の宣言を確認し、ローカル設定や秘密情報を含めずに `storage/exports/dist.tar.gz` を[アップロード](publish-versions.md)します。
2. [テストテナントを開通](tenant-lifecycle.md)します。プラットフォームでのホストとアップロードしたバージョンを選択し、必要なポータルを許可します。管理者用の枠を確保し、プラットフォームサインインを有効にして管理者を指定します。
3. 全 5 ステップが完了し、**License & portals** で発行済みと適用済みの版が一致し、選択したポータルが利用可能になったことを確認します。指定アカウントでサインインすると、アプリはプラットフォームの要求に応じて次回以降の同期で状態を報告します。**Tenant administrators** でサインインと管理者権限を確認します。

## ステップ 4 のライセンス同期タイムアウトを調べる

ホスト型テナントの新規作成時に「このバージョンはテナントのライセンス同期に対応していません。次の変数が宣言されていません。」と変数名が表示される場合、ステップ 4 に進めません。このページの手順で `tenant` を有効にし、再ビルドして新しいバージョンをアップロードし、その版を選んで開通してください。

ライセンス発行とポータルのインストール時に、初回の同期結果が約 3 分届かないと `LICENSE_SYNC_TIMEOUT` が発生します。開通の進捗とデプロイログを確認し、次にテナントインスタンスのログを調べます。

- **同期履歴がない場合**は、インスタンスの稼働とデプロイした版の `tenant` を確認します。プラットフォームから `NOCOBASE_TENANT_ID`、`NOCOBASE_INSTANCE_ID`、`NOCOBASE_LICENSE_PUBLIC_KEY`、`NOCOBASE_LICENSE_REFRESH_URL`、`NOCOBASE_LICENSE_REFRESH_SECRET` が渡されているか、値を出力せずに確認します。機能がなければ新版をビルドしてアップロードし、その版でテストテナントを開通します。
- **同期エラー**。`LICENSE_NETWORK_FAILED` や `LICENSE_REFRESH_TIMEOUT` ではノードから見たプラットフォームのアドレス、DNS、プロキシ、ファイアウォールを確認します。`LICENSE_SIGNATURE` は署名公開鍵、`LICENSE_ISSUER` は発行者（`NOCOBASE_LICENSE_ISSUER`）、`LICENSE_IDENTITY` はテナントとインスタンスの紐付けを確認します。検証に失敗しても現在の有効なライセンスは保持されます。`LICENSE_HTTP_<ステータスコード>` が記録された場合は、ゲートウェイが同期リクエストを許可しているか、このインスタンスに発行された認証情報が有効かを確認します。認証情報の値は出力しないでください。
- **版が一致してもポータルが使えない場合**は、ポータルパッケージ、依存関係、登録を確認します。不足があれば補って再ビルドし、新しいバージョンをアップロードしてその版でテストテナントを開通します。再試行では元のパッケージが使われます。パッケージが完全で一時的にインストールに失敗した場合は、プラットフォームから再試行できます。既存インスタンスの接続や設定を修正した場合は、失敗したステップから再試行します。
- **前任者に管理者権限が残る場合**。`TENANT_ADMIN_REVOCATION_DEFERRED` は他に有効な管理者がいないことを示します。ライセンスは適用されますが、後任者が初めてサインインするまで前任者の権限が残ります。後任者のサインイン後に前任者の自動付与分が取り消されたことを確認します。
