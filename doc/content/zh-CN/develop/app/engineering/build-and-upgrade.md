---
title: 生产构建与模板升级
metaDescription: 掌握 NocoBase 3 的 pnpm build 产物布局、dist/package.json 依赖边界、pnpm check:packages 检查、新版本发布流程以及基于 nocobase-app-upgrade Skill 的模板升级。
---

本文介绍如何构建 NocoBase 3 生产部署产物、发布业务应用新版本，以及在保留业务代码、主题、权限和数据的前提下升级应用模板与框架依赖。服务器环境准备、Docker、PM2 与反向代理部署详见[部署](../../../manual/operations/deployment/overview.md)。

## 生产构建与产物布局

### 理解 pnpm build 的输出结构

在应用根目录执行 `pnpm build`，会依次构建内部包、编译服务端与 CLI、使用 Vite 打包前端、校验服务端运行时依赖，并在 `dist/` 下生成自包含的生产产物：

```text
dist/
  client/                # Vite 打包后的前端静态资源（与挂载路径解耦，可重定位）
  server/                # 编译后的服务端代码；dist/server/standalone.js 为生产入口
  cli/                   # 编译后的 CLI 命令（node dist/cli/index.js）
  vendor/                # 经由 file: 引用的已编译内部工作区包
  node_modules/          # 根据 dist/package.json 安装的生产依赖
  package.json           # 仅由根 package.json 的 dependencies 生成，附带构建元数据
  variables.json         # 应用读取的环境变量清单
  config-manifest.json   # 应用声明的配置项清单元数据
```

关键构建规则与检查：

- **`dist/package.json` 仅由 `dependencies` 生成**。前端代码已被 Vite 打包进 `dist/client/`，而 `dist/server/` 保留裸模块导入。因此，`server/`、`database/`、`cli/` 中的所有运行时值导入都必须声明在 `dependencies` 中；纯前端包、测试和构建工具应放在 `devDependencies` 中。若服务端静态导入未出现在 `dist/package.json`，`pnpm build` 会直接报错拦截。
- **内部工作区包检查（`pnpm check:packages`）**。如果应用在 `packages/` 下维护内部共享包，每个包都必须提供非空的 `check` 脚本。`pnpm check:packages`（`node scripts/check-packages.mjs`）会校验并执行 `pnpm --filter './packages/**' check`，并在 `pnpm check` 中优先运行：

```bash
pnpm check:packages
pnpm check
# 依次执行：check:packages -> nocobase openapi check -> lint -> format:check -> typecheck -> test -> build
```

- **跨平台目标与归档打包**。默认 `pnpm build` 面向当前宿主机平台，便于本地执行 `pnpm build && pnpm start`。为其他服务器架构或操作系统构建时，传入显式目标参数（原生 `.node` 扩展须与目标操作系统、架构、libc 和 Node ABI 匹配）：

```bash
pnpm build --target linux-x64 --node-version 24
pnpm build --target linux-arm64-musl --node-version 24 --tar
```

添加 `--tar` 还会在构建成功后把 `dist/`、`config.example.yml` 以及（如存在）`Dockerfile`/`.dockerignore` 打包到 `storage/exports/dist.tar.gz`。部署前可检查 `dist/package.json` 中的 `nocobase.buildTarget`（`platform`、`arch`、`libc`、`nodeMajor`、`nodeAbi`）、`nocobase.relocatable` 与 `nocobase.builtAt`。

### 发布应用新版本

发布新版本即重新构建验证通过的代码，并按原部署方式更新生产环境，同时保留生产数据库、运行配置（`config.yml`）、密钥和文件存储。

使用 Agent 时，提供目标服务器、部署方式与已有安装目录：

```text
请把当前应用的新版本部署到原来的服务器，继续使用 Docker。
部署目录是 /srv/nocobase/shop。保留已有数据和配置，更新前做好备份，更新后检查应用是否正常。
```

不使用 Agent 时，先完成测试并确认待发布提交、备份数据库和文件，再按原有方式更新（完整服务器命令见[部署](../../../manual/operations/deployment/overview.md)）：

| 部署方式 | 更新方法 |
| --- | --- |
| Docker | 使用新标签构建镜像（例如基于预构建 `dist/`），更新 Compose 中的镜像引用并重建容器，保留原有配置和存储挂载 |
| PM2（`app-installer`） | 使用 `pnpm build --target <目标平台> --node-version 24 --tar` 构建并打包，上传后在服务器对已有安装目录执行 `app-installer` 的 `upgrade` |

若改动涉及数据库结构，将新增迁移随代码一起发布，并保留已执行过的迁移文件。更新前务必保留旧镜像或旧归档包及配套数据库备份：仅回退代码不会自动撤销已执行的数据库迁移。

## 升级应用模板

### 模板升级会改变什么

通过 `create-app` 创建的项目同时包含 `@nocobase/*` 包依赖和复制到应用中的模板源码（路由、布局、配置工厂、主题基础设施、Hooks 和测试脚手架）。升级 NocoBase Core 的本质是把新版模板的上游变更合并进应用，同时保留你开发的业务功能。

不要仅单独升级所有 `@nocobase/*` 包，也不要用新生成的应用覆盖现有项目。各个包的版本独立演进，应以目标模板声明的依赖组合为准。

查看应用根目录 `package.json` 中的 `nocobase` 字段：

```json
{
  "nocobase": {
    "templateKind": "app",
    "templatePackage": "@nocobase/app-template-default",
    "defaultTemplateVersion": "3.0.0-beta.10"
  }
}
```

- `templatePackage` 标识来源模板（`@nocobase/app-template-default`、`@nocobase/app-template-pro` 或 `@nocobase/app-template-enterprise`）。
- `defaultTemplateVersion` 记录已合并到当前仓库的模板版本（不是业务应用自身的 `version`）。专业版与企业版模板还会记录 `upstreamTemplateVersion` 和 `upstreamTemplateCommit`。
- 在源码合并与验收全部通过前，不要提前修改 `defaultTemplateVersion`。

### 升级前准备

- 将现有修改提交到 Git，记录 `git rev-parse HEAD`，并在独立分支进行升级。
- 阅读目标版本的发布说明，确认 Node.js（>= 24）、pnpm、数据库与自定义插件的兼容性要求。
- 准备可恢复的数据库备份，保存运行配置、密钥、文件存储和匹配的旧版构建产物。
- 在隔离验证环境中演练，确保无法连接生产数据库或发出真实业务通知。除非禁用自动执行，否则新版本首次启动可能自动应用迁移，因此必须在启动前完成备份和干跑检查。

### 使用 Agent 与 nocobase-app-upgrade Skill 升级

在应用根目录打开 Coding Agent。内置升级工作流位于 `.agents/skills/nocobase-app-upgrade/SKILL.md`，由 `postinstall`（`pnpm nocobase skills sync`）自动同步。若 Skill 缺失，先按锁文件安装依赖或执行：

```bash
pnpm nocobase skills sync
```

该 Skill 会引导 Agent 执行三方对比（`BASE → TARGET` 与 `BASE → PROJECT`），在制定计划前拉取目标版本的 `@nocobase/app-skills` 升级指引，支持同版本线升级及明确的版本转换（社区版 → 专业版/企业版、专业版 → 企业版），协调已弹出（eject）的插件覆盖代码，并执行完整验收。可使用如下提示词：

```text
请把当前应用使用的 NocoBase 模板与核心依赖升级到当前发布通道的新版。

先检查并给我一个具体计划，暂时不要修改项目：
- 当前是什么版本，准备升级到哪个版本；如果已是目标版本，说明无需升级，不做降级。
- 这次升级会影响哪些功能、依赖、配置、已弹出的插件覆盖文件和插件，有哪些变化需要我决定。
- 怎样保留已有业务功能、主题、用户权限和数据，以及出问题后如何恢复。
- 是否有无法撤销的数据变更，或需要修复的历史记录，分别说明原因和影响。

我确认计划后，请遵循 .agents/skills/nocobase-app-upgrade/SKILL.md 在独立分支完成修改。
不要覆盖当前应用、清空数据库，也不要在验收通过前提前修改 defaultTemplateVersion。
请在独立测试环境验证旧数据、登录、普通用户权限和核心业务流程。
最后报告升级前后的版本、所做调整、验证结果与未完成事项。
正式环境部署另行确认。
```

### 手动三方对比合并模板

1. **确认基线与目标版本**（在应用根目录的同一个 Bash 会话中执行，保留环境变量）：

```bash
git status --short
git rev-parse HEAD
node -p "JSON.stringify(require('./package.json').nocobase, null, 2)"

BASE_PACKAGE=$(node -p "require('./package.json').nocobase.templatePackage")
BASE=$(node -p "require('./package.json').nocobase.defaultTemplateVersion")
# 商业模板（@nocobase/app-template-pro / @nocobase/app-template-enterprise）
# 需附加参数：--@nocobase:registry=https://pkg-v3.nocobase.com/
npm view "$BASE_PACKAGE" dist-tags --json
```

除非指定了确切版本或预发布通道（如 `REQUESTED_VERSION` 或 `beta`），否则默认优先解析 `latest` 标签。按语义版本比较 `BASE` 与 `TARGET`：版本相同则无需升级，目标更旧则立即停止不做降级。确认目标更新后创建分支：

```bash
TARGET=$(npm view "$BASE_PACKAGE@latest" version --prefer-online)
printf 'Template: %s\nBase: %s\nTarget: %s\n' "$BASE_PACKAGE" "$BASE" "$TARGET"
git switch -c "chore/upgrade-template-$TARGET"
```

2. **拉取两个版本的模板包与目标升级指引**到仓库外的临时目录：

```bash
WORK=$(mktemp -d)

for VERSION in "$BASE" "$TARGET"; do
  ARCHIVE=$(npm pack "$BASE_PACKAGE@$VERSION" --prefer-online --ignore-scripts --silent --pack-destination "$WORK")
  mkdir -p "$WORK/$VERSION"
  tar -xzf "$WORK/$ARCHIVE" -C "$WORK/$VERSION" --strip-components=1
done

diff -rq "$WORK/$BASE" "$WORK/$TARGET"
```

发现差异时 `diff` 返回退出码 `1` 属于正常现象。同时阅读 `$WORK/$TARGET/AGENTS.md` 以及 `$WORK/$TARGET/package.json` 声明的目标版本 `@nocobase/app-skills` 中的升级参考（涵盖权限、实时通信、表单反馈、列表反馈、插件覆盖等变更清单）。

3. **逐文件合并源码与依赖**。同时对比 `BASE → TARGET`（模板上游变化）和 `BASE → PROJECT`（项目自身定制）：

```bash
diff -u "$WORK/$BASE/client/routes.ts" "$WORK/$TARGET/client/routes.ts"
diff -u "$WORK/$BASE/client/routes.ts" client/routes.ts
```

| 内容 | 合并方式 |
| --- | --- |
| 未定制的框架文件 | 直接采用目标版本（包括只读的 `client/locales/system/` 与未改动的 `client/components/ui/` 基础组件） |
| 双方都改过的文件 | 手动融合双方意图，保留业务路由、自定义主题、应用壳定制及应用标识（`client/runtime.ts`、`client/service-provider.ts`） |
| `package.json` | 合并目标模板的依赖版本与脚本，保留应用名称、业务 `version`、自定义依赖、内部 `workspace:*` 包和脚本 |
| 插件注册 | 一起核对 `client/plugins.ts`、`server/plugins.ts`、`cli/plugins.ts`，保留业务仍在使用的插件 |
| 数据库迁移与种子 | 保留已执行迁移的原始路径与内容，通过新增迁移进行修正 |
| Agent 指引 | 合并 `AGENTS.md` 与 `.agents/rules/` 中的项目定制，`.agents/skills/` 通过 `pnpm nocobase skills sync` 重新生成 |

在删除目标模板移除的文件或 `@nocobase/*` 包之前，先在 `client/`、`server/`、`cli/`、`database/`、`tests/` 中检索引用。确认可移除的 NocoBase 包应在其仍声明于依赖中时执行 `pnpm nocobase package remove <包名>`，一并清理依赖、Skills 和插件注册。

4. **安装依赖、整理锁文件并同步 Skills**（验证通过前仍保持 `defaultTemplateVersion` 为 `BASE`）：

```bash
pnpm install
pnpm dedupe
pnpm nocobase skills sync
```

检查 `pnpm-lock.yaml` 变化，遇到版本冲突用 `pnpm why <包名>` 排查，不要通过删除锁文件绕过。若应用中存在已弹出（eject）的插件页面或 API 路由，合并上游变更后在启动前运行两项校验（见[插件管理](../capabilities/plugin-management.md)）：

```bash
pnpm nocobase plugin eject --status
pnpm nocobase plugin eject --check
```

5. **在隔离环境检查并应用数据库迁移**。确认配置指向独立验证数据库后，在启动新版本前执行两项只读预检：

```bash
pnpm nocobase db apply --dry-run --json
pnpm nocobase db repair --dry-run --json
```

`db apply --dry-run` 列出待执行的迁移与种子，`db repair --dry-run` 检查已执行任务的校验和（多连接应用须为对应连接附加 `--connection <名称>`）。遇到未在发布说明中解释的校验和偏差时立即停止，不要把 `db repair` 当成例行步骤，也不要修改历史迁移文件。确认备份与预检无误后在隔离环境执行：

```bash
pnpm nocobase db apply --json
```

生产数据库迁移属于部署流程，切勿把开发项目直接连向生产库执行上述命令。

## 验证、定稿与回退

在应用根目录执行完整质量检查套件（见[测试与质量检查](testing-and-checks.md)）：

```bash
pnpm check
```

在隔离验证环境执行 `pnpm dev` 并核验：

- 登录、导航、系统设置、个人设置、语言切换和自定义主题预设工作正常。
- 保留的业务数据、角色权限（包括受限用户与只读用户）、后台任务、实时推送和插件集成在刷新与重启后均正常。
- 若已针对隔离测试环境配置 Playwright 端到端测试，运行 `pnpm test:e2e`。

所有静态检查、自动化测试与运行验证全部通过后，再将 `package.json` 中的 `nocobase.defaultTemplateVersion` 更新为本次固定的 `TARGET` 版本（商业模板同步更新 `upstreamTemplateVersion` 和 `upstreamTemplateCommit`），随后将合并后的源码、清单与锁文件一并提交。

部署升级后的版本时，保留配套的旧构建产物、运行配置与数据库／文件备份。若需要回退且旧运行时无法兼容升级后的表结构，应恢复配套的数据库与文件备份，并妥善处理备份之后的业务写入。
