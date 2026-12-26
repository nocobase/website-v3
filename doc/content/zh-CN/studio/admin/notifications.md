---
title: 通知配置
metaDescription: 在 config.yml 中配置 Studio 的 SMTP 与 Resend 邮件服务、HTTPS 浏览器推送（Web Push），以及飞书和钉钉群机器人渠道。
---

Studio 会在任务进入待验收、Agent 提出问题或需要审批时主动提醒相关成员，避免协作停滞。除开箱即用的站内提醒外，邮件发件服务、浏览器推送和群机器人渠道均在服务端的 `config.yml` 中统一配置：

| 提醒方式 | 服务端配置要求 | 适用场景 |
| --- | --- | --- |
| 站内提醒 | 无需额外配置 | 「我的任务」角标、提示音与页面桌面通知 |
| 邮件 | 在 `config.yml` 配置 `app.publicOrigin` 与 `mailers` | 发送团队邀请邮件、用户找回与重置密码 |
| 浏览器推送（Web Push） | 配置 HTTPS、`app.publicOrigin` 与 `push` | 浏览器关闭或手机锁屏时，仍可及时收到任务与会话提醒 |

成员如何在「个人设置 › 通知」中开启提示音、桌面通知以及在手机或桌面浏览器订阅推送，见[成员与角色](members-and-roles.md#接受邀请与个人设置)。

![成员在偏好设置中启用提醒与订阅推送](https://static-docs.nocobase.com/studio-zh-notifications-20261111-normal-2x.webp)

<span id="邀请邮件"></span>

## 邮件服务配置

发送成员邀请邮件和找回密码邮件，需要在 `config.yml` 中同时配置对外访问地址 `app.publicOrigin`（仅含协议、域名和可选端口，不含 `/main`）以及发件服务 `mailers`。仅配置发件服务而未设置 `app.publicOrigin` 时，Studio 不会发出邮件，管理员仍可在邀请弹窗中复制邀请链接手动发送。

### SMTP 发件配置示例

```yaml
app:
  publicOrigin: https://studio.example.com

mailers:
  default: system
  system:
    provider: smtp
    host: smtp.example.com
    port: 587
    secure: false
    auth:
      user: notifications@example.com
      pass: replace-with-smtp-password
    from: "Studio <notifications@example.com>"

auth:
  emailAndPassword:
    enabled: true
    autoSignIn: false
    disableSignUp: true
  passwordReset:
    enabled: true
```

- 端口、加密方式（`secure`）和发件地址（`from`）需与邮件服务商要求一致。
- 生产环境建议通过环境变量 `MAILERS_SYSTEM_PASSWORD` 注入 SMTP 密码，完整环境变量映射见[配置项参考](../reference/config.md)。

### Resend 发件配置示例

使用 Resend 时，将上面的 `mailers` 替换为以下结构（切勿与 SMTP 字段混用）：

```yaml
mailers:
  default: system
  system:
    provider: resend
    apiKey: replace-with-resend-api-key
    from: "Studio <notifications@example.com>"
```

邀请邮件和密码重置邮件默认共用 `mailers.default`。如需分别指定不同的发件服务，可在 `config.yml` 中单独配置 `users.invitations.mailer` 和 `auth.passwordReset.mailer`。

### 应用并验证邮件发送

修改 `config.yml` 并确保容器有读取权限后，重建 Studio 容器使配置生效：

```bash
docker compose up -d --force-recreate studio
```

按以下两步确认邮件链路正常：

1. 在「设置 › 成员与权限 › 成员」向测试邮箱发送邀请，确认收到邮件且链接指向正确的 Studio 地址。
2. 退出登录后在登录页点击「忘记密码」，确认收到重置邮件并能顺利设置新密码。

> [!NOTE]
> 页面提示「已提交」仅代表请求已被接收，不代表邮件已送达收件箱。若未收到邮件，请检查发件地址授权、垃圾邮件箱以及服务端日志，且不要在公开场合贴出包含密码或重置链接的日志片段。

## 浏览器推送配置

浏览器推送（Web Push）基于标准 VAPID 协议，让成员在关闭浏览器标签页或手机锁屏时也能及时收到待处理提醒。启用需满足两个前提：

1. **启用 HTTPS 访问**：`app.publicOrigin` 必须是可对外访问的 `https://` 地址；局域网 `http://` 地址无法注册推送服务（本机 `localhost` 仅限开发测试）。
2. **配置持久化 VAPID 私钥与联系地址**：准备一把 32 字节的 P-256 私钥（base64url 或 64 位十六进制格式），写入 `config.yml` 的 `push.privateKey`（或通过环境变量 `WEB_PUSH_PRIVATE_KEY` 注入），并在 `push.contact` 中填写可联系的运维邮箱或 HTTPS 地址。

```yaml
push:
  privateKey: replace-with-32-byte-p256-private-key
  contact: mailto:admin@example.com
  # 如服务器访问浏览器推送网关需要代理，可选配置：
  # proxyUrl: socks5://proxy.example.com:1080
```

未配置 `push.privateKey` 时，成员在个人通知设置中无法订阅设备。配置生效后，支持主屏幕安装（PWA）的手机和桌面浏览器还会在应用图标上展示待处理数量角标；成员可在「个人设置 › 通知」中对已订阅设备发送测试推送以验证网关连通性。

> [!WARNING] 长期妥善保存推送私钥
> 更换 `push.privateKey` 会导致此前所有已订阅设备失效，成员必须重新订阅。请将推送私钥与 `secrets.keys` 一并安全保管和备份，不要提交到代码仓库。

## 群机器人与其他渠道

`config.yml` 中的 `notification.channels` 除内置站内通道（`type: in-app`）与邮件通道（`type: email`）外，还支持声明飞书（`feishu-webhook`）和钉钉（`dingtalk-webhook`）群机器人通道：

```yaml
notification:
  channels:
    inbox:
      type: in-app
    # 配置 mailers 不会自动创建通知通道，如需邮件通知通道需显式声明：
    # system-email:
    #   type: email
    #   mailer: system
    # ops-feishu:
    #   type: feishu-webhook
    #   webhookUrl: https://open.feishu.cn/open-apis/bot/v2/hook/replace-with-token
    # ops-dingtalk:
    #   type: dingtalk-webhook
    #   webhookUrl: https://oapi.dingtalk.com/robot/send?access_token=replace-with-token
```

当前 Studio 的业务协作提醒默认使用站内、邮件与浏览器推送渠道；如需将上述通道用于扩展或自定义配置，可参考[配置项参考](../reference/config.md)中的完整字段说明。
