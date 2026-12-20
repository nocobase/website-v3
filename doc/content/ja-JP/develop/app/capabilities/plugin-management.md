---
title: プラグイン管理
metaDescription: NocoBase 3 プラグインの検査、登録、更新、登録解除、削除、コンポジションルート、依存関係ポリシー、Skills 自動同期、UI 拡張手順を解説します。
---

デフォルトテンプレートで作成した NocoBase 3 アプリケーションには、認証、ユーザー、認可、ファイル、設定などの主要プラグインがあらかじめ組み込まれています。アプリ開発ではこれらの機能を直接活用し、必要な機能がまだ導入されていないことを確認したうえで新しいプラグインを追加します。管理者が **システム設定 › システム › プラグイン** でプラグインの状態を確認する手順は、[プラグイン管理](../../../manual/foundation/plugins.md)を参照してください。

このガイドではアプリケーション内でのプラグイン管理を扱います。独自のプラグインを開発する場合は、[プラグインを書くべきタイミング](../../plugins/start/when-to-write.md)から始め、[プラグインの作成と構造](../../plugins/start/create-and-structure.md)でひな形を作成し、[最初のプラグインを書く](../../plugins/start/write-your-first-plugin.md)に進んでください。チームのプライベートプラグインを使う場合は、先に[ビルドと公開](../../plugins/delivery/build-and-publish.md)に従ってレジストリへのアクセスを設定します。

## Coding Agent との連携

権限管理、通知、スケジュール、ファイルストレージなどの共通機能を実装する前に、Coding Agent にインストール済みの依存関係、コンポジションルート、`.agents/skills/` の同期済み Skill を確認させます。

```text
このアプリケーションで宣言および登録されているプラグイン機能を確認し、
既存の業務機能がどのプラグインを使っているかを整理してください。

先に package.json、ロックファイル、client/plugins.ts、server/plugins.ts、
cli/plugins.ts、および .agents/skills/ の同期済み Skill を読んでください。
パッケージ名から機能を推測したり、既存プラグインの機能を独自に再実装したり
しないでください。この確認ではプラグインの追加、更新、削除を行わないでください。

各機能が依存するプラグイン、使用している公開エクスポート、不足している設定を
報告してください。変更が必要な場合は、対象パッケージ、互換バージョン範囲、
影響範囲をレビュー可能な提案としてまとめ、ユーザー権限と業務データを保持してください。
```

## 依存関係、コンポジションルート、状態検査

### 有効なプラグインと事前導入済みオプションプラグイン

NocoBase 3 では `package.json` 上で、有効なプラグインと事前導入済みのオプションプラグインを区別します。

| マニフェストの区分 | アプリケーションにおける役割 |
| --- | --- |
| `dependencies` | 有効化されたアプリプラグイン（クライアント専用プラグインを含む）。本番ビルドとデプロイに含まれる |
| `devDependencies` | テンプレートに事前導入されたオプションプラグイン。ランタイムを有効にせずに Coding Agent 向けの Skill を提供する |

パッケージをインストールしただけでは有効になりません。実行時の登録は 3 つのコンポジションルートで管理します。

| ファイル | 実行時の提供内容 |
| --- | --- |
| `client/plugins.ts` | ブラウザ側プラグイン、ルート、Provider、UI 拡張 |
| `server/plugins.ts` | サーバー側 ServiceProvider、HTTP ルート、マイグレーション、サービス |
| `cli/plugins.ts` | アプリケーション CLI コマンド |

配列に含まれていると該当ランタイムで有効になり、配列の順序が提供順序になります。アルファベット順などで無闇に並べ替えないでください。プラグインは自身が提供するランタイムのルートにのみ登録します（たとえばコマンド専用プラグインは `cli/plugins.ts` のみ）。

### プラグインの状態を検査する

`pnpm nocobase plugin inspect` で、宣言済みプラグイン全体または個別パッケージの状態を確認できます。

```bash
pnpm nocobase plugin inspect
pnpm nocobase plugin inspect @nocobase/app-plugin-scheduler
```

このコマンドは、プラグインが有効、事前導入のみ、あるいはクライアント側またはサーバー側の一方だけ登録された状態（`PARTIALLY_REGISTERED`）かを報告します。内容は **システム設定 › システム › プラグイン** の表示と一致します。

## プラグインの登録、更新、削除

### プラグインを登録する

事前導入済みプラグインを有効化する場合や、新しいプラグインを導入して登録する場合は `pnpm nocobase plugin register <name>` を使います。フルパッケージ名または短縮名（例：`scheduler`）を指定でき、前提プラグインがある場合は依存順に並べて複数指定できます。

```bash
pnpm nocobase plugin register @nocobase/app-plugin-scheduler --dry-run
pnpm nocobase plugin register @nocobase/app-plugin-scheduler
pnpm nocobase plugin register agents knowledge
```

`plugin register` はパッケージを `dependencies` に配置し（`devDependencies` の事前導入エントリは宣言済みバージョン範囲を保ったまま移行します）、対応するコンポジションルートへ登録し、Skill を `.agents/skills/` に同期します。

主なオプションと注意点：

- `--version <range>`：最新版の自動選択に頼らず、現行ランタイムと互換性のあるバージョン範囲を明示します。
- `--no-install`：すでにインストール済みのパッケージ（`workspace:*` のローカルプラグインなど）を `pnpm install` なしで登録します。実行後にロックファイルを確認してください。
- `--disabled`：ランタイムへの登録を有効にせずにパッケージのみ導入します。
- `pnpm add` だけではコンポジションルートへ登録されないため、プラグインには必ず `plugin register` を使ってください。

`https://pkg-v3.nocobase.com/` で配布される商用プラグインの場合は、設定済みの認証情報を使い、コマンド単位でレジストリ指定を上書きします。

```bash
env 'npm_config_@nocobase:registry=https://pkg-v3.nocobase.com/' \
  npm_config_registry=https://pkg-v3.nocobase.com/ \
  pnpm nocobase plugin register <package> --version <compatible-version>
```

### プラグインポリシーと非推奨プラグイン

プラグインのマニフェストは `nocobase.pluginPolicy`（`preinstall-and-enable`、`preinstall`、`deprecated` など）を宣言します。`nocobase.pluginPolicy: "deprecated"` が設定されたプラグインは、すでにアプリに登録済みでない限り `pnpm nocobase plugin register` で拒否されます。

- 新規の承認ワークフローには `@nocobase/app-plugin-approvals` を登録してください（[承認とフロー協調](approvals-and-coordination.md)を参照）。
- 部門管理や組織データ範囲には `@nocobase/app-plugin-department` を使います（[部門と組織構造](departments.md)を参照）。
- `--allow-deprecated` は、レガシー登録の保守で非推奨プラグインが明示的に必要な場合にのみ使用してください。

### プラグインを更新する

宣言済みバージョン範囲内で更新をプレビューして適用します。

```bash
pnpm nocobase plugin update @nocobase/app-plugin-scheduler --dry-run
pnpm nocobase plugin update @nocobase/app-plugin-scheduler
```

パッケージ名は位置引数で指定します（`--plugin` ではありません）。名前を省略すると登録済みの全プラグインが更新されるため、単一機能の更新では必ずパッケージ名を指定してください。更新成功後、同期済みの Skill も自動的に最新化されます。プラグイン更新は宣言済みのバージョン範囲内で行われ、[ビルドとアップグレード](../engineering/build-and-upgrade.md)の代わりにはなりません。更新後はマイグレーション、設定、公開 API の変更点を確認し、テストと再ビルドを行ってください。

### 登録解除と完全削除の違い

開発用にパッケージを残すか完全にアンインストールするかに応じてコマンドを使い分けます。

- **実行時の有効化のみ解除してパッケージと Skill を残す**：`pnpm nocobase plugin unregister <name>` はコンポジションルートから登録を外し、パッケージを `devDependencies` に残します。
- **完全に削除する**：`pnpm nocobase plugin remove <name>` はコンポジションルートの登録解除、依存パッケージのアンインストール、ロックファイル更新、同期済み Skill の削除をまとめて行います。
- **直接依存する任意の `@nocobase/*` パッケージを削除する**：`pnpm nocobase package remove <full-package-name>` は `package.json`、ロックファイル、Skill の所有記録を更新し、`@nocobase/app-plugin-*` については自動的にプラグイン削除フローに委譲します。

```bash
pnpm nocobase plugin unregister @nocobase/app-plugin-scheduler --dry-run
pnpm nocobase plugin unregister @nocobase/app-plugin-scheduler

pnpm nocobase plugin remove @nocobase/app-plugin-scheduler --dry-run
pnpm nocobase plugin remove @nocobase/app-plugin-scheduler
```

登録解除や削除の前に、アプリ内の import、ルート、サービス、設定、テストにある参照を検索し、先に移行または削除してください。`unregister` と `remove` のいずれも過去の業務テーブルを削除せず、データベースのロールバックも行いません。データの保持や削除マイグレーションは別途設計してください。

## Skills の自動同期

`pnpm nocobase plugin register`、`plugin update`、`plugin remove`、`package remove` を実行すると、直接依存する `@nocobase/*`、`@scope/app-plugin-*` および登録済みプラグインの Skill が自動的に `.agents/skills/` へ同期され、`.claude/skills/` にもシンボリックリンクとしてミラーリングされます。

- `.agents/skills/` に Skill があることは実行時の有効化を意味しません。必ず `client/plugins.ts`、`server/plugins.ts`、`cli/plugins.ts` を確認してください。
- `.agents/skills/` と `.claude/skills/` は生成物であり Git 管理対象外です。次回の同期でパッケージ所有ディレクトリ全体が上書きされるため、直接編集しないでください。
- アプリ固有の開発ルールは Git 管理下の `.agents/rules/` に配置し、`AGENTS.md` からリンクします。
- 手動編集や中断したインストールで不整合が生じた場合は、手動で再同期できます。

```bash
pnpm nocobase skills sync
```

## プラグイン UI の拡張とカスタマイズ

プラグイン本体を置き換える前に、影響範囲の小さい公式拡張ポイントから検討します。

| 要件 | 推奨方法 |
| --- | --- |
| 設定や文言の調整 | 公開登録オプション、またはアプリ側ロケールの上書き（`overrides['@nocobase/app-plugin-...']`） |
| プラグイン提供コンポーネントの再利用 | 公開エクスポートを import してアプリページに組み込む |
| ソース編集可能な UI ブロック | [NocoBase UI Library](https://ui.nocobase.com/) からアプリソースへ導入して保守する |
| イジェクト可能なページや API ルートのカスタマイズ | `pnpm nocobase plugin eject` でユニットをコピーして登録する（[プラグインのイジェクトと上書き](plugin-eject.md)を参照） |
| イジェクト非対応のプラグインページを同 URL で置換 | `client/runtime.ts` の `routeComponentOverrides` に遅延読み込みコンポーネントを指定するか、`excludedRouteIds` で除外する |
| ヘッダー操作やアカウントメニューの調整 | `headerActionOverrides` と `userMenuItemOverrides` を使い、`client/config/header-menu.ts` で構成する |
| 新しい業務ページの追加 | `client/routes.ts` にアプリ所有ルートを宣言する |

`node_modules/` や `.agents/skills/` 内のファイルは編集しないでください。また、`client/pages/auth/` 配下のサインイン、登録、パスワード再設定ページは `@nocobase/app-plugin-authentication` を呼び出していますが、ページ自体はアプリ所有のソースコードです。

## 検証

プラグインの登録、更新、削除のあとには次を確認します。

1. `package.json`、ロックファイル、3 つのコンポジションルート、`pnpm nocobase plugin inspect` の結果を確認する。
2. スキーマ変更を含むプラグインの場合は `pnpm nocobase db apply` を実行する。
3. 型チェック、テスト、ビルドを実行する（[テストと検証](../engineering/testing-and-checks.md)を参照）。
4. 実行中のアプリで許可された操作と一般ユーザーの権限境界の両方を確認する。

続けて[開発の概要](../../index.md)または[プラグインのイジェクトと上書き](plugin-eject.md)を参照してください。
