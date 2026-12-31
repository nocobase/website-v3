---
title: ユーザー同期の同期元を開発する（実験的）
metaDescription: 人事システムなどの外部システムのユーザーと部署を「System settings › User sync」に取り込む、NocoBase 3 の同期元プラグインの作り方を解説します。人事システムのサンプルの実行、同期元の種類と設定項目の宣言、完全なデータの返却、エラー処理、テストを扱います。
---

同期元プラグインを使うと、人事システムや社内ディレクトリなどの外部システムを[ユーザー同期](../../../manual/foundation/user-sync.md)に接続できます。プラグインの役割は、外部システムに接続してユーザーと部署を返すことだけです。設定画面、アカウントの照合、確認、プレビュー、書き込み、同期履歴はすべて `@nocobase/app-plugin-user-sync` が担当します。

> [!WARNING] 実験的なインターフェース
> 同期元のインターフェースは、対応プラットフォームが増えるまで変更される可能性があります。テスト済みのバージョンに固定し、`@nocobase/app-plugin-user-sync` をアップグレードする前に変更履歴を確認してください。

## 人事システムのサンプルを動かす

[人事システムのサンプル](https://github.com/nocobase/nocobase/tree/914da4ef1a5e417119059f67aee44e7455bd9e41/packages/plugins/app-plugin-user-sync/examples/hr)は、模擬 API を内蔵した最小構成の完全な同期元です。ユーザー同期プラグインのソースに含まれるサンプルで、公開される npm パッケージには含まれないため、NocoBase のソースリポジトリで実行します。

1. リポジトリのルートで依存関係をインストールし、既定のテンプレートに移動して設定を生成します。ここでは SQLite を例にします。

   ```bash
   pnpm install
   cd packages/templates/app-template-default
   pnpm nocobase config init --dialect sqlite
   ```

2. ユーザー同期プラグインを登録し、サンプルをアプリにコピーします。

   ```bash
   pnpm nocobase plugin register user-sync --workspace-root ../../.. --app app-template-default
   cp -R ../../plugins/app-plugin-user-sync/examples/hr server/hr-example
   ```

3. `server/app.ts` にサンプルを追加し、`pnpm dev` でアプリを起動します。

   ```ts
   import { addHrExample } from './hr-example/index.js';

   // createApp() の中：
   app.addRuntimeContributions(runtime);
   addHrExample(app);
   ```

4. 管理者アカウントでログインし、**System settings › User sync** を開いて **Add source** をクリックし、種類に **HR system** を選びます。
5. **API URL** には、起動時に表示される `Local:` のアドレスに `/api/userSyncExample` を付けて入力します（例：`http://127.0.0.1:13000/main/api/userSyncExample`）。**API key** には `demo-hr-key` を入力します。
6. **Test connection** をクリックし、続けて **Save and start sync** をクリックします。プレビューで **Confirm and write** をクリックします。

![人事システムの同期元を追加：API の URL とキーを入力し、接続テストに成功（スクリーンショットは中国語の画面です）](/assets/develop/plugins/user-sync-hr-source-zh.webp)

**完了の条件**：空のアプリでは、プレビューに新規作成として 4 部署と 7 ユーザーが表示されます。書き込み後にもう一度同期すると「Everything is up to date」と表示されます。

サンプルデータには、メールのない社員、メールを共有する社員、ユーザー名が規則に合わない社員、退職済みの社員が含まれます。プレビューの説明と照らし合わせて処理結果を確認できます。上記の手順はテンプレートの `package.json`、プラグイン登録ファイル、`server/app.ts`、ロックファイルを変更します。コードをコミットする前に元に戻し、`server/hr-example` を削除してください。

## 同期元プラグインを作成する

まず[最初のプラグインを書く](../start/first-plugin.md)に従ってプラグインを作成し、`@nocobase/app-plugin-user-sync` を `peerDependencies` に追加します。アプリには、ユーザー同期プラグインと自分のプラグインの両方を登録します。

同期元プラグインに必要なサーバー側のファイルは、通常、同期元の種類とそれを登録する Provider の 2 つだけです。

### 同期元の種類を宣言する

次のコードは、人事 API のデータをユーザー同期が必要とする形式に変換します。

```ts
// server/hr-source.ts
import {
  UserSyncSourceError,
  type UserSyncSettings,
  type UserSyncSourceType,
  type UserSyncText,
} from '@nocobase/app-plugin-user-sync/server';

const text = (key: string, defaultValue: string): UserSyncText => ({
  ns: '@acme/app-plugin-hr-sync', // プラグインのパッケージ名
  key,
  defaultValue,
});

interface HrData {
  departments: { id: string; name: string; parentId: string | null }[];
  employees: {
    id: string;
    account: string;
    name: string;
    email?: string;
    departmentId?: string;
    active?: boolean;
  }[];
}

async function request(
  { baseUrl, apiKey }: UserSyncSettings,
  signal: AbortSignal,
): Promise<HrData> {
  const response = await fetch(
    `${String(baseUrl).replace(/\/+$/u, '')}/organization`,
    { headers: { authorization: `Bearer ${String(apiKey)}` }, signal },
  ).catch(() => {
    throw new UserSyncSourceError(
      'UNREACHABLE',
      text('unreachable', 'The HR system cannot be reached.'),
    );
  });
  if (response.status === 401 || response.status === 403)
    throw new UserSyncSourceError(
      'ACCESS_DENIED',
      text('denied', 'The HR system refused the API key.'),
    );
  if (!response.ok) throw new UserSyncSourceError('UNREACHABLE');
  const data = (await response.json().catch(() => undefined)) as
    Partial<HrData> | undefined;
  if (!Array.isArray(data?.departments) || !Array.isArray(data.employees))
    throw new UserSyncSourceError('INVALID_DATA');
  return data as HrData;
}

export const hrSource: UserSyncSourceType = {
  type: 'hr',
  label: text('title', 'HR system'),
  connectionFields: [
    {
      path: 'baseUrl',
      type: 'string',
      label: text('baseUrl', 'API URL'),
      required: true,
      validate: (value) =>
        URL.canParse(String(value)) && /^https?:/iu.test(String(value))
          ? null
          : text('invalidUrl', 'Enter a full http or https address.'),
    },
    {
      path: 'apiKey',
      type: 'string',
      label: text('apiKey', 'API key'),
      required: true,
      secret: true,
    },
  ],
  optionFields: [],
  async test(connection, signal) {
    await request(connection, signal);
  },
  async read(connection, { includeUsers, includeDepartments, signal }) {
    const { departments, employees } = await request(connection, signal);
    return {
      ...(includeDepartments ? { departments } : {}),
      ...(includeUsers
        ? {
            users: employees.map((employee) => ({
              id: employee.id,
              username: employee.account,
              name: employee.name,
              email: employee.email,
              disabled: employee.active === false,
              ...(includeDepartments
                ? {
                    departments: employee.departmentId
                      ? [{ id: employee.departmentId }]
                      : [],
                    primaryDepartmentId: employee.departmentId,
                  }
                : {}),
            })),
          }
        : {}),
      issues: [],
    };
  },
};
```

- `type` に使えるのは小文字の英字、数字、ハイフンだけです。英字で始め、64 文字以内にします。同期元が使い始めた後は変更しないでください。変更すると、その同期元に「The sync source plugin is not enabled」と表示されます。
- `text()` に対応する翻訳は、プラグインの**サーバー側**の言語ファイルに置きます。[多言語拡張](i18n.md)を参照してください。
- `test()` は **Test connection** で使われます。失敗したときは `UserSyncSourceError` をスローします。

### 同期元を登録する

サーバー側 Provider の `boot()` で登録し、`shutdown()` で解除します。

```ts
// server/provider.ts
import { userSyncSourceTypesToken } from '@nocobase/app-plugin-user-sync/server';
import type { AppPluginApplication } from '@nocobase/app-server/plugins';
import { ServiceProvider } from '@nocobase/service-provider';

import { hrSource } from './hr-source.js';

export class HrSyncProvider extends ServiceProvider<AppPluginApplication> {
  public readonly name: string = '@acme/app-plugin-hr-sync';
  private release?: () => void;

  public override boot(): Promise<void> {
    this.release = this.app.container
      .resolve(userSyncSourceTypesToken)
      .register(hrSource);
    return Promise.resolve();
  }

  public override shutdown(): Promise<void> {
    this.release?.();
    return Promise.resolve();
  }
}
```

`HrSyncProvider` を `defineServerPlugin()` の `serviceProviders` に追加します。[サーバー拡張](server.md)を参照してください。アプリを再起動すると、**Add source** の種類に「HR system」が表示されます。

## 設定項目

設定フォームはフィールドの宣言から自動生成されます。`connectionFields` は接続方法を、`optionFields` は何を同期するかを表します。`connectionFields` と `authenticator` の少なくとも一方が必要です。

ユーザー同期は同期元を `userSyncSources` に保存し、`connection` と `options` をまとめて暗号化します。プラグインを無効にしても設定は保持されます。アプリ設定への登録は不要です。

### 接続設定とシークレット

- パスワード、トークン、キーには必ず `secret: true` を付けます。保存時に暗号化され、画面には返されません。`test()` と `read()` には復号した値が渡されます。
- サーバーのアドレスは、`https://hr.example.com/api` のようにプロトコルを含む完全な URL 1 つで保存します。ホストとポートに分けず、`validate` で検査してください。ユーザー同期は URL でサーバーが変わったかを判断し、変わった場合はすべてのシークレットの再入力を求めます。判別できない形式のアドレスでは、保存済みのシークレットが別のサーバーに送られるおそれがあります。
- 外部 ID の値を左右する接続フィールドは `identityFields` に列挙します。データを書き込んだ後は変更できなくなります。

### 同期オプション

`optionFields` は、同期範囲やフィルターなどの設定に使います。`read()` の `context.options` から読み取ります。

```ts
optionFields: [
  {
    path: 'employeeType',
    type: 'string',
    label: text('employeeType', 'Employee type'),
    onlyFor: 'users',
  },
],
```

`onlyFor` には `'users'` または `'departments'` を指定できます。対応する内容を同期しない場合、そのフィールドは表示も検査もされません。既定値は `defaultOptions()` で提供します。フォームの入力中に実行されるため、外部システムに接続してはいけません。

外部システムのデータが 1 回あたりの上限（10,000 ユーザー、2,500 部署）を超える可能性がある場合は、範囲を絞るオプションを用意してください。管理者が同期元を分けやすくなります。

### 認証方法と連携する

ユーザーがこのシステムでログインもする場合に限り、`authenticator` を提供します。

- `type`：認証方法の種類。`ldap` など。
- `toConnection(entry)`：認証方法の設定を接続設定に変換します。必要な設定がない場合は `CONFIG_INVALID` をスローします。フォームの入力中に実行されるため、外部システムに接続してはいけません。
- `accountPolicy(entry)`：省略可能。氏名とメールを更新するか、新しいアカウントの権限セットは何かを返します。

同期で返すユーザーの `id` は、ログイン時に保存される外部アカウント ID と完全に一致する必要があります。両方を同じコードで生成してください。一致しないと、同期したユーザーがログインしたときに別のアカウントが作られます。完全な実装は [LDAP の同期元](https://github.com/nocobase/nocobase/tree/9fe0d7d5a8ae8569c3a360ef163f09f36e359456/packages/plugins/app-plugin-auth-ldap/server/user-sync)を参照してください。

### 独自の接続フォーム

自動生成のフォームでは足りない場合は、クライアント側 Provider の `boot()` で独自のフォームを登録し、`shutdown()` で解除します。

```ts
import { clientUserSyncSourceTypesToken } from '@nocobase/app-plugin-user-sync/client';

this.release = this.app.container
  .resolve(clientUserSyncSourceTypesToken)
  .register({
    type: 'hr',
    connectionForm: () => import('./connection-form.js'),
  });
```

コンポーネントはデフォルトエクスポートとし、`UserSyncConnectionFormProps` を受け取ります。

| プロパティ | 用途 |
| --- | --- |
| `value`、`onChange`、`disabled` | 現在の値、変更時のコールバック、無効状態 |
| `fields` | 翻訳済みの `connectionFields` |
| `savedSecrets` | シークレットを保存済みのフィールド。値は空で、空のままなら変更しません |
| `problems` | 各フィールドのエラー。フォームはフィールドの横にエラーを表示し、`aria-invalid` を設定する必要があります |
| `lockedFields` | 変更できなくなったフィールドとその理由 |

## データを返す

`read()` は、すべてのデータを返すか、エラーをスローするかのどちらかです。API がページ分割されている場合は、全ページを読み終えてから返し、各リクエストに `signal` を渡します。一部だけを返すと、残りの人が誤って「Not found in the source」と報告されます。

`users` は `includeUsers` が真のときだけ、`departments` は `includeDepartments` が真のときだけ返します。返したデータが以下の規則に合わない場合、同期全体が `INVALID_DATA` で停止します。

### ユーザー

| フィールド | 要件 |
| --- | --- |
| `id` | 必須。外部システムで変わらない一意の番号。320 文字以内。氏名、メール、アカウント名は使わないでください |
| `username`、`email`、`name` | ない場合は返しません。氏名が空でもユーザー名で代用しないでください。氏名は既存アカウントに自動で紐付くかどうかに影響します |
| `disabled` | 退職または無効の場合は `true` を返します。その人を単に省略しないでください |
| `departments` | 部署を同期するときは必須。部署がなければ空の配列を返します。各 `id` は今回返す部署に含まれている必要があります |
| `primaryDepartmentId` | 部署がある場合は必須。`departments` のいずれかを指定します |
| `path` | 省略可能。調査用です |

`departments` の `isLeader` は現在使われません。部門長は引き続きアプリの部署管理で設定します。

### 部署

| フィールド | 要件 |
| --- | --- |
| `id` | 必須。規則はユーザーと同じです |
| `name` | 元の名前を返します。`/` は自動で `／` に変換されます。100 文字を超える部署や、同じ階層で名前が重複する部署はエラーとして表示され、その部署と下位は書き込まれません |
| `parentId` | 最上位の部署は `null`。それ以外は今回返す部署を指し、循環してはいけません |
| `path` | 省略可能。調査用です |

### 読み取れなかった項目

一部の項目だけが読み取れない場合は `issues` に入れ、残りのデータは通常どおり返します。

```ts
issues: [{ item: '研究開発部 / 王芳', code: 'UNREADABLE' }];
```

外部 ID がない場合は `MISSING_ID`、それ以外は `UNREADABLE` を使います。プレビューにこれらの項目が表示され、その同期ではユーザーも部署も「Not found in the source」と表示されません。

## エラー処理

接続または読み取りに失敗したときは `UserSyncSourceError(code, text)` をスローします。`text` は管理者にそのまま表示されます。500 文字以内で何を確認すべきかを書き、シークレットや生のレスポンスを含めないでください。省略すると、エラーコードの既定の説明が表示されます。

| エラーコード | 使う場面 |
| --- | --- |
| `CONFIG_INVALID` | 設定が不完全、または使用できない |
| `UNREACHABLE` | 接続できない、または外部システムがエラーを返した |
| `ACCESS_DENIED` | 認証情報の誤り、または権限不足 |
| `INCOMPLETE` | 読み取りの中断、タイムアウト、上限への到達 |
| `INVALID_DATA` | 返却形式の誤り、またはデータの規則違反 |

その他の例外はサーバーのログに書き込まれ、管理者には「The connection failed. See the service log.」とだけ表示されます。

## テストと確認

自動テストでは、外部システムの代わりにローカルの HTTP サーバーを起動できます。[人事システムのサンプルのテスト](https://github.com/nocobase/nocobase/blob/914da4ef1a5e417119059f67aee44e7455bd9e41/packages/plugins/app-plugin-user-sync/tests/server/hr-example.test.ts)を参考にしてください。少なくとも次の内容を確認します。

- 正しいキーと誤ったキー、接続できない場合、返却形式の誤り
- ユーザーだけの同期、部署だけの同期
- 複数ページをすべて読み取ること、途中で失敗したらエラーをスローすること
- `signal` の中止後にリクエストを止めること

続けてアプリで確認します。

1. 誤ったキーでは自分で用意した説明が、正しいキーでは「Connection succeeded」が表示される。
2. 保存済みの同期元を開き直すと、シークレットは空で、設定済みと表示される。アドレスを別のサーバーに変えると、保存とテストのどちらでもシークレットの再入力を求められる。
3. プレビューのユーザー、部署、主所属が外部システムと一致し、確定前にデータが書き込まれていない。
4. 書き込み直後にもう一度同期すると「Everything is up to date」と表示される。
5. 外部システムで氏名の変更や部署の移動を行い、もう一度同期すると、元のアカウントと部署が更新され、重複して作成されない。
