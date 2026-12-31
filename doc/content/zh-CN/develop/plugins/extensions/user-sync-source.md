---
title: 开发用户同步来源（实验性）
metaDescription: 编写 NocoBase 3 用户同步来源插件，把 HR 等外部系统的用户和部门接入「系统设置 › 用户同步」：运行 HR 示例、声明来源类型与设置项、返回完整数据、处理错误并完成测试。
---

来源插件可以把 HR 系统、企业通讯录等外部系统接入[用户同步](../../../manual/foundation/user-sync.md)。插件只负责连接外部系统并返回用户和部门；设置页面、账号匹配、核对、预览、写入和同步记录都由 `@nocobase/app-plugin-user-sync` 完成。

> [!WARNING] 实验性接口
> 来源接口在更多平台接入之前仍可能调整。请固定测试过的版本，升级 `@nocobase/app-plugin-user-sync` 前先查看它的更新日志。

## 运行 HR 示例

[HR 示例](https://github.com/nocobase/nocobase/tree/914da4ef1a5e417119059f67aee44e7455bd9e41/packages/plugins/app-plugin-user-sync/examples/hr)是一个完整的最小同步来源，自带模拟的 HR 接口。它是用户同步插件源码中的示例，不包含在发布的 npm 包里，需要在 NocoBase 源码仓库中运行。

1. 在仓库根目录安装依赖，进入默认模板并生成配置，这里以 SQLite 为例：

   ```bash
   pnpm install
   cd packages/templates/app-template-default
   pnpm nocobase config init --dialect sqlite
   ```

2. 注册用户同步插件，并把示例复制到应用中：

   ```bash
   pnpm nocobase plugin register user-sync --workspace-root ../../.. --app app-template-default
   cp -R ../../plugins/app-plugin-user-sync/examples/hr server/hr-example
   ```

3. 在 `server/app.ts` 中加入示例，然后运行 `pnpm dev` 启动应用：

   ```ts
   import { addHrExample } from './hr-example/index.js';

   // 在 createApp() 中：
   app.addRuntimeContributions(runtime);
   addHrExample(app);
   ```

4. 用管理员账号登录，打开 **系统设置 › 用户同步**，点击 **添加来源**，来源类型选择 **HR 系统**。
5. **接口地址** 填写启动时显示的 `Local:` 地址加上 `/api/userSyncExample`，例如 `http://127.0.0.1:13000/main/api/userSyncExample`；**接口密钥** 填写 `demo-hr-key`。
6. 点击 **测试连接**，再点击 **保存并开始同步**，在预览中点击 **确认写入**。

![添加 HR 系统来源：填写接口地址和密钥，测试连接成功](/assets/develop/plugins/user-sync-hr-source-zh.webp)

**完成的标志**：在空应用中，预览显示新建 4 个部门和 7 个用户；写入后再次同步，页面显示“数据已是最新”。

示例数据包含没有邮箱、共用邮箱、用户名不合规则和已离职的员工，可以对照预览中的说明查看处理结果。上述步骤会修改模板的 `package.json`、插件注册文件、`server/app.ts` 和锁文件，提交代码前请还原，并删除 `server/hr-example`。

## 创建来源插件

先按[第一个插件](../start/first-plugin.md)创建插件，把 `@nocobase/app-plugin-user-sync` 加入 `peerDependencies`，并在应用中同时注册用户同步插件和你的插件。

来源插件通常只需要两个服务端文件：来源类型和注册它的 Provider。

### 声明来源类型

下面的代码把 HR 接口的数据转换为用户同步需要的格式：

```ts
// server/hr-source.ts
import {
  UserSyncSourceError,
  type UserSyncSettings,
  type UserSyncSourceType,
  type UserSyncText,
} from '@nocobase/app-plugin-user-sync/server';

const text = (key: string, defaultValue: string): UserSyncText => ({
  ns: '@acme/app-plugin-hr-sync', // 插件的包名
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

- `type` 只能包含小写字母、数字和连字符，以字母开头，最多 64 个字符。有来源使用后不要再改，否则这些来源会显示“同步来源插件未启用”。
- `text()` 对应的译文放在插件的**服务端**语言文件中，见[多语言扩展](i18n.md)。
- `test()` 用于 **测试连接**，失败时抛出 `UserSyncSourceError`。

### 注册来源

在服务端 Provider 的 `boot()` 中注册，在 `shutdown()` 中移除：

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

把 `HrSyncProvider` 加入 `defineServerPlugin()` 的 `serviceProviders`，见[服务端扩展](server.md)。重新启动应用后，**添加来源** 的来源类型中会出现“HR 系统”。

## 设置项

设置表单根据字段声明自动生成。`connectionFields` 说明怎样连接，`optionFields` 说明从中同步什么。`connectionFields` 和 `authenticator` 至少提供一个。

用户同步将来源保存在 `userSyncSources` 表中，将 `connection` 和 `options` 一起加密。停用来源插件后仍会保留设置。插件无需为这些字段注册应用配置。

### 连接设置与密钥

- 密码、令牌和密钥都要标记 `secret: true`。保存后加密，不再返回页面，`test()` 和 `read()` 收到的是解密后的值。
- 服务器地址用一个包含协议的完整 URL 保存，例如 `https://hr.example.com/api`，不要拆成主机和端口，并在 `validate` 中检查。用户同步靠 URL 判断服务器是否更换，更换后会要求重新输入全部密钥；识别不出的地址，可能让已保存的密钥发往另一台服务器。
- 决定外部 ID 取值的连接字段，要列入 `identityFields`。写入过数据后，这些字段不能再改。

### 同步选项

`optionFields` 适合放同步范围、筛选条件等设置，在 `read()` 的 `context.options` 中读取：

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

`onlyFor` 可以是 `'users'` 或 `'departments'`。没有同步对应内容时，该字段不显示，也不检查。默认值由 `defaultOptions()` 提供；它在填写表单时运行，不能连接外部系统。

外部系统的数据可能超过每次 10,000 个用户、2,500 个部门的上限时，请提供缩小范围的选项，便于管理员拆分来源。

### 关联认证器

只有用户也通过这个系统登录时，才需要提供 `authenticator`：

- `type`：认证器类型，例如 `ldap`。
- `toConnection(entry)`：把认证器设置转换为连接设置，缺少必要设置时抛出 `CONFIG_INVALID`。它在填写表单时运行，不能连接外部系统。
- `accountPolicy(entry)`：可选，返回是否更新姓名和邮箱，以及新账号的权限集。

同步返回的用户 `id` 必须与登录时保存的外部账号 ID 完全一致，两处应使用同一段代码生成，否则同步的用户登录后会得到另一个账号。完整实现可参考 [LDAP 来源](https://github.com/nocobase/nocobase/tree/9fe0d7d5a8ae8569c3a360ef163f09f36e359456/packages/plugins/app-plugin-auth-ldap/server/user-sync)。

### 自定义连接表单

自动生成的表单不够用时，在客户端 Provider 的 `boot()` 中注册自己的表单，并在 `shutdown()` 中移除：

```ts
import { clientUserSyncSourceTypesToken } from '@nocobase/app-plugin-user-sync/client';

this.release = this.app.container
  .resolve(clientUserSyncSourceTypesToken)
  .register({
    type: 'hr',
    connectionForm: () => import('./connection-form.js'),
  });
```

组件默认导出，并接收 `UserSyncConnectionFormProps`：

| 属性 | 用途 |
| --- | --- |
| `value`、`onChange`、`disabled` | 当前值、修改回调和禁用状态 |
| `fields` | 已翻译的 `connectionFields` |
| `savedSecrets` | 已保存密钥的字段；这些字段的值为空，留空表示不修改 |
| `problems` | 每个字段的错误。表单需要在字段旁显示错误，并设置 `aria-invalid` |
| `lockedFields` | 不能再修改的字段及原因 |

## 返回数据

`read()` 要么返回全部数据，要么抛出错误。接口有分页时，读完所有页再返回，并把 `signal` 传给每个请求。只返回一部分，会让其余的人被误报为“来源中未找到”。

只在 `includeUsers` 为真时返回 `users`，只在 `includeDepartments` 为真时返回 `departments`。返回的数据不符合下面的规则时，整次同步会以 `INVALID_DATA` 停止。

### 用户

| 字段 | 要求 |
| --- | --- |
| `id` | 必填。外部系统中不变的唯一编号，最多 320 个字符。不要用姓名、邮箱或账号名 |
| `username`、`email`、`name` | 没有就不返回。姓名为空时不要用用户名代替，因为姓名会影响是否自动关联已有账号 |
| `disabled` | 已离职或停用时返回 `true`，不要直接省略这个人 |
| `departments` | 同步部门时必须返回，没有部门时返回空数组。每个 `id` 都要出现在本次的部门中 |
| `primaryDepartmentId` | 有部门时必填，且必须是 `departments` 中的一个 |
| `path` | 可选，仅用于排查问题 |

`departments` 中的 `isLeader` 目前不会使用，负责人仍在应用的部门管理中设置。

### 部门

| 字段 | 要求 |
| --- | --- |
| `id` | 必填，规则与用户相同 |
| `name` | 返回原名称。`/` 会自动转换为 `／`；超过 100 个字符，或同级重名的部门会列为异常，该部门及其下级不写入 |
| `parentId` | 一级部门为 `null`，其他部门指向本次返回的部门，且不能形成循环 |
| `path` | 可选，仅用于排查问题 |

### 未能读取的条目

个别条目读不出来时，放进 `issues`，其他数据照常返回：

```ts
issues: [{ item: '研发部 / 王芳', code: 'UNREADABLE' }];
```

缺少外部 ID 用 `MISSING_ID`，其他情况用 `UNREADABLE`。预览会列出这些条目，并且本次不提示任何人或部门“来源中未找到”。

## 错误处理

连接或读取失败时抛出 `UserSyncSourceError(code, text)`。`text` 会直接显示给管理员，最多 500 个字符，应说明要检查什么，不要包含密钥或原始响应。不传时显示该错误码的默认说明。

| 错误码 | 使用场景 |
| --- | --- |
| `CONFIG_INVALID` | 设置不完整或无法使用 |
| `UNREACHABLE` | 无法连接，或外部系统返回错误 |
| `ACCESS_DENIED` | 凭据错误或权限不足 |
| `INCOMPLETE` | 读取中断、超时或达到上限 |
| `INVALID_DATA` | 返回格式不正确，或不符合数据规则 |

其他异常会写入服务端日志，管理员只能看到“连接失败，请查看服务日志”。

## 测试与验证

自动化测试可以启动一个本地 HTTP 服务代替外部系统，参考 [HR 示例的测试](https://github.com/nocobase/nocobase/blob/914da4ef1a5e417119059f67aee44e7455bd9e41/packages/plugins/app-plugin-user-sync/tests/server/hr-example.test.ts)。至少覆盖：

- 正确和错误的密钥、无法连接、返回格式错误；
- 只同步用户、只同步部门；
- 多页数据全部读完，中途失败时抛出错误；
- `signal` 取消后停止请求。

然后在应用中检查：

1. 错误的密钥显示你提供的说明，正确的密钥显示“连接成功”。
2. 重新打开已保存的来源，密钥为空并提示已设置；把地址换成另一台服务器，保存和测试都要求重新输入密钥。
3. 预览中的用户、部门和主部门与外部系统一致，确认前没有写入数据。
4. 写入后立即再次同步，显示“数据已是最新”。
5. 在外部系统中修改姓名或移动部门，再次同步后更新的是原来的账号和部门，没有重复创建。
