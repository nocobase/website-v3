---
title: リモートノードの追加
metaDescription: 別のサーバーに nocobase-daemon をインストールしてプラットフォームのリモートノードとして追加し、テナントインスタンスを実行します。設定ファイル、よく使うコマンド、アップグレード方法も説明します。
---

プラットフォームでホストされるテナントは、デフォルトではプラットフォームと同じサーバー上の `Local Host` ノードで稼働します。テナントが増えてリソースが足りなくなったときや、一部の顧客を別のサーバーに分けたいときは、リモートノードを追加します。別のサーバーに `nocobase-daemon` をインストールしてプラットフォームに登録すると、そのサーバーにテナントを開通できるようになります。テナントには引き続きプラットフォームの URL でアクセスするため、顧客がノードに直接アクセスする必要はありません。

以下では、サービス提供者がサーバー `lab-node-01` を追加する例で説明します。内部アドレスは `192.168.0.5`、アプリケーションサービスはポート `13101` を使用します。接続後、新しい顧客 Fabrikam Lab をこのサーバーに開通します。

## 準備

- **Linux サーバー 1 台**。Node.js 24 以降（`node --version` で確認）と `curl` がインストールされていること。一般ユーザーで実行でき、root は不要です。
- **ノードからプラットフォームの URL にアクセスできること**。例：`https://tenants.example.com/main`。ノードはこの URL を使ってインストールパッケージのダウンロードと登録を行い、管理用の接続（WebSocket）を維持します。
- **プラットフォームからノードのアプリケーションポートにアクセスできること**。ノードの内部アドレスまたは公開アドレスを使います。ノードのファイアウォールでこのポートを許可してください。
- **バージョンパッケージがノードと同じ環境向けにビルドされていること**。OS、CPU アーキテクチャ、Node.js のバージョンをノードと揃えます。ビルド方法は[バージョンの公開](publish-versions.md)を参照してください。
- **実行ノードを設定できるプラットフォームアカウント**。たとえばスーパー管理者。

プラットフォームが HTTPS を使用している場合、ノードはプラットフォームの証明書を検証します。プラットフォームに HTTP でしかアクセスできない場合も接続できますが、登録トークンとノードの資格情報が平文で送信されるため、信頼できる内部ネットワークでのみ使用してください。

## ノードを追加する

プラットフォームの正式な URL でサインインし（`localhost` や `127.0.0.1` は使わないでください。インストールコマンドにはブラウザーで開いているプラットフォームの URL が使われます）、**System settings → More settings → Runtime nodes** を開いて **Add remote node** をクリックします。

![Runtime nodes の一覧。プラットフォームと一緒に稼働する Local Host と、接続済みのリモートノード lab-node-01。右上に Add remote node があります。](/assets/core/multi-tenant/remote-node-list.png)

ウィザードは 2 つのステップに分かれています。ノードの設定を入力したあと、生成されたインストールコマンドをサーバーで実行します。

### ノードの設定を入力する

![ステップ 1：ノード名、アプリケーションサービスの待ち受け、アプリケーションのアドレスを入力します。](/assets/core/multi-tenant/remote-node-wizard-prepare.png)

| 項目 | 入力内容 |
| --- | --- |
| Node name | プラットフォームに表示される名前。例：`lab-node-01` |
| Listen IP | アプリケーションサービスが待ち受けるアドレス。デフォルトは **all interfaces**（`0.0.0.0`）です。同じサーバー上のリバースプロキシからのアクセスだけを受け付ける場合は、**A specific IP** を選んで `127.0.0.1` を入力します |
| Port | アプリケーションサービスのポート。デフォルトは `13001` です。空欄にするとシステムが割り当てますが、内部アドレスを入力する場合は固定ポートを使用してください |
| Internal address | プラットフォームが内部ネットワークでノードのアプリケーションサービスにアクセスするアドレス。`http://` または `https://` とホスト、ポートで指定し、パスは含めません。例：`http://192.168.0.5:13101` |
| Public address | プラットフォームがインターネット経由でノードにアクセスするアドレス。例：ノード上のリバースプロキシが提供する `https://apps.example.com` |
| Allow an untrusted platform certificate | プラットフォームが自己署名証明書を使用している場合にだけオンにします。オンにするとノードはプラットフォームの証明書を検証しません。本番環境ではオフのままにしてください |

内部アドレスと公開アドレスの少なくとも一方を入力します。両方を設定した場合、プラットフォームは内部アドレスを優先し、内部アドレスに到達できないときは公開アドレスを使います。リバースプロキシ経由でノードにアクセスする場合、プロキシはアプリケーションのパス、ヘルスチェックのパス `/__live`、WebSocket の接続を転送する必要があります。

これらの設定はノード上の `~/.nocobase-daemon/config.yml` に書き込まれます。後から変更する場合はノード上でこのファイルを編集します。[nocobase-daemon の設定](#nocobase-daemon-の設定)を参照してください。

### サーバーでインストールコマンドを実行する

**Next: install** をクリックすると、ウィザードがインストールコマンドを生成します。コマンドには 1 回限りの登録トークンが含まれ、1 回だけ使用でき、10 分で期限切れになります。期限が切れた場合は **Regenerate command** をクリックします。

`nocobase-daemon` を実行するユーザーでノードサーバーにログインし、コマンドを貼り付けて実行します。この例のコマンドは次のとおりで、`<登録トークン>` はウィザードが生成します。

```bash
curl -fsS --no-location https://tenants.example.com/main/api/deployment/daemon/dist/installScript | sh -s -- --server https://tenants.example.com/main --token <登録トークン> --name lab-node-01 --listen 0.0.0.0 --port 13101 --internal-address http://192.168.0.5:13101
```

コマンドは Node.js のバージョンを確認し、プラットフォームから `nocobase-daemon` をダウンロードしてチェックサムを検証し、`~/.local/share/nocobase-daemon` にインストールします。続いて設定を書き込み、トークンでプラットフォームに登録して、バックグラウンドで起動します。出力の最後の数行は次のようになります。

```text
nocobase-daemon is installed: /home/nocobase/.local/bin/nocobase-daemon
Add /home/nocobase/.local/bin to your PATH to run nocobase-daemon from a shell: export PATH="/home/nocobase/.local/bin:$PATH"
Registered node tkkmh20pu9b0.
Daemon started.
```

表示に従って `~/.local/bin` を `PATH` に追加すると、`nocobase-daemon` コマンドを直接実行できます。

ブラウザーに戻ると、ウィザードが自動的にノードを検出します。

![ステップ 2：インストールコマンドの実行後、ウィザードにノードが接続されたことが表示されます。](/assets/core/multi-tenant/remote-node-wizard-install.png)

**完了の条件**：ウィザードに `lab-node-01 is connected.` と表示され、管理接続が Online、Host が Ready、内部アドレスまたは公開アドレスが Reachable になっていること。

## ノードが使用できることを確認する

**Open node** をクリックするか、Runtime nodes の一覧でノード名をクリックして、ノードの詳細を開きます。一覧では、リモートノードに **Remote** のラベルが付きます。

![ノード詳細の Overview タブ。すべてのチェックに合格しています。](/assets/core/multi-tenant/remote-node-detail.png)

**Overview** タブでは、次の 3 つを確認します。

| チェック項目 | 正常な状態 | 意味 |
| --- | --- | --- |
| Node management connection | Online | `nocobase-daemon` がプラットフォームと接続しています。オフラインの間はノードでインスタンスのデプロイや管理ができませんが、ノードですでに稼働しているアプリケーションには影響しません |
| App Host | Ready | ノード上でテナントアプリを実行するサービスが起動しています |
| Application access addresses | Reachable | プラットフォームが内部アドレスまたは公開アドレスでノードにアクセスできます。アドレスを変更したら、横の更新ボタンをクリックして再チェックします |

ノードは **Operations monitor** の **Deployment nodes** タブにも表示され、`Local Host` と同じようにインスタンス数とテナント数を確認できます。

## リモートノードにテナントを開通する

プラットフォームに利用可能なノードが複数ある場合、テナント作成ウィザードの最初のステップに **Deployment node** が表示されます。`lab-node-01` を選び、そのほかの項目は[テナントの開通](create-tenants.md)のとおりに入力します。

![新しいテナントのデプロイノードとして lab-node-01 を選択します。](/assets/core/multi-tenant/remote-node-tenant.png)

選択したノードの環境向けにビルドされたバージョンだけを選択できます。開通後、テナントのインスタンスは `lab-node-01` で稼働します。アクセス URL はプラットフォームのドメインのままで、プラットフォームがリクエストをノードに転送します。

## ノードの使用ポリシーを調整する

ノード詳細の **Configuration** タブでは、上部の **Platform settings** を直接変更でき、すぐに反映されます。

| 設定 | 効果 |
| --- | --- |
| Allow new deployments | オンの場合、このノードに新しいテナントを開通できます。新しいノードではデフォルトでオンです。オフにすると新しいテナントを受け付けなくなり、既存のテナントはそのまま稼働します |
| Require deployment approval | オンの場合、このノードでのデプロイはすべて、権限を持つ別の担当者の承認が必要になります |
| Default target | このノードを、現在のデフォルトに代わるデフォルトのデプロイノードにします |
| Environment variables | バージョンパッケージで宣言された設定変数を、このノード上のインスタンスに提供します |

![ノード詳細の Configuration タブ。上部がプラットフォームの設定、下部がノードから報告された設定です。](/assets/core/multi-tenant/remote-node-config.png)

下部の **Configuration reported by the node** には、ノードの `config.yml` にある待ち受けアドレス、内部アドレス、公開アドレスと `nocobase-daemon` のバージョンが表示されます。これらの値はノード上でのみ変更できます。

## nocobase-daemon の設定

### 設定ファイルの場所

設定ファイルは、`nocobase-daemon` を実行するユーザーのホームディレクトリにある `~/.nocobase-daemon/config.yml` です。同じディレクトリにはノードの資格情報、ログ、ノード上のテナントアプリのデータも保存されるため、バックアップの対象にし、削除しないでください。

`~/.nocobase-daemon` の代わりに別の場所を使う場合は、`nocobase-daemon` のすべてのコマンドを実行する前に環境変数 `NOCOBASE_DAEMON_HOME` を設定します。1 つのディレクトリは 1 つのプラットフォームにしか接続できません。同じサーバーを別のプラットフォームにも接続する場合は、そちらに別の `NOCOBASE_DAEMON_HOME` を使います。

### 設定項目

例のノードの設定ファイルは次のとおりです。

```yaml
schemaVersion: 1
server:
  url: https://tenants.example.com/main
  tls:
    allowUntrusted: false
node:
  name: lab-node-01
  appHost:
    type: in-process
    listen: 0.0.0.0
    port: 13101
    directory: hosts/default
  addresses:
    internal: http://192.168.0.5:13101
    public: null
```

| 設定項目 | 説明 |
| --- | --- |
| `server.url` | プラットフォームの URL。`/main` のパスを含めます。登録したプラットフォームと同じである必要があります |
| `server.tls.allowUntrusted` | プラットフォームの証明書の検証を省略するかどうか。HTTPS の場合にのみ有効です。本番環境では `false` のままにします |
| `node.name` | プラットフォームに表示されるノード名。ノード ID ではないため、変更してもノードとインスタンスの関連付けは変わりません |
| `node.appHost.type` | 常に `in-process` |
| `node.appHost.listen` | アプリケーションサービスの待ち受けアドレス。省略すると `127.0.0.1` だけで待ち受けます |
| `node.appHost.port` | アプリケーションサービスのポート。省略するとシステムが割り当て、起動のたびに変わることがあります |
| `node.appHost.directory` | テナントアプリの実行とデータのディレクトリ。`~/.nocobase-daemon` からの相対パスです。変更しないでください |
| `node.addresses.internal` | プラットフォームがノードにアクセスする内部アドレス。`http://` または `https://` とホスト、ポートで指定し、パスは含めません。`null` は未設定を表します |
| `node.addresses.public` | プラットフォームがノードにアクセスする公開アドレス。形式は内部アドレスと同じです |

### 設定変更後の再起動

`config.yml` を編集したら、`nocobase-daemon` を再起動します。

```bash
nocobase-daemon stop
nocobase-daemon start
```

再起動すると、ノードが新しい設定をプラットフォームに報告し、プラットフォームがアドレスを再チェックして、ノード詳細の **Configuration** タブに表示される値が更新されます。停止している間はこのノード上のテナントアプリも停止するため、メンテナンス時間帯に行ってください。

## よく使うコマンド

次のコマンドは、ノードサーバー上で `nocobase-daemon` をインストールしたユーザーとして実行します。

| コマンド | 用途 |
| --- | --- |
| `nocobase-daemon status` | 実行中かどうかと Host の状態を表示します。正常時は `Daemon running. App Host ready on port 13101.` と出力されます |
| `nocobase-daemon status --json` | 状態を JSON で出力します。監視スクリプト向けです。例：`{"running":true,"hostReady":true,"port":13101}` |
| `nocobase-daemon logs` | バックグラウンド実行時のログの直近部分を表示します |
| `nocobase-daemon stop` | `nocobase-daemon` を停止します。ノード上のテナントアプリも停止します |
| `nocobase-daemon start` | バックグラウンドで起動します |
| `nocobase-daemon start --foreground` | フォアグラウンドで実行します。systemd などのプロセス管理ツール向けです |
| `nocobase-daemon update --check` | プラットフォームが新しいバージョンを提供しているか確認します |
| `nocobase-daemon update` | プラットフォームが提供する新しいバージョンにアップグレードします。[nocobase-daemon のアップグレード](#nocobase-daemon-のアップグレード)を参照してください |

インストールコマンドで起動したバックグラウンドプロセスは、サーバーを再起動すると自動では起動しません。起動時に自動で実行するには、まず `nocobase-daemon stop` でバックグラウンドプロセスを停止し、systemd などのツールでフォアグラウンド実行させます。実行ユーザーが `nocobase` の場合の例：

```ini
[Unit]
Description=NocoBase Daemon
After=network-online.target
Wants=network-online.target

[Service]
User=nocobase
ExecStart=/home/nocobase/.local/bin/nocobase-daemon start --foreground
Restart=on-failure

[Install]
WantedBy=multi-user.target
```

## nocobase-daemon のアップグレード

`nocobase-daemon` の新しいバージョンはプラットフォームと一緒にリリースされます。[プラットフォームをアップグレード](run.md#プラットフォームのアップグレード)したあと、各リモートノードで次を実行します。

```bash
nocobase-daemon update --check
nocobase-daemon update
```

`update` は新しいバージョンをプラットフォームからダウンロードして検証し、切り替えます。以前のバージョンは保持されます。実行中の `nocobase-daemon` は処理中の作業を終えてからバックグラウンドで再起動し、ノード上のテナントアプリも一緒に再起動するため、メンテナンス時間帯に行ってください。

## 再接続と資格情報の取り消し

ノード詳細の右上にある **More actions** には、次の 2 つの操作があります。

- **Revoke credential**：ノードはすぐに切断され、以後プラットフォームに接続できなくなります。ノード上のテナントアプリは稼働を続け、プラットフォームとの関連付けも保持されます。サーバーを廃止するときや、資格情報が漏えいした恐れがあるときに使用します。
- **Connect again**：このノード用の新しいインストールコマンドを生成します。ノードサーバーで実行すると、プラットフォームに再接続します。ノード ID とノード上のインスタンスは変わりません。資格情報を取り消したあとに再び使うときや、同じサーバーに再インストールするときに使用します。

## トラブルシューティング

| 症状 | 対処 |
| --- | --- |
| ウィザードに、`localhost` または `127.0.0.1` でプラットフォームにアクセスしていると表示される | ノードからアクセスできるプラットフォームの URL（ドメインまたは内部 IP）でサインインし直してから追加します |
| ウィザードに、プラットフォームに `nocobase-daemon` のインストールパッケージがないと表示される | 現在のプラットフォームイメージにインストールパッケージが含まれていません。サービス提供者に新しいプラットフォームイメージを依頼してください |
| インストールコマンドが Node.js 24 が必要だと表示する | ノードに Node.js 24 以降をインストールし、`node` が `PATH` にあることを確認してから再実行します |
| ウィザードに、コマンドが無効になったと表示される | トークンが期限切れか取り消されています。**Regenerate command** をクリックし、新しいコマンドをサーバーで実行します |
| インストールまたは登録の際に証明書の検証に失敗する | プラットフォームに信頼された証明書を設定します。テスト環境でのみ、**Allow an untrusted platform certificate** をオンにできます |
| ノードは登録されたが、Host の起動に失敗した | ポートが使用中の場合は解放するか、`config.yml` のポートを変更して再起動します。そのほかの原因は `nocobase-daemon logs` で確認します |
| 管理接続がオフラインと表示される | ノードで `nocobase-daemon status` を実行し、停止していれば `nocobase-daemon start` を実行します。それでもオフラインの場合は、ノードからプラットフォームの URL にアクセスできるか確認します |
| アプリケーションのアドレスが到達不可と表示される | ノードのファイアウォール、待ち受け IP とポート、リバースプロキシがアプリケーションのパス、`/__live`、WebSocket を転送しているかを確認し、再チェックします |
| テナントの開通時にノードを選択できない | ノードで **Allow new deployments** がオフになっているか、到達可能なアドレスがありません。バージョンを選択できない場合は、そのバージョンがノードの環境向けにビルドされているか確認します |
| インストールコマンドが `This Daemon home belongs to a different Main` を報告する | このディレクトリはすでに別のプラットフォームに接続されています。新しい `NOCOBASE_DAEMON_HOME` を設定してから再実行します |
