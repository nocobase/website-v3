---
title: nocobase-daemon 参考
metaDescription: 远程节点上 nocobase-daemon 的配置文件、配置项、常用命令、开机自启和升级方式。
---

`nocobase-daemon` 是远程节点上的后台服务：它向平台注册、保持管理连接、上报资源，并在节点上运行租户应用。接入步骤见[接入远程节点](remote-nodes.md)，本文说明接入后在节点服务器上的配置和维护。

以下命令都在节点服务器上，用安装时的用户运行。

## 配置文件

配置文件默认是运行用户主目录下的 `~/.nocobase-daemon/config.yml`。同一目录中还保存节点凭据、日志和节点上租户应用的数据，需要备份，不要删除。

要把 `~/.nocobase-daemon` 换到其他位置，在运行所有 `nocobase-daemon` 命令前设置环境变量 `NOCOBASE_DAEMON_HOME`。一个目录只能接入一个平台；同一台服务器要接入另一个平台时，为它使用另一个 `NOCOBASE_DAEMON_HOME`。

示例节点的配置文件：

```yaml
schemaVersion: 1
server:
  url: https://tenants.example.com/main
  tls:
    allowUntrusted: false
node:
  name: lab-node-01
  appHost:
    type: in-process
    listen: 0.0.0.0
    port: 13101
    directory: hosts/default
  addresses:
    internal: http://192.168.0.5:13101
    public: null
```

| 配置项 | 说明 |
| --- | --- |
| `server.url` | 平台端地址，包含 `/main` 路径。必须与注册时的平台一致 |
| `server.tls.allowUntrusted` | 是否跳过平台证书校验，只对 HTTPS 生效。生产环境保持 `false` |
| `node.name` | 在平台中显示的节点名称。它不是节点 ID，修改后节点和实例的关联不变 |
| `node.appHost.type` | 固定为 `in-process` |
| `node.appHost.listen` | 应用服务的监听地址。省略时只监听 `127.0.0.1` |
| `node.appHost.port` | 应用服务的端口。省略时由系统自动分配，每次启动可能不同 |
| `node.appHost.directory` | 租户应用的运行和数据目录，相对于 `~/.nocobase-daemon`。不要修改 |
| `node.addresses.internal` | 平台访问节点的内网地址，`http://` 或 `https://` 加主机和端口，不含路径。`null` 表示不配置 |
| `node.addresses.public` | 平台访问节点的公网地址，格式同上 |

### 修改配置后重启

修改 `config.yml` 后重启 `nocobase-daemon`：

```bash
nocobase-daemon stop
nocobase-daemon start
```

重启后，节点向平台上报新配置，平台重新探测地址，节点详情中的监听地址和入口状态随之更新。停止期间，这个节点上的租户应用也会停止，请先让节点[进入维护](nodes.md#进入和退出维护)，在维护时段操作。

也可以在平台的节点详情中点击**⋯ → 重新接入**，在向导里修改地址和端口，再在节点上运行新生成的命令。

## 常用命令

| 命令 | 作用 |
| --- | --- |
| `nocobase-daemon status` | 查看是否在运行以及应用服务状态，正常时输出 `Daemon running. App Host ready on port 13101.` |
| `nocobase-daemon status --json` | 以 JSON 输出状态，便于监控脚本使用，例如 `{"running":true,"hostReady":true,"port":13101}` |
| `nocobase-daemon logs` | 查看后台运行日志的最近一段 |
| `nocobase-daemon stop` | 停止 `nocobase-daemon`，节点上的租户应用随之停止 |
| `nocobase-daemon start` | 在后台启动 |
| `nocobase-daemon start --foreground` | 在前台运行，供 systemd 等进程管理工具使用 |
| `nocobase-daemon update --check` | 检查平台端是否提供了新版本 |
| `nocobase-daemon update` | 升级到平台端提供的新版本 |

## 开机自启

安装命令启动的后台进程在服务器重启后不会自动运行。需要开机自启时，先运行 `nocobase-daemon stop` 停止后台进程，再交给 systemd 等工具以前台方式运行。以运行用户 `nocobase` 为例：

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

## 升级 nocobase-daemon

`nocobase-daemon` 的新版本随平台端一起发布。[升级平台端](run.md#升级平台端)后，在每个远程节点上运行：

```bash
nocobase-daemon update --check
nocobase-daemon update
```

`update` 从平台端下载并校验新版本后切换过去，保留上一个版本。正在运行的 `nocobase-daemon` 会处理完手头的工作后在后台重启，节点上的租户应用随之重启，请在维护时段操作。升级后，节点详情中的「nocobase-daemon 版本」随之更新。

## 节点上的问题

| 现象 | 处理 |
| --- | --- |
| `nocobase-daemon status` 显示没有运行 | 运行 `nocobase-daemon start`，再用 `nocobase-daemon logs` 查看之前停止的原因 |
| 应用服务启动失败 | 端口被占用时释放端口，或修改 `config.yml` 中的端口后重启。其他原因用 `nocobase-daemon logs` 查看 |
| 运行安装命令时提示 `This Daemon home belongs to a different Main` | 这个目录已经接入了另一个平台。设置新的 `NOCOBASE_DAEMON_HOME` 后再运行 |
| 服务器重启后节点显示连接中断 | 安装命令启动的进程不会开机自启，按[开机自启](#开机自启)交给 systemd 运行 |
