---
title: "アップグレードとバックアップ"
description: "Studio のバックアップと復元、サーバー・runner・CLI の更新を行います。"
---

## バックアップする

データベース、設定、暗号化キー、ファイルをまとめて保存します。以下は[デプロイ手順](../setup/install.md)の Compose と PostgreSQL を使う例です。

| 対象 | 保存するもの |
| --- | --- |
| データベース | PostgreSQL のダンプ、またはマネージドデータベースのバックアップ |
| 設定 | `config.yml`、Compose ファイル、その他の使用中の設定ファイル |
| キー | `config.yml` の `secrets.keys`とプッシュ通知の秘密鍵 |
| ファイル | `storage`、オブジェクトストレージのファイル、スキル、成果物 |

デプロイディレクトリで実行します。

```bash
mkdir -p backup
BACKUP_FILE="backup/studio-$(date +%F-%H%M%S).dump"
docker compose exec -T postgres pg_dump -U studio -Fc studio > "$BACKUP_FILE"
printf '%s\n' "$BACKUP_FILE"
```

ユーザー名とデータベース名は実際の設定に合わせてください。バックアップ中は書き込みを停止するか、データベースとファイルの整合性を保てるスナップショットを使います。業務アプリのデータベースは別にバックアップします。

## 復元する

1. Studio を停止し、現在のデータのコピーを保存します。
2. 同じバックアップ時点の設定、キー、ファイル、データベースを復元します。
3. そのバックアップに対応するバージョンのイメージを起動します。
4. サインイン、プロジェクトのタスク、ファイルのダウンロード、Git 接続を確認します。

復元前にバックアップ日時と復元先を確認します。次の例のパスはバックアップ時に表示されたパスに、ユーザー名とデータベース名は実際の値に置き換えます。復元先には空のデータベースを用意します。

```bash
BACKUP_FILE="backup/studio-2026-12-18-093000.dump"
docker compose exec -T postgres pg_restore -U studio -d studio < "$BACKUP_FILE"
```

既存データがある場合は、バックアップのレコードを追加するのではなく、チームの置き換え手順に従ってください。復元時には `config.yml` の元の `secrets.keys` を保持してください。

## Studio をアップグレードする

商用版では、[Settings › License](../setup/license.md) の **Check for updates** で更新先のバージョンが対象か確認します。

1. Studio をバックアップし、利用中のエディションに合う新しいタグを選びます。CE は[デプロイ手順](../setup/install.md)にある公開レジストリ、プロフェッショナル版とエンタープライズ版は提供されたレジストリを使用します。
2. Compose ファイルの `services.studio.image` を更新します。
3. イメージを取得し、Studio コンテナを再作成します。

```bash
docker compose pull studio
docker compose up -d studio
docker compose ps
docker compose logs --tail=100 studio
```

マイグレーションは起動時に実行されます。サービスの正常性、サインイン、タスク、ランタイムを確認してください。

古いイメージに戻す前に、データベースの互換性を確認します。マイグレーションを戻す必要がある場合は、更新前のデータベースとファイルを復元し、対応する旧バージョンを起動してください。

## runner と CLI を更新する

runner は自動で更新できます。マシン上で次のコマンドを実行することもできます。

```bash
nocobase-runner update
nb-studio update
```

`nb-studio update` はインストール済みのスキルも更新します。互換性のないバージョンは、ランタイム画面に更新が必要と表示されます。
