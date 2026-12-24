---
title: 了解 NocoITAM
description: NocoITAM 是基于 NocoBase 3 开发的开源 IT 资产管理系统，管理设备、库存和软件授权从采购到报废的全过程，并配备 Agent 帮助 IT 团队审批采购、整理 MDM 差异和为新人准备设备。
---

<figure class="crm-banner itam-banner">
<div class="cb-text">
<img src="https://static-docs.nocobase.com/v3/apps/itam/nocoitam-logo.svg" alt="NocoITAM" width="152" height="22">
<p><span>Agent 主动跟进，</span><span>IT 资产<b>井井有条</b></span></p>
</div>
<img class="cb-art" src="https://static-docs.nocobase.com/v3/apps/itam/nocoitam-banner.svg" alt="" width="640" height="340">
</figure>

NocoITAM 是基于 NocoBase 3 开发的**开源 IT 资产管理系统**。它把设备、配件、耗材、组件和软件授权记在一本台账里，覆盖采购、到货入库、分配、借用、维修、盘点和报废，每条记录都保留完整历史。

## Agent 与人如何分工

| Agent | 你的团队 |
| --- | --- |
| 采购单、报废单提交审批后，核对库存和闲置设备能否满足，比较历史单价和同类申请，给出建议并起草审批意见 | 同意或驳回 |
| 每晚从 Intune、Jamf 同步后，把与台账不一致的设备整理成处理方案，分给设备负责人或资产管理员 | 勾选要执行的步骤，或者暂不处理 |
| 把粘贴或上传的采购需求、报价单、送货单整理成采购单或入库表格 | 核对后保存、入库 |
| 为新人从库存中挑选设备，并写明理由 | 预留、分配，或者换一台 |
| 诊断维修和报废申请，根据供应商报价评估修还是换，读取维修报告和回收证明 | 决定继续维修还是报废，执行报废 |
| 新建型号、软件产品时联网补全规格和支持信息 | 核对后保存 |
| 在对话中回答问题，提出改动方案 | 在卡片上确认方案 |

后台 Agent 的建议会在[待决定](inbox.md#待决定)和相关记录上等你处理，人不决定就什么都不会改。Agent 对你公司的了解来自管理员撰写的[业务指导](agents.md#业务指导)。

## NocoITAM 涵盖哪些内容

- **资产台账**：逐台管理的[设备](devices.md)；按数量管理的[配件、耗材与组件](stock.md)；包括永久授权和订阅在内的[软件与授权](entitlements.md)。
- **业务流程**：需要审批的[采购](purchases.md)，以及[维修](repairs.md)、[盘点](audits.md)和[报废](disposals.md)。
- **人员**：员工名下的资产、新人入职配备和离职回收，见[人员与入离职](people.md)。
- **工作台与报表**：需要关注的风险、团队待办和十张报表，见[工作台与报表](workbench-and-reports.md)。
- **主数据**：分类、型号、软件产品、制造商、供应商、位置、部门和人员，见[主数据](master-data.md)。
- **AI 与 Agent**：[Agents](agents.md)、[与资产管家对话](assistant.md)，后台工作的[审批助手](approval-review.md)、[MDM 差异跟进](mdm-follow-up.md)和[入职建议](onboarding-suggestions.md)，以及在表单中读取单据的 [AI 整理](form-capture.md)。
- **设备管理平台**：连接 Microsoft Intune 和 Jamf Pro，按序列号与台账核对，见[连接 Intune 与 Jamf](device-sync.md)。
- **管理**：[角色与权限](roles-and-permissions.md)、[业务设置](settings.md)、[导入与导出](import-and-export.md)和[演示数据](demo-data.md)。

在任何页面按 ⌘K（Windows 上按 Ctrl+K）可以搜索所有记录。

NocoITAM 运行在你自己的服务器上，使用你选择的 AI 模型。它是一个 NocoBase 应用，因此你可以像修改其他 NocoBase 应用一样，在 [Studio](../../studio/index.md) 中或用编程 Agent 修改它，见[二次开发概览](development.md)。

## 在线试用

[在线体验](https://solutions-cn.nocobase.com/itam/)站点运行着带演示数据的 NocoITAM：打开后自动登录，数据只读，每天重置。

要部署你自己的 NocoITAM，见[开始使用](get-started.md)。
