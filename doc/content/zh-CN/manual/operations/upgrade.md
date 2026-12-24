---
title: 版本升级
metaDescription: 在应用源码目录中让 Coding Agent 升级 NocoBase 版本或切换为专业版、企业版，了解需要人工确认的关键事项与手动升级参考。
---

升级应用的 NocoBase 版本，或者从社区版升级为专业版、企业版，在应用源码目录里直接告诉 Coding Agent 即可。它会自动对照新版模板合并改动、保留你的业务代码、处理依赖和数据库迁移，并在独立 Git 分支完成测试；你只需要核对升级计划、做好实机验收，再按原方式部署到生产环境。

## 用 Coding Agent 升级

升级前先提交本地未保存的改动，保持 Git 工作区干净，并确认生产环境已有可恢复的备份。

### 升级到新版 NocoBase

在应用源码根目录把下面的提示词发给 Coding Agent（如需升级到指定版本，把「最新版本」换成具体版本号）：

```prompt
请把当前应用的 NocoBase 升级到最新版本。

先检查并给我一份升级计划，暂时不要改动文件：
- 当前版本和目标版本
- 会影响哪些模板文件、依赖、插件，以及我局部定制（eject）过的页面
- 是否有需要注意的数据库迁移或配置变化

等我确认后，再在独立 Git 分支完成升级、保留现有业务功能和主题，并跑完测试告诉我结果。生产部署另行确认。
```

### 切换为专业版或企业版

支持把现有应用从社区版升级为专业版或企业版（或从专业版升级为企业版），原有业务代码与数据保持不变。开始前先在终端登录商业包授权源（不要把凭据贴进对话）：

```bash
npm login --registry=https://pkg-v3.nocobase.com/ --scope=@nocobase
```

然后告诉 Coding Agent 目标版本：

```prompt
请把当前应用升级转换为企业版最新版本。先检查商业源权限、版本兼容性和需要引入的变更，给我一份计划，暂不改文件。
确认后再在独立分支完成转换、保留现有业务功能和数据，先不要自动启用多应用或多门户。
```

## 需要你确认的四件事

升级过程由 Coding Agent 执行，但以下四件事需要人来把关：

1. **先确认是不是底座升级**：
   - 发布自己的业务新版本：直接按原方式构建上线，见[生产部署](deployment/overview.md)。
   - 只更新某一个插件：直接让 Coding Agent 更新该插件，见[插件](../foundation/plugins.md)。
   - 升级 NocoBase 版本或切换商业版本：按本页流程执行。
2. **确认升级计划**：重点看业务功能、自定义主题、局部定制（`eject`）过的页面是否保留，以及数据库迁移是否符合预期，没问题再让 Agent 动手。
3. **在测试环境实机验收**：不要只看测试命令通过。用管理员和普通业务账号登录，检查旧数据展示与写入、文件上传下载和关键权限，确认无误再合并分支并构建上线。
4. **上线前留好备份**：回退程序代码不会自动撤销已执行的数据库迁移。生产更新前务必备份数据库、上传文件和 `config.yml`（含 `secrets.keys`）；使用 PM2（`app-installer`）上线时，按[使用 PM2 部署](deployment/pm2.md#手动部署新版本)执行。

## 手动升级参考

如果不使用 Coding Agent，或想了解底层升级流程，可展开下方要点，完整步骤见[开发 › 升级 NocoBase 版本](../../core/developing-apps/upgrade-nocobase-core.md)。

<details>
<summary>手动升级核心步骤（点击展开）</summary>

1. **查看基线与目标版本**：在 `package.json` 的 `nocobase` 字段查看当前模板包与 `defaultTemplateVersion`，用 `npm view <模板包>@latest version` 查询目标版本（商业版附加 `--@nocobase:registry=https://pkg-v3.nocobase.com/`）。
2. **新建分支并三方合并**：切出独立 Git 分支，下载基线版与目标版模板做差异对比，将上游模板改动合入项目，保留自己的业务代码、路由、菜单与 `config.yml`。不要直接把所有 `@nocobase/*` 依赖批量升到最新版，也不要修改已执行过的历史迁移文件。
3. **安装依赖、处理局部定制与检查迁移**：
   ```bash
   pnpm install && pnpm dedupe
   pnpm nocobase skills sync
   pnpm nocobase plugin eject --status
   pnpm nocobase db apply --dry-run --json
   pnpm nocobase db repair --dry-run --json
   ```
4. **完整检查并更新基线版本**：确认无误后在测试环境应用迁移，运行 `pnpm check` 全部通过，再更新 `package.json` 中的 `nocobase.defaultTemplateVersion` 并按原方式发布到生产环境。

</details>

## 相关文档

- 打包并发布新版本到生产服务器：[生产部署](deployment/overview.md)
- 单独启用或更新插件：[插件](../foundation/plugins.md)
- 核对升级前后的配置项：[应用配置](configuration.md)
- 面向开发者的完整升级步骤：[开发 › 升级 NocoBase 版本](../../core/developing-apps/upgrade-nocobase-core.md)
