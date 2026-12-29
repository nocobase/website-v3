---
title: クイックスタート
metaDescription: マルチポータルアプリを作成し、最初のポータルを生成してインストールし、マイポータルから開きます。
deprecated: true
---

マルチポータルアプリに在庫管理用のポータルを追加します。インストールすると、**マイポータル**から専用のロゴ、サイドバー、ホームページを備えたポータルを開けます。このポータルを基に機能を追加していきます。

## 開発環境と商用レジストリーの準備

Node.js 24 以降、pnpm 11、Enterprise の商用パッケージをダウンロードできるアカウントを用意します。コマンドは Bash などの POSIX シェル向けです。Windows では WSL を利用できます。

マルチポータルは Enterprise の機能です。アプリテンプレート、プラグイン、ポータル生成ツールは商用レジストリーから取得します。[商用パッケージのレジストリーを設定](../../developing-apps/overview.md#商用パッケージの認証済みレジストリーを設定する)し、利用するアカウントで Enterprise テンプレートのバージョンを取得できることを確認します。

```bash
npm view @nocobase/app-template-enterprise@beta version --registry=https://pkg-v3.nocobase.com/
```

エージェントを使う場合は、実際にコマンドを実行するマシンとユーザーで設定します。リモートのエージェントには手元の npm 設定が引き継がれません。読み取りトークンをチャットに貼り付けないでください。

## マルチポータルアプリを作成する

次のどちらかの方法で作成します。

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

非対話形式で設定する場合は `--dialect` を明示します。データベース別の設定は[各種データベースでのアプリ作成](../../developing-apps/database-configuration.md)を参照してください。LAN、ドメイン、プロキシ経由でアクセスする場合は、先に `pnpm nocobase config set 'app.publicOrigin=http://<LAN_IP>:<PORT>'` でブラウザーが使うオリジンを設定します。`/main` などのパスは含めません。

アプリを起動します。

```bash
pnpm dev
```

端末に表示された `Local:` の URL を開き、初期管理者でログインします。`users.initialAdmin` が既定値の場合、ユーザー名は `nocobase`、パスワードは `admin123` です。初回ログイン後にパスワードを変更してください。

**マイポータル**と**システム設定 → ポータル管理**を開きます。新しいアプリにはまだポータルがないため、どちらも空です。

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

- ページやナビゲーションの追加、レイアウト変更、API の定義と呼び出しは[ポータルの開発](develop.md)を参照してください。
- 他のメンバーにアクセスを許可するには[ポータルの権限](access.md)を参照してください。
- アンインストール、再試行、アプリと合わせた更新については[ポータルの管理](manage.md)を参照してください。
