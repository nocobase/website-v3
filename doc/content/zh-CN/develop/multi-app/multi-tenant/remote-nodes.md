---
title: 接入远程节点
metaDescription: 在运维监控中把另一台服务器接入平台作为远程节点运行租户，选择接入后是否立即接收新租户，确认节点可用，重新接入和撤销凭据，以及在节点服务器上维护 nocobase-daemon。
---

平台托管的租户默认运行在平台端所在服务器的 `Local Host` 节点上。租户变多、需要更多资源，或想把部分客户放到单独的服务器上时，可以接入远程节点：在另一台服务器上安装 `nocobase-daemon`，它向平台注册后，就可以把租户开通到这台服务器上。租户仍通过平台地址访问，客户不需要直接访问节点。

下文以服务商新增一台服务器 `lab-node-01` 为例。它的内网地址是 `192.168.0.5`，应用服务使用 `13101` 端口；接入后先暂不接收新租户，确认无误后再开放，把新客户飞博实验室开通在这台服务器上。

## 准备工作

- **一台 Linux 服务器**，已安装 Node.js 24 或更高版本（用 `node --version` 查看）和 `curl`。
- **节点能访问平台端地址**，例如 `https://tenants.example.com/main`。节点通过它下载安装包、注册，并保持一条管理连接。
- **平台端能访问节点的应用端口**，通过节点的内网地址或公网地址。在节点的防火墙中放行这个端口。
- **版本包的构建平台与节点一致**：操作系统、CPU 架构和 Node.js 版本要和节点相同，构建方法见[发布租户应用版本](publish-versions.md#准备版本包)。
- **能接入节点的平台账号**，例如超级管理员，或预置的「运维」角色。

平台端使用 HTTPS 时，节点会校验平台证书。平台端暂时只能用 HTTP 访问时也可以接入，但连接令牌和管理流量会以明文传输，只适合可信的内网。

> [!NOTE]
> 平台目前还不备份远程节点上的租户。接入前先规划好这些租户的备份方式，每次升级前在平台上登记外部备份，见[需要自行备份的租户](backups-alerts-and-ops.md)。

## 接入节点

用平台端的正式地址登录（不要用 `localhost` 或 `127.0.0.1`：安装命令使用浏览器当前的平台地址，节点无法通过它们访问平台），打开**运维监控**的「部署节点」页签，点击右上角的**接入远程节点**。

向导分两步：先填写节点配置，再到服务器上运行生成的安装命令。

### 填写节点配置

![第一步：填写节点名称、监听地址、端口和访问地址。](https://static-docs.nocobase.com/v3/core/multi-tenant/remote-node-wizard-prepare.png)

| 字段 | 怎么填 |
| --- | --- |
| 节点名称 | 在平台中显示的名称，例如 `lab-node-01` |
| 监听 IP | 应用服务在节点上监听的地址。默认 **0.0.0.0 · 所有网卡**；只允许本机的反向代理访问时，选**指定 IP** 并填 `127.0.0.1` |
| 端口 | 应用服务的端口，默认 `13001`。留空由系统自动分配，但填写内网地址时应使用固定端口 |
| 内网地址 | 平台在内网访问节点的地址，`http://` 或 `https://` 加主机和端口，不含路径，例如 `http://192.168.0.5:13101` |
| 公网地址 | 节点在公网上的地址，例如节点上反向代理的 `https://apps.example.com` |
| 允许不受信任的平台证书 | 仅在通过 HTTPS 访问平台时显示。平台使用自签名证书或通过 IP 访问 HTTPS 时才开启，节点将不再校验平台证书；生产环境保持关闭 |

内网地址和公网地址至少填一个，两个都没填时不能进入下一步：平台只能通过它们访问节点上的租户，没有可用地址时无法在节点上开通租户。两个都填时，平台优先使用内网地址，内网不可达时改用公网地址。通过反向代理访问节点时，代理要转发应用路径、健康检查路径 `/__live` 和 WebSocket。

这些设置会写入节点上的 `~/.nocobase-daemon/config.yml`，以后在节点上修改，见[配置文件](#配置文件)。

### 在服务器上运行安装命令

点击**下一步：安装**，向导生成一条安装命令。命令中带有一次性连接令牌，只能使用一次，10 分钟内有效；过期或被撤回后，点击**重新生成命令**，再到服务器上运行新命令。关闭向导时，没用过的命令会自动作废。

用以后运行 `nocobase-daemon` 的用户登录节点服务器，粘贴并运行这条命令。`nocobase-daemon` 安装在这个用户的主目录下，不需要 root 权限。示例中的命令如下，`<连接令牌>` 由向导生成：

```bash
curl -fsS --no-location https://tenants.example.com/main/api/deployment/daemon/dist/installScript | sh -s -- --server https://tenants.example.com/main --token <连接令牌> --name lab-node-01 --listen 0.0.0.0 --port 13101 --internal-address http://192.168.0.5:13101
```

命令会检查 Node.js 版本，从平台端下载 `nocobase-daemon` 并校验摘要，安装到 `~/.local/share/nocobase-daemon`，写入配置，用令牌向平台注册，然后在后台启动。最后几行输出类似：

```text
nocobase-daemon is installed: /home/nocobase/.local/bin/nocobase-daemon
Add /home/nocobase/.local/bin to your PATH to run nocobase-daemon from a shell: export PATH="/home/nocobase/.local/bin:$PATH"
Registered node tkkmh20pu9b0.
Daemon started.
```

按提示把 `~/.local/bin` 加入 `PATH`，之后就可以直接运行 `nocobase-daemon` 命令。

### 选择是否立即接收新租户

回到浏览器，向导会自动检测到节点，依次显示「已注册，正在建立管理连接…」「已注册，正在启动应用服务…」和「`lab-node-01` 已接入。」，并列出管理连接、应用服务、访问入口的状态与 `nocobase-daemon` 版本。

- **应用服务启动失败**：按提示在节点上运行 `nocobase-daemon logs` 排查原因，处理后重启 `nocobase-daemon`。
- **平台访问不到入口**：向导提示“已接入，但平台访问不到入口，暂时不能在这里运行租户”，按[排查问题](#排查问题)检查地址、端口和防火墙。

![第二步：安装命令、接入状态检测和「接入后」接收新租户的选项。](https://static-docs.nocobase.com/v3/core/multi-tenant/remote-node-wizard-connected.png)

接入成功后，向导在「接入后」中提供两个选项，默认选**立即接收新租户**：

- **立即接收新租户**：点击**完成**后，新建租户时就可以选用这个节点。
- **先保持维护中**：点击**完成**后，节点显示为「维护中 · 接入后暂未启用」，不接收新租户，告警照常发送。适合先检查节点、安装备份工具或做压测，确认无误后再开放。

点击**查看节点**会按所选方式完成接入，并直接打开节点详情。示例中，服务商选**先保持维护中**，先检查节点。

**完成的标志**：节点出现在「部署节点」列表中，带有「远程」标记；选了立即接收新租户的节点状态为运行中，选了先保持维护中的为维护中。

## 确认节点可用

在节点列表中点击 `lab-node-01`，打开节点详情。远程节点的详情比本地节点多一块「远程连接」，方便核对连接与入口状态。

![远程节点详情中的「远程连接」区块、维护状态与顶部操作。](https://static-docs.nocobase.com/v3/core/multi-tenant/platform-remote-node-detail.png)

「远程连接」中重点看这几项：

| 检查项 | 正常状态 | 含义 |
| --- | --- | --- |
| 管理连接 | 已连接 | `nocobase-daemon` 与平台保持连接。断开时节点显示为连接中断：不能在节点上部署、升级或重启，但节点上已运行的应用不受影响 |
| 应用服务 | 就绪 | 节点上运行租户应用的服务已启动，旁边显示监听地址与端口 |
| 入口检测（内网入口 / 公网入口） | 可达 | 平台能通过这个地址访问节点；不可达或格式无效时会显示原因。修改网络或防火墙后可点击右侧**重新检测** |
| 新租户 | 接收新租户 | 维护中时显示「不接收新租户（维护中）」 |
| nocobase-daemon 版本 | 与平台端一致 | 平台端升级后，需要在节点上升级，见[升级 nocobase-daemon](#升级-nocobase-daemon) |

「远程连接」区块底部的一行说明写明以上配置由节点于何时上报（按浏览器所在时区显示），从未上报时显示「节点尚未上报配置」。这个时间只在修改 `~/.nocobase-daemon/config.yml` 并重启 `nocobase-daemon` 后才更新，正常运行的节点也可能显示几天前；节点是否在线只看管理连接旁的「最近在线」。

节点的 CPU、内存和磁盘由 `nocobase-daemon` 上报，和本地节点一样显示趋势、容量和告警；按租户统计的磁盘占用前 5 暂不支持，见[管理部署节点与实例](platform-and-nodes.md)。

确认没有问题后，点击顶部的**退出维护**。退出后节点开始接收新租户。

## 在远程节点上开通租户

新建租户时，在**部署节点**下拉框中选择 `lab-node-01`，其他字段的填法见[开通租户](tenant-lifecycle.md)。下拉框中远程节点会注明“平台暂不备份”。

版本列表只能选择构建平台与所选节点一致的版本。开通完成后，租户的实例运行在 `lab-node-01` 上，访问地址仍在平台域名下，平台把请求转发到节点。

## 重新接入与撤销凭据

在节点详情右上角的**⋯**中有两个操作：

- **重新接入**：打开接入向导，带出节点原来的设置，生成新的安装命令。在节点服务器上运行后，节点重新连接平台，节点 ID 和节点上的实例保持不变。用于撤销凭据后恢复使用、在原服务器上重新安装，或修改节点的地址和端口。
- **撤销凭据**：节点立即与平台断开，重新接入之前不能在上面部署、升级、重启或修改配置。对话框会写明这个节点上有多少个租户，需要输入节点名称确认。服务器退役或怀疑凭据泄露时使用。

撤销凭据不会停止节点上的应用，也不会从平台移除节点：租户照常运行。节点状态显示为不可用，原因是凭据已撤销，节点详情顶部提供**重新接入**。

## 在节点服务器上维护

`nocobase-daemon` 是安装在远程节点上的后台程序：它连接平台、上报资源，并运行节点上的租户应用。接入之后，修改节点配置、设置开机自启或升级时，在节点服务器上用安装时的用户操作。

### 配置文件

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

修改 `config.yml` 后重启 `nocobase-daemon`（如果已按[开机自启](#开机自启)交给 systemd 托管，改为运行 `sudo systemctl restart nocobase-daemon`）：

```bash
nocobase-daemon stop
nocobase-daemon start
```

重启后，节点向平台上报新配置，平台重新探测地址，节点详情中的监听地址和入口状态随之更新。停止期间，这个节点上的租户应用也会停止，请先让节点[进入维护](platform-and-nodes.md)，在维护时段操作。

也可以在平台的节点详情中点击**⋯ → 重新接入**，在向导里修改地址和端口，再在节点上运行新生成的命令。

### 常用命令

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

### 开机自启

安装命令启动的后台进程在服务器重启后不会自动运行。需要开机自启时，先运行 `nocobase-daemon stop` 停止后台进程，再交给 systemd 以前台方式托管。以运行用户 `nocobase` 为例，保存为 `/etc/systemd/system/nocobase-daemon.service`：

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

然后重新加载并启用服务：

```bash
sudo systemctl daemon-reload
sudo systemctl enable --now nocobase-daemon
```

### 升级 nocobase-daemon

`nocobase-daemon` 的新版本随平台端一起发布。[升级平台端](platform-and-nodes.md)后，在每个远程节点上运行：

```bash
nocobase-daemon update --check
nocobase-daemon update
```

`update` 从平台端下载并校验新版本后切换过去，保留上一个版本。升级期间节点上的租户应用会随之重启，请先让节点[进入维护](platform-and-nodes.md)，在维护时段操作。

- 直接在后台运行的 `nocobase-daemon` 会在升级后自动重启。
- 已交给 systemd 托管时，先运行 `sudo systemctl stop nocobase-daemon`，执行 `nocobase-daemon update` 后再运行 `sudo systemctl start nocobase-daemon`，避免升级后在后台独立启动、脱离 systemd 托管。

升级完成后，节点详情中的「nocobase-daemon 版本」随之更新。

## 排查问题

接入时的常见问题：

| 现象 | 处理 |
| --- | --- |
| 向导提示“当前通过 `localhost` / `127.0.0.1` 访问平台，其他服务器上的节点无法连接” | 当前打开的是本机回环地址。改用节点能访问的平台正式地址（域名或内网 IP）登录后再接入 |
| 向导提示“当前通过 HTTP 连接平台，注册令牌和节点凭证将以明文传输” | 在可信内网之外请为平台端配置 HTTPS |
| 证书校验失败，或向导提示节点无法通过该 HTTPS 地址连接平台 | 通过 IP 访问 HTTPS 平台时改用域名打开，或为平台配置受信任证书；仅测试环境可开启**允许不受信任的平台证书** |
| 向导提示命令已失效（令牌已过期或已撤回） | 点击**重新生成命令**，到服务器上运行新命令 |
| 安装命令提示需要 Node.js 24 | 在节点上安装 Node.js 24 或更高版本，确认 `node` 在 `PATH` 中后重新运行 |
| 运行安装命令时提示 `This Daemon home belongs to a different Main` | 这个目录已经接入了另一个平台。设置新的 `NOCOBASE_DAEMON_HOME` 后再运行 |
| 一直停在“已注册，正在建立管理连接…”或“正在启动应用服务…” | 在节点上运行 `nocobase-daemon status` 和 `nocobase-daemon logs` 查看原因，常见的是端口被占用 |

接入后的问题：

| 现象 | 处理 |
| --- | --- |
| 节点显示连接中断 | 在节点上运行 `nocobase-daemon status`：未运行时执行 `nocobase-daemon start` 并用 `nocobase-daemon logs` 查看停止原因；已在运行时检查节点到平台地址的网络 |
| 服务器重启后节点显示连接中断 | 安装命令启动的进程不会开机自启，按[开机自启](#开机自启)交给 systemd 运行 |
| 节点显示不可用，或入口不可达 | 检查节点防火墙、监听地址和端口，以及反向代理是否转发应用路径、`/__live` 和 WebSocket，然后在节点详情中点击**重新检测** |
| 应用服务显示故障 | 端口被占用时释放端口，或修改节点 `config.yml` 中的端口后重启 `nocobase-daemon`。其他原因用 `nocobase-daemon logs` 查看 |
| 新建租户时不能选择该节点 | 在下拉框中悬停节点右侧的状态标签查看原因（如维护中、连接中断或内存不足）；版本不可选时，检查版本的构建平台是否与节点一致 |
