---
title: 升级与合并上游
description: 二次开发之后，如何把 NocoReach 的新版本合并进来、处理冲突，以及升级时要保留的文件和数据。
---

二次开发之后，你的代码和 NocoReach 官方仓库（下称上游）会各自前进。按下面的步骤合并上游的新版本，可以同时保留自己的改动。

用 Docker 安装、没有改过代码的系统，见“用 Docker 部署”中的[升级](docker.md#升级)。

## 版本和标签

NocoReach 的每个版本都在仓库中打了标签，格式为 `v1.0.0-beta.N`，可以在 [GitHub 的标签页](https://github.com/nocobase/NocoReach/tags)中查看，每个版本的变化写在 `CHANGELOG.md` 中。建议合并某个标签对应的版本，而不是 `main` 分支上的任意一次提交。

每个版本都基于一个 NocoBase 应用模板版本，记在 `package.json` 的 `nocobase.defaultTemplateVersion` 中。合并上游的新版本，NocoBase 也一起升级。需要单独升级 NocoBase 时，见[版本升级](../../manual/operations/upgrade.md)。

## 合并新版本

1. **备份**：备份数据库、`config.yml` 和 `storage/` 目录。
2. **添加上游仓库**（只需一次）：

   ```bash
   git remote add upstream https://github.com/nocobase/NocoReach.git
   ```

3. **在新分支上合并**：

   ```bash
   git fetch upstream --tags
   git switch -c upgrade-nocoreach
   git merge v1.0.0-beta.N
   ```

4. **解决冲突**，见下文。
5. **安装依赖并执行迁移**：

   ```bash
   pnpm install
   pnpm nocobase db apply
   ```

6. **检查**：运行 `pnpm typecheck` 和 `pnpm test`，再启动应用，确认登录、数据同步、每日分析、任务执行和你定制过的功能正常。
7. 确认无误后，合并回主分支，再按平常的方式[部署](../../manual/operations/deployment/overview.md)。

升级时保留以下内容，它们不在仓库中：

- **`config.yml`** 和环境变量：其中的 `secrets.keys` 用于加密模型密钥、Google 授权和各数据源的凭据，更换后这些凭据无法读取；
- **`storage/` 目录**：默认的 SQLite 数据库和上传的文件。

在界面中修改的规则、做法、Skills、角色和项目知识保存在数据库中，升级时保留。

## 处理冲突

对每个冲突的文件，先弄清上游改了什么、你改了什么，再把两边的意图都保留下来，不要直接用一边覆盖另一边。这一步可以交给编程 Agent，并告诉它你定制过哪些地方。

- **依赖**：`package.json` 中的版本取两边较高的一方，锁文件用 `pnpm install` 重新生成。
- **迁移**：不要修改上游的迁移。自己的迁移使用不同的时间戳和容易辨认的名称。升级后提示 checksum mismatch 时，先运行 `pnpm nocobase db repair --dry-run` 查看会改动什么。
- **翻译**：两边都增加了文字时，保留双方的条目。

定制尽量写在新文件中，少改上游的大文件，并在改动的地方写明原因，以后合并会更容易。
