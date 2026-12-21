---
title: 最佳实践
metaDescription: NocoBase 3 应用开发实战原则：通过真实开发场景与错对对比，讲清复用与定制层次、数据库迁移与并发约束、服务端权限与防重、前端组件与内网兼容，以及配置和依赖边界。
---

下面按真实开发里最常碰到的场景，用「**常见错法 → 为什么会出问题 → 推荐做法**」把 NocoBase 3 的关键约定讲透。

## 先复用再定制

### 按升级成本选实现层次

拿到一个需求时，先看能不能用改动最小的方式解决——越靠前的方案，以后升级 NocoBase 版本越省心：

| 想要的效果 | ❌ 常见错法 | ✅ 推荐做法 |
| --- | --- | --- |
| 改插件页面上的文字（如把“用户”改成“员工”） | 把插件整页代码复制出来改 | 直接在 `client/locales/zh-CN.ts` 覆盖对应文案键，一页代码不用动 |
| 调整系统设置左侧菜单的分组和顺序 | 直接改 `client/layouts/` 侧边栏组件 | 在 `client/config/settings-menu.ts` 声明菜单编排 |
| 开发本业务专属功能（如客户管理、合同管理） | 从零手写登录、文件上传、邮件发送 | 在 `database/`、`server/`、`client/` 写业务代码，直接复用内置底座能力 |
| 在插件页面里加一两个字段或改一条接口 | 直接改 `node_modules/`，或在路由里重复声明同路径 | 用 `pnpm nocobase plugin eject` 只接管那一页或那条接口 |
| 同一个业务模块要装到公司多个独立系统里 | 每个项目复制粘贴一份源码 | 抽成独立插件包发布复用 |

> [!WARNING]
> **永远不要改 `node_modules/`**，下次执行 `pnpm install` 改动就会全部丢失；也不要在 `client/routes.ts` 或 `server/routes/` 里手写和插件相同路径的路由，应用启动时会直接因路由冲突报错。

### 局部改插件还是拆独立插件

**场景**：你想给内置的“用户管理”页多加一个“员工工号”列，并在保存用户接口里多存这个字段。

- **只在当前应用里改**：用 `plugin eject` 只导出你需要改的那个页面和对应接口，其他没动过的部分继续自动跟随插件升级：

  ```bash
  # 先看 users 插件允许接管哪些页面和接口
  pnpm nocobase plugin eject users --list

  # 只导出需要改的单元到 client/overrides/ 和 server/overrides/
  pnpm nocobase plugin eject users settingsUsers usersListUsers
  ```

- **只有跨多个独立应用复用时，才拆独立插件**：如果某块业务只服务当前这一个应用，直接写在应用目录里维护最轻快，强行拆成插件只会多出一套打包、版本和契约维护成本。详见[覆盖插件源码](../capabilities/plugin-eject.md)与[什么时候写插件](../../plugins/start/when-to-write.md)。

## 稳健演进数据结构

### 历史迁移只增不改

**场景**：上周你合并上线了 `202612010001_create_customers.ts`，今天产品提出要在客户表里加一个 `phone`（手机号）字段。

- **❌ 错法**：直接打开上周的 `202612010001_create_customers.ts` 补一行 `phone`，或者拿数据库客户端直接连上去敲 `ALTER TABLE`。
- **为什么不行**：线上环境记录过 `202612010001` 已经跑过，不会再执行（也不会多出 `phone` 列），还会触发校验和警告；而新部署的环境会按改过的新文件建表。结果线上和新环境的表结构彻底对不齐。
- **✅ 对法**：旧迁移文件**一个字都不要动**，新建一个排在后面的迁移文件 `202612180001_add_customer_phone.ts`，用 `alterCollection` 补加字段。

> [!TIP]
> 只有**还没合并、只在自己电脑上试跑**的新迁移写错了，才允许改完原文件后执行 `pnpm nocobase db redo` 回滚重跑。

### 用数据库约束兜底并发

**场景**：需求规定“客户编码（`code`）不能重复”。

- **❌ 错法**：只在服务端代码里写“先查一下数据库有没有这个 `code`，没有就插入”。两个请求同时到达时，都会查到“没有”，然后同时插入成功，数据库里立刻多出两条同编号客户。
- **✅ 对法**：把唯一约束直接写进迁移文件，让数据库自己拦住并发冲突，服务端捕获冲突后再返回 HTTP 409 给前端提示：

```ts
// 在迁移文件中直接加唯一约束
collection.string('code', { length: 32 }).notNull();
collection.unique('code');
```

另外两条容易踩坑的数据习惯：

- **多表联动放进同一个事务**：比如“创建订单同时扣减库存”，放进 `database.transaction(...)` 里，保证要么都成功、要么一起回滚，不会出现“单下了、库存没扣”。
- **纯日期存成 `YYYY-MM-DD` 文本**：像“合同到期日”“出生日期”这类不关心时分秒的日期，存成字符串而不是带时区的时间戳，避免不同时区的用户看到日期错了一天。详见[数据库迁移](../database/migrations-and-seeds.md)。

## 安全防线建在服务端

### 接口必须自行把关权限

**场景**：你给客户列表页做了权限控制——普通客服看不到“删除客户”按钮，也点不进某些菜单。

- **❌ 错法**：
  1. 以为把接口挂在 `/api` 下面框架就会自动拦截未登录用户（**不会**，没加 `auth.required()` 的路由就是公开接口）；
  2. 只在前端隐藏按钮，后端接口没校验权限；
  3. 后端把全表客户全查出来，再在接口代码或浏览器里按 `ownerId` 过滤（不仅慢，还很容易漏掉统计总数或详情接口）。
- **✅ 对法**：每条受保护接口都自己把关——先验登录，再验操作权限，最后把当前用户的行级数据策略直接交给数据库查询：

```ts
router.get(
  '/',
  auth.required(),                 // 1. 没登录直接返回 401
  authz.guard(CUSTOMERS_VIEW),     // 2. 没操作权限直接返回 403
  describeRoute({ /* ... */ }),
  async (c) => {
    // 3. 把行级数据范围绑定到查询上：数据库只返回当前用户能看的行和总数
    const policy = await c.var.authz.policy(CUSTOMERS_VIEW);
    const repo = connection.repository('customers').withPolicy(policy);
    const [rows, total] = await Promise.all([repo.findMany(), repo.count()]);
    return c.json({ data: rows, meta: { total } });
  },
);
```

详见[权限接入](../server/auth-permissions-and-data-scopes.md)。

### 谨慎分配业务角色

**场景**：你刚写完客户管理模块，想让测试同事或管理员登录就能看到菜单，顺手在初始化种子里把“客户专员”角色分配给了“所有已登录用户”，或者把客户权限直接加进了默认的 `member` 基础角色。

- **为什么不行**：以后任何外部访客、新注册账号或只该看个人信息的员工一登录，都会自动看到全部客户页面甚至修改业务数据，很难察觉。
- **✅ 对法**：
  - 正式环境里，通过 **系统设置 › 用户** 明确把业务角色分配给对应人员；
  - 开发演示需要的测试账号和假客户数据，写进可选的示例数据（`sample: true`），上线生产时不会自动导入。

### 把高风险操作限制给人工

**场景**：同一个 NocoBase 应用，可能同时被三种方式调用——浏览器里的员工、外部脚本持有的 API 密钥，以及对话里的在线 Agent。

- **普通查询或常规业务接口**（如“查客户列表”）：确认安全后，在路由上显式开启 `auth.required({ scopedKeys: true })`，才允许受限 API 密钥调用（默认不写时仅允许浏览器登录态）。
- **高风险操作**（如“重置他人密码”“修改角色权限”“删除核心数据”“大额资金放行”）：在权限定义里标上 `humanOnly`。加上之后，哪怕 API 密钥或在线 Agent 绑定了管理员账号，服务端也会直接拒绝调用，强制由真人在界面上确认。

### 写接口做好防重

**场景**：销售在手机信号不好时点了一下“新建客户”，界面卡住 2 秒，他又点了一下；或者客户端超时自动重试了请求。

- **❌ 错法**：只在前端把按钮临时置灰。一旦发生网络超时重试，服务端收到两次 `POST /api/customers`，还是会插出两条重复记录。
- **✅ 对法**：前端用模板自带的 `useSubmission` 发起提交（自动带上 `Idempotency-Key` 请求头，重试时复用同一个 Key），后端用 `executeIdempotentMutation` 处理写入——服务端收到同一个 Key 的重复请求时，直接把第一次的成功结果原样返回，不会二次写库。

## 保持一致的界面体验

### 复用现有页面骨架

**场景**：你开发了一个客户列表页，点“新建”弹出表单，填完后回到列表。

- **❌ 错法**：自己用 `useState(false)` 控制弹窗开关、自己手写 `<table>` 和分页状态。结果用户筛完“状态=活跃、第 3 页”，点开弹窗时刷新了一下浏览器，筛选条件、页码和弹窗状态全没了。
- **✅ 对法**：
  - 页面直接用 `#components/page-container`、`#components/page-header` 和 `#components/data-table`，保持间距、表格排序、移动端卡片和暗色模式统一；
  - 新建和编辑弹窗做成子路由（例如 `/customers/new`）配合 `RouteDialog`，筛选和分页保留在 URL 查询参数里，关弹窗或刷新页面都不会丢状态。详见[界面组件](../client/ui-components-and-interactions.md)。

### 兼顾内网环境

**场景**：你在自己电脑的 `http://localhost:13000` 写好了“复制链接”和生成临时 ID 的按钮，一切正常；部署到公司内网 `http://192.168.1.20:13000` 让同事试用时，一点就报错。

- **为什么**：浏览器规定非 HTTPS 的局域网 IP 属于“不安全上下文”，会直接禁用原生的 `crypto.randomUUID()` 和 `navigator.clipboard`。
- **✅ 对法**：统一用框架封装好的兼容方法，内网 HTTP 和外网 HTTPS 都能跑：

```ts
// ❌ 内网 http://192.168.x.x 下直接报错
const id = crypto.randomUUID();
await navigator.clipboard.writeText(shareUrl);

// ✅ 内网 HTTP 和外网 HTTPS 均兼容
import { copyText, createUuid } from '@nocobase/app-client';

const id = createUuid();
await copyText(shareUrl);
```

### 缺少前置配置时就地提示

**场景**：你做了“报销审批”，规则要求“超过 5000 元必须由财务审批角色审核”，但新部署的应用里管理员还没给任何员工分配这个角色。

- **❌ 错法**：平时没有任何提示，等员工填完一页表单点“提交”才弹出一个莫名其妙的报错；或者专门做一个挡在登录后的全屏“系统初始化向导”。
- **✅ 对法**：就在报销页面的顶部放一条轻量提示，写清**缺什么、会导致什么影响**（例如“尚未给财务审批人分配成员，高额报销将无法进入审核”）。有权限的管理员能看到直达角色分配页的按钮，普通员工只看到原因，不会泄露其他同事名单。

## 守住长期可维护边界

### 配置按环境分层

**场景**：你在 `config.yml` 里把日志级别改成了 `debug`，重启后发现还是 `info`，半天查不出为什么不生效。

- **原因**：NocoBase 3 的配置有明确的覆盖顺序，靠后的永远覆盖靠前的——大概率是环境变量里设置了 `APP_LOG_LEVEL=info` 把 `config.yml` 盖掉了：

  ```text
  代码默认值 < 部署文件（config.yml） < 后台动态存储 < 环境变量 < 运行时注入
  ```

- **✅ 对法**：
  - 改配置没生效时不用猜，直接看是谁生效、有没有被环境变量遮蔽：
    ```bash
    pnpm nocobase config get logging.level --explain
    ```
  - 数据库密码、第三方密钥绝不写进代码或明文提交，改用环境变量引用：
    ```bash
    pnpm nocobase config set --from-env database.connections.main.password=DB_PASSWORD
    ```
  - 生产环境不允许管理员在页面上乱改的关键参数，在部署文件中加到 `config.locked` 锁住。详见[应用配置](../engineering/configuration-and-secrets.md)。

### 依赖按运行端归位

**场景**：你用 `shadcn` 命令行装了一个图表或日历组件，本地 `pnpm dev` 跑得好好的，到了提交前的 `pnpm check` 却报错。

- **原因**：前端代码打包时会被 Vite 合进静态文件，生产服务器不需要安装前端依赖；而服务端代码不打包，生产环境直接按 `package.json` 的 `dependencies` 装包。
- **✅ 对法**：
  - `server/`、`database/`、`cli/` 直接导入的包（以及已启用的插件）→ 放在 `dependencies`；
  - 仅 `client/` 用到的 UI 库、测试/构建工具、预装未启用的插件 → 放在 `devDependencies`。
  - 每次装完包跑一次 `pnpm check:packages`，有放错位置的会立刻提示。详见[项目结构](project-structure.md#安装第三方包dependencies-与-devdependencies)。

### 不手改自动生成文件

下面几类文件都由工具自动生成或随模板升级替换，**手改了迟早会被冲掉**：

| 别手改这里 | 为什么 | 正确做法 |
| --- | --- | --- |
| `.agents/skills/` | 每次 `pnpm install` 会重新同步覆盖 | 项目自己的开发约定写到 `.agents/rules/` |
| `database/<连接>/collections/` | 是迁移执行后生成的只读快照，改它不会改表 | 新建迁移文件并执行 `pnpm nocobase db apply` |
| `client/overrides/index.ts`、`server/overrides/index.ts` | 由 `plugin eject` 自动生成维护 | 变动覆盖文件后运行 `pnpm nocobase plugin eject --sync` |
| `client/locales/system/` | 升级模板时会被整体替换 | 在 `client/locales/en-US.ts`、`zh-CN.ts` 覆盖对应文案键 |

最后一条最省事的习惯：**每次提交或合并前跑一遍 `pnpm check`**，把依赖归位、接口声明、权限一致性和构建检查交给自动化，不用靠人脑硬记。

## 下一步

- 看看如何把这些原则落到和 Coding Agent 的日常协作中：[Agent 协作开发](agent-engineering.md)
- 还没亲手跑通一个端到端模块：[开发第一个功能](build-a-feature.md)
- 按需深入专题：[数据库迁移](../database/migrations-and-seeds.md) · [权限接入](../server/auth-permissions-and-data-scopes.md) · [界面组件](../client/ui-components-and-interactions.md) · [应用配置](../engineering/configuration-and-secrets.md)
