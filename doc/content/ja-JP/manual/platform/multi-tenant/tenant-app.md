---
title: テナントアプリ開発
metaDescription: "NocoBase マルチテナントプラットフォーム向けテナントアプリの開発とパッケージ化：tenant 機能の有効化、マルチポータルでのモジュール分割、パス非依存とマイグレーション規律、ビルドと公開前チェック。"
minimumEdition: enterprise
---

テナントアプリは標準の NocoBase 3 エンタープライズ版アプリです。1 つのコードベースを保守して不変パッケージ（`dist.tar.gz`）をビルドし、プラットフォームへ登録することで顧客ごとの独立インスタンスを展開できます。

## マルチテナント向けアプリ機能の有効化

空ディレクトリまたは既存のエンタープライズ版アプリで Coding Agent に指示し、`tenant` テンプレートでの新規作成または `tenant` 機能の有効化を行うと、Platform SSO・ライセンス同期・`NOCOBASE_TENANT_ID` 宣言が一括で整います（手動コマンドはページ末尾の折りたたみ参照）。

> [!NOTE] NOCOBASE_TENANT_ID を重複宣言しない
> `tenant` 機能が `NOCOBASE_TENANT_ID` を自動宣言します。手動宣言が残っている場合は起動エラーを防ぐため削除してください。未宣言のアーカイブはプラットフォームへのインポート時に拒否されます。

標準のエンタープライズ版 `tenant` テンプレートは、**プラットフォームがホストする**テナントを対象とし、ライセンスのオンライン同期、Platform SSO、ポータルの即時ライセンス反映、バージョンアップグレードに対応します。次の機能は、アプリのバージョンが対応するプロトコルをサポートしている必要があります。現在のテンプレートには含まれていないため、顧客に提供する前に実装して検証してください。

- **プライベートデプロイ**：オフラインライセンスのインポートと検証
- **初期管理者パスワードのリセット**：プラットフォームから指示されたローカル管理者パスワードのリセットの適用
- **読み取り専用トラブルシューティング**：プラットフォーム担当者による監査付き読み取り専用アクセスの受け入れ
- **7 日間アクティブユーザー数**：ライセンス同期時の報告
- **テストテナントの外部隔離**：`NOCOBASE_TEST_COPY` を宣言し、有効時に外部へのメッセージ送信と外部呼び出しを遮断

## マルチポータルによる販売モジュール分割

顧客契約ごとに機能モジュールを出し分けてオンライン追加契約に対応したい場合は、`tenant` の**後に** Coding Agent へ指示して[マルチポータル](../multi-portal.md)を有効化し、各業務モジュールをポータルとして追加します（ポータルの作成と開発方法は[マルチポータル](../multi-portal.md)を参照）。マルチテナント基盤へ公開する際は次の 3 点を守ります。

- **既定では未インストール**：個別販売ポータルは `defaultInstalled: false` を維持し、ライセンス付与時に自動インストールさせます。未導入ポータルの `/api/portals/<key>` は自動で `404` になります。
- **メタデータ・実行時依存・固定キー**：各ポータルの `package.json` に `nocobase.portal` を宣言してルートの実行時 `dependencies` に含めると、インポート時に **ポータルカタログ** へ自動登録されます。公開後は `nocobase.portal.key` を変更しないでください。
- **ポータル間依存の明示**：他ポータルのテーブルやサービスに依存する場合は登録時に `dependencies` を宣言します。

## 開発とマイグレーションの 4 つの規律

1 つのアーカイブを多数の独立顧客インスタンス・DB で稼働させるため、次を徹底します。

- **パス・ドメイン非依存**：ルート・リンク・API・コールバックに `/main` や顧客ドメインをハードコードしないでください。フロントは `useApiClient()`（ポータル内は `usePortalApi()`）、サーバーは `app.config.get('app.publicOrigin')` と `app.config.get('app.publicBasePath')` から URL を組み立てます。`config.yml`・`.env`・`storage/` はパッケージに含めません。
- **認証と権限の分離・ローカル復旧**：Platform SSO は本人確認のみを担うため、全業務 API で個別に認証・認可チェックを実装します。緊急復旧用の `<基点パス>/login?auth=local` を維持し、ローカルログアウト後は `/login?signedOut=1` へ遷移させます。
- **公開済みマイグレーション不変**：アップロード済みバージョンのマイグレーションは編集・改名せず、修正は新規マイグレーションで追加します（破壊的列変更は拡張→移行→縮小）。対応する外部 DB ドライバ（PostgreSQL / MySQL）はルート `dependencies` に置き、PostgreSQL スキーマ分離時はスキーマ横断参照を避けます。
- **冪等シードとデモデータ分離**：通常シードは稼働必須データのみ入れ顧客変更を上書きしないようにし、デモ用シードには `sample: true` を付けます（本番・ホスト環境では `APP_SAMPLE_DATA` オフ）。

## パッケージ化と公開前チェック

ビルド前に `package.json` の `version` を更新し（登録済みバージョンは不変）、対象ノードの OS・CPU アーキテクチャ・Node.js メジャーバージョンに合わせて `storage/exports/dist.tar.gz` をビルドします。アップロード前にローカルで 3 点確認します。

1. 型チェック・Lint・テスト・設定チェックがすべて通ること。
2. アーカイブに `.env`・`config.yml`・`storage/` が含まれず、`dist/variables.json` に `NOCOBASE_TENANT_ID` があること（ポータル検証スクリプトがある場合は実行し、PostgreSQL 対象時はスキーマバックアップ・復元対応が `true` であることを確認）。
3. `/main` 以外の `APP_BASE_PATH` で起動して画面・API 動作を確認し、空 DB と前バージョン DB コピーの双方でマイグレーションが成功すること。

確認後、[バージョンとアップグレード](releases.md)の手順で手動アップロードまたは CI プッシュを行い、テストテナントで SSO とポータル認可を検証します。

## 自然言語で Coding Agent に適合とパッケージ化を依頼する

テナントアプリのプロジェクトディレクトリで直接依頼できます。

```prompt
このエンタープライズ版アプリをマルチテナントプラットフォーム向けに適合させてください：
- tenant 機能を有効化し、NOCOBASE_TENANT_ID の重複宣言がないか確認する
- マルチポータルを有効化して「設備保全」「予備品在庫」ポータルを生成し、defaultInstalled を false に保つ
- ルートやコールバックに /main のハードコードがないか確認し、デモシードに sample: true を付ける
- バージョン番号を更新して linux-x64 / Node.js 24 向けに dist.tar.gz をビルドし、公開前チェックを実行する
```

<details>
<summary>手動コマンドリファレンス（クリックして展開）</summary>

Coding Agent を使わない場合や CI パイプライン構築時の参考コマンドです。

1. **`tenant` 機能の作成・有効化**：
   ```bash
   # 新規作成
   pnpm create @nocobase/app@beta my-tenant-app --template tenant --template-tag beta
   cd my-tenant-app && pnpm nocobase config init --dialect sqlite && pnpm nocobase config check

   # 既存エンタープライズアプリで有効化
   pnpm app:enable tenant && pnpm app:enable tenant --apply
   pnpm install && pnpm nocobase config init --dialect sqlite && pnpm nocobase config check
   ```

   `--dialect` は対象データベースを指定し、そのドライバーをルートの `dependencies` に移して、アーカイブに含まれるようにします。例では `sqlite` を使っています。必要に応じて `postgres` や `mysql` などに置き換えてください。スクリプトや CI で省略すると `DIALECT_REQUIRED` で停止します。SQLite 以外では、`config.yml` の `database.connections.main` を設定してから `config check` を実行します。既存アプリに `config.yml` がある場合は、現在使用中のデータベースを指定してください。

2. **マルチポータル有効化と業務ポータル生成**：
   ```bash
   pnpm app:enable multi-portal && pnpm app:enable multi-portal --apply
   pnpm install
   pnpm create @nocobase/portal@beta inventory \
     --title 'en-US=Spare Parts' --title 'ja-JP=予備品在庫' --icon Warehouse
   ```
3. **アーカイブビルドと公開前チェック**：
   ```bash
   pnpm typecheck && pnpm lint && pnpm test && pnpm nocobase config check --no-connect
   pnpm build --target linux-x64 --node-version 24 --tar
   pnpm check:portal-archive storage/exports/dist.tar.gz   # 検証スクリプトがある場合
   node dist/cli/index.js backup capabilities --json      # PostgreSQL 対象時のスキーマバックアップ確認
   ```

</details>
