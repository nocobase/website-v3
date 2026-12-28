---
title: "通知渠道"
description: "配置邮件、飞书群机器人、钉钉群机器人与短信通知渠道。"
deprecated: true
---

## 提供的能力

`@nocobase/app-plugin-notification-providers` 为[通知](notification.md)提供邮件、飞书群机器人、钉钉群机器人和短信渠道，并为每种渠道声明设置表单字段，可在 **系统设置 › 通信 › 通知** 中在线配置。

### 选择渠道类型

| `type` | 使用场景 | 消息与配置要点 |
| --- | --- | --- |
| `email` | 通过应用发件服务（`mailers`，支持 SMTP 或 Resend）发送邮件 | 推荐用法；通过 `mailer` 引用具名发件服务，省略时跟随 `mailers.default`；消息需邮箱地址、`subject` 及 `text` 或 `html` |
| `feishu-webhook` | 向飞书群机器人 Webhook 发消息 | `text` 及可选完整 HTTP(S) `target`；支持可选 `secret`（界面标签为 **签名校验密钥**） |
| `dingtalk-webhook` | 向钉钉群机器人 Webhook 发消息 | `text` 及可选完整 HTTP(S) `target`；支持可选 `secret`（界面标签为 **加签密钥**） |
| `sms` | 通过阿里云短信（`aliyun`）或腾讯云短信（`tencent`）发模板短信 | 需配置短信签名、已审核模板与云厂商凭据；面向应用用户发送或测试需启用验证插件提供已验证手机号 |
| `smtp` / `resend` | 旧版内联邮件渠道（仅兼容保留，新建时不再提供） | 与 `email` 相同，凭据直接写在渠道下 |

一个类型可以配置多个命名渠道，分别使用不同凭据。新增配置使用 `type`；旧 `provider` 别名仍兼容，两者同时出现时必须一致。

## 使用场景与示例

### 示例：业务通知与运维告警分开

在 **系统设置 › 通信 › 通知** 中添加邮件渠道（如 `system-email`）和飞书群机器人渠道（如 `ops-feishu`）；需要由部署固定的凭据可通过 `config.yml` 或环境变量映射提供。面向应用用户的业务提醒使用 `notify()`，运维告警通过 `notification.send()` 向 `ops-feishu` 发送。

邮件可传单个邮箱或邮箱数组；群机器人 Webhook 不接受 `to`，目标由配置的 Webhook 决定。飞书、钉钉渠道校验官方 HTTPS Webhook 主机，且不跟随重定向。

**开发提示词**（交给当前应用目录中的 Coding Agent）：

```prompt
请帮我把业务邮件通知和运维飞书群告警分开接入：业务审批用通知模板发邮件给相关成员，运维异常用飞书群机器人发到告警群，并在系统设置里可以用测试按钮验证两个渠道。
```

**完成标志**：测试邮件与飞书群告警分别到达指定目标，错误凭据的失败可在 **发送记录** 中定位。

## 重要原理与实现

以下是实现本例时的接入位置与预期界面变化；它们是开发说明，具体文件名沿用当前应用结构。

| 接入位置 | 代码或配置变化 | 界面与行为变化 |
| --- | --- | --- |
| server/plugins.ts 与通知配置 | 注册 Server 渠道插件，在页面添加或通过 `config.yml` 声明渠道 | **系统设置 › 通信 › 通知 › 渠道** 中可在线管理与测试渠道 |
| server/config/mailers.ts 与环境变量 | 需要部署固定凭据时使用 `mailerEnvironment` 映射变量 | 环境变量设置的字段在页面显示为只读 |
| 业务通知触发 | 业务提醒调用 `notify()`，群告警调用 `send()` | 两类消息投递到各自目标 |

### 配置渠道

将 Server 插件放在通知插件之后注册。除在 **系统设置 › 通信 › 通知** 页面在线添加外，也可在 `config.yml` 中声明 `mailers` 与 `notification.channels`：

```yaml
mailers:
  default: system
  system:
    provider: smtp
    host: smtp.example.com
    port: 587
    from: notifications@example.com
notification:
  channels:
    system-email:
      type: email
      # mailer: system
```

YAML 值是字面量，不会展开 `${...}`。默认模板在 `server/config/mailers.ts` 中通过 `mailerEnvironment('system', 'MAILERS_SYSTEM')` 映射 `MAILERS_DEFAULT` 与 `MAILERS_SYSTEM_*`（如 `MAILERS_SYSTEM_PASSWORD`、`MAILERS_SYSTEM_API_KEY`）；`SMTP_PASSWORD` 与 `RESEND_API_KEY` 仅用于旧版内联邮件渠道。

## AI 开发的约束与验证

### 本插件的开发约束

- 区分渠道名与 `type`，YAML 不展开环境变量，不能把占位表达式当作有效凭据。
- 保留官方 Webhook 主机与重定向校验；不要为跑通测试关闭提供方校验。
- 实际检查认证失败、收件人格式和投递记录；使用测试目标避免将验收消息发给业务用户。

### 验证与扩展

通过 **测试** 按钮、真实业务或服务端发送验证渠道，并检查[发送记录](notification.md)。不要仅凭配置保存成功判断发送成功。

扩展自定义渠道类型时，实现 `ChannelInstance` 并调用 `registry.registerChannelType()` 注册；若要让该类型出现在设置页并参与 `notify()`，需在类上声明 `fields`、`label`、`summarize()`、`diagnose()`、`settingsEntry` 以及 `resolveUsers()`、`compose()`。站内信和浏览器推送分别由[站内信](in-app.md)和[浏览器推送](web-push.md)提供；需要连接成员个人邮箱，参阅[邮箱](mail.md)。

上述检查是接入后的验收要求，不表示本文已完成运行验证。让 Agent 报告实际改动、执行过的检查和未验证项；项目指引、Skills 与通用检查流程见[持续开发应用](../../../getting-started/develop-your-first-app.md#调整功能并继续迭代)和[测试](../../developing-apps/testing-and-acceptance.md)。

源码依据：[插件公开入口与实现](https://github.com/nocobase/nocobase/tree/4e58728595c628efa8a25a130509749d11b1ac7f/packages/plugins/app-plugin-notification-providers)。
