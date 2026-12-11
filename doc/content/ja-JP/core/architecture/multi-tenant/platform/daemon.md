---
title: nocobase-daemon リファレンス
metaDescription: リモートノードで動く nocobase-daemon の設定ファイル、設定項目、よく使うコマンド、起動時の自動起動、アップグレード方法。
---

`nocobase-daemon` はリモートノードで動くバックグラウンドサービスです。プラットフォームに登録して管理接続を維持し、リソースを報告し、ノード上でテナントアプリを実行します。接続の手順は[リモートノードの接続](remote-nodes.md)を参照してください。このページでは、接続後にノードのサーバーで行う設定と保守を説明します。

以下のコマンドは、ノードのサーバーでインストールしたユーザーとして実行します。

## 設定ファイル

設定ファイルは、既定では実行ユーザーのホームディレクトリにある `~/.nocobase-daemon/config.yml` です。同じディレクトリにはノードの認証情報、ログ、ノード上のテナントアプリのデータも保存されます。バックアップの対象にし、削除しないでください。

`~/.nocobase-daemon` を別の場所に置く場合は、すべての `nocobase-daemon` コマンドを実行する前に環境変数 `NOCOBASE_DAEMON_HOME` を設定します。1 つのディレクトリは 1 つのプラットフォームにしか接続できません。同じサーバーを別のプラットフォームにも接続する場合は、別の `NOCOBASE_DAEMON_HOME` を使います。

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
| `server.url` | プラットフォームの URL。`/main` のパスを含みます。登録したプラットフォームと同じである必要があります |
| `server.tls.allowUntrusted` | プラットフォームの証明書の検証を省略するか。HTTPS のときだけ有効です。本番環境では `false` のままにします |
| `node.name` | プラットフォームに表示されるノード名。ノード ID ではないため、変更してもノードとインスタンスの関係は変わりません |
| `node.appHost.type` | 常に `in-process` |
| `node.appHost.listen` | アプリケーションサービスの待ち受けアドレス。省略すると `127.0.0.1` だけで待ち受けます |
| `node.appHost.port` | アプリケーションサービスのポート。省略するとシステムが割り当て、起動のたびに変わることがあります |
| `node.appHost.directory` | テナントアプリの実行ディレクトリとデータディレクトリ。`~/.nocobase-daemon` からの相対パスです。変更しないでください |
| `node.addresses.internal` | プラットフォームが内部ネットワークでノードにアクセスするアドレス。`http://` または `https://` にホストとポートを付け、パスは含めません。`null` は未設定です |
| `node.addresses.public` | プラットフォームが公開ネットワークでノードにアクセスするアドレス。形式は同じです |

### 設定を変更したら再起動する

`config.yml` を変更したら `nocobase-daemon` を再起動します。

```bash
nocobase-daemon stop
nocobase-daemon start
```

再起動するとノードが新しい設定を報告し、プラットフォームがアドレスを確認し直して、ノード詳細の待ち受けアドレスや入口の状態が更新されます。停止中はこのノードのテナントアプリも停止するため、先にノードを[メンテナンスに入れ](nodes.md#メンテナンスの開始と終了)、メンテナンスの時間帯に行ってください。

プラットフォームのノード詳細で **⋯ → Reconnect** をクリックし、ウィザードでアドレスやポートを変更して、新しく生成されたコマンドをノードで実行する方法もあります。

## よく使うコマンド

| コマンド | 内容 |
| --- | --- |
| `nocobase-daemon status` | 動作しているかとアプリケーションサービスの状態を表示します。正常なら `Daemon running. App Host ready on port 13101.` と出力されます |
| `nocobase-daemon status --json` | 状態を JSON で出力します。監視スクリプト向けです。例：`{"running":true,"hostReady":true,"port":13101}` |
| `nocobase-daemon logs` | バックグラウンドのログの最新部分を表示します |
| `nocobase-daemon stop` | `nocobase-daemon` を停止します。ノード上のテナントアプリも停止します |
| `nocobase-daemon start` | バックグラウンドで起動します |
| `nocobase-daemon start --foreground` | フォアグラウンドで実行します。systemd などのプロセス管理ツール向けです |
| `nocobase-daemon update --check` | プラットフォームが新しいバージョンを提供しているか確認します |
| `nocobase-daemon update` | プラットフォームが提供する新しいバージョンにアップグレードします |

## 起動時の自動起動

インストールコマンドで起動したバックグラウンドプロセスは、サーバーを再起動すると自動では起動しません。起動時に自動で起動させるには、まず `nocobase-daemon stop` でバックグラウンドプロセスを停止し、systemd などのツールでフォアグラウンド実行させます。実行ユーザーが `nocobase` の例：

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

`nocobase-daemon` の新しいバージョンはプラットフォームと一緒にリリースされます。[プラットフォームをアップグレード](run.md#プラットフォームのアップグレード)したら、各リモートノードで次を実行します。

```bash
nocobase-daemon update --check
nocobase-daemon update
```

`update` はプラットフォームから新しいバージョンをダウンロードして検証し、切り替えます。以前のバージョンは保持されます。動作中の `nocobase-daemon` は処理中の作業を終えてからバックグラウンドで再起動し、ノード上のテナントアプリも再起動するため、メンテナンスの時間帯に行ってください。アップグレード後、ノード詳細の nocobase-daemon のバージョンが更新されます。

## ノード側の問題

| 症状 | 対処 |
| --- | --- |
| `nocobase-daemon status` で動作していないと表示される | `nocobase-daemon start` を実行し、`nocobase-daemon logs` で停止した理由を確認します |
| アプリケーションサービスが起動しない | ポートが使用中なら解放するか、`config.yml` でポートを変更して再起動します。その他の原因は `nocobase-daemon logs` で確認します |
| インストールコマンドで `This Daemon home belongs to a different Main` と表示される | このディレクトリはすでに別のプラットフォームに接続されています。新しい `NOCOBASE_DAEMON_HOME` を設定してから再実行します |
| サーバーの再起動後にノードが接続切断と表示される | インストールコマンドで起動したプロセスは自動では起動しません。[起動時の自動起動](#起動時の自動起動)のとおり systemd で実行させます |
