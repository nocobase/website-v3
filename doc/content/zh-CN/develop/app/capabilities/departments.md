---
title: 部门与组织
metaDescription: 在 NocoBase 3 中集成社区版 @nocobase/app-plugin-department 与企业版 @nocobase/app-plugin-department-pro，掌握部门树与成员归属模型、服务端查询与过滤服务、部门数据范围与动态人员范围、前端选择器以及废弃组织插件的互斥规则。
---

NocoBase 3 使用 **`@nocobase/app-plugin-department`**（社区版，已在默认模板中预装并启用）提供部门与成员目录，并可在企业版中通过 **`@nocobase/app-plugin-department-pro`** 扩展组织架构图、直属上级、Excel 批量导入与变更日志能力。

> [!WARNING] 严禁在新应用中安装或与旧版组织插件共存
> 旧版 `@nocobase/app-plugin-organization` 与 `@nocobase/app-plugin-organization-pro` 已废弃（`nocobase.pluginPolicy: "deprecated"`），切勿在新项目中引入，且**绝不能与 `@nocobase/app-plugin-department` 同时启用**：服务端在 `DepartmentProvider.register()` 注册阶段会直接报错中止启动（`Disable Organization and Organization Pro before enabling Departments.`）。已在运行旧版 Organization 的存量应用应维持原有目录，直至执行完整的停写备份、移除双端旧注册、启用新插件并手工映射数据与权限的切换流程（无自动数据迁移）。

## 社区版与企业版能力对比

| 能力维度 | 社区版（`@nocobase/app-plugin-department`） | 企业版（`@nocobase/app-plugin-department-pro`） |
| --- | --- | --- |
| 目录数据模型 | 部门树（`departments`）、职位（`departmentPositions`）、主/兼任归属与负责人标记（`departmentAssignments`）、范围闭包表（`departmentScopeEntries`） | 复用全部社区版表结构、ID、字段、权限与路由，仅通过 `departmentExtensionsToken` 接入扩展 |
| 汇报线与上级查询 | 部门负责人与上级部门链路（`leadersOf`、`superiorsOf(..., { type: 'department' })`） | 每人最多 10 名直属上级（`departmentDirectSuperiors`）、环路校验、`superiorsOf(..., { type: 'direct' })`（缺失时自动回退部门上级） |
| 批量导入 | 页面与 API 维护部门和成员 | Excel（`.xlsx`）预检与事务提交导入（上限 `5 MB`、`2,000` 个部门、`20,000` 条成员行） |
| 管理视图 | **成员**（`/settings/department` 的 `members`）与 **职位**（`positions`），可选挂载业务菜单 | 增加 **组织架构图**（`chart`，支持 PNG/SVG 导出）、**汇报关系**（`reporting`）与 **变更日志**（`changes`，同事务记录并支持私有 CSV 导出） |
| 数据范围与人员范围 | `department.myDepartment`、`department.myDepartmentAndBelow`、`department.members`、`department.leaders`、`department.subjectLeaders`、`department.subjectSuperiors` | 继承社区版全部范围，并在 `department.subjectSuperiors` 中支持 `direct` 直属上级解析 |

社区版可以完全独立运行。若企业版需安全降级回社区版，只需移除前后端的企业版插件注册并重启（保留数据库表）：直属上级关系会进入非激活状态，查询自动回退为部门上级（`directSourceUnavailable`），社区版归属与数据范围继续生效。

## 启用与注册插件

新建默认模板应用已自动注册 `@nocobase/app-plugin-department`。在自定义应用中启用或叠加企业版扩展时，前后端均须遵守依赖顺序：

```ts
// server/plugins.ts
import authentication from '@nocobase/app-plugin-authentication/server';
import authorization from '@nocobase/app-plugin-authorization/server';
import users from '@nocobase/app-plugin-users/server';
import department from '@nocobase/app-plugin-department/server';
// 仅企业版：必须注册在社区版 department 之后
// import departmentPro from '@nocobase/app-plugin-department-pro/server';

export default defineServerPlugins([
  // ...
  authentication,
  authorization,
  users,
  department,
  // departmentPro,
]);
```

```ts
// client/plugins.ts
import users from '@nocobase/app-plugin-users/client';
import department from '@nocobase/app-plugin-department/client';
// 仅企业版：必须注册在社区版 department 之后
// import departmentPro from '@nocobase/app-plugin-department-pro/client';

export default defineClientPlugins([
  // ...
  users(),
  department({
    routes: {
      settings: true,
      menu: { path: 'directory', order: 20, pages: ['members', 'positions'] },
    },
  }),
  // departmentPro({
  //   routes: {
  //     settings: true,
  //     menu: { path: 'directory', pages: ['chart', 'reporting'] },
  //   },
  // }),
]);
```

完成注册后应用数据库迁移并同步插件 Skills：

```bash
pnpm nocobase db apply
pnpm nocobase skills sync
```

## 数据模型、业务字段与主部门同步

### 目录数据表

- **`departments`**：部门树节点，包含 `id`、`name`、`parentId`、`sort`、软删字段（`deletedAt`、`deletedById`）以及历史记录处置字段（`recordsDisposition`、`recordsTransferredToId`）。
- **`departmentPositions`**：职位字典（`id`、`name`、`enabled`）。
- **`departmentAssignments`**：当前有效（`endedAt IS NULL`）及历史成员归属（`userId`、`departmentId`、`positionId`、`isPrimary`、`isLeader`、`startedAt`、`endedAt`）。成员可归属多个部门，最多拥有一个有效主部门。
- **`departmentScopeEntries`**：祖先与子孙部门闭包索引表，用于高效计算部门数据范围。
- **`departmentDirectSuperiors`**（企业版）：直属上级关系表（`userId`、`superiorId`、`sort`、`suspendedAt`、`suspendedReason`）。

### 为业务表接入部门字段

需要按部门做行级数据权限的业务集合，须在主数据库中添加名称固定为 `departmentId` 的静态可空标量字段：

```ts
await builder.alterCollection('contracts', (table) => {
  table.string('departmentId', { length: 64 }).nullable();
  table.index('departmentId', { name: 'contracts_department_idx' });
});
```

字段中只存部门 ID（不要存路径字符串、数组或计算关联），成员调岗或部门删除时应保留历史 ID。

### 同步主部门字段 `user.departmentId`

`user.departmentId` 由部门插件统一维护，切勿在账号或个人资料表单中直接写入。首次启用或外部同步后，可使用具备 `department.manage` 权限的账号调用 `POST /api/departments/users/syncPrimaryDepartments`（先传 `{"dryRun": true}` 预览差异，再传 `{"dryRun": false}` 执行），或运行应用 CLI 命令 `department users sync-primary` 完成对账。

## 服务端服务与 HTTP 接口

### 服务端查询、校验与列表过滤

在经过权限校验的服务端代码中，从 `@nocobase/app-plugin-department/server/tokens` 解析令牌；批量传入 ID 并在事务内透传 `connection`：

```ts
import {
  departmentQueryServiceToken,
  departmentScopeServiceToken,
  departmentSourcesToken,
} from '@nocobase/app-plugin-department/server/tokens';

// 1. 新建业务记录时默认取主部门并校验可选性
const queries = container.resolve(departmentQueryServiceToken);
const sources = container.resolve(departmentSourcesToken);

const own = await queries.departmentsOf([userId], { connection });
const departmentId =
  choice ?? own[userId]?.find((item) => item.isPrimary)?.departmentId ?? null;

if (departmentId !== null) {
  await sources.assertSelectable('any', userId, [departmentId], connection);
}

// 2. 在不突破角色数据范围的前提下叠加用户选择的部门树筛选
const scope = container.resolve(departmentScopeServiceToken);
const filter = await scope.departmentFilter({
  scope: 'departments',
  userId,
  departmentIds,
  connection,
  includeDescendants,
});

// 3. 在审批或业务逻辑中查询部门成员、负责人与多级上级
const members = await queries.membersOf(['sales'], { includeDescendants: true, connection });
const superiors = await queries.superiorsOf([subjectId], {
  levels: 2,
  type: 'department', // 启用企业版直属上级时可传入 'direct'
  connection,
});
```

切勿将 `departmentQueryServiceToken` 的原始返回直接暴露给浏览器，必须先经过接口授权与 Users 可见性策略过滤。

### HTTP 接口分组

完整入参与 `operationId` 请以已登录应用的 `/api/swagger` 为准，主要接口分组如下：

- **自助查询（登录可用）**：`GET /api/departments/me`（当前用户归属，主部门排前）、`GET /api/departments/options`、`GET /api/departments/names`，以及 `GET /api/departments/candidates`（需 `users.view`）。
- **管理读取（需 `department.read`）**：`GET /api/departments/tree`、`/search`、`/members`、`/users/{userId}`、`/people`、`/{departmentId}` 与 `/positions`。
- **管理写入（需 `department.manage`）**：`POST /api/departments`、`PATCH /api/departments/{departmentId}`、`POST /api/departments/{departmentId}/remove`、`POST /api/departments/{departmentId}/addMembers`、`POST /api/departments/users/{userId}/replaceAssignments`、职位增删改以及 `POST /api/departments/users/syncPrimaryDepartments`。
- **企业版接口（`/api/departmentPro/*`）**：`GET /users/{userId}/superiorCandidates`、`GET /users/{userId}/reportingChain`、`POST /imports/validate` 与 `POST /imports`（`department.manage`）、`GET /directSuperiors/conflicts` 与 `POST /directSuperiors/revalidate`，以及 `GET /changeLogs` 与 `POST /changeLogExports`（`department.manage`）。

## 权限体系与部门数据范围

### 管理权限与行级数据范围

- **目录管理权限**：`settings.department` 控制设置页入口，`department.read` 控制目录管理读取，`department.manage`（高风险）控制增删改、Excel 导入和变更日志访问。
- **角色数据范围**：对于已在权限系统注册且带有静态 `departmentId` 标量的主库资源，角色配置页自动提供 **本部门**（`department.myDepartment`，包含当前全部主/兼任部门）与 **本部门及下级**（`department.myDepartmentAndBelow`，含子部门）。如需调岗后仍可见本人创建的记录，可同时叠加“本人记录”规则。
- **历史部门处置与失败关闭原则**：已转移的历史部门 ID 会跟随 `recordsTransferredToId`，已封存的 ID 不授予任何部门访问权限；范围计算发生异常时一律拒绝访问。切勿将前端筛选树参数当作鉴权条件。

### 动态人员范围（`userScopeServiceToken`）

部门插件向 `@nocobase/app-plugin-users/server`（`userScopeServiceToken` 与 `POST /api/users/scopes/resolve`）注册了四种人员条件：

| 条件类型 | 示例参数 | 解析结果 |
| --- | --- | --- |
| `department.members` | `{ departmentIds: ['sales'], includeDescendants: true }` | 指定部门（可选含下级）的已启用成员 |
| `department.leaders` | `{ departmentIds: ['sales'] }` | 仅指定部门的负责人 |
| `department.subjectLeaders` | `{}` | 参考人员主部门的负责人 |
| `department.subjectSuperiors` | `{ level: 2, type: 'department' }` | 指定层级的上级（企业版支持 `type: 'direct'`，无直属上级时回退部门上级） |

相对条件（`subjectLeaders`、`subjectSuperiors`）在进程内调用时必须显式传入 `subjectId`（缺失会抛出 `USER_SCOPE_SUBJECT_REQUIRED`）。面向当前查看者做进程内预览时，务必将查看者的 Users 可见策略作为 `policy` 传入 `scopes.resolve(conditions, { subjectId, policy: view, connection })`，避免泄露隐藏或停用账号。

授权机制详情见[授权与数据访问规则](authorization-and-data-rules.md)及[认证、权限与数据范围](../server/auth-permissions-and-data-scopes.md)。

## 前端组件与页面嵌入

从 `@nocobase/app-plugin-department/client` 引入可复用的目录组件与 Hook：

- **`DepartmentSelect`**（`source="any"`、`defaultToPrimary`）：表单部门选择器。
- **`DepartmentName`**（`mode="path"`）：展示部门名称或完整层级路径。
- **`DepartmentFilterTree`**（`variant="bar"`）：列表侧栏或工具条部门筛选树，输出 `{ departmentIds, includeDescendants }`（服务端须配合 `departmentScopeServiceToken` 与角色范围求交）。
- **`DepartmentPeoplePicker`**：按部门选人组件，默认调用 `GET /api/departments/candidates`（仅需 `users.view`，无需额外授予 `department.read`；管理页面需人数与停用账号时传 `data="management"`）。
- **`useMyDepartments()`**：读取当前登录用户的部门归属（主部门优先）。

```tsx
import {
  DepartmentFilterTree,
  DepartmentName,
  DepartmentSelect,
  type DepartmentFilterValue,
} from '@nocobase/app-plugin-department/client';
import { useState } from 'react';

export function ContractDepartmentControls() {
  const [filter, setFilter] = useState<DepartmentFilterValue>({
    departmentIds: [],
    includeDescendants: true,
  });
  const [selectedId, setSelectedId] = useState<string | null>(null);

  return (
    <div className="space-y-4">
      <DepartmentFilterTree variant="bar" value={filter} onChange={setFilter} />
      <DepartmentSelect
        source="any"
        defaultToPrimary
        value={selectedId}
        onChange={setSelectedId}
      />
      {selectedId ? <DepartmentName id={selectedId} mode="path" /> : null}
    </div>
  );
}
```

如需将管理页面嵌入自定义业务路由，在路由页面中渲染 `<DepartmentMembersPage />` 或 `<DepartmentPositionsPage />`，并在该路由的 `children` 中声明 `departmentPageChildren('members')` 或 `departmentPageChildren('positions')` 以支持抽屉正常打开。企业版还从 `@nocobase/app-plugin-department-pro/client` 导出 `<OrgChartPage />` 与 `<ReportingPage />`。

若需进一步深度定制插件页面或接口，运行 `pnpm nocobase plugin eject @nocobase/app-plugin-department --list`（或 `@nocobase/app-plugin-department-pro --list`），参见[覆盖插件源码](plugin-eject.md)。
