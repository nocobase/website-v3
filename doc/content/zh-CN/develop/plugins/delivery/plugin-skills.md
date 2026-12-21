---
title: 插件 Skill 与开发指引
metaDescription: 在 skills/ 中为应用 Agent 编写并同步插件使用 Skill，同时在插件根目录的 AGENTS.md 中维护源码级的开发与验证约定。
---

一个 NocoBase 3 插件包含两类面向不同对象、承担不同职责的 Agent 指引：

| 文件 | 面向对象 | 核心内容 | 是否由 `skills sync` 同步 |
| --- | --- | --- | --- |
| `<plugin>/skills/<skill>/SKILL.md` | 消费该插件的应用 Agent | 公开入口、前提条件、集成流程、权限与验证方法 | 是（复制到 `<app>/.agents/skills/<skill>/`） |
| `<plugin>/AGENTS.md`（及 `CLAUDE.md`） | 维护该插件源码的开发者与 Agent | 内部职责、文件边界、兼容性契约与检查命令 | 否（保留在插件根目录） |

插件 Skill 不会实现功能，也不会自动注册 Client、Server 或 CLI 运行时入口。将面向使用方的接入知识留在 `skills/`，将源码级维护约定留在 `AGENTS.md`，可让两份文档各自保持精炼准确。

## 编写插件 Skill（`skills/`）

### 何时需要 Skill 与命名归属规则

当应用 Agent 需要频繁调用插件 API、组合公开组件或 Hook、解析 `ServiceToken`、执行 CLI 命令或排查配置时，应提供插件 Skill。只包含普通单一页面、无需额外接入流程的插件不必为凑目录而写 Skill。

新建插件时可用 `--with skills` 生成草稿（`pnpm create @nocobase/plugin@beta <name> --with skills`），注册前必须将草稿替换为经验证的真实能力；已有插件（如[命令行扩展](cli-extensions.md)中的 `notice-cli`）直接添加 `skills/` 目录即可，无需重新生成：

```text
packages/app-plugin-notice-cli/
├── cli/
├── skills/
│   └── nocobase-app-plugin-notice-cli/
│       └── SKILL.md
└── package.json
```

严格遵循包归属命名规范：

- `@nocobase/app-plugin-notice-cli` 拥有前缀 `nocobase-app-plugin-notice-cli`。
- 自定义 scope 同样保留在前缀中：`@acme/app-plugin-notice-cli` 对应 `acme-app-plugin-notice-cli`，不能占用 `nocobase-app-plugin-notice-cli`。
- 需要拆分为多个 Skill 时，按独立的应用任务拆分（而不是按 `client/`、`server/` 目录拆分），在同一前缀后追加小写连字符后缀（如 `nocobase-app-plugin-audit-log` 与 `nocobase-app-plugin-audit-log-diagnostics`）。
- 切勿占用其他包的前缀，或占用属于 `@nocobase/app-skills` 的保留名 `nocobase-app-plugin-development`。

确保插件 `package.json` 的 `files` 同时包含 `dist` 和 `skills`（Skills 无需 TypeScript 编译，但必须随发布包分发）：

```json
{
  "files": ["dist", "skills"]
}
```

### 编写面向任务的可执行 Skill

围绕应用 Agent 接到的具体任务组织 `SKILL.md`：frontmatter 的 `name` 与目录名保持一致，`description` 明确说明适用触发场景与排除边界。`SKILL.md` 聚焦路由、前提条件、最短可执行步骤、归属边界与验证方法，较长的 Schema 或排错表拆分到同目录下直接链接的 `references/` 文件中。

示例 `skills/nocobase-app-plugin-notice-cli/SKILL.md`：

````markdown
---
name: nocobase-app-plugin-notice-cli
description: Preview notice text with the installed notice-cli plugin when checking whitespace or character counts. Does not save, publish or send notices.
---

# Preview notice text

Work from the target App root. This Skill describes the public CLI of the installed plugin; do not import its private source files.

## Prerequisites

The App depends on `@nocobase/app-plugin-notice-cli` and registers its `./cli` export in `cli/plugins.ts`. If the command is unavailable, check the installed package exports and registration before retrying.

## Preview

Run:

```bash
pnpm nocobase notice-cli preview --text "Hello" --json
```

The command trims surrounding whitespace, accepts 1-200 UTF-16 code units after trimming, and returns `result.text` plus `result.length` counted in Unicode code points. It creates no records and starts no App background services. For deployment-only use, run the built CLI entry instead of pnpm.

A successful result has `ok: true`, `result.text: "Hello"` and `result.length: 5`. Blank or oversized text returns `error.code: "INVALID_TEXT"` and a nonzero exit status. Report the error and correct the input; do not retry unchanged input.

This capability does not store, publish or send notices. Those actions need a separate implemented capability and the user's request.
````

### 写清归属、公开入口、权限与 UI 资产边界

每份 Skill 都应把归属和公开边界交代清楚：

| 应明确说明 | 切勿引导应用 Agent 执行 |
| --- | --- |
| 公开包导出、原始 `ServiceToken`、API、CLI 命令与 UI Library 资产 | 导入私有源码文件或未公开的深层路径 |
| 独立的认证身份、资源与操作权限、数据范围 | 把隐藏前端按钮当作服务端授权 |
| 应用自备前提（业务表、权限配置、配置项、运行时注册） | 看到文件存在就假定功能已注册启用 |
| 稳定错误码、输出结果、幂等要求与可观测验收步骤 | 凭偶发日志猜测成功，或用 `plugin inspect` 替代行为验证 |
| 已实际实现的能力与明确的非支持边界 | 把规划中的设计写成已可调用的功能 |

对容易误判的边界务必直白说明：例如仅导入公开的 Client 组件并不意味着要把插件加入 `client/plugins.ts`（只有提供 `./client` 工厂声明时才注册）；服务端调用方必须从公开入口导入原始 `ServiceToken`，不可用同名字符串重建。

如果配套提供通过 UI Library（`shadcn add`）分发的源码资产，应在 Skill 中写明资产标识、依赖项、所需后端与路由/翻译前提，并强调安装到应用中的 UI 源码由应用维护，升级插件包不会自动覆盖它。详见[组件、样式与主题 Token](../client/components-and-tokens.md)。

### 同步与验证插件 Skill

执行 `pnpm nocobase plugin register` 时默认会同步插件自带的 Skills（除非传入 `--no-skills`）。也可以在目标 App 根目录手动同步：

```bash
# 同步所有直接声明的 @nocobase/* 依赖及已注册插件的 Skills
pnpm nocobase skills sync

# 仅同步指定已安装包
pnpm nocobase skills sync --package @nocobase/app-plugin-notice-cli
```

应用中的整个 `.agents/` 目录属于自动生成且被 Git 忽略的状态，归属关系记录在 `.agents/.skills-sync.json`。全量同步会自动清理已卸载包留下的副本，同时保留名称不以 `nocobase-` 开头的应用自有 Skill。切勿直接修改 `.agents/skills/` 中的副本，应修改 `<plugin>/skills/` 后重新同步。

同步完成后验证两件事：

1. 确认 `<app>/.agents/skills/<skill>/SKILL.md` 已就位，且 `pnpm --filter <plugin> pack` 的包内包含 `skills/`。
2. 让 Agent 按该 Skill 在目标 App 中实际执行（例如运行 `preview --text "Hello" --json` 并验证空文本报错），确认每条命令、权限和结果与实现一致。
3. 当公开导出、命令、入参、输出、权限或验证步骤变更时，在同一次改动中同步更新 `skills/`。

## 维护插件开发指引（`AGENTS.md`）

### 文件位置与 `CLAUDE.md` 关系

`@nocobase/create-plugin` 会在每个插件根目录生成 `AGENTS.md` 与 `CLAUDE.md`：

```text
my-app/
├── AGENTS.md                       # 应用级整体开发约定
├── .agents/skills/                 # 从依赖同步的开发与使用 Skills
└── packages/
    └── app-plugin-notice-cli/
        ├── AGENTS.md              # 本插件的源码维护约定
        ├── CLAUDE.md              # 引用 @AGENTS.md
        ├── README.md              # 插件说明与集成方式
        ├── cli/                   # 实现代码
        ├── tests/                 # 测试用例
        └── skills/                # 面向使用方的 Skills（按需）
```

保留 `CLAUDE.md` 中的 `@AGENTS.md` 引用，确保维护规范只有一份权威来源。生成的 `AGENTS.md` 会指向来自 `@nocobase/app-skills` 的 `.agents/skills/nocobase-app-plugin-development/SKILL.md`；在其中补充本插件特有的约定，不要重复抄录通用插件开发指南。

### 在 `AGENTS.md` 中记录哪些内容

优先记录 Agent 无法仅靠文件名判断的工程约定：

| 主题 | 记录要点 |
| --- | --- |
| 职责与边界 | 本插件负责什么，哪些数据、权限和规则归属应用或其他插件 |
| 关键入口 | 实现模块与对应的声明、注册和公开导出文件 |
| 联动更新 | 修改能力时必须同步检查的声明、依赖、测试、README 与 Skill |
| 兼容性契约 | 已被外部依赖的公开路径、CLI 参数、响应结构、错误码、`operationId` 与 `ServiceToken` |
| 验证命令 | 执行目录、实际包脚本、预期输出以及是否需要目标应用验证 |
| 特殊约束 | 易混淆规则（如 UTF-16 与 Unicode 码点计数）、迁移限制或资源释放顺序 |

追加到 `packages/app-plugin-notice-cli/AGENTS.md` 的示例小节：

````markdown
## notice-cli maintenance

### Responsibility

This plugin previews text through `notice-cli preview`. It does not save,
publish, or send notices, and the preview command does not start application services.

### Implementation and public contract

- `cli/preview.ts` implements the preview command.
- `cli/index.ts` declares commands. Preserve the generated `info` command when adding commands.
- `package.json` exposes `./cli` for source and compiled consumers. Keep both mappings valid.
- Input is trimmed and must contain 1-200 UTF-16 code units after trimming.
- `result.text` is the trimmed value; `result.length` counts Unicode code points.
- Blank or oversized text returns `INVALID_TEXT` with exit code 2.

### Changes and verification

When changing command behavior, update `tests/cli/preview.test.ts`, `README.md`,
and `skills/nocobase-app-plugin-notice-cli/SKILL.md` where affected.

Run from the owning application root:

```bash
pnpm --filter @nocobase/app-plugin-notice-cli test tests/cli/preview.test.ts
pnpm --filter @nocobase/app-plugin-notice-cli typecheck
pnpm --filter @nocobase/app-plugin-notice-cli build
```

After the application's `cli/plugins.ts` registers this plugin, verify:

```bash
pnpm nocobase notice-cli preview --text " Hello " --json
```

Expect `ok: true`, `result.text: "Hello"`, and `result.length: 5`.
````

### 验证并随插件持续演进

通过一次真实维护任务检验 `AGENTS.md`：核对列出的路径均存在、命令与当前 `package.json` 脚本一致（不要把仅适用于 NocoBase 源码仓库的检查脚本抄进普通 App 插件的 `AGENTS.md`），并清楚区分插件内部检查与目标应用验收。

及时清理临时排错记录和过期步骤，在公开契约变化时同步更新 `AGENTS.md`、`README.md`、测试与 `skills/`。相关参考见[创建插件与目录结构](../start/create-and-structure.md)、[插件清单与公开入口](../start/manifest-and-exports.md)、[测试与验证](testing-and-verification.md)、[测试与检查](../../app/engineering/testing-and-checks.md)和[构建与发布](build-and-publish.md)。
