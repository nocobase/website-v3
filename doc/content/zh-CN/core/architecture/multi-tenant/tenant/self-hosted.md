---
title: 私有部署
metaDescription: 在客户自己的服务器上安装私有部署的租户应用：准备租户配置，用 Node.js 或 Docker 启动，导入离线许可证并核对门户。
---

私有部署的租户应用运行在客户自己的服务器上，不与平台在线同步，授权通过离线许可证文件导入。本文写给负责安装的客户技术人员或服务商实施人员。

## 准备交付物

服务商在平台端的租户详情「交付与版本」页签准备好以下文件，交给客户：

| 文件 | 用途 |
| --- | --- |
| 安装包或 Docker 镜像 | 租户应用本身，按客户服务器的系统和架构构建 |
| `nocobase-tenant.env` | 租户配置文件，包含租户 ID、实例 ID 和用于校验许可证的公钥 |
| 授权文件 | 带签名的离线许可证，安装后在应用中导入 |
| 已授权门户清单 | 用于安装后核对 |

把 `nocobase-tenant.env` 原样放到安装目录。不要手动修改它，也不要用环境变量覆盖其中的值。

## 配置并启动

首次安装时生成 `config.yml`，并设置：

- 数据库连接。
- `secrets.keys` 中的主密钥，可以用 `openssl rand -hex 32` 生成。妥善保存：丢失后已加密的数据无法读取。
- 初始本地管理员的强密码。
- `app.publicOrigin`：客户访问应用的 HTTPS 地址，不含 `/main` 这样的路径。

以后升级时沿用已有的配置、密钥、数据库和存储目录。升级前先备份数据库和 `storage/` 目录。

### 用 Node.js 运行

使用 Node.js 24。解压安装包，把 `nocobase-tenant.env` 放在安装目录下，然后：

```bash
node dist/cli/index.js config init --dialect sqlite
node dist/cli/index.js config check
NODE_ENV=production APP_BASE_PATH=/main node dist/server/standalone.js
```

`config init` 只在首次安装时执行；使用其他数据库时替换 `--dialect`。服务默认监听 13000 端口，用进程管理器保持运行，并通过反向代理把 HTTPS 地址转发过来。

### 用 Docker 运行

收到的是安装包时，先解压并构建镜像：

```bash
docker build --build-arg DIST=prebuilt -t tenant-app:delivered .
```

在存放 `config.yml` 和 `nocobase-tenant.env` 的目录中创建 `storage/` 目录（需要 UID 1000 可写），然后启动：

```bash
docker run -d --name tenant-app --init -p 127.0.0.1:13000:13000 \
  --mount "type=bind,src=$PWD/config.yml,dst=/app/config.yml,readonly" \
  --mount "type=bind,src=$PWD/nocobase-tenant.env,dst=/app/nocobase-tenant.env,readonly" \
  --mount "type=bind,src=$PWD/storage,dst=/app/storage" \
  tenant-app:delivered
```

收到的是镜像时，把 `tenant-app:delivered` 换成交付的镜像地址。更换镜像升级时保留相同的挂载。

## 导入许可证并核对门户

1. 打开 `<访问地址>/main/`，用本地管理员账号登录。
2. 进入**系统设置 → 版本与授权**，点击**导入授权文件**，选择服务商提供的授权文件。
3. 确认页面显示的版本正确、授权有效。
4. 打开**系统设置 → 门户管理**，对照已授权门户清单核对门户。出现清单外的门户时，先与服务商确认，再开放给员工使用。
5. 用一个有门户权限的账号从工作台进入每个门户，确认可以正常使用。

之后续期、加购门户或调整用户数时，服务商会提供新的授权文件，按第 2 步重新导入即可。导入新文件失败时，当前授权不受影响。

私有部署的租户没有平台账号登录，租户管理员和员工都使用本地账号，在[组织与用户](users.md)中管理。

## 升级

服务商在平台端为租户选择目标版本后，提供新的安装包或镜像。客户备份数据库和 `storage/` 后，用新的安装包替换 `dist/`（或更换镜像），沿用原有配置启动，再按上一节核对版本和门户。
