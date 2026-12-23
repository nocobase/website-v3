---
title: 升级
description: 二次开发之后，如何把 NocoITAM 的新版本合并进来、升级 NocoBase 底座，升级时要保留哪些文件和数据。
---

二次开发之后，你的代码和 NocoITAM 官方仓库（下称上游）会各自前进。本页说明如何把上游的新版本合并进来，同时保留你自己的改动。只是部署新的构建，见[部署](../../core/deployment/choose-a-deployment-method.md)。

**版本和标签**

NocoITAM 的每个版本都在仓库中打了标签，格式为 `v1.0.0-beta.N`，可以在 [GitHub 的标签页](https://github.com/nocobase/NocoITAM/tags)中查看。建议合并某个标签对应的版本，而不是 `main` 分支上的任意一次提交。

**用 Docker 安装的升级**

如果你是用 Docker 安装的 NocoITAM，并且没有改过它的代码，见「用 Docker 部署」中的[升级](docker.md#升级)。

**升级 NocoBase 底座**

NocoITAM 的每个版本都基于一个 NocoBase 应用模板版本，记在 `package.json` 的 `nocobase.defaultTemplateVersion` 中，和 NocoITAM 自己的版本号是两回事。合并上游的新版本，底座就一起升级了，这是推荐的方式。

如果急需某个新版本 NocoBase 的修复，而上游还没有升级，可以自己先升级，方法见[升级 NocoBase Core](../../core/developing-apps/upgrade-nocobase-core.md)，交给编程 Agent 时说“升级 NocoBase”即可。之后再合并上游时：

- `package.json`、`pnpm-lock.yaml` 和框架代码（`client/routing/`、`client/layouts/` 等）可能冲突。依赖版本和 `defaultTemplateVersion` 取两边较高的一方，锁文件用 `pnpm install` 重新生成。
- 升级后除了通用的检查，还要确认资产管家、MDM 同步、审批和通知正常，并运行 `pnpm exec vitest run tests/server/authorization-assignment-safety.test.ts`。

**合并上游的新版本**

1. **备份**：备份数据库和 `storage/` 目录。
2. **添加上游仓库**（只需一次）：

   ```bash
   git remote add upstream https://github.com/nocobase/NocoITAM.git
   ```

3. **在新分支上合并**：

   ```bash
   git fetch upstream --tags
   git switch -c upgrade-nocoitam
   git merge v1.0.0-beta.N
   ```

4. **解决冲突**：对每个冲突的文件，弄清上游改了什么、你改了什么，把两边的意图都保留下来，不要直接用一边覆盖另一边。这一步可以交给编程 Agent，并告诉它你的定制改过哪些地方。
5. **安装依赖并执行迁移**：

   ```bash
   pnpm install
   pnpm nocobase db apply
   ```

6. **检查**：运行 `pnpm typecheck` 和 `pnpm test`，再启动应用，确认登录、你定制过的页面和字段、新版本的功能都正常。最好在一份正式数据库的副本上启动一次，而不只是在新数据库上。
7. 确认无误后，把分支合并回你的主分支，再按平常的方式部署。

为了让以后的合并更顺利：

- 定制尽量集中在新文件中，少改上游的大文件。
- 在你改动的地方写清原因，方便以后判断冲突时该怎么取舍。
- 能在界面中完成的调整，就不要改代码，见[定制](customization.md)。

**迁移要注意什么**

- **不要修改上游的迁移**：已经合并的迁移是历史记录，修改它会导致校验和不一致。
- **你的迁移用自己的文件名**：文件名中的时间戳要和上游的不同，名称也要能看出是你加的，避免同名冲突。
- **校验和警告**：上游偶尔会修订已经发布的迁移。升级后如果启动时提示 checksum mismatch，在终端中运行 `pnpm nocobase db repair`。
- **流程按版本冻结**：如果你为设备、采购单、维修单、盘点或报废单新增过流程版本，而上游也新增了版本，合并时要人工比对两个定义。
- **审批流程的新版本要手动启用**：上游更新了 `approvals/` 中的流程时，升级后由管理员在**系统设置 › 审批管理**中启用新版本。
- **删除或重命名的字段**：已保存的角色授权引用了不存在的字段时，应用无法启动，所以这类改动要带上更新授权的迁移。

**保存在数据库中的定制**

下面这些调整保存在数据库中，升级时不需要合并，会原样保留：

- 业务设置：基本设置、审批人范围、提醒阈值、编号规则、MDM 连接和核对规则；
- 角色和权限、用户；
- 每个人的表格设置，以及所有人的默认表格设置；
- 业务指导，在 Agents 页面上设置的 Agent 开关、模型、技能和指令，以及模型服务；
- 分类的扩展字段、入职配置等主数据；
- 在界面中修改过的技能。

修改过的内置技能不会再随升级更新。想用上游的新内容，在 **系统设置 › AI › 技能**中把它和仓库中的 `ai/skills/<名称>/SKILL.md` 对比后手动合并。

**升级时要保留的文件**

升级代码时，下面这些不在仓库中，要原样保留：

- **`config.yml`**：其中的 `secrets.keys` 用于加密已保存的模型密钥和 MDM 客户端密钥。换了密钥，这些凭据就无法解密，需要重新填写。
- **环境变量**：例如 `SECRETS_KEYS`、数据库连接 `DB_*`，以及 `APP_BASE_PATH`、`APP_PUBLIC_ORIGIN`。
- **`storage/` 目录**：默认的 SQLite 数据库 `storage/itam.sqlite`，以及上传的附件和型号图片。

构建出的部署包不包含配置、数据库和上传的文件，所以部署新版本时也要保留它们。
