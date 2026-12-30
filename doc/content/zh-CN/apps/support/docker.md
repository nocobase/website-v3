---
title: 用 Docker 部署
description: 用 Docker 安装程序安装 NocoSupport，选择访问地址和端口，了解它的文件，以及升级和卸载。
---

Docker 安装程序在 Linux、macOS 或 Windows 的 WSL 中，连同 PostgreSQL 16 一起运行 NocoSupport。需要装好 Docker 和 Docker Compose v2。

## 安装命令和选项

```bash
curl -fsSL https://raw.githubusercontent.com/nocobase/NocoSupport/main/scripts/get-nocosupport/install.sh | sh -s -- --lang zh-CN
```

选项都写在 `sh -s --` 后面，例如 `| sh -s -- --lang zh-CN --origin https://support.example.com`：

| 选项 | 作用 |
| --- | --- |
| `--origin <url>` | 大家打开 NocoSupport 用的地址，例如 `https://support.example.com`。默认是 `http://127.0.0.1:<端口>`。回复中指向帮助中心文章的链接和各平台的回调地址都用它。 |
| `--port <端口>` | 服务器上的端口。默认 13000，被占用时自动改用下一个空闲端口。 |
| `--host <地址>` | 端口绑定的地址。默认是 `127.0.0.1`，只有服务器自己能访问；`0.0.0.0` 表示对网络开放。 |
| `--lang zh-CN` | 安装过程的提示和 NocoSupport 的默认语言都用简体中文。不加时是英文。 |
| `--mirror registry.cn-shanghai.aliyuncs.com` | 从国内的镜像仓库拉取 NocoSupport 和 PostgreSQL 的镜像，适合中国大陆的服务器。 |
| `--sample-data` | 首次启动时加入[演示数据](demo-data.md)，用来试用，语言跟默认语言一致。不要用于正式使用。 |
| `--version <版本>` | 运行指定的版本，而不是最新版本，例如 `1.0.0-beta.96`。 |
| `--dry-run` | 只显示会做什么，不做任何改动。 |

安装结束时会显示访问地址、管理员账号（`admin` 或 `admin@example.com`）和生成的密码。密码同时保存在 `~/.nocosupport/.env` 中，登录后请修改。数据库密码和加密密钥也由安装程序生成，上线前不需要再另外设置。客户工单中心忘记密码、通知邮件等功能还需要能发信的邮件服务，在 `config/config.yml` 的 `mail.providers` 中配置。

## 让其他电脑访问

默认只有服务器自己能打开 NocoSupport。要让团队和客户访问，在端口前面放一个 Nginx 之类的反向代理，并在 `--origin` 中填写你的域名，见[配置反向代理与 HTTPS](../../manual/operations/deployment/reverse-proxy.md)。不用代理时，加上 `--host 0.0.0.0 --origin http://<服务器地址>:<端口>`。

## 文件和数据

所有文件都在 `~/.nocosupport` 中：

- `compose.yml`：两个容器的定义，每次运行安装程序都会重写。
- `.env`：安装程序的设置和生成的密码。要修改某项设置，带上对应的选项再运行一次安装程序。
- `config/config.yml`：NocoSupport 的配置，包括加密密钥。只在第一次写入，之后由你修改；改完运行 `docker compose -f ~/.nocosupport/compose.yml restart nocosupport`。
- `data/`：数据库和上传的文件。
- `backups/`：新版本启动前对 `data/` 的备份，保留最近三份。

`.env` 和 `config/config.yml` 要和 `data/` 一起保留：数据库密码和加密密钥都在里面。加密密钥丢失后，NocoSupport 中保存的模型密钥、邮箱密码和各平台的凭据需要重新填写。

## 常用命令

```bash
docker compose -f ~/.nocosupport/compose.yml logs -f nocosupport   # 查看日志
docker compose -f ~/.nocosupport/compose.yml down                  # 停止
docker compose -f ~/.nocosupport/compose.yml up -d                 # 重新启动
```

## 升级

再运行一次安装命令：

```bash
curl -fsSL https://raw.githubusercontent.com/nocobase/NocoSupport/main/scripts/get-nocosupport/install.sh | sh -s -- --lang zh-CN
```

它会拉取最新版本，把 `~/.nocosupport/data/` 备份到 `~/.nocosupport/backups/`，然后启动新版本，新版本启动时会更新数据库。你的设置、配置和数据都保留不变，第一次运行时加的 `--mirror` 等选项也一样。

要升级到某个指定版本，加上 `--version`，例如 `| sh -s -- --lang zh-CN --version 1.0.0-beta.96`。之后安装会一直停留在这个版本，直到你用另一个 `--version` 运行安装程序；`--version latest` 表示重新跟随最新版本。

如果改过 NocoSupport 的代码，按[升级](upgrading.md)升级。

## 卸载

带上 `--uninstall` 运行安装命令。它会删除容器，保留 `~/.nocosupport`；再加上 `--purge` 会连数据和设置一起删除。
