---
title: 本番ビルドとテンプレートアップグレード
metaDescription: NocoBase 3 の pnpm build 出力構成、dist/package.json の依存境界、pnpm check:packages、リリース公開、nocobase-app-upgrade スキルによる安全なテンプレートアップグレードを解説します。
---

このガイドでは、本番アーティファクトのビルド、アプリの新しいリリースの公開、業務コード、テーマ、権限、データを保ったまま NocoBase 3 のアプリテンプレートとフレームワーク依存関係をアップグレードする手順を説明します。サーバー構築、Docker、PM2、リバースプロキシの運用手順については [デプロイ](../../../manual/operations/deployment/overview.md) を参照してください。

## 本番ビルドとアーティファクト構成

### pnpm build の出力構成を理解する

アプリのルートで `pnpm build` を実行すると、内部パッケージのビルド、サーバーと CLI のコンパイル、Vite によるクライアントのバンドル、サーバー実行時依存の検証が行われ、`dist/` 配下に自己完結型の本番ディレクトリが生成されます。

```text
dist/
  client/                # Vite でバンドルされたブラウザー資産（マウントパスに依存しない再配置可能形式）
  server/                # コンパイル済みサーバー。dist/server/standalone.js が本番エントリーポイント
  cli/                   # コンパイル済み CLI コマンド（node dist/cli/index.js）
  vendor/                # file: 参照で同梱されるコンパイル済み内部ワークスペースパッケージ
  node_modules/          # dist/package.json からインストールされた本番依存関係
  package.json           # ルートの dependencies のみから生成され、nocobase ビルドメタデータを含む
  variables.json         # アプリが読み取る環境変数一覧
  config-manifest.json   # 宣言された設定スキーマのメタデータ
```

主なビルド規則とチェックは次のとおりです。

- **`dist/package.json` は `dependencies` のみから生成されます**。クライアントは `dist/client/` にバンドルされる一方、`dist/server/` はベアインポートを保持します。したがって、`server/`、`database/`、`cli/` からの実行時の値インポートはすべて `dependencies` に宣言し、クライアント専用パッケージ、テスト、ビルドツールは `devDependencies` に置きます。静的なサーバーインポートが `dist/package.json` に欠けている場合、`pnpm build` は自動で失敗します。
- **内部ワークスペースパッケージのチェック（`pnpm check:packages`）**。アプリが `packages/` 配下に内部共有パッケージを持つ場合、各パッケージは空でない `check` スクリプトを定義する必要があります。`pnpm check:packages`（`node scripts/check-packages.mjs`）はそれを検証して `pnpm --filter './packages/**' check` を実行し、`pnpm check` の先頭で走ります。

```bash
pnpm check:packages
pnpm check
# 実行順: check:packages -> nocobase openapi check -> lint -> format:check -> typecheck -> test -> build
```

- **ターゲット指定とアーカイブ生成**。既定の `pnpm build` は実行マシン向け（`pnpm build && pnpm start` がローカルで動作）です。別の OS や CPU アーキテクチャへデプロイする場合は明示的にターゲットを指定します（ネイティブ `.node` アドオンは対象 OS、アーキテクチャ、libc、Node ABI の一致が必要です）。

```bash
pnpm build --target linux-x64 --node-version 24
pnpm build --target linux-arm64-musl --node-version 24 --tar
```

`--tar` を付けると、ビルド成功後に `dist/`、`config.example.yml`、存在する場合は `Dockerfile` と `.dockerignore` を `storage/exports/dist.tar.gz` にまとめます。デプロイ前に `dist/package.json` の `nocobase.buildTarget`（`platform`、`arch`、`libc`、`nodeMajor`、`nodeAbi`）、`nocobase.relocatable`、`nocobase.builtAt` を確認してください。

### アプリのリリースを公開する

新しいリリースの公開とは、検証済みのコードを再ビルドし、本番データベース、実行時設定（`config.yml`）、シークレット、ファイルストレージを保ったまま既存の本番環境を更新することです。

エージェントを使う場合は、対象サーバー、デプロイ方法、既存の配置先ディレクトリを伝えます。

```text
現在のアプリの新しいバージョンを、Docker で既存のサーバーにデプロイしてください。
デプロイ先のディレクトリは /srv/nocobase/shop です。既存のデータと設定は残し、更新前にバックアップし、更新後にアプリを確認してください。
```

エージェントを使わない場合は、テストを完了してリリース対象のコミットを確定し、データベースとファイルをバックアップしたうえで既存のデプロイ方法で更新します（具体的なサーバーコマンドは [デプロイ](../../../manual/operations/deployment/overview.md) を参照してください）。

| デプロイ方法 | 更新方法 |
| --- | --- |
| Docker | 新しいタグのイメージをビルドし（事前ビルド済み `dist/` を利用可能）、Compose のイメージ参照を更新して、既存の設定とストレージマウントを保ったままコンテナを再作成する |
| PM2（`app-installer`） | `pnpm build --target <target> --node-version 24 --tar` でビルドとアーカイブ作成を行い、サーバーへ転送して既存ディレクトリに対して `app-installer` の `upgrade` を実行する |

データベース構造が変わる場合は新しいマイグレーションをコードに含め、適用済みのマイグレーションファイルは編集や削除をしないでください。切り替え前に以前のイメージまたはアーカイブと対応するデータベースバックアップを保持します。コードを戻すだけでは適用済みマイグレーションは元に戻りません。

## アプリテンプレートをアップグレードする

### テンプレートアップグレードで変わるもの

`create-app` で生成されたプロジェクトには、`@nocobase/*` のパッケージ依存関係と、プロジェクトにコピーされたテンプレートソース（ルーティング、レイアウト、設定ファクトリー、テーマ基盤、フック、テスト構成）の両方が含まれます。NocoBase Core のアップグレードとは、業務機能を保ちながら新しいテンプレートリリースの変更をマージする作業です。

`@nocobase/*` パッケージだけを個別に更新しても不十分であり、新しく生成したアプリで既存プロジェクトを上書きしてはいけません。各パッケージは独立してバージョンが上がるため、対象テンプレートが宣言する依存関係の組み合わせに従います。

ルート `package.json` の `nocobase` メタデータを確認します。

```json
{
  "nocobase": {
    "templateKind": "app",
    "templatePackage": "@nocobase/app-template-default",
    "defaultTemplateVersion": "3.0.0-beta.10"
  }
}
```

- `templatePackage` は元のテンプレート（`@nocobase/app-template-default`、`@nocobase/app-template-pro`、`@nocobase/app-template-enterprise`）を示します。
- `defaultTemplateVersion` はこのリポジトリへすでにマージ済みのテンプレートリリースを記録します（業務アプリ独自の `version` ではありません）。Professional と Enterprise のテンプレートでは `upstreamTemplateVersion` と `upstreamTemplateCommit` も記録されます。
- ソースのマージと受け入れ検証が完了するまで `defaultTemplateVersion` を先に更新しないでください。

### 始める前に

- 未コミットの変更を Git にコミットし、`git rev-parse HEAD` を記録して、専用ブランチで作業します。
- 対象リリースのリリースノートを読み、Node.js（>= 24）、pnpm、データベース、独自プラグインの互換性要件を確認します。
- 復元可能なデータベースバックアップを用意し、実行時設定、シークレット、ファイルストレージ、対応する前回のビルドを保持します。
- 本番データベースへ接続せず外部通知も送信しない分離された検証環境でリハーサルします。自動実行を無効にしていない場合、新バージョンの初回起動時にマイグレーションが適用されるため、バックアップとドライラン確認を先に完了させてください。

### nocobase-app-upgrade スキルでエージェントとアップグレードする

アプリのルートでコーディングエージェントを開きます。組み込みのアップグレード手順は `.agents/skills/nocobase-app-upgrade/SKILL.md` にあり、`postinstall`（`pnpm nocobase skills sync`）で自動同期されます。スキルが見当たらない場合はロックファイルから再インストールするか次を実行します。

```bash
pnpm nocobase skills sync
```

このスキルは、`BASE → TARGET` と `BASE → PROJECT` の 3 方向比較、計画前に対象リリースの `@nocobase/app-skills` ガイダンスを取得する手順、同一エディション内のアップグレードや明示的なエディション移行（Community から Professional や Enterprise、Professional から Enterprise）、eject 済みプラグインの上書き調整、最終検証までを案内します。次のようなプロンプトを使用します。

```text
このアプリが使っている NocoBase のテンプレートとコアパッケージを、現在のリリースチャネルの新しいリリースにアップグレードしてください。

まずプロジェクトを調べ、編集せずに具体的な計画を示してください。
- 現在のバージョンと対象のバージョンを示してください。すでに対象のバージョンならアップグレード不要と伝え、ダウングレードはしないでください。
- 影響を受ける機能、依存関係、設定、eject 済みのプラグイン上書き、プラグインと、私の判断が必要な変更を説明してください。
- 既存の業務機能、テーマ、権限、データをどう保つか、問題が起きたときにどう復旧するかを説明してください。
- 元に戻せないデータの変更や修復が必要な過去の記録があれば、原因と影響とともに示してください。

私が計画を確認したら、.agents/skills/nocobase-app-upgrade/SKILL.md に従って別ブランチで変更してください。
アプリを上書きしたり、データベースを空にしたり、検証完了前に defaultTemplateVersion を上げたりしないでください。
分離したテスト環境で、既存データ、サインイン、一般ユーザー権限、主要業務フローを検証してください。
変更前後のバージョン、調整内容、検証結果、残作業を報告してください。
本番へのデプロイは別に確認します。
```

### 手動で 3 方向差分を使ってテンプレートをマージする

1. **基準バージョンと対象バージョンを確定する**（変数を引き継ぐため、同じ Bash セッションで実行します）。

```bash
git status --short
git rev-parse HEAD
node -p "JSON.stringify(require('./package.json').nocobase, null, 2)"

BASE_PACKAGE=$(node -p "require('./package.json').nocobase.templatePackage")
BASE=$(node -p "require('./package.json').nocobase.defaultTemplateVersion")
# 商用テンプレート（@nocobase/app-template-pro / @nocobase/app-template-enterprise）では
# --@nocobase:registry=https://pkg-v3.nocobase.com/ を追加します
npm view "$BASE_PACKAGE" dist-tags --json
```

明示的なバージョンやチャネル（`REQUESTED_VERSION` や `beta`）を指定しない限り、既定では `latest` タグを優先します。セマンティックバージョニングで `BASE` と `TARGET` を比較し、同じならアップグレード不要、古ければダウングレードせず停止します。確認できたらブランチを作成します。

```bash
TARGET=$(npm view "$BASE_PACKAGE@latest" version --prefer-online)
printf 'Template: %s\nBase: %s\nTarget: %s\n' "$BASE_PACKAGE" "$BASE" "$TARGET"
git switch -c "chore/upgrade-template-$TARGET"
```

2. **両バージョンのテンプレートと対象ガイダンスを取得する**（リポジトリ外の一時ディレクトリに展開します）。

```bash
WORK=$(mktemp -d)

for VERSION in "$BASE" "$TARGET"; do
  ARCHIVE=$(npm pack "$BASE_PACKAGE@$VERSION" --prefer-online --ignore-scripts --silent --pack-destination "$WORK")
  mkdir -p "$WORK/$VERSION"
  tar -xzf "$WORK/$ARCHIVE" -C "$WORK/$VERSION" --strip-components=1
done

diff -rq "$WORK/$BASE" "$WORK/$TARGET"
```

差分がある場合、`diff` の終了コード `1` は正常です。あわせて `$WORK/$TARGET/AGENTS.md` と、`$WORK/$TARGET/package.json` が指定する `@nocobase/app-skills` のアップグレードリファレンス（認可、リアルタイム、フォームや一覧のフィードバック、プラグイン上書きなどのチェックリスト）を確認します。

3. **ファイル単位でソースと依存関係をマージする**。`BASE → TARGET`（上流の変更）と `BASE → PROJECT`（アプリ独自の変更）を並べて比較します。

```bash
diff -u "$WORK/$BASE/client/routes.ts" "$WORK/$TARGET/client/routes.ts"
diff -u "$WORK/$BASE/client/routes.ts" client/routes.ts
```

| 対象 | マージ方針 |
| --- | --- |
| 未カスタマイズのフレームワークファイル | 対象バージョンをそのまま採用（読み取り専用の `client/locales/system/` や未変更の `client/components/ui/` を含む） |
| 双方で変更されたファイル | 双方の意図を手動で統合し、ルート、テーマ、シェル拡張、アプリ識別子（`client/runtime.ts`、`client/service-provider.ts`）を保持 |
| `package.json` | 対象の依存関係バージョンとスクリプトをマージしつつ、アプリ名、業務 `version`、独自依存、内部 `workspace:*` パッケージとスクリプトを保持 |
| プラグイン登録 | `client/plugins.ts`、`server/plugins.ts`、`cli/plugins.ts` を一括確認し、利用中のプラグインを維持 |
| マイグレーションとシード | 実行済みファイルは元のパスと内容のまま残し、修正は新しいマイグレーションで行う |
| エージェントガイダンス | `AGENTS.md` と `.agents/rules/` のアプリ固有ルールをマージし、`.agents/skills/` は `pnpm nocobase skills sync` で再生成 |

対象テンプレートで削除されたファイルや `@nocobase/*` パッケージを消す前に、`client/`、`server/`、`cli/`、`database/`、`tests/` の参照を検索します。承認された NocoBase パッケージを削除するときは、まだ依存に宣言されている状態で `pnpm nocobase package remove <package-name>` を実行し、依存関係、スキル、プラグイン登録をまとめて片付けます。

4. **依存関係をインストールして重複解消し、スキルを同期する**（検証が通るまで `defaultTemplateVersion` は `BASE` のままにします）。

```bash
pnpm install
pnpm dedupe
pnpm nocobase skills sync
```

`pnpm-lock.yaml` の変更を確認し、競合はロックファイルを削除せず `pnpm why <package-name>` で解決します。eject 済みのプラグインページや API ルートがある場合は上流の変更をマージし、起動前に両チェックが通ることを確認します（[プラグイン管理](../capabilities/plugin-management.md) を参照）。

```bash
pnpm nocobase plugin eject --status
pnpm nocobase plugin eject --check
```

5. **分離した環境でデータベースマイグレーションを確認して適用する**。設定が分離済みの検証データベースを指していることを確認し、起動前に 2 つの読み取り専用チェックを実行します。

```bash
pnpm nocobase db apply --dry-run --json
pnpm nocobase db repair --dry-run --json
```

`db apply --dry-run` は未適用のマイグレーションとシードを一覧表示し、`db repair --dry-run` は実行済みチェックサムの差分を確認します（複数接続がある場合は `--connection <name>` を付与します）。リリースノートで説明のないチェックサム不一致があれば停止し、通常のアップグレード手順として安易に `db repair` を実行したり過去のマイグレーションファイルを編集したりしないでください。バックアップと確認が終わったら分離環境で適用します。

```bash
pnpm nocobase db apply --json
```

本番データベースへのマイグレーションはデプロイ手順で行い、開発環境から本番データベースへ直接実行しないでください。

## 検証、完了記録、復旧

アプリのルートでチェック一式を実行します（[テストとチェック](testing-and-checks.md) を参照）。

```bash
pnpm check
```

分離された検証環境で `pnpm dev` を起動し、次を確認します。

- サインイン、ナビゲーション、システム設定、個人設定、言語切り替え、独自テーマプリセットが期待どおりに動作すること。
- 既存の業務レコード、ロール権限（制限付きロールや閲覧専用ロールを含む）、バックグラウンドジョブ、リアルタイム更新、プラグイン連携が再読み込みや再起動後も正常に動作すること。
- 分離テスト環境向けに Playwright E2E テストを設定している場合は `pnpm test:e2e` を実行すること。

すべての静的チェック、自動テスト、動作確認が通ってから、`package.json` の `nocobase.defaultTemplateVersion` を確定した `TARGET` バージョンへ更新し（商用テンプレートでは `upstreamTemplateVersion` と `upstreamTemplateCommit` も更新）、マージ済みのソース、マニフェスト、ロックファイルをまとめてコミットします。

アップグレード後のリリースをデプロイする際は、対応する前回のビルドアーティファクト、設定、データベースおよびファイルのバックアップを保持してください。ロールバックが必要で以前のランタイムが更新後スキーマを扱えない場合は、対応するデータベースとファイルのバックアップを復元し、バックアップ以降の業務書き込みを考慮して復旧します。
