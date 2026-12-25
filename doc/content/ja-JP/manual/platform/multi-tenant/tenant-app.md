---
title: テナントアプリ開発
metaDescription: "NocoBase マルチテナントプラットフォーム向けテナントアプリの開発・パッケージ化：エンタープライズ版 tenant 機能の有効化、マルチポータルでのモジュール分割、パス非依存とマイグレーション規律、ビルドと公開前チェック。"
minimumEdition: enterprise
---

テナントアプリ自体は標準の NocoBase 3 エンタープライズ版アプリです。開発チームが 1 つのコードベースを保守して不変パッケージ（`dist.tar.gz`）をビルドし、マルチテナントプラットフォームへ登録することで、顧客ごとに独立したインスタンスを展開できます。

## マルチテナント向けアプリ機能の有効化

マルチテナントプラットフォームへ登録するパッケージには、Platform SSO・テナントライセンス同期・`NOCOBASE_TENANT_ID` 宣言が必要です。エンタープライズ版の `tenant` テンプレートで新規作成するか、既存エンタープライズアプリで `tenant` 機能を有効化すると一括で整います。

```bash
# 方法 1：tenant テンプレートから新規作成
pnpm create @nocobase/app@beta my-tenant-app --template tenant --template-tag beta
cd my-tenant-app
pnpm nocobase config init
pnpm nocobase config check

# 方法 2：既存エンタープライズアプリで tenant 機能を有効化
pnpm app:enable tenant
pnpm app:enable tenant --apply
pnpm install
pnpm nocobase config init
pnpm nocobase config check
```

- `tenant` を有効化すると Platform SSO とライセンス同期が組み込まれ、`NOCOBASE_TENANT_ID` およびライセンス関連変数が自動宣言されます。以前手動で `NOCOBASE_TENANT_ID` を宣言していた場合は重複宣言による起動エラーを防ぐため削除してください。
- アップロード時、プラットフォームは `dist/variables.json` に `NOCOBASE_TENANT_ID` があるか検証し、未宣言のアーカイブは受け付けません。

## マルチポータルによる販売モジュール分割

顧客契約に応じて機能モジュール（設備保守、予備品在庫、アフターサービスなど）を出し分け、オンライン追加契約に対応したい場合は、`tenant` を有効化した**後に**[マルチポータル](../multi-portal.md)を有効化します。

```bash
pnpm app:enable multi-portal --apply
```

プラットフォームから正しく認識・ライセンス制御されるよう、次の 4 点を守ってください。

1. **既定では未インストールにする**：個別販売するポータルはサーバー登録時に `defaultInstalled: false` とし、ライセンス付与時に自動インストールされるようにします。
2. **ポータルメタデータと実行時依存の宣言**：各ポータルパッケージの `package.json` に `nocobase.portal` を宣言し、アプリルートの `dependencies` に含めます。インポート時にプラットフォームが自動走査して **ポータルカタログ** へ登録します。
3. **ポータル間の依存関係を明示**：ポータル A がポータル B のテーブルやサービスに依存する場合は `dependencies` に明記し、依存欠落を防ぎます。
4. **未契約ポータルの遮断**：フロントエンドはポータルルートで登録し、API は `/api/portals/<key>` 配下に配置します。未インストールポータルへの API リクエストは自動で `404` になります。

## 開発とデータベースマイグレーションの注意点

同一のアーカイブが多数の独立した顧客インスタンス・データベース上で動作するため、次の 2 つの規律を徹底します。

### 公開アドレスと SSO への適合

- **パスやドメインをハードコードしない**：ルート、リンク、API 呼び出し、コールバック URL に `/main` や特定顧客ドメインを固定記述しないでください。フロントエンドはアプリルート相対で宣言して `useApiClient()`（ポータル内は `usePortalApi()`）を使い、サーバー側は `app.config.get('app.publicOrigin')` と `app.config.get('app.publicBasePath')` から URL を組み立てます。
- **秘密情報をパッケージに含めない**：`config.yml`・`.env`・`storage/` はコミットやパッケージ化の対象から除外します。DB 接続情報、`SECRETS_KEYS`、`APP_PUBLIC_ORIGIN`、`APP_BASE_PATH`、`PLATFORM_*`、`NOCOBASE_TENANT_ID` は開設時にプラットフォームがインスタンスごとに注入します。
- **認証と業務権限を分離する**：Platform SSO は本人確認のみを担い、テナント内の業務ロールを自動付与しません。すべての業務 API で個別に認証・認可チェックを実装してください。
- **ローカル復旧ログインを残す**：プラットフォームが一時到達不能になっても復旧できるよう `<テナント基点>/login?auth=local` を有効に保ち、ローカルログアウト後は `/login?signedOut=1` へ遷移して SSO 自動再ログインのループを防ぎます。

### テナント向けマイグレーションと冪等シード

- **公開済みマイグレーションを編集しない**：一度アップロードしたバージョンのマイグレーションファイルを変更・改名するとチェックサム不一致が発生し、既存テナントのアップグレードが失敗します。修正やデータ補填は必ず新規マイグレーションで行います。
- **破壊的変更は拡張→移行→縮小で進める**：列名の変更や分割では先に新列追加とバックフィルを行い、コード切り替え後の次バージョンで旧列を削除します。コードの巻き戻しでは DB マイグレーションは元に戻らないため、ロールバックはアップグレード前バックアップからの復元に依存します。
- **シードを冪等にし、デモデータを分離する**：通常シードには稼働必須の基準データのみ入れ、存在確認のうえ顧客変更済みデータを上書きしないようにします。デモ用データは `sample: true` を付与してください（本番・ホスト型テナントでは `APP_SAMPLE_DATA` 未設定／false）。

  ```ts
  import { defineSeed } from '@nocobase/db';

  export default defineSeed({
    name: '202612010001_demo_records',
    sample: true,
    async run(context) {
      // APP_SAMPLE_DATA が true の場合のみ実行
    },
  });
  ```

- **DB ドライバとスキーマ分離**：テナント開設時に選択可能にしたい外部 DB ドライバ（PostgreSQL / MySQL など）はルート `package.json` の `dependencies` に配置します。PostgreSQL スキーマ分離を使う場合、テーブル・ビュー・制約は対象スキーマ内に収めてください。

## パッケージ化とローカル検証

ビルド前に `package.json` の `version`（セマンティックバージョン）を更新します。アップロード済みバージョンは不変のため同一バージョンで内容変更はできません。対象ノードの OS・CPU アーキテクチャ・Node.js メジャーバージョンに合わせてビルドします。

```bash
pnpm build --target linux-x64 --node-version 24 --tar
```

成果物は `storage/exports/dist.tar.gz` に出力されます。ポータル検証スクリプトがある場合はアップロード前に実行してください。

```bash
pnpm check:portal-archive storage/exports/dist.tar.gz
```

プラットフォームへ送る前にローカルで次の 5 点を確認します。

1. **静的・自動検査**：`pnpm typecheck`、`pnpm lint`、`pnpm test`、`pnpm nocobase config check --no-connect` を通します。
2. **アーカイブ内容の確認**：`tar -tzf storage/exports/dist.tar.gz` で `.env`・`config.yml`・`storage/` が混入していないこと、`dist/variables.json` に `NOCOBASE_TENANT_ID` があること、実行時 `dependencies` に対象 DB ドライバが含まれることを確認します。
3. **バックアップ機能確認（PostgreSQL）**：`node dist/cli/index.js backup capabilities --json` で `schemaBackup` と `schemaRestore` がともに `true` であることを確認します。
4. **非既定ベースパス検証**：`/main` 以外の `APP_BASE_PATH` でビルド成果物を起動し、画面・静的資産・API・WebSocket が正常動作することを確認します。
5. **新規・アップグレードのマイグレーション演習**：空の DB と前バージョン DB コピーの双方で `pnpm nocobase db apply` を実行し、既存設定の上書きやデモデータ混入がないことを確認します。

検証完了後は[バージョンとアップグレード](releases.md)の手順で手動アップロードまたは CI 自動プッシュを行い、テストテナントで実際の SSO とポータル認可を確認してから本番公開します。

## 自然言語で Coding Agent にテナントアプリ適合を依頼する

チェック項目を手作業で確認する代わりに、プロジェクトディレクトリで Coding Agent へ直接依頼できます。

```prompt
このエンタープライズ版アプリをマルチテナントプラットフォーム向けに適合させてください：
- tenant 機能を有効化し、NOCOBASE_TENANT_ID の重複宣言がないか確認する
- マルチポータルで「設備保守」「予備品在庫」を個別販売モジュールとして分割し、defaultInstalled を false にする
- ルートやサーバーコールバックに /main のハードコードがないか確認し、デモシードに sample: true を付ける
- linux-x64 / Node.js 24 向けに dist.tar.gz をビルドし、公開前ローカルチェックを実行する
```

## 関連ドキュメント

- パッケージのアップロード、CI 自動プッシュ、ポータルパッケージ：[バージョンとアップグレード](releases.md)
- ポータルのライフサイクルと権限境界：[マルチポータル](../multi-portal.md)
