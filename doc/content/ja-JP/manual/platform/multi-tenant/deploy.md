---
title: デプロイと初期設定
metaDescription: "NocoBase マルチテナントプラットフォームの初期導入ガイド：テナント数ベースの容量計画、HTTPS 公開アドレス、Docker Compose 起動、ライセンス・ホワイトラベル・タイムゾーン設定、ヘルスチェックと本体更新。"
minimumEdition: enterprise
---

最初の顧客を受け入れる前に、システム管理者は **安定した HTTPS アドレスと容量計画**、**プラットフォーム本体のデプロイと起動**、**ライセンス・ホワイトラベル・タイムゾーンの初期設定** を整えます。プラットフォームイメージとライセンスキーは [NocoBase チームまでお問い合わせ](https://www.nocobase.com/contact/)ください。

## デプロイ前の計画

Docker と Docker Compose を備えた Linux サーバーを用意し（オフライン環境では先に `docker load -i <アーカイブ>` を実行）、先に 2 つの前提を固めます。

- **安定した HTTPS 公開アドレスを確定する**：テナント SSO コールバック・ルーティング・ライセンス同期はすべてプラットフォームの公開アドレス（例：`https://tenants.example.com`）に依存します。最初のテナントを作る前に[リバースプロキシと HTTPS](../../operations/deployment/reverse-proxy.md)（パス・Cookie・WebSocket 透過）を確定してください。
- **ホストテナント数でメモリとディスクを見積もる**：ホスト型テナントは顧客ごとに独立インスタンスとして動くため、プラットフォームは**1 テナントあたり約 320 MB** を基準に起動余力を判定します（スリープ中もアクセス時に起動するため総数ベースで計画し、プラットフォーム本体・OS・同居 DB の余力を加算）。ディスクはバージョンパッケージ、テナントファイル、既定 30 日分の日次バックアップを収容できる容量を確保します。

  | ホストテナント数 | テナント用メモリ目安 |
  | --- | --- |
  | 10 社 | 約 3.2 GB |
  | 50 社 | 約 16 GB |
  | 100 社 | 約 32 GB |

## プラットフォーム本体のデプロイ

### 初期設定と起動

コンテナは UID `1000` で動作します。ディレクトリを用意して `config.yml` と初回管理者パスワードを設定します（既定ユーザー名は `nocobase`、初回起動時にユーザーテーブルが空のときのみ作成。PostgreSQL 等の外部 DB を使う場合は `--dialect` を変更して `config.yml` に接続情報を記載します）。

```bash
mkdir -p /srv/multi-tenant/storage && cd /srv/multi-tenant
sudo chown 1000:1000 . storage

docker run --rm --mount "type=bind,src=$PWD,dst=/config" <platform-image> \
  node dist/cli/index.js config init --dialect sqlite --config /config/config.yml

read -r -s -p 'Initial admin password: ' ADMIN_PASSWORD && export ADMIN_PASSWORD
docker run --rm -e ADMIN_PASSWORD -e APP_CONFIG_FILE=/config/config.yml \
  --mount "type=bind,src=$PWD,dst=/config" <platform-image> \
  node dist/cli/index.js config set --from-env users.initialAdmin.password=ADMIN_PASSWORD
unset ADMIN_PASSWORD
```

> `config.yml` にはマスターキーが含まれるため DB とセットで保管し、再起動やアップグレード時も再生成せず引き継いでください。

`docker-compose.yml` を作成します（`APP_PUBLIC_ORIGIN` には `/main` を含めません。同一ホストにリバースプロキシがない場合はポートを `'13000:13000'` に変更します）。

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

設定チェックのうえ起動します（失敗時は `docker compose -p multi-tenant logs --tail=100 platform` を確認）。

```bash
docker compose -p multi-tenant run --rm --no-deps platform node dist/cli/index.js config check --connect
docker compose -p multi-tenant up -d --wait --wait-timeout 180
```

`<公開アドレス>/main/` へログインし、**運用監視 › デプロイノード** で内蔵 `Local Host` ノードが **稼働中** であることを確認します（ブラウザ通信はプラットフォーム経由で処理されるため追加ポート公開は不要です）。

## 初期設定

**システム設定** には **基本情報・ログインとセキュリティ・通知・バックアップ・AI とモデル・API キー・ライセンス・その他設定** の 8 タブが並びます。

![マルチテナントプラットフォームのシステム設定 › 基本情報：公開アドレス一括同期、ホワイトラベルのブランド名・ロゴ・テーマ色、サポート連絡先、タイムゾーンを設定](https://static-docs.nocobase.com/v3/manual/platform/multi-tenant-settings.webp)

稼働開始前に次の 4 点を確認してください。

1. **ライセンスキー適用**（**ライセンス**タブ）：交付されたキーを入力して有効状態を確認します。
2. **ホワイトラベルとサポートメール**（**基本情報**タブ）：プラットフォーム正式名・略称・ロゴ（画像アップロードまたは短文字）・アクセントカラーを設定すると、ログイン画面や各テナントの「プラットフォームアカウントでログイン」画面へ統一反映されます。**サポートメール**を登録するとライセンス期限アラートが自動通知されます。
3. **プラットフォームタイムゾーン**（**基本情報**タブ）：ライセンス期限、テストテナント有効期間、更新通知、日次ブリーフィング、自動バックアップ時刻は**すべてこのタイムゾーン基準**で動きます。業務地域のタイムゾーン（例：`Asia/Tokyo`）を必ず設定し、UTC のまま業務時間中にバックアップが走らないようにしてください。
4. **公開アドレス変更時の一括同期**：公開アドレスが変わった場合、基本情報上部が旧アドレス参照中のテナントを自動検知し、**一括更新**で SSO コールバックを修復できます。

## 外部ヘルスチェックとプラットフォーム更新

### 2 つの監視エンドポイント（混同禁止）

どちらもログイン不要で正常 `200`、異常 `503` を返します。

- **生存確認プローブ**（`/main/api/healthz`）：外部依存を見ずプロセス生存のみ確認——Docker やプロセス管理の自動再起動プローブに設定します。
- **プラットフォーム健全性チェック**（`/main/api/platformHealth`）：DB 疎通・ストレージ書込可否・直近 5 分のアラート巡回動作を総合確認——クラウド監視や外形監視の **SRE 通知用** に使い、コンテナ自動再起動プローブにはしないでください。

### プラットフォーム本体のアップグレード

1. 先にプラットフォームの即時バックアップを実行し、デプロイディレクトリの `storage/` と `config.yml` をバックアップします。
2. `docker-compose.yml` のイメージタグを新バージョンへ更新し、`docker compose -p multi-tenant up -d --wait --wait-timeout 180` を実行します（DB マイグレーションは起動時に自動実行）。
3. リモートノードがある場合は 1 台ずつメンテナンスへ入れ、`nocobase-daemon` を更新してからメンテナンスを終了します（[デプロイノード](nodes.md#リモートノードの保守)参照）。

> プラットフォーム本体を更新しても**顧客テナントアプリは自動アップグレードされません**。テナント更新は[バージョンとアップグレード](releases.md)から計画的に進めてください。
