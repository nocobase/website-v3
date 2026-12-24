---
title: 概要とクイックスタート
metaDescription: マルチアプリの構成要素（Main、子アプリ、インスタンス、成果物、実行ノード）を理解し、最初の子アプリのビルド、デプロイ、SSO ログインまでを実施します。
---

業務システムを個別に開発・リリース・運用しながら、共通の入口とプラットフォームアカウントで利用したい場合にマルチアプリを使います。ここでは全体構成を説明し、最初の子アプリのビルド、デプロイ、ログイン確認までを進めます。

## 概要

### マルチアプリが適している場面

業務システムを個別に開発・リリース・運用しながら、共通の入口とアカウントで利用したい場合に使います。たとえば、顧客管理と在庫管理のデータやバージョンを分離し、メインアプリのワークベンチからアクセスできます。

同じアプリ内でページやナビゲーション、ユーザー向けの入口を分ける場合は、[マルチポータル](../multi-portal/quickstart-and-setup.md)を検討してください。マルチアプリでは、インスタンスごとのデータベースと運用が必要です。

> [!NOTE]
> このガイドは新しいマルチアプリのデプロイ管理を対象とします。利用する配布元に、互換性のある `multi-app`、`sub-app` テンプレートとプロジェクト用デプロイ CLI が公開されていることを確認してください。ソース候補の機能が公開パッケージに含まれるとは限りません。旧 Releases の設定・操作手順は適用できません。

### メインアプリ、子アプリ、アプリインスタンス

| 用語 | 役割 |
| --- | --- |
| メインアプリ（Main） | ワークベンチ、プラットフォームアカウント、SSO、デプロイ管理を提供 |
| 子アプリ | 独自のコード、依存関係、バージョンを持つ業務プロジェクト |
| アプリインスタンス | あるバージョンを配置した実体。個別の設定、データ、URL を持つ |

メインアプリを作成しても、子アプリは自動作成されません。同じ子アプリを複数のインスタンスとして配置できます。名前は表示用で、インスタンス ID は識別とアクセスパスに使われます。

### ビルド成果物、バージョン、実行ノード

子アプリをビルドするとデプロイアーカイブが生成され、アップロードによりアプリパッケージの変更不可のバージョンとして公開されます。実行ノードはデプロイ操作を実行し、インスタンスを動かします。

流れは **子アプリのプロジェクト → ビルド成果物 → 公開バージョン → 実行ノード上のインスタンス** です。公開だけではインスタンスの作成や更新は行われません。

現在は、同じマシン上で独立した App Host プロセスを起動するローカル実行ノードに対応しています。ノードは Main の設定で定義し、起動時に自動開始します。ノード画面は設定と状態の確認用です。リモートマシンの登録や Docker オーケストレーションは、この手順の対象外です。

### データ分離、SSO、業務権限

インスタンスごとに業務データ、設定、秘密情報、ファイルを管理します。同じデータベースサーバーを使う場合も、データベースまたは名前空間を分離してください。開発用データベースやアップロードファイル、インスタンスの秘密情報は成果物に含めません。

SSO は有効なプラットフォームユーザーの本人確認を行いますが、Main のロールを子アプリにコピーしません。Main の管理者も子アプリの管理者には自動でなりません。[プラットフォーム SSO と統一権限](platform-sso.md)を参照してください。

### Main とプラグインの役割

Main テンプレートはシェル、システム設定、プラグイン構成を提供します。Deployment は成果物、バージョン、ノード、インスタンス、デプロイ操作を担当します。Multi-app は管理画面、ワークベンチ、プラットフォーム接続を担当します。Identity Provider と子アプリの Platform SSO が統一ログインを提供します。

テンプレートでは必要な統合が済んでいます。既存アプリでは、そのアプリの構成に合わせた統合が必要です。ログイン URL のコピーだけでは完了しません。既存システムについては[既存アプリの接続](external-apps.md)を参照してください。

### ワークベンチとデプロイ管理

一般ユーザーは **Workbench** からアプリを開きます。権限を持つ管理者は **System settings → Deployment management** を使います。

| 入口 | 操作 |
| --- | --- |
| Application instances | 作成、設定、更新、運用、既存アプリの接続 |
| Build artifacts | アーカイブのアップロードとバージョン管理 |
| Runtime nodes | 設定、利用可否、実行要件の確認 |
| Deployment records | 進捗、承認、ログの確認 |

デプロイ管理権限と子アプリの業務権限は別です。

![ワークベンチから、ログイン中のユーザーが利用できるアプリを開きます。](https://static-docs.nocobase.com/v3/core/multi-app/hd-workbench.png)

![System settings の Deployment management に、インスタンス、成果物、実行ノード、デプロイ記録がまとまっています。](https://static-docs.nocobase.com/v3/core/multi-app/hd-deployment-settings.png)

## クイックスタート

### 事前準備

Node.js 24 以降、テンプレートに対応する pnpm、Main と子アプリテンプレートの取得権限を用意します。以下のコマンドは互換パッケージが配布元に公開されていることが前提です。未提供の場合は利用可能な版を取得してください。Main には安定した URL、独立したデータベース、永続ストレージを用意し、実行ノードは成果物の OS、CPU、libc、Node.js 要件を満たす必要があります。

開始前に、[商用パッケージの認証済みレジストリーを設定](../../index.md)して読み取りトークンを設定してください。

Main 用に `13230`、ノード用に `13231`、子アプリのローカル開発用に `13240` を空けます。この例は SQLite を使いますが、必要に応じて他の対応データベースを選べます。

例の LAN IP `192.168.1.10` は、すべて自分のマシンのアドレスに置き換えてください。HTTP の手順は管理された内部ネットワーク向けです。公開する場合は先に [HTTPS とリバースプロキシを設定する](main-app-and-nodes.md#https-とリバースプロキシを設定する)を完了してください。

### ステップ 1：Main を作成して起動する

プロジェクトの保存先で実行します。

```bash
pnpm create @nocobase/app@beta platform --template multi-app --template-tag beta
cd platform
pnpm nocobase config init --dialect sqlite
pnpm nocobase config set server.host=0.0.0.0 server.port=13230 app.publicOrigin=http://192.168.1.10:13230
```

初回起動前に、専用の初期管理者パスワードを設定します。`config init` は設定を生成しますが、このパスワードの入力は求めません。以下の Bash コマンドは入力を表示せず、履歴にもパスワードを残しません。安全に保存してください。既定のユーザー名は `nocobase` です。生成された暗号鍵と Main のデータベースも保持します。

```bash
read -r -s -p "Main administrator password: " MAIN_ADMIN_PASSWORD
printf '\n'
export MAIN_ADMIN_PASSWORD
pnpm nocobase config set --from-env users.initialAdmin.password=MAIN_ADMIN_PASSWORD
unset MAIN_ADMIN_PASSWORD
```

生成された `config.yml` の `sso` に以下を設定します。同名の YAML キーを重複させないでください。

```yaml
sso:
  insecureRedirectOrigins:
    - http://192.168.1.10:13230
```

これは管理された HTTP origin への子アプリのログインコールバックを許可する、Main 側の設定です。

開発サーバーは `config.yml` とは別にポートを選びます。以下のように `APP_SERVER_PORT` を明示し、表示された URL が `app.publicOrigin` と一致することを確認します。使用中なら、そのポートを空けてください。

```bash
pnpm nocobase config check
APP_SERVER_HOST=0.0.0.0 APP_SERVER_PORT=13230 pnpm dev
```

`http://192.168.1.10:13230/main/` に初期管理者でログインします。**System settings → Deployment management → Runtime nodes** で `local` が利用可能なことを確認します。ノードは Main が自動起動するため、画面から追加しません。

利用できない場合は `13231` の競合、保存先の書き込み権限、Main のログを確認します。ブラウザーにはノード内部ポートではなく Main のポートを使います。

![最初のインスタンスを作る前に、local 実行ノードが利用可能であることを確認します。](https://static-docs.nocobase.com/v3/core/multi-app/hd-runtime-nodes.png)

### ステップ 2：子アプリを作成する

Main を起動したまま、別のターミナルでプロジェクトの親ディレクトリに戻ります。

```bash
pnpm create @nocobase/app@beta child-app --template sub-app --template-tag beta
cd child-app
pnpm nocobase config init --dialect sqlite
pnpm nocobase config set server.host=0.0.0.0 server.port=13240 app.publicOrigin=http://192.168.1.10:13240
```

起動前に、子アプリのローカル管理者には別のパスワードを設定します。ステップ 1 と同じ Bash の非表示入力を使います。このアカウントは、後でホスト型インスタンス用に生成する管理者とは別です。

```bash
read -r -s -p "Child administrator password: " CHILD_ADMIN_PASSWORD
printf '\n'
export CHILD_ADMIN_PASSWORD
pnpm nocobase config set --from-env users.initialAdmin.password=CHILD_ADMIN_PASSWORD
unset CHILD_ADMIN_PASSWORD
pnpm nocobase config check
APP_SERVER_HOST=0.0.0.0 APP_SERVER_PORT=13240 pnpm dev
```

ターミナルに表示された入口を開き、子アプリ自身の初期管理者でホーム画面を確認します。テンプレートにはデプロイ CLI、プラットフォームログイン、アプリ切り替えが含まれます。プラットフォーム資格情報がないローカル開発では、ローカルログインを使います。

Main と子アプリのデータベース・設定は独立しています。確認後、子アプリの開発プロセスは停止できます。配置するインスタンスはこのプロセスに依存しません。

![子アプリをローカルで起動し、専用の管理者アカウントでログインします。](https://static-docs.nocobase.com/v3/core/multi-app/hd-child-local-home.png)

### ステップ 3：子アプリのデプロイ管理を設定する

`child-app` のルートで実行します。

```bash
pnpm nocobase deploy init --server http://192.168.1.10:13230/main --instance dev --id quickstart-child --node local
pnpm nocobase deploy auth
pnpm nocobase deploy validate
pnpm nocobase deploy doctor
```

`init` が `deploy.yml` を生成します。`dev` は設定内のキー、`quickstart-child` は Main 上のインスタンス ID、`local` はノード ID です。Main の URL には `/main` を含めます。

`auth` が開始するブラウザー認証で、デプロイ権限を持つアカウントを使って対象 Main と要求を確認し、承認します。ターミナルで成功を確認してください。これは開発者のデプロイ認可であり、子アプリの SSO とは別です。

既定ではインスタンス管理者を生成し、プラットフォーム SSO を有効にします。続行前に `deploy.yml` の接続先、ID、ノードを確認します。

![プロジェクト CLI の認可を承認してから、ターミナルに戻ります。](https://static-docs.nocobase.com/v3/core/multi-app/hd-cli-authorization.png)

### ステップ 4：子アプリをビルドしてデプロイする

```bash
pnpm nocobase deploy artifact upload --build --yes
pnpm nocobase deploy instance plan dev --action create
```

アップロードはバージョンを公開し、初回はアプリパッケージも作成します。ビルドとノードの実行環境が一致しない場合は、CLI の案内に従って再ビルドします。

計画のバージョン、ノード、ID、設定と阻害要因を確認し、返された値で `<planId>` を置き換えます。

```bash
pnpm nocobase deploy instance create dev --plan <planId> --yes --wait
pnpm nocobase deploy instance status dev
```

承認が必要なノードでは、別の権限を持つ管理者が Main で承認します。完了後、**Application instances** で実際のバージョン、実行状態、URL を確認します。

![デプロイしたインスタンスが稼働し、プラットフォーム SSO が有効になっています。](https://static-docs.nocobase.com/v3/core/multi-app/hd-instance-overview.png)

### ステップ 5：ログインと業務権限を確認する

インスタンス詳細で **View and save** を選び、初期管理者の資格情報を安全に保存してから保存済みと確認します。その後 Main はパスワードを保持しません。CLI からも取得できません。

![生成された管理者の資格情報を保存してから確認します。画像ではパスワードを非表示にしています。](https://static-docs.nocobase.com/v3/core/multi-app/hd-save-initial-admin.png)

**Open application** で `http://192.168.1.10:13230/quickstart-child/` を開き、次を確認します。

1. ログイン済みのプラットフォームユーザーが、追加のパスワード入力なしで子アプリに入れる。
2. アプリ切り替えメニューを開き、Main に戻れる。他のアプリがあれば切り替えも確認する。
3. 一般ユーザーが許可された業務操作だけを実行でき、管理権限を自動取得しない。
4. 子アプリの `/login?auth=local` で保存したローカル管理者が使える。必要な業務ロールは子アプリで設定する。

![アプリ切り替えメニューからプラットフォームのワークベンチへ戻れます。](https://static-docs.nocobase.com/v3/core/multi-app/hd-application-switcher.png)

`SSO_REDIRECT_NOT_ALLOWED` は、最初に設定した HTTP origin と実際の URL を照合します。Main の設定変更後は再起動し、元の操作記録から再試行してください。詳しくは[プラットフォーム SSO と統一権限](platform-sso.md)を参照してください。

更新と CI は[子アプリの開発とデプロイ](develop-sub-apps.md)へ進んでください。
