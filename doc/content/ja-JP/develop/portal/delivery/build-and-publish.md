---
title: ビルドと公開
metaDescription: "ローカルの NocoBase 3 ポータルをホストの Enterprise アプリと一体でビルド、パッケージング、アップグレードする方法と、共有ポータルをプライベート npm レジストリーへ公開するための識別子契約、peerDependencies、tarball 規約、Skill 同期、任意のソースカスタマイズを解説します。"
---

**ほとんどのポータルはホストとなる Enterprise アプリ内のローカルワークスペースパッケージとして管理され、npm へ公開せずにアプリと一体でビルド、デプロイ、アップグレードできます。** `packages/app-portal-<name>/` 配下のローカルポータルは `workspace:*` 依存と明示的な双端登録で接続され、アプリルートで `pnpm build` を実行すると依存順にコンパイルされてランタイム成果物が `dist/vendor/` へ収集されます。

複数の Enterprise アプリで同じ業務ポータルを再利用し、バージョンアップを独立管理したい場合は、スコープ付きポータルパッケージ（例：`@my-company/app-portal-<name>`）としてチーム専用プライベート npm レジストリーへ公開できます。公開後もソースは元の開発アプリのワークスペースに残して保守でき、別の Enterprise アプリから公開バージョンをインストールできます。配信前のテストは[テスト](testing.md)を参照してください。

## ホストアプリとのローカルビルド、パッケージング、アップグレード

### チェック、ビルド、デプロイ成果物の生成

単一のホストアプリ内で利用するローカルポータルは、アプリルートからパッケージチェックとアプリ全体ビルドを実行します（詳細は[ビルド](../../app/build.md)と[デプロイと運用](../../app/deployment.md)を参照）。

```bash
pnpm --filter @nocobase/app-portal-inventory check
pnpm build         # 自己完結型の dist/ 成果物を出力
pnpm build --tar   # 配布用デプロイアーカイブを生成
```

ポータルの `dist/` に公開クライアントおよびサーバーエクスポート、`.d.ts` 型宣言、コンパイル済みの `dist/database/` マイグレーション、シード、`.manifest.json` チェックサムが含まれていることを確認したうえで、通常どおりアプリをデプロイします。

### アップグレード挙動とデータベースマニフェストのルール

ポータルを含むホストアプリをアップグレードまたはデプロイする際は、次の 3 原則を必ず守ってください。

- **差分マイグレーションはインストール済みポータルのみ実行**：アップグレード後の再起動時、未実行のマイグレーションとシードは既に `installed` 状態のポータルだけに適用されます。新しく追加されたポータルは、管理者が明示的にインストールするかホストポリシーの同期が実行されるまで未インストールのまま保たれます（[ライフサイクルとホスト](../lifecycle-and-host.md)）。
- **すべてのポータルソースとマイグレーションファイルを保持**：無効化またはアンインストール済みのポータルであっても、起動時の実行履歴およびソース SHA-256 チェックサム検証が参照するため、パッケージソース、マイグレーション、シードを削除してはいけません（[データベース拡張](../extensions/database.md)）。
- **`build` スクリプトから `nocobase-db-manifests` を削除しない**：スキャフォールドが `package.json` に生成する `"build": "tsc -p tsconfig.json && nocobase-db-manifests"` は、マイグレーションとシードのタスク識別子およびチェックサムを `dist/database/` の `.manifest.json` へ書き出します。これを削除すると本番ビルドや配布物で DB マニフェスト検証が失敗します。

## 共有ポータルのパッケージングとプライベート npm レジストリーへの公開

複数の Enterprise アプリ間で同一ポータルを共有する場合は、組織スコープ付きパッケージとしてプライベート npm レジストリーへ公開します（プライベートレジストリーやローカル Verdaccio の構築手順は[プラグインのビルドと公開](../../plugins/delivery/build-and-publish.md)を参照）。共有ポータルには次の 4 つのパッケージング契約があります。

### 安定した識別子契約（`name` と `nocobase.portal.key`）

公開後に利用側アプリへ配布したポータルでは、次の 2 つの識別子を不変として維持してください（メタデータ検証ルールは[ポータル構造](../start/portal-structure.md)を参照）。

- **`nocobase.portal.key`**：ページ入口 `/portals/<key>`、業務 API プレフィックス `/api/portals/<key>`、および `operationId` の camelCase 接頭辞を決定します。公開後に変更すると保存済み URL や既存 API クライアントがすべて破損します。
- **`package.json#name`**：ポータル ID（`PORTAL_ID`）、認可サーフェス（`portalSurface(PORTAL_ID)`）、クライアント翻訳名前空間、および `portalInstallations` やロール、API キー付与のキーとして機能します。改名するとポータル識別子が変わり、既存権限との紐付けが失われます。

> [!TIP]
> ローカルで `@nocobase/app-portal-<name>` として作成したポータルを共有する場合は、**初回公開前**に自社スコープ（例：`@my-company/app-portal-inventory`）へ統一し、`nocobase.portal.key` を明示指定したうえで `packageName`、ホスト側の `client/plugins.ts`、`server/plugins.ts`、翻訳名前空間、テストを合わせて更新してください。

### `peerDependencies` と依存関係の境界

共有ポータルは利用側 Enterprise アプリのランタイム内で動作するため、ホスト共有シングルトン境界を厳守する必要があります。

- **ホスト共有パッケージとクライアント値インポートは必ず `peerDependencies` に置き、`dependencies` には置かない**：`@nocobase/app-plugin-multi-portal`、`@nocobase/app-plugin-authorization`、`@nocobase/authorization`、`@nocobase/app-server`、`@nocobase/app-client`、`@nocobase/db`、`@nocobase/i18n`、`@nocobase/service-provider`、`react`、`react-router`、`@tanstack/react-query`、`lucide-react`、`./cli` 追加時の `@nocobase/app-cli` と `@oclif/core`、さらに実行時にインポートする兄弟プラグイン `@nocobase/app-plugin-*` や前提ポータルパッケージを含めます。2 つ目のコピーが入ると `ServiceToken` や React Context の同一性が実行時に分裂します。
- **非シングルトンのサーバーライブラリは `dependencies` に残す**：`hono`、`zod`、およびポータル独自のサーバー業務ライブラリは `dependencies` に置きます。ホスト専有の `hono-openapi` はどの依存フィールドにも書かず、`@nocobase/app-server/router` からインポートしてください。
- **未解決の `workspace:` や `catalog:` を含めない**：`pnpm pack` と `pnpm publish` は `workspace:^` を実バージョン範囲へ解決します。パック後の `package.json` に `workspace:` や `catalog:` が残っていないこと、および解決後の範囲が対象 Enterprise リリースラインと一致することを確認します。
- **開発元アプリの非公開ファイルに依存しない**：ポータル内の `#components/*`、`#hooks/*`、`#lib/*` はポータル自身の `imports` と `publishConfig.imports` で解決し、開発元アプリから切り離しても単独で動作する状態を保ちます。

### Tarball の構成、`files`、`publishConfig.exports`

| ポータル種別 | `package.json` の `files` | `publishConfig.exports` |
| --- | --- | --- |
| 通常のコンパイル済みポータル | `dist`（Skill 同梱時は `skills`、`nocobase.appConfig` 同梱時は `templates` を追加）。**`database/` と `CHANGELOG.md` は常に除外** | `./client`、`./server`（および任意の `./cli`）の `types` と `import` をすべて `dist/` へ向ける |
| イジェクト対応ポータル（`nocobase.ejectable`） | `dist`、`client`、`server`（必要に応じ `shared`、`skills`、`templates`）を含め、`dist/client/**/*.js` と `.map` を除外。**`database/` と `CHANGELOG.md` は常に除外** | 各 `./client*` は `types` を `dist/` に保ち `import` を `.ts` ソースへ向け、`./server*` は `dist/` を向ける |

- **`database/` ソースはイジェクト対応ポータルであっても常に tarball から除外します。** これにより利用側アプリは常に `dist/database/` 配下のコンパイル済みマイグレーション、シード、`.manifest.json` を読み込みます。
- パック前に `private: true` を削除して `version` を設定し、**既存**の `publishConfig` オブジェクト内へ `"registry": "https://npm.example.com/"` を追記してください（`publishConfig` 全体を上書きして `publishConfig.exports` や `publishConfig.imports` を消さないよう注意）。

### パック検査、公開、別の Enterprise アプリへのインストール

開発元アプリのルートで `.npmrc` 設定とサインインを済ませたあと、チェック、ローカル tarball 検査、公開を実行します。

```bash
pnpm --filter @my-company/app-portal-inventory check
pnpm --filter @my-company/app-portal-inventory pack --pack-destination ./artifacts
tar -tzf artifacts/my-company-app-portal-inventory-0.1.0.tgz
tar -xOf artifacts/my-company-app-portal-inventory-0.1.0.tgz package/package.json
pnpm --filter @my-company/app-portal-inventory publish --dry-run
pnpm --filter @my-company/app-portal-inventory publish
```

アーカイブに `database/` ソース、`CHANGELOG.md`、認証情報、未解決の `workspace:` や `catalog:` が含まれないことを確認し、生成した `.tgz` は Git にコミットしないでください。

次に、**`@nocobase/app-plugin-multi-portal` が登録済みの別の Enterprise アプリのルート**でスコープ付き `.npmrc` を設定し（必要なら `pnpm-workspace.yaml` の `minimumReleaseAgeExclude` に `'@my-company/*'` を追加）、完全なスコープ付きパッケージ名で登録して検証します。

```bash
pnpm nocobase plugin register @my-company/app-portal-inventory --version 0.1.0 --dry-run
pnpm nocobase plugin register @my-company/app-portal-inventory --version 0.1.0
pnpm dev
# 別ターミナルで本番ビルドを検証
pnpm build
```

> [!IMPORTANT]
> ポータルパッケージに対する `plugin register`、`plugin update`、`plugin unregister`、`plugin eject` では、**必ず完全なスコープ付きパッケージ名**（例：`@my-company/app-portal-inventory`）を指定してください。短縮名は `@nocobase/app-plugin-<name>` に展開されるため `app-portal-*` には一致しません。あわせて `client/plugins.ts` と `server/plugins.ts` で `@nocobase/app-plugin-multi-portal` より後ろに登録されていることを確認し、起動後に **システム設定 › ポータル** またはホスト同期からインストールします。

プライベート npm レジストリー（Verdaccio を含む）の詳細な構築手順は[プラグインのビルドと公開](../../plugins/delivery/build-and-publish.md)、消費側でのアップグレード（`pnpm nocobase plugin update`）は[CLI リファレンス](../../reference/cli.md)を参照してください。

## ポータル Skills と任意のソースコードカスタマイズ

### 公式マルチポータル開発 Skill の同期

`@nocobase/app-plugin-multi-portal` にはアプリ開発者向けの公式マルチポータル開発 Skill（`nocobase-app-plugin-multi-portal-development`）が同梱されています。任意の Enterprise アプリのルートから次を実行し、`.agents/skills/` と `.claude/skills/` へ同期します。

```bash
pnpm nocobase skills sync --package @nocobase/app-plugin-multi-portal
```

- この Skill は汎用プラグイン開発 Skill（`nocobase-app-plugin-development`）を補完するポータル向けガイドであり、必ず併用します。
- `.agents/skills/` と `.claude/skills/` 配下は同期出力のため、**同期済みコピーを手動編集しないでください**。`@nocobase/app-plugin-multi-portal` のアップグレード後に再度同期コマンドを実行します。

### 共有ポータル向けの独自 Skill とソースイジェクト（任意）

複数の Enterprise アプリで再利用する共有ポータルでは、次の 2 つの拡張配布機能も任意で利用できます。

- **ポータル独自 Skill**：`skills sync` は `app-portal-*` パッケージにネイティブ対応しています。Skill ディレクトリは `<scope>-app-portal-<name>` 接頭辞に従い、`skills/my-company-app-portal-inventory/SKILL.md`（または `skills/my-company-app-portal-inventory-<suffix>/SKILL.md`）として配置します。`package.json#files` に `"skills"` を追加しておけば、利用側アプリで `pnpm nocobase skills sync` を実行するだけで同期されます（[プラグイン Skills](../../plugins/delivery/plugin-skills.md)）。
- **任意の `nocobase.ejectable` ソースコードカスタマイズ**：利用側アプリが共有ポータルの個別ページや業務 API をソースレベルで上書きできるようにしたい場合は、`package.json` に `nocobase.ejectable` を宣言し、上記ルールに従って `client/` と `server/` ソースを同梱します（`database/` は引き続き除外）。利用側では完全なパッケージ名を指定して取り出し、チェックを実行します。

```bash
pnpm nocobase plugin eject @my-company/app-portal-inventory --list
pnpm nocobase plugin eject @my-company/app-portal-inventory <unit>
pnpm nocobase plugin eject --check
```

**業務ポータル自身**のページと API のイジェクト（`@my-company/app-portal-<name>`）は、**ホスト側**の `@nocobase/app-plugin-multi-portal` が提供するポータルセンター画面および管理 API のイジェクト（`pnpm nocobase plugin eject multi-portal --list`、[ライフサイクルとホスト](../lifecycle-and-host.md)を参照）とは独立しています。一般的なイジェクト契約は[ソースコードカスタマイズ](../../plugins/delivery/source-customization.md)を参照してください。

## 関連ドキュメント

- 公開前のポータル自動テストとライフサイクル受け入れチェック：[テスト](testing.md)
- ポータルディレクトリ構成、`nocobase` メタデータ、依存関係ルール：[ポータル構成](../start/portal-structure.md)
- パッケージ同梱のプラグイン Skills と任意のソースコードカスタマイズ規約：[プラグイン Skills](../../plugins/delivery/plugin-skills.md)、[ソースコードカスタマイズ](../../plugins/delivery/source-customization.md)
- マルチポータル対応アプリをマルチテナント配信パッケージへ組み込む：[マニュアル › テナントアプリ開発](../../../manual/platform/multi-tenant/tenant-app.md)
