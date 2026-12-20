---
title: 组织架构与汇报关系
description: 接入企业版部门插件：了解它如何通过社区版扩展点接入，放置组织架构和汇报关系页面，查询直属上级与汇报链并处理回落，处理被暂停的直属上级，读取和导出变更记录，规划升级、降级与重新启用。
minimumEdition: enterprise
---

## 提供的能力

### 适用版本与前置条件

- **版本与包**：NocoBase 3 企业版，需要企业版授权，包 `@nocobase/app-plugin-department-pro`。插件不预装，企业版模板也不会自动注册它，需要在应用的客户端和服务端插件列表中注册后执行迁移，方法见[管理插件](../../developing-apps/manage-plugins.md)。
- **依赖社区版**：社区版 `@nocobase/app-plugin-department` 必须已注册并启用。企业版模板以默认模板为基础，用它创建的应用已包含社区版；已有应用或自定义应用缺少社区版时，要先接入。社区版的页面、数据范围、查询服务、组件和接口见[部门与成员](members.md)，本文只写企业版增加的部分。
- **权限不变**：企业版不新增权限资源、动作、数据范围或人员范围类型。组织架构、汇报关系和冲突列表属于 `department.read`；导入、直属上级、重新对账和变更记录（列表与导出）属于 `department.manage`。
- **用户与系统用户**：与社区版相同，「用户」指代表具体某个人的账号，服务账号、系统 API Key 等称为系统用户，定义见[部门与成员](members.md#适用版本与前置条件)。
- **界面操作**：管理员的操作步骤见[组织架构与汇报关系用户指南](../../../manual/foundation/departments/org-chart-and-reporting.md)。

### 企业版如何扩展社区版

企业版只通过社区版导出的扩展点接入，不改社区版的表结构、数据范围 key、路由 id 或接口：

| 能力 | 企业版提供什么 | 接入方式 |
| --- | --- | --- |
| 直属上级 | 新表 `departmentDirectSuperiors`（人对人、有序，可暂停） | 服务端 `departmentExtensionsToken.superiorEdges` 登记 `direct` 上级边来源 |
| 编辑成员的汇报线区 | 部门上级（只读）与直属上级 | 客户端 `memberEditorSections`；服务端 `memberEditor` 扩展段，随社区版保存接口在同一事务写入 |
| 数据导入 | 成员列表的 **从 Excel 导入** 按钮与面板；导入校验与执行接口，用法见[通过接口导入部门和成员](members.md#通过接口导入部门和成员企业版) | 客户端 `memberListActions`，面板挂在社区版成员页的通用子路由下 |
| 账号删除联动 | 删除指向被删账号的直属上级 | 服务端 `onUserRemoved` |
| 组织架构、汇报关系 | 两个页面，追加到社区版的 **部门管理** 设置分组 | 客户端路由，降级时随插件注销消失 |
| 变更记录 | 新表 `departmentChangeLogs` 记录部门、成员、负责人、职位、直属上级和导入的改动；**变更记录** 页面与 CSV 导出 | 服务端接收社区版的目录变更通知，在同一事务内写入记录；页面是第三个客户端路由，设置页沿用 **部门与成员** 页面权限，页面本身还要求 `department.manage` |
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

组织架构图的根节点使用应用的显示名称（应用 `package.json` 中的 `displayName`，通过公开配置 `app.displayName` 提供）；未设置时显示「组织架构」。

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

**完成的标志**：「人事」菜单下出现组织架构；从客户端和服务端插件列表移除企业版后，这个菜单项和标签页消失，没有失效链接。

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
帮我看看质检员 member1042 往上的汇报关系，一共几级、有哪些人。
```

```http
GET /api/departmentPro/users/u_1042/reportingChain
```

```json
{
  "data": {
    "subjectId": "u_1042",
    "nodes": [
      { "id": "u_1042", "name": "Member 1042", "username": "member1042", "disabled": false, "positionName": "Quality Inspector", "departmentName": "Plant Operations", "isLeader": false, "level": 0, "isDirectSuperior": false },
      { "id": "u_0311", "name": "Member 0311", "username": "member0311", "disabled": false, "positionName": "Plant Manager", "departmentName": "Plant Operations", "isLeader": true, "level": 1, "isDirectSuperior": false },
      { "id": "u_0207", "name": "Member 0207", "username": "member0207", "disabled": false, "positionName": "Quality Manager", "departmentName": "Quality Assurance", "isLeader": true, "level": 1, "isDirectSuperior": true }
    ],
    "edges": [
      { "from": "u_1042", "to": "u_0311", "kind": "department" },
      { "from": "u_1042", "to": "u_0207", "kind": "direct" }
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
- 也可以用命令行或 Run 凭证调用。Run 凭证的结果取 Agent 被授予的动作与发起者本人权限的交集，任一方缺少 `department.read` 时被拒（403）。

![Alice Wood 的汇报关系图：工具条「3 levels up · 3 people · 2 dashed lines」对应接口返回的 stats](/assets/manual/foundation/departments-pro/13-reporting-chart.png)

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

### 读取和导出变更记录

**目标与前提**：需要按操作人、日期或类型查部门目录的改动，或由 Agent 只读核对某次调整。调用方有 `department.manage`。界面操作见[查看变更记录](../../../manual/foundation/departments/org-chart-and-reporting.md#查看变更记录)。

```prompt
帮我查一下 12 月 17 日到 18 日职位有哪些改动、是谁改的。
```

```http
GET /api/departmentPro/changeLogs?dateFrom=2026-12-17&dateTo=2026-12-18&opType=job&page=1&pageSize=20
```

```json
{
  "data": [
    {
      "id": "…",
      "version": "1287",
      "seq": 1,
      "occurredAt": "2026-12-18T20:30:00.000Z",
      "type": "job",
      "action": "job.rename",
      "actor": { "id": "u_morgan", "name": "Morgan Hayes", "username": "morgan.hayes" },
      "subjectId": "pos_marketing",
      "details": {
        "v": 1,
        "position": { "id": "pos_marketing", "name": "Marketing Specialist" },
        "from": "Growth Marketing Specialist",
        "to": "Marketing Specialist"
      }
    }
  ],
  "meta": { "page": 1, "pageSize": 20, "total": 2, "asOf": "1290", "timeZone": "America/New_York", "today": "2026-12-20" }
}
```

（ID 和版本号为示意；`data` 只节选了一项，`meta` 省略了 `typeCounts` 和 `hasAny`。）

- 最新的在前；同一次写入产生的几条记录共用 `version`，`seq` 从条数倒数到 1，所以只有一条时为 1。`type` 取 `dept`、`member`、`head`、`job`、`reporting`、`import`，`action` 是带类型前缀的具体动作，如 `job.rename`。`job` 和 `job.*` 是接口与存储中的值，不随界面文字变化；界面和导出文件中，这一类在英文下显示为 Job Title，中文下显示为「职位」。`details` 按 `action` 记录改动内容，人名、部门路径和职位名是改动当时的值。
- `operator` 按记录里的操作人姓名或账号做不区分大小写的匹配；`operatorId` 只取某个账号的记录，优先于 `operator`，系统自动校正的记录为 `system`。账号候选用 `GET /api/departmentPro/changeLogOperators?q=…`，已删除的账号带 `current: false`。
- `dateFrom`、`dateTo` 是 `YYYY-MM-DD`，含两端，按服务器时区 `meta.timeZone` 计算；`opType` 可以重复或用逗号分隔。
- 第一页返回的 `meta.asOf` 固定了这次读取的快照，翻后续页时原样传回，期间新提交的记录不会让分页错位。**变更记录** 页面默认每页 20 条；接口的 `pageSize` 最大 500。
- 只读核对用这个列表接口分页即可。导出接口是给浏览器下载文件用的，见[变更记录导出](#变更记录导出)。

**完成的标志**：返回的 `meta.total` 与页面在相同条件下显示的匹配条数一致，每条的操作内容与页面一致。

## 重要原理与实现

### 直属上级与部门上级的解析

- 直属上级是人对人的有序关系，每人最多 10 位，只能是未删除的用户，不能是系统用户或本人。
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
| 企业版 → 社区版 | 标签页、菜单副本、导入按钮、汇报线区和 `direct` 上级边来源消失；直属上级数据保留但不参与计算，`type: 'direct'` 回落部门上级并标 `directSourceUnavailable` |
| 停用期间 | 社区版写入不知道直属上级：删除账号不会清理直属上级，改负责人或主部门也不做混合成环校验 |
| 重新启用 | 启动时在社区版的写锁内对账一次，完成后才登记 `direct` 上级边来源：删除指向已删除账号的直属上级；暂停位于环上的直属上级；只由部门上级构成的环只列入冲突列表，不阻止启用 |

对账每轮至少暂停一条直属上级，因此一定会在有限轮内结束，不会长时间占用写锁。停用期间没有改动时，对账结果为空，数据与停用前完全相同；第二次重启的对账同样为空。

### 变更记录导出

导出生成的是应用私有存储里的临时文件，不在请求里直接返回 CSV：

1. `POST /api/departmentPro/changeLogExports` 提交筛选条件和 `locale`，返回 201，带 `id`、`expected`（将写入的行数）、`asOf` 和 `downloadUrl`。条件、语言和快照在这时固定，之后的新记录不进入文件。
2. 轮询 `GET /api/departmentPro/changeLogExports/{exportId}`。`state` 依次为 `preparing`、`generating`（`written` 为已写行数），只有 `ready` 表示整个文件已写完并校验，此时带 `expiresAt`；`failed`、`canceled`、`expired` 带 `errorCode`。
3. `ready` 后用同一会话或同一 Key 请求 `downloadUrl`（`…/{exportId}/file`），得到 `department-changelog-YYYY-MM-DD.csv`：带 BOM 的 UTF-8、CRLF 换行、五列（时间、操作类型、操作人、账号、操作内容）全部加引号，以 `=`、`+`、`-`、`@` 等开头的内容前加 `'`，避免被表格软件当作公式。
4. `POST …/{exportId}/cancel` 取消正在生成或已就绪的导出并删除文件。只有创建者能用创建时的会话或 Key 取消自己的导出；这个接口不检查 `manage`，失去 `manage` 后仍可取消自己的导出。

生命周期规则：

- 文件只属于发起导出的账号和发起时的会话或 Key，`ready` 后 15 分钟过期。
- 每个账号同一时间只能有一个导出在生成，再发起返回 409 `EXPORT_IN_PROGRESS`；每个账号只保留一份当前文件，新建导出会让上一份文件失效。
- 下载过程中每段数据发出前都会重新检查导出状态和调用者的凭证与 `manage` 权限；退出登录、Key 被撤销、失去 `manage`、取消、被替换或过期后文件不再提供，已发出的数据无法收回。失去 `manage` 或会话结束会让导出直接结束，恢复权限后也不会找回文件。
- 应用没有配置私有磁盘（`visibility: 'private'` 且不带 `url`，见[文件存储](../../framework/file-storage.md#配置磁盘)）时，创建导出返回 503 `EXPORT_STORAGE_UNAVAILABLE`。
- 页面上的 **导出** 按这套流程工作：轮询到 `ready` 后自动开始下载，提示「已生成 N 条变更记录，开始下载」并提供 15 分钟内的 **重新下载**。这条提示只表示文件已生成、下载已开始，浏览器是否落盘以浏览器为准。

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
| GET | `/api/departmentPro/changeLogs` | `departmentProListChangeLogs` | manage | 变更记录列表 |
| GET | `/api/departmentPro/changeLogOperators` | `departmentProListChangeLogOperators` | manage | 操作人候选 |
| GET | `/api/departmentPro/changeLogDays` | `departmentProListChangeLogDays` | manage | 某月（`month=YYYY-MM`）有记录的日期，用于日历圆点 |
| POST | `/api/departmentPro/changeLogExports` | `departmentProCreateChangeLogExport` | manage | 创建导出 |
| GET | `/api/departmentPro/changeLogExports/{exportId}` | `departmentProGetChangeLogExport` | manage | 导出状态 |
| GET | `/api/departmentPro/changeLogExports/{exportId}/file` | `departmentProDownloadChangeLogExport` | manage | 下载导出文件 |
| POST | `/api/departmentPro/changeLogExports/{exportId}/cancel` | `departmentProCancelChangeLogExport` | 创建者本人（原会话或原 Key），不需 manage | 取消导出 |

候选接口的 `draft` 参数是当前编辑面板未保存的主部门与负责人（JSON：`{ assignments: [{ departmentId, isPrimary, isLeader }] }`，不超过 2 KB），让灰显基于未保存的修改。可选的 `departmentId` 把候选限定为该部门及其下级部门的现有成员，`unassigned=true` 只列出未分配的人；带搜索词时在所有部门里查找。编辑成员面板的 **选择直属上级** 弹窗用这两个参数按部门浏览，从此人的主部门开始。

| 状态 | reason | 何时出现 | 怎么处理 |
| --- | --- | --- | --- |
| 400 | `REPORTING_CYCLE` | 普通保存（编辑成员保存直属上级、改主部门或负责人，部门信息改负责人或上级等）会形成循环汇报；`code` 为 `FAILED_PRECONDITION` | 按 `metadata.chain` 调整 |
| 400 | `IMPORT_INVALID` | 执行导入时重新校验发现问题，包括导入后会新出现的循环汇报 | 读取 `metadata.issues`，修正后从校验接口重新开始 |
| 400 | `IMPORT_LIMIT_EXCEEDED` | 超过 2,000 个部门或 20,000 行成员 | 分批导入 |
| 413 | `BODY_TOO_LARGE` | 请求体超过上限 | 缩小请求 |
| 409 | `LOCK_TIMEOUT` | 其他人正在修改部门 | 稍后重试 |
| 400 | `INVALID_INPUT` | 直属上级超过 10 位、`draft` 过长等 | 按 `message` 修正 |
| 409 | `EXPORT_IN_PROGRESS` | 这个账号已有一个导出在生成 | 等它结束或取消后再导出 |
| 503 | `EXPORT_STORAGE_UNAVAILABLE` | 应用没有配置私有磁盘 | 配置私有磁盘后再导出 |
| 410 | `EXPORT_NOT_READY` | 下载时文件未就绪、已过期、被替换或取消，或导出已结束 | 重新导出 |
| 403 | `AUTHORIZATION_DENIED` | 缺少 `department.read` / `manage`；`error.status` 为 `PERMISSION_DENIED` | 授予相应权限 |

## AI 开发的约束与验证

### 应读取的 Skill 与契约

让 Agent 先读社区版 Skill `nocobase-app-plugin-department`，再读企业版 Skill `nocobase-app-plugin-department-pro`。后者说明导入模板格式与限制、直属上级与 `type: 'direct'`、页面选项和降级行为。升级插件后重新读取，核对路由 id、operationId 和 `fallback` 取值是否变化。

### 必须保留的边界

- 不在应用代码里直接读写直属上级表，统一通过社区版保存接口的 `extensions.direct`、企业版接口或扩展点。
- 消费上级时处理 `fallback`，不要假设企业版一定启用，也不要把 `noDirectSuperior` 当成错误。
- 导入先调用校验接口，执行接口失败时以 `IMPORT_INVALID` 中的问题为准，不要拆成多次请求绕过整体校验。
- 不覆盖社区版的路由、表或数据范围 key；企业版的页面放在社区版的设置分组或应用菜单中。
- 读取变更记录用列表接口分页并传回 `asOf`，不要为了读数据调用导出接口；导出文件只给发起者的浏览器下载。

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
