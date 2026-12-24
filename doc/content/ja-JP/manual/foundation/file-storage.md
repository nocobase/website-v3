---
title: ファイルストレージ
metaDescription: NocoBase のファイルストレージの役割、対応ストレージ（ローカル・S3 互換・Alibaba Cloud OSS）、権限分離とブラウザープレビュー、システム設定での確認・接続テストを解説します。
---

**ファイルストレージ**は、アプリ内の業務添付ファイル、ブランド画像、エクスポートファイルの保存先、ダウンロード認可、ブラウザープレビューを一元管理します。業務コードは統一インターフェースのみを利用するため、ローカル開発から本番の S3 / Alibaba Cloud OSS への切り替えも設定変更だけで完結し、業務コードの書き換えは不要です。

## 対応するストレージ種別

`config.yml` の `drive` セクション（または環境変数）でディスクを宣言し、再起動または再デプロイで反映します。

| ストレージ種別 | 適した用途 | 主な設定項目 |
| --- | --- | --- |
| **ローカル（`fs`）** | ローカル開発、単一サーバー、共有ボリューム（既定で `local` を内蔵） | `location`（既定 `storage/`）、`visibility`（非公開／公開） |
| **S3 互換（`s3`）** | AWS S3、MinIO、Cloudflare R2、Tencent COS など | `bucket`、`region`、任意 `endpoint` / `forcePathStyle`、資格情報（IAM ロール可） |
| **Alibaba Cloud OSS（`oss`）** | Alibaba Cloud OSS | `bucket`、`region`（`oss-<region>` 形式）、任意 HTTPS `domain`、AccessKey または ECS RAM Role（排他） |

> [!TIP] マルチインスタンス構成
> コンテナーやクラスター環境では各ノードのローカル領域が分離されています。本番の複数インスタンス運用では `s3` / `oss` または共有ボリュームを使用してください（[クラスターデプロイ](../operations/cluster/overview.md)）。

## 権限分離・ブラウザープレビュー・ローカル本文抽出

- **レコード単位のアクセス隔離**：全モジュールのファイルを 1 か所へ並べる「全体ファイル管理」はあえて設けていません。任意の業務テーブルに添付欄を追加でき（進捗・再試行・キャンセル内蔵）、ダウンロード前にレコード権限を検証して短寿命の署名付きリンクを発行します。業務書き込みが失敗した場合はアップロード済みファイルを自動削除して孤立ファイルを防ぎ、管理対象ファイルは統合バックアップにも含まれます。
- **組み込みブラウザープレビューとローカル本文抽出**：画像、PDF、テキスト／Markdown、音声・動画、**DOCX / XLSX / PPTX** は認証付き非公開ファイルでもブラウザー内で直接表示できます（旧 `.doc/.xls/.ppt` は公開リンク時のみ外部フォールバック表示、HTML・SVG・XML は安全のため非表示）。また自社サーバー上の隔離プロセスで PDF・Office 文書の本文をローカル抽出し（外部送信なし）、[ナレッジベース](knowledge.md)や業務検索へ活用できます。

## ディスク確認と接続テスト

**System settings › File storage**（`/main/settings/file-storage`）は、構成済みディスクと利用機能を読み取り専用で点検する画面です（秘密鍵の平文は表示せず、マスク済み概要のみ表示）。

![System settings › File storage：ディスク一覧、公開範囲、サイズ上限、利用機能数、Check ボタンを表示](https://static-docs.nocobase.com/v3/manual/foundation/file-storage-disks-v2.webp)

- **ディスクと接続テスト**：各ディスクの公開範囲、1 ファイル上限、利用機能数、設定元を確認できます。**Check** / **Check all disks** を押すと業務ファイルに触れず `nocobase-check/` 配下で「一時ファイル書込 → 読戻検証 → ダウンロード URL 生成 → 一時ファイル削除」の 4 ステップを実行し、[監査ログ](audit-logs.md)に記録します。
- **利用機能の棚卸し**：**Features** タブで、どのプラグインや業務モジュールがどのディスクへ保存しているか、認証必須か公開リンクか、ファイル数・合計容量を一覧できます。

![System settings › File storage › Features：登録済み添付テーブル、保存先ディスク、アクセス方針を一覧表示](https://static-docs.nocobase.com/v3/manual/agent/verify-file-storage-v2.webp)

## 運用の境界

- **既定ディスク変更は既存ファイルに影響しない**：`drive.default` の変更は新規アップロードのみに適用されます。旧ディスク定義を残しておけば既存ファイルもそのまま読めます。
- **プロキシのボディ上限も合わせる**：ディスクごとの `maxFileSizeMb`（既定 `20 MB`）を上げる際は、Nginx や Ingress の `client_max_body_size` も同じ値以上に設定します。
- **レコード削除では物理ファイルを自動削除しない**：添付レコードの削除は既定でメタデータのみ削除します。物理削除が必要な場合は対象機能で明示実装します。
- **管理画面の権限**：[ロールと権限](roles-and-permissions.md)で、閲覧には **File storage** 画面アクセス権と **View**、接続テスト実行には **Check storage** 権限が必要です。

## 自然言語で Coding Agent にストレージ設定と添付機能を追加させる

```prompt
config.yml に Alibaba Cloud OSS ディスクを既定ストレージとして追加してください（仮の資格情報と oss-cn-hangzhou を使用）。1 ファイル上限を 50 MB にし、既存ファイルが読めるよう local ディスクは残してください。
```

```prompt
契約詳細画面に非公開の添付ファイルアップロード・一覧・プレビュー機能を追加し、既定ディスクの contracts/ 配下へ保存して、その契約の閲覧権限があるメンバーだけダウンロードできるようにしてください。
```

## 関連ドキュメント

- オブジェクトストレージ FAQ：[ファイルを Alibaba Cloud OSS や S3 に保存できますか？](../../guides/faq/object-storage.md)
- 権限と監査：[ロールと権限](roles-and-permissions.md) · [監査ログ](audit-logs.md)
- クラスターと設定：[クラスターデプロイ](../operations/cluster/overview.md) · [設定管理](../operations/configuration.md)
- 開発者向けリファレンス：[開発 › ファイルストレージ](../../core/framework/file-storage.md) · [ファイル管理](../../core/using-plugins/data-and-files/file-management.md)
