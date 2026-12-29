---
title: 既存のアプリでマルチポータルを有効にする
metaDescription: 既存のアプリを最新の Enterprise に更新してマルチポータルを有効にします。
deprecated: true
---

マルチポータルは Enterprise の機能です。既存のアプリを最新の Enterprise に更新してから有効にします。有効化で追加されるのはプラグインの登録と生成ツールの依存関係だけで、アプリのレイアウト、ルート、業務コードはそのまま使えます。

## 現在のバージョンを確認する

アプリのルートで `package.json` の `nocobase` フィールドを確認します。

```bash
node -p "JSON.stringify(require('./package.json').nocobase, null, 2)"
```

| 現在のアプリ | 次の手順 |
| --- | --- |
| `templatePackage` が `@nocobase/app-template-default`（Community） | 最新の Enterprise に更新してから有効化 |
| `templatePackage` が `@nocobase/app-template-multi-portal`（旧テンプレート） | 最新の Enterprise に更新してから有効化 |
| `edition` が `enterprise` で `defaultTemplateVersion` が最新版より古い | 最新の Enterprise に更新してから有効化 |
| `edition` が `enterprise` で最新版を使用中 | [マルチポータルを有効にする](#マルチポータルを有効にする) |

Enterprise テンプレートの最新バージョンを確認します。

```bash
npm view @nocobase/app-template-enterprise@beta version --registry=https://pkg-v3.nocobase.com/
```

Professional（`edition` が `pro`）から Enterprise への移行は、このアップグレード手順の対象外です。

## 最新の Enterprise に更新する

エージェントが動く環境で[商用レジストリーを設定](../../developing-apps/overview.md#商用パッケージの認証済みレジストリーを設定する)します。Git を使っている場合は変更をコミットまたは退避して作業ツリーをクリーンにし、更新前にデータベースをバックアップしてください。

アプリに付属する `nocobase-app-upgrade` Skill は、現在のテンプレートと最新の Enterprise テンプレートを比較し、コード、設定、データを保ちながらファイルごとに変更を取り込みます。アプリのルートでエージェントを開き、`AGENTS.md` と `.agents/skills/nocobase-app-upgrade/SKILL.md` を読めることを確認してから依頼します。

```prompt
このアプリを最新の Enterprise に更新してください。今のコード、設定、データは引き継いでください。
変更するファイルと私の判断が必要なところを先に教えてください。確認してから変更し、最後にチェックを実行してください。
```

エージェントがブランチを作り、変更案を提示します。アプリとテンプレートの両方で変更されたファイルは、取り込み方を確認されます。承認後、テンプレートをマージして依存関係を更新し、Skills を同期します。

更新後に次の点を確認します。

- `package.json` で `templatePackage` が `@nocobase/app-template-enterprise`、`edition` が `enterprise`、`defaultTemplateVersion` が最新バージョンになっている。
- アプリを起動して**システム設定 → Cluster readiness** を開ける。
- 既存のページとデータが残っており、`pnpm typecheck`、`pnpm test`、`pnpm build` が成功する。

以前からマルチポータルを使っていた場合は、置き換えられていたレイアウトとルートのファイルが既定の状態に戻り、`capabilities` の `multi-portal` は維持されます。既存のポータルパッケージは[ポータルコードの移行](migrate.md#ポータルコードを移行する)に従って更新してください。

## マルチポータルを有効にする

アプリのルートで変更内容をプレビューし、確認してから適用します。

```bash
pnpm app:enable multi-portal
pnpm app:enable multi-portal --apply
pnpm install
pnpm nocobase config check
```

プレビューには追加、変更、削除するファイルが表示されます。自分の変更と競合すると、コマンドは対象を表示し、ファイルを書き込まずに終了します。変更を退避し、対象ファイルを調整してから再度プレビューしてください。すでに有効なら変更一覧は空で、適用は不要です。

## マイポータルとポータル管理を確認する

アプリを再起動します。

```bash
pnpm dev
```

管理者でログインし、次の点を確認します。

- `/portals` で**マイポータル**を開ける。旧アドレス `/workbench` からもここに転送される。
- **システム設定 → ポータル管理**を開ける。
- `client/plugins.ts` と `server/plugins.ts` の両方にマルチポータルプラグインが登録されている。

ポータルがまだない場合、どちらの一覧も空です。続いて[最初のポータルを生成](quickstart.md#最初のポータルを生成する)できます。
