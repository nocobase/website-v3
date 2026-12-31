---
title: 自定义表单页
minimumEdition: professional
metaDescription: "NocoBase 3 专业版审批自定义表单页：能力边界与回退机制、应用侧准备、@nocobase/approval-ui 组件与 Hook、可用模块与编译限制。"
---

专业版允许在审批包内通过 `steps/start.tsx`（发起与退回修改）和 `steps/<节点 key>.tsx`（审批、办理或抄送节点）定制表单布局与交互控件。编写或导入自定义表单页代码需要高风险的 **编辑审批代码**（`approvalFlows.flows/code`）权限。

## 能力边界与回退机制

审批各步骤默认按字段权限自动生成表单。仅需调整默认发起表单的字段顺序时，无需定制页面；需要分栏分组、自定义输入控件或根据当前填写内容给出实时提示时，可在设计器节点的“界面”页签点击 **让 Agent 定制界面**，或交由本地 Agent 生成。

使用自定义表单页时需了解以下边界：

- **只负责展示与布局**：按钮、审批意见框、提交动作与字段权限仍由审批插件统一托管，自定义页面不能绕过服务端字段权限，也不能直接写入业务数据。
- **前端提示不替代服务端校验**：页面上的动态计算与提醒仅用于界面提示，不会自动写回单据；需要可靠计算或阻断提交时，应通过事件在服务端处理。
- **按版本独立编译与预览**：表单页随审批版本绑定，审批单始终沿用发起时版本的界面；可在设计器中切换桌面端与移动端宽度预览，设计器也会自动检查是否漏摆了可编辑或必填字段。
- **加载失败自动回退**：运行时页面加载或渲染出错，或应用升级后缺失已引用的包或组件时，系统会自动回退为默认标准表单并在审批管理中提示管理员，不会阻断正常审批。
- **已知限制**：关联字段和子表暂不支持自定义页面控件；页面中不支持直接导入图片、字体等静态资源文件。

## 应用侧准备

自定义表单页依赖 `@nocobase/app-plugin-approvals-pro/vite` 与宿主共享同一份 `@nocobase/approval-ui`。默认模板的 `vite.config.ts` 已通过 `loadAppVitePlugins()` 自动加载；如改动过 `vite.config.ts`，确保保留以下插件接入：

```ts
import { loadAppVitePlugins } from '@nocobase/dev-config/vite/plugins';

// createAppViteConfig(async (environment) => ({ ... })) 中：
plugins: [
  ...(await loadAppVitePlugins({ appRoot: __dirname, environment })),
],
```

当多个审批的自定义表单页需要共用额外的第三方 npm 包或 shadcn 组件时：

- **开放第三方 npm 包**：将包安装到应用的 `dependencies`（部署包不装 `devDependencies`），在 `config.yml` 的 `approvals.ui.packages`（或环境变量 `APPROVALS_UI_PACKAGES`，逗号分隔）中列出包名后重启。不要登记 `react`、`react-dom`、`@nocobase/approval-ui` 或依赖宿主全局 Provider 实例的包（如 `sonner`、`next-themes`）。
- **安装应用级 shadcn 组件**：在应用根目录运行 `yes n | pnpm exec shadcn add <组件名>` 后重新构建，表单页即可直接从 `#components/ui/<组件名>` 导入。若仅单个审批需要某个 shadcn 组件且不想改动应用代码，可将组件源码放入审批包内的 `components/ui/<name>.tsx`（运行环境可通过 `nocobase-app approvals versions file put <key> <版本号> components/ui/<name>.tsx --revision <revision> --content-file ...` 写入）。

## 编写步骤页面与核心组件

每个页面默认导出一个不接收 props 的 React 组件，只负责字段布局与展示，所有状态和文案都从 `@nocobase/approval-ui` 获取：

| 导出 | 用途 |
| --- | --- |
| `<ApprovalFields names? className?>` | 按默认控件渲染一组字段；不传 `names` 时渲染全部可见字段，隐藏字段自动跳过 |
| `<ApprovalField name label? className? render?>` | 渲染单个字段；只读自动呈只读态、隐藏不渲染；传 `render` 自定义控件 |
| `useField(name)` | 获取 `FieldState`（`name`、`title`、`value`、`permission`、`required`、`error`、`onChange`），隐藏时返回 `null` |
| `useRecord()` | 读取当前表单值（不含本步隐藏字段），仅用于界面提示，不替代服务端校验 |
| `useTask()` | 读取 `nodeKey`、`mode`（`start`/`resubmit`/`task`/`view`）、`task` 与 `document` |
| `useT()` | 取多语言文案 `t(key, vars?)`：优先读审批包 `locales/`，其次回退到应用文案 |

分组布局与条件提示示例（`steps/start.tsx`）：

```tsx
import { ApprovalField, ApprovalFields, useRecord, useT, useTask } from '@nocobase/approval-ui';
import { Card, CardContent, CardHeader, CardTitle } from '#components/ui/card';
import { TriangleAlert } from 'lucide-react';

export default function Start() {
  const { mode } = useTask();
  const values = useRecord();
  const t = useT();
  const overLimit = Number(values.amount ?? 0) > 5000;

  return (
    <div className='grid gap-4'>
      {mode === 'resubmit' ? (
        <p className='rounded-md bg-amber-50 p-3 text-sm text-amber-900'>{t('page.returned')}</p>
      ) : null}
      <Card>
        <CardHeader>
          <CardTitle>{t('page.basics')}</CardTitle>
        </CardHeader>
        <CardContent className='grid gap-3 sm:grid-cols-2'>
          <ApprovalField name='title' className='sm:col-span-2' />
          <ApprovalField name='expenseType' />
          <ApprovalField name='amount' />
        </CardContent>
      </Card>
      {overLimit ? (
        <p className='flex items-center gap-2 text-sm text-amber-700'>
          <TriangleAlert className='size-4 shrink-0' />
          {t('page.overLimit', { limit: 5000 })}
        </p>
      ) : null}
      <ApprovalFields names={['expenseDate', 'description']} />
    </div>
  );
}
```

使用 `<ApprovalField render={...} />` 自定义输入控件时，需自行渲染标题、必填星号和错误提示，并按 `field.permission === 'read' || mode === 'view'` 禁用交互。字段值类型与默认表单一致：`decimal` 为字符串、日期为 `YYYY-MM-DD`、日期时间为 ISO 字符串、开关为布尔值、选项为选项值。多环节共用布局可抽到审批包的 `components/`，但需填写的 `<ApprovalField>` 尽量直接写在 `steps/<key>.tsx` 中以免设计器漏字段检查误报。

## 可用模块与编译限制

| 允许导入 | 说明 |
| --- | --- |
| `@nocobase/approval-ui`、`react`、`react/jsx-runtime` | 审批表单组件、Hook 与宿主共享的 React |
| `cn`、`class-variance-authority`、`lucide-react` | 样式工具与按需图标 |
| `@base-ui/react/<子路径>` | 仅支持子路径导入，禁止导入根入口 |
| `#components/ui/<name>` | 宿主 `client/components/ui/` 或审批包 `components/ui/` 中的 shadcn 组件 |
| `./`、`../` 相对路径 | 审批包内 `components/`、`lib/`、其他 `steps/` 与 `*.css`（不含 `hooks/`） |
| 宿主开放的额外 npm 包 | 已安装在应用 `dependencies` 并登记在 `approvals.ui.packages` |

- 表单页由服务端按版本独立编译，样式仅作用于表单容器内部（挂在 `body` 上的弹层需使用宿主已有样式类），并随单据锁定发起时版本。
- 导入未登记的 npm 包报 `UI_IMPORT`，导入 `node:*` 或应用内部模块报 `UI_COMPILE`，存在编译错误的版本无法启用。运行时出错会自动回退为默认表单。
- 关联字段和子表暂不提供专门的自定义页面控件；不支持导入图片、字体等静态资源；禁止在页面内直接发写请求绕过审批事务与权限边界。
