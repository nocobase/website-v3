---
title: ビルド
metaDescription: "NocoBase 3 の pnpm build 全工程、自己完結型 dist 構成、dist check 依存検証、クロスプラットフォーム向け dist retarget、--tar アーカイブ、Dockerfile の 2 モード、ビルドフック、テンプレート更新を解説。"
---

本ページでは、開発者向けに NocoBase 3 アプリの本番ビルドパイプライン、`dist/` 成果物契約、クロスプラットフォーム向けネイティブモジュールの再ターゲット、コンテナイメージ生成、テンプレートアップグレード手順を解説します。サーバー運用や本番アップグレード手順は [デプロイ概要](../../manual/operations/deployment/overview.md) および [アップグレード](../../manual/operations/upgrade.md) を参照してください。

## ビルドパイプラインと成果物構造

アプリルートで `pnpm build`（`scripts/build.mjs` 経由で `@nocobase/app-cli` の `build` を実行）を行うと、フロントエンド、サーバー、CLI、DB メタデータ、本番依存関係がソースツリーから独立した `dist/` にまとまります。

### pnpm build の全工程と事前チェック

ビルドは次の 8 段階で実行されます。

1. **DB ドライバー事前チェック（`assertDatabaseDrivers`）**：設定された方言に必要な DB ドライバーが本番依存に含まれているかを事前に検証します。
2. **ワークスペースパッケージのビルド**：`./packages/**` 配下の内部パッケージを先にビルドします（CI でビルド済みの場合は `NOCOBASE_SKIP_WORKSPACE_DEPENDENCY_BUILD=1` で省略可能）。
3. **クライアントとツールの型コンパイル**：フロントエンドおよび補助ツールの `tsc` を実行します。
4. **Vite クライアントバンドル**：`.env` と `.env.local` を読み込み（`process.env` が優先、**`.env.production` は読み込みません**）、既定で `base: env.CDN_BASE_URL?.trim() || './'` として再配置可能な資産と `dist/client/runtime-modules/manifest.json`・`shared/*` を出力します。
5. **サーバーと CLI のコンパイル**：`tsconfig.server.json` と `tsc-alias` でコンパイルし、本番 CLI エントリ `dist/cli/index.js` と `dist/cli/plugins.json` を生成します。
6. **DB メタデータとマニフェスト出力**：`database/<conn>/metadata/*.json` と DB マニフェストを `dist/database/` にコピーし、`dist/variables.json` と `dist/config-manifest.json` を生成します。
7. **本番マニフェスト生成と依存インストール**：ルート `dependencies` のみから `dist/package.json` を生成し、`dist/pnpm-workspace.yaml`（`nodeLinker: hoisted`、`autoInstallPeers: false`、`allowBuilds`、`overrides`、`patches/` を引き継ぎ）とトークンを除去した `dist/.npmrc`（`registry=` のみ）を作成して本番依存を展開・シンボリックリンク実体化・`.bin` 除去を行います。
8. **ネイティブ再ターゲット、軽量化、依存検証**：ターゲット環境向けに `.node` アドオンを揃えて `nocobase.buildTarget` を記録し、`.d.ts`・サードパーティ `.map`・`.md` を削除したうえで `verify-server-deps` を実行します。

### dist ディレクトリ構成と再配置可能なクライアント資産

```text
dist/
├── client/
│   ├── index.html                  # 相対パス参照のため任意の APP_BASE_PATH に配置可能
│   ├── assets/                     # Vite 出力バンドル
│   └── runtime-modules/            # 拡張モジュール共有用の manifest.json と shared/*
├── server/
│   ├── standalone.js               # 単独プロセス起動用エントリ
│   └── embedded.js                 # App Host 組み込み用エントリ
├── cli/
│   ├── index.js                    # 本番ランタイム CLI（開発専用トピックは除外）
│   └── plugins.json                # 成果物同梱のプラグインランタイム CLI マニフェスト
├── database/                       # コンパイル済みマイグレーション、シード、metadata/*.json
├── runners/                        # 任意：afterServerBuild で生成されるユニバーサル CLI 配布物
├── vendor/                         # file: 参照のビルド済みワークスペースパッケージ
├── node_modules/                   # 実体化・ホイスト済みの本番依存のみ
├── package.json                    # exports（. / ./embedded / ./standalone）と nocobase メタデータ
├── pnpm-workspace.yaml             # 独立インストール設定、allowBuilds、overrides、patches
├── .npmrc                          # registry= のみを残した設定
├── variables.json                  # アプリが参照する環境変数一覧
└── config-manifest.json            # 宣言済み設定スキーマのメタ情報
```

`dist/package.json` には `main: './server/embedded.js'`、`exports`（`.`、`./embedded`、`./standalone`）に加え、`nocobase.relocatable: true`、`nocobase.buildTarget`、`builtAt`、`developmentPlugins`、`pluginSources` が記録されます。クライアント資産は既定で相対パス `./` でビルドされるため、再ビルドせずに `/` や `/main` など任意のパスへ配置できます（実行時の HTML 注入は [デプロイ](deployment.md) を参照）。

## 依存関係検証、ネイティブモジュール、独立パッケージング

### サーバー依存検証と pnpm nocobase dist check

フロントエンドは Vite で `dist/client/` にバンドルされますが、`dist/server/`・`dist/database/`・`dist/cli/` は ESM のベア import を残すため、ルート `package.json` の `dependencies` に宣言されたパッケージのみが実行時に解決されます。

- `server/`、`database/`、`cli/` の実行時値 import はすべて `dependencies` に記載します。
- フロントエンド専用ライブラリ、テスト・ビルドツールは `devDependencies` に置きます。
- `./packages/**` 配下の内部パッケージには空でない `check` スクリプトを用意し、`pnpm check:packages` で検証します。

既存の `dist/` を再ビルドせずに依存関係だけ再検証するには次を実行します。

```bash
pnpm nocobase dist check
```

### クロスプラットフォーム向けネイティブ再ターゲットと dist retarget

ビルド環境とデプロイ環境で OS・CPU アーキテクチャ・Node メジャーバージョンが異なる場合（例：macOS ARM64 でビルドし Linux x64 へ配備）、`.node` ネイティブアドオンをターゲット ABI に合わせる必要があります。

ビルド済みの `dist/` に対して再コンパイルなしでネイティブ依存のみ差し替えるコマンドは次のとおりです。

```bash
pnpm nocobase dist retarget --target linux-x64 --node-version 24
```

`--node-version` には既知の Node メジャーバージョン `20`、`22`、`24`（既定）、`26` を指定します。**`--node-version current` はエラーになるため**、ホスト環境と一致させたい場合は `--target current` を指定してください。再ターゲット後は `dist/package.json` の `nocobase.buildTarget` が更新されます。

### 成果物の軽量化、--tar アーカイブ、cli build

- **自動軽量化**：`dist/node_modules/` から `.bin`、`.d.ts`、サードパーティの `.map`、`.md` ファイルが自動削除されます。
- **配布アーカイブ（`--tar`）**：`pnpm nocobase build --tar` は `dist/`、`config.example.yml`、および存在すれば `Dockerfile` と `Dockerfile.dockerignore`（`.dockerignore` ではない点に注意）を `storage/exports/dist.tar.gz` にまとめ、`.bin`、`dist/.env*`、`dist/config.{yml,yaml}`、`dist/storage` を除外します。
- **独立 CLI・Runner 生成（`cli build`）**：`@nocobase/app-plugin-agents/cli` は `afterServerBuild` で `dist/runners/` にユニバーサル CLI を出力します（`NOCOBASE_SKIP_CLI_BUILD=1` で省略可能）。マルチプラットフォーム配布には `pnpm nocobase cli build --targets ...` を使用します（[アプリ専用 CLI](cli/app-cli.md)）。

## コンテナイメージとプラグインビルドフック

### Dockerfile の source モードと prebuilt モード

テンプレート同梱の `Dockerfile` はビルド引数 `ARG DIST` で 2 モードを切り替えます。

| モード | ビルド引数 | 挙動と用途 |
| --- | --- | --- |
| **ソースビルド（既定）** | `--build-arg DIST=source` | `$BUILDPLATFORM` 上でネイティブにビルドし、`$TARGETARCH` 向けにネイティブモジュールを再ターゲットして低速な QEMU 実行を回避 |
| **ビルド済みコピー** | `--build-arg DIST=prebuilt` | ホスト側で生成した `dist/` をそのまま取り込み、`nocobase.buildTarget` が `linux/<arch> glibc Node <major>` と一致し `nocobase.relocatable === true` であることを厳格に検査 |

CI で `pnpm build` と `pnpm nocobase dist retarget` を済ませてから `DIST=prebuilt` でイメージ化すると、Docker 内で開発依存の再導入を省けます。

### CDN_BASE_URL、runtime-modules、ビルドフック

- **`CDN_BASE_URL`**：ビルド時に `CDN_BASE_URL=https://cdn.example.com/my-app/` を渡すと静的資産の配信元を CDN に固定できます。未指定時は相対パス `./` のまま再配置可能性を保ちます。
- **`runtime-modules`**：`dist/client/runtime-modules/` に `manifest.json` と共有ランタイムを出力し、動的拡張モジュールと React・フレームワークランタイムを共有します。
- **プラグインビルドフック**：`cli/plugins.ts` に登録したプラグインは `beforeBuild`、`afterClientBuild`、`afterServerBuild`、`afterBuild` の各工程にフックできます。詳細は [CLI 拡張](../plugins/extensions/cli.md) と [ビルド・登録・公開](../plugins/delivery/build-and-publish.md) を参照してください。

## テンプレートアップグレードと互換性検証

業務コード、マイグレーション、テーマ、権限設定を保ったままテンプレートとフレームワークを更新するには、ルート `package.json` のメタデータを用いた 3 ウェイマージとアップグレード後検証を行います。運用手順の詳細は [アップグレード](../../manual/operations/upgrade.md) を参照してください。

### バージョンメタ情報と 3 ウェイマージの流れ

ルート `package.json` の `nocobase` フィールドには `edition`、`templatePackage`、`upstreamTemplateVersion`、`upstreamTemplateCommit`（Enterprise 版は加えて `presets`）が記録されています。商用テンプレート（Pro / Enterprise）を手動取得する際は、`npm view` と `npm pack --json` の両方に商用レジストリを指定してください。

```bash
# 利用可能バージョン一覧の確認（Community 版は --@nocobase:registry 不要）
npm view @nocobase/app-template-pro versions --json \
  --@nocobase:registry=https://pkg-v3.nocobase.com/

# 基準版と目標版のアーカイブを取得（正確なファイル名取得のため --json を使用）
npm pack @nocobase/app-template-pro@<target-version> --json \
  --@nocobase:registry=https://pkg-v3.nocobase.com/
```

`Dockerfile`、`vitest.config.ts`、`pnpm-workspace.yaml`、`scripts/`、`client/config/` などの構造ファイルをマージしたら、`nocobase.edition`、`templatePackage`（エディション変更時）、`upstreamTemplateVersion`、`upstreamTemplateCommit`（Enterprise 版は `nocobase.presets` も）を更新し、`pnpm install` を実行します。

### イジェクトユニット検査と DB 変更ドライラン

依存関係の更新後、デプロイ前に互換性検査と全量ゲートを実行します。

```bash
pnpm nocobase plugin eject --status          # イジェクト済みページ・API ルートの状態確認
pnpm nocobase plugin eject --check           # 新版プラグインとの差分・互換性チェック
pnpm nocobase db apply --dry-run             # 未適用マイグレーションのドライラン
pnpm nocobase db repair --dry-run            # スキーマ修復内容の事前確認
pnpm check                                   # 静的検証・テスト・本番ビルドを一括実行
```

イジェクト済みユニットの保守方針は [ソースカスタマイズ](../plugins/delivery/source-customization.md) を参照してください。

## 関連ドキュメント

- 本番デプロイ契約、環境変数、マルチインスタンス構成：[デプロイ](deployment.md)
- リリースビルド前に単体、結合、契約、E2E の品質ゲートを実行する：[テスト](testing.md)
- テンプレート更新時にエジェクト済みプラグイン単位の互換性を確認する：[ソースコードカスタマイズ](../plugins/delivery/source-customization.md)
- 運用担当者向けのバージョンアップグレードとエディション切り替えガイド：[マニュアル › バージョンアップグレード](../../manual/operations/upgrade.md)
