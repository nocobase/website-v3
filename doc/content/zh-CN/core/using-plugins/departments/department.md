---
title: 部门
description: 接入社区版部门插件：配置页面路由与权限、为业务表启用 departmentId 数据范围与历史数据回填、按部门筛选和查询人员与上级，以及嵌入组件与接管页面。
---

## 提供的能力

### 适用版本与前置条件

- **适用版本与包名**：NocoBase 3 社区版及以上，包名为 `@nocobase/app-plugin-department`。该插件默认不预装，需要在应用中安装并注册后执行数据库迁移。
- **已有插件依赖**：依赖应用默认模板自带的用户（`@nocobase/app-plugin-users`）、身份认证（`@nocobase/app-plugin-authentication`）、权限管理（`@nocobase/app-plugin-authorization`）与并发（`@nocobase/app-plugin-concurrency`）插件，无需对这些插件或审批插件做额外改造。
- **数据库兼容**：支持应用模板所支持的数据库；若使用 SQL Server，需要 SQL Server 2016 及以上且兼容级别 ≥ 130（部门数据范围的 `$in` 查询依赖 `OPENJSON`）。
- **旧插件互斥**：不能与旧版组织插件（`@nocobase/app-plugin-organization`、`@nocobase/app-plugin-organization-pro`）同时启用，否则会触发互斥冲突。
- **扩展版本**：如需 Excel 导入、直属上级、组织架构图和汇报关系图，可在社区版之上追加启用[部门（企业版）](department-pro.md)。

### 插件提供什么，应用需要做什么

| 能力 | 插件提供什么 | 应用如何使用 |
| --- | --- | --- |
| 管理页面 | 内置「部门与成员」「职位管理」两页，默认挂在系统设置下 | 通过客户端插件选项 `routes` 决定挂在系统设置、应用菜单或两处，也可直接嵌入或接管（eject） |
| 数据范围 | 向权限插件登记 `department.myDepartment`（本部门）与 `department.myDepartmentAndBelow`（本部门及以下） | 为需要按部门隔离的**主数据源**业务表添加固定标量字段 `departmentId`，无需维护业务表清单，随后在角色中勾选范围 |
| 服务端 Token | 导出 `departmentQueryServiceToken`、`departmentScopeServiceToken`、`departmentSourcesToken`、`departmentExtensionsToken` | 在服务端业务路由或插件中按需注入，完成筛选、部门来源校验、人员与上级查询或扩展接入 |
| 人员范围类型 | 向用户插件人员范围服务注册 `department.members`、`department.leaders`、`department.subjectLeaders`、`department.subjectSuperiors` 四类条件 | 审批、通知等使用方直接通过现有人员范围接口解析，无需额外接入部门查询接口 |
| 客户端组件与页面 | 导出 `DepartmentSelect`、`DepartmentFilterTree`、`DepartmentPeoplePicker`、`DepartmentName`、`useMyDepartments` 五项，以及 `DepartmentMembersPage`、`DepartmentPositionsPage` 两个可嵌入页面和 `departmentClientExtensionsToken` | 在业务表单、列表或自定义页面中直接引入；不提供 UI Library Registry 复制条目，深改通过 `eject` 接管 |
| CLI 与开发 Skill | 开放接口自动派生 `department …` CLI 命令；随包分发 `nocobase-app-plugin-department` Skill | 运维通过 CLI 执行命令，开发 Agent 读取随包 Skill 编写接入代码 |

### 页面、路由与权限

社区版注册的默认路由如下（路由 id 前缀均为 `@nocobase/app-plugin-department:`）：

| 页面 | 路由名（系统设置 / 菜单副本） | 默认路径 | 权限要求 |
| --- | --- | --- | --- |
| 部门（设置分组） | `department` | `/settings/department` | `pageAccess('settings.department')` |
| 部门与成员 | `members` / `menuMembers` | `/settings/department/members` | `pageAccess('settings.department')` + `department.read`（写操作需 `manage`） |
| 职位管理 | `positions` / `menuPositions` | `/settings/department/positions` | `pageAccess('settings.department')` + `department.read`（写操作需 `manage`） |

权限资源定义：

- **页面权限**：`pageAccess('settings.department')`。
- **操作权限**：资源 `department`（`surface: 'settings'`）定义两个动作：`read`（查看）与 `manage`（高风险 `risk: 'high'`，增删改）。无 `manage` 权限时，管理页隐藏写操作按钮并将「编辑」切换为只读「查看」。

为支持普通业务用户在表单里选择部门、在列表里查看记录所属部门名称，以下三个接口仅要求**已登录**（不要求 `department.read`，但也不返回任何他人的成员或负责人信息）：

| 接口 | 返回内容 | 明确不返回 |
| --- | --- | --- |
| `GET /api/departments/me` | 当前登录用户本人的进行中任职：`id`、`name`、`path`、`isPrimary`、`isLeader`、`positionName`，主部门排在最前；非真人返回空数组；不接受 `userId` 参数 | 他人任职、成员名单、负责人信息 |
| `GET /api/departments/options` | 按指定业务部门来源计算的可选部门及其祖先：`id`、`name`、`parentId`、`path`、`selectable` | 成员、负责人 |
| `GET /api/departments/names` | 按逗号分隔的 `ids`（单次最多 200 个）返回部门名称、路径与 `deleted` 标记 | 成员、负责人 |

部门树（`GET /api/departments/tree`）、成员列表（`GET /api/departments/members`）、部门详情（`GET /api/departments/{departmentId}`）等所有管理读接口仍要求 `department.read`，无权返回 `403 PERMISSION_DENIED`。

## 使用场景与示例

### 启用插件并放置页面

**目标与前提**：在现有应用中启用社区版部门插件，并将「部门与成员」挂到应用主菜单的「人事」下，同时在系统设置中保留「职位管理」。通用插件安装与注册步骤参阅[管理插件](../../developing-apps/manage-plugins.md)。

```prompt
帮我在这个应用里启用部门功能。把「部门与成员」页面放到左侧主菜单的「人事」下面，方便业务管理员日常操作；「职位管理」留在系统设置里就行。
```

客户端注册插件时通过 `routes` 选项按页面分配入口。菜单路径不能使用保留前缀 `/`、`/settings`、`/me`、`/api` 或 `/assets`：

```ts title="client/plugins.ts"
import { department } from '@nocobase/app-plugin-department/client';

export default [
  // 其他已有插件...
  department({
    routes: {
      settings: { pages: ['positions'] },
      menu: {
        path: '/hr',
        pages: ['members'],
      },
    },
  }),
];
```

`routes.settings` 默认值为 `true`（同时挂载 `members` 与 `positions`）。菜单副本使用独立路由名（`menuMembers`、`menuPositions`），与系统设置共享同一 `pageAccess('settings.department')` 和操作权限，路由 id 保持稳定。

**完成的标志**：在「人事」菜单下可以打开「部门与成员」，系统设置下保留「职位管理」；无 `settings.department` 权限的账号看不到对应菜单项，直接访问地址会被拦截。

### 让业务表支持按部门授权

**目标与前提**：让主数据源中的 **合同** 业务表（`contracts`）在角色权限配置中出现「本部门」和「本部门及以下」两个数据范围选项。

```prompt
我想给合同表加上按部门控制可见范围的能力，这样销售或业务角色可以配置为只能看本部门、或者本部门及下级部门的合同。
```

部门插件不要求维护业务表清单，也不支持自定义字段名——只需为主数据源的业务表添加固定名称 `departmentId`、类型为 `string(64)` 的标量字段并建立索引：

```ts title="database/migrations/202612180001_add_contracts_department_id.ts"
import { defineMigration } from '@nocobase/db';

export default defineMigration({
  name: '202612180001_add_contracts_department_id',
  async up(builder) {
    await builder.addField('contracts', {
      name: 'departmentId',
      type: 'string',
      length: 64,
      nullable: true,
    });
    await builder.addIndex('contracts', ['departmentId'], {
      name: 'idx_contracts_department_id',
    });
  },
  async down(builder) {
    await builder.removeIndex('contracts', 'idx_contracts_department_id');
    await builder.removeField('contracts', 'departmentId');
  },
});
```

该表注册为权限插件的授权资源（且资源注册方未将其可选范围列表限定排除部门范围）后，在角色配置中会自动出现 **本部门** 与 **本部门及以下**。

> [!WARNING] 删除或变更 `departmentId` 字段前先调整角色
> 若业务表已配置部门数据范围，后续删除了 `departmentId` 或将其改为关系字段，带有部门范围的读写请求会被服务端以 403 拒绝（不会放宽为全部记录）。变更字段前请先在角色中移除该表的部门数据范围。

**完成的标志**：执行迁移后，在角色权限中打开 `contracts` 的数据范围选项可以看到「本部门」和「本部门及以下」，未添加 `departmentId` 字段的业务表不会出现这两项。

### 回填历史数据

**目标与前提**：针对应用**自有的历史业务记录**（以 `contracts` 为例，不涉及旧版组织插件数据迁移），在管理员先搭建好部门树并把成员加入部门之后，按「负责人主部门优先、无负责人时按创建人主部门」补齐既有合同的 `departmentId`。

```prompt
我们之前已经录入了一批合同，现在部门和成员都建好了。请帮我写一个迁移，把历史合同按负责人的主部门补上所属部门，没有负责人的就按创建人的主部门补，并给我核对还剩多少条空记录的语句。
```

`departmentId` 仍为空的历史记录不会被部门数据范围命中，只有记录负责人（按「我拥有的记录」）和拥有全部记录权限的人可以看到。以下提供四种常见数据库的回填 SQL（可封装在数据迁移中执行）：

```sql title="PostgreSQL"
UPDATE contracts c
SET "departmentId" = COALESCE(
  (SELECT u."departmentId" FROM "user" u WHERE u.id = c."ownerId"),
  (SELECT u."departmentId" FROM "user" u WHERE u.id = c."createdById")
)
WHERE c."departmentId" IS NULL;
```

```sql title="MySQL"
UPDATE contracts c
LEFT JOIN `user` owner_u ON owner_u.id = c.ownerId
LEFT JOIN `user` creator_u ON creator_u.id = c.createdById
SET c.departmentId = COALESCE(owner_u.departmentId, creator_u.departmentId)
WHERE c.departmentId IS NULL;
```

```sql title="SQLite"
UPDATE contracts
SET departmentId = COALESCE(
  (SELECT u.departmentId FROM "user" u WHERE u.id = contracts.ownerId),
  (SELECT u.departmentId FROM "user" u WHERE u.id = contracts.createdById)
)
WHERE departmentId IS NULL;
```

```sql title="SQL Server"
UPDATE c
SET c.departmentId = COALESCE(owner_u.departmentId, creator_u.departmentId)
FROM contracts c
LEFT JOIN [user] owner_u ON owner_u.id = c.ownerId
LEFT JOIN [user] creator_u ON creator_u.id = c.createdById
WHERE c.departmentId IS NULL;
```

在迁移文件中调用示例（以当前应用主连接执行）：

```ts title="database/migrations/202612180002_backfill_contracts_department_id.ts"
import { defineMigration } from '@nocobase/db';

export default defineMigration({
  name: '202612180002_backfill_contracts_department_id',
  async up(builder) {
    // 按当前应用所用数据库方言执行对应的回填语句
    await builder.raw(`
      UPDATE contracts
      SET "departmentId" = COALESCE(
        (SELECT u."departmentId" FROM "user" u WHERE u.id = contracts."ownerId"),
        (SELECT u."departmentId" FROM "user" u WHERE u.id = contracts."createdById")
      )
      WHERE "departmentId" IS NULL
    `);
  },
  async down() {
    // 历史回填不自动清空已生效的业务归属
  },
});
```

回填前后可执行以下核对 SQL，确认待回填数量与仍为空的记录（通常是负责人和创建人均未分配部门的记录）：

```sql title="回填前后核对 SQL"
SELECT
  COUNT(*) AS total_contracts,
  SUM(CASE WHEN departmentId IS NULL THEN 1 ELSE 0 END) AS missing_department
FROM contracts;
```

**完成的标志**：核对 SQL 显示已有负责人的历史合同全部填上对应主部门，仍为空的记录仅限于负责人与创建人均未加入部门的条目。

### 新建记录时写入部门

**目标与前提**：新建合同时，表单默认选中创建人的主部门；如果需要允许成员在自己任职的部门间切换，服务端必须校验提交的 `departmentId` 确实在允许范围内，绝不直接信任浏览器传入的值。

```prompt
新建合同时默认填当前成员的主部门，同时允许他在自己任职的部门里切换选择。如果有人绕过页面提交其他部门，后台要直接拒绝。
```

部门插件内置了 `any`（全部活动部门）、`mine`（当前用户进行中任职部门）和 `mineAndBelow`（任职部门及下级）三个业务部门来源，也支持通过 `departmentSourcesToken.register` 注册自定义业务来源：

```ts title="server/providers/contracts-department.ts"
import { departmentSourcesToken, departmentQueryServiceToken } from '@nocobase/app-plugin-department/server/tokens';

// 1. 可选：在 boot 中注册自定义业务部门来源（或直接使用内置 'mine' / 'mineAndBelow' / 'any'）
const sources = container.resolve(departmentSourcesToken);
sources.register({
  key: 'contracts.create',
  async resolve(userId, ctx) {
    // 例如仅允许选本人进行中任职的部门
    const queries = container.resolve(departmentQueryServiceToken);
    const depts = await queries.departmentsOf([userId], { connection: ctx.connection });
    return (depts[userId] ?? []).map((d) => d.id);
  },
});
```

在新建合同的写接口中，未传 `departmentId` 时自动取创建人主部门，传入时调用 `assertSelectable` 校验（越界抛出 `400 DEPARTMENT_NOT_SELECTABLE`）：

```ts title="server/routes/contracts/create-contract.ts"
const queries = container.resolve(departmentQueryServiceToken);
const sources = container.resolve(departmentSourcesToken);

let departmentId = body.departmentId ?? null;
if (!departmentId) {
  const mine = (await queries.departmentsOf([actor.id], { connection }))[actor.id] ?? [];
  departmentId = mine.find((d) => d.isPrimary)?.id ?? null;
} else {
  await sources.assertSelectable('contracts.create', actor.id, [departmentId], connection);
}
```

前端合同表单配合 `DepartmentSelect` 使用同一 `source` 并开启 `defaultToPrimary`：

```tsx title="client/pages/contracts/contract-form.tsx"
import { DepartmentSelect } from '@nocobase/app-plugin-department/client';

<DepartmentSelect
  source="contracts.create"
  defaultToPrimary
  value={departmentId}
  onChange={setDepartmentId}
/>
```

**完成的标志**：表单默认带出当前成员的主部门，下拉弹窗中不在来源范围内的部门灰显并标注「不在可选范围内」；绕过前端提交越界部门 ID 时接口返回 `400 DEPARTMENT_NOT_SELECTABLE` 且记录未写入。

### 在列表中按部门筛选

**目标与前提**：在合同列表左侧或筛选栏按部门（及是否含下级部门）筛选记录，并且确保筛选结果与角色的数据范围规则完全一致。

```prompt
在合同列表左侧加一个部门筛选树，支持勾选「含下级部门」，选完部门后按部门过滤合同，但不能越过当前角色本身能看的数据范围。
```

前端引入 `DepartmentFilterTree`，将 `{ departmentIds, includeDescendants }` 作为查询参数传给合同列表接口：

```tsx title="client/pages/contracts/contracts-page.tsx"
import { DepartmentFilterTree } from '@nocobase/app-plugin-department/client';

const [deptFilter, setDeptFilter] = useState({
  departmentIds: [] as string[],
  includeDescendants: true,
});

<DepartmentFilterTree
  variant="sidebar"
  source="mineAndBelow"
  value={deptFilter}
  onChange={setDeptFilter}
/>
```

服务端列表接口调用 `departmentScopeServiceToken.departmentFilter` 生成与记录访问同源的过滤条件，再与当前请求的权限策略（`withPolicy(policy)`）共同生效：

```ts title="server/routes/contracts/list-contracts.ts"
import { departmentScopeServiceToken } from '@nocobase/app-plugin-department/server/tokens';

const scopeService = container.resolve(departmentScopeServiceToken);
const filterNode = await scopeService.departmentFilter({
  userId: actor.id,
  scope: 'departments',
  departmentIds: query.departmentIds,
  includeDescendants: query.includeDescendants ?? true,
});

// 非真人或无匹配部门返回 false，直接返回空列表
if (filterNode === false) {
  return { data: [], meta: { total: 0, page, pageSize } };
}
// 将 filterNode 叠加到业务查询条件，并与角色的 withPolicy(policy) 同时生效
```

当需要按本人范围直接生成过滤条件时，可传 `scope: 'mine'` 或 `scope: 'mineAndBelow'`，返回结果与角色勾选「本部门」「本部门及以下」完全一致；若读取部门数据失败会直接抛错，绝不放宽条件。

**完成的标志**：勾选不同部门与「含下级部门」开关时列表正确收敛；对同一用户调用 `departmentFilter({ userId, scope: 'mineAndBelow' })` 得到的合同集合与角色「本部门及以下」一致。

### 按部门查询人员与上级

**目标与前提**：在服务端业务逻辑（如审批流转、通知抄送或任务分派）中批量查询部门成员、负责人、用户所在部门和第 N 级上级，或通过用户插件的通用人员范围按部门选人。

```prompt
合同提交审批时，后台需要能查出发起人所在主部门的负责人，以及向上第 2 级部门上级；另外通用选人里也要能直接按「部门成员」「部门负责人」或「发起人上级」配置人员范围。
```

**服务端目录查询 Token**

注入 `departmentQueryServiceToken`（`@nocobase/app-plugin-department/server/tokens`），所有方法均为只读、支持批量并可传入调用方事务 `connection`，**仅供服务端进程内调用，不对浏览器开放**：

| 方法 | 签名要点 | 返回与规则 |
| --- | --- | --- |
| `membersOf` | `(departmentIds, { includeDescendants?, connection? })` | `Promise<DepartmentPerson[]>`；去重，停用账号标 `disabled: true`，已删除账号不返回 |
| `leadersOf` | `(departmentIds, { connection? })` | `Promise<Record<string, DepartmentPerson[]>>`；只查指定部门本身，不向上找 |
| `departmentsOf` | `(userIds, { connection? })` | `Promise<Record<string, UserDepartment[]>>`；主部门在前，含 `isLeader`、`position`、`ancestorIds` |
| `superiorsOf` | `(userIds, { levels, type?, fromAssignmentId?, connection? })` | `Promise<Record<string, { levels: DepartmentPerson[][]; fallback }>>`；遇环安全停止 |
| `departmentsById` | `(ids, { connection? })` | 按 ID 批量获取部门信息 |

其中 `DepartmentPerson = { id, name, username, disabled: boolean }`。查询示例：

```ts title="server/services/contract-routing.ts"
import { departmentQueryServiceToken } from '@nocobase/app-plugin-department/server/tokens';

const queries = container.resolve(departmentQueryServiceToken);

// 查某批部门含下级的全部成员（在调用方事务内读取）
const members = await queries.membersOf([deptId], {
  includeDescendants: true,
  connection,
});

// 查发起人向上 2 级部门上级
const supMap = await queries.superiorsOf([initiatorId], {
  levels: 2,
  type: 'department',
  connection,
});
const level1 = supMap[initiatorId]?.levels[0] ?? [];
const level2 = supMap[initiatorId]?.levels[1] ?? [];
```

**通用人员范围（四类条件）**

社区版向用户插件的 `userScopeServiceToken` 与客户端 `userScopeTypesToken` 注册了四类稳定 key 的人员范围：

| key | 参数 | 解析规则 |
| --- | --- | --- |
| `department.members` | `{ departmentIds: string[]; includeDescendants?: boolean }` | 指定部门（可选含下级）成员，按人去重 |
| `department.leaders` | `{ departmentIds: string[] }` | 指定部门全部负责人；无负责人返回空，不向上找；引用已删除部门抛 `USER_SCOPE_REFERENCE_NOT_FOUND` |
| `department.subjectLeaders` | `{}`（需 `subjectId`） | 参照人主部门的负责人（不套用「本人是负责人则向上找」规则）；无主部门为空 |
| `department.subjectSuperiors` | `{ level: number; type?: 'department' \| 'direct' }`（需 `subjectId`） | 参照人第 N 层的全部上级（`level` 为正整数，不展平前 N 层，默认 `type: 'department'`）；越顶为空 |

调用契约差异：

- **HTTP 调用 `POST /api/users/scopes/resolve`**：沿用用户插件现有权限（要求 `users.view`，不需要额外的部门查看或管理权限），未传参照人时默认本人，隐藏或不存在的参照人返回 404，可见但无编辑权限的他人返回 403，返回结果自动按调用者的查看策略过滤并剔除停用账号。
- **服务端进程内调用 `userScopeServiceToken.resolve`**：`policy` 参数可省略且服务不自动校验参照人。代表某个具体用户做预览时，调用方必须自行校验参照人并传入该用户的查看策略，不能把未传策略的结果直接展示给受限用户。相对条件缺少 `subjectId` 时抛 `USER_SCOPE_SUBJECT_REQUIRED`，引用已删除部门抛 `USER_SCOPE_REFERENCE_NOT_FOUND`。

**完成的标志**：服务端能在事务内正确查到成员、负责人和第 N 级上级；通过人员范围解析四种条件时，已删除部门报 `USER_SCOPE_REFERENCE_NOT_FOUND`，缺参照人报 `USER_SCOPE_SUBJECT_REQUIRED`，普通选人用户无需部门权限即可按其可见范围选人。

### 嵌入组件与接管页面

**目标与前提**：在自定义业务页面中复用部门组件或嵌入完整管理页面主体，或在需要深度定制页面与接口时接管插件源码。

```prompt
我想在自己开发的合同管理页面里复用部门选择器和部门名称显示组件，另外把「部门与成员」管理视图直接嵌进我自己的工作台页签里。
```

`@nocobase/app-plugin-department/client` 公开导出的五个组件与 Hook：

| 名称 | Props / 返回值 | 用途 |
| --- | --- | --- |
| `DepartmentSelect` | `{ value?: string \| string[]; onChange; multiple?: boolean; source?: string; defaultToPrimary?: boolean; disabled?; placeholder? }` | 业务表单单选/多选部门，弹窗交互与管理页选择部门一致 |
| `DepartmentFilterTree` | `{ value: { departmentIds: string[]; includeDescendants: boolean }; onChange; source?: string; variant?: 'sidebar' \| 'bar' }` | 列表侧边栏或筛选栏部门树（手机端统一呈现为 `bar`） |
| `DepartmentPeoplePicker` | `{ value: string[]; onChange; disabledUserIds?: Record<string, string>; multiple?: boolean }` | 按全部/未分配/部门树选人弹窗 |
| `DepartmentName` | `{ id: string; mode?: 'name' \| 'path' }` | 按 ID 显示部门名称或完整路径（同渲染周期自动合并批量请求，已删除标「已删除」） |
| `useMyDepartments` | `() => { data: Array<{ id; name; path; isPrimary; isLeader; positionName? }>; loading }` | 获取当前登录用户任职部门，主部门在前 |

`DepartmentSelect` 弹出的部门选择框与 `DepartmentPeoplePicker` 选人框界面如下：

![原型示意：DepartmentSelect 打开的选择部门弹窗，支持搜索与层级展示，不可选部门灰显并注明原因](/assets/core/departments/01-department-select.png)

![原型示意：DepartmentPeoplePicker 选人弹窗，左侧按全部人员、未分配人员与部门树筛选，右侧支持搜索、勾选与不可选灰显](/assets/manual/foundation/departments/10-choose-people.png)

在自定义页面中直接嵌入页面主体（组件内部自带 `department.read` / `manage` 权限检查与无权态）：

```tsx title="client/pages/hr-workspace.tsx"
import {
  DepartmentMembersPage,
  DepartmentPositionsPage,
} from '@nocobase/app-plugin-department/client';

export function HrWorkspacePage() {
  return (
    <div>
      <DepartmentMembersPage />
      {/* 或放在独立页签中渲染 <DepartmentPositionsPage /> */}
    </div>
  );
}
```

客户端扩展点 `departmentClientExtensionsToken` 提供两个注册口（均返回移除函数），供企业版或其他插件追加内容：

- `memberListActions.add({ key, order, render, Panel })`：在成员列表右上角追加按钮与对应的 `RouteDrawer` 子路由面板。
- `memberEditorSections.add({ key, order, Section })`：在编辑成员面板的「部门」区下方追加扩展区块（接收草稿任职与 `onChange`）。

如需深度定制内置页面或服务端路由，可先列出可接管（eject）单元再复制到应用目录：

```bash
pnpm nocobase plugin eject department --list
```

接管后的本地副本不再随插件升级自动更新，升级插件版本后需自行合并上游改动。本插件不提供 UI Library Registry 复制条目。

**完成的标志**：业务页面可正常渲染五个组件和嵌入页面主体；运行 `eject --list` 能看到页面与接口清单，接管某单元后原 URL 由应用本地副本响应。

## 重要原理与实现

### 数据模型与用户主部门

社区版在应用默认连接上创建三张核心业务表（另有一张内部派生表维护数据范围可见关系）：

| 表（Collection） | 关键字段与业务规则 |
| --- | --- |
| `departments` | `id`（string(64)，永不复用）、`name`（1–100 字，不含 `/`，同上级下活动部门不重名）、`parentId`、`sort`；删除仅做软删标记（`deletedAt`、`deletedById`），并记录 `recordsDisposition`（`transfer` / `archive`）与 `recordsTransferredToId` |
| `departmentPositions` | `id`、`name`（全局唯一，≤ 50 字）、`enabled`；被任何进行中或已结束任职引用过的职位不可物理删除，未用过的才可删除 |
| `departmentAssignments` | `id`、`userId`、`departmentId`、`positionId`、`isPrimary`、`isLeader`、`startedAt`、`endedAt`（空为进行中，非空为已结束）；结束时清零 `isPrimary` 与 `isLeader` |

核心不变量由服务端在并发写锁（`concurrencyServiceToken`）和单个数据库事务内统一校验：

- 同一 `(userId, departmentId)` 最多只有一项进行中任职。
- 拥有至少一项进行中任职的用户，恰好有一项 `isPrimary = true`。
- 任何改变主部门的写操作（加入、离开、改主部门、删部门调动、账号删除），均在同一事务内通过用户插件的 `setPrimaryDepartmentToken` 同步写入 `user.departmentId`。用户插件的账号与个人资料接口使用严格对象校验，拒绝直接修改 `departmentId`。
- 管理员在用户插件中删除账号时，插件通过 `beforeUserRemovalToken` 钩子在同一删除事务内结束此人全部任职（含负责人身份）并置空 `user.departmentId`。
- 若从旧版组织插件切换或经历外部同步后需要核对全部用户的主部门字段，可运行运维命令：

```bash
pnpm nocobase department users sync-primary
```

该命令在写锁内按当前进行中的主部门任职重算全部真人账号的 `user.departmentId`，并返回改动人数。

### 数据范围的计算与失效

- **静态登记**：插件在服务端 `boot` 阶段以 `collections: ['*']`、`personal: true`、`requiredFields: ['departmentId']` 登记 `department.myDepartment` 和 `department.myDepartmentAndBelow`。哪些资源可授权、可选哪些范围沿用权限插件与资源注册方的既有规则，插件自身不注册自有表为授权资源。
- **每次请求实时计算**：服务端不跨请求缓存部门数据范围结果，每次判定均按当前已提交的部门结构与本人任职计算（含多跳划归链，封存部门永不计入）；写操作在同一事务中登记 `notifyAssignmentsChanged`，提交后发布 `permissions-changed` 刷新已打开页面的客户端缓存。
- **失效拒绝与技术上限**：
  - 每次解析先复验主库元数据：若集合名带外部数据源前缀、表不存在、`departmentId` 缺失或被改为关系字段，或读取部门表失败，均直接抛错由权限插件以 403 拒绝，绝不退回「全部记录」。
  - 正常无任职（可见部门集合为空）返回 `false`，表示无匹配记录（列表返回空、总数 0），不影响同一动作叠加的「我拥有的记录」等其他正向范围。
  - 可见部门集合技术上限为 **20,000** 个；超出上限时拒绝请求（403）而不裁剪集合。
- **不同凭证的生效差异**：

| 调用方凭证 | 部门数据范围行为 |
| --- | --- |
| 真人浏览器会话 | 按本人进行中任职（多部门取并集）计算 |
| 关联真人的个人 API Key | 继承本人部门范围，再与 Key 自身的动作、记录和数据限制取交集（只会更窄） |
| 系统 Key（`personless`） | 权限核心丢弃 `personal` 范围；角色只有部门规则时读写均 403，另有独立正向授权时照常生效 |
| 服务账号会话及其普通 Key | 服务账号不能加入部门，任职为空，部门规则解析为空范围（读返回空列表、写不命中） |

### 部门上级的计算规则

`departmentQueryServiceToken.superiorsOf` 按以下顺序逐级计算：

1. 默认从调用者目标人的主部门起算；若传入 `fromAssignmentId`，则从该指定任职起算。
2. 若本人在当前部门不是负责人，取本部门所有负责人；若本部门无负责人，逐级沿 `parentId` 向上找最近一个有负责人的部门。
3. 若本人是当前部门负责人，从上级部门起向上找最近一个有负责人的部门。
4. 同一层有多位负责人时全部返回；追溯第 N+1 级时对本层每位上级重复上述流程，已出现过的人员跳过不再重复，到顶返回空。
5. `type` 默认为 `'department'`。若调用方传入 `type: 'direct'` 但尚未启用企业版（未注册 `direct` 边来源），自动按部门上级规则计算并在该用户的返回项中标注 `fallback: 'directSourceUnavailable'`。

### 接口与错误处理

社区版在 `/api/departments` 下提供 19 个接口（列表统一 `{ data, meta: { total, page, pageSize } }`，创建 `201 { data }`，删除 `204`，ID 为字符串，时间为 RFC 3339）。所有接口严格按 `认证 → 权限校验 → 输入校验 → 业务处理` 顺序执行，无权请求先返回 403 而不是 400。

| # | 方法 | 路径 | operationId | 权限 | 用途 |
| --- | --- | --- | --- | --- | --- |
| 1 | GET | `/api/departments/tree` | `departmentGetTree` | `read` | 部门树、含下级去重人数、负责人与三段计数 |
| 2 | GET | `/api/departments/search` | `departmentSearchDirectory` | `read` | 搜索部门与人员（默认各 5 条及总数） |
| 3 | GET | `/api/departments/members` | `departmentListMembers` | `read` | 按人分页的成员列表（含多行任职） |
| 4 | GET | `/api/departments/users/{userId}` | `departmentGetMember` | `read` | 获取成员当前任职与扩展段数据 |
| 5 | GET | `/api/departments/people` | `departmentListPeople` | `read` | 选人候选列表（仅真人，不返回邮箱） |
| 6 | GET | `/api/departments/{departmentId}` | `departmentGetDepartment` | `read` | 部门详情、路径、负责人、成员数与 `membersVersion` |
| 7 | GET | `/api/departments/positions` | `departmentListPositions` | `read` | 分页职位列表（含在任人数、部门数、是否用过） |
| 8 | GET | `/api/departments/me` | `departmentGetMyDepartments` | 登录 | 当前用户本人的任职列表（主部门在前） |
| 9 | GET | `/api/departments/options` | `departmentListDepartmentOptions` | 登录 | 按业务来源返回可选部门及其祖先 |
| 10 | GET | `/api/departments/names` | `departmentListDepartmentNames` | 登录 | 按 ID 批量获取名称、路径与删除标记（≤ 200） |
| 11 | POST | `/api/departments` | `departmentCreateDepartment` | `manage` | 添加部门 |
| 12 | PATCH | `/api/departments/{departmentId}` | `departmentUpdateDepartment` | `manage` | 修改部门名称、上级部门与负责人 |
| 13 | POST | `/api/departments/{departmentId}/remove` | `departmentRemoveDepartment` | `manage` | 删除部门（指定成员去向与历史单据去向） |
| 14 | POST | `/api/departments/{departmentId}/addMembers` | `departmentAddMembers` | `manage` | 批量添加成员（单次最多 500 人） |
| 15 | POST | `/api/departments/users/{userId}/replaceAssignments` | `departmentReplaceAssignments` | `manage` | 整体保存成员任职与扩展段 |
| 16 | POST | `/api/departments/positions` | `departmentCreatePosition` | `manage` | 新增职位 |
| 17 | PATCH | `/api/departments/positions/{positionId}` | `departmentUpdatePosition` | `manage` | 修改职位名称或启停状态 |
| 18 | DELETE | `/api/departments/positions/{positionId}` | `departmentDeletePosition` | `manage` | 删除从未用过的职位 |
| 19 | POST | `/api/departments/users/syncPrimaryDepartments` | `departmentSyncPrimaryDepartments` | `manage` | 按主部门重算全部用户的 `departmentId` |

读接口示例（`GET /api/departments/me`）：

```json title="200 OK · GET /api/departments/me"
{
  "data": [
    {
      "id": "dept_platform",
      "name": "平台技术研发部",
      "path": "研发中心/平台技术研发部",
      "isPrimary": true,
      "isLeader": false,
      "positionName": "后端工程师"
    },
    {
      "id": "dept_qa",
      "name": "测试部",
      "path": "研发中心/测试部",
      "isPrimary": false,
      "isLeader": false,
      "positionName": "测试工程师"
    }
  ]
}
```

写接口示例（`POST /api/departments`）：

```json title="请求体 · POST /api/departments"
{
  "name": "平台技术研发部",
  "parentId": "dept_rd"
}
```

```json title="201 Created 响应"
{
  "data": {
    "id": "dept_platform",
    "name": "平台技术研发部",
    "parentId": "dept_rd",
    "sort": 1,
    "createdAt": "2026-12-18T08:00:00Z",
    "updatedAt": "2026-12-18T08:00:00Z"
  }
}
```

删除部门接口（`POST /api/departments/{departmentId}/remove`）通过 `default` 默认去向、`groups` 例外分组和 `expected` 成员版本实现任意规模成员的原子提交（请求体上限 4 MB，分组 ID 合计 ≤ 50,000）：

```json title="请求体 · POST /api/departments/dept_hr/remove"
{
  "members": {
    "default": { "departmentId": "dept_func" },
    "groups": [
      {
        "to": "leave",
        "assignmentIds": ["asgn_003"]
      }
    ],
    "expected": {
      "count": 3,
      "version": "a1b2c3d4e5f60708"
    }
  },
  "records": {
    "mode": "transfer",
    "departmentId": "dept_func"
  }
}
```

如果打开面板后该部门成员发生了变化，服务端比对 `expected.count` 与 `expected.version` 不一致时会返回 `409 MEMBERS_CHANGED`，前端刷新列表由管理员重新确认。

常见错误码与处理建议：

| 状态码 | reason | 触发场景 | 处理方式 |
| --- | --- | --- | --- |
| 400 | `INVALID_INPUT` | 请求体或参数不符合 schema（含未注册来源或扩展 key） | 按校验详情修正入参 |
| 400 | `DEPARTMENT_NAME_INVALID` | 部门名称包含 `/` | 去掉名称中的斜线后重试 |
| 400 | `DEPARTMENT_HAS_CHILDREN` | 删除仍有活动下级的部门 | 先移走或删除全部下级部门 |
| 400 | `DEPARTMENT_PARENT_INVALID` | 上级设为本部门或其后代 | 重新选择有效的上级部门 |
| 400 | `ASSIGNMENT_DUPLICATED` | 同一人在同一部门重复提交进行中任职 | 去重或改用编辑成员接口 |
| 400 | `PRIMARY_DEPARTMENT_REQUIRED` | 非空任职列表中主部门数量不等于 1 | 确保恰好勾选一项 `isPrimary: true` |
| 400 | `POSITION_DISABLED` / `POSITION_IN_USE` | 新任职选了停用职位 / 试图删除用过的职位 | 换用启用职位 / 改用停用而非删除 |
| 400 | `USER_NOT_ELIGIBLE` | 试图添加服务账号或已删除账号 | 仅选择未删除的真人账号 |
| 400 | `MEMBER_DISPOSITION_REQUIRED` | 删除部门时存在未指定去向的任职 | 补齐 `default` 或 `groups` 覆盖全部任职 |
| 400 | `DEPARTMENT_NOT_SELECTABLE` | 写接口提交了不在业务来源范围内的部门 | 仅提交 `options` 返回的可选部门 |
| 400 | `REPORTING_CYCLE` | 改动导致循环汇报（`metadata.chain` 带完整链路） | 提示用户调整负责人、主部门或直属上级 |
| 403 | `PERMISSION_DENIED` | 无对应操作权限，或部门数据范围超 20,000 上限 / 字段失效 | 核对角色授权、业务表字段与权限检查器 |
| 404 | `NOT_FOUND` | 路径资源不存在或部门已删除 | 刷新目录列表 |
| 409 | `DEPARTMENT_NAME_TAKEN` / `POSITION_NAME_TAKEN` | 同上级下部门重名 / 全局职位重名 | 更换不冲突的名称 |
| 409 | `MEMBERS_CHANGED` | 删除部门期间成员发生变化 | 重新读取 `departmentGetDepartment` 确认去向后重试 |
| 409 | `LOCK_TIMEOUT` | 并发写入等待锁超时 | 提示用户稍后重试 |

开放了 `cliRoute` 的接口会自动生成 CLI 命令（写命令需人的会话或 API Key，Run 只读 `runToken` 仅可调用声明了 `runToken` 的读接口）：

```bash
pnpm nocobase department departments create --name "数据平台部" --parent-id dept_rd
pnpm nocobase department users sync-primary
```

## AI 开发的约束与验证

### 应读取的 Skill 与契约

让 Coding Agent 接入部门插件前，应先读取随包分发的 `nocobase-app-plugin-department` Skill 及其 `references/` 目录中的专项指引：

- `business-department-field.md`（固定字段 `departmentId` 与索引迁移）
- `backfill.md`（四方言回填 SQL 与核对语句）
- `create-records.md`（默认主部门写入与 `assertSelectable` 校验）
- `authorize-by-department.md`（角色数据范围配置与字段失效边界）
- `filter-lists.md`（`DepartmentFilterTree` 与 `departmentFilter` 配合）
- `primary-department.md`（`user.departmentId` 维护与 `sync-primary`）
- `pages-and-menu.md`（路由选项、嵌入与 `eject`）
- `approval-queries.md`（查询 Token 与四类人员范围调用契约）

人员范围 key（`department.members` 等四项）、服务端与客户端 Token 名、路由 id 和 `operationId` 均为稳定公开契约；插件升级时应以对应版本的随包 Skill 核对变更。

### 必须保留的边界

- **严禁向浏览器暴露查询 Token**：`departmentQueryServiceToken` 不注册任何 HTTP 路由；业务接口如需返回人员列表，必须先执行自身业务鉴权，不能把查询服务原样转发给浏览器。
- **服务端强制校验写入部门**：前端 `DepartmentSelect` 的来源过滤只是交互引导，业务写接口必须调用 `departmentSourcesToken.assertSelectable`，防止越权写入其他部门。
- **字段名固定且不改外部插件**：主数据源业务表统一使用 `departmentId` 标量字段，不要实现自定义字段映射或维护业务表清单，也不要修改权限、用户或审批插件源码。
- **不得绕过人员可见范围**：进程内调用 `userScopeServiceToken.resolve` 代表具体用户预览候选人时，必须自行校验参照人并传入该用户的查看策略。

### 验证方法

通用开发协作与测试规范参阅[持续开发应用](../../../getting-started/develop-your-first-app.md#调整功能并继续迭代)与[测试与验收](../../developing-apps/testing-and-acceptance.md)。针对部门插件接入，至少完成以下业务与边界核对：

- **筛选与范围一致**：对同一多部门成员，分别验证角色「本部门及以下」与 `departmentScopeServiceToken.departmentFilter({ userId, scope: 'mineAndBelow' })` 返回相同的合同集合与总数。
- **越界部门拒绝**：用仅在测试部任职的普通成员绕过前端向 `contracts.create` 提交销售部 ID，确认服务端返回 `400 DEPARTMENT_NOT_SELECTABLE` 且无数据写入。
- **空任职与字段失效区分**：验证未分配成员在仅配「本部门」时返回 200 空列表（叠加「我拥有的记录」时只见本人合同）；验证移除或破坏业务表 `departmentId` 后，列表、计数与更新请求全部返回 403。
- **人员范围与权限边界**：验证无 `department.read` 权限的业务用户能通过 `/api/users/scopes/resolve` 按可见范围解析四种部门条件，但直接调用 `/api/departments/tree`、`/api/departments/members` 和任意写接口均返回 403。

相关文档：[部门（企业版）](department-pro.md)、[用户管理](../authentication/users.md)、[权限管理](../authorization/permissions.md)、[用户指南 › 部门](../../../manual/foundation/departments.md)。
