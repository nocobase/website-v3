---
title: 添加远程节点
metaDescription: 在平台端添加远程节点，用 nocobase-daemon 把另一台服务器接入平台运行租户实例，并了解它的配置文件、常用命令和升级方式。
---

平台托管的租户默认运行在平台端所在服务器的 `Local Host` 节点上。租户变多、需要更多资源，或想把部分客户放到单独的服务器上时，可以添加远程节点：在另一台服务器上安装 `nocobase-daemon`，它向平台注册后，就可以把租户开通到这台服务器上。租户仍通过平台地址访问，客户不需要直接访问节点。

下文以服务商新增一台服务器 `lab-node-01` 为例。它的内网地址是 `192.168.0.5`，应用服务使用 `13101` 端口；接入后，把新客户飞博实验室开通在这台服务器上。

## 准备工作

- **一台 Linux 服务器**，已安装 Node.js 24 或更高版本（用 `node --version` 查看）和 `curl`。用普通用户运行即可，不需要 root。
- **节点能访问平台端地址**，例如 `https://tenants.example.com/main`。节点通过它下载安装包、注册，并保持一条管理连接（WebSocket）。
- **平台端能访问节点的应用端口**，通过节点的内网地址或公网地址。在节点的防火墙中放行这个端口。
- **版本包的构建平台与节点一致**：操作系统、CPU 架构和 Node.js 版本要和节点相同，构建方法见[发布版本](publish-versions.md)。
- **能配置运行节点的平台账号**，例如超级管理员。

平台端使用 HTTPS 时，节点会校验平台证书。平台端暂时只能用 HTTP 访问时也可以接入，但注册令牌和节点凭据会以明文传输，只适合可信的内网。

## 添加节点

用平台端的正式地址登录（不要用 `localhost` 或 `127.0.0.1`，安装命令会使用浏览器当前的平台地址），打开**系统设置 → 更多设置 → 运行节点**，点击**添加远程节点**。

![运行节点列表：随平台运行的 Local Host，以及接入后的远程节点 lab-node-01。右上角是「添加远程节点」。](/assets/core/multi-tenant/remote-node-list.png)

向导分两步：先填写节点配置，再到服务器上运行生成的安装命令。

### 填写节点配置

![第一步：填写节点名称、应用服务监听和应用访问地址。](/assets/core/multi-tenant/remote-node-wizard-prepare.png)

| 字段 | 怎么填 |
| --- | --- |
| 节点名称 | 在平台中显示的名称，例如 `lab-node-01` |
| 监听 IP | 应用服务在节点上监听的地址。默认**所有网卡**（`0.0.0.0`）；只允许本机的反向代理访问时，选**指定 IP** 并填 `127.0.0.1` |
| 端口 | 应用服务的端口，默认 `13001`。留空由系统自动分配，但填写内网地址时应使用固定端口 |
| 内网地址 | 平台端在内网访问节点应用服务的地址，格式为 `http://` 或 `https://` 加主机和端口，不含路径，例如 `http://192.168.0.5:13101` |
| 公网地址 | 平台端通过公网访问节点的地址，例如节点上反向代理的 `https://apps.example.com` |
| 允许不受信任的平台证书 | 平台端使用自签名证书时才需要开启，节点将不再校验平台证书。生产环境保持关闭 |

内网地址和公网地址至少填一个。两个都填时，平台优先使用内网地址，内网不可达时改用公网地址。通过反向代理访问节点时，代理要转发应用路径、健康检查路径 `/__live` 和 WebSocket。

这些设置会写入节点上的 `~/.nocobase-daemon/config.yml`，以后在节点上修改，见[配置 nocobase-daemon](#配置-nocobase-daemon)。

### 在服务器上运行安装命令

点击**下一步：安装**，向导生成一条安装命令。命令中带有一次性注册令牌，只能使用一次，10 分钟内有效；过期后点击**重新生成命令**。

用以后运行 `nocobase-daemon` 的用户登录节点服务器，粘贴并运行这条命令。示例中的命令如下，`<注册令牌>` 由向导生成：

```bash
curl -fsS --no-location https://tenants.example.com/main/api/deployment/daemon/dist/installScript | sh -s -- --server https://tenants.example.com/main --token <注册令牌> --name lab-node-01 --listen 0.0.0.0 --port 13101 --internal-address http://192.168.0.5:13101
```

命令会检查 Node.js 版本，从平台端下载 `nocobase-daemon` 并校验摘要，安装到 `~/.local/share/nocobase-daemon`，写入配置，用令牌向平台注册，然后在后台启动。最后几行输出类似：

```text
nocobase-daemon is installed: /home/nocobase/.local/bin/nocobase-daemon
Add /home/nocobase/.local/bin to your PATH to run nocobase-daemon from a shell: export PATH="/home/nocobase/.local/bin:$PATH"
Registered node tkkmh20pu9b0.
Daemon started.
```

按提示把 `~/.local/bin` 加入 `PATH`，之后就可以直接运行 `nocobase-daemon` 命令。

回到浏览器，向导会自动检测到节点。

![第二步：运行安装命令后，向导显示节点已接入。](/assets/core/multi-tenant/remote-node-wizard-install.png)

**完成的标志**：向导显示「lab-node-01 已接入。」，管理连接为在线，Host 为就绪，内网地址或公网地址为可达。

## 确认节点可用

点击**查看节点**，或在运行节点列表中点击节点名称，打开节点详情。列表中远程节点带有「远程」标记。

![节点详情的「概述」页签：所有检查都已通过。](/assets/core/multi-tenant/remote-node-detail.png)

「概述」页签中重点看三项：

| 检查项 | 正常状态 | 含义 |
| --- | --- | --- |
| 节点管理连接 | 在线 | `nocobase-daemon` 与平台保持连接。离线时不能在节点上部署或管理实例，节点上已运行的应用不受影响 |
| App Host | 就绪 | 节点上运行租户应用的服务已启动 |
| 应用访问地址 | 可达 | 平台能通过内网地址或公网地址访问节点。修改地址后，点击旁边的刷新按钮重新探测 |

节点同时会出现在**运维监控**的「部署节点」页签中，和 `Local Host` 一样显示实例数和租户数。

## 在远程节点上开通租户

平台上有不止一个可用节点时，新建租户向导的第一步会出现**部署节点**。选择 `lab-node-01`，其他字段的填法见[开通租户](create-tenants.md)。

![新建租户时选择部署节点 lab-node-01。](/assets/core/multi-tenant/remote-node-tenant.png)

版本列表只能选择构建平台与所选节点一致的版本。开通完成后，租户的实例运行在 `lab-node-01` 上，访问地址仍在平台域名下，平台把请求转发到节点。

## 调整节点的使用策略

在节点详情的「配置」页签中，上方的「平台设置」可以直接修改，保存后立即生效：

| 设置 | 作用 |
| --- | --- |
| 允许新部署 | 开启后可以在该节点开通新租户，新节点默认开启。关闭后不再接收新租户，已有租户照常运行 |
| 部署需要审批 | 开启后，该节点上的每次部署都需要另一位有权限的人批准 |
| 默认部署目标 | 设为默认后，这个节点替代当前的默认部署节点 |
| 环境变量 | 为该节点上的实例提供版本包声明的配置变量 |

![节点详情的「配置」页签：上方是平台设置，下方是节点上报的配置。](/assets/core/multi-tenant/remote-node-config.png)

下方的「节点上报配置」显示节点 `config.yml` 中的监听地址、内网地址、公网地址和 `nocobase-daemon` 版本。这些值只能在节点上修改。

## 配置 nocobase-daemon

### 配置文件位置

配置文件默认是运行用户主目录下的 `~/.nocobase-daemon/config.yml`。同一目录中还保存节点凭据、日志和节点上租户应用的数据，需要备份，不要删除。

要把 `~/.nocobase-daemon` 换到其他位置，在运行所有 `nocobase-daemon` 命令前设置环境变量 `NOCOBASE_DAEMON_HOME`。一个目录只能接入一个平台；同一台服务器要接入另一个平台时，为它使用另一个 `NOCOBASE_DAEMON_HOME`。

### 配置项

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
| `node.addresses.internal` | 平台端访问节点的内网地址，`http://` 或 `https://` 加主机和端口，不含路径。`null` 表示不配置 |
| `node.addresses.public` | 平台端访问节点的公网地址，格式同上 |

### 修改配置后重启

修改 `config.yml` 后重启 `nocobase-daemon`：

```bash
nocobase-daemon stop
nocobase-daemon start
```

重启后，节点向平台上报新配置，平台重新探测地址，节点详情「配置」页签中的上报值随之更新。停止期间，这个节点上的租户应用也会停止，请在维护时段操作。

## 常用命令

以下命令在节点服务器上，用安装时的用户运行：

| 命令 | 作用 |
| --- | --- |
| `nocobase-daemon status` | 查看是否在运行以及 Host 状态，正常时输出 `Daemon running. App Host ready on port 13101.` |
| `nocobase-daemon status --json` | 以 JSON 输出状态，便于监控脚本使用，例如 `{"running":true,"hostReady":true,"port":13101}` |
| `nocobase-daemon logs` | 查看后台运行日志的最近一段 |
| `nocobase-daemon stop` | 停止 `nocobase-daemon`，节点上的租户应用随之停止 |
| `nocobase-daemon start` | 在后台启动 |
| `nocobase-daemon start --foreground` | 在前台运行，供 systemd 等进程管理工具使用 |
| `nocobase-daemon update --check` | 检查平台端是否提供了新版本 |
| `nocobase-daemon update` | 升级到平台端提供的新版本，见[升级 nocobase-daemon](#升级-nocobase-daemon) |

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

`update` 从平台端下载并校验新版本后切换过去，保留上一个版本。正在运行的 `nocobase-daemon` 会处理完手头的工作后在后台重启，节点上的租户应用随之重启，请在维护时段操作。

## 重新接入与撤销凭据

节点详情右上角的**更多操作**中有两个操作：

- **撤销凭据**：节点立即断开，并且不能再连接平台。节点上的租户应用继续运行，与平台的关联也保留。服务器退役或怀疑凭据泄露时使用。
- **重新接入**：为这个节点生成新的安装命令，在节点服务器上运行后重新连接平台。节点 ID 和节点上的实例保持不变。撤销凭据后恢复使用，或在原服务器上重新安装时使用。

## 排查问题

| 现象 | 处理 |
| --- | --- |
| 向导提示当前通过 `localhost` 或 `127.0.0.1` 访问平台 | 改用节点能访问的平台地址（域名或内网 IP）登录后再添加 |
| 向导提示平台没有 `nocobase-daemon` 安装包 | 当前平台端镜像不包含安装包，请联系服务商获取新版平台端镜像 |
| 安装命令提示需要 Node.js 24 | 在节点上安装 Node.js 24 或更高版本，确认 `node` 在 `PATH` 中后重新运行 |
| 向导提示命令已失效 | 令牌已过期或已撤销。点击**重新生成命令**，在服务器上运行新命令 |
| 安装或注册时证书校验失败 | 为平台端配置受信任的证书；仅在测试环境中可以开启**允许不受信任的平台证书** |
| 节点已注册，但 Host 启动失败 | 端口被占用时释放端口，或修改 `config.yml` 中的端口后重启。其他原因用 `nocobase-daemon logs` 查看 |
| 管理连接显示离线 | 在节点上运行 `nocobase-daemon status`，未运行时 `nocobase-daemon start`；仍离线时检查节点能否访问平台地址 |
| 应用访问地址显示不可达 | 检查节点防火墙、监听 IP 和端口，以及反向代理是否转发应用路径、`/__live` 和 WebSocket，然后重新探测 |
| 开通租户时不能选择该节点 | 节点关闭了**允许新部署**，或没有可达的访问地址；版本不可选时，检查版本的构建平台是否与节点一致 |
| 运行安装命令时提示 `This Daemon home belongs to a different Main` | 这个目录已经接入了另一个平台。设置新的 `NOCOBASE_DAEMON_HOME` 后再运行 |
