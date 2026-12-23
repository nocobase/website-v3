---
title: 数据模型
description: NocoCRM 的数据表、字段和取值，记录之间如何关联，以及如何加字段、改选项和加表。
---

本页说明 NocoCRM 的数据表、字段、记录之间的关系，以及如何修改数据模型。字段的完整定义见仓库中的 `server/providers/crm/schema.ts`。

## 总体约定

- **表**：六类业务对象各一张表：`crmLeads`、`crmCompanies`、`crmContacts`、`crmOpportunities`、`crmTasks`、`crmApprovals`。
- **关联**：记录之间用 id 字段关联，数据库里没有外键约束，由 `CrmService` 保证关联完整。
- **字段定义**：写在 `schema.ts` 中，表单、列表、校验、接口文档和导入导出都由它生成。
- **自定义字段**：管理员在界面中给公司和联系人添加的字段，定义存在 `crmSettings` 的 `customFields` 行中，值以 JSON 存在记录的 `customFields` 字段中，不需要迁移；见[自定义字段](custom-fields.md)。
- **选项**：也写在 `schema.ts` 中，界面上不能增删；显示名称在 `client/locales/crm/` 中。商机阶段、审批主题、审批状态和商机联系人角色的名称，AI 另有一份，在 `server/locales/crm-ai/texts/` 中。
- **数据库**：默认使用 SQLite，也支持 PostgreSQL 和 MySQL。数据库中的表名和列名是下划线形式，例如 `crm_leads`、`owner_id`。

## 记录之间的关系

| 记录 | 关联到 | 字段 |
| --- | --- | --- |
| 联系人 | 公司 | `companyId` |
| 商机 | 公司、参与的联系人 | `companyId`、`contacts` |
| 审批 | 商机 | `opportunityId` |
| 任务 | 线索、公司、商机 | `leadId`、`companyId`、`opportunityId` |
| 线索 | 转化出的公司、联系人和商机 | `convertedCompanyId`、`convertedContactId`、`convertedOpportunityId` |
| 动态 | 任意一条记录 | `entity`、`recordId` |

## 业务对象

### 线索

线索（`crmLeads`）存储未经确认的潜在商机或潜在客户。

| 字段 | 说明 |
| --- | --- |
| `name`、`phone`、`email`、`linkedin`、`jobTitle`、`gender` | 联系人的姓名、电话、邮箱、LinkedIn、职位和性别 |
| `company`、`website`、`industry`、`employees`、`annualRevenue`、`currency`、`country`、`state`、`city`、`address`、`companyDescription` | 公司的名称、官网、行业、员工数、年营收及其币种、国家 / 地区、省 / 州、城市、详细地址和介绍 |
| `message`、`attachments` | 原始需求和附件 |
| `source` | 来源 |
| `status`、`invalidReason` | 状态：`新线索`、`跟进中`、`培育中`、`已转化`、`无效`；状态为 `无效` 时必填无效原因 |
| `pooledAt` | 进入公海的时间；`ownerId` 为空的线索在公海里 |
| `customFields` | 公司和联系人两组自定义字段的值，转化时分别带到公司和联系人上 |
| `convertedAt`、`convertedCompanyId`、`convertedContactId`、`convertedOpportunityId` | 线索转化的时间，以及转化出的公司、联系人和商机的 ID |

### 公司

公司（`crmCompanies`）存储有业务关系的组织或企业。

| 字段 | 说明 |
| --- | --- |
| `name`、`website`、`linkedin`、`industry`、`employees`、`annualRevenue`、`currency`、`country`、`state`、`city`、`address`、`description` | 公司的名称、官网、LinkedIn、行业、员工数、年营收及其币种、国家 / 地区、省 / 州、城市、详细地址和介绍 |
| `type` | 类型：`直客`、`合作伙伴`、`经销商`、`其他` |
| `source` | 来源 |
| `status`、`churnReason` | 状态：`潜在客户`、`已确认意向`、`成交客户`、`休眠客户`、`流失客户`；状态为 `流失客户` 时必填流失原因。线索转化出的公司为 `已确认意向`，公司有商机赢单时会变为 `成交客户` |
| `attachments` | 附件 |
| `customFields` | 自定义字段的值 |
| `signalsWatched`、`signalsCheckedAt` | 是否关注公司信号，以及最近一次检查时间 |

### 联系人

联系人（`crmContacts`）存储客户公司里的人。

| 字段 | 说明 |
| --- | --- |
| `name`、`phone`、`email`、`linkedin`、`jobTitle`、`gender` | 联系人的姓名、电话、邮箱、LinkedIn、职位和性别 |
| `companyId`、`employed`、`primary` | 所属公司、是否在职、是否为该公司的主要联系人 |
| `customFields` | 自定义字段的值 |
| `source` | 来源 |

### 商机

商机（`crmOpportunities`）存储正在推进或已经关闭的生意，跟踪从初步接触到成交的全过程。

| 字段 | 说明 |
| --- | --- |
| `name` | 商机名称 |
| `companyId` | 所属公司 |
| `contacts` | 所属公司的联系人及其在本商机决策中的角色：`决策`、`推动`、`评估`、`影响`、`使用`、`阻碍`、`其他` |
| `description`、`attachments` | 描述和附件 |
| `stage`、`lostReason`、`pauseReason`、`resumeAt`、`closedAt` | 阶段：`初步接触`、`需求确认`、`方案验证`、`方案报价`、`商务谈判`、`合同签署`、`赢单`、`输单`、`暂停`；阶段为 `输单` 时必填输单原因，为 `暂停` 时必填暂停原因，并可填写恢复日期；阶段变为 `赢单` 或 `输单` 时记下关闭日期 |
| `amount`、`currency`、`expectedCloseAt` | 金额、币种和预计成交日期；币种默认取系统设置的币种 |
| `source` | 来源 |
| `businessType` | 业务类型：`新业务`、`增购`、`交叉销售`、`续约`、`招投标`、`其他` |

### 任务

任务（`crmTasks`）存储待办事项。

| 字段 | 说明 |
| --- | --- |
| `name` | 任务标题 |
| `status` | 状态：`未完成`、`已完成`、`已取消` |
| `dueAt`、`completedAt` | 截止时间和完成时间 |
| `leadId`、`companyId`、`opportunityId` | 关联的线索、公司和商机 |
| `internalParticipants` | 参与的同事 |
| `description`、`result`、`attachments` | 描述、结果和附件 |

### 审批

审批（`crmApprovals`）存储针对某个商机的审批申请。

| 字段 | 说明 |
| --- | --- |
| `name` | 审批标题 |
| `opportunityId` | 所属商机 |
| `topic`、`description`、`attachments` | 主题、申请说明和附件；主题：`折扣`、`付款条款`、`合同条款`、`商务承诺`、`其他` |
| `approverId` | 做出决定的审批人；等待审批时为空，等谁审批由审批插件的待办任务决定 |
| `status` | 状态：`草稿`、`审批中`、`已通过`、`已拒绝`、`已撤回` |
| `decisionComment`、`submittedAt`、`decidedAt`、`statusChangedAt` | 审批意见、提交时间、审批时间，以及状态最近一次变化的时间 |
| `lifecycleVersion`、`lifecycleDefinition` | 早期版本留下的流程版本，不再使用 |

### 公共字段

六类对象都有下面这些字段，上面各表没有列出。每类对象还都有 `name` 字段，但含义各不相同，已在各表中分别说明。

| 字段 | 说明 |
| --- | --- |
| `id` | 主键，36 位的 UUID 字符串，不是自增数字 |
| `ownerId` | 负责人；只有线索可以为空 |
| `createdById`、`createdAt`、`updatedAt` | 创建人、创建时间和更新时间 |

### 共用的选项

- **来源**（线索、公司、联系人、商机）：`官网`、`营销`、`展会`、`搜索引擎`、`AI`、`客户推荐`、`员工推荐`、`合作伙伴`、`主动开发`、`其他`。
- **员工数**：`1-10`、`11-50`、`51-200`、`201-500`、`501-1000`、`1001-5000`、`5000+`。
- **行业**：23 个选项。
- **币种**：`USD`、`CNY`、`EUR`、`GBP`、`JPY`、`HKD`、`SGD`、`AUD`、`CAD`。

## 其他数据表

除了六类业务对象，NocoCRM 还有下面这些表，名称都以 `crm` 开头，保存动态、附件、设置、Agent 的改动计划、公司信号和 WhatsApp 等数据。用户、权限、邮件、定时任务和 Agent 本身的数据由 NocoBase 插件保存和管理，不在下表中。

| 表 | 内容 |
| --- | --- |
| `crmHistory` | 动态：字段变更、评论和回复、AI 建议卡片及其状态、邮件会话、WhatsApp 会话、公司信号 |
| `crmFiles`、`crmFileUploads` | 附件的文件信息及上传者；文件内容由 NocoBase 文件插件存到存储盘上；记录在 `attachments` 中按 id 引用这些文件，7 天未被引用的文件每天凌晨清理 |
| `crmSettings` | 键值形式的设置：`business` 行是业务设置和业务指导，`customFields` 行是自定义字段的定义，另有 Agent 开关、后台 Agent 的模型和指令、WhatsApp 应用密钥等 |
| `crmUserPreferences` | 每个人最近一次使用 NocoCRM 时的界面语言，打开页面时自动记录；系统在这个人不在时、以他的身份处理记录时使用 |
| `crmPlans`、`crmPlanRows` | Agent 提出、等人确认的改动计划及其中每一步操作 |
| `crmAiWatches` | 对话里让 Agent 启动的跟进、审批建议或任务准备，在完成前记在这里；完成后把结果发回这段对话，并删除这一行 |
| `crmSignals`、`crmSignalChecks` | 公司信号 Agent 找到的信号（`融资`、`扩张招聘`、`高管变动`、`重大动态`、`风险`）及每次检查的记录 |
| `crmWa*` | WhatsApp 的号码、联系人及其 WhatsApp 身份、会话、消息，以及收到的推送 |

## 邮件和 WhatsApp 如何关联到记录

- **邮件**：邮件本身保存在邮件插件的表中，不指向 NocoCRM 的记录。NocoCRM 每分钟读取一次各成员的邮箱，按会话在相关记录的动态中写一条 `mail` 记录：未转化的线索和联系人按邮箱地址匹配，公司按官网域名匹配；匹配到联系人时，他所在的公司和参与的商机上也会显示这段会话。从记录上发出的邮件，还会记为一条已完成的任务。
- **WhatsApp**：WhatsApp 联系人用 `leadId` 或 `contactId` 关联线索或联系人，转化时改为关联新的联系人；每段会话在动态中写一条 `whatsapp` 记录。

## 修改数据模型

数据模型的改动都从数据库迁移开始，规则如下：

- **迁移不可修改**：已经合并的迁移是历史记录，修正只能通过新的迁移。迁移要自包含，写明每个字段、索引，以及对应的 `down`；导出的 `name` 必须和文件名一致。迁移需要手写，没有生成命令。
- **执行迁移**：运行 `pnpm nocobase db apply`，或重启 `pnpm dev`。迁移还没合并时，可以用 `pnpm nocobase db redo` 重做。
- **不要改生成的文件**：`database/main/collections/` 由迁移生成。
- **测试**：迁移要在真实数据库上测试 `up` 和 `down`，参考 `tests/logic/ai-watches-migration.test.ts`。

迁移的写法见[建表与数据初始化](../../core/developing-apps/data-models-and-migrations.md)。

### 加一个字段

只是给公司或联系人加一个字段时，先看[自定义字段](custom-fields.md)能不能满足，不用改代码。需要写进代码时，以给商机加一个「合同编号」`contractNo` 为例：

1. **写迁移**：在 `database/main/migrations/` 中新建文件，文件名沿用已有的格式，例如 `202612010001_crm_opportunity_contract_no.ts`。在 `up` 中用 `builder.alterCollection('crmOpportunities', ...)` 加字段，在 `down` 中删除它，然后执行迁移。
2. **加字段定义**：在 `server/providers/crm/schema.ts` 的 `definitions.opportunities.fields` 中加上这个字段，写明类型、是否必填和选项；需要在列表中显示，再加到 `columns`。这一步做完，服务端校验、接口文档、新建和编辑表单、列表列和导入导出就都有了。
3. **业务规则**（可选）：字段之间的校验写在 `CrmService.save` 的商机分支中，抛出带错误码的 `CrmError`，并在文案中加上错误提示。
4. **详情页**：记录详情的信息区是手动排版的。在 `client/pages/crm-entity-detail.tsx` 商机的信息分组中加上这个字段；字段图标在 `client/components/crm/field-icons.tsx` 中。
5. **文案**：在 `client/locales/crm/index.ts` 的 `fields` 中加 `contractNo: ['Contract no.', '合同编号']`，再在其余 10 种语言的文件中各加一条。
6. **AI**（可选）：表单整理和商机跟进只填写固定列表中的字段。想让 AI 识别或更新这个字段，要把它加到 `opportunity-capture.ts` 和 `opportunity-evaluation.ts` 的字段列表中。线索转化也只复制列出的字段，见 `conversion.ts`。
7. **测试**：接口参考 `tests/logic/crm.test.ts`，表单和详情页参考 `tests/components/crm-form.test.tsx`。

权限不用改：销售角色对商机的授权覆盖所有字段，新字段自动包含在内。

### 改选项

来源、阶段、状态、类型等选项都写在 `schema.ts` 中，不需要迁移。增删选项时，同时修改字段定义中的选项、`defaultSettings.options`，以及 12 种语言文件中的选项名称。改的是商机阶段、审批主题或审批状态时，还要在 `server/locales/crm-ai/texts/` 的 12 个文件中改 AI 使用的名称（`stageNames`、`topicNames`、`statusNames`）。已有记录里的旧值不会自动改变，删除选项前要先处理这些记录。

商机联系人的角色是例外：它不在 `schema.ts` 中，而是分别写在服务端校验、表单、详情页和 AI 的提示词中，AI 使用的名称是 `roleNames`。改它时建议交给编程 Agent，找出所有用到的地方。

### 加一张表

先想清楚这张表是什么：

**只存自己功能的数据**，例如公司信号（`crmSignals`）、对话等待的 AI 工作（`crmAiWatches`）这类表：

1. 写迁移，用 `builder.createCollection('crm<名称>', ...)` 建表，表名以 `crm` 开头。
2. 在 `server/providers/crm/` 中写一个服务，负责读写这张表。
3. 需要给页面用时，在 `server/routes/` 中加接口，在 `server/routes/crm.ts` 中注册，并把路径加到 `server/routes/crm-paths.ts`，让登录检查覆盖它。

**一类新的业务对象**，要像线索、商机那样有列表、详情页、权限和导入导出。这是一项较大的改动：

1. 写迁移建表，带上[公共字段](#公共字段)。
2. 在 `schema.ts` 中把它加进 `Entity` 类型和 `definitions`。接口、接口文档、表单、列表、导入导出和权限资源都按这里的定义生成。
3. 在 `server/routes/schemas/records.ts` 的 `objectNames` 中加上它的英文名称和路径参数。
4. 在 `client/routes.ts` 的记录页面列表中加上它和它的图标；详情页的信息区在 `client/pages/crm-entity-detail.tsx` 中手动排版。
5. 在角色设置页的对象列表中加上它（`client/pages/settings/permission-workspace.ts`）。它的页面要加到 `resources.ts` 的 `crmPages` 中，已有系统还需要管理员在**系统设置 › 角色与权限**中授权。
6. 在 12 种语言文件中加上它的名称、字段和选项。

全局搜索、动态、销售专家、待决定等功能里也有六类对象的列表。建议交给编程 Agent，让它以现有的某类对象（例如审批）为样板，找出所有要补的地方。
