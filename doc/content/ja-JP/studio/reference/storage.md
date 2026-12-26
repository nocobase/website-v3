---
title: ストレージ設定
metaDescription: Studio のタスク添付ファイル、スキル、リリースビルド成果物に向けてローカルディスク、S3 互換オブジェクトストレージ、Alibaba Cloud OSS とサイズ上限を設定します。
---

Studio では、タスクやセッションの添付ファイル、スキルライブラリファイル、リリースビルド成果物の保存先として、ローカルディスク、S3 互換オブジェクトストレージ、または Alibaba Cloud OSS を利用できます。デプロイ構成に合わせてユーザーアップロードとビルド成果物の保存先を分離し、ディスクごとに単一ファイルのサイズ上限を個別に設定することも可能です。

`config.yml` の編集・マージおよびコンテナ再作成の共通ルールは[設定項目リファレンス](config.md)を参照してください。以下に対応ドライバーの一覧と、そのまま `config.yml` にマージできる設定例を示します。

| ドライバー（`driver`） | 対象ストレージ | 添付ファイルアップロード | ビルド成果物ストレージ |
| --- | --- | --- | --- |
| `fs` | ローカル永続ディスクまたは共有マウントディレクトリ | 対応 | 対応 |
| `s3` | Amazon S3 および MinIO、R2 などの S3 互換サービス | 対応 | 対応 |
| `oss` | Alibaba Cloud OSS ネイティブ API | 対応 | ディスク名参照は現時点未対応 |

## ローカルディスクストレージ

Studio は既定でローカルファイルシステムストレージ（`driver: fs`）を使用します。Docker デプロイでは、コンテナ内の `/app/storage` を必ずホスト側の永続ディレクトリへマウントし、Studio プロセスに読み書き権限を付与してください。

```yaml
drive:
  default: local
  disks:
    local:
      driver: fs
      location: /app/storage
      visibility: private
```

非 Docker 環境では、`location` を実際の永続化ディレクトリパスに変更します。

## S3 互換オブジェクトストレージ

Amazon S3、MinIO、Cloudflare R2 などの S3 互換サービスを使用する場合は、`driver: s3` とプライベートアクセスを指定します。

```yaml
drive:
  default: s3
  disks:
    s3:
      driver: s3
      bucket: example-studio-files
      region: us-east-1
      supportsACL: false
      visibility: private
      credentials:
        accessKeyId: replace-with-access-key-id
        secretAccessKey: replace-with-access-key-secret
```

| フィールド | 説明 |
| --- | --- |
| `bucket` / `region` | バケット名とリージョン |
| `endpoint` | MinIO、Cloudflare R2 などの S3 互換サービス利用時にエンドポイント URL を指定（Amazon S3 では省略可） |
| `forcePathStyle` | パス形式のバケット URL を要求する互換サービスでは `true` に設定 |
| `supportsACL` | オブジェクト ACL が無効化されたバケットでは `false` に設定 |
| `credentials` | アクセスキーを設定。`{}` を指定すると AWS SDK の既定認証チェーン（IAM ロールなど）を自動使用 |

クラウド側のオブジェクトストレージ管理コンソールでもバケットをプライベートに設定してください。`visibility: private` はクラウド側のバケットポリシーを自動変更しません。

## Alibaba Cloud OSS

Alibaba Cloud OSS にはネイティブドライバーの `driver: oss` を使用します。シークレットのフィールド名が S3 の `secretAccessKey` ではなく `accessKeySecret` である点に注意してください。

```yaml
drive:
  default: oss
  disks:
    oss:
      driver: oss
      bucket: example-studio-files
      region: oss-cn-hangzhou
      visibility: private
      credentials:
        accessKeyId: replace-with-access-key-id
        accessKeySecret: replace-with-access-key-secret
```

| フィールド | 説明 |
| --- | --- |
| `region` | `oss-` プレフィックス付きのリージョン識別子（例：`oss-cn-hangzhou`） |
| `internal` | `true` に設定すると Alibaba Cloud の内部ネットワークエンドポイント経由で通信（ネットワーク到達性が必要） |
| `domain` | バケットに紐付けたカスタム HTTPS ドメイン（パスなし） |
| `timeout` | リクエストタイムアウト（ミリ秒、既定：`600000`） |
| `supportsACL` | オブジェクト ACL による権限制御を行うかどうか |

RAM ロールをアタッチした Alibaba Cloud ECS インスタンス上で Studio を稼働させている場合は、長期キーを保存せずにインスタンスロール認証へ切り替えられます（固定キーと `provider` を混在させないでください）。

```yaml
credentials:
  provider: aliyun-ecs-ram-role
  # roleName: studio-storage # 任意。省略時はインスタンスメタデータから自動取得
```

## サイズ上限の設定

### 添付ファイルの単一ファイル上限

タスク、コメント、エージェントセッションの添付ファイルにおける単一ファイル上限は、保存先ディスクごとの `maxFileSizeMb` フィールドで制御します（正の整数、単位 MiB、既定 `20`）。

```yaml
drive:
  disks:
    local:
      maxFileSizeMb: 50
```

- ディスクごとに異なる上限を設定できます。いずれかのディスクに 0 以下や非整数が設定されていると Studio は起動しません。
- アップロード上限を引き上げる場合は、リバースプロキシのリクエストボディ上限（Nginx の `client_max_body_size` など）および `config.yml` の `api.bodyLimit`（有効化している場合）も、multipart フォームのオーバーヘッドを見込んであわせて引き上げてください。変更後は Studio を再起動し、ブラウザーを再読み込みします。

### リリース成果物の保存先と上限

リリースビルド成果物はユーザー添付ファイルとは独立して管理されており、`drive.default` を変更しても成果物の保存先（既定：`/app/storage/releases/artifacts`）は変わりません。成果物をオブジェクトストレージに保存したい場合は、定義済みのプライベートな `fs` または `s3` ディスクを `releases.artifact` で参照します。

```yaml
releases:
  maxArtifactSizeMB: 256 # 単一ビルド成果物の上限（MiB、既定 256）
  artifact:
    disk: s3
    prefix: releases/artifacts
```

- **両端からの到達性**：Studio サーバーとホスト型プレビューサービスの双方が成果物ストレージへアクセスできる必要があります。ファイルディスクがブラウザー向けの直接ダウンロード URL を署名発行する場合は、ユーザーのブラウザーからもストレージドメインへ直接到達できる必要があります。
- **切り替え時の自動移行はなし**：ディスクや `prefix` を変更しても既存のファイルや成果物は自動移行されません。`config.yml` を書き換える前に、元のオブジェクトキーを維持したまま既存データをコピーしてください。すべてのファイルをオブジェクトストレージへ移行した場合でも、Studio コンテナの `storage` ディレクトリは引き続き永続マウントしておいてください。

ストレージを切り替えた後は、次の 3 ステップでエンドツーエンドの疎通を検証します。

1. タスクまたはナレッジベースへテストファイルをアップロードし、ページを再読み込みしてから正常にダウンロードできることを確認します。
2. アプリケーションのビルドを実行し、ビルド成果物が正常にアップロードされることを確認します。
3. 対応する PR プレビューまたはテストアプリを開き、ホスト型プレビューサービスが成果物を取得して正常に起動することを確認します。
