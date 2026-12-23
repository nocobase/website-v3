---
title: 版本升级
metaDescription: 区分业务发版、单插件更新与 NocoBase 版本升级，通过本地 Agent 或手动三方对比合并新模板、处理已接管（eject）插件覆盖与商业版转版，安全完成数据库预检、验收和上线。
---

NocoBase 3 应用由 **包依赖** 和 **复制到项目里的模板源码**（路由、布局、配置工厂、主题与测试脚手架）共同组成。升级应用所用的 NocoBase 版本是在**应用源码仓库**中完成的——先在独立分支合并新版模板并验证通过，再按原方式部署到生产环境。

## 先分清三种“升级”

日常常说的“升级”其实对应三种不同场景，先选对路径可以避免误操作：

| 你想做的事 | 在哪操作 | 对应做法 |
| --- | --- | --- |
| **发布自己的业务新版本** | 源码仓库 → 生产服务器 | 重新构建并按原方式更新生产（见[生产部署](deployment/overview.md)） |
| **只更新某一个插件** | 源码仓库 | 运行 `pnpm nocobase plugin update <插件名>`（见[插件](../foundation/plugins.md)），验证后再部署 |
| **升级 NocoBase 版本，或切换商业版本** | 源码仓库（独立分支）→ 验证 → 发布 | **本篇重点**：按模板做三方对比合并，保留业务代码后再部署上线 |

> [!IMPORTANT]
> **为什么不能直接把所有 `@nocobase/*` 更新到最新版？** 各个 NocoBase 包版本独立演进，且新版往往伴随模板文件（如入口、配置或插件注册）的同步调整。直接批量升级依赖或用新模板覆盖项目，容易破坏依赖组合或冲掉自己的业务代码。

打开应用根目录的 `package.json`，可以看到当前应用的模板来源与已合并基线：

```json
{
  "nocobase": {
    "templateKind": "app",
    "templatePackage": "@nocobase/app-template-default",
    "defaultTemplateVersion": "3.0.0-beta.10"
  }
}
```

- `templatePackage` 标识当前版本线：社区版为 `@nocobase/app-template-default`，专业版与企业版分别为 `@nocobase/app-template-pro`、`@nocobase/app-template-enterprise`。
- `defaultTemplateVersion` 记录已经合并进来的模板版本（不是业务应用自身的 `version`）。**只有真正合并并验收通过后才更新该字段。**

## 升级前准备

1. **保持 Git 工作区干净并留好退路**：先把未提交改动提交到 Git，记录当前提交（`git rev-parse HEAD`），全程在独立升级分支操作。
2. **核对发布说明与环境要求**：确认 Node.js（24+）、pnpm、数据库驱动及自研插件与目标版本的兼容性。
3. **备份生产数据与旧版构建**：确保有可恢复的数据库备份、`config.yml`（含 `secrets.keys`）、上传文件以及对应的旧镜像或旧部署包。
4. **准备隔离验证环境**：验证旧数据迁移时请恢复副本到测试环境，切勿让本地开发项目直接连接正式数据库或触发真实外部通知。

## 使用 Agent 升级（推荐）

应用自带的升级指引位于 `.agents/skills/nocobase-app-upgrade/SKILL.md`（安装依赖时自动同步；如果缺失，先执行 `pnpm nocobase skills sync`）。直接让本地 Coding Agent 先读 Skill、给出详细计划，你确认后再由它执行合并与验证。

### 升级到新版 NocoBase

在应用源码根目录把下面的提示词交给本地 Agent（如需固定目标版本，把“最新可用版本”换成具体版本号）：

```prompt
请把当前应用使用的 NocoBase 版本升级到当前发布通道的最新可用版本。

先检查并给我一份升级计划，暂时不要改动任何文件：
- 当前模板包、基线版本和准备升级到的目标版本（如果已是最新版，说明无需升级，不做降级）。
- 这次升级会影响哪些模板文件、依赖、配置项、插件以及我用 plugin eject 接管过的覆盖文件，有哪些变更需要我确认。
- 如何保留现有业务功能、主题、权限和历史数据，以及失败后如何恢复。
- 是否存在不可逆的数据库变更或需要核对的历史迁移校验值。

等我确认计划后，请严格按照项目内置的升级 Skill 在独立 Git 分支完成合并与测试验证，最后汇总前后版本、调整项和验证结果。正式环境部署另行确认。
```

拿到计划后重点核对：业务功能与自定义主题是否完整保留、被移除或弃用的插件是否仍在使用、数据库变更是否符合预期。

### 升级商业版本（社区版转专业版 / 企业版）

支持将现有应用直接从 **社区版 → 专业版 / 企业版** 或 **专业版 → 企业版**，同时保留原有业务代码与数据。转换前先在终端确认已登录商业源（凭据切勿粘贴进对话或提示词）：

```bash
npm login --registry=https://pkg-v3.nocobase.com/ --scope=@nocobase
```

随后向本地 Agent 说明目标版本：

```prompt
请将当前应用从社区版升级转换为企业版（@nocobase/app-template-enterprise）最新可用版本。

先检查商业源访问权限、基础模板版本兼容性与需要引入的变更，给我一份确认计划，暂不修改文件。
确认后再在独立分支完成转换、保留现有业务功能与数据，并同步企业版能力工具，先不要自动启用多应用或多门户。
```

## 手动升级流程

### 确认基线与目标版本并比对模板

在应用根目录的同一个 Bash 终端中确认当前基线与目标版本。默认优先查询 `latest` 标签（正式版发布前 `latest` 与 `beta` 指向同一版本，正式版后跟随 `latest` 可持续获得稳定更新；需要预发布版或指定版本时显式替换即可）：

```bash
git status --short
git rev-parse HEAD

BASE_PACKAGE=$(node -p "require('./package.json').nocobase.templatePackage")
BASE=$(node -p "require('./package.json').nocobase.defaultTemplateVersion")
# 商业版（app-template-pro / app-template-enterprise）查询与下载时需附加：
# --@nocobase:registry=https://pkg-v3.nocobase.com/
TARGET=$(npm view "$BASE_PACKAGE@latest" version --prefer-online)

printf 'Template: %s\nBase: %s\nTarget: %s\n' "$BASE_PACKAGE" "$BASE" "$TARGET"
```

确认目标版本高于基线后，创建独立分支，并将基线与目标两个版本的模板下载到临时目录做三方比对（不要直接对比当前项目和目标模板，否则分不清哪些差异是自己写的业务代码）：

```bash
git switch -c "chore/upgrade-nocobase-$TARGET"

WORK=$(mktemp -d)
for VERSION in "$BASE" "$TARGET"; do
  ARCHIVE=$(npm pack "$BASE_PACKAGE@$VERSION" --prefer-online --ignore-scripts --silent --pack-destination "$WORK")
  mkdir -p "$WORK/$VERSION"
  tar -xzf "$WORK/$ARCHIVE" -C "$WORK/$VERSION" --strip-components=1
done

# 查看上游模板实际改动了哪些文件
diff -rq "$WORK/$BASE" "$WORK/$TARGET"
```

### 合并源码、依赖与已接管插件

对有差异的文件，分别对照 `BASE → TARGET`（上游改动）和 `BASE → PROJECT`（本地业务定制）逐项合并：

| 文件类型 | 合并原则 |
| --- | --- |
| **普通框架文件** | 本地未改过的直接采用目标版；双方都改过的手工合并，保留业务路由、菜单与权限 |
| **`package.json`** | 按目标模板同步依赖范围与脚本，保留应用名、业务 `version` 与自定义依赖；切勿整文件覆盖 |
| **插件注册入口** | 一并检查 `client/plugins.ts`、`server/plugins.ts`、`cli/plugins.ts`，保留已启用插件；确认不再需要的包用 `pnpm nocobase package remove <包名>` 清理 |
| **配置与主题** | 合并 `config.example.yml` 与主题基础设施变化，保留真实 `config.yml`、密钥与自定义主题 |
| **数据库迁移与种子** | **严禁修改已执行迁移的原始文件与路径**；后续数据修正一律通过新增迁移完成 |
| **已接管（`eject`）的插件覆盖** | 依赖安装后运行 `pnpm nocobase plugin eject --status`，逐个合并上游插件变化，再执行 `pnpm nocobase plugin eject <插件> <单元> --merged` 与 `pnpm nocobase plugin eject --check` |

### 同步 Skills 与检查数据库迁移

源码与依赖合并完成后，安装依赖并同步新版 Skills：

```bash
pnpm install
pnpm dedupe
pnpm nocobase skills sync
```

*(依赖冲突时用 `pnpm why <包名>` 定位原因，不要通过删除 `pnpm-lock.yaml` 绕过。)*

在**隔离验证环境**首次启动新版本前，先做两项只读数据库检查（多数据库应用加 `--connection <连接名>`）：

```bash
pnpm nocobase db apply --dry-run --json
pnpm nocobase db repair --dry-run --json
```

- `db apply --dry-run` 列出待执行的迁移与种子；
- `db repair --dry-run` 检查已执行迁移的校验和是否变化——如果报告差异，先对照目标版本发布说明确认原因，不要盲目去掉 `--dry-run` 执行修复。

确认无误并完成备份后，在验证环境应用迁移：

```bash
pnpm nocobase db apply --json
```

## 验证、上线与回退注意事项

1. **完整工程校验**：全部通过后，再将 `package.json` 中的 `nocobase.defaultTemplateVersion` 更新为目标版本（商业版同步更新 `upstreamTemplateVersion` / `upstreamTemplateCommit`）：

```bash
pnpm check
# 依次执行包检查、OpenAPI 校验、lint、format:check、typecheck、test 与 build
```

2. **真实业务验收**：运行 `pnpm dev` 验证管理员与普通用户登录、旧数据展示与写入、文件上传下载、关键插件功能以及重启后数据保持。
3. **按原方式部署到生产**：提交升级分支与锁文件、合入发布分支、重新构建，然后按原有方式上线：
   - [使用 Docker 部署（部署新版本）](deployment/docker.md#手动部署新版本)
   - [使用 PM2 部署（部署新版本）](deployment/pm2.md#手动部署新版本)
4. **回退注意事项**：
   - 回退代码不会自动撤销已执行的数据库迁移；若旧版不兼容新表结构，需停机配套恢复升级前的数据库、上传文件、配置与旧版构建产物。
   - 使用 `app-installer` 升级生产环境且版本说明涉及校验和修复时，**切勿在升级前手工执行 `db repair`**，应按 `app-installer upgrade` 预检提示传入 `--repair-checksums <token>`，确保停机备份在修改校验和之前完成。

## 相关文档

- 打包并发布新版本到生产服务器：[生产部署](deployment/overview.md)
- 单独启用、修复或更新单个插件：[插件](../foundation/plugins.md)
- 核对升级前后的 `config.yml` 与配置校验：[应用配置](configuration.md)
- 面向开发者的 NocoBase 版本升级参考：[开发 › 升级 NocoBase 版本](../../core/developing-apps/upgrade-nocobase-core.md)
