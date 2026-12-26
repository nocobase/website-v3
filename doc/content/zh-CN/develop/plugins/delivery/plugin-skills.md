---
title: 插件 Skills
metaDescription: 在 skills/ 中为宿主应用 Agent 编写并同步插件集成 Skill，同时在插件根目录的 AGENTS.md 中维护源码级开发与验证约定。
---

一个 NocoBase 3 插件可以包含两类面向不同受众、承担不同职责的 Agent 指引：

| 文件 | 面向对象 | 核心内容 | 是否由 `skills sync` 同步 |
| --- | --- | --- | --- |
| `<plugin>/skills/<skill>/SKILL.md` | 使用该插件的宿主应用 Agent | 公开入口、前置条件、集成步骤、权限与验收方法 | 是（同步到 `<app>/.agents/skills/<skill>/`） |
| `<plugin>/AGENTS.md`（及 `CLAUDE.md`） | 维护插件源码的开发者与 Agent | 内部模块分工、修改联动、兼容性契约与检查命令 | 否（留在插件根目录） |

插件 Skill 只说明如何使用插件的公开契约，**不会**实现运行时逻辑，也**不会**自动注册 Client、Server 或 CLI 入口。把面向使用方的接入说明放在 `skills/`，把源码维护约束留在 `AGENTS.md`，可以让两份文档各自保持精炼。

## 编写插件 Skill（`skills/`）

### 何时需要编写与包归属命名规则

当应用 Agent 需要调用插件公开 API、组合导出组件或 Hook、解析 `ServiceToken`、执行 CLI 命令或排查配置时，应提供插件 Skill。只包含简单独立页面、没有额外集成步骤的插件不必强行添加。

新建插件时可用 `--with skills` 生成草稿，注册前必须替换为经验证的真实能力；已有插件直接新建 `skills/` 目录即可：

```text
packages/app-plugin-notice-cli/
├── cli/
├── skills/
│   └── acme-app-plugin-notice-cli/
│       └── SKILL.md
└── package.json
```

Skill 目录名与 frontmatter `name` 必须一致，并严格遵守包归属前缀（全小写短横线命名）：

- `@nocobase/app-plugin-notice-cli` 对应前缀 `nocobase-app-plugin-notice-cli`。
- 自定义作用域保留在前缀中：`@acme/app-plugin-notice-cli` 对应 `acme-app-plugin-notice-cli`，不得占用 `nocobase-*` 前缀。
- 拆分多个 Skill 时按**独立的宿主任务**拆分（而不是按 `client/`、`server/` 目录拆分），在归属前缀后追加任务后缀（如 `acme-app-plugin-audit-diagnostics`）。
- 切勿占用其他包的前缀或保留名 `nocobase-app-plugin-development`。

确保插件 `package.json` 的 `files` 同时包含 `dist` 与 `skills`，让 Skills 随发布包一并分发：

```json
{
  "files": ["dist", "skills"]
}
```

### 面向宿主任务组织 `SKILL.md`

围绕应用 Agent 实际会接到的任务组织内容：

- `description` 写明具体触发条件与明确的排除边界。
- `SKILL.md` 保持短小可执行，只写前提条件、最短集成步骤、权限与归属边界、可观测验收标准；较长的参数表或排错说明拆到同目录的 `references/` 下并直接链接。
- 下表汇总了编写时应明确交代的边界：

| 应写清的内容 | 切勿引导应用 Agent 做的事 |
| --- | --- |
| 公开子路径导出、原始 `ServiceToken`、API 路径、CLI 命令与 UI Library 资产 | 导入插件私有源码文件或未公开深层路径 |
| 认证身份、资源与操作权限、数据范围与公开接口边界 | 把隐藏前端按钮当成服务端权限校验 |
| 应用自备前提（业务表、配置段、角色授权、显式插件注册） | 看到依赖已安装就假定插件已注册启用 |
| 稳定错误码、输出字段、幂等要求与可观测验收方法 | 用 `plugin inspect` 替代真实行为验证 |
| 仅描述当前已实现的能力与明确不支持的范围 | 把规划中但未实现的接口写进 Skill |

对于容易误判的边界务必直白点出：例如仅导入公开的 Client 组件不需要把插件加入 `client/plugins.ts`（只有提供 `./client` 运行时插件工厂时才注册）；服务端消费方必须导入提供方公开的原始 `ServiceToken`，不能用同名字符串重新创建。

最小 `SKILL.md` 示例：

````markdown
---
name: acme-app-plugin-notice-cli
description: Preview notice text with the installed notice-cli plugin when checking whitespace or character counts. Does not save, publish, or send notices.
---

# Preview notice text

Work from the target App root using the plugin's public CLI; do not import private source files.

- **Prerequisites**: `@acme/app-plugin-notice-cli` is installed and its `./cli` entry is registered in `cli/plugins.ts`.
- **Command**: run `pnpm nocobase notice-cli preview --text "Hello" --json`.
- **Contract**: trims surrounding whitespace, accepts 1-200 UTF-16 code units, and returns `ok: true`, `result.text`, and `result.length` (Unicode code points). Blank or oversized text exits nonzero with `error.code: "INVALID_TEXT"`.
- **Scope**: read-only preview; does not persist, publish, or send notices.
````

### 同步与验证插件 Skill

在目标 App 中执行 `pnpm nocobase plugin register` 默认会自动同步插件自带的 Skills（除非传 `--no-skills`）；也可以随时在 App 根目录手动同步：

```bash
# 全量同步所有直接声明的 @nocobase/* 依赖与已注册插件的 Skills
pnpm nocobase skills sync

# 仅同步指定已安装包
pnpm nocobase skills sync --package @acme/app-plugin-notice-cli
```

注意应用侧 `.agents/` 的归属边界（与模板 `.gitignore` 一致）：

- **`.agents/skills/`、`.claude/skills/` 与 `.agents/.skills-sync.json`** 是同步生成的产物，已加入 `.gitignore`，切勿直接编辑副本；全量同步会自动清理已卸载包留下的旧 Skill，同时保留非 `nocobase-` 前缀的应用自有 Skill。
- **`.agents/rules/`** 归应用所有并提交 Git，不受 `skills sync` 覆盖。

同步完成后核对三件事：

1. 确认 `<app>/.agents/skills/<skill>/SKILL.md` 已同步，且 `pnpm --filter <plugin> pack` 的归档中包含 `skills/`。
2. 在目标 App 中按 Skill 实际执行一遍完整集成与报错路径，确认命令、入参、权限与输出完全匹配实现。
3. 只要公开导出、命令、入参、权限或验收步骤变更，在同一次改动中更新 `skills/`。

## 维护插件开发指引（`AGENTS.md`）

`@nocobase/create-plugin` 会在插件根目录生成 `AGENTS.md` 与 `CLAUDE.md`（后者仅引用 `@AGENTS.md`，保持单一权威来源）。在 `AGENTS.md` 中重点补充 Agent 无法从目录名直接推断的插件特有约定，不要重复抄录通用的插件开发指南：

| 主题 | 记录要点 |
| --- | --- |
| 职责与归属 | 本插件负责什么，哪些表、权限或流程归宿主应用或其他插件 |
| 关键入口与联动 | 核心模块路径，以及改动能力时须同步更新的导出、测试、README 与 Skill |
| 兼容性契约 | 已被外部消费的导出路径、API 路径、`operationId`、CLI 参数、错误码与 `ServiceToken` |
| 验证命令 | 从 App 根目录运行的实际包脚本（如 `pnpm --filter <pkg> check`）与宿主验收步骤 |
| 特殊约束 | 容易踩坑的细节（如字符计数规则、迁移约束、关闭时资源释放顺序） |

公开契约变更时同步维护 `AGENTS.md`、`README.md`、测试与 `skills/`，及时删除临时排错记录。

## 相关文档

- 插件目录布局、包清单与公开入口：[插件结构](../start/plugin-structure.md)
- 插件测试与发布打包：[测试](testing.md)、[构建与发布](build-and-publish.md)
