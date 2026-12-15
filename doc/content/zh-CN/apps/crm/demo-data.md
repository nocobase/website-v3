---
title: 演示数据
description: 在首次启动时加入一个虚构销售团队的数据来试用 NocoCRM，并以演示销售人员的身份登录。
---

演示数据会在 NocoCRM 中填入一个虚构销售团队的工作内容，让你在录入自己的数据之前就能试用每个页面：线索、商机、公司、联系人、任务、审批、邮件和 WhatsApp 对话，以及 Agent 的建议。

## 加入演示数据

演示数据通过 NocoBase 的示例数据机制加入，每个系统只加入一次：

- **首次启动时加入**：启动时带上 `APP_SAMPLE_DATA=true`，或在 `config.yml` 中设置 `app.sampleData: true`。

  ```bash
  APP_SAMPLE_DATA=true pnpm dev
  ```

  之后的启动不会重复加入。
- **开发环境中稍后加入**：已经启动过的系统，运行 `pnpm nocobase db sample`。

演示数据的语言跟随系统的默认语言：默认语言是中文（简体或繁体）的系统加入简体中文数据，其他系统加入英文数据。系统默认使用英文；要加入简体中文数据，先在 `config.yml` 中设置 `i18n.defaultLocale: zh-CN`，或在启动命令前加上 `APP_DEFAULT_LOCALE=zh-CN`。

数据集包括：

- 27 家公司、64 个商机和 40 条线索，以及它们的联系人、任务、审批、动态和评论；
- 演示邮箱中的约 100 个邮件会话，这些邮箱从不向演示之外发送邮件；
- 两个演示 WhatsApp 号码和 30 个对话；
- 近一个月的 Agent 运行记录，以及收件箱中等待处理的建议；
- 近一个月的站内通知；
- 四个与销售专家已完成的对话。

加入演示数据还会设置币种、时区、AI 工作语言和业务指导，但只修改仍为默认值的项。

## 演示账号

管理员账户用户名 `nocobase`，密码 `admin123`。用 Docker 安装时，管理员是 `admin`，密码在安装结束时显示。该账户在演示数据里也是一名销售经理。

演示数据另外创建四位销售，每个账号的密码是用户名后加 `123`。

| 语言 | 销售经理 | 销售人员 |
| --- | --- | --- |
| English | `daniel`、`emily` | `sophie`、`oliver` |
| 中文 | `liming`、`zhaomin` | `wangxiaofang`、`chenxiaohao` |

每个账号都有一个演示邮箱（`<用户名>@demo.example`），以销售人员身份登录，即可看到该角色能做什么。

## 正式使用

演示数据不能移除。正式使用时，在一个新的数据库上启动 NocoCRM，不要带 `APP_SAMPLE_DATA`；见[开始使用](get-started.md#正式使用)。

[在线体验](https://solutions-cn.nocobase.com/crm/)站点使用的是同一套演示数据，由 NocoBase 的演示模式插件生成，每天自动重置。
