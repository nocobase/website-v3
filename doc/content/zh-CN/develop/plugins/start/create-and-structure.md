---
title: 创建插件与目录结构
metaDescription: 在已有 NocoBase 3 应用中使用 @nocobase/create-plugin 生成本地插件骨架、选择能力、理解目录职责，并将运行时入口接入 App。
---

先按[开发你的第一个应用](../../../getting-started/develop-your-first-app.md)创建一个 App 并完成依赖安装。本地插件生成在 App 的 `packages/` 目录下，与应用一起开发、测试和构建。

你可以让 Coding Agent 帮你创建，也可以手动运行 `pnpm create @nocobase/plugin@beta`。两种方式都基于 `@nocobase/create-plugin`，不需要先克隆 NocoBase 源码仓库。

## 使用 Agent 创建插件

插件开发指引随 App 的 `@nocobase/app-skills` 提供，并同步到 `.agents/skills/nocobase-app-plugin-development/SKILL.md`，无需全局安装。若文件缺失，先检查已安装的包是否包含该 Skill：包含时运行 `pnpm nocobase skills sync`，否则按[构建与升级](../../app/engineering/build-and-upgrade.md)升级到兼容版本，不要单独更新某一个框架包。

在应用目录中打开 Agent，说明插件的名称和用途即可：

```text
帮我创建一个叫 demo-tools 的插件，用来扩展当前应用的命令行工具。
先生成基础结构，并检查它能否正常构建。
```

Agent 会调用 `@nocobase/create-plugin`，根据用途选择能力、基于当前 App 已安装的包解析依赖并检查生成结果。把示例中的名称和用途换成实际需求即可，无需逐项指定命令参数和文件改动。

## 手动创建插件

以下命令均在 App 根目录执行，并使用应用要求的 Node.js 和 pnpm 版本。创建工具与 App CLI 需支持 App 工作区；`@beta` 选择创建工具的 beta 发布渠道。下面以仅包含 `cli` 能力的 `demo-tools` 为例，无需启动数据库或 Web 服务。

### 创建工具会完成什么

`@nocobase/create-plugin` 根据所选能力生成一个可继续开发的插件包，并接入当前 App 的 pnpm 工作区。

| 工作 | 自动完成的内容 |
| --- | --- |
| 插件骨架 | 包清单（`package.json`）、基础标记文件（`package.ts`）、开发指引（`AGENTS.md`、`CLAUDE.md`），以及 TypeScript、代码检查与构建配置 |
| 能力代码 | 按 `--with` 选择生成对应目录、静态声明、示例或草稿，以及配套测试 |
| 公开入口 | 按能力生成 Client、Server、CLI 或组件导出，并配对源码与构建产物的导出映射 |
| 依赖声明 | 按能力归类依赖，并从当前 App 已安装的包中解析兼容版本 |
| 工作区接入 | 将插件放入 `packages/app-plugin-<name>/`，补充必要的工作区设置和 App 的 `workspace:*` 本地依赖 |
| 安装 | 默认安装依赖并更新锁文件；可用 `--no-install` 推迟 |

创建完成后，还需要实现业务逻辑、完善测试，并将实际提供的运行时入口注册到 App。创建工具只生成可检查的接线骨架，不会凭空编写业务页面、接口或权限规则，也不会发布插件或执行数据库迁移。

### 显式选择插件能力

基本用法：

```bash
pnpm create @nocobase/plugin@beta <name> --with <capability>
```

`--with` 选择的是**要生成的代码能力**，不是安装已有插件，也不是启用现成业务功能。必须至少选择一种能力，或使用 `--empty` 只生成包基础结构。组合多个能力时重复传入 `--with`（重复项会自动去重），不要用逗号拼接；同时省略 `--with` 和 `--empty` 会报错。

| 类别 | `--with` 值 | 生成内容 | 仍需自行实现 |
| --- | --- | --- | --- |
| 客户端 | `client.routes` | `client/routes.ts` 路由声明骨架及测试 | 页面组件、路径、导航和访问条件 |
| 客户端 | `client.components` | 示例 `client/components/plugin-component.tsx`、公开导出及测试 | 可复用组件的界面、Props 和交互 |
| 客户端 | `client.service-providers` | `client/providers/` 中的 ServiceProvider 骨架及测试 | 浏览器端服务注册与生命周期处理 |
| 客户端 | `client.react-providers` | `client/contexts.ts`、Provider 组件、`client/react-providers/` 声明及测试 | React 上下文数据、状态和组件树组合 |
| 客户端 | `client.locales` | `client/locales/` 中的语言文件和聚合入口 | 实际翻译文案及组件中的调用 |
| 服务端 | `server.service-providers` | `server/services/`、`server/providers/`、`server/tokens.ts` 及测试 | 服务契约、业务逻辑和服务注册 |
| 服务端 | `server.routes` | `server/routes/index.ts` 路由声明骨架及测试 | API 或 Root Route 的方法、路径、校验、认证授权和响应 |
| 服务端 | `server.jobs` | `server/jobs/` 中的示例 `JobExecutor` 任务、管理执行器的 Provider 及测试 | 任务逻辑、提交时机、重试与幂等约束 |
| 服务端 | `server.locales` | `server/locales/` 中的语言文件和聚合入口 | 服务端使用的翻译文案 |
| 数据库 | `database` | `database/migrations/`、`database/seeds/` 中的 `.ts.example` 草稿、服务端资源声明、测试以及构建时清单生成 | 具体表结构、迁移和种子逻辑；完善后重命名为 `.ts` 才会生效 |
| CLI | `cli` | `cli/index.ts`、示例 `info` 命令、`./cli` 导出及测试 | 实际命令、参数、输出和错误处理 |
| Skills | `skills` | `skills/<plugin-skill-name>/SKILL.md` 草稿并纳入包分发 | 面向使用该插件的应用 Agent 的集成指引 |

选择能力时注意几条边界：

- 客户端的 `ServiceProvider` 负责应用服务与生命周期，React Provider 负责向组件树提供上下文，两者按需分别选择。包含客户端代码时还会生成 `components.json` 和 `client/styles.css`，用于 shadcn 配置与样式入口。
- `server.routes` 不会自动生成 CRUD 接口，也不要求同时选择 `server.service-providers`；需要独立业务服务时再组合。`server.jobs` 已包含管理执行器的 Provider，任务后端由 App 配置。
- 语言能力需要显式选择：只选路由或 Provider 不会自动生成语言资源目录。
- `skills` 面向使用插件的应用 Agent；插件根目录的 `AGENTS.md` 面向维护插件源码的开发者和 Agent，属于基础文件，无需额外选择 `skills`。

### 运行时入口如何推导

创建工具会根据所选能力自动推导运行时入口，没有单独的 `--with client` 或 `--with server` 选项：

| 所选能力 | 自动生成的运行时入口 |
| --- | --- |
| `client.routes`、`client.service-providers`、`client.react-providers`、`client.locales` 中任意一种 | `client/index.ts`、`client/plugin.ts` 和 `./client` 导出 |
| 任意 `server.*` 能力，或 `database` | `server/index.ts`、`server/plugin.ts` 和 `./server` 导出 |
| `cli` | `cli/index.ts` 和 `./cli` 导出 |
| 仅 `client.components` | 组件公开导出，不生成客户端插件注册入口 |
| 仅 `skills` 或 `--empty` | 不生成运行时入口 |

常见组合示例：

```bash
# 仅提供可复用组件
pnpm create @nocobase/plugin@beta feature-card --with client.components

# 包含页面、服务、接口和插件自有数据的业务模块
pnpm create @nocobase/plugin@beta orders \
  --with client.routes \
  --with server.service-providers \
  --with server.routes \
  --with database

# 提供工具命令，并附带 Agent 集成指引
pnpm create @nocobase/plugin@beta audit-tools --with cli --with skills

# 仅建立包基础结构
pnpm create @nocobase/plugin@beta shared-tools --empty
```

`--empty` 不能与 `--with` 混用。`--with all` 会选择当前工具版本支持的全部能力，适合查看完整骨架；日常开发应只显式选择真正需要的能力。

### 预览、生成与验证骨架

先只读预览生成计划：

```bash
pnpm create @nocobase/plugin@beta demo-tools --with cli --dry-run --json
```

dry-run 不会生成插件文件、不会改动 App，也不会安装 App 依赖（`pnpm create` 本身仍可能下载并缓存创建工具）。JSON 输出遵循统一的 `nocobase` 响应结构（`schemaVersion: 1`、`ok`、`command`、`status`、`result`、`warnings`）；dry-run 成功时返回 `ok: true` 和 `status: "success-noop"`，写入前可核对以下字段：

| 字段 | 应看到的结果 |
| --- | --- |
| `result.project` | `kind` 为 `application`，`root` 为当前 App 根目录 |
| `result.plugin` | 包名（`@nocobase/app-plugin-demo-tools`）及目标目录（`packages/app-plugin-demo-tools/`） |
| `result.requestedCapabilities`、`result.capabilities` | 请求的能力与规范化后的选择 |
| `result.derivedStructure` | 是否生成 Client 或 Server 插件入口（本例两者均为 `false`） |
| `result.files` | 计划生成的文件路径与原因，包含 `cli/index.ts`、`cli/info.ts` 及测试 |
| `result.projectEdits` | 计划修改的根文件（`package.json`，必要时含 `pnpm-workspace.yaml`）及其目标内容 |
| `result.dependencies` | 根据当前 App 已安装包解析出的插件依赖版本 |
| `result.nextSteps` | 后续安装、检查和注册建议 |

创建工具通过应用 `package.json` 中的 `nocobase.templateKind: "app"` 识别 App，并在写入前检查路径、包名和依赖兼容性；失败时返回非零退出码以及 `error.code` 和 `error.suggestions`（脚本应基于 `error.code` 分支，而非匹配人类可读文案）。

去掉 `--dry-run` 执行创建：

```bash
pnpm create @nocobase/plugin@beta demo-tools --with cli
```

创建工具会生成 `packages/app-plugin-demo-tools/`（默认 `private: true`），在保留现有工作区配置的前提下确保插件目录已纳入 `pnpm-workspace.yaml`，向 App 的 `dependencies` 添加 `"@nocobase/app-plugin-demo-tools": "workspace:*"`，根据已安装的 App 解析外部依赖版本并执行安装更新锁文件。不要把源码仓库中的 `catalog:` 或非本地包的 `workspace:` 范围复制到 App 插件中。

检查生成结果：

```bash
pnpm --filter @nocobase/app-plugin-demo-tools check
```

依赖安装只让包可被解析，运行时注册才决定 App 加载哪些能力。准备好后，在 App 根目录预览并注册运行时入口：

```bash
pnpm nocobase plugin register @nocobase/app-plugin-demo-tools --no-install --dry-run --json
pnpm nocobase plugin register @nocobase/app-plugin-demo-tools --no-install --json
```

### 命名规则、常用选项与常见问题

短名称 `demo-tools` 默认生成 `@nocobase/app-plugin-demo-tools`。如需保留组织 scope，直接传入完整包名：

```bash
pnpm create @nocobase/plugin@beta @my-company/app-plugin-audit-tools --with cli
```

目录仍为 `packages/app-plugin-audit-tools/`，注册时则使用完整包名。名称中的能力部分需以小写字母开头，只包含小写字母、数字和单连字符；已有目录或冲突包名会被拒绝。

| 选项 | 用途 |
| --- | --- |
| `--dir <directory>` | 显式指定目标 App，例如 `--dir ./my-app` |
| `--dry-run --json` | 只读预览生成文件、App 改动和依赖版本，不写入磁盘 |
| `--json` | 在 stdout 输出单个结构化 JSON 文档；安装日志输出到 stderr |
| `--no-install` | 写入插件和 App 文件但暂不安装；注册前需在 App 根目录执行 `pnpm install` |
| `--display-name <name>`、`--description <text>` | 设置显示名称与简介，含空格时使用引号 |
| `--help`、`-h` | 查看当前版本支持的能力和选项 |
| `--version` | 查看创建工具版本 |

| 现象 | 处理方式 |
| --- | --- |
| 找不到 App | 在 create-app 生成的应用根目录执行或传入 `--dir`，确认已完成依赖安装且工具版本支持 App 工作区 |
| 报错寻找 `packages/plugins` | 解析到了仅支持源码仓库的旧版创建工具。运行 `pnpm create @nocobase/plugin@beta --version` 核对版本，检查包管理器缓存与发布等待策略，改用支持 App 工作区的版本重新 dry-run；不要在 App 中手动建立 `packages/plugins` 绕过报错 |
| 缺少依赖或版本不兼容 | 先在 App 根目录完成 `pnpm install`，修复报错涉及的版本后再重新预览 |
| 目录、包名或应用依赖已存在 | 检查已有插件或改用不冲突的名称，不要覆盖现有插件 |
| 工作区规则排除了目标目录 | 检查 `pnpm-workspace.yaml` 的排除规则，按需调整后再预览 |
| 文件已生成但安装失败 | 保留已生成文件，排除安装故障后在 App 根目录重新运行 `pnpm install`，无需重新创建 |
| 想为已有插件新增能力 | 创建工具仅用于新建插件包；按下方目录结构补齐实现、声明、导出、依赖和测试，再更新应用注册 |
| 选了路由或数据库能力却没有现成功能 | 工具只生成声明骨架或 `.ts.example` 草稿；需要继续实现页面、接口或迁移并验证 |
| 包已安装但命令不可用 | 检查 `./cli` 导出和 `cli/plugins.ts` 注册，并从 App 根目录调用；注册状态异常时可运行 `pnpm nocobase plugin inspect <name> --json` 排查 |

## 插件在 App 中的位置

以公告栏插件为例（完整实现见[编写第一个插件](write-your-first-plugin.md)），它提供一个公告页面和一个读取公告的接口。实现并注册到 App 后的主要文件分布如下：

```text
my-app/
├── client/plugins.ts                          # App 注册客户端入口
├── server/plugins.ts                          # App 注册服务端入口
├── packages/
│   └── app-plugin-announcements/
│       ├── client/
│       │   ├── components/                    # 页面容器与标题组件
│       │   ├── pages/announcements.tsx        # 页面：请求接口并展示公告
│       │   ├── locales/                       # 菜单与页面翻译
│       │   ├── routes.ts                      # 页面路由与导航
│       │   ├── plugin.ts                      # 组合客户端贡献
│       │   └── index.ts                       # 公开客户端入口
│       ├── server/
│       │   ├── routes/index.ts                # 公告接口
│       │   ├── routes/schemas.ts              # 接口响应结构
│       │   ├── plugin.ts                      # 组合服务端贡献
│       │   └── index.ts                       # 公开服务端入口
│       ├── shared/announcement.ts             # 前后端共用数据类型
│       ├── tests/                             # 接口、页面与路由测试
│       ├── package.json                       # 依赖、导出与脚本
│       └── AGENTS.md                          # 插件开发指引
├── package.json                               # 通过 workspace:* 引用插件
└── pnpm-workspace.yaml                        # 包含插件目录
```

插件的 `package.json` 导出 `./client` 和 `./server`，App 在 `client/plugins.ts` 和 `server/plugins.ts` 中分别注册它们。该示例只读取固定数据，因此无需 `database/` 或 `cli/`。

## 完整目录结构

下面的 `demo-full` 汇总了本地插件全部能力的目录并集。实际只生成所选能力对应的目录；`client/pages/` 按需在开发中新增，`dist/` 在构建时生成。

```text
packages/app-plugin-demo-full/
├── client/                                     # 客户端（可选）
│   ├── components/                             # 插件维护的组件
│   │   ├── plugin-component.tsx
│   │   └── provider.tsx
│   ├── contexts.ts                             # React 上下文定义
│   ├── index.ts                                # 公开客户端入口
│   ├── locales/                                # 按需加载的客户端语言资源
│   │   ├── en-US.ts
│   │   ├── index.ts
│   │   ├── zh-CN.ts
│   │   └── …
│   ├── pages/                                  # 按需新增：懒加载页面模块
│   ├── plugin.ts                               # 静态客户端声明
│   ├── providers/                              # 客户端服务与生命周期
│   │   ├── demo-full.ts
│   │   └── index.ts
│   ├── react-providers/                        # React Provider 注册声明
│   │   └── index.ts
│   ├── routes.ts                               # 页面路由声明
│   └── styles.css                              # 客户端样式入口
├── server/                                     # 服务端（可选）
│   ├── index.ts                                # 公开服务端入口与显式命名导出
│   ├── jobs/                                   # JobExecutor 任务及所属 Provider
│   │   ├── demo-full.ts
│   │   └── provider.ts
│   ├── locales/                                # 按需加载的服务端语言资源
│   │   ├── en-US.ts
│   │   ├── index.ts
│   │   ├── zh-CN.ts
│   │   └── …
│   ├── plugin.ts                               # 静态服务端组合与绝对路径 baseDir
│   ├── providers/                              # 服务注册与生命周期
│   │   ├── demo-full.ts
│   │   └── index.ts
│   ├── routes/                                 # 直接 HTTP 路由贡献
│   │   └── index.ts
│   ├── services/                               # 领域业务实现
│   │   └── demo-full.ts
│   └── tokens.ts                               # 公开服务契约与原始 Token
├── database/                                   # 插件数据（可选）
│   ├── README.md
│   ├── migrations/                             # 迁移草稿，改为 .ts 后生效
│   │   └── 202610260001_demo_full_create_records.ts.example
│   └── seeds/                                  # 种子草稿，改为 .ts 后生效
│       └── 202610260002_demo_full_create_welcome_record.ts.example
├── cli/                                        # 命令行（可选）
│   ├── index.ts                                # CLI 插件声明
│   └── info.ts                                 # 示例命令实现
├── skills/                                     # 应用 Agent 集成指引（可选）
│   └── nocobase-app-plugin-demo-full/
│       └── SKILL.md
├── tests/                                      # 按能力组织的行为与集成测试
│   ├── cli/
│   │   └── info.test.ts
│   ├── client/
│   │   ├── component.test.tsx
│   │   ├── react-provider.test.tsx
│   │   ├── routes.test.ts
│   │   └── service-provider.test.ts
│   ├── database/
│   │   └── migrations.test.ts
│   └── server/
│       ├── jobs.test.ts
│       ├── plugin.test.ts
│       ├── routes.test.ts
│       └── service-provider.test.ts
├── dist/                                       # 构建输出：编译后的插件产物
├── components.json                             # 客户端代码的 shadcn 配置
├── package.json                                # 元数据、依赖、导出与脚本
├── package.ts                                  # 基础标记文件，确保空插件也可构建
├── tsconfig.json                               # 类型检查与编译配置
├── eslint.config.js                            # 代码检查配置
├── vitest.config.ts                            # 测试配置
├── .gitignore                                  # Git 忽略规则
├── .prettierignore                             # 格式化忽略规则
├── AGENTS.md                                   # 插件源码开发指引
├── CLAUDE.md                                   # 引用 AGENTS.md 的 Agent 入口
├── README.md                                   # 插件说明文档
└── CHANGELOG.md                                # 版本变更记录
```

创建 `client/pages/` 目录本身不会自动注册路由，需要通过 `client/routes.ts` 接入；同样，`server/jobs/` 下的文件不会自动发现，必须由所属 ServiceProvider 注册执行器。

## 入口如何接入 App

实现模块、插件声明、公开导出和应用组合根各自承担不同职责；完整的声明与导出契约见[插件清单与公开入口](manifest-and-exports.md)。

| 位置 | 职责 |
| --- | --- |
| 插件的组件、路由、服务或命令文件 | 实现具体功能 |
| 插件的 `client/plugin.ts`、`server/plugin.ts` | 静态组合各自运行时的贡献内容 |
| 插件的 `client/index.ts`、`server/index.ts` | 导出插件定义及刻意公开的命名符号 |
| 插件的 `cli/index.ts` | 直接声明并导出 CLI 插件，不需要单独的 `cli/plugin.ts` |
| 插件的 `package.json` | 通过 `exports` 和 `publishConfig.exports` 暴露运行时入口与公开子路径 |
| App 的 `client/plugins.ts`、`server/plugins.ts`、`cli/plugins.ts` | 显式注册应用要加载的插件入口 |

三端接入路径清晰独立：

```text
客户端：pages/announcements.tsx → client/routes.ts → client/plugin.ts
       → client/index.ts → package.json 的 ./client → App client/plugins.ts

服务端：server/routes/index.ts → server/plugin.ts
       → server/index.ts → package.json 的 ./server → App server/plugins.ts

命令行：cli/info.ts → cli/index.ts → package.json 的 ./cli → App cli/plugins.ts
```

插件内的 `client/plugin.ts` 与 App 内的 `client/plugins.ts` 属于不同包：前者定义插件贡献什么，后者决定应用加载哪些插件。新增页面或接口时只需更新插件内部实现和路由声明，App 已注册对应运行时入口时无需重复注册插件。

## 关键文件与归属边界

### 包清单与依赖分类

每个插件维护自己的 `package.json`，与 App 根目录清单相互独立：

| 字段 | 在插件中的作用 |
| --- | --- |
| `name`、`version` | 标识插件包名和版本 |
| `private` | 本地插件默认为 `true`，可在 App 中直接使用而无需发布到 npm |
| `exports` | 消费者可导入的路径，工作区开发时指向源码入口 |
| `publishConfig.exports` | 指向构建产物的导出映射，App 构建收集本地包时同样读取它 |
| `files` | 包分发内容（如 `dist/`，提供 Skills 时还包含 `skills/`） |
| `scripts` | 插件本地的 `check`、`typecheck`、`test`、`format` 和 `build` 命令 |

依赖必须声明在实际使用它的包中，并保持脚手架分类：普通服务端、数据库与 CLI 运行依赖放在 `dependencies`；共享宿主运行时、Token、React 上下文以及客户端值导入放在 `peerDependencies`；测试和构建工具放在 `devDependencies`。

### 数据库资源

`database/migrations/` 保存历史结构迁移，`database/seeds/` 保存初始化记录。生成的 `.ts.example` 是未启用的草稿，完善后去掉 `.example` 后缀并保持文件名与导出任务名一致。

`server/plugin.ts` 以绝对路径 `baseDir` 为基准声明这些目录：

| 加载代码 | `baseDir` 指向 | 数据库资源位置 |
| --- | --- | --- |
| 源码 `server/plugin.ts` | 插件根目录 | `database/migrations/`、`database/seeds/` |
| 编译产物 `dist/server/plugin.js` | 插件的 `dist/` | `dist/database/migrations/`、`dist/database/seeds/` |

保留生成的 `baseDir` 计算方式以及生成 `.manifest.json` 校验清单的构建脚本。构建仅产出资源文件，不会自动执行迁移。

### UI 组件与源码归属

`client/components/` 存放插件维护的组件，`client/pages/` 按需存放通过 `client/routes.ts` 接入的懒加载页面。带客户端代码的插件包含 `components.json` 和 `client/styles.css` 以配置 shadcn 与样式入口。`#components/*` 等包内别名在插件自己的 `package.json` 中定义，不依赖 App 的私有别名。

应用与插件都使用 shadcn 基础组件，并优先参考 [NocoBase UI Library](https://ui.nocobase.com/) 中的组件和区块。安装到 App 的源码由 App 维护，安装到插件的源码由插件维护。通过插件公开导出提供的组件仍由插件持续维护；若要通过 shadcn UI Registry 分发可编辑的 UI 源码资产，应放在 `packages/` 下独立的 Registry 包中维护。详见[组件、样式与主题 Token](../client/components-and-tokens.md)。

### AGENTS.md 与 skills/

| 文件 | 面向对象 | 用途 |
| --- | --- | --- |
| 插件根目录 `AGENTS.md` | 维护插件源码的开发者与 Agent | 说明插件内部开发规范与约束 |
| 插件根目录 `CLAUDE.md` | 在插件中工作的 Claude Code | 引用同一份 `AGENTS.md` |
| 插件 `skills/*/SKILL.md` | 使用插件的应用 Agent | 说明公开能力、前提条件、接入方式与验证方法 |
| App `.agents/skills/` | 开发应用的 Agent | 自动生成并被 Git 忽略的同步副本 |

在插件的 `skills/` 中维护集成指引，并通过 `pnpm nocobase skills sync` 同步到 App，切勿直接编辑 App 的 `.agents/skills/` 副本。详见[插件 Skill 与开发指引](../delivery/plugin-skills.md)。

### 测试与共享开发配置

`tests/` 按能力组织测试。保留 `@nocobase/create-plugin` 生成的基于 `@nocobase/dev-config` 的 `tsconfig.json`、`eslint.config.js` 和 `vitest.config.ts`：纯浏览器插件使用 `client-library`（不引入 Node 要求），服务端插件使用 `server-library`，全栈插件在本地补充 DOM/JSX 配置。新增能力时应同步更新实现、声明、公开导出、依赖和测试。

## 源码、插件构建与 App 构建

插件的 `dist/` 和 App 的 `dist/` 属于不同层级的构建产物：

| 位置 | 内容 |
| --- | --- |
| `packages/app-plugin-<name>/client/`、`server/` | 插件客户端与服务端源码 |
| `packages/app-plugin-<name>/dist/` | 编译后的 JavaScript、类型声明和数据库清单 |
| App 根目录 `dist/` | 应用构建产物，包含应用代码与打包后的运行依赖 |

从 App 根目录单独构建插件：

```bash
pnpm --filter @nocobase/app-plugin-announcements build
```

开发期间，App 通过工作区依赖和源码导出使用本地插件。准备交付应用时，在 App 根目录运行：

```bash
pnpm build
```

应用构建会按依赖顺序编译本地包，并依据编译产物导出映射将所需工作区包收集到 `dist/vendor/`。**本地插件无需先发布到 npm 即可随 App 一同构建和交付。**不要直接修改 `dist/`，应在修改源码后重新构建，并验证插件自身与完整应用构建。

## 下一步

- 跟随[编写第一个插件](write-your-first-plugin.md)完成全栈公告插件的实现、测试、注册和验证。
- 继续阅读[插件清单与公开入口](manifest-and-exports.md)，掌握包元数据、扩展声明、公开导出契约与跨插件协作。
- 日常安装、升级、禁用和移除插件见[插件管理](../../app/capabilities/plugin-management.md)。
- 需要跨多个应用独立管理版本并分发时，阅读[构建与发布](../delivery/build-and-publish.md)。
