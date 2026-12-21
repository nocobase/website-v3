---
title: クイックスタートと既存アプリへの導入
metaDescription: マルチポータルアプリを新規作成するか既存の Enterprise アプリで有効化し、最初のポータルを生成・インストールしてマイポータルから開きます。
---

マルチポータルアプリを新規作成するか、既存のアプリを最新の Enterprise に更新してマルチポータルを有効にし、在庫管理用のポータルを生成・インストールします。インストールすると、**マイポータル**から専用のロゴ、サイドバー、ホームページを備えたポータルを開け、このポータルを基に機能を追加していけます。

## 開発環境と商用レジストリーの準備

Node.js 24 以降、pnpm 11、Enterprise の商用パッケージをダウンロードできるアカウントを用意します。コマンドは Bash などの POSIX シェル向けです。Windows では WSL を利用できます。

マルチポータルは Enterprise の機能です。アプリテンプレート、プラグイン、ポータル生成ツールは商用レジストリーから取得します。[商用パッケージのレジストリーを設定](../../index.md)し、利用するアカウントで Enterprise テンプレートのバージョンを取得できることを確認します。

```bash
npm view @nocobase/app-template-enterprise@beta version --registry=https://pkg-v3.nocobase.com/
```

エージェントを使う場合は、実際にコマンドを実行するマシンとユーザーで設定します。リモートのエージェントには手元の npm 設定が引き継がれません。読み取りトークンをチャットに貼り付けないでください。

## 新規マルチポータルアプリを作成する

新規プロジェクトから始める場合は、次のどちらかの方法で作成します。既存のアプリに追加する場合は、[既存のアプリでマルチポータルを有効にする](#既存のアプリでマルチポータルを有効にする)に進んでください。

### エージェントで作成する

`nocobase-create-app` Skill をグローバルにインストールし、案内に従って使用するエージェントを選びます。

```bash
npx skills@latest add nocobase/skills-v3 --skill nocobase-create-app -g
```

プロジェクトを置く親ディレクトリでエージェントのセッションを開き直し、Skill が読み込まれたら次のように依頼します。

```prompt
ローカル開発用の NocoBase 3 マルチポータルアプリを my-portals ディレクトリに作成してください。
使うデータベースとアクセス方法は先に相談してください。起動したら URL と初回ログイン用のアカウントを教えてください。
```

エージェントは商用パッケージへのアクセスを確認し、マルチポータルテンプレートからプロジェクトを作成して、依存関係のインストール、設定、起動を行います。案内された URL とアカウントでログインし、**マイポータル**と**システム設定 → ポータル管理**を確認します。

### コマンドで作成する

プロジェクトを置く親ディレクトリで実行します。`my-portals` には新規または空のディレクトリを指定してください。

```bash
PNPM_CONFIG_MINIMUM_RELEASE_AGE=0 \
NOCOBASE_REGISTRY=https://pkg-v3.nocobase.com/ \
npm_config_registry=https://registry.npmjs.org \
pnpm create @nocobase/app@beta my-portals \
  --template=multi-portal --template-tag=beta
cd my-portals
```

`--template=multi-portal` でマルチポータルを有効にした Enterprise アプリを作成します。生成ツールはソースを作成し、依存関係をインストールして開発用 Skills を同期します。`PNPM_CONFIG_MINIMUM_RELEASE_AGE=0` はこのコマンドに限って公開直後のベータ版をインストールできるようにします。公開レジストリーのミラーを使う場合は、上記の npm 公開レジストリーの URL を置き換えてください。

設定を初期化し、案内に従ってデータベースと接続情報を指定します。

```bash
pnpm nocobase config init
pnpm nocobase config check
```

非対話形式で設定する場合は `--dialect` を明示します。データベース別の設定は[データベース設定と互換性](../../app/database/database-configuration-and-compatibility.md)を参照してください。LAN、ドメイン、プロキシ経由でアクセスする場合は、先に `pnpm nocobase config set 'app.publicOrigin=http://<LAN_IP>:<PORT>'` でブラウザーが使うオリジンを設定します。`/main` などのパスは含めません。

アプリを起動します。

```bash
pnpm dev
```

端末に表示された `Local:` の URL を開き、初期管理者でログインします。`users.initialAdmin` が既定値の場合、ユーザー名は `nocobase`、パスワードは `admin123` です。初回ログイン後にパスワードを変更してください。

**マイポータル**と**システム設定 → ポータル管理**を開きます。新しいアプリにはまだポータルがないため、どちらも空です。

## 既存のアプリでマルチポータルを有効にする

既存のアプリに導入する場合は、最新の Enterprise に更新してから有効にします。有効化で追加されるのはプラグインの登録と生成ツールの依存関係だけで、アプリのレイアウト、ルート、業務コードはそのまま使えます。

### 現在のバージョンを確認する

アプリのルートで `package.json` の `nocobase` フィールドを確認します。

```bash
node -p "JSON.stringify(require('./package.json').nocobase, null, 2)"
```

| 現在のアプリ | 次の手順 |
| --- | --- |
| `templatePackage` が `@nocobase/app-template-default`（Community） | 最新の Enterprise に更新してから有効化 |
| `templatePackage` が `@nocobase/app-template-multi-portal`（旧テンプレート） | 最新の Enterprise に更新してから有効化 |
| `edition` が `enterprise` で `defaultTemplateVersion` が最新版より古い | 最新の Enterprise に更新してから有効化 |
| `edition` が `enterprise` で最新版を使用中 | [マルチポータルを有効にする](#マルチポータルを有効にする) |

Enterprise テンプレートの最新バージョンを確認します。

```bash
npm view @nocobase/app-template-enterprise@beta version --registry=https://pkg-v3.nocobase.com/
```

Professional（`edition` が `pro`）から Enterprise への移行は、このアップグレード手順の対象外です。

### 最新の Enterprise に更新する

エージェントが動く環境で[商用レジストリーを設定](../../index.md)します。Git を使っている場合は変更をコミットまたは退避して作業ツリーをクリーンにし、更新前にデータベースをバックアップしてください。

アプリに付属する `nocobase-app-upgrade` Skill は、現在のテンプレートと最新の Enterprise テンプレートを比較し、コード、設定、データを保ちながらファイルごとに変更を取り込みます。アプリのルートでエージェントを開き、`AGENTS.md` と `.agents/skills/nocobase-app-upgrade/SKILL.md` を読めることを確認してから依頼します。

```prompt
このアプリを最新の Enterprise に更新してください。今のコード、設定、データは引き継いでください。
変更するファイルと私の判断が必要なところを先に教えてください。確認してから変更し、最後にチェックを実行してください。
```

エージェントがブランチを作り、変更案を提示します。アプリとテンプレートの両方で変更されたファイルは、取り込み方を確認されます。承認後、テンプレートをマージして依存関係を更新し、Skills を同期します。

更新後に次の点を確認します。

- `package.json` で `templatePackage` が `@nocobase/app-template-enterprise`、`edition` が `enterprise`、`defaultTemplateVersion` が最新バージョンになっている。
- アプリを起動して**システム設定 → Cluster readiness** を開ける。
- 既存のページとデータが残っており、`pnpm typecheck`、`pnpm test`、`pnpm build` が成功する。

以前からマルチポータルを使っていた場合は、置き換えられていたレイアウトとルートのファイルが既定の状態に戻り、`capabilities` の `multi-portal` は維持されます。既存のポータルパッケージは[ポータルコードの移行](manage-and-migrate.md#ポータルコードを移行する)に従って更新してください。

### マルチポータルを有効にする

アプリのルートで変更内容をプレビューし、確認してから適用します。

```bash
pnpm app:enable multi-portal
pnpm app:enable multi-portal --apply
pnpm install
pnpm nocobase config check
```

プレビューには追加、変更、削除するファイルが表示されます。自分の変更と競合すると、コマンドは対象を表示し、ファイルを書き込まずに終了します。変更を退避し、対象ファイルを調整してから再度プレビューしてください。すでに有効なら変更一覧は空で、適用は不要です。

### マイポータルとポータル管理を確認する

アプリを再起動します。

```bash
pnpm dev
```

管理者でログインし、次の点を確認します。

- `/portals` で**マイポータル**を開ける。旧アドレス `/workbench` からもここに転送される。
- **システム設定 → ポータル管理**を開ける。
- `client/plugins.ts` と `server/plugins.ts` の両方にマルチポータルプラグインが登録されている。

ポータルがまだない場合、どちらの一覧も空です。続いて[最初のポータルを生成する](#最初のポータルを生成する)に進みます。

## 最初のポータルを生成する

アプリのルートで次のどちらかを実行します。同じ名前のポータルを重ねて生成する必要はありません。

エージェントを使う場合はアプリのルートで開き、次のように依頼します。

```prompt
このアプリに在庫管理用ポータルを追加してください。英語名は Inventory、中国語名は「库存」にしてください。
説明は「資材と在庫を管理」、アイコンは倉庫にしてください。まずは開けるホームページだけで十分です。
```

コマンドで生成する場合は、次を実行します。

```bash
PNPM_CONFIG_MINIMUM_RELEASE_AGE=0 pnpm create @nocobase/portal@beta inventory \
  --title 'en-US=Inventory' --title 'zh-CN=库存' \
  --description 'en-US=Manage materials and stock' \
  --description 'zh-CN=管理物料和库存' \
  --icon Warehouse
```

生成ツールは `packages/app-portal-inventory/` を作成し、依存関係をインストールしてクライアントとサーバーにポータルを登録します。名前、説明、アイコンはこのパッケージの `package.json` で変更できます。生成時にサーバーの起動、データベースの変更、業務テーブルの作成は行いません。生成されたホームページは付属のサンプル API `GET /api/portals/inventory/examples` を呼び出します。

ポータルのパスは `/portals/inventory` です。コマンドの末尾に `--dry-run --json` を付けると、ファイルを書き込まずに結果を確認できます。その他のオプションは `pnpm create @nocobase/portal@beta --help` で確認できます。

依存関係のインストールに失敗したら、生成されたソースを残し、コマンド出力の復旧手順に従ってください。同じディレクトリで生成をやり直す必要はありません。

## ポータルをインストールして開く

新しく登録したポータルを読み込むため、アプリを再起動します。

```bash
pnpm dev
```

生成直後は未インストールです。管理者で**システム設定 → ポータル管理**を開き、**Inventory** の行で **… → インストール**を選びます。データベースタスクが実行され、ポータルが起動します。**インストール済み**になったら、同じメニューから**開く**を選びます。

**マイポータル**の **Inventory** カードからも開けます。

ポータルに入ると、アプリとは別の専用画面が表示されます。

- ポータル固有のロゴが表示されます。切り替えメニューから他のポータルに移動したり、マイポータルに戻ったりできます。
- 左側のメニューには今のところ **Overview** だけが表示されます。
- ヘッダーにはアプリと共通のボタンが並び、右端にアカウントメニューがあります。

ページを再読み込みしてもポータルが開けば完了です。旧アドレス `/workbench` は自動的にマイポータルに転送されます。

## 次のステップ

- ページやナビゲーションの追加、レイアウト変更、API の定義と呼び出しは[ポータルの開発](develop-a-portal.md)を参照してください。
- 他のメンバーにアクセスを許可するには[アクセスと分離](access-and-isolation.md)を参照してください。
- アンインストール、再試行、アプリと合わせた更新、旧版からの移行については[ポータル管理と旧版からの移行](manage-and-migrate.md)を参照してください。
