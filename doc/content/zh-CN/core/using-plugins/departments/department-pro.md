---
title: 部门（企业版）
description: 接入企业版部门插件：了解对社区版的扩展方式、通过接口校验并导入部门与成员、查询直属上级与汇报链、处理暂停的直属上级，以及规划升级、降级与重新启用。
minimumEdition: enterprise
---

## 提供的能力

### 适用版本与前置条件

- **适用版本与包名**：NocoBase 3 企业版（需具备企业版授权），包名为 `@nocobase/app-plugin-department-pro`。默认不预装。
- **社区版前置依赖**：企业版不是替代包，必须先在应用中安装并启用社区版插件 `@nocobase/app-plugin-department`（参阅[部门](department.md)）。
- **权限完全沿用**：企业版不新增权限资源、操作动作、数据范围或人员范围类型，沿用社区版的页面权限 `settings.department` 以及 `department` 资源的 `read` / `manage` 动作。启用或停用企业版时，已有角色配置无需改动。

### 企业版如何扩展社区版

企业版只消费社区版公开导出的扩展点，不修改社区版的数据表结构、数据范围 key、人员范围 key 或路由 id：

| 层次 | 消费的社区版扩展点 | 企业版新增内容 |
| --- | --- | --- |
| 数据表 | 不改社区版表 | 仅新建一张表 `departmentDirectSuperiors`（含 `userId`、`superiorId`、`sort`、`suspendedAt`、`suspendedReason`） |
| 服务端扩展 | `departmentExtensionsToken` | 注册 `superiorEdges`（`key: 'direct'` 直属上级边来源）、`memberEditor`（成员编辑面板直属上级扩展段）、`onUserRemoved`（账号删除时清理直属边）及经 `mutate` 共享写锁、事务与成环校验 |
| 客户端扩展 | `departmentClientExtensionsToken` | 通过 `memberListActions` 追加导入按钮与面板，通过 `memberEditorSections` 追加「汇报线」区块 |
| 页面与路由 | 追加到社区版分组 `@nocobase/app-plugin-department:department` | 新增「组织架构」（`chart` / `menuChart`）与「汇报关系」（`reporting` / `menuReporting`）两页，停用企业版时随插件注销自动消失 |

## 使用场景与示例

### 启用企业版并放置页面

**目标与前提**：在已启用社区版部门插件的应用中追加启用企业版，按需配置「组织架构」和「汇报关系」挂载位置，或在自定义页面中嵌入视图。通用插件安装步骤参阅[管理插件](../../developing-apps/manage-plugins.md)。

```prompt
帮我在这个应用里加上企业版的组织架构图和汇报关系功能。把组织架构图和汇报关系页签放到「人事」菜单里，和之前的「部门与成员」放在一起。
```

客户端通过 `departmentPro({ routes })` 控制企业版两页的挂载位置（`pages` 可选 `'chart'`、`'reporting'`）：

```ts title="client/plugins.ts"
import { department } from '@nocobase/app-plugin-department/client';
import { departmentPro } from '@nocobase/app-plugin-department-pro/client';

export default [
  department({
    routes: {
      settings: { pages: ['positions'] },
      menu: { path: '/hr', pages: ['members'] },
    },
  }),
  departmentPro({
    routes: {
      settings: false,
      menu: { path: '/hr', pages: ['chart', 'reporting'] },
    },
  }),
];
```

如需在应用自定义页面中直接嵌入企业版视图，从 `@nocobase/app-plugin-department-pro/client` 引入 `OrgChartPage` 或 `ReportingPage`（`ReportingPage` 支持传入 `userId` prop 直接定位到指定成员）：

```tsx title="client/pages/member-profile-reporting.tsx"
import { OrgChartPage, ReportingPage } from '@nocobase/app-plugin-department-pro/client';

export function MemberReportingTab({ userId }: { userId: string }) {
  return <ReportingPage userId={userId} />;
}

export function CompanyOrgOverview() {
  return <OrgChartPage />;
}
```

企业版的两个页面与 6 个服务端接口均列入可接管（eject）清单，支持 `pnpm nocobase plugin eject department-pro --list` 接管定制。

**完成的标志**：系统设置或指定菜单下出现「组织架构」与「汇报关系」入口，停用企业版后两处入口自动消失且不留失效链接。

### 通过接口导入部门和成员

**目标与前提**：对接外部人事系统或脚本批量同步组织数据时，使用拥有 `department.manage` 权限的受限 API Key（或管理员会话），先调用校验接口检查全量数据，通过后再提交执行接口写入。

```prompt
我们需要写一个同步脚本，把人事系统导出的新部门和成员名单批量导入到系统里。导入前先整体检查有没有错，全都没问题再一次写入；有任何错误就中止并输出错误明细。
```

导入分为两步：先调用 `POST /api/departmentPro/imports/validate`（只检查不写入），确认 `valid: true` 后再调用 `POST /api/departmentPro/imports` 执行单事务写入。服务端只接收 JSON，若源数据使用中文列值（如「主部门」「是」），调用方需在提交前映射为英文枚举值（`kind: 'primary' | 'secondary'`、`head: 'yes' | 'no'`、`startedOn: 'YYYY-MM-DD'`）。

请求体示例（沿用「研发中心/数据平台部」组建场景）：

```json title="请求体 · POST /api/departmentPro/imports/validate 与 /api/departmentPro/imports"
{
  "departments": [
    { "row": 2, "path": "研发中心/数据平台部" },
    { "row": 3, "path": "研发中心/数据平台部/数据开发组" },
    { "row": 4, "path": "研发中心/数据平台部/数据治理组" },
    { "row": 5, "path": "生产中心/苏州工厂" }
  ],
  "members": [
    {
      "row": 2,
      "username": "wujunjie",
      "name": "吴俊杰",
      "path": "研发中心/数据平台部",
      "position": "部门经理",
      "kind": "primary",
      "head": "yes",
      "startedOn": "2026-12-16"
    },
    {
      "row": 3,
      "username": "zhangweidong",
      "name": "张卫东",
      "path": "研发中心/数据平台部",
      "position": "数据工程师",
      "kind": "secondary"
    },
    {
      "row": 4,
      "username": "sunyuhang",
      "name": "孙宇航",
      "path": "研发中心/数据平台部/数据开发组",
      "position": "组长",
      "kind": "primary",
      "head": "yes",
      "startedOn": "2026-12-16"
    }
  ]
}
```

校验接口 `200` 响应包含 `valid`、`issues`（含 `sheet`、`row`、`column`、`value`、`code`、`params`）、`warnings`、`issueCountBySheet`、`skippedCount` 与 `summary`（含 `newDepartments`、`newPositions`、`joins`、`primaryChanges`、`leaderChanges`、`positionChanges`、`startChanges`、`unchanged`）。在管理页面中，`issues` 与 `warnings` 逐条渲染为错误表和提醒卡片：

![原型示意：导入校验存在错误时，界面按工作表、行、列、内容和问题逐条呈现 issues，并在下方展示 warnings 提醒](/assets/manual/foundation/departments-pro/03-import-errors.png)

限制与执行保护：

- 单次请求最多 **2,000 个部门、20,000 行成员**，超出数组上限返回 `400 IMPORT_LIMIT_EXCEEDED`；JSON 请求体上限 **10 MB**，超出返回 `413 BODY_TOO_LARGE`。
- 执行接口 `POST /api/departmentPro/imports` 会在写锁内重新完整校验；若期间数据变化产生新错误，返回 `400 IMPORT_INVALID` 并在 `metadata.issues` 中附带前 1,000 条问题及总数，整笔事务不写入任何数据。

**完成的标志**：提交含错数据时校验接口返回 `valid: false` 与完整 `issues`，执行接口返回 `400 IMPORT_INVALID` 且数据库零写入；提交合法数据时执行接口返回 `200` 与 `summary`，新部门与成员立即生效。

### 查询直属上级

**目标与前提**：服务端业务（如审批或任务流转）需要优先按直属上级找人，并在成员未设直属上级或企业版停用时平滑回落到部门上级。

```prompt
提交合同审批时，如果发起人配置了直属上级就先找直属上级，连续找两级；没配直属上级或者系统没启用企业版时，就自动改按部门上级找。
```

企业版不新增独立查询 Token，业务代码继续调用社区版的 `departmentQueryServiceToken.superiorsOf`，将 `type` 设为 `'direct'`：

```ts title="server/services/approval-superiors.ts"
import { departmentQueryServiceToken } from '@nocobase/app-plugin-department/server/tokens';

const queries = container.resolve(departmentQueryServiceToken);
const result = await queries.superiorsOf([initiatorId, peerId], {
  levels: 2,
  type: 'direct',
  connection,
});

for (const [uid, entry] of Object.entries(result)) {
  // entry.levels[0] 为第 1 级上级数组，entry.levels[1] 为第 2 级上级数组
  // entry.fallback 说明本次是否发生回落
  console.log(uid, entry.levels, entry.fallback);
}
```

每个用户的返回项包含 `fallback` 字段，用于区分三种状态：

| `fallback` 值 | 含义 |
| --- | --- |
| `null` | 企业版已启用且该成员设置了有效的直属上级，按直属上级解析 |
| `'noDirectSuperior'` | 企业版已启用，但该成员未设直属上级（或已暂停），正常回落到部门上级 |
| `'directSourceUnavailable'` | 企业版未启用，未注册 `direct` 边来源，自动回落到部门上级 |

通用人员范围 `department.subjectSuperiors` 在参数为 `{ level: 1, type: 'direct' }` 时采用同一回落逻辑，消费方无需根据企业版启停状态编写两套分支代码。

**完成的标志**：启用企业版时，设了直属上级的成员返回其直属上级且 `fallback: null`，未设者回落部门上级且 `fallback: 'noDirectSuperior'`；停用企业版后两类成员均回落部门上级且 `fallback: 'directSourceUnavailable'`。

### 读取某人的汇报链

**目标与前提**：在自定义页面、CLI 或只读 Agent Run 中读取某位成员完整的向上汇报图数据（同时包含部门上级实线边与直属上级虚线边）。

```prompt
我想在命令行或只读任务里查看某位成员完整的向上汇报链，包括经过了哪几个人、有多少级以及哪些是直属上级。
```

调用 `GET /api/departmentPro/users/{userId}/reportingChain`（需要 `department.read` 权限，支持 CLI 派生命令与 `runToken` 只读调用；不分页、不截断）：

```json title="200 OK · GET /api/departmentPro/users/u_xiaozimo/reportingChain"
{
  "data": {
    "subjectId": "u_xiaozimo",
    "nodes": [
      {
        "id": "u_xiaozimo",
        "name": "萧子墨",
        "username": "xiaozimo",
        "disabled": false,
        "positionName": "质检员",
        "departmentName": "苏州工厂",
        "isLeader": false,
        "level": 0,
        "isDirectSuperior": false
      },
      {
        "id": "u_hanlixin",
        "name": "韩立新",
        "username": "hanlixin",
        "disabled": false,
        "positionName": "厂长",
        "departmentName": "苏州工厂",
        "isLeader": true,
        "level": 1,
        "isDirectSuperior": false
      },
      {
        "id": "u_liangjing",
        "name": "梁静",
        "username": "liangjing",
        "disabled": false,
        "positionName": "部门经理",
        "departmentName": "测试部",
        "isLeader": true,
        "level": 1,
        "isDirectSuperior": true
      }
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

其中 `stats.people` 为不含本人的上级人数，`stats.dashed` 为直属上级边数，`brokenEdges` 表示遇历史环安全断开的边数。该响应结构直接对应汇报关系页的画布与统计条：

![原型示意：汇报关系页展示萧子墨的向上汇报链，节点、实线/虚线边以及「往上 3 级到顶 · 5 人 · 3 条虚线汇报」与 reportingChain 接口字段一一对应](/assets/manual/foundation/departments-pro/13-reporting-chart.png)

**完成的标志**：接口返回完整 `nodes`、`edges`、`stats` 与 `brokenEdges`，不存在账号返回 404，统计数字与画布展示一致。

### 处理被暂停的直属上级

**目标与前提**：企业版曾短暂停用，期间管理员在社区版修改了部门负责人或主部门，重新启用企业版后部分直属上级因构成循环汇报被自动暂停，或库中存在历史纯部门环，需要排查并清理。

```prompt
重新启用企业版后，系统提示有直属上级因为循环汇报被暂停了。请帮我查出所有冲突链路，修完后重新校验确认没有残留。
```

1. 调用冲突列表接口 `GET /api/departmentPro/directSuperiors/conflicts`（需 `department.read`），支持 `page` 与 `pageSize ≤ 50`，返回两类冲突（`chain` 按当前实时数据计算）：
   - `kind: 'suspendedDirect'`：因混合环被暂停的直属上级边，带 `userId`、`userName`、`superiorId`、`superiorName`、`suspendedAt` 与 `chain`。
   - `kind: 'departmentCycle'`：仅由部门负责人与主部门构成的历史纯部门环，带 `chain`。
2. 修复冲突：
   - 对 `suspendedDirect`：管理员在编辑成员中移除该暂停的直属上级，或者先调整相关主部门/负责人后保留该边并保存（保存时服务端会按新草稿重新校验，无环即清空暂停字段恢复生效，仍有环则返回 `400 REPORTING_CYCLE`）。
   - 对 `departmentCycle`：修改环上任一成员的主部门或部门负责人即可拆环。
3. 修复后可调用 `POST /api/departmentPro/directSuperiors/revalidate`（需 `department.manage`）重跑对账，返回 `{ data: { removed, suspended, departmentCycles } }`。注意 `revalidate` 只会新增暂停，**不会自动恢复**已暂停的边。

**完成的标志**：修复相关成员后调用 `revalidate` 返回 `departmentCycles: 0` 且冲突列表不再列出已解决的条目。

## 重要原理与实现

### 导入的校验与事务

- **客户端解析、服务端校验**：Excel 模板生成、`.xlsx` 文件读取以及「下载标好错误的文件」均在浏览器端完成（标注文本写回单元格时对 `= + - @` 开头的值自动加前导单引号以防公式注入），服务端不落盘文件，仅接收 JSON 并在写锁内整体校验。
- **路径匹配与部门新建**：「部门」工作表可按任意行序提交，服务端按路径深度逐段匹配活动部门，已存在路径原样复用，不存在的末段按文件顺序新建，上级不存在且不在表内时报 `PARENT_NOT_FOUND`。成员行引用的部门必须已存在或由「部门」表新建，不再隐式建部门。
- **只新建和补充与已有任职更新**：已有部门不改名、不移动、不删除，不结束任何既有任职；对同一人同一部门已有进行中任职的行，职位与开始日期仅在填写时更新，负责人按 `yes` / `no` 设置或取消（空不变）；标为 `primary` 时切换主部门并将原主部门降为兼任。
- **单事务提交**：校验阶段将所有变更作用到内存草稿并与导入前对比，仅本次**新出现**的循环汇报或主部门不变量问题阻止导入；全部通过后在同一事务内批量写入，并同步更新 `user.departmentId` 及在提交后发布权限刷新通知。

### 直属上级与部门上级的解析

- 部门上级（实线）与直属上级（虚线）在模型中并存。
- 当 `superiorsOf` 或人员范围 `department.subjectSuperiors` 以 `type: 'direct'` 解析时，逐级判定：某人存在未暂停的直属上级则取直属上级，否则取部门上级；向上追溯下一级时对每个上级继续套用同一规则。
- 处于暂停状态（`suspendedAt` 非空）的直属上级行仍保留在表中，但不参与 `superiorsOf`、汇报图绘制、成环快照和候选灰显。

### 混合循环汇报的检测

- 服务端在所有写操作（社区版与企业版共享同一改动入口）中，将「部门上级边 ∪ 未暂停的直属上级边」合并为同一张有向图，在草稿上运行强连通分量检测。
- 只有**本次新增的边**（按起点、终点、边类型三者比较）落在环上时才拒绝写入，返回 `400`、`code: FAILED_PRECONDITION`、`reason: REPORTING_CYCLE`，并在 `metadata.chain` 中给出完整链路。写入前库中已存在的历史环不会阻止无关写入，拆环操作总能正常保存。
- 在查询上级（`superiorsOf`）、人员范围解析和绘制汇报关系图时，算法按已访问集合安全停止或断边（计入 `brokenEdges`），避免死循环或请求超时。

### 升级、降级与重新启用

| 生命周期阶段 | 系统行为 |
| --- | --- |
| 社区版升级企业版 | 迁移新建空的 `departmentDirectSuperiors` 表，追加两个页签与扩展区块；不改写社区版数据、角色和菜单；未设直属上级前所有上级结果不变 |
| 企业版降级 / 停用 | 企业版页签、菜单副本、导入按钮、汇报线区与 `direct` 边来源自动注销；`departmentDirectSuperiors` 表数据保留但不生效，`type: 'direct'` 回落部门上级并标 `fallback: 'directSourceUnavailable'`；已导入的部门与成员照常使用 |
| 重新启用企业版 | 每次启动在社区版写锁与单事务内执行有限轮次对账：① 清理停用期间已被删除账号涉及的直属边；② 对混合环上的直属边标记 `suspendedAt` / `suspendedReason = 'cycle'`（保留数据不自动恢复），并写审计与日志；③ 存在纯部门环时仅在冲突列表实时列出，不阻断启用。停用期间无改动则全部直属上级原样恢复 |

### 接口与错误处理

企业版在 `/api/departmentPro` 下新增 6 个接口，鉴权顺序与社区版一致（先认证授权、再校验入参）：

| # | 方法 | 路径 | operationId | 权限 | 用途 |
| --- | --- | --- | --- | --- | --- |
| 1 | GET | `/api/departmentPro/users/{userId}/superiorCandidates` | `departmentProListSuperiorCandidates` | `read` | 直属上级候选列表（带 `blockedReason: 'self' \| 'cycle'` 与 `chain`） |
| 2 | GET | `/api/departmentPro/users/{userId}/reportingChain` | `departmentProGetReportingChain` | `read` | 向上汇报图完整数据（支持 CLI 与 `runToken`） |
| 3 | POST | `/api/departmentPro/imports/validate` | `departmentProValidateImport` | `manage` | 整份导入内容校验预览（不写入） |
| 4 | POST | `/api/departmentPro/imports` | `departmentProCreateImport` | `manage` | 重新校验后单事务执行导入 |
| 5 | GET | `/api/departmentPro/directSuperiors/conflicts` | `departmentProListDirectSuperiorConflicts` | `read` | 查询已暂停的直属上级与历史纯部门环（支持 CLI 与 `runToken`） |
| 6 | POST | `/api/departmentPro/directSuperiors/revalidate` | `departmentProRevalidateDirectSuperiors` | `manage` | 在写锁内重跑直属上级对账（只暂停不恢复，支持 CLI） |

- **`draft` 查询参数**：`departmentProListSuperiorCandidates` 接受可选的 `draft` JSON 字符串（上限 **2 KB**，包含当前编辑面板未保存的 `{ assignments: [{ departmentId, isPrimary, isLeader }] }`），使候选人成环灰显能即时反映草稿变更。
- **常见错误码处理**：

| 状态码 | reason | 触发场景与处理建议 |
| --- | --- | --- |
| 400 | `REPORTING_CYCLE` | 新增边构成实线或混合循环汇报（`code: FAILED_PRECONDITION`）；读取 `metadata.chain` 提示完整链路 |
| 400 | `IMPORT_INVALID` | 执行导入重检失败；读取 `metadata.issues`（截断至前 1,000 条并给总数）逐项修正后重试 |
| 400 | `IMPORT_LIMIT_EXCEEDED` | 超过 2,000 个部门或 20,000 行成员上限；拆分为多批文件导入 |
| 413 | `BODY_TOO_LARGE` | 导入 JSON 请求体超过 10 MB；拆分批次后重新提交 |
| 409 | `LOCK_TIMEOUT` | 批量导入或并发写入等待写锁超时；退避后重试 |

## AI 开发的约束与验证

### 应读取的 Skill 与契约

使用企业版能力前，让 Coding Agent 同时读取社区版 `nocobase-app-plugin-department` 与企业版 `nocobase-app-plugin-department-pro` 两个随包 Skill，核对导入模板枚举值、直属上级查询、`routes` 选项与降级行为。

### 必须保留的边界

- **禁止直接读写 `departmentDirectSuperiors` 表**：所有直属上级的增删改必须走社区版 `departmentReplaceAssignments`（经 `extensions.direct`）或企业版扩展点，以经过统一写锁、混合成环校验和审计；不要在业务代码里绕过接口直写该表。
- **不覆盖社区版路由或修改社区版表**：如需自定义企业版视图，使用 `routes` 选项、页面嵌入或 `eject`，保持社区版与企业版升降级互不影响。
- **消费上级结果必须处理 `fallback`**：调用 `superiorsOf(..., { type: 'direct' })` 的业务代码应能正确承接 `fallback` 为 `'noDirectSuperior'` 或 `'directSourceUnavailable'` 时的部门上级结果，不假设直属上级一定存在。

### 验证方法

通用开发协作与验收规范参阅[持续开发应用](../../../getting-started/develop-your-first-app.md#调整功能并继续迭代)与[测试与验收](../../developing-apps/testing-and-acceptance.md)。针对企业版接入，重点验证以下路径：

- **启用与停用切换**：分别在企业版启用和停用状态下，对「已设直属上级」与「未设直属上级」的两名成员调用 `superiorsOf(..., { levels: 1, type: 'direct' })` 及人员范围 `department.subjectSuperiors`，核对返回人员和 `fallback` 状态（`null` / `'noDirectSuperior'` / `'directSourceUnavailable'`）均符合预期。
- **导入原子性**：向 `POST /api/departmentPro/imports` 提交含至少一条错误的数据，确认返回 `400 IMPORT_INVALID` 且部门、职位、任职表均无新增记录；提交合法数据后确认按预期更新已有任职且不结束未列出部门的任职。
- **混合成环拦截**：构造实线与虚线混合环场景，确认候选接口返回 `blockedReason: 'cycle'`，绕过界面直接提交返回 `400 REPORTING_CYCLE` 且数据未变更。
- **重新启用对账与冲突展示**：停用企业版期间在社区版制造会与原直属上级成环的负责人改动，重新启用企业版后核对插件正常启动、冲突边被暂停且出现在 `/api/departmentPro/directSuperiors/conflicts` 中，移除该边并保存后冲突消失。

相关文档：[部门（社区版技术文档）](department.md)、[用户指南 › 部门（企业版）](../../../manual/foundation/departments-pro.md)、[权限管理](../authorization/permissions.md)。
