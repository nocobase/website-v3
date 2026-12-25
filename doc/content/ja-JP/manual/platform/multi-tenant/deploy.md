---
title: デプロイと初期設定
metaDescription: "NocoBase マルチテナントプラットフォームの本番立ち上げ手順：リソースと公開 HTTPS ドメイン計画、Docker Compose での初期構築と起動、ライセンス・ブランド・タイムゾーン設定、外部ヘルスチェックと本体アップグレード。"
minimumEdition: enterprise
---

マルチテナントプラットフォームの運用開始前に、システム管理者と運用担当は**サーバー資源と公開ドメインの計画**、**プラットフォーム本体のデプロイと起動**、**ライセンス・ブランド・タイムゾーンの初期設定**の 3 つを完了します。

プラットフォームのコンテナイメージと License Key はエンタープライズ版として提供されます。入手方法は [NocoBase チームへお問い合わせ](https://www.nocobase.com/ja-JP/contact/)ください。以下では `<platform-image>` を実際のイメージ名・タグに読み替えてください。

## デプロイ前の計画

### 公開ドメインとリバースプロキシ

最初のテナントを開設する前に安定した HTTPS 公開アドレス（例：`https://tenants.example.com`）を決め、[リバースプロキシと HTTPS 設定](../../operations/deployment/reverse-proxy.md)を参考にパス・Cookie・WebSocket をそのまま透過するプロキシを構成します。

- テナントの SSO、ルーティング、ライセンス同期はすべてプラットフォームの公開アドレスに依存するため、本番ドメイン確定後の運用開始を推奨します。
- 事前検証のみであれば一時的に `http://<サーバーIP>:13000` も利用できますが、本番移行前に HTTPS へ切り替えてください。

### サーバーのメモリとディスク見積り

ホスト型テナントは[リモートノード](nodes.md#リモートノードの接続)を追加するまで同居の `Local Host` ノードで稼働します。メモリ要件は 1 テナント内の人数よりも**ホストするテナント数**に大きく左右されます。

- **メモリ**：各ホスト型テナントは独立プロセスとして稼働し、プラットフォームは新規起動可否の判定に**1 テナントあたり約 320 MB** を予約目安として計算します。休止中のテナントもアクセス時に自動起動するため全ホストテナント数で計算し、プラットフォーム本体・OS・同居データベースの余剰を加えてください。

  | ホストテナント数 | テナント予約メモリ目安 |
  | --- | --- |
  | 10 | 約 3.2 GB |
  | 50 | 約 16 GB |
  | 100 | 約 32 GB |

- **ディスク**：`storage/` にはプラットフォーム DB、アップロード済みバージョンパッケージ、SQLite テナント DB、アップロードファイル、既定 30 日保持の日次バックアップが保存されます。十分な空き容量を確保してください。

## プラットフォーム本体のデプロイ

### ディレクトリ準備と初期設定の生成

Docker と Docker Compose を導入した Linux サーバーを用意します（オフライン環境では先に `docker load -i <アーカイブ>` でイメージを取り込みます）。コンテナは UID `1000` で動作するため書き込み権限を付与します。

```bash
mkdir -p /srv/multi-tenant/storage
cd /srv/multi-tenant
sudo chown 1000:1000 . storage
```

`config.yml` を生成し、初回管理者パスワードを設定します（既定ユーザー名は `nocobase` で、初回起動時にユーザーテーブルが空のときのみ作成されます）。

```bash
docker run --rm \
  --mount "type=bind,src=$PWD,dst=/config" \
  <platform-image> \
  node dist/cli/index.js config init \
  --dialect sqlite \
  --config /config/config.yml

read -r -s -p 'Initial admin password: ' ADMIN_PASSWORD
export ADMIN_PASSWORD

docker run --rm \
  -e ADMIN_PASSWORD \
  -e APP_CONFIG_FILE=/config/config.yml \
  --mount "type=bind,src=$PWD,dst=/config" \
  <platform-image> \
  node dist/cli/index.js config set \
  --from-env users.initialAdmin.password=ADMIN_PASSWORD

unset ADMIN_PASSWORD
```

> [!NOTE] `config.yml` の厳重保管
> `config.yml` にはマスター鍵が含まれます。データベースとセットでバックアップし、アクセス権限を制限してください。再起動やアップグレード時も同じファイルを引き継ぎ、再生成しないでください。PostgreSQL などの外部 DB を使う場合は `--dialect` を該当 DB に変更し、`config.yml` に接続先を記載します。

### Docker Compose での起動

デプロイディレクトリに `docker-compose.yml` を作成します。

```yaml
services:
  platform:
    image: <platform-image>
    init: true
    restart: unless-stopped
    ports:
      - '127.0.0.1:13000:13000'
    environment:
      APP_BASE_PATH: /main
      APP_PUBLIC_ORIGIN: https://tenants.example.com
    volumes:
      - type: bind
        source: ./config.yml
        target: /app/config.yml
        read_only: true
      - type: bind
        source: ./storage
        target: /app/storage
```

- `APP_PUBLIC_ORIGIN` には `/main` を含めない公開スキーム・ドメイン・ポートを指定します。同一ホストにリバースプロキシを置かない場合はポート公開を `'13000:13000'` に変更してください。
- 設定と DB 接続を検証してから起動し、ヘルスチェック完了を待ちます。

```bash
docker compose -p multi-tenant run --rm --no-deps platform \
  node dist/cli/index.js config check --connect

docker compose -p multi-tenant up -d --wait --wait-timeout 180
```

失敗・タイムアウト時は `docker compose -p multi-tenant logs --tail=100 platform` でログを確認します。起動後、`<公開アドレス>/main/` を開き `nocobase` と設定パスワードでログインします。

### 既定ノードの稼働確認

起動時に同じコンテナ内で既定ローカルノード `Local Host` が自動起動します。テナントへのブラウザ通信はプラットフォームの公開ドメイン経由で処理されるため、追加ポート公開は不要です。

**運用監視 › デプロイノード** を開き、`Local Host` が **稼働中** であることを確認してください。サーバーを追加する場合は[デプロイノード](nodes.md)を参照してください。

## 初期設定

**システム設定** には **基本情報・ログインとセキュリティ・通知・バックアップ・AI とモデル・API キー・ライセンス・その他の設定** の 8 タブがあります。

![マルチテナントプラットフォームのシステム設定 › 基本情報：公開アドレス一括同期、ホワイトラベルのブランド名・ロゴ・テーマ色、サポート連絡先、タイムゾーンを設定](https://static-docs.nocobase.com/v3/manual/platform/multi-tenant-settings.webp)

最初のテナントを開設する前に、次の 3 項目を確認してください。

### License Key の登録

**システム設定 › ライセンス** を開き、提供された License Key を入力して有効化を確認します。プラットフォーム本体の更新有無もこのタブで確認できます。

### ブランドのホワイトラベルとサポート連絡先

**システム設定 › 基本情報** でプラットフォーム正式名称、略称、ロゴ（画像または短い文字）、テーマカラーを設定します。ログイン画面、ブラウザタイトル、各テナントの「プラットフォームアカウントでログイン」ボタンへ反映されます。

あわせて**サポートメール**を登録すると、顧客ライセンスの期限間近リマインドが自動送信されます。

### プラットフォームタイムゾーンと公開アドレス同期

- **プラットフォームタイムゾーン**：ライセンス期限、テストテナント有効期間、更新通知、日次レポート、すべての自動バックアップ時刻は**プラットフォームタイムゾーン基準**で処理されます。サーバー既定が UTC の場合は業務地域のタイムゾーン（例：`Asia/Tokyo`）へ変更し、日中ピーク帯にバックアップが走らないようにしてください。
- **公開アドレス変更の一括同期**：後日やむを得ず公開アドレスを変更した場合、基本情報の上部に旧アドレス参照中のテナントが自動検出され、**すべて更新** で SSO 設定を一括同期できます。

## 外部ヘルスチェックと本体アップグレード

### プロセス生存監視とプラットフォーム健全性エンドポイント

認証不要の 2 つのエンドポイント（正常 `200`、異常 `503`）を提供します。パスにはプラットフォーム基点を含めてください（例：`https://tenants.example.com/main/api/platformHealth`）。

| エンドポイント | 検査内容 | 推奨接続先 | 異常時の対応 |
| --- | --- | --- | --- |
| `/main/api/healthz` | プロセス生存のみ（外部依存を見ない） | Docker、プロセス監視 | プロセスを自動再起動 |
| `/main/api/platformHealth` | DB 接続可否、ストレージ書込可否、直近 5 分のアラート巡回 | クラウド監視、外形監視、LB | 運用者へ通知。コンテナ生存確認には**使わない** |

> [!NOTE] `/main/api/platformHealth` をコンテナ再起動条件にしない
> DB の一時的な瞬断でも `503` を返すため、コンテナ再起動に連動させると再起動ループを招きます。

### プラットフォーム本体のアップグレード

1. **システム設定 › バックアップ** で即時バックアップを実行し、デプロイディレクトリの `storage/` と `config.yml` を丸ごとバックアップします。
2. `docker-compose.yml` のイメージタグを新バージョンへ書き換えて再起動します。

   ```bash
   docker compose -p multi-tenant up -d --wait --wait-timeout 180
   ```

3. 起動時にプラットフォーム DB マイグレーションが自動実行されます。ログイン後、左下のバージョン番号、`Local Host`、既存テナントの稼働を確認してください。
4. リモートノードを運用している場合は、順にメンテナンスモードへ入れて `nocobase-daemon` を更新します（[デプロイノード](nodes.md#リモートノードの保守)参照）。

> プラットフォーム本体を更新しても**顧客テナントアプリは自動アップグレードされません**。テナント更新は[バージョンとアップグレード](releases.md)から計画的に実施してください。

## 関連ドキュメント

- テナントアプリの準備とパッケージ化：[テナントアプリ開発](tenant-app.md)
- コンソールのログインセキュリティとチーム権限：[セキュリティと権限](security-and-permissions.md)
- リバースプロキシと HTTPS 設定：[リバースプロキシと HTTPS 設定](../../operations/deployment/reverse-proxy.md)
