---
title: 部门与成员
description: 接入社区版部门插件：放置部门页面，给业务表加 departmentId 并按部门授权，回填历史数据，新建记录时写入部门，按部门筛选列表，在服务端查询成员、负责人和上级，嵌入组件或接管页面与接口。
deprecated: true
---

## 提供的能力

### 适用版本与前置条件

- **版本与包**：NocoBase 3 社区版及以上，包 `@nocobase/app-plugin-department`。默认模板 `@nocobase/app-template-default` 已在依赖和客户端、服务端插件列表中注册它，用这个模板创建的新应用已预装并启用，正常使用不需要额外注册；专业版和企业版模板以默认模板为基础，同样包含。只有缺少这个插件的已有应用或自定义应用，才需要注册后执行迁移，方法见[管理插件](../../developing-apps/manage-plugins.md)。
- **依赖**：用户、身份认证、权限和并发插件。默认应用模板都已包含，不需要额外改造。
- **数据库**：支持应用模板所支持的数据库。SQL Server 需要 2016 及以上且兼容级别不低于 130，否则带部门范围的查询会报错。
- **用户与系统用户**：本文的「用户」指代表具体某个人的账号，包括他通过本人的个人 API Key 发起的请求。服务账号、系统 API Key 等不代表具体某个人的身份称为系统用户：它们不能加入部门，没有任职，也不会通过部门范围获得记录。
- **企业版**：数据导入、组织架构图、汇报线管理（直属上级、汇报关系图）和变更记录由 `@nocobase/app-plugin-department-pro` 提供。数据导入接口见本文[通过接口导入部门和成员](#通过接口导入部门和成员企业版)，其余见[组织架构与汇报关系](org-chart-and-reporting.md)。

管理员和使用者的界面操作见[组织架构用户指南](../../../manual/foundation/organization.md)。

### 插件提供什么，应用需要做什么

| 能力 | 插件提供什么 | 应用如何使用 |
| --- | --- | --- |
| 管理页面 | **部门与成员**、**职位管理** 两个页面，默认在 **系统设置 › 部门管理** | 默认即可用；也可以挂到应用菜单、嵌入自定义页面或接管 |
| 数据范围 | 角色中的「本部门」「本部门及以下」 | 给需要按部门授权的业务表加 `departmentId` 字段，在角色中选择 |
| 服务端查询 | 查询、数据范围筛选、业务部门来源、扩展点四个服务 Token | 在业务接口或审批等服务端逻辑中调用 |
| 按部门选人 | 四类人员范围：部门成员、部门负责人、某人的主部门负责人、某人的第 N 级上级 | 经用户插件现有的人员范围服务解析 |
| 前端组件 | `DepartmentSelect`、`DepartmentFilterTree`、`DepartmentPeoplePicker`、`DepartmentName`、`useMyDepartments`；可嵌入页面 `DepartmentMembersPage`、`DepartmentJobTitlesPage`；客户端扩展 Token `departmentClientExtensionsToken` | 在业务表单和列表中使用 |
| 命令行 | 由管理接口派生的 `department …` 命令，例如 `department users sync-primary` | 运维核对与脚本 |
| 开发指引 | 随包 Skill `nocobase-app-plugin-department` | 开发 Agent 接入时读取 |

应用自己要做的只有四件事：给需要按部门授权的业务表加 `departmentId`；按需回填历史数据；在写接口里校验提交的部门；在角色里选择数据范围。不需要维护业务表清单，也不需要改权限、用户或审批插件。

### 页面、路由与权限

| 页面 | 路由名（id 前缀 `@nocobase/app-plugin-department:`） | 默认路径 |
| --- | --- | --- |
| 部门管理（设置分组） | `department` | `/settings/department` |
| 部门与成员 | `members`，菜单副本 `menuMembers` | `/settings/department/members` |
| 职位管理 | `jobTitles`，菜单副本 `menuJobTitles` | `/settings/department/job-titles` |

权限：

- **页面权限**：`settings.department`。
- **资源 `department`**：`read` 查看部门、成员和职位；`manage` 增删改，标记为高风险。插件不预置权限集，管理员角色按平台规则拥有全部资源。
- **只需登录的三个接口**：业务表单要显示部门名称、让用户选部门，因此以下接口不要求 `department.read`：

| 接口 | 返回 | 不返回 |
| --- | --- | --- |
| `GET /api/departments/me` | 当前用户本人的进行中任职：`id`、`name`、`path`、`isPrimary`、`isLeader`、`jobTitleName`，主部门在前；系统用户返回空数组；不接受 `userId` 参数 | 他人的任职、成员名单、负责人 |
| `GET /api/departments/options` | 按业务部门来源计算的可选部门及其祖先：`id`、`name`、`parentId`、`path`、`selectable` | 成员、负责人 |
| `GET /api/departments/names` | 按 id 取名称与路径，带 `deleted` 标记，每次最多 200 个 id | 成员、负责人 |

业务表单选人另用 `GET /api/departments/candidates`：同样不要求部门权限，但需要用户插件的 `users.view`。它只列出当前用户按 `users.view` 能看到的启用用户，返回姓名和账号，不含人数、未分配人员、部门路径和职位；停用和看不到的人不列出，也搜不到。

成员、负责人、部门详情、部门树等其他读接口仍需 `department.read`，无权时返回 403 `PERMISSION_DENIED`。

## 使用场景与示例

以下示例以合同表 `contracts` 为业务表。代码按插件公开契约编写，表名、文件位置和处理函数的写法沿用你的应用结构。

### 启用插件并放置页面

**目标与前提**：人事管理员希望在应用的「人事」菜单下打开部门与成员页，职位管理仍留在系统设置。插件已注册。

```prompt
我们启用了部门插件，想把「部门与成员」放到应用的「人事」菜单下，职位管理还放在系统设置里。
```

客户端插件选项 `routes` 按页面选择位置：

```ts
// client/plugins.ts（节选）
import department from '@nocobase/app-plugin-department/client';

export default [
  // ...
  department({
    routes: {
      settings: { pages: ['jobTitles'] },
      menu: { path: '/hr', pages: ['members'] },
    },
  }),
];
```

- `settings` 默认为 `true`，即两个页面都在系统设置；也可以写 `{ pages: [...] }` 只放部分页面。
- `menu` 为 `{ path, parent?, order?, pages }`。路径不能是 `/`、`/settings`、`/me`、`/api`、`/assets`。
- 菜单中的页面使用独立的路由名（`menuMembers` 等），与系统设置中的页面共用同一套权限；路由 id 和权限不会因位置改变。

**完成的标志**：「人事」菜单下有部门与成员页，系统设置的 **部门管理** 只剩职位管理；没有页面权限 `settings.department` 的账号看不到这个菜单项。

### 让业务表支持按部门授权

**目标与前提**：销售主管只能看到本部门的合同。合同表在应用的主数据源中，并且已注册为授权资源。

```prompt
合同要按部门管理：每份合同记录所属部门，角色里能选「只看本部门」或「本部门及以下」。
```

字段名固定为 `departmentId`，类型与部门 id 一致（字符串，长度 64），并建索引：

```ts
// database/main/migrations/202612200001_add_contract_department.ts
import { defineMigration } from '@nocobase/db';

export default defineMigration({
  name: '202612200001_add_contract_department',
  async up({ builder }) {
    await builder.alterCollection('contracts', (c) => {
      c.string('departmentId', { length: 64 }).nullable();
      c.index('departmentId');
    });
  },
  async down({ builder }) {
    await builder.dropField('contracts', 'departmentId');
  },
});
```

迁移执行后，管理员在[角色与权限](../../../manual/foundation/roles-and-permissions.md)中为合同的操作选择 **本部门** 或 **本部门及以下**。

- 只有主数据源中、已注册为授权资源、且有 `departmentId` 标量字段的表会出现这两项。没有这个字段的表不会出现，也不需要加。
- 不支持其他字段名，也不提供字段映射；不需要在部门插件里登记业务表清单。
- 资源注册方可以限定本资源能选哪些数据范围，部门插件沿用这个规则。
- 删除这个字段或改成关系字段前，先调整用到部门范围的角色；否则带部门范围的请求会被拒绝（403）。

**完成的标志**：在角色中为合同配置数据范围时出现两项部门范围；只选「本部门」的用户读合同列表时，只返回 `departmentId` 属于他任职部门的记录。

### 回填历史数据

**目标与前提**：合同表已有记录，新加的 `departmentId` 为空。先在部门插件里建好部门并加好成员，再回填。

```prompt
合同表刚加了所属部门字段，帮我把已有合同补上部门：按合同负责人的主部门填，没有负责人的按创建人的主部门填。补完告诉我还有多少条是空的。
```

规则：

1. 有负责人的合同，按负责人的主部门回填；负责人没有主部门时保持为空，不改用创建人。
2. 没有负责人的合同，按创建人的主部门回填。
3. 已有所属部门的合同不改动。
4. 仍为空的记录，只有记录负责人（按「我拥有的记录」）和能看全部记录的人看得到。

用户的主部门在用户表的 `departmentId` 字段。下面假设合同的负责人和创建人字段为 `ownerId`、`createdById`；表名和列名按你的数据库实际命名调整。

```sql
-- PostgreSQL / SQLite
UPDATE contracts
SET "departmentId" = (SELECT u."departmentId" FROM "user" u WHERE u.id = contracts."ownerId")
WHERE "departmentId" IS NULL AND "ownerId" IS NOT NULL;

UPDATE contracts
SET "departmentId" = (SELECT u."departmentId" FROM "user" u WHERE u.id = contracts."createdById")
WHERE "departmentId" IS NULL AND "ownerId" IS NULL AND "createdById" IS NOT NULL;
```

```sql
-- MySQL
UPDATE contracts c
JOIN `user` u ON u.id = c.ownerId
SET c.departmentId = u.departmentId
WHERE c.departmentId IS NULL;

UPDATE contracts c
JOIN `user` u ON u.id = c.createdById
SET c.departmentId = u.departmentId
WHERE c.departmentId IS NULL AND c.ownerId IS NULL;
```

```sql
-- SQL Server
UPDATE c SET c.[departmentId] = u.[departmentId]
FROM [contracts] c JOIN [user] u ON u.[id] = c.[ownerId]
WHERE c.[departmentId] IS NULL;

UPDATE c SET c.[departmentId] = u.[departmentId]
FROM [contracts] c JOIN [user] u ON u.[id] = c.[createdById]
WHERE c.[departmentId] IS NULL AND c.[ownerId] IS NULL;
```

回填前后各统计一次仍为空的记录，并分开看有负责人和没有负责人的两类：

```sql
-- PostgreSQL / SQLite
SELECT ("ownerId" IS NOT NULL) AS has_owner, COUNT(*) FROM contracts
WHERE "departmentId" IS NULL GROUP BY ("ownerId" IS NOT NULL);

-- MySQL
SELECT (ownerId IS NOT NULL) AS has_owner, COUNT(*) FROM contracts
WHERE departmentId IS NULL GROUP BY (ownerId IS NOT NULL);

-- SQL Server
SELECT CASE WHEN [ownerId] IS NULL THEN 0 ELSE 1 END AS has_owner, COUNT(*) FROM [contracts]
WHERE [departmentId] IS NULL GROUP BY CASE WHEN [ownerId] IS NULL THEN 0 ELSE 1 END;
```

要随应用升级自动执行时，把回填写成一个新的不可逆迁移，放在添加字段的迁移之后，写法见[回填与转换历史数据](../../framework/database/migrations.md#回填与转换历史数据)。随包 Skill 的 `backfill.md` 给出四种数据库的迁移写法。

**完成的标志**：按下表抽查，结果都与规则一致；回填后仍为空的只剩「负责人没有主部门」和「没有负责人且创建人没有主部门」两类。

| 合同情况 | 回填后的所属部门 |
| --- | --- |
| 负责人有主部门 | 负责人的主部门 |
| 没有负责人 | 创建人的主部门（创建人也没有主部门时为空） |
| 有负责人，但负责人没有主部门 | 仍为空，不按创建人填 |
| 原来已有所属部门 | 不变 |

### 新建记录时写入部门

**目标与前提**：销售新建合同时可以从自己任职的部门里选一个，不选时默认主部门；不能提交别的部门。

```prompt
新建合同时，让销售从自己所在的部门里选所属部门，默认选主部门；不能选别的部门。
```

**服务端**：未传部门时取创建人的主部门；传了部门时，用业务部门来源校验，不信任浏览器传来的值。内置来源有 `any`（全部活动部门）、`mine`（我的进行中任职部门）、`mineAndBelow`（我的任职部门及下级）。

```ts
// 合同创建接口的处理逻辑（节选）
import {
  departmentQueryServiceToken,
  departmentSourcesToken,
} from '@nocobase/app-plugin-department/server/tokens';

const departments = app.container.resolve(departmentQueryServiceToken);
const sources = app.container.resolve(departmentSourcesToken);

// actorId：当前登录用户；connection：本次写入的事务连接
let departmentId: string | null = input.departmentId ?? null;
if (departmentId) {
  // 传了部门：不在「我的任职部门」里时抛出 DEPARTMENT_NOT_SELECTABLE，下面不会执行
  await sources.assertSelectable('mine', actorId, [departmentId], connection);
} else {
  // 没传部门：取创建人的主部门（departmentsOf 的结果主部门在前）；没有任职时为 null
  const mine = (await departments.departmentsOf([actorId], { connection }))[actorId] ?? [];
  departmentId = mine[0]?.id ?? null;
}
// 用 departmentId 写入合同，与校验在同一个事务里
```

`assertSelectable` 在部门不在可选范围内时抛出 `DEPARTMENT_NOT_SELECTABLE`（400），记录不会写入。业务需要自己的规则时，用 `register({ key, resolve(userId, ctx) })` 登记新的来源，`resolve` 返回可选部门 id 数组或 `'all'`；`register` 返回移除函数。

**前端**：

```tsx
import { DepartmentSelect } from '@nocobase/app-plugin-department/client';

<DepartmentSelect source="mine" defaultToPrimary value={value} onChange={onChange} />
```

- `defaultToPrimary` 默认填当前用户的主部门；主部门不在来源范围内时留空。
- 不可选的部门仍在树里显示以保持层级，灰显并标 **不在可选范围内**。

**完成的标志**：

- 不传部门：合同的所属部门是创建人的主部门；创建人没有任职时为空。
- 只在测试部任职的用户，下拉里只有测试部可选；绕过界面提交销售部 id 时，接口返回 400 `DEPARTMENT_NOT_SELECTABLE`，合同未写入。

### 在列表中按部门筛选

**目标与前提**：合同列表左侧有部门树，可以选部门并决定是否含下级，筛选结果与数据范围一致。

```prompt
合同列表左边加一个部门树，点部门只看这个部门的合同，可以选是否包含下级部门。
```

**前端**：`DepartmentFilterTree` 的值为 `{ departmentIds, includeDescendants }`，作为查询参数传给合同列表接口。

```tsx
import { DepartmentFilterTree } from '@nocobase/app-plugin-department/client';

<DepartmentFilterTree
  variant="sidebar"
  value={filter}
  onChange={setFilter} // { departmentIds: string[]; includeDescendants: boolean }
/>
```

**服务端**：用 `departmentFilter` 生成筛选条件，与角色的记录范围同时生效。

```ts
import { departmentScopeServiceToken } from '@nocobase/app-plugin-department/server/tokens';

const scope = app.container.resolve(departmentScopeServiceToken);
const filter = await scope.departmentFilter({
  userId: actorId,
  scope: 'departments',
  departmentIds: query.departmentIds,
  includeDescendants: query.includeDescendants,
});
if (filter === false) {
  // 系统用户：没有可匹配的记录，直接返回空列表，不再查询
  return { data: [], meta: { total: 0, page: query.page, pageSize: query.pageSize } };
}
// 把 filter 与业务筛选合并后，按惯例经 ctx.policy() / withPolicy() 查询合同
```

- `scope` 可以是 `'mine'`、`'mineAndBelow'` 或 `'departments'`。`'mine'`、`'mineAndBelow'` 与角色中「本部门」「本部门及以下」的结果一致。
- 生成的条件固定作用于 `departmentId` 字段，用于你自己的主库表。
- 系统用户返回 `false`；读取部门数据失败时抛错，不会退回成全部记录。

![合同列表左侧的 DepartmentFilterTree 选中 Quality Assurance 并关闭 Include sub-departments，列表只剩这个部门的 1 条合同](https://static-docs.nocobase.com/v3/manual/foundation/departments/19-contract-filter-tree.png)

**完成的标志**：选测试部并关闭「含下级部门」时只列测试部的合同；同一用户用 `scope: 'mineAndBelow'` 得到的合同，与角色选「本部门及以下」时一致；没有任职的用户调用列表时得到空列表。

### 按部门查询人员与上级

**目标与前提**：服务端逻辑（例如审批或通知）需要按部门找成员、负责人或某人的上级。

```prompt
合同提交后要通知所属部门的负责人；如果那个部门没有负责人，就通知提交人的上一级上级。
```

查询服务只供服务端进程内调用，不对浏览器开放：

```ts
import { departmentQueryServiceToken } from '@nocobase/app-plugin-department/server/tokens';

const departments = app.container.resolve(departmentQueryServiceToken);

const leaders = await departments.leadersOf([contract.departmentId], { connection });
// { [departmentId]: DepartmentPerson[] }，部门没有负责人时为空数组，不向上找

const superiors = await departments.superiorsOf([submitterId], { levels: 1, connection });
// { [userId]: { levels: DepartmentPerson[][], fallback } }
```

| 方法 | 返回 | 用途 |
| --- | --- | --- |
| `membersOf(departmentIds, { includeDescendants?, connection? })` | `DepartmentPerson[]` | 部门成员，每人一次 |
| `leadersOf(departmentIds, { connection? })` | `Record<departmentId, DepartmentPerson[]>` | 各部门的全部负责人，只看本部门 |
| `departmentsOf(userIds, { connection? })` | `Record<userId, UserDepartment[]>` | 每人所在部门，主部门在前，带 `isLeader`、`jobTitle`、`ancestorIds` |
| `superiorsOf(userIds, { levels, type?, fromAssignmentId?, connection? })` | `Record<userId, { levels: DepartmentPerson[][]; fallback }>` | 每人第 1 到第 N 级上级，每级可能多人 |
| `departmentsById(ids, { connection? })` | 按 id 返回的部门，字段以随包 Skill 为准 | 按 id 取部门 |

- 全部只读、批量；传入调用方的事务 `connection` 时在同一事务里读取，能读到本事务刚写入的任职。
- `DepartmentPerson` 为 `{ id, name, username, disabled }`。停用账号照样返回并标 `disabled: true`，已删除的账号不返回。
- 数据中存在环时安全停止，已出现的人不会重复。

**按部门选人**：插件在用户插件的人员范围服务中登记四类条件，key 稳定不变：

| key | 参数 | 结果 |
| --- | --- | --- |
| `department.members` | `{ departmentIds, includeDescendants? }` | 部门成员 |
| `department.leaders` | `{ departmentIds }` | 指定部门的全部负责人；部门没有负责人时为空，不向上找 |
| `department.subjectLeaders` | `{}`，需要参照人 | 参照人（如发起人）主部门的负责人；参照人没有主部门时为空 |
| `department.subjectSuperiors` | `{ level, type? }`，需要参照人 | 参照人第 `level` 层的全部上级（不含前几层）；`type` 默认 `'department'`；越顶为空 |

调用方式有两种，权限处理不同：

- **经 HTTP `POST /api/users/scopes/resolve`**：用户插件要求 `users` 的 `view` 权限；不给参照人时按当前登录人解析，参照人对登录人隐藏或不存在返回 404，可见但无编辑权限返回 403；结果按登录人的人员查看范围过滤。不需要任何部门权限。同一部门、同一登录人下，「部门成员」条件解析出的人与业务选人接口 `/api/departments/candidates` 列出的人一致。
- **进程内调用 `userScopeServiceToken.resolve`**：服务不检查参照人。代表某个用户调用时，调用方要自己检查参照人，并传入该用户的查看策略；没有传策略的结果不能直接作为受限的人员预览。

相对条件缺少参照人时抛 `USER_SCOPE_SUBJECT_REQUIRED`；引用已删除的部门时抛 `USER_SCOPE_REFERENCE_NOT_FOUND`；`level` 不是正整数时抛 `INVALID_USER_SCOPE_PARAMS`。人员范围结果中不含停用账号；需要停用账号时用查询服务。

**完成的标志**：测试部没有负责人时，`leadersOf` 对测试部返回空数组；研发中心有两位负责人时，研发中心普通成员的 `superiorsOf(..., { levels: 1 })` 返回这两位。

### 嵌入组件与接管页面

**目标与前提**：在自定义的人事工作台里直接放部门与成员页，或深度修改某个页面或接口。

```prompt
人事工作台里直接放部门与成员管理，不用再跳到系统设置。
```

**组件**（`@nocobase/app-plugin-department/client`）：

| 名称 | 主要参数 | 用途 |
| --- | --- | --- |
| `DepartmentSelect` | `value`、`onChange`、`multiple?`、`source?`（默认 `'any'`）、`defaultToPrimary?`、`disabled?`、`placeholder?` | 业务表单选部门 |
| `DepartmentFilterTree` | `value: { departmentIds, includeDescendants }`、`onChange`、`source?`、`variant?: 'sidebar' \| 'bar'` | 列表按部门筛选 |
| `DepartmentPeoplePicker` | `value: string[]`、`onChange`、`disabledUserIds?`（id → 原因）、`multiple?`、`data?: 'business' \| 'management'`（默认 `'business'`） | 按部门选人。默认读 `/api/departments/candidates`，只需 `users.view`；传 `'management'` 时读部门管理数据，需要 `department.read`，显示人数、未分配人员和已停用的人 |
| `DepartmentName` | `id`、`mode?: 'name' \| 'path'` | 按 id 显示部门名称或路径；已删除的部门带「已删除」；同一渲染周期的请求会合并 |
| `useMyDepartments()` | 返回 `{ data, loading }` | 当前用户的部门，主部门在前 |

![部门管理页的「选择人员」弹窗（`data='management'`）：提供 Everyone、Unassigned 和部门树浏览，传入 disabledUserIds 的人显示为灰色并注明原因（此处为 Already in this department），底部汇总已选的人](https://static-docs.nocobase.com/v3/manual/foundation/departments/10-choose-people.png)

![合同表单中默认的业务选人弹窗（`data='business'`）「Choose reviewers」：左侧是不带人数的 Everyone 和部门树，没有 Unassigned；右上是 Select all 20，已勾选 Alex Chen 和 Daniel Kim](https://static-docs.nocobase.com/v3/manual/foundation/departments/20-business-people-picker.png)

**嵌入页面**：`DepartmentMembersPage`、`DepartmentJobTitlesPage` 不需要参数，组件内部检查 `department.read` / `manage`，无权时显示无权状态。

```tsx
import { DepartmentMembersPage, DepartmentJobTitlesPage } from '@nocobase/app-plugin-department/client';

export function HrMembersTab() {
  return <DepartmentMembersPage />;
}

export function HrJobTitlesTab() {
  return <DepartmentJobTitlesPage />;
}
```

**客户端扩展**：`departmentClientExtensionsToken` 提供两个扩展点，均返回移除函数：

- `memberListActions.add({ key, order, render })`：在成员列表右上追加按钮与面板；
- `memberEditorSections.add({ key, order, Section })`：在编辑成员面板追加内容段，`Section` 收到草稿任职和 `onChange(extensionValue)`。

**接管**：需要深改页面或接口时，用 eject 把对应单元复制到应用中：

```bash
pnpm nocobase plugin eject department --list
```

清单列出全部页面和接口单元。接管后原 URL 由应用里的副本响应；副本不会随插件升级，需要自己合并上游修改。插件不提供 UI Library Registry 条目。

**完成的标志**：工作台的两个标签页分别显示完整的部门与成员管理、职位管理；只有 `department.read` 的账号打开时为只读。

### 通过接口导入部门和成员（企业版）

数据导入由企业版插件 `@nocobase/app-plugin-department-pro` 提供，接口在 `/api/departmentPro` 下，启用方法见[组织架构与汇报关系](org-chart-and-reporting.md#适用版本与前置条件)。界面上的导入操作见[组织架构](../../../manual/foundation/organization.md)，导入接口的 operationId 和错误码列在[组织架构与汇报关系的接口与错误处理](org-chart-and-reporting.md#接口与错误处理)中。

**目标与前提**：人事系统每月把新组建的部门和人员同步过来。账号已在用户管理中创建；调用方持有 `department.manage`，可以用只授予这个动作的受限 API Key。

```prompt
人事系统每个月会导出新部门和人员，帮我做个同步：先检查一遍，有问题就把问题列出来，没问题再导入。
```

先校验，再执行。两个接口使用同一个请求体：

```http
POST /api/departmentPro/imports/validate
Content-Type: application/json
x-api-key: <受限 API Key>

{
  "departments": [
    { "row": 3, "path": "R&D Center/Data Platform" },
    { "row": 4, "path": "R&D Center/Data Platform/Data Governance" }
  ],
  "members": [
    { "row": 3, "username": "member0318", "path": "R&D Center/Data Platform", "kind": "secondary", "head": "yes" },
    { "row": 4, "username": "member1207", "name": "Member 1207", "path": "R&D Center/Data Platform/Data Governance", "jobTitle": "Backend Engineer", "kind": "primary", "startedOn": "2026-12-01" }
  ]
}
```

- `row` 是源文件中的行号，用于回报问题。按模板填写时第 1 行是列名、第 2 行是填写说明，数据从第 3 行开始。
- `path` 从一级部门写起，用 `/` 分隔。
- `kind` 为 `primary`（主部门）或 `secondary`（兼任）；`head` 为 `yes`、`no` 或省略（不变）；`startedOn` 为日期。Excel 里的中文列值（「主部门」「是」）要由调用方先映射成这些枚举。
- 一次最多 2,000 个部门、20,000 行成员，超出返回 400 `IMPORT_LIMIT_EXCEEDED`；请求体不超过 10 MB，超出返回 413 `BODY_TOO_LARGE`。

校验接口不写入，返回：

```json
{
  "data": {
    "valid": true,
    "issues": [],
    "warnings": [],
    "issueCountBySheet": { "departments": 0, "members": 0 },
    "skippedCount": 0,
    "summary": {
      "newDepartments": 2, "newJobTitles": [], "joins": 2,
      "primaryChanges": 1, "leaderChanges": 0, "jobTitleChanges": 0, "startChanges": 0, "unchanged": 0
    }
  }
}
```

`summary` 中各项计数的口径以实际返回为准，示例数字只作示意。`warnings` 每项为 `{ sheet, row, code, params }`，列出不阻止导入的提醒，例如自动新增的职位、姓名与账号不一致；具体 `code` 以随包 Skill 为准。

`valid` 为 `true` 时，用同一请求体调用 `POST /api/departmentPro/imports`。成功返回 `{ data: { summary } }`，导入立即生效。

导入中的问题按调用阶段从不同位置读取：

| 阶段 | 问题在哪里 | 怎么处理 |
| --- | --- | --- |
| 校验接口 | 200 响应的 `data.valid` 为 `false`，问题在 `data.issues`；导入后会新出现循环汇报时，也是其中一项，`code` 为 `REPORTING_CYCLE`，链路在 `params` 中 | 按 `sheet`、`row`、`column` 修正源数据后重新校验 |
| 执行接口 | 写锁内重新校验失败时返回 400 `IMPORT_INVALID`，问题在 `metadata.issues`（前 1,000 条，并给出总数），结构与 `data.issues` 相同；不写入任何数据 | 通常是校验之后别人改了数据；按问题修正后从校验接口重新开始 |

导入不会返回普通保存时的 `REPORTING_CYCLE` 错误（`metadata.chain`）；那是编辑成员、部门信息等保存接口的错误，见[接口与错误处理](#接口与错误处理)。

`issues` 每项为 `{ sheet, row, column, value, code, params }`，`code` 包括 `REQUIRED`、`USER_NOT_FOUND`、`USER_NOT_ELIGIBLE`、`PATH_INVALID`、`PATH_DUPLICATED`、`PARENT_NOT_FOUND`、`DEPARTMENT_NOT_FOUND`、`DUPLICATE_ROW`、`KIND_INVALID`、`MULTIPLE_PRIMARY`、`JOB_TITLE_NAME_INVALID`、`JOB_TITLE_DISABLED`、`HEAD_INVALID`、`DATE_INVALID`、`PARENT_ROW_INVALID`、`REPORTING_CYCLE`。界面上的错误表与这些字段一一对应：

![导入面板中的错误表：Sheet、Row、Column、Content、Problem 各列对应校验接口返回的 issues 字段](https://static-docs.nocobase.com/v3/manual/foundation/departments-pro/03-import-errors.png)

**完成的标志**：有问题时校验接口返回 `valid: false` 和问题列表，数据不变；修正后执行导入，部门树出现新部门，`summary` 与校验时一致。

## 重要原理与实现

### 数据模型与用户主部门

| 表 | 要点 |
| --- | --- |
| `departments` | 部门树。`parentId` 为空即一级部门；删除只做标记（`deletedAt`），并记录历史单据去向 `recordsDisposition`（`transfer` / `archive`）和接收部门 `recordsTransferredToId` |
| `departmentJobTitles` | 全局职位库，名称唯一，`enabled` 表示启用 |
| `departmentAssignments` | 任职：`userId`、`departmentId`、`jobTitleId`、`isPrimary`、`isLeader`、`startedAt`、`endedAt`。`endedAt` 为空即进行中，离开部门时保留为已结束 |

规则：

- 同一人在同一部门最多一项进行中任职；有进行中任职的人恰好一项主部门。
- 用户表的 `departmentId` 是此人主部门的 id，没有任职时为空。部门插件在每次写入的同一事务里更新它；用户插件的账号和资料接口不接受这个字段（提交会返回 400 `INVALID_INPUT`）。
- 删除账号时，插件在删除事务内结束此人的全部任职（含负责人身份）并清空主部门。
- 所有写操作在同一把写锁和事务里校验并提交，并发修改同一人时串行执行。

外部系统批量同步用户后，可以按进行中的主部门任职重算全部用户的主部门：

```bash
pnpm nocobase department users sync-primary
```

命令返回改动的人数。它对应接口 `POST /api/departments/users/syncPrimaryDepartments`，需要 `department.manage`。

### 数据范围的计算与失效

插件参照权限插件内置的「我拥有的记录」登记两个记录范围：`department.myDepartment`（本部门）和 `department.myDepartmentAndBelow`（本部门及以下），适用于全部集合（`collections: ['*']`），并要求字段 `departmentId`（`requiredFields: ['departmentId']`）。权限插件按表的实际字段决定是否列出这两项。

每次权限判定时：

1. **复验字段**：集合带数据源前缀、不在主库、表不存在、没有 `departmentId` 或它是关系字段时抛错，权限插件拒绝本次请求（403），同一动作的其他范围也不会放宽结果。
2. **按凭证计算**：只对用户生效。本人会话和关联本人的个人 API Key 按本人计算，Key 自身的动作、记录和数据限制再收窄结果；没有任职的用户结果为空。系统 Key 不从部门范围获得记录：角色只有部门范围时请求被拒（403），不写入任何数据；另有独立授权的记录时，只能访问角色与 Key 共同允许的部分。服务账号按框架规则不能登录，不会形成会话。
3. **求可见部门**：按当时的进行中任职求可见部门集合。多部门取并集；「本部门及以下」加全部活动下级；删除时划归的部门计入接收部门，封存的部门永不计入。
4. **返回结果**：集合为空时返回无匹配（只有部门范围时读到空列表、写不命中，不是错误）；读取失败时抛错，不会退回成全部记录；可见部门超过 20,000 个时拒绝请求（403），不会裁剪。

| 凭证 | 只有部门范围时读合同的结果 |
| --- | --- |
| 本人会话 | 按本人任职计算 |
| 本人的个人 API Key | 同本人，再与 Key 自身限制取交集 |
| 没有任职的用户（会话或个人 API Key） | 200，空列表；其他独立授权的记录照常返回 |
| 系统 Key | 403，不写入任何数据 |

服务端不跨请求缓存范围结果，因此调整部门、成员或负责人后，下一次请求就按新范围计算，多个应用实例同样如此。写入提交后插件发布 `permissions-changed`，已打开的页面刷新客户端权限缓存；写入回滚时不发布。

### 部门上级的计算规则

`superiorsOf` 和人员范围 `department.subjectSuperiors` 按以下规则计算部门上级：

1. 默认从此人的主部门任职算起；`fromAssignmentId` 可以指定从某项兼任算起。
2. 此人在该部门不是负责人：候选部门是该部门；是负责人：候选部门是上级部门。
3. 候选部门有负责人（不含本人）时，这些负责人就是这一级上级；没有时继续往上一级部门找；再往上没有部门就到顶，返回空。
4. 第 N+1 级对第 N 级的每位上级按他的主部门重复以上规则；已出现过的人不再重复。

返回值 `{ levels, fallback }` 中，`levels[i]` 是第 i+1 级的人（可能多人）。`type` 可选 `'department'` 或 `'direct'`：只装社区版时没有直属上级，`type: 'direct'` 按部门上级计算，并返回 `fallback: 'directSourceUnavailable'`。直属上级的规则见[组织架构与汇报关系](org-chart-and-reporting.md#直属上级与部门上级的解析)。

任何改变部门上级的写入（设负责人、改主部门、改上级部门、添加成员、删除部门时调动）如果让上级关系形成环，都会被拒绝，返回 `REPORTING_CYCLE` 和环链。

### 导入的校验与事务（企业版）

- **解析位置**：模板和标好错误的文件都在浏览器里生成，浏览器解析 `.xlsx` 后只把 JSON 提交给服务端，服务端不保存上传文件。
- **部门表**：按段从一级部门往下匹配活动部门；已存在的路径原样复用，不存在的末段新建；上级既不存在也不在部门表中时报 `PARENT_NOT_FOUND`。
- **成员行**：部门必须已存在或由部门表新建，不会从成员行隐式建部门。
- **只新建和补充**：不改名、不移动、不删除部门，不结束任何任职。同一人同一部门已有任职时，职位、开始日期只在填写时更新；负责人 `yes` 设置、`no` 取消、省略不变；主部门改到文件指定的部门，原主部门降为兼任。
- **职位**：不存在的自动创建并启用，以提醒列出；已停用的报 `JOB_TITLE_DISABLED`。
- **整体判断**：全部行通过后，把改动应用到草稿，与导入前对比；只有本次新出现的问题（循环汇报、主部门规则）阻止导入，数据中原有的问题不阻止。
- **写入**：单事务批量写入，任一步失败整体回滚。主部门字段同步更新，权限刷新在提交后发布。

### 接口与错误处理

社区版接口都在 `/api/departments` 下，`R` = `department.read`，`M` = `department.manage`，`登录` = 只要求已登录：

| 方法 | 路径 | operationId | 权限 | 用途 |
| --- | --- | --- | --- | --- |
| GET | `/api/departments/tree` | `departmentGetTree` | R | 部门树、含下级去重人数、负责人、三段计数 |
| GET | `/api/departments/search` | `departmentSearchDirectory` | R | 搜索部门与人员 |
| GET | `/api/departments/members` | `departmentListMembers` | R | 成员列表（按人分页，含任职行） |
| GET | `/api/departments/users/{userId}` | `departmentGetMember` | R | 某人的进行中任职 |
| GET | `/api/departments/people` | `departmentListPeople` | R | 部门管理页的选人候选，含已停用的人 |
| GET | `/api/departments/{departmentId}` | `departmentGetDepartment` | R | 部门信息 |
| GET | `/api/departments/job-titles` | `departmentListJobTitles` | R | 职位列表 |
| GET | `/api/departments/me` | `departmentGetMyDepartments` | 登录 | 当前用户的部门 |
| GET | `/api/departments/options` | `departmentListDepartmentOptions` | 登录 | 业务部门来源下的可选部门 |
| GET | `/api/departments/names` | `departmentListDepartmentNames` | 登录 | 按 id 取名称与路径 |
| GET | `/api/departments/candidates` | `departmentListPeopleCandidates` | 登录 + `users.view` | 业务表单的选人候选 |
| POST | `/api/departments` | `departmentCreateDepartment` | M | 添加部门 |
| PATCH | `/api/departments/{departmentId}` | `departmentUpdateDepartment` | M | 改名称、上级、负责人 |
| POST | `/api/departments/{departmentId}/remove` | `departmentRemoveDepartment` | M | 删除部门 |
| POST | `/api/departments/{departmentId}/addMembers` | `departmentAddMembers` | M | 批量添加成员 |
| POST | `/api/departments/users/{userId}/replaceAssignments` | `departmentReplaceAssignments` | M | 整体替换某人的任职 |
| POST | `/api/departments/job-titles` | `departmentCreateJobTitle` | M | 新增职位 |
| PATCH | `/api/departments/job-titles/{jobTitleId}` | `departmentUpdateJobTitle` | M | 改名、启停 |
| DELETE | `/api/departments/job-titles/{jobTitleId}` | `departmentDeleteJobTitle` | M | 删除未用过的职位 |
| POST | `/api/departments/users/syncPrimaryDepartments` | `departmentSyncPrimaryDepartments` | M | 按主部门重算全部用户 |

通用约定：

- 列表返回 `{ data, meta: { total, page, pageSize } }`；创建返回 201，删除返回 204；ID 为字符串，时间为 RFC 3339。
- 接口接受会话和 `x-api-key`。先认证、再检查权限、最后校验输入：无权的请求即使输入非法，也返回 403 而不是 400。
- 声明了命令行的接口可以用 `department …` 命令调用。
- Run 凭证只能调用读取接口，结果取 Agent 被授予的动作与发起者本人实际权限的交集，任一方缺少 `department.read` 时被拒（403）。用 Run 凭证调用写接口或登录型接口时返回 403 `CREDENTIAL_NOT_ACCEPTED`，不写入任何数据。
- 系统 Key 通过 HTTP 签发时不能选择「本部门」「本部门及以下」数据范围，签发请求会被拒绝；系统 Key 请求时的结果见[数据范围的计算与失效](#数据范围的计算与失效)。

**只需登录的接口示例**：业务表单取当前用户的部门，只含本人的任职属性。

```http
GET /api/departments/me
```

```json
{
  "data": [
    { "id": "d_platform", "name": "Platform Engineering", "path": "R&D Center/Platform Engineering", "isPrimary": true, "isLeader": false, "jobTitleName": "Backend Engineer" },
    { "id": "d_qa", "name": "Quality Assurance", "path": "R&D Center/Quality Assurance", "isPrimary": false, "isLeader": false, "jobTitleName": "QA Engineer" }
  ]
}
```

**管理读接口示例**：取某人的任职，需要 `department.read`。

```http
GET /api/departments/users/u_1024
```

```json
{
  "data": {
    "user": { "id": "u_1024", "name": "Member 1024", "username": "member1024", "disabled": false },
    "assignments": [
      { "departmentId": "d_platform", "jobTitleId": "jt_backend", "isPrimary": true, "isLeader": false },
      { "departmentId": "d_qa", "jobTitleId": "jt_tester", "isPrimary": false, "isLeader": false }
    ],
    "extensions": {}
  }
}
```

**写接口示例**：删除人力资源部，成员默认调往职能中心，其中一人离开组织，历史单据划归职能中心。

```http
POST /api/departments/d_hr/remove
Content-Type: application/json

{
  "members": {
    "default": { "departmentId": "d_admin_center" },
    "groups": [{ "to": "leave", "assignmentIds": ["a_hr_0007"] }],
    "expected": { "count": 3, "version": "<打开面板时部门信息返回的 membersVersion>" }
  },
  "records": { "mode": "transfer", "departmentId": "d_admin_center" }
}
```

成功返回 204。`expected` 取自 `GET /api/departments/{departmentId}` 的 `memberCount` 和 `membersVersion`；提交时成员已经变化，返回 409 `MEMBERS_CHANGED`，数据不变，重新读取后再提交。

常见错误：

| 状态 | reason | 何时出现 | 怎么处理 |
| --- | --- | --- | --- |
| 400 | `INVALID_INPUT` | 输入校验失败、未知字段 | 按 `message` 修正请求 |
| 401 | — | 未登录，或凭证无效、已过期 | 重新登录或换用有效凭证 |
| 403 | `CREDENTIAL_NOT_ACCEPTED` | 用 Run 凭证调用写接口或登录型接口 | 改用本人会话或个人 API Key |
| 403 | `AUTHORIZATION_DENIED` | 缺少 `department.read` / `manage`；`error.status` 为 `PERMISSION_DENIED` | 给角色授予相应权限 |
| 404 | `NOT_FOUND` | URL 中的部门、职位或人不存在或已删除 | 刷新数据 |
| 400 | `REFERENCED_RESOURCE_NOT_FOUND` | 请求体引用的部门、职位或人不存在 | 检查 id |
| 409 | `DEPARTMENT_NAME_TAKEN` / `JOB_TITLE_NAME_TAKEN` | 同一上级下部门重名 / 职位重名 | 换名称 |
| 400 | `DEPARTMENT_NAME_INVALID` | 部门名称含 `/` | 去掉 `/` |
| 400 | `DEPARTMENT_HAS_CHILDREN` | 删除有下级的部门 | 先移走或删除下级 |
| 400 | `DEPARTMENT_PARENT_INVALID` | 上级设为本部门或下级 | 换上级 |
| 400 | `ASSIGNMENT_DUPLICATED` | 同一人同一部门两项任职 | 去掉重复 |
| 400 | `PRIMARY_DEPARTMENT_REQUIRED` | 有任职但主部门不是恰好一个 | 指定一个主部门 |
| 400 | `JOB_TITLE_DISABLED` / `JOB_TITLE_IN_USE` | 新任职选了停用职位 / 删除用过的职位 | 换职位 / 改为停用 |
| 400 | `USER_NOT_ELIGIBLE` | 系统用户或已删除账号 | 只选用户 |
| 400 | `MEMBER_DISPOSITION_REQUIRED` | 删除部门时有成员没有去向，`metadata.count` 为人数 | 设置默认去向或补齐分组 |
| 400 | `REPORTING_CYCLE` | 写入会形成循环汇报，`code` 为 `FAILED_PRECONDITION`，`metadata.chain` 为环链 | 按链路调整 |
| 400 | `DEPARTMENT_NOT_SELECTABLE` | 提交的部门不在业务来源范围内 | 只提交可选部门 |
| 409 | `MEMBERS_CHANGED` | 删除部门时成员已变化 | 重新读取后再提交 |
| 409 | `LOCK_TIMEOUT` | 其他人正在修改部门，等待写锁超时 | 稍后重试 |
| 413 | `BODY_TOO_LARGE` | 请求体过大 | 缩小请求 |

## AI 开发的约束与验证

### 应读取的 Skill 与契约

让 Agent 接入部门插件前先读随包 Skill `nocobase-app-plugin-department`，按要做的事读它的 `references/`：

| 文件 | 内容 |
| --- | --- |
| `business-department-field.md` | 业务表的 `departmentId` 字段与索引迁移 |
| `backfill.md` | 四种数据库的回填 SQL、迁移写法与核对语句 |
| `create-records.md` | 新建记录默认主部门与 `assertSelectable` |
| `authorize-by-department.md` | 角色中的部门范围与字段失效 |
| `filter-lists.md` | `DepartmentFilterTree` 与 `departmentFilter` |
| `primary-department.md` | 用户主部门字段与 `sync-primary` |
| `pages-and-menu.md` | 路由、菜单、嵌入与接管 |
| `approval-queries.md` | 查询 Token 与人员范围的调用契约 |

人员范围 key、服务 Token 名、路由 id 和 operationId 是稳定契约。升级插件后让 Agent 重新读取 Skill，核对用到的契约是否变化。

### 必须保留的边界

- 查询服务只在服务端调用，不要包成接口把成员、负责人或上级链直接返回给浏览器。
- 写接口必须用 `assertSelectable` 校验提交的部门，不能只靠前端下拉限制。
- 业务表字段名固定为 `departmentId`，不要另起字段名或做映射。
- 列表筛选与数据范围同时生效，不能用部门筛选结果绕过角色的记录范围或人员可见范围。
- 不修改权限、用户或审批插件；需要的能力通过上面的公开契约获得。

### 验证方法

```prompt
帮我检查一下合同的按部门权限：只在测试部的人是不是只能看到和选择测试部的合同，没有部门的人是不是什么都看不到。
```

与改动相称地检查以下结果，测试的组织方式见[测试与验收](../../developing-apps/testing-and-acceptance.md)：

- 同一用户，`departmentFilter({ userId, scope: 'mineAndBelow' })` 筛出的合同与角色选「本部门及以下」时的结果一致。
- 绕过界面提交不在来源范围内的部门，返回 400 `DEPARTMENT_NOT_SELECTABLE`，没有写入。
- 没有任职的用户在只有部门范围时读到空列表，不是错误。
- 删除或改坏合同表的 `departmentId` 后，带部门范围的读和写都返回 403。
- 人员范围按参照人解析的结果正确。不给参照人时：经 `POST /api/users/scopes/resolve` 按当前登录人解析；进程内调用 `userScopeServiceToken.resolve` 的相对条件抛 `USER_SCOPE_SUBJECT_REQUIRED`。
- 没有 `department.read` 的业务用户能在表单里选部门、看到部门名称，`/api/departments/me` 只返回他本人的任职；直接调用部门树、成员、部门详情接口返回 403。
- 只有 `users.view`、没有 `department.read` 的业务用户能在表单里用 `DepartmentPeoplePicker` 选人，列表里只有他能看到的启用用户，停用和看不到的人搜不到；他仍然打不开部门管理页。

这些是接入后的验收要求。让 Agent 报告实际改动、执行过的检查和未验证项；通用流程见[持续开发应用](../../../getting-started/develop-your-first-app.md#调整功能并继续迭代)。
