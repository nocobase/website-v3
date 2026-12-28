---
title: PM2 でデプロイ（app-installer）
metaDescription: NocoBase 3 のデプロイアーカイブをビルド・転送し、Linux サーバー上で @nocobase/app-installer による初回インストール・PM2 起動・自動起動・安全なアップグレードとロールバックを行う手順を解説します。
---

PM2 デプロイでは、公式ツール `@nocobase/app-installer` がデプロイアーカイブを専用ディレクトリへ展開し、設定初期化・マイグレーション・リリース切替・バックアップ・ロールバックと PM2 プロセス登録まで一貫管理します。ソースコードは開発機に残し、サーバー上の設定とデータはリリースディレクトリの外に分離して保持します。

## デプロイ前の準備

> [!WARNING]
> 以下のサーバー IP と HTTP を使う例は信頼できる社内ネットワークでの確認用です。インターネット公開前に[リバースプロキシと HTTPS の設定](reverse-proxy.md)でドメイン・HTTPS・プロキシを構成してください。

- **ビルド側**：Node.js 24 以上、pnpm 11、テスト通過済み（未作成の場合は[アプリの作成と起動](../../start/create-and-start.md)を参照）。
- **サーバー側**：Linux（または macOS。Windows は WSL を利用）、Node.js 24 以上、グローバルインストール済みの PM2 4.3 以上（`npm install -g pm2`。`pm2 startup` が実パスを必要とするため `npx pm2` は使わない）。

以下は **Linux x64/glibc・SQLite 単一インスタンス**、SSH 先 `deploy@server`、インストール先 `/srv/nocobase/my-app`、PM2 名 `nocobase-my-app`、ポート `13000`、マウントパス `/main` の例です。PostgreSQL や MySQL を使う場合はパッケージ作成前にドライバー（例：`pnpm add @nocobase/db-postgres`）を追加してください。

> **公開 npm アプリの直接インストール（`--app`）**：ローカルの `--archive` だけでなく、公開／プライベート npm レジストリへ公開済みのアプリをサーバー上で直接導入することもできます（例：`npx --yes @nocobase/app-installer install /srv/nocobase/crm --app @acme/crm --origin https://crm.example.com`。サーバーに pnpm 11 以上とビルド用メモリ・ディスク容量が必要）。

## Agent を使ってデプロイ

ローカルの Coding Agent へサービスアカウントの SSH アクセスを用意し、パスワードや鍵はプロンプトに直接書かず安全な方法で渡します。

### 初回デプロイ

```prompt
この開発機で現在のアプリをビルド・アーカイブ化してサーバーへ転送し、@nocobase/app-installer で PM2 初回インストールを完了してください。

サーバー：<SSH ユーザーとアドレス>
インストール先ディレクトリ：<サーバー上の絶対パス（例：/srv/nocobase/my-app）>
公開 URL：<ベースパスを含む完全な URL（例：https://apps.example.com/main/）>
データベース：開発データやサンプルデータを含めない新規 SQLite データベース

初期管理者パスワードを安全に設定し、設定と業務データをリリースディレクトリ外に分離してください。
導入後、ログイン・主要業務の読み書き・PM2 再起動による永続化を確認し、URL・status 結果・自動起動設定の完了状況を報告してください。
```

### 新バージョンのデプロイ

```prompt
現在のプロジェクトの新バージョンをビルド・アーカイブ化して転送し、既存サーバー上で @nocobase/app-installer upgrade により更新してください。

サーバー：<SSH ユーザーとアドレス>
既存インストール先ディレクトリ：<サーバー上の絶対パス>
許容ダウンタイム：<メンテナンス時間帯>

既存の公開 URL・config.yml・secrets.keys・データベース・アップロードファイルを維持し、再初期化しないでください。
先に更新計画とバックアップ範囲を確認してから適用し、既存データ・権限・新機能を検証してください。失敗時はロールバック結果とデータ影響も報告してください。
```

## 手動での初回インストール

端末は 2 つに分けると安全です。**ビルド側端末**でビルドと転送を行い、**サーバー端末**（常に同一サービスアカウント）ですべての `@nocobase/app-installer` と `pm2` コマンドを実行します。

### デプロイパッケージ作成とサーバー準備

**ビルド側**のアプリルートで対象サーバー向けにビルドします。

```bash
pnpm build --target linux-x64 --node-version 24 --tar
```

`storage/exports/dist.tar.gz` にビルド済みコード・本番依存・設定テンプレートがまとまります（開発 DB や鍵は含まれないためサーバーでの `pnpm install` は不要）。ARM64 は `linux-arm64`、Alpine などは対応する musl ターゲットを指定します。

サーバーへ転送します。

```bash
scp storage/exports/dist.tar.gz deploy@server:/tmp/my-app.tar.gz
```

**サーバー**で Node と PM2 を確認し、新しい空ディレクトリを作成します。

```bash
node --version
node -p "process.platform + '-' + process.arch"
command -v pm2 || npm install -g pm2

sudo mkdir -p /srv/nocobase/my-app
sudo chown "$(id -u):$(id -g)" /srv/nocobase/my-app
```

### app-installer の実行とアクセス先設定

**サーバー**の同一端末で初期管理者パスワード変数をセットし、`install` を実行して直後に変数を消去します（`YOUR_SERVER_IP` は実際のアドレスに置換）。

```bash
read -r -s -p 'Initial admin password: ' MY_APP_ADMIN_PASSWORD
export MY_APP_ADMIN_PASSWORD

npx --yes @nocobase/app-installer install /srv/nocobase/my-app \
  --archive /tmp/my-app.tar.gz \
  --origin http://YOUR_SERVER_IP:13000 \
  --base-path /main \
  --host 0.0.0.0 \
  --port 13000 \
  --name nocobase-my-app \
  --dialect sqlite \
  --set app.sampleData=false \
  --set-from-env users.initialAdmin.password=MY_APP_ADMIN_PASSWORD \
  --json

unset MY_APP_ADMIN_PASSWORD
```

*(プレリリース版を指定する場合は `@nocobase/app-installer@beta` や固定バージョンを付与してください。パスワード類は必ず `--set-from-env` 経由で渡し、`--set` に直書きしないでください。)*

- **PostgreSQL などの外部 DB を使う場合**：`--dialect postgres` に変更し、`--set database.connections.main.host=...`、`--set database.connections.main.username=...`、`--set-from-env database.connections.main.password=...` を追加します。
- **同一ホストの HTTPS リバースプロキシ背後で動かす場合**：`--origin https://apps.example.com --base-path /main --host 127.0.0.1 --port 13000` を指定し、[リバースプロキシと HTTPS の設定](reverse-proxy.md)へ進みます。

### 状態確認・自動起動設定・永続化検証

```bash
npx --yes @nocobase/app-installer status --dir /srv/nocobase/my-app --json
curl --fail http://127.0.0.1:13000/main/api/healthz
```

`result.health.ok` が `true`、`result.process.status` が `online`、`result.pending` が `null` であることを確認します。続いてサーバー再起動時の自動起動を構成します（`pm2 startup` が出力したシステムコマンドを実行してから `pm2 save` を実行）。

```bash
pm2 startup
pm2 save
```

インストール先では設定とデータがリリース群と分離されます。

```text
/srv/nocobase/my-app/
├── installer.json    # インストール情報と取得元
├── app.env           # ポート・公開オリジン・マウントパス
├── config.yml        # アプリ設定と secrets.keys
├── storage/          # SQLite DB とアップロードファイル
├── logs/             # ログ
├── backups/          # アップグレード前の自動バックアップ
├── current -> releases/<release>/app
└── releases/
```

ブラウザからログインしてレコード作成とファイルアップロードを試したあと `pm2 restart nocobase-my-app` を実行し、再ログインしてデータが保持されていることを確認してください。

## 手動での新バージョンデプロイ

### ビルド転送と更新計画の事前確認

**ビルド側**で再ビルドして転送します（`storage/exports/dist.tar.gz` は上書きされるため、旧パッケージを残す場合は先に退避）。

```bash
pnpm build --target linux-x64 --node-version 24 --tar
scp storage/exports/dist.tar.gz deploy@server:/tmp/my-app-new.tar.gz
```

**サーバー**で状態を確認し、末尾の `--yes` なしで `upgrade` を実行して計画を確認します（`--origin` や `--port` など初回専用フラグは不要です）。

```bash
npx --yes @nocobase/app-installer status --dir /srv/nocobase/my-app --json

npx --yes @nocobase/app-installer upgrade \
  --dir /srv/nocobase/my-app \
  --archive /tmp/my-app-new.tar.gz --json
```

更新が必要な場合は `CONFIRMATION_REQUIRED` が返り、想定ダウンタイム・バックアップ対象・保留マイグレーションが示されます（この時点では旧バージョンが稼働したままです）。

### バックアップ範囲の確認とアップグレード実行

- **自動バックアップ対象**：アプリ停止後に、設定上の SQLite DB ファイル、`config.yml`、`app.env` が自動バックアップされます。
- **別途バックアップが必要な対象**：アップロードファイル（`storage/`）、外部 DB（PostgreSQL / MySQL）、オブジェクトストレージは事前にバックアップします。外部 DB 時はバックアップ完了後に `--backup-done` を付与します。
- **チェックサム変更の検出**：`CHECKSUM_REPAIR_REQUIRED` が返った場合はリリースノートで妥当性を確認し、計画が提示した `--repair-checksums <token>` を明示指定します（通常の `--yes` ではスキップされません）。

計画を確認したら末尾に `--yes` を付けて実行します（先頭の `npx --yes` はツール取得確認のみで、末尾の `--yes` がアップグレード実行確認です）。

```bash
npx --yes @nocobase/app-installer upgrade \
  --dir /srv/nocobase/my-app \
  --archive /tmp/my-app-new.tar.gz --yes --json
```

完了後に `status` とブラウザ上の実動作確認を行います。既定では直近 3 リリースが保持されます（`--keep` で変更可能）。

### 更新失敗とロールバック

失敗時は再初期化せず、まず `status` で現在バージョンと `pending` を確認してください。終了コード `3` は失敗後に旧版へ自動ロールバック済み、終了コード `4` はロールバックも失敗し停止中であることを示します。JSON の `error.suggestions` に沿って対処します。

直前のリリースへ手動ロールバックする場合は、計画確認のあと実行します。

```bash
# 1. ロールバック計画とデータ影響を確認
npx --yes @nocobase/app-installer rollback --dir /srv/nocobase/my-app --json

# 2. 確認後に実行
npx --yes @nocobase/app-installer rollback --dir /srv/nocobase/my-app --yes --json
```

> マイグレーションを伴う更新のロールバックでは停止前 SQLite バックアップを復元するため、バックアップ後の書き込みは失われます。外部 DB とアップロードファイルは個別に復元してください。旧コードが現行スキーマと互換であると確信できる場合のみ `--no-restore` を検討します。

## 日常管理とトラブルシューティング

**サーバー**で同一サービスアカウントから実行します。

```bash
pm2 status nocobase-my-app
pm2 logs nocobase-my-app --lines 100
pm2 restart nocobase-my-app
pm2 stop nocobase-my-app
```

ポート・マウントパス・`APP_PUBLIC_ORIGIN` を変更するときはインストール先の `app.env` を編集し（`current` シンボリックリンクや `releases/` 内のファイルは直接書き換えない）、PM2 を再起動してリバースプロキシも更新します。

| 現象 | 対応方法 |
| --- | --- |
| `PORT_IN_USE` | 空きポートに変更し、`--origin` とプロキシ設定も合わせる |
| `DRIVER_MISSING` | ソースの本番 `dependencies` に対象 DB ドライバーを追加して再ビルド |
| `START_FAILED` | JSON のログパスまたはインストール先 `logs/` を確認し、設定・DB・マイグレーションエラーを調査 |
| `status` は正常だがブラウザで開けない | バインドアドレス、ファイアウォール、DNS、プロキシ、マウントパス（`/main/` 等）を確認 |

## 関連ドキュメント

- デプロイ方式の比較と原則：[本番デプロイ概要](overview.md)
- ドメイン、HTTPS、WebSocket 設定：[リバースプロキシと HTTPS の設定](reverse-proxy.md)
- 設定レイヤー、ランタイムストア、鍵管理：[アプリ設定](../configuration.md)
- フレームワーク更新と複数インスタンス構成：[バージョンアップグレード](../upgrade.md)、[クラスター構成概要](../cluster/overview.md)
