---
title: ビルドと公開
metaDescription: ローカルの NocoBase 3 プラグインをアプリと一緒にビルド配布する方法、および peerDependencies、tarball、nocobase.ejectable ソース同梱、プライベートおよび商用レジストリー公開ルールを解説します。
---

**ローカルプラグインは npm へ一切公開せずにアプリ内で開発、ビルド、デプロイできます。** `packages/` 配下のプラグインは `workspace:*` 依存と実行時登録で接続されます。アプリルートで `pnpm build` を実行すると、依存順にローカルパッケージがビルドされ、配布に必要なコンパイル済み成果物が `dist/vendor/` へ収集されます。

複数アプリや複数チームで同じプラグインを共有し、バージョン選択やアップグレード時期を個別に管理したい場合にレジストリーへ公開します。公開後もソースは元のアプリの workspace（`workspace:*`）に残したまま保守でき、他アプリから公開バージョンをインストールできます。

編集可能な UI ソースとの境界にも注意してください。プラグインは実行時サービス、API、保守し続けるコンポーネントを公開します。編集可能な UI ソース資産は UI Library（`shadcn add` で配布）に属し、プラグイン配下に `registry/` ディレクトリは置きません。プラグインは `registry.config.json`、`nocobase.registry.items`、`public/r` を公開しません。詳細は [コンポーネント、スタイル、テーマトークン](../client/components-and-tokens.md) を参照してください。

## ローカルビルドとアプリ同梱での配布

単一アプリ内だけで使うプラグインは、アプリルートからプラグインチェックとアプリ全体のビルドを実行します。

```bash
pnpm --filter @nocobase/app-plugin-announcements check
pnpm build
```

プラグインの `dist/` 出力、型宣言、コンパイル済みマイグレーションやシードと `.manifest.json`、およびアプリ実動作を確認したら通常どおりデプロイします（[デプロイ](../../../manual/operations/deployment/overview.md)）。

## パッケージング規約：`peerDependencies`、tarball、`nocobase.ejectable`

公開レジストリー、チーム専用レジストリー、商用レジストリーのいずれへ公開する場合も、`pnpm peers:check` と `pnpm pack:check` が検証する 3 つの契約を満たす必要があります。

### `peerDependencies` のルール

- **同一性依存パッケージと Client 値インポートは `dependencies` ではなく `peerDependencies` に宣言する**：`@nocobase/service-provider`、`@nocobase/db`、`@nocobase/app-server`、`@nocobase/audit`、`@nocobase/app-client`、`@nocobase/app-cli`、`@nocobase/i18n`、`@tanstack/react-query`、`@nocobase/queue`、`@nocobase/message-broker`、`@nocobase/jobs`、`@nocobase/lifecycle`、`@nocobase/concurrency`、`react`、Client 実行時ヘルパー、兄弟プラグイン `@nocobase/app-plugin-*` を含めます。2 つ目のコピーが入ると `ServiceToken` や React Context の同一性が壊れます。
- **ホスト専用パッケージはいずれの依存欄にも書かない**：`hono-openapi` を `dependencies`、`peerDependencies`、`devDependencies` のいずれにも宣言せず、`@nocobase/app-server/router` から `describeRoute`、`apiValidator`、レスポンスヘルパーをインポートします。
- **`workspace:` と `catalog:` を正しく解決する**：`pnpm pack` と `pnpm publish` は `workspace:^` を現在の workspace バージョン範囲へ変換します。安定版公開時に peer 範囲が `-beta.*` ランタイムを指していないこと、パック後の `package.json` に未解決の `workspace:` や `catalog:` が残っていないことを確認してください。

### Tarball の構成と `nocobase.ejectable` ソース同梱ルール

| プラグイン種別 | `package.json` の `files` | `publishConfig.exports` |
| --- | --- | --- |
| 通常のコンパイル済みプラグイン | `dist`（Skill がある場合は `skills` も追加）。`server/`、`database/`、`CHANGELOG.md` は除外 | `./client`、`./server`、`./cli` の `types` と `import` すべてを `dist/` へ対応付け |
| イジェクト対応プラグイン（`nocobase.ejectable`） | `dist`、`client`、`server`（および必要に応じ `skills`）を含め、`dist/client/**/*.js` を除外。**`database/` と `CHANGELOG.md` は常に除外** | 各 `./client*` は `types` を `dist/` に保ち `import` を `.ts` ソースへ向け、`./server` は `dist/` のコンパイル済みを維持 |

この区別の理由：

- `nocobase.ejectable` を宣言するプラグインでは、`nocobase plugin eject` によるコピーとエージェントの参照のため `dist/` と並べて `server/` ソースを同梱します。ランタイムはもはやファイルパスで `server/` 配下を検出しないため、`dist/server/` を覆い隠しません。
- **`database/` ソースはイジェクト対応プラグインであっても常に tarball から除外します。** マイグレーションとシードは `baseDir` からの相対パスで解決されるため、公開パッケージには `dist/database/` 配下のコンパイル済みファイルと `.manifest.json` のみを収録します。
- `CHANGELOG.md` はリポジトリでのみ管理し、`files` には含めません。

検証ツール（`validateEjectableManifest()`、`pnpm plugins:check`、`pnpm peers:check`、`pnpm pack:check`）の詳細は [イジェクト可能なページと API ルート](ejectable-units.md) と [テストと検証](testing-and-verification.md) を参照してください。

## プライベート npm レジストリーへ公開する

[最初のプラグインを書く](../start/write-your-first-plugin.md) のお知らせプラグインを例に、`@my-company/app-plugin-announcements@0.1.0` をプライベートレジストリーへ公開し、別アプリへインストールします。

### エージェントを使う場合

```text
このアプリのお知らせプラグインを @my-company/app-plugin-announcements として整備し、
チェックとビルド後にバージョン 0.1.0 を https://npm.example.com/ へ公開してください。
別のアプリにそのバージョンをインストール、登録して動作確認してください。
```

認証情報はプロンプトやプラグインソースへ書かず、パッケージマネージャーのログインや CI シークレットで与えます。

### 1. プライベートレジストリーを用意する（ローカル Verdaccio の例）

チーム既存のプライベートレジストリーがある場合はその HTTPS URL とアカウントを使って手順 2 へ進みます。ローカル検証には `http://localhost:4873/` の [Verdaccio](https://www.verdaccio.org/docs/docker/) が利用できます。

別ディレクトリに `config.yaml` を作成します。

```yaml
storage: /verdaccio/storage

auth:
  htpasswd:
    file: /verdaccio/storage/htpasswd
    max_users: 1000

packages:
  '@my-company/*':
    access: $authenticated
    publish: publisher
    unpublish: publisher
```

永続ボリューム付きで起動し、`publisher` アカウントを作成します。

```bash
docker run -d --name team-npm --restart unless-stopped \
  -p 127.0.0.1:4873:4873 \
  -v "$PWD/config.yaml:/verdaccio/conf/config.yaml:ro" \
  -v team-npm-storage:/verdaccio/storage \
  verdaccio/verdaccio:6

npm adduser --registry http://localhost:4873/ --auth-type=legacy
```

必要なアカウントを作り終えたら `max_users: -1` に変更して `docker restart team-npm` を実行し自己登録を閉じます。チーム共有時は HTTPS で公開し、以下の `http://localhost:4873/` をすべて実際の HTTPS URL に置き換えます。

### 2. `.npmrc` を設定してサインインする

**プラグインを保守するアプリのルート**の `.npmrc` に組織スコープのレジストリーを追記します（既存の `@nocobase` 設定は保持します）。

```ini
@my-company:registry=http://localhost:4873/
```

別の開発環境では公開権限のあるアカウントでサインインします。

```bash
npm login --registry http://localhost:4873/ --auth-type=legacy
npm whoami --registry http://localhost:4873/
```

### 3. プラグインマニフェストを整える

ディレクトリ `packages/app-plugin-announcements/` を維持したまま、パッケージ名を `@my-company/app-plugin-announcements` に統一します。

| 箇所 | 変更内容 |
| --- | --- |
| プラグイン `package.json` | `name` を `@my-company/app-plugin-announcements`、`version` を `0.1.0` に設定し、`private: true` を削除 |
| Client と Server の宣言 | `packageName` を同一のパッケージ名へ更新 |
| テスト、Skill、README | パッケージ名と翻訳名前空間を更新 |
| アプリ `package.json` | ローカル依存のキー名を変更し `workspace:*` を維持 |
| アプリの登録ファイル | `client/plugins.ts`、`server/plugins.ts`、`cli/plugins.ts` のインポートを更新 |

アプリルートで `pnpm install` を実行します。共有前提で新規作成する場合は最初からスコープ付きパッケージ名を指定してください（[プラグインの作成とディレクトリ構成](../start/create-and-structure.md)）。

`package.json` の `publishConfig`、`exports`、`imports`、`files`、依存関係を確認します。

- 既存の `publishConfig` オブジェクトに `"registry": "http://localhost:4873/"` を追記します（`publishConfig.exports` や `publishConfig.imports` を消さないよう上書きしない）。
- Verdaccio の ACL でアクセス制御する場合は `"access": "public"` を削除します。
- ほかの workspace パッケージに依存する場合は依存先を先に公開します（パックは `workspace:*` をバージョン範囲へ変換するだけで実装を同梱しません）。
- 元のアプリの非公開ファイルに依存せず単独動作することを確認します。

### 4. チェック、パック、tarball の中身確認

アプリルートで実行します。

```bash
pnpm --filter @my-company/app-plugin-announcements check
pnpm --filter @my-company/app-plugin-announcements pack --pack-destination ./artifacts
tar -tzf artifacts/my-company-app-plugin-announcements-0.1.0.tgz
tar -xOf artifacts/my-company-app-plugin-announcements-0.1.0.tgz package/package.json
```

以下を確認します。

- `./client`、`./server`、`./cli` の公開エントリがアーカイブ内に存在するファイルを指している（`client/` と `server/` ソースの同梱は `nocobase.ejectable` 宣言時のみ）。
- `database/` ソースが含まれていない（データベースリソースを使う場合はコンパイル済みの `dist/database/` と `.manifest.json` のみ）。
- 未解決の `workspace:` や `catalog:`、アプリ設定、認証情報、`CHANGELOG.md` が含まれていない。生成した `.tgz` は Git にコミットしない。

### 5. 公開して別のアプリでインストール検証する

リリースブランチへコミットしたあと、アプリルートからプレビューして公開します。

```bash
pnpm --filter @my-company/app-plugin-announcements publish --dry-run
pnpm --filter @my-company/app-plugin-announcements publish
npm view @my-company/app-plugin-announcements@0.1.0 version --registry http://localhost:4873/
```

**create-app で作成した別のアプリのルート**で次を実行します。

1. そのアプリの `.npmrc` に `@my-company:registry=http://localhost:4873/` を追記し（既定と `@nocobase` の設定は保持）、読み取り権限のあるアカウントで `npm login` します。
2. pnpm のリリース経過期間ポリシーで直近公開パッケージが遮断される場合、`pnpm-workspace.yaml` の `minimumReleaseAgeExclude` に自社スコープを追加します。

```yaml
minimumReleaseAgeExclude:
  - '@my-company/*'
```

3. プレビュー、インストール、登録、動作確認を行います（レジストリーから取得するため `--no-install` は付けません）。

```bash
pnpm nocobase plugin register @my-company/app-plugin-announcements --version 0.1.0 --dry-run
pnpm nocobase plugin register @my-company/app-plugin-announcements --version 0.1.0
pnpm dev
# 別ターミナルで実行：
pnpm build
```

以降のリリースでは `version` を上げて変更履歴を更新し、新しい不変バージョンを公開します（既存バージョンは上書きしません）。利用側アプリは `pnpm nocobase plugin update` で更新したあと再ビルドと再デプロイを行います（[プラグイン管理](../../app/capabilities/plugin-management.md)）。

## 商用プライベートレジストリーへの公開

NocoBase の商用プラグイン（`nocobase.edition` が `"pro"` または `"enterprise"`）は商用プライベートレジストリー（`https://pkg-v3.nocobase.com/`）へ公開され、そこからインストールします。商用公開は OSS 公開と厳密に分離して運用します。

- **専用の認証情報**：商用レジストリーへの公開には専用の商用トークン（CI の `PRO_NPM_TOKEN` など）を使い、公開 npm 用の認証情報を流用しません。トークンは `.npmrc` やリポジトリへコミットしないでください。
- **公開アーティファクトへの漏洩防止**：商用リリースを扱う CI ワークフローでは、商用ソースツリー、パッケージ tarball、リリース候補ツリーを公開アーティファクトとしてアップロードしてはなりません。
- **利用側アプリの設定**：利用側アプリは `https://pkg-v3.nocobase.com/` に対してスコープまたはコマンド単位の認証を設定し、ホストランタイムと peer 範囲に適合する商用プラグインやデータベースドライバーを `pnpm nocobase plugin register` と `pnpm install` で取得します。
- **エディションとマニフェスト整合性**：公開前に `nocobase.edition`、`nocobase.pluginPolicy`、`pnpm plugins:check`、`pnpm peers:check`、`pnpm pack:check` を通し、すべての `workspace:^` peer 範囲が対象フレームワークのリリースラインへ解決されていることを確認します（[マニフェストと公開エントリ](../start/manifest-and-exports.md)）。
