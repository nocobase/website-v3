---
title: 部署节点
metaDescription: "管理 NocoBase 多租户平台的本地与远程部署节点：查看节点状态、维护模式与待审批队列、筛选并启停节点实例及腾出内存，以及接入、维护和排查远程节点。"
minimumEdition: enterprise
---

所有平台托管租户都运行在**部署节点**上。平台自带同机默认节点 `Local Host`；单机内存或磁盘吃紧，或需要把特定客户隔离到独立服务器时，可随时接入多台 Linux 远程节点，客户仍通过平台统一域名访问。

打开 **运维监控 › 部署节点**，每分钟刷新各节点的运行状态、托管实例数、实时 CPU / 内存 / 磁盘占用以及数据库备份工具就绪状态：

![运维监控 › 部署节点：展示部署节点、实例、告警与待审批四页签，列出本地节点、维护中节点与远程节点的实时资源占用、托管实例数和平台备份依赖检查](https://static-docs.nocobase.com/v3/manual/platform/multi-tenant-nodes-zh.webp)

## 节点状态、维护模式与待审批

- **四种节点状态**：**运行中**（可接收新租户）、**维护中**（不接收新租户，已有租户不受影响）、**连接中断**（远程管理连接断开，已运行应用仍可访问但无法部署/升级/重启）、**不可用**（入口不可达、节点离线或凭据已撤销，节点上租户受影响）。
- **维护模式与节点设置**：点进节点详情可查看资源历史曲线、容量余量、本机磁盘占用前 5 租户，并支持**设为默认节点**、配置**节点变量**（为该节点所有实例注入共用环境变量如 `SMTP_HOST`，保存后重启实例生效），以及在维护服务器前点击 **进入维护**（停止接收新租户并默认静默告警，不影响已有租户，维护后退出维护）。
- **待审批队列**：若节点开启了部署审批，涉及该节点的部署、升级、停止或配置变更会汇集在 **运维监控 › 待审批**，需由另一位具备审批权的运维人员核对批准后执行。

## 管理节点实例

在 **运维监控 › 实例** 可按节点、状态筛选全部托管实例（含未关联租户的独立实例），按数据库或文件存储排序，并对单实例执行 **日志**（敏感信息脱敏，仅超级管理员可见）、**趋势**、**启动 / 停止 / 重启** 与 **恢复 / 取消**。手动停止实例会释放内存并保留全部数据。

| 实例状态 | 含义与排查 |
| --- | --- |
| **运行中** | 正常运行或按需休眠（有人访问自动唤醒） |
| **已停止** | 手动停止或租户已停用；需要时点击 **启动** |
| **状态未知** | 远程节点管理连接断开但入口仍可达；先查节点 `nocobase-daemon` 与网络 |
| **离线** | 异常停机、无心跳或节点不可用；查看 **日志** 或节点详情 |

> **内存不足腾出空间**：平台会为休眠实例预留内存，资源不足时直接拒绝新建或启动，不会强行下线运行中租户。在 **实例** 页启动/重启遇到内存不足时，可在引导弹窗中停止低频实例腾出空间后立即启动。

## 接入远程节点

目标服务器需为 Linux、预装 **Node.js 24+** 与 `curl`，与平台端网络互通（防火墙放行应用端口），且租户版本包的系统、架构与 Node.js 版本与节点一致。

1. **务必使用平台正式域名登录控制台**（勿用 `localhost`），点击 **接入远程节点**。
2. 填写节点名称、监听 IP（默认 `0.0.0.0`）、应用端口（默认 `13001`）以及**内网地址 / 公网地址**（两者都填时平台优先走内网、不通再回退公网；走反代时需透传 `/__live` 与 WebSocket）。
3. 生成 **10 分钟有效的一次性安装命令**，用普通 Linux 用户在目标服务器执行：

   ```bash
   curl -fsS --no-location https://tenants.example.com/main/api/deployment/daemon/dist/installScript | sh -s -- \
     --server https://tenants.example.com/main --token <连接令牌> \
     --name lab-node-01 --listen 0.0.0.0 --port 13101 --internal-address http://192.168.0.5:13101
   ```

4. 回到向导确认探测通过后，选择 **立即接收新租户** 或 **先保持维护中**（建议先配置开机自启再开放）。

> 平台暂不自动备份远程节点租户，接入前请规划外部备份，并在每次升级前[登记外部备份](backups-and-alerts.md#登记外部备份)。

## 维护远程节点

### 配置、常用命令与开机自启

节点配置、凭据与租户数据保存在 `~/.nocobase-daemon/config.yml` 同目录（请妥善备份勿删；可通过 `NOCOBASE_DAEMON_HOME` 改目录）。常用命令：`nocobase-daemon status`（可加 `--json`）、`logs`、`stop` / `start`、`update --check` / `update`（升级或停止会重启节点上租户，请先进入维护模式）。

安装命令启动的后台进程不会开机自启。生产环境请先 `nocobase-daemon stop`，再保存 `/etc/systemd/system/nocobase-daemon.service` 托管（以用户 `nocobase` 为例）：

```ini
[Unit]
Description=NocoBase Daemon
After=network-online.target
Wants=network-online.target

[Service]
User=nocobase
ExecStart=/home/nocobase/.local/bin/nocobase-daemon start --foreground
Restart=on-failure

[Install]
WantedBy=multi-user.target
```

执行 `sudo systemctl daemon-reload && sudo systemctl enable --now nocobase-daemon` 启用。托管给 `systemd` 后升级守护进程，先 `stop` 服务、再 `nocobase-daemon update`、再 `start` 服务。

### 重新接入、撤销凭据与常见排查

在远程节点详情 **⋯** 菜单中可按需执行 **重新接入**（变更 IP/端口或重装时保留节点 ID 与实例归属）或 **撤销凭据**（立即断开管理连接，不中断已运行租户）。

| 现象 | 排查与处理 |
| --- | --- |
| 提示 `This Daemon home belongs to a different Main` | 目录已绑定其他平台，指定新的 `NOCOBASE_DAEMON_HOME` 重试 |
| 应用服务故障或一直停在启动中 | 运行 `nocobase-daemon status` 与 `logs`，常见为端口被占用 |
| 服务器重启后显示「连接中断」 | 未配置开机自启，按上文托管至 `systemd` |
| 显示「不可用」或入口不可达 | 在平台机测试 `<节点地址>/__live`（应返回 `{"status":"ok"}`），核查防火墙与反代后点击 **重新检测** |
