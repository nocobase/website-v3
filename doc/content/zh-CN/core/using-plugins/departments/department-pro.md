---
title: 部门（企业版）
description: 接入企业版部门插件：了解它如何通过社区版扩展点接入，通过接口导入部门和成员，查询直属上级与汇报链并处理回落，处理被暂停的直属上级，规划升级、降级与重新启用。
minimumEdition: enterprise
---

## 提供的能力

### 适用版本与前置条件

- **版本与包**：NocoBase 3 企业版，需要企业版授权，包 `@nocobase/app-plugin-department-pro`。插件不预装，需要在应用中注册后执行迁移，方法见[管理插件](../../developing-apps/manage-plugins.md)。
- **依赖社区版**：必须先注册并启用社区版 `@nocobase/app-plugin-department`。社区版的页面、数据范围、查询服务、组件和接口见[部门](department.md)，本文只写企业版增加的部分。
- **权限不变**：企业版不新增权限资源、动作、数据范围或人员范围类型。组织架构、汇报关系和冲突列表属于 `department.read`；导入、直属上级和重新对账属于 `department.manage`。
- **界面操作**：管理员的操作步骤见[部门（企业版）用户指南](../../../manual/foundation/departments-pro.md)。

### 企业版如何扩展社区版

企业版只通过社区版导出的扩展点接入，不改社区版的表结构、数据范围 key、路由 id 或接口：

| 能力 | 企业版提供什么 | 接入方式 |
| --- | --- | --- |
| 直属上级 | 新表 `departmentDirectSuperiors`（人对人、有序，可暂停） | 服务端 `departmentExtensionsToken.superiorEdges` 登记 `direct` 上级边来源 |
| 编辑成员的汇报线区 | 部门上级（只读）与直属上级 | 客户端 `memberEditorSections`；服务端 `memberEditor` 扩展段，随社区版保存接口在同一事务写入 |
| Excel 导入 | 成员列表的 **从 Excel 导入** 按钮与面板；导入校验与执行接口 | 客户端 `memberListActions`，面板挂在社区版成员页的通用子路由下 |
| 账号删除联动 | 删除指向被删账号的直属上级 | 服务端 `onUserRemoved` |
| 组织架构、汇报关系 | 两个页面，追加到社区版的 **部门** 设置分组 | 客户端路由，降级时随插件注销消失 |
| 写入一致性 | 直属上级写入与成环校验 | 服务端 `mutate`，与社区版共用写锁和事务 |

因为都是登记在扩展点上的内容，停用企业版时这些按钮、区块、页面和上级边来源一起消失，社区版照常工作。

## 使用场景与示例

### 启用企业版并放置页面

**目标与前提**：社区版已启用，人事菜单下已有部门与成员页；现在加上组织架构图。

```prompt
我们升级到企业版了，想在「人事」菜单下加一个组织架构图，汇报关系还放在系统设置里。
```

```ts
// client/plugins.ts（节选）
import department from '@nocobase/app-plugin-department/client';
import departmentPro from '@nocobase/app-plugin-department-pro/client';

export default [
  // ...
  department({ routes: { settings: { pages: ['positions'] }, menu: { path: '/hr', pages: ['members'] } } }),
  departmentPro({
    routes: {
      settings: { pages: ['reporting'] },
      menu: { path: '/hr', pages: ['chart'] },
    },
  }),
];
```

| 页面 | 路由名（id 前缀 `@nocobase/app-plugin-department-pro:`） | 默认路径 |
| --- | --- | --- |
| 组织架构 | `chart`，菜单副本 `menuChart` | `/settings/department/chart` |
| 汇报关系 | `reporting`，菜单副本 `menuReporting` | `/settings/department/reporting` |

两个页面的页面权限都是 `settings.department`，与社区版相同，升级后已配好的角色不用改。也可以嵌入自定义页面：

```tsx
import { OrgChartPage, ReportingPage } from '@nocobase/app-plugin-department-pro/client';

export function OrgChartTab() {
  return <OrgChartPage />;
}

export function MemberReportingTab({ userId }: { userId: string }) {
  return <ReportingPage userId={userId} />;
}
```

企业版的页面和接口同样可以用 `pnpm nocobase plugin eject department-pro --list` 列出并接管。

**完成的标志**：「人事」菜单下出现组织架构；从客户端和服务端插件列表移除企业版后，这个菜单项和页签消失，没有失效链接。

### 通过接口导入部门和成员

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
    { "row": 3, "path": "研发中心/数据平台部" },
    { "row": 4, "path": "研发中心/数据平台部/数据治理组" }
  ],
  "members": [
    { "row": 3, "username": "zhaoguoqing", "path": "研发中心/数据平台部", "kind": "secondary", "head": "yes" },
    { "row": 4, "username": "zhouzihan", "name": "周子涵", "path": "研发中心/数据平台部/数据治理组", "position": "后端工程师", "kind": "primary", "startedOn": "2026-12-01" }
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
      "newDepartments": 2, "newPositions": [], "joins": 2,
      "primaryChanges": 1, "leaderChanges": 0, "positionChanges": 0, "startChanges": 0, "unchanged": 0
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

`issues` 每项为 `{ sheet, row, column, value, code, params }`，`code` 包括 `REQUIRED`、`USER_NOT_FOUND`、`USER_NOT_ELIGIBLE`、`PATH_INVALID`、`PATH_DUPLICATED`、`PARENT_NOT_FOUND`、`DEPARTMENT_NOT_FOUND`、`DUPLICATE_ROW`、`KIND_INVALID`、`MULTIPLE_PRIMARY`、`POSITION_NAME_INVALID`、`POSITION_DISABLED`、`HEAD_INVALID`、`DATE_INVALID`、`PARENT_ROW_INVALID`、`REPORTING_CYCLE`。界面上的错误表与这些字段一一对应：

![原型示意：导入面板中的错误表，工作表、行、列、内容、问题各列对应校验接口返回的 issues 字段](/assets/manual/foundation/departments-pro/03-import-errors.png)

**完成的标志**：有问题时校验接口返回 `valid: false` 和问题列表，数据不变；修正后执行导入，部门树出现新部门，`summary` 与校验时一致。

### 查询直属上级

**目标与前提**：审批或通知等服务端逻辑需要「直属上级，没有就用部门上级」。

```prompt
费用报销要先给直属上级审批；没有直属上级的，就给部门上级。
```

用社区版的查询服务，传 `type: 'direct'`：

```ts
import { departmentQueryServiceToken } from '@nocobase/app-plugin-department/server/tokens';

const departments = app.container.resolve(departmentQueryServiceToken);
const result = await departments.superiorsOf([applicantId], { levels: 1, type: 'direct', connection });
const { levels, fallback } = result[applicantId];
```

| `fallback` | 含义 |
| --- | --- |
| `null` | 按直属上级解析 |
| `'noDirectSuperior'` | 企业版已启用，但此人没有直属上级，按部门上级解析；这是正常情况 |
| `'directSourceUnavailable'` | 企业版未启用，所有人按部门上级解析 |

人员范围 `department.subjectSuperiors` 的 `{ level, type: 'direct' }` 按同样规则逐级回落，代码不需要区分是否启用了企业版。

**完成的标志**：设了直属上级乙的甲，第 1 级为乙、`fallback: null`；没设直属上级的丙得到部门上级、`fallback: 'noDirectSuperior'`；停用企业版后两人都得到部门上级、`fallback: 'directSourceUnavailable'`。

### 读取某人的汇报链

**目标与前提**：需要在别的系统里展示某人的完整向上汇报关系，或由 Agent 只读检查。调用方有 `department.read`。

```prompt
帮我看看萧子墨往上的汇报关系，一共几级、有哪些人。
```

```http
GET /api/departmentPro/users/u_xiaozimo/reportingChain
```

```json
{
  "data": {
    "subjectId": "u_xiaozimo",
    "nodes": [
      { "id": "u_xiaozimo", "name": "萧子墨", "username": "xiaozimo", "disabled": false, "positionName": "质检员", "departmentName": "苏州工厂", "isLeader": false, "level": 0, "isDirectSuperior": false },
      { "id": "u_hanlixin", "name": "韩立新", "username": "hanlixin", "disabled": false, "positionName": "厂长", "departmentName": "苏州工厂", "isLeader": true, "level": 1, "isDirectSuperior": false },
      { "id": "u_liangjing", "name": "梁静", "username": "liangjing", "disabled": false, "positionName": "部门经理", "departmentName": "测试部", "isLeader": true, "level": 1, "isDirectSuperior": true }
    ],
    "edges": [
      { "from": "u_xiaozimo", "to": "u_hanlixin", "kind": "department" },
      { "from": "u_xiaozimo", "to": "u_liangjing", "kind": "direct" }
    ],
    "stats": { "levels": 3, "people": 5, "dashed": 3 },
    "brokenEdges": 0
  }
}
```

（`nodes`、`edges` 只节选了前几项。）

- 每个人同时取部门上级和直属上级作为上一层，直属上级自己的上级也一直追溯到顶。
- `edges` 由下级（`from`）指向上级（`to`），`kind` 为 `department`（实线）或 `direct`（虚线）。
- `level` 是从本人出发的最长路径层数，上级总在下级之上；`stats.people` 不含本人，`stats.dashed` 是直属上级边数。
- 不分页、不截断，`stats` 按完整的图计算。数据中有环时，会构成环的边被丢弃并计入 `brokenEdges`，本人始终在最底层。
- 不做数据范围过滤；账号不存在时返回 404。
- 也可以用命令行或 Run 凭证只读调用。

![原型示意：萧子墨的汇报关系图，工具条「往上 3 级到顶 · 5 人 · 3 条虚线汇报」对应接口返回的 stats](/assets/manual/foundation/departments-pro/13-reporting-chart.png)

**完成的标志**：返回的 `stats` 与页面工具条的数字一致，`nodes` 包含图中的每张卡片。

### 处理被暂停的直属上级

**目标与前提**：企业版停用期间有人改过负责人或主部门，重新启用后部分直属上级被暂停，需要找出并处理。

```prompt
重新启用企业版后，部门页提示有直属上级被暂停了。帮我列出是哪些人、为什么，我来决定怎么改。
```

```http
GET /api/departmentPro/directSuperiors/conflicts?page=1&pageSize=20
```

返回列表中每项的 `kind`：

- `suspendedDirect`：被暂停的直属上级，带 `userId`、`userName`、`superiorId`、`superiorName`、`suspendedAt` 和环链 `chain`；
- `departmentCycle`：部门负责人关系本身形成的环，只带 `chain`。

`chain` 按当前数据实时计算。处理方式：

1. 不再需要这条关系：在被暂停者的编辑成员中移除它并保存。
2. 还要保留这条关系：先按 `chain` 调整环上某人的主部门或负责人并保存；再打开被暂停者的编辑成员，保留这条直属上级并保存（社区版保存接口的 `extensions.direct` 中仍带着它）。保存时按新数据重新校验：不再成环就恢复生效，仍成环就返回 400 `REPORTING_CYCLE` 和 `metadata.chain`。只调整他人、不回来保存，这条关系不会恢复。
3. 部门负责人之间的环（`departmentCycle`）：调整环上某人的主部门或负责人即可。
4. 修正后可以调用 `POST /api/departmentPro/directSuperiors/revalidate`（请求体 `{}`，需要 `manage`）再对账一次。它只会新增暂停，不会恢复已暂停的直属上级。返回：

```json
{ "data": { "removed": 0, "suspended": 0, "departmentCycles": 0 } }
```

**完成的标志**：冲突列表为空，`revalidate` 返回的 `data.departmentCycles` 为 0，部门与成员页顶部不再有提示条。

## 重要原理与实现

### 导入的校验与事务

- **解析位置**：模板和标好错误的文件都在浏览器里生成，浏览器解析 `.xlsx` 后只把 JSON 提交给服务端，服务端不保存上传文件。
- **部门表**：按段从一级部门往下匹配活动部门；已存在的路径原样复用，不存在的末段新建；上级既不存在也不在部门表中时报 `PARENT_NOT_FOUND`。
- **成员行**：部门必须已存在或由部门表新建，不会从成员行隐式建部门。
- **只新建和补充**：不改名、不移动、不删除部门，不结束任何任职。同一人同一部门已有任职时，职位、开始日期只在填写时更新；负责人 `yes` 设置、`no` 取消、省略不变；主部门改到文件指定的部门，原主部门降为兼任。
- **职位**：不存在的自动创建并启用，以提醒列出；已停用的报 `POSITION_DISABLED`。
- **整体判断**：全部行通过后，把改动应用到草稿，与导入前对比；只有本次新出现的问题（循环汇报、主部门规则）阻止导入，数据中原有的问题不阻止。
- **写入**：单事务批量写入，任一步失败整体回滚。主部门字段同步更新，权限刷新在提交后发布。

### 直属上级与部门上级的解析

- 直属上级是人对人的有序关系，每人最多 10 位，只能是真人、未删除账号，不能是本人。
- 与部门上级并存。`type: 'direct'` 时逐级取上级：此人有生效的直属上级就用直属上级，否则用部门上级；对下一层的每个人重复同样的规则。
- 被暂停的直属上级保留数据，但不参与上级查询、成环判断、汇报图和候选灰显。
- 直属上级随社区版的 `POST /api/departments/users/{userId}/replaceAssignments` 一起保存，写在 `extensions.direct = { superiorIds: string[] }` 中；`GET /api/departments/users/{userId}` 的 `extensions.direct` 返回 `{ superiorIds, suspended }`。

### 混合循环汇报的检测

- 部门上级边和生效的直属上级边合成一张有向图。
- 写入时，只有本次新增的边落在环上才拒绝；数据中原有的环不阻止无关的写入，拆环的写入总能保存。
- 拒绝时返回 400，`code: FAILED_PRECONDITION`、`reason: REPORTING_CYCLE`，`metadata.chain` 为完整环链。
- 选直属上级时，候选接口按草稿计算：候选人沿上级边能到达此人时灰显，`blockedReason: 'cycle'` 并带 `chain`。
- 查询和画图遇到环时安全停止。

### 升级、降级与重新启用

| 场景 | 行为 |
| --- | --- |
| 社区版 → 企业版 | 迁移新建空的直属上级表；资源、动作、数据范围、人员范围和菜单都不变；没有直属上级时所有上级计算结果与社区版相同 |
| 企业版 → 社区版 | 页签、菜单副本、导入按钮、汇报线区和 `direct` 上级边来源消失；直属上级数据保留但不参与计算，`type: 'direct'` 回落部门上级并标 `directSourceUnavailable` |
| 停用期间 | 社区版写入不知道直属上级：删除账号不会清理直属上级，改负责人或主部门也不做混合成环校验 |
| 重新启用 | 启动时在社区版的写锁内对账一次，完成后才登记 `direct` 上级边来源：删除指向已删除账号的直属上级；暂停位于环上的直属上级；只由部门上级构成的环只列入冲突列表，不阻止启用 |

对账每轮至少暂停一条直属上级，因此一定会在有限轮内结束，不会长时间占用写锁。停用期间没有改动时，对账结果为空，数据与停用前完全相同；第二次重启的对账同样为空。

### 接口与错误处理

企业版接口都在 `/api/departmentPro` 下：

| 方法 | 路径 | operationId | 权限 | 用途 |
| --- | --- | --- | --- | --- |
| GET | `/api/departmentPro/users/{userId}/superiorCandidates` | `departmentProListSuperiorCandidates` | read | 直属上级候选，带 `blockedReason` |
| GET | `/api/departmentPro/users/{userId}/reportingChain` | `departmentProGetReportingChain` | read | 向上汇报图 |
| POST | `/api/departmentPro/imports/validate` | `departmentProValidateImport` | manage | 检查导入内容，不写入 |
| POST | `/api/departmentPro/imports` | `departmentProCreateImport` | manage | 执行导入 |
| GET | `/api/departmentPro/directSuperiors/conflicts` | `departmentProListDirectSuperiorConflicts` | read | 暂停的直属上级与部门负责人环 |
| POST | `/api/departmentPro/directSuperiors/revalidate` | `departmentProRevalidateDirectSuperiors` | manage | 重新对账（只暂停不恢复） |

候选接口的 `draft` 参数是当前编辑面板未保存的主部门与负责人（JSON：`{ assignments: [{ departmentId, isPrimary, isLeader }] }`，不超过 2 KB），让灰显基于未保存的修改。

| 状态 | reason | 何时出现 | 怎么处理 |
| --- | --- | --- | --- |
| 400 | `REPORTING_CYCLE` | 普通保存（编辑成员保存直属上级、改主部门或负责人，部门信息改负责人或上级等）会形成循环汇报；`code` 为 `FAILED_PRECONDITION` | 按 `metadata.chain` 调整 |
| 400 | `IMPORT_INVALID` | 执行导入时重新校验发现问题，包括导入后会新出现的循环汇报 | 读取 `metadata.issues`，修正后从校验接口重新开始 |
| 400 | `IMPORT_LIMIT_EXCEEDED` | 超过 2,000 个部门或 20,000 行成员 | 分批导入 |
| 413 | `BODY_TOO_LARGE` | 请求体超过上限 | 缩小请求 |
| 409 | `LOCK_TIMEOUT` | 其他人正在修改部门 | 稍后重试 |
| 400 | `INVALID_INPUT` | 直属上级超过 10 位、`draft` 过长等 | 按 `message` 修正 |
| 403 | `PERMISSION_DENIED` | 缺少 `department.read` / `manage` | 授予相应权限 |

## AI 开发的约束与验证

### 应读取的 Skill 与契约

让 Agent 先读社区版 Skill `nocobase-app-plugin-department`，再读企业版 Skill `nocobase-app-plugin-department-pro`。后者说明导入模板格式与限制、直属上级与 `type: 'direct'`、页面选项和降级行为。升级插件后重新读取，核对路由 id、operationId 和 `fallback` 取值是否变化。

### 必须保留的边界

- 不在应用代码里直接读写直属上级表，统一通过社区版保存接口的 `extensions.direct`、企业版接口或扩展点。
- 消费上级时处理 `fallback`，不要假设企业版一定启用，也不要把 `noDirectSuperior` 当成错误。
- 导入先调用校验接口，执行接口失败时以 `IMPORT_INVALID` 中的问题为准，不要拆成多次请求绕过整体校验。
- 不覆盖社区版的路由、表或数据范围 key；企业版的页面放在社区版的设置分组或应用菜单中。

### 验证方法

```prompt
帮我验证一下企业版：停用再启用后，大家的上级和能看到的合同是不是没变；导入有错的文件时是不是一条都没写进去。
```

与改动相称地检查：

- 启用和停用企业版前后，同一批用户的 `superiorsOf(..., { type: 'direct' })` 结果符合回落规则，`fallback` 取值正确；能看到的合同完全相同。
- 有错误的导入请求不写入任何部门或任职；同一请求修正后执行成功。
- 设置会形成循环汇报的直属上级时返回 `REPORTING_CYCLE` 和环链。
- 停用期间制造冲突后重新启用，被暂停的直属上级出现在冲突列表中，不参与 `superiorsOf`。

测试的组织方式见[测试与验收](../../developing-apps/testing-and-acceptance.md)。这些是接入后的验收要求；让 Agent 报告实际改动、执行过的检查和未验证项。
