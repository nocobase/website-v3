---
title: 数据模型
description: NocoITAM 的数据表、主要字段和取值，记录之间如何关联，以及如何加字段和加表。
---

本页说明 NocoITAM 的数据表和主要字段，以及修改数据模型的方法。数据表在 `database/main/migrations/` 的迁移中定义；`server/providers/itam/collections.ts` 列出授权看到的每张表的字段和操作。

总体约定：

- **主键**：`id` 是字符串。运行中新建的记录使用 UUID；种子数据中的记录使用可读的 id，例如 `cat-laptop`、`loc-hq`。
- **关联**：记录之间用 id 字段关联，例如 `modelId`、`locationId`，数据库中没有外键约束，由服务保证关联完整。
- **公共字段**：大多数表有 `createdById`、`createdAt` 和 `updatedAt`；设备、库存、授权和各类单据还有负责人 `ownerId`。
- **状态**：设备、采购单、维修单、盘点任务和报废单的状态只通过生命周期流转改变，流转定义在 `server/lifecycles/` 中，每次流转都有记录。
- **扩展字段**：分类的 `fieldTemplate` 定义这一类资产的扩展字段，值保存在设备、库存和授权的 `attributes` 中；型号的 `attributes` 是新设备的默认值。
- **成本字段**：价格、账面价值等字段只对有权查看的角色返回，下表中标为成本字段。
- **数据库**：默认使用 SQLite（`storage/itam.sqlite`），也支持 PostgreSQL 和 MySQL。

## 数据表

**主数据**

| 表 | 内容 | 主要字段 |
| --- | --- | --- |
| `categories` | 分类，树形 | `parentId`；`appliesTo` 资产类型：`device` 设备、`accessory` 配件、`consumable` 耗材、`component` 组件、`entitlement` 授权；`requiresSerial`、`assignableToPerson`；折旧、保修、更换和盘点周期；`fieldTemplate` 扩展字段 |
| `models` | 型号 | `categoryId`、`manufacturerId`、`code` 编码、`specification`、图片、`warrantyMonths`、`releaseDate`、`eolDate`、`eosDate`、`attributes` |
| `softwareProducts` | 软件产品 | `manufacturerId`、`categoryId`、`deliveryMethod`、`website` |
| `manufacturers` | 制造商 | `website`、`supportUrl`、`supportPhone`、`supportEmail` |
| `vendors` | 供应商 | `types`、联系人、电话、邮箱、地址、官网 |
| `locations` | 位置，树形 | `parentId`、`type`、`address` |
| `departments` | 部门，树形 | `parentId`、`managerId`、`positions` 职位列表 |
| `onboardingKits` | 入职配置 | `departmentId`、`position`、`items`（型号、分类或软件产品及数量） |
| `people` | 人员 | `employeeNo`、`email`、`departmentId`、`position`、`locationId` 办公位置、`userId` 关联登录用户、`employmentStatus`：`pending` 待入职、`active` 在职、`left` 已离职；`hireDate`、`leaveDate`、`onboardingOwnerId` 入职负责人 |

**资产**

| 表 | 内容 | 主要字段 |
| --- | --- | --- |
| `devices` | 设备，一物一记录 | `deviceNo`、`serialNo`、`modelId`（及从型号带出的 `categoryId`、`manufacturerId`）；`status`：`inStock` 库存中、`inUse` 使用中、`onLoan` 借出中、`inRepair` 维修中、`retired` 已停用、`pendingDisposal` 待报废、`disposed` 已报废、`lost` 已丢失；`ownership`：`owned` 自有、`leased` 租赁、`borrowed` 借用、`byod` 员工自带；`assigneeType`、`assigneeId` 分配给人员、位置或设备；预留和借出的到期日；`locationId`、`departmentId`、`vendorId`、`purchaseOrderId`；`warrantyEndDate`、`plannedReplacementDate`、`lastAuditedAt`；成本字段 `purchasePrice`、`bookValue`、`depreciatedAmount` |
| `stockItems` | 配件、耗材和组件，一批一记录 | `kind`：`accessory`、`consumable`、`component`；`categoryId`、`modelId`、`locationId`；`totalQuantity`、`usedQuantity`、`minimumQuantity` 最低水位 |
| `stockHoldings`、`stockMovements` | 库存在谁手上，以及每次入库、发放、收回和调整 | `holderType`、`holderId`、`quantity`；流水的 `type` 和来源 |
| `entitlements` | 授权，永久授权和订阅在同一张表 | `kind`：`perpetual` 永久、`subscription` 订阅；`softwareProductId`；`licensingModel`：`perUser` 按用户、`perDevice` 按设备、`site` 站点许可、`free` 免费；`seatCount`、`assignedCount`、`complianceStatus`：`compliant` 合规、`overAllocated` 超量、`idle` 闲置；`productKey`（查看需单独授权）；`startDate`、`expiryDate`、`maintenanceExpiryDate`；订阅的 `billingModel`、`billingCycle`、`autoRenew`；成本字段 `unitPrice`、`annualCost` |
| `entitlementSeats` | 席位分配 | `entitlementId`、`holderType`（人员或设备）、`holderId`、`account`、分配和释放时间 |

**业务单据**

| 表 | 内容 | 主要字段 |
| --- | --- | --- |
| `purchaseOrders` | 采购单 | `orderNo`、`reason`、`ownerId` 负责人、`departmentId`、`vendorId`、`neededBy`、`expectedAt`；`status`：`draft` 草稿、`pendingApproval` 审批中、`approved` 已批准、`rejected` 已拒绝、`ordered` 已下单、`partiallyReceived` 部分到货、`completed` 已完成、`cancelled` 已取消；成本字段 `estimatedTotal` |
| `purchaseOrderLines`、`purchaseReceipts` | 采购明细和每次到货 | 明细的 `itemType`、`modelId` 或 `softwareProductId`、`quantity`、`receivedQuantity`、成本字段 `unitPrice`；到货生成的设备、库存或授权 |
| `approvals` | 采购单和报废单的审批 | `subjectType`、`subjectId`、`amount`、`approverIds`、`status`：`pending`、`approved`、`rejected`、`withdrawn`；`comment` |
| `repairs` | 维修单 | `repairNo`、`deviceId`、`method`、`vendorId`、`faultCategory`、`faultDescription`、`result`：`inProgress`、`repaired`、`unrepairable`、`replaced`、`cancelled`、`scrapped`；报价和修还是换的建议；成本字段 `cost`、`quoteAmount` |
| `auditTasks`、`auditItems` | 盘点任务和每台设备的盘点结果 | 任务的 `scope`、`executorIds`、`status`；明细的账面与实际位置、使用人和状态，`result` 与 `resolution` |
| `disposals`、`disposalDevices` | 报废单和其中的设备 | `disposalNo`、`method`、`reason`、`status`：`draft`、`pendingApproval`、`approved`、`rejected`、`executed`；接收方、数据清除方式；成本字段 `bookValueTotal`、`proceeds`、`expenses` |

**记录的动态和附件**

| 表 | 内容 |
| --- | --- |
| `historyEvents` | 动态：每次操作、评论，以及来源（导入、定时任务、设备同步、AI 建议、资产管家提议） |
| `changeLogs` | 字段级的变更：旧值和新值 |
| `allocations` | 分配、借出、调拨、归还的每个期间 |
| `attachmentLinks`、`itamFiles` | 附件与记录的关联，以及文件信息；文件内容由文件插件保存在存储中 |
| `reminders` | 待办中“需要关注”的提醒，由每日维护重新计算 |

**其他数据表**

| 表 | 内容 |
| --- | --- |
| `itamSettings` | 键值形式的设置：资产管理设置的各项、业务指导、Agent 开关 |
| `numberSequences` | 各类编号的当前序号 |
| `managedDevices`、`deviceSyncRuns` | MDM 平台上报的设备记录（关联到台账设备），以及每次同步 |
| `deviceSyncConnections`、`deviceSyncDismissals`、`deviceSyncExemptions` | 在页面上保存的 MDM 连接（密钥加密），忽略的差异，以及不需要纳管的设备 |
| `itamAgentRuns` | 后台 Agent 的每次运行及其建议 |
| `itamPlans`、`itamPlanSteps` | 资产管家和 MDM 差异跟进提出、等人确认的计划及其步骤 |
| `receiptRuns`、`onboardingRuns` | 按送货单入库的每次读取，以及为新人挑选设备的每次运行 |
| `demoRecords` | 演示数据创建的记录，清除时据此删除 |

用户、角色、对话、技能、模型服务、通知、定时任务和生命周期流转的数据由 NocoBase 插件保存和管理，不在上表中。

## 修改数据模型

**先看扩展字段能不能满足**：只是想给某一类资产多记几项信息，例如笔记本的内存和硬盘，在**主数据 › 分类**中编辑这个分类的**扩展字段**即可，不需要改代码。字段类型有文本、数字、日期、单选和是 / 否，可以设为必填。已录入值的字段只能隐藏，不能删除。

需要改代码时，数据模型的改动都从数据库迁移开始：

- **迁移不可修改**：已经合并的迁移是历史记录，修正只能通过新的迁移。迁移要自包含，写明每个字段、索引，以及对应的 `down`；导出的 `name` 必须和文件名一致。
- **执行迁移**：运行 `pnpm nocobase db apply`，或重启 `pnpm dev`。迁移还没合并时，可以用 `pnpm nocobase db redo` 重做。
- **不要改生成的文件**：`database/main/collections/` 由迁移生成。
- **测试**：迁移要在真实数据库上测试 `up` 和 `down`。

迁移的写法见[建表与数据初始化](../../core/developing-apps/data-models-and-migrations.md)。

**加一个字段**，以给设备加一个字段为例：

1. **写迁移**：在 `database/main/migrations/` 中新建文件，文件名沿用已有的格式，用 `builder.alterCollection('devices', ...)` 加字段，在 `down` 中删除它。
2. **授权**：把字段加到 `server/providers/itam/collections.ts` 中这张表的 `fields`；是价格一类的字段，同时加到成本字段。已保存的角色授权写的是明确的字段列表，还要在 `server/providers/itam/reconcile-grants.ts` 的 `ADDED_FIELDS` 中登记，已有系统的角色才能看到新字段。
3. **接口**：在 `server/routes/itam/` 的接口校验（设备在 `device-schemas.ts`）和对应的服务中接受这个字段。
4. **页面**：在 `client/lib/itam/` 的字段定义和对应页面的表单、列表、详情中加上它。
5. **文案**：在 `client/locales/` 的 12 个语言文件中加上字段名称。
6. **导入**（可选）：要支持 CSV 导入，把字段加到 `server/providers/itam/imports.ts` 的 `IMPORT_SPECS`。
7. **测试**：接口要测已登录、未登录和无权限三种情况。

> [!NOTE]
> 删除或重命名字段时，还要写一个迁移更新已保存的角色授权。授权插件启动时会检查每条已保存的授权，引用了不存在的字段时应用无法启动。

**改状态和流转**：生命周期定义在 `server/lifecycles/` 中。已有记录引用了第 1 版定义，所以不要修改它；要改状态、流转或条件，新增一个版本，让新记录使用它。

**加一张表**：写迁移建表，在 `server/providers/itam/` 中写服务负责读写，在 `server/routes/itam/` 中加接口并自己做登录和权限检查。是一类新的业务对象时，还要把它加到 `collections.ts`、角色设置页可授权的操作中（`client/pages/settings/permission-workspace.ts`）和各语言文件中。这类改动涉及面较广，建议交给编程 Agent，让它以现有的某类对象为样板，按 `AGENTS.md` 找出所有要补的地方。
