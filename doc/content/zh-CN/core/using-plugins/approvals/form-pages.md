---
title: 自定义表单页
minimumEdition: professional
description: 用 steps/*.tsx 为审批的某个环节编写表单页：何时需要、@nocobase/approval-ui 组件、常见写法、可导入的模块、编译预览与限制，以及完整的报销示例。
---

每个环节的表单默认按字段权限自动生成，不需要写代码。自定义表单页由专业版提供：默认表单满足不了时，给这个环节写一个表单页：一个 React 组件，只负责字段怎么摆放、怎么显示。表单状态、操作按钮、审批意见和提交仍由审批插件处理，能看和能写哪些字段仍由字段权限决定。

页面可以交给 Agent 写（在设计器里点 **让 Agent 定制界面**，或在应用仓库里让 Coding Agent 修改，见[用 Agent 创建和调整流程](../../../manual/foundation/approvals/design-with-agent.md)），也可以由开发者在应用仓库的审批目录里直接编写。编写和保存页面代码需要“管理审批流程”权限（`approvalFlows.flows` 的 `manage`）。设计器里的代码只能查看，不能直接编辑。

## 准备

表单页由运行中的应用编译，表单页和宿主页面要共用同一份 `@nocobase/approval-ui`，这由专业版插件提供的 Vite 插件（`@nocobase/app-plugin-approvals-pro/vite`）负责。

用 NocoBase 3 模板创建的应用不需要手动配置：模板的 `vite.config.ts` 调用 `loadAppVitePlugins()`，自动加载 `client/plugins.ts` 里已注册插件的 Vite 插件，所以[注册专业版插件](../../../manual/foundation/approvals/quickstart.md#注册插件)后就生效了。

如果应用的 `vite.config.ts` 改过、没有调用 `loadAppVitePlugins()`，把它加回 `plugins` 数组，写法和模板一致：

```ts
import { loadAppVitePlugins } from '@nocobase/dev-config/vite/plugins';

// createAppViteConfig(async (environment) => ({ ... })) 返回的配置里
plugins: [
  ...(await loadAppVitePlugins({ appRoot: __dirname, environment })),
  // ...应用已有的其他插件
],
```

没有加载时，启动日志会提示，各环节改用默认表单。

## 什么时候需要写

下面这些情况适合写表单页：

- 字段要分组、并排或加说明文字；
- 某个字段要换一种控件，例如按钮组、带单位或千分位的金额输入；
- 要显示根据已填内容算出来的提示，例如合计、天数、超标提醒；
- 同一个环节在发起、退回修改、处理和查看时显示不同内容。

只调整发起表单的字段顺序时，在 `approval.json` 里设置 `startFormOrder` 即可，不需要写页面。

| 文件 | 用在 |
| --- | --- |
| `steps/start.tsx` | 发起表单，也用于退回给申请人后的“退回修改” |
| `steps/<节点 key>.tsx` | `flow.json` 里这个 key 的审批、办理或抄送节点，用于待办和审批详情 |
| 没有对应文件的环节 | 使用默认表单 |

节点 key 是稳定标识。改 key 等于删掉这个节点再加一个，对应的 `steps/<key>.tsx` 也要一起改名。

## 基本约定

`steps/<key>.tsx` 默认导出一个**不接收 props** 的 React 组件：

```tsx
import { ApprovalFields } from '@nocobase/approval-ui';

export default function Step() {
  return <ApprovalFields />;
}
```

| 谁 | 负责 |
| --- | --- |
| 审批插件的页面 | 表单状态、字段权限、同意／退回／拒绝等按钮、审批意见、提交、加载页面，出错时改用默认表单 |
| `steps/<key>.tsx` | 字段的布局和展示 |
| 服务端 | 编译页面并检查导入；提交时按字段权限重新校验，只写入这个环节可写的字段 |

- 页面拿不到提交函数，也不需要自己画按钮和意见框。
- 页面不是安全边界：在页面里藏掉一个字段不等于没有权限，给只读字段画输入框也写不进去。
- 字段权限允许填写、但页面里没有摆出来的字段，处理人就填不了，必填字段尤其要放进页面。设计器会在这一步的“界面”里提示“字段权限允许…填写…，但页面里没有，无法填写”，页面用到了数据表中没有的字段时也会提示。

## @nocobase/approval-ui 组件

页面的数据都来自审批插件，组件不自己请求接口。

| 导出 | 用途 |
| --- | --- |
| `<ApprovalFields names? className?>` | 用默认控件显示一组字段。不传 `names` 时显示全部可见字段；传了就按给定顺序显示，隐藏的字段自动跳过 |
| `<ApprovalField name label? className? render?>` | 显示一个字段：按权限渲染默认控件，只读的显示为只读，隐藏的不渲染。`label` 覆盖标题，`render` 自己画控件 |
| `useField(name)` | 一个字段的状态（`FieldState`），这一步隐藏时返回 `null` |
| `useRecord()` | 当前表单的值，包括只读字段；输入时实时变化 |
| `useTask()` | 当前环节：`nodeKey`、`mode`、当前用户的待办 `task`（没有时为 `null`），以及审批单信息 `document`（`status`、`title`、`initiator`、`version`） |
| `useT()` | 取页面文案的函数 `t(key, vars?)`：先读审批包 `locales/<语言>.json` 里的文案，找不到时用应用的文案，仍没有时原样返回 key |

`FieldState` 的内容：

```ts
interface FieldState {
  name: string;
  title: string; // 已按当前语言取好的字段名
  value: unknown;
  permission: 'read' | 'edit' | 'req';
  required: boolean; // permission 为 'req' 时为 true
  error?: string; // 必填没填，或服务端拒绝时的提示
  onChange(value: unknown): void; // 字段不可写时不起作用
}
```

`useTask().mode` 的取值：

| mode | 场景 |
| --- | --- |
| `start` | 发起审批 |
| `resubmit` | 被退回后，申请人修改并重新提交 |
| `task` | 处理人打开自己的待办 |
| `view` | 查看审批单：已处理、抄送或管理员查看 |

这些组件和 hook 只能在 `steps/*.tsx` 及其导入的文件里、由审批页面渲染时使用。在别处调用会报错“@nocobase/approval-ui is used outside an approval page”。

## 常见写法

### 从默认表单开始

最简单的起点是按这一步当前的字段列出 `ApprovalFields`，调整顺序、删掉某个字段，就是调整这一步的字段顺序和显示范围：

```tsx
import { ApprovalFields } from '@nocobase/approval-ui';

export default function Step() {
  return <ApprovalFields names={['title', 'category', 'amount', 'reason']} />;
}
```

### 分组和并排

```tsx
import { ApprovalField, ApprovalFields } from '@nocobase/approval-ui';

export default function Start() {
  return (
    <div className='grid gap-6'>
      <section className='grid gap-3'>
        <h3 className='text-sm font-medium text-muted-foreground'>Basics</h3>
        <div className='grid gap-3 sm:grid-cols-2'>
          <ApprovalField name='title' className='sm:col-span-2' />
          <ApprovalField name='category' />
          <ApprovalField name='amount' />
        </div>
      </section>
      <section className='grid gap-3'>
        <h3 className='text-sm font-medium text-muted-foreground'>Details</h3>
        <ApprovalFields names={['reason', 'remark']} />
      </section>
    </div>
  );
}
```

- 样式用 Tailwind 类，编译时只生成用到的类；主题变量（如 `text-muted-foreground`、`bg-primary`）和暗色模式沿用应用的设置。
- 手机上同样显示这个页面，按窄屏优先写：默认单列，`sm:` 以上再并排。

### 用 shadcn 组件做外框

```tsx
import { ApprovalFields } from '@nocobase/approval-ui';

import { Card, CardContent, CardHeader, CardTitle } from '#components/ui/card';

export default function Start() {
  return (
    <Card>
      <CardHeader>
        <CardTitle>Expense details</CardTitle>
      </CardHeader>
      <CardContent>
        <ApprovalFields names={['amount', 'invoiceNo', 'reason']} />
      </CardContent>
    </Card>
  );
}
```

`#components/ui/card` 是应用里的 shadcn 组件。能用哪些、应用没有的怎么加，见[使用 shadcn 组件](#使用-shadcn-组件)。

### 换一种控件

`render` 拿到 `FieldState`，自己画控件，用 `onChange` 写值：

```tsx
import { ApprovalField, useTask } from '@nocobase/approval-ui';
import { cn } from 'cn';

const LEVELS = [
  { value: 'low', label: 'Normal' },
  { value: 'normal', label: 'Soon' },
  { value: 'high', label: 'Urgent' },
];

export default function Start() {
  const { mode } = useTask();
  return (
    <ApprovalField
      name='urgency'
      render={(field) => {
        const locked = field.permission === 'read' || mode === 'view';
        return (
          <fieldset className='grid gap-1.5'>
            <legend className='text-sm font-medium'>
              {field.title}
              {field.required ? <span className='text-destructive'> *</span> : null}
            </legend>
            <div className='flex flex-wrap gap-2'>
              {LEVELS.map((level) => (
                <button
                  key={level.value}
                  type='button'
                  disabled={locked}
                  aria-pressed={field.value === level.value}
                  className={cn(
                    'rounded-md border px-3 py-1 text-sm',
                    field.value === level.value && 'border-primary bg-primary/10 text-primary',
                  )}
                  onClick={() => field.onChange(level.value)}
                >
                  {level.label}
                </button>
              ))}
            </div>
            {field.error ? <p className='text-sm text-destructive'>{field.error}</p> : null}
          </fieldset>
        );
      }}
    />
  );
}
```

- 自己画控件时，标题、必填标记和错误提示都要自己显示。
- 字段不可写时 `onChange` 不起作用，但控件不会自动变成禁用状态：按 `permission === 'read'` 和 `mode === 'view'` 判断。不带 `render` 的默认控件会自己处理。
- 值的类型和默认表单一致：`decimal` 是字符串（保留精度），日期是 `YYYY-MM-DD` 字符串，日期时间是 ISO 字符串，开关是布尔值，选项是选项值。

### 显示计算提示

```tsx
import { ApprovalFields, useRecord } from '@nocobase/approval-ui';

const days = (from: unknown, to: unknown): number | null => {
  if (typeof from !== 'string' || typeof to !== 'string' || !from || !to) return null;
  return Math.round((Date.parse(to) - Date.parse(from)) / 86400000) + 1;
};

export default function Start() {
  const values = useRecord();
  const total = days(values.startDate, values.endDate);
  return (
    <div className='grid gap-3'>
      <ApprovalFields names={['startDate', 'endDate', 'reason']} />
      {total !== null && total > 0 ? (
        <p className='text-sm text-muted-foreground'>{total} day(s) in total</p>
      ) : null}
    </div>
  );
}
```

- `useRecord()` 只用来展示。页面里算出的值不会写回审批单，也不能当作校验；需要服务端计算或拦住提交时，用 `beforeStart` 或 `node.<key>.beforeAct` [钩子](hooks.md)。
- 这一步隐藏的字段不会出现在 `useRecord()` 里。

### 按场景显示不同内容

```tsx
import { ApprovalField, ApprovalFields, useT, useTask } from '@nocobase/approval-ui';

export default function Start() {
  const { mode } = useTask();
  const t = useT();
  return (
    <div className='grid gap-3'>
      {mode === 'resubmit' ? (
        <p className='rounded-md bg-amber-50 p-3 text-sm text-amber-900'>{t('page.returned')}</p>
      ) : null}
      <ApprovalFields names={['title', 'amount']} />
      {mode === 'start' || mode === 'resubmit' ? <ApprovalField name='attachments' /> : null}
    </div>
  );
}
```

`page.returned` 写在审批包每种语言的 `locales/<语言>.json` 里。审批节点的页面可以用 `useTask().task` 判断当前用户有没有待办，用 `document.status` 显示审批单状态。

### 多个环节共用一个页面

- 审批包里的文件用相对路径导入，例如 `../components/amount-summary`、`../lib/format`。`components/` 放这个审批自己的组件，`lib/` 放纯函数；`lib/*.ts` 也能被钩子使用，不要在里面写 React。
- 几个环节用同一个布局时，把布局写进 `components/`，各个 `steps/<key>.tsx` 只导出它：`export { default } from '../components/review-layout';`。同一目录的步骤也能互相导出，例如 `steps/gm.tsx` 写 `export { default } from './mgr';`。
- 设计器检查“这一步能填的字段页面里有没有”时只读 `steps/<key>.tsx` 本身。能填写的字段尽量在步骤文件里写成 `<ApprovalField name='…'>`，自己画的控件放进 `components/`，再在 `render` 里使用（`render={(field) => <MoneyInput field={field} />}`）；不要把整个 `<ApprovalField>` 藏进组件，否则设计器会误报“页面里没有”。只读的环节不受影响。

### 图标和样式工具

```tsx
import { ApprovalField } from '@nocobase/approval-ui';
import { cva } from 'class-variance-authority';
import { Info } from 'lucide-react';

const note = cva('flex items-start gap-2 rounded-md p-3 text-sm', {
  variants: {
    tone: { info: 'bg-muted text-muted-foreground', warn: 'bg-amber-50 text-amber-900' },
  },
});

export default function Start() {
  return (
    <div className='grid gap-3'>
      <p className={note({ tone: 'info' })}>
        <Info className='mt-0.5 size-4 shrink-0' />
        Claims over 5,000 also need the general manager's approval.
      </p>
      <ApprovalField name='amount' />
    </div>
  );
}
```

## 可以导入的模块

| 导入 | 说明 |
| --- | --- |
| `@nocobase/approval-ui` | 上面的组件和 hook |
| `react`、`react/jsx-runtime` | 和应用共用同一份 React |
| `cn`、`class-variance-authority` | 应用共享的样式工具 |
| `@base-ui/react/<子路径>` | 按子路径导入，不能导入根入口 `@base-ui/react` |
| `lucide-react` | 总是可用，只把用到的图标打进页面 |
| `approvals.ui.packages` 里的包 | 应用在 `config.yml` 里登记的 npm 包，见[添加 npm 包](#添加-npm-包) |
| `#components/ui/<name>` | 应用已装的、或审批包 `components/ui/` 里带的 shadcn 组件；`#components/` 下的其他目录不开放 |
| 以 `./`、`../` 开头的审批包文件 | `components/`、`lib/`、其他 `steps/` 和 `*.css`；钩子文件不参与页面编译 |

其他导入都会编译失败：没登记的 npm 包报 `UI_IMPORT`，`node:*`、应用内部模块等报 `UI_COMPILE`。

### 添加 npm 包

以报销金额用 `react-number-format` 显示千分位为例。由应用的开发者在应用里操作，不需要改审批插件：

1. 在应用里安装，装进 `dependencies`（部署包不装 `devDependencies`，而生产环境编译页面时要用到它）：

   ```bash
   pnpm add react-number-format
   ```

2. 在应用的 `config.yml` 里登记：

   ```yaml
   approvals:
     ui:
       packages:
         - dayjs
         - react-number-format
   ```

   也可以用环境变量 `APPROVALS_UI_PACKAGES=dayjs,react-number-format`。设置了这个变量时，它会整个替换 `config.yml` 里的列表。

3. 重启应用。开发时重启 `pnpm dev` 即可，不需要重新构建前端。启动时会检查清单：没安装的包记一条警告，用到它的页面改用默认表单；写成子路径（如 `dayjs/plugin/utc`，应写 `dayjs`）或必须和应用共用的包（`react`、`react-dom`、`@nocobase/approval-ui`）会报错，应用不启动。

4. 在页面里直接导入，也可以导入子路径（如 `dayjs/plugin/utc`）：

   ```tsx
   import { ApprovalField } from '@nocobase/approval-ui';
   import { NumericFormat } from 'react-number-format';

   export default function Start() {
     return (
       <ApprovalField
         name='amount'
         render={(field) => (
           <label className='grid gap-1.5 text-sm'>
             {field.title}
             <NumericFormat
               className='h-9 rounded-md border px-3'
               thousandSeparator
               prefix='$'
               decimalScale={2}
               value={(field.value as string) ?? ''}
               onValueChange={(v) => field.onChange(v.value)}
             />
           </label>
         )}
       />
     );
   }
   ```

5. 部署时照常构建，部署环境的 `config.yml` 或环境变量里写同样的清单。

之后：

- 升级包的版本并重启后，页面按新版本重新编译。
- 从清单里删掉一个还在用的包，用到它的已启用版本会在启动检查时标为“界面失效”，改用默认表单，审批管理里提示管理员，审批照常进行。
- 包里的 React 也用应用那一份，所以带 React 组件的包一般可以直接登记。需要和应用共用同一个实例的包（读取应用的 Provider、主题或全局状态，如 `next-themes`、`sonner`）不能这样添加。

### 使用 shadcn 组件

`<name>` 是 shadcn 的组件名（小写、连字符，如 `card`、`radio-group`），导出名和 shadcn 文档一致：

```tsx
import { Badge } from '#components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '#components/ui/tabs';
```

应用 `client/components/ui/` 下的组件都能直接导入。默认模板带有 `alert`、`alert-dialog`、`badge`、`breadcrumb`、`button`、`card`、`checkbox`、`collapsible`、`combobox`、`context-menu`、`dialog`、`dropdown-menu`、`empty`、`field`、`input`、`input-group`、`kbd`、`label`、`popover`、`radio-group`、`select`、`separator`、`sheet`、`sidebar`、`skeleton`、`spinner`、`switch`、`table`、`tabs`、`textarea`、`toast`、`tooltip`，以应用里实际有的为准。

应用没有的组件有两种加法：

| 方式 | 适合 | 生效 |
| --- | --- | --- |
| 装进应用 | 应用自己也会用，或多个审批都要用 | 随应用构建和部署，所有审批都能用 |
| 放进审批包 | 只有这个审批用，不想改应用代码 | 随审批版本保存和启用，不需要重新构建应用 |

**装进应用**：在应用根目录执行：

```bash
# 查看应用已经装了哪些组件
pnpm exec shadcn info --json

# 添加组件；yes n 对每个“是否覆盖已有文件”都回答否，保留模板改过的组件
yes n | pnpm exec shadcn add progress
```

一次可以加多个组件，依赖的组件会一起装上。组件需要的 npm 包由 CLI 一起安装并打进应用前端，页面通过 `#components/ui/<name>` 使用，不需要再加进 `approvals.ui.packages`。开发时 `pnpm dev` 会自动识别新组件；生产环境要重新构建并部署应用。

**放进审批包**：把组件源码保存为审批包里的 `components/ui/<name>.tsx`，它依赖而应用没有的其他组件也一起放进去。在应用仓库里直接添加文件；对运行中的应用，可以用应用 CLI 写入一个可编辑的版本：

```bash
approvals versions file put <key> <版本号> components/ui/progress.tsx --revision <revision> --content-file progress.tsx
```

`--revision` 是这个版本当前的 revision，可以从 `approvals versions list <key>` 读取；版本在此期间被别人改过时返回 `DRAFT_CHANGED`，重新读取后再写。

组件源码可以在应用根目录用 `pnpm exec shadcn view progress` 取得（输出里的 `files[].content`）。组件用到的 npm 包也必须是页面能导入的，否则报 `UI_IMPORT`。

编译时先找应用已装的组件，再找审批包里带的。以后应用也装了同名组件，会自动改用应用的那份，包里的副本可以删掉。调整外观优先给组件传 `className`。

## 编译、预览与出错

- **编译**：服务端把一个版本的全部页面编译好，每个 `steps/<key>.tsx` 一个入口，不随应用构建。样式只作用在页面内部，不影响应用的其他部分；页面渲染到弹层（如挂在 `body` 上的 Popover、Dialog）里的内容不在页面容器内，要用应用已有的类。
- **预览**：在设计器里打开这一步的界面：发起和退回修改在 **表单字段** 页签，其他环节在 **流程设计** 的节点设置 **界面** 页签。可以切换电脑和手机宽度、填入示例数据；预览用保存后的版本编译结果和当前的字段权限。
- **检查**：页面编译失败报 `UI_COMPILE`，导入了未登记的包报 `UI_IMPORT`，都带文件和行号。在应用仓库里用 `pnpm nocobase approvals check approvals/<key>` 检查，在运行中的应用里用 `approvals check <key> <版本号>`；有这类错误的版本不能启用。
- **运行时出错**：页面加载失败或渲染出错时，改用默认表单并提示，审批照常进行，按钮和意见框不受影响。所以预览时要确认自定义布局真的显示出来了。
- **版本**：页面跟着版本走。审批单一直用发起时锁定的版本的页面，启用新版本只影响之后发起的审批单。
- **应用升级**：应用重新构建后，启动时会重新检查已启用的版本；页面用到的组件没了、重新编译仍失败的版本标为“界面失效”，改用默认表单，并在审批管理里提示管理员。

## 已知限制

- `FieldState` 没有“这里能不能写”的标记：自己画控件时，按 `permission === 'read'` 和 `useTask().mode === 'view'` 判断禁用状态。
- 关联字段和子表没有专门的页面控件。
- 不能导入图片、字体等资源文件。
- 不要在页面里调用接口写数据：页面以当前用户的身份运行，写入不经过审批流程。

## 完整示例：报销审批

报销审批的流程是部门经理（`mgr`）→ 金额超过 5000 时总经理（`gm`）→ 财务会签（`fin`）；字段有 `title`、`expenseType`、`amount`、`occurredOn`、`description` 和 `financeNote`。为了演示几个环节共用布局，这里在[快速开始](../../../manual/foundation/approvals/quickstart.md)的报销审批上加了总经理环节，金额门槛也不同；表单页是专业版功能，社区版的[示例应用](https://github.com/nocobase/docs-examples-v3/tree/15566c541867c015ed1d24ad805983caf76b686f/apps/approvals-expense-claim)里没有这些文件。

```text
approvals/expense-claim/
  steps/start.tsx               发起和退回修改
  steps/mgr.tsx, steps/gm.tsx   只导出共用布局
  steps/fin.tsx                 财务填写备注
  components/review-layout.tsx  经理和总经理共用的布局
  components/amount-hint.tsx    超额提示
  lib/limits.ts                 纯函数
```

`steps/start.tsx`：

```tsx
import { ApprovalField, useRecord, useT, useTask } from '@nocobase/approval-ui';

import { AmountHint } from '../components/amount-hint';

export default function Start() {
  const { mode } = useTask();
  const values = useRecord();
  const t = useT();
  return (
    <div className='grid gap-6'>
      {mode === 'resubmit' ? (
        <p className='rounded-md bg-amber-50 p-3 text-sm text-amber-900 dark:bg-amber-950 dark:text-amber-200'>
          {t('page.returned')}
        </p>
      ) : null}
      <div className='grid gap-3 sm:grid-cols-2'>
        <ApprovalField name='title' className='sm:col-span-2' />
        <ApprovalField name='expenseType' />
        <ApprovalField name='occurredOn' />
        <ApprovalField name='amount' />
      </div>
      <AmountHint amount={values.amount} />
      <ApprovalField name='description' />
    </div>
  );
}
```

`components/amount-hint.tsx`：

```tsx
import { useT } from '@nocobase/approval-ui';
import { TriangleAlert } from 'lucide-react';

import { GM_LIMIT, overLimit } from '../lib/limits';

export function AmountHint({ amount }: { amount: unknown }) {
  const t = useT();
  if (!overLimit(amount)) return null;
  return (
    <p className='flex items-center gap-2 text-sm text-amber-700 dark:text-amber-400'>
      <TriangleAlert className='size-4 shrink-0' />
      {t('page.overLimit', { limit: GM_LIMIT })}
    </p>
  );
}
```

`lib/limits.ts`：页面使用它，钩子也可以使用，保证两边按同一个标准判断金额。

```ts
export const GM_LIMIT = 5000;

export const overLimit = (amount: unknown): boolean => Number(amount ?? 0) > GM_LIMIT;
```

`steps/mgr.tsx` 和 `steps/gm.tsx` 都只有一行：

```tsx
export { default } from '../components/review-layout';
```

`components/review-layout.tsx`：

```tsx
import { ApprovalFields, useRecord, useT, useTask } from '@nocobase/approval-ui';

import { AmountHint } from './amount-hint';

export default function ReviewLayout() {
  const { task } = useTask();
  const values = useRecord();
  const t = useT();
  return (
    <div className='grid gap-6'>
      {task ? (
        <p className='rounded-md bg-muted p-3 text-sm text-muted-foreground'>{t('page.reviewHint')}</p>
      ) : null}
      <div className='grid gap-3 sm:grid-cols-2'>
        <ApprovalFields names={['title', 'expenseType', 'amount', 'occurredOn']} />
      </div>
      <AmountHint amount={values.amount} />
      <ApprovalFields names={['description', 'financeNote']} />
    </div>
  );
}
```

`steps/fin.tsx`：

```tsx
import { ApprovalField, ApprovalFields, useT, useTask } from '@nocobase/approval-ui';

export default function Fin() {
  const { task } = useTask();
  const t = useT();
  return (
    <div className='grid gap-6'>
      <ApprovalFields names={['title', 'expenseType', 'amount', 'occurredOn', 'description']} />
      <ApprovalField name='financeNote' label={task ? t('page.financeNoteLabel') : undefined} />
    </div>
  );
}
```

`page.returned`、`page.overLimit`、`page.reviewHint` 和 `page.financeNoteLabel` 写在 `locales/en-US.json` 等语言文件里，例如 `"page.overLimit": "Over {{limit}}: the general manager also approves this claim."`。

字段权限里，`financeNote` 在 `mgr` 列是 `hide`、在 `fin` 列是 `edit`，其余字段在审批节点都是 `read`。所以经理的页面虽然列出了 `financeNote`，经理也看不到它；无论页面怎么摆，都不改变这一点。
