---
title: CLI 拡張
metaDescription: NocoBase 3 ポータルパッケージへ CLI コマンドとフックをオンデマンド追加する方法を解説します。app-portal-* のトピック導出、AppCommand 実装、インストール状態チェック、./cli の対エクスポート、完全パッケージ名での登録規約を網羅します。
---

`isPluginPackageName` は `app-plugin-*` と `app-portal-*` の両方を受け入れるため、ポータルパッケージでも NocoBase 3 の CLI 拡張機能をそのまま利用できます。`@nocobase/create-portal` が生成する `minimal` テンプレートには既定で `cli/` ディレクトリが含まれないため、運用チェック、同期処理、ビルドや開発フックが必要になったタイミングで追加します。

このページでは、ポータル固有のトピック導出、実行時安全性、ホスト登録の規約を解説します。`devCommands`、`rootCommand`、`extendsTopic`、`buildHooks`、`devHooks`、`AppCommand` の完全な出力仕様は[CLI 拡張](../../plugins/extensions/cli.md)、アプリ固有の `app` コマンドは[アプリコマンドの作成](../../app/cli/app-commands.md)を参照してください。

## 既定トピックと `cli/index.ts` エントリー

`pluginTopicFor()` は npm スコープと `app-portal-` 接頭辞の両方を取り除いて既定トピックを導出します。

- `@nocobase/app-portal-inventory` は自動で `inventory` トピックにマウントされ、`pnpm nocobase inventory <command>` として実行できます。
- 導出トピックはパッケージ名に固定されるため、`topic` フィールドで改名できません。また組み込み予約語（`build`、`config`、`db`、`plugin` など）は使用できません。
- `commands` は配列ではなくサブコマンド名をキーとするオブジェクト（レコード）です。ネストされたサブコマンドにはコロン区切りのキー（例：`'stock:sync'` は `pnpm nocobase inventory stock sync`）を指定します。

ポータルパッケージ直下に `cli/index.ts` を作成し、`defineCliPlugin()` の定義を既定エクスポートします。

```ts
// packages/app-portal-inventory/cli/index.ts
import { defineCliPlugin, type AppCliPlugin } from '@nocobase/app-cli';
import InventoryStatus from './status.js';

const cliPlugin: AppCliPlugin = defineCliPlugin({
  packageName: '@nocobase/app-portal-inventory',
  description: 'Commands for the Inventory portal.',
  commands: {
    status: InventoryStatus,
  },
});

export default cliPlugin;
```

> [!NOTE]
> `pnpm nocobase --help` でコマンドツリーを組み立てる際、登録済みのすべての `cli/index.ts` とコマンドクラスがインポートされます。トップレベルのインポートは `@nocobase/app-cli`、`@oclif/core`、Node 標準モジュールに抑え、重いサーバーやデータベース関連モジュールは `run()` 内で `await import()` により遅延読み込みしてください。

## ポータルコマンドの実装とインストール状態の確認

### `AppCommand` を継承した軽量コマンド

ポータルコマンドは `@nocobase/app-cli` の `AppCommand` を継承し、組み込みの `--json` フラグと統一 JSON エンベロープを利用します。`cli/status.ts` では `isolatedDeclarations` に準拠するため、`examples`、`flags`、戻り値インターフェースの型を明示します。

```ts
// packages/app-portal-inventory/cli/status.ts
import { AppCommand, CommandError } from '@nocobase/app-cli';
import { Flags, type Command, type Interfaces } from '@oclif/core';

export interface InventoryStatusResult {
  readonly portalId: string;
  readonly installed: boolean;
  readonly enabled: boolean;
  readonly status: string;
  readonly unavailableReason: string | null;
}

export default class InventoryStatus extends AppCommand {
  static override summary = 'Inspect installation and availability of the Inventory portal.';
  static override examples: Command.Example[] = [
    '<%= config.bin %> <%= command.id %> --json',
    '<%= config.bin %> <%= command.id %> --require-enabled',
  ];
  static override flags: { 'require-enabled': Interfaces.BooleanFlag<boolean> } = {
    'require-enabled': Flags.boolean({
      description: 'Fail when the portal is not installed or is currently disabled.',
      default: false,
    }),
  };

  public async run(): Promise<InventoryStatusResult> {
    const { flags } = await this.parse(InventoryStatus);

    return this.withApp(async ({ app }) => {
      await app.start();

      // --help を高速に保つためサーバー関連モジュールは run() 内で遅延読み込みする
      const [{ portalCenterServiceToken }, { PORTAL_ID }] = await Promise.all([
        import('@nocobase/app-plugin-multi-portal/server'),
        import('../server/access.js'),
      ]);

      const portals = app.container.resolve(portalCenterServiceToken);
      const installation = await portals.installation(PORTAL_ID);
      const unavailableReason = (await portals.unavailable(PORTAL_ID)) ?? null;
      const enabled = installation.enabled !== false;

      if (flags['require-enabled'] && (!installation.installed || !enabled || unavailableReason)) {
        throw new CommandError(
          `Portal ${PORTAL_ID} is not ready (${unavailableReason ?? 'unavailable'}).`,
          {
            code: 'PORTAL_UNAVAILABLE',
            suggestions: [
              'Install and enable the portal in System settings > Portals before running this command.',
            ],
          },
        );
      }

      const result: InventoryStatusResult = {
        portalId: PORTAL_ID,
        installed: installation.installed,
        enabled,
        status: installation.status ?? (installation.installed ? 'installed' : 'uninstalled'),
        unavailableReason,
      };

      this.log(
        `${result.portalId}: status=${result.status}, enabled=${String(result.enabled)}`,
      );
      return result;
    });
  }
}
```

### ポータル実行時の安全規約

登録と同時に常時稼働する通常プラグインとは異なり、ポータルには独立したインストールと有効化のライフサイクルがあります（[ライフサイクルとホスト統合](../lifecycle-and-host.md)を参照）。ポータルの業務テーブルや実行時データを扱う CLI コマンドでは、次の 3 点を徹底してください。

- **すべてのデータベースでポータルがインストール済みだと仮定しない**：業務テーブルへアクセスする前に必ず `portalCenterServiceToken` で状態を確認します。状態参照のみのコマンドでは `portals.installation(PORTAL_ID)` を使います（初期化シード未実行の DB では `MODULE_NOT_INITIALIZED` が送出されます）。データ更新や保守を行うコマンドでは `await portals.requireInstalled(PORTAL_ID)` と `installation.enabled !== false`（または `await portals.unavailable(PORTAL_ID)`）を確認し、未準備であれば未マイグレーションのテーブルをクエリせず明確な `CommandError` を返します。
- **必要最小限の起動深度を選ぶ**：ファイル参照のみなら `this.rootDir`（起動コストなし）、静的設定の参照のみなら `app.start()` を呼ばない `withApp()` を使い、インストール状態や業務 DB、実行時設定ストアが必要な場合のみ `await app.start()` を呼びます。
- **`AppCommand` の出力規約を守る**：`--json` を再定義せず、`this.exit()`、`this.logJson()`、`this.error()`、`console.log()` は呼び出しません。人間向け出力は `this.log()`、構造化データは `return result` で返します。

## エクスポート、ホスト登録と検証

### 対になる `./cli` エクスポートと `peerDependencies` の宣言

ポータルの `package.json` で `exports` と `publishConfig.exports` の両方に `"./cli"` を追加し、`peerDependencies` に `@nocobase/app-cli` と `@oclif/core` を宣言します。

```json
{
  "exports": {
    "./cli": {
      "types": "./cli/index.ts",
      "import": "./cli/index.ts"
    }
  },
  "publishConfig": {
    "exports": {
      "./cli": {
        "types": "./dist/cli/index.d.ts",
        "import": "./dist/cli/index.js"
      }
    }
  },
  "peerDependencies": {
    "@nocobase/app-cli": "workspace:^",
    "@oclif/core": "^4.0.0"
  }
}
```

ホストアプリ所有のローカルワークスペースポータルでは、ホストアプリと整合する依存バージョン（ローカルワークスペース参照には `workspace:*` など）を使用し、NocoBase ソースモノレポ専用の `catalog:` プロトコルは持ち込まないでください。

### 完全パッケージ名でホストの `cli/plugins.ts` へ登録

> [!IMPORTANT]
> ポータルパッケージに対して `plugin register` または `plugin unregister` を実行する際は、必ず**スコープ付きの完全パッケージ名**（例：`@nocobase/app-portal-inventory`）を指定してください。`inventory` のような短縮名は `@nocobase/app-plugin-inventory` に展開されるため、`app-portal-*` には一致しません。

ホストアプリのルートで登録を実行すると `cli/plugins.ts` に `@nocobase/app-portal-inventory/cli` が自動で追加されます。ソース環境とビルド済み `dist/` の両方で動作を確認してください。

```bash
pnpm --filter @nocobase/app-portal-inventory check
pnpm nocobase plugin register @nocobase/app-portal-inventory --no-install
pnpm nocobase inventory status --json
pnpm build && node dist/cli/index.js inventory status --json
```

ホストアプリから登録を解除する場合も同様に完全パッケージ名で `pnpm nocobase plugin unregister @nocobase/app-portal-inventory` を実行します。

## 関連ドキュメント

- プラグイン CLI の全機能（`devCommands`、`rootCommand`、`extendsTopic`、`buildHooks`、`devHooks`）：[プラグイン開発 › CLI 拡張](../../plugins/extensions/cli.md)
- ポータル CLI コマンドのテスト（`bindAppCommand` と `runAppCommand`）と検証：[テスト](../delivery/testing.md)
- 組み込みコマンド一覧と JSON エンベロープ仕様：[CLI リファレンス](../../reference/cli.md)
- ポータルパッケージの構成、対エクスポート、依存区分：[ポータル構成](../start/portal-structure.md)
