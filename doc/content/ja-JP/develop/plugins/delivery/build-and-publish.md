---
title: ビルドと公開
metaDescription: ローカルの NocoBase 3 プラグインをアプリと一体でビルドして納品する方法、peerDependencies、tarball、nocobase.ejectable のパッケージング規約、および共有プラグインをチーム専用プライベート npm レジストリーへ公開する手順を解説します。
---

**ローカルプラグインは、先に npm へ公開しなくてもアプリ内でそのままビルドして納品できます**。`packages/` 配下のローカルプラグインは、`workspace:*` 依存と明示的な実行時登録によってアプリへ組み込まれます。アプリルートで `pnpm build` を実行すると、ビルド処理が依存関係順にワークスペース内のプラグインをコンパイルし、実行時成果物を `dist/vendor/` へ収集します。

複数のアプリやチームで同じプラグインを共有し、バージョンやアップグレード時期を個別に管理したい場合に、チーム専用のプライベートまたはパブリック npm レジストリーへ公開します。公開後もソースは元のアプリのワークスペースに残して `workspace:*` のまま保守でき、他のアプリは公開済みバージョンをインストールできます。

> 編集可能な UI ソースとの境界に注意してください。プラグインは実行時サービス、API、継続的に保守するコンポーネントを配布します。アプリ側へ直接コピーして編集する UI ソースコードは UI Library（`shadcn add` で配布）に属し、プラグイン独自の `registry/` ディレクトリには置きません。詳細は[クライアント拡張](../extensions/client.md)を参照してください。

## ローカルビルドとアプリ同梱での納品

現在のアプリ専用で使うローカルプラグインは、アプリルートからプラグインチェックとアプリ全体のビルドを実行するだけで十分です。

```bash
pnpm --filter @my-company/app-plugin-announcements check
pnpm build
```

プラグインの `dist/` に期待どおりの公開エクスポート、`.d.ts` 型宣言、コンパイル済みのマイグレーションや Seed、`.manifest.json` が含まれていることを確認し、起動中のアプリで主要フローを検証したうえで通常どおりデプロイします（[ビルド](../../app/build.md)および[デプロイ](../../app/deployment.md)を参照）。

## 公開前のパッケージング規約

パブリックかチーム専用プライベートかを問わず、npm レジストリーへプラグインを公開する前に、次の 3 つのパッケージング契約を満たす必要があります。

### `peerDependencies` と依存関係の境界

- **同一性依存パッケージとすべてのクライアント値インポートは `peerDependencies` に置き、`dependencies` には含めない**：`@nocobase/service-provider`、`@nocobase/db`、`@nocobase/app-server`、`@nocobase/audit`、`@nocobase/app-client`、`@nocobase/app-cli`、`@nocobase/i18n`、`@tanstack/react-query`、`@nocobase/queue`、`@nocobase/message-broker`、`@nocobase/jobs`、`@nocobase/lifecycle`、`@nocobase/concurrency`、`react`、クライアント補助ライブラリ、兄弟プラグイン `@nocobase/app-plugin-*` が対象です。2 つ目のコピーがインストールされると、実行時に `ServiceToken` の同一性や React Context が分裂します。
- **ホスト専用パッケージを宣言しない**：どの依存フィールドにも `hono-openapi` を宣言せず、`describeRoute`、`apiValidator`、レスポンスヘルパーはすべて `@nocobase/app-server/router` からインポートします。
- **`workspace:` がクリーンに解決されることを確認する**：`pnpm pack` と `pnpm publish` は `workspace:^` をワークスペース内パッケージの実際のバージョン範囲へ解決します。パック後の `package.json` を確認し、`workspace:` や `catalog:` プロトコルが残っていないこと、また安定版が誤って `-beta.*` ランタイムに依存していないことを確かめてください。

### Tarball の中身と `nocobase.ejectable` のパッケージング規約

| プラグイン種別 | `package.json` の `files` | `publishConfig.exports` |
| --- | --- | --- |
| 通常のコンパイル済みプラグイン | `dist`（Skills を提供する場合は `skills` を追加）。`server/`、`database/`、`CHANGELOG.md` は除外 | `./client`、`./server`、`./cli` の `types` と `import` はすべて `dist/` を指す |
| イジェクト対応プラグイン（`nocobase.ejectable`） | `dist`、`client`、`server`（必要に応じて `shared`、`skills` を追加）を含め、`dist/client/**/*.js` と `.map` を除外し、**常に `database/` と `CHANGELOG.md` を除外** | 各 `./client*` エントリは `dist/` 配下の `types` を維持して `import` を `.ts` ソースへ向け、`./server*` は引き続き `dist/` のコンパイル済み成果物を指す |

- `server/` ソースをパッケージに同梱するのは、`nocobase.ejectable` を宣言して `nocobase plugin eject` によるコピーに対応する場合のみです。ランタイムは `server/` ディレクトリを自動スキャンしないため、`dist/server/` を覆い隠すことはありません。
- **`database/` ソースはいかなる場合も tarball から除外する必要があります**。これにより、利用側アプリは常に `dist/database/` 配下のコンパイル済みマイグレーション、Seed、`.manifest.json` のみを読み込みます。詳細は[ソースコードカスタマイズ](source-customization.md)を参照してください。

## チーム専用のプライベート npm レジストリーへ公開する

ここでは[最初のプラグインを書く](../start/first-plugin.md)で作成したお知らせプラグインを例に、`@my-company/app-plugin-announcements@0.1.0` としてチーム専用のプライベートレジストリー（Verdaccio、GitHub Packages、Nexus など）へ公開し、別のアプリへインストールして検証する手順を示します。

### 1. レジストリー URL の設定とログイン

プラグインを保守するアプリのルートにある `.npmrc` に、組織スコープのレジストリー URL を追記します（既存の `@nocobase` 設定は残してください。チームにプライベートレジストリーがない場合は、ローカルで [Verdaccio](https://www.verdaccio.org/docs/docker/) を起動して一時的なテスト用レジストリーとして利用できます）。

```ini
@my-company:registry=https://npm.example.com/
```

公開権限のあるアカウントでログインします（CI では保護されたシークレット経由で認証情報を注入し、トークンをリポジトリのソースコードや `.npmrc` に書き込まないでください）。

```bash
npm login --registry https://npm.example.com/
npm whoami --registry https://npm.example.com/
```

### 2. プラグインマニフェストとパッケージ名の整理

`packages/app-plugin-announcements/` ディレクトリはそのまま維持し、公開前のマニフェストに不整合がないことを確認します。

| 箇所 | 調整内容 |
| --- | --- |
| プラグイン `package.json` | `name` が `@my-company/app-plugin-announcements` であることを確認し、公開用 `version` を設定して `private: true` を削除 |
| `publishConfig` | **既存**の `publishConfig` オブジェクトに `"registry": "https://npm.example.com/"` を追記し、`publishConfig.exports` や `publishConfig.imports` を上書きしない |
| Client / Server 宣言 | `packageName`、翻訳名前空間、テスト、`skills/` 内のパッケージ名参照を同期 |
| ホストアプリファイル | パッケージ名を変更した場合は、ルート `package.json`（`workspace:*` は維持）と各面の `plugins.ts` のインポートパスを更新し、`pnpm install` を実行 |

> 共有前提のプラグインを新規作成する場合は、`pnpm create @nocobase/plugin@beta @my-company/app-plugin-announcements ...` の段階で最初から完全なパッケージ名を指定すると、後からの改名を防げます。他のワークスペースパッケージに依存している場合は、先に依存先パッケージを公開してください。

### 3. チェックと tarball の中身確認

アプリルートで一通りのチェックを実行し、アーカイブを生成して実際の成果物を確認します。

```bash
pnpm --filter @my-company/app-plugin-announcements check
pnpm --filter @my-company/app-plugin-announcements pack --pack-destination ./artifacts
tar -tzf artifacts/my-company-app-plugin-announcements-0.1.0.tgz
tar -xOf artifacts/my-company-app-plugin-announcements-0.1.0.tgz package/package.json
```

確認項目：

- `./client`、`./server`、`./cli` などの公開エントリが、アーカイブ内に実在するファイルを指していること。
- アーカイブ内に `database/` ソースが含まれず（コンパイル済みの `dist/database/` と `.manifest.json` のみ）、アプリ設定、機密情報、`CHANGELOG.md` も含まれないこと。
- パック後の `package.json` に未解決の `workspace:` や `catalog:` プロトコルが残っていないこと。生成した `.tgz` は Git にコミットしないこと。

### 4. 公開して別のアプリでインストール検証する

まずドライランで確認してから正式に公開します。

```bash
pnpm --filter @my-company/app-plugin-announcements publish --dry-run
pnpm --filter @my-company/app-plugin-announcements publish
npm view @my-company/app-plugin-announcements@0.1.0 version --registry https://npm.example.com/
```

**`create-app` で作成した別の対象アプリのルート**でインストールと動作を検証します。

1. 対象アプリの `.npmrc` に `@my-company:registry=https://npm.example.com/` を設定し、読み取り専用アカウントでログインします。
2. pnpm の公開クールダウン期間によって新規パッケージが遮断される場合は、対象アプリの `pnpm-workspace.yaml` に自社スコープを追加します。

```yaml
minimumReleaseAgeExclude:
  - '@my-company/*'
```

3. プレビュー、インストールおよび登録を行い、開発モードと本番ビルドの両方を検証します。

```bash
pnpm nocobase plugin register @my-company/app-plugin-announcements --version 0.1.0 --dry-run
pnpm nocobase plugin register @my-company/app-plugin-announcements --version 0.1.0
pnpm dev
# 別のターミナルで本番ビルドを検証
pnpm build
```

以降のバージョンを公開する際は `version` を上げて新バージョンとして公開し、公開済みバージョンは決して上書きしないでください。利用側アプリは `pnpm nocobase plugin update` でアップグレードしたあと、再ビルドしてデプロイします（[CLI リファレンス](../../reference/cli.md)を参照）。

## 関連ドキュメント

- 公開前のプラグインテストと納品前チェックリスト：[テスト](testing.md)
- パッケージメタデータ、`publishConfig.exports`、配布ファイル規定：[プラグイン構成](../start/plugin-structure.md)
- 公開プラグインパッケージに AI Skills を同梱する：[プラグイン Skills](plugin-skills.md)
- 利用側アプリでの `plugin register` や `plugin update` コマンド一覧：[CLI リファレンス](../../reference/cli.md)
