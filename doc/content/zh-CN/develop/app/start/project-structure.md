---
title: 项目结构
metaDescription: 从搭建业务应用的视角熟悉 NocoBase 3 项目目录：区分业务区、模板骨架与运行数据，查清新增页面、接口、服务、配置与测试的落点和注册入口，掌握热更新/重启机制、改完即验命令、依赖归位与导入约定。
---

创建并初始化一个 NocoBase 3 应用后，你会拿到一个可直接编辑的前后端一体化源码工程。不需要一开始就通读模板底层文件，只要先分清**业务代码写在哪里、怎么接进应用、改完如何运行与验收**，就可以直接动手搭建功能。

> [!NOTE]
> 模板会随版本演进，不同应用启用的插件也不尽相同。无论是人工查阅还是 Agent 改代码，**以当前仓库实际的 `package.json`、`client/plugins.ts`、`server/plugins.ts`、`server/config/index.ts` 与 `.agents/skills/` 为第一事实来源**。

## 认识项目目录

### 顶层目录总览

以默认模板 `@nocobase/app-template-default` 为例，新建并初始化完成后的根目录如下（专业版与企业版模板在此基础上增加对应的预装插件与驱动，目录规则一致）：

```text
my-app/
├── client/                # React 前端源码（页面、组件、路由、多语言）
├── server/                # Node.js / Hono 服务端源码（API、服务、配置定义）
├── database/              # 按连接组织的数据库迁移与种子（默认连接为 main）
├── cli/                   # CLI 插件注册（可按需新建 cli/commands/）
├── tests/                 # 自动化测试与测试辅助工具
├── public/                # 静态资源（图片、图标等，原样提供访问）
├── ai/                    # 随应用 CLI 打包分发的业务 Skill
├── scripts/               # 构建与 UI 规范检查脚本
├── AGENTS.md              # Coding Agent 启动即读的项目规则索引
├── .agents/
│   ├── rules/             # 项目自维护的细则规则（提交到 Git）
│   └── skills/            # 从依赖包自动同步的官方 Skills（生成物，勿改）
├── config.example.yml     # 可提交的配置示例（不含真实密钥）
├── config.yml             # 本地环境配置与密钥（初始化生成，不提交 Git）
├── components.json        # shadcn 组件库配置
├── package.json           # 依赖、脚本、# 子路径导入与 nocobase 元数据
├── pnpm-lock.yaml         # 锁定的依赖版本（提交到 Git）
├── storage/               # 运行数据（上传文件、日志或本地数据库文件）
├── dist/                  # pnpm build 生成的生产产物
└── node_modules/          # 依赖包目录
```

`shared/`（前后端共享权限常量与纯类型）、`server/services/`（独立业务服务）、`cli/commands/`（应用自有本地命令）与 `packages/`（本地工作区包）均**按需创建**，不必提前建空目录。

### 业务区、模板骨架与自动生成物

打开项目后，先把全部目录按“能不能改、怎么改”划成三类：

| 分类 | 常见目录与文件 | 搭建应用时的处理原则 |
| --- | --- | --- |
| **日常业务区** | `database/main/{migrations,seeds}/`、`server/{routes,providers,services,config,locales}/`、`client/{pages,components,hooks,locales}/`、`client/routes.ts`、`client/config/settings-menu.ts`、`shared/`、`tests/` | **绝大部分业务代码写在这里**；自由增删迭代，与框架升级天然解耦 |
| **模板骨架区** | `client/{layouts,routing,theme,runtime.ts,react-providers.ts,service-provider.ts}`、`server/{app.ts,runtime.ts,standalone.ts,embedded.ts}`、`scripts/`、`vite.config.ts`、`tsconfig*.json` | 属于你的应用源码，确实需要时**可以修改**；但优先走内置扩展点（路由 `navigation`、`settings-menu.ts`、`plugin eject`），避免升级模板时手工解冲突。如做了定制，写明注释并在 `.agents/rules/` 记录原因 |
| **自动生成物与运行数据** | `database/<conn>/collections/`、`.agents/skills/`、`client/overrides/index.ts`、`server/overrides/index.ts`、`client/locales/system/`、`node_modules/`、`dist/`、`config.yml`、`storage/` | **严禁手工编辑生成物**；改了会被命令覆盖或破坏检查。`database/<conn>/collections/` 是由 `db apply` / `collections generate` 维护的只读快照，改表结构必须写新迁移。`storage/`、本地 SQLite 数据库与 `config.yml` 是运行数据与密钥，**不要当作缓存删除** |

> [!NOTE]
> `client/components/ui/` 存放按 shadcn 约定安装的基础组件，通过命令行添加而非手改；应用自建的复用组件放在 `client/components/`。调整插件或系统文案只需在 `client/locales/en-US.ts`、`zh-CN.ts` 覆盖对应键，不要编辑 `client/locales/system/`。

## 搭建功能时代码写在哪里

日常搭建一个带页面的业务功能，80% 的工作只落在 **5 个核心位置**：

1. **建表迁移**：`database/main/migrations/`
2. **业务接口**：`server/routes/` → 登记到 `server/routes/index.ts`
3. **权限与服务**：`server/providers/` → 登记到 `server/providers/index.ts`
4. **前端页面与菜单**：`client/pages/<feature>/` → 登记到 `client/routes.ts`
5. **界面与权限文案**：`client/locales/` 与 `server/locales/`

### 按开发任务找目录与注册入口

**单独新建页面、路由或服务文件不会自动生效**，必须接入对应的注册入口：

| 你要搭建的内容 | 代码放在哪里 | 怎么接入应用 |
| --- | --- | --- |
| 创建或修改数据表 | `database/main/migrations/` | 按时间戳命名，运行 `pnpm nocobase db apply` 按序执行 |
| 准备初始数据或演示数据 | `database/main/seeds/` | `db apply` 执行普通种子；`sample: true` 示例数据通过 `db sample` 导入 |
| 前后端共用的权限标识与常量 | 按需创建 `shared/` | 由 `server/` 与 `client/` 直接导入 |
| 新增 HTTP / API 接口 | `server/routes/` | 追加到 `server/routes/index.ts` 的导出数组 |
| 注册权限目录、业务服务或后台任务 | `server/providers/`（纯逻辑可放 `server/services/`） | 追加到 `server/providers/index.ts` 的导出数组 |
| 新增业务配置项与环境变量映射 | `server/config/` | 在 `server/config/index.ts` 的 `defaultAppConfigs` 中登记 |
| 新增业务页面与导航菜单 | `client/pages/<feature>/` | 追加到 `client/routes.ts` 的 `defineAppRoutes` |
| 编排系统设置 / 个人设置菜单 | `client/config/settings-menu.ts` | 导出 `systemSettingsMenu` 或 `personalSettingsMenu` |
| 局部定制插件的某个页面或接口 | `client/overrides/`、`server/overrides/` | 运行 `pnpm nocobase plugin eject` 自动生成文件与 `index.ts` |
| 补充多语言文案或新增语种 | `client/locales/`、`server/locales/` | 在对应语种文件补键；新增语种需在两侧 `locales/index.ts` 登记 |
| 新增应用专属本地命令 | 按需创建 `cli/commands/` | 运行 `pnpm nocobase` 时自动发现 |
| 添加图片、图标等静态资源 | `public/` | 在页面或样式中直接引用 |

### 页面、接口、服务与插件如何接入应用

三个最高频注册入口的最小结构如下（**全部采用在原有条目后追加的方式，切勿整文件覆盖**）：

```ts
// 1. server/routes/index.ts — 追加应用路由（保留模板自带的 manifest 等条目）
import { customerRoutes } from './customers.js';

const routes: readonly AppRouteContribution<Application>[] = [
  manifest,
  customerRoutes,
];
export default routes;
```

```ts
// 2. server/providers/index.ts — 追加 ServiceProvider（保留模板自带条目）
import CustomersProvider from './customers.js';

const serviceProviders: readonly ApplicationServiceProviderConstructor[] = [
  SubmissionProvider,
  ConversationSharingProvider,
  CustomersProvider,
];
export default serviceProviders;
```

```ts
// 3. client/routes.ts — 在 defineAppRoutes([...]) 末尾追加（保留首页、认证与设置壳路由）
{
  name: 'customers',
  path: '/customers',
  auth: 'required',
  authz: CUSTOMERS_PAGE,
  navigation: { title: 'navigation.customers', icon: Building2 },
  componentLoader: () => import('./pages/customers/index.js'),
}
```

补充两条目录组织习惯：

- **页面粒度**：单页无子路由可用单文件；带弹窗/抽屉子路由或页面私有子组件时建 `client/pages/<feature>/index.tsx` 目录，把私有代码留在目录内，跨模块复用的组件才放 `client/components/`。通过 `client/extensions/` 安装的 UI 源码同样归应用直接导入。
- **插件装配**：应用启用的插件登记在 `client/plugins.ts`、`server/plugins.ts` 与 `cli/plugins.ts`（数组顺序决定贡献优先级）。日常启停插件直接运行 `pnpm nocobase plugin register` / `unregister`，不要手动修改三份清单。

### 测试目录与用例组织

所有测试统一放在根目录 `tests/`，**不要把 `*.test.ts` 混放在业务源码旁边**：

| 目录 | 测什么 |
| --- | --- |
| `tests/database/` | 迁移升降级（`describeMigration`）与数据库约束 |
| `tests/server/` | 服务端接口、业务规则、幂等写入与权限矩阵（`createAppTest`） |
| `tests/client/` | 前端页面交互、按钮权限显隐与错误状态（`renderWithApp`） |
| `tests/project/` | 项目级守卫（如 `AGENTS.md` 索引守卫、插件覆盖一致性校验） |
| `tests/playwright/` | 浏览器端到端测试（按需补充） |
| `tests/fixtures/`、`tests/helpers/`、`tests/setup/` | 共享测试数据、辅助方法与环境初始化 |

## 本地开发与日常循环

### 启动开发服务与常见调试模式

在应用根目录运行 `pnpm dev`：

```bash
pnpm dev
```

正常全栈开发模式下，Hono 服务端反向代理 Vite（默认入口端口 `13000`，端口被占用时自动顺延，默认挂载路径 `/main/`），**访问与汇报地址以终端实际打印的 `Local:` URL 为准**。

改代码后的自动更新与重启机制如下，一般不需要反复手动重启：

| 你改动了什么 | `pnpm dev` 的行为 |
| --- | --- |
| `client/` 前端页面、组件或文案 | Vite 模块热更新（HMR），浏览器即时刷新 |
| `server/` 服务端代码或 `config.yml` | 仅自动重启本地后端，对外入口端口保持打开（新连接最多等待 30 秒） |
| `.env` 或 `.env.local` | 整组重启 `pnpm dev`，重新加载环境变量与端口（注意检查新的 `Local:` 地址） |
| `package.json` 或 `pnpm-lock.yaml` | 等依赖安装静默几秒后自动重启一次本地后端 |
| `database/main/migrations/` 新迁移 | 默认连接 `main` 在启动/重启时自动执行，也可随时单独运行 `pnpm nocobase db apply` |

几种常见调试场景与停止规则：

- **同目录单实例**：同一应用根目录只允许运行一个 `pnpm dev`，重复启动会因锁保护被拒绝。
- **局域网或手机真机调试**：默认仅绑定 `127.0.0.1`；对外开放局域网访问时显式放开监听，并将 `app.publicOrigin`（或 `APP_PUBLIC_ORIGIN`）设为浏览器实际打开的 `协议 + 主机 + 端口`（不含 `/main`，否则登录会报 `403 INVALID_ORIGIN`）：
  ```bash
  APP_VITE_DEV_HOST=0.0.0.0 APP_SERVER_HOST=0.0.0.0 pnpm dev
  ```
- **连远程测试后端调前端界面**：`PROXY_TARGET_URL` **必须包含远程应用的挂载基路径**（不含 `/api`）。该模式会跳过本地 Hono 服务端，由 Vite 直接作为本地入口（默认端口 `5173`，局域网开放只需设置 `APP_VITE_DEV_HOST=0.0.0.0`）：
  ```bash
  PROXY_TARGET_URL=https://staging.example.com/main pnpm dev
  ```
- **加载本地示例数据**：使用 `APP_SAMPLE_DATA=true pnpm dev` 启动，或在数据库就绪后单独运行 `pnpm nocobase db sample`。
- **安全停止开发服务**：前台用 `Ctrl+C`；后台进程只向明确归属当前应用目录的 PID 发终止信号，**严禁使用 `pkill -f` 或 `killall`**，以免误杀同机其他开发服务或 Runner。

### 日常高频命令

除了 `pnpm dev` / `build` / `start` 与质量脚本外，其余管理与校验命令统一走 `pnpm nocobase <topic> <command>`（**不要裸跑全局 `nocobase`**，且执行 `pnpm nocobase` **无需启动 `pnpm dev`**）。按“刚做完什么改动 → 立刻跑什么验证”对照使用：

| 刚做完什么改动 | 执行命令 | 通过标志 |
| --- | --- | --- |
| 新增或调整迁移、种子 | `pnpm nocobase db apply`（未合并分支纠错用 `db redo`，导入样本用 `db sample`） | 退出码 `0`，待执行批次全部 `completed` |
| 修改 `config.yml` 或 `server/config/` | `pnpm nocobase config check` / `config get <path> --explain` | 无缺失必填项、无意外环境变量遮蔽（`shadowed`） |
| 增删或移动 `package.json` 依赖 | `pnpm check:packages` | 退出码 `0`，前后端依赖归位无误 |
| 新增或修改 API 路由与 Schema | `pnpm nocobase openapi check` | 退出码 `0`，所有路由均有完整声明 |
| 新增或修改权限目录与路由守卫 | `pnpm nocobase authorization check` | 退出码 `0`，权限目录与页面/接口守卫一致 |
| 增改前后端多语言文件 | `pnpm nocobase locales check` | 退出码 `0`，前后端语种列表对齐 |
| 弹出或升级插件覆盖文件 | `pnpm nocobase plugin eject --check` / `--status` | 覆盖目录与 `overrides/index.ts` 一致 |
| 改完业务代码自测 | `pnpm test` / `pnpm lint` / `pnpm typecheck`（自动修复用 `pnpm fix`） | 对应测试与 Oxlint + UI 规范全部通过 |
| 合并或交付前全量门禁 | `pnpm check` | 串行通过依赖、OpenAPI、Lint、格式、类型、全部测试与构建 |
| 查询全部可用命令及参数 | `pnpm nocobase commands --json` | 输出当前应用与全部插件的命令清单 |

## 依赖、导入与扩展约定

### 安装第三方包：dependencies 与 devDependencies

前端源码在构建时由 Vite 完整打包，而**服务端、数据库与 CLI 代码不会被打包**——`pnpm build` 直接读取 `package.json` 的 `dependencies` 生成 `dist/package.json`。因此装包必须按运行端归位：

| 放到哪里 | 适用范围 | 典型例子 |
| --- | --- | --- |
| **`dependencies`** | `server/`、`database/`、`cli/` 运行时直接 `import` 的包；已注册启用的插件；`@nocobase/db` 与在用的数据库驱动；`@nocobase/i18n` | `@nocobase/app-server`、`hono`、`zod`、已注册插件、当前在用 DB 驱动 |
| **`devDependencies`** | 仅 `client/` 使用的前端库；仅 `import type` 的包；构建、Lint 与测试工具；**预装但未注册的插件**与未使用的数据库驱动 | `react`、`lucide-react`、`@tanstack/react-table`、`vitest`、`oxlint`、未注册的可选插件 |

> [!WARNING]
> 使用 `shadcn` 等命令行添加前端组件时，工具默认可能把新包写入 `dependencies`。安装后请把纯前端依赖移回 `devDependencies`（保留 `@nocobase/i18n` 在 `dependencies`），再运行 `pnpm check:packages` 验证。

### 启用插件与本地工作区包

- **启用预装插件**：应用模板在 `devDependencies` 里预装了部分可选插件（如知识库、多视图、模板打印等）。需要启用时运行 `pnpm nocobase plugin register <短名>`，命令会自动归位依赖、更新三端注册并同步 `.agents/skills/`；临时停用用 `plugin unregister <短名>`，彻底卸载用 `plugin remove <短名>`。
- **扩展为本地工作区包**：新创建的默认单应用根目录不包含 `pnpm-workspace.yaml`。当需要维护多个模块复用的本地包、应用内私有插件或独立 UI 资产时，在根目录**按需新建 `packages/` 目录与 `pnpm-workspace.yaml`**（声明 `packages: ['packages/*']`），再按 pnpm workspace 方式管理即可。

### 导入路径与文件命名约定

- **前端子路径导入**：模板通过标准 `package.json#imports` 提供内部子路径：`#components/*`、`#components/data-table`、`#hooks/*`、`#lib/*`、`#extensions/*`、`#pages/*`，**不使用 `@/` 别名或 TypeScript `paths`**。
- **服务端相对路径**：`server/` 与 `database/` 下没有 `#` 别名，跨文件一律使用相对路径。
- **ESM 必须写 `.js` 后缀**：工程启用 `"type": "module"`，无论源文件是 `.ts` 还是 `.tsx`，相对路径导入都要带 `.js` 后缀（例如 `import('./pages/customers/index.js')`）。

## 下一步

- 跟着完整示例走通一条从建表到页面、CLI/MCP 与测试的业务链路：[开发第一个功能](first-feature.md)
- 对照生产常见踩坑点与安全红线：[最佳实践](project-structure.md)
- 了解如何用好 `AGENTS.md`、实时契约与门禁和 Agent 协同：[Agent 协作开发](project-structure.md)
