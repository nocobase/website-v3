---
title: 客户端服务与多语言
metaDescription: 通过 Client ServiceProvider 与 Token 注册浏览器端服务并接入 React 订阅，同时维护十语种客户端翻译并落实 useTranslation('<package name>') 显式命名空间规则。
---

插件可以通过客户端 `ServiceProvider` 注册应用作用域的浏览器服务，并通过 `client/locales/` 维护自身的界面文案。本篇同时覆盖这两部分：客户端服务的注册、清理与 React 订阅，以及插件自有翻译资源与显式命名空间规则。

由 React Context 管理的展示偏好见[React Context 与 Provider](context-and-providers.md)；应用层客户端服务组织与服务容器机制见[客户端服务](../../app/client/client-services.md)和[服务容器与 ServiceProvider](../../framework/service-container.md)；服务端翻译与外发消息见[后台任务与服务端多语言](../server/background-jobs-and-i18n.md)。

## 客户端服务与 ServiceProvider

使用客户端 `ServiceProvider`（在 `defineClientPlugin()` 中以 `serviceProviders` 传入）管理绑定到应用生命周期的容器注册、连接、事件监听、定时器与清理逻辑。页面局部加载态留在 React 组件内，跨页面共享的 React Context 放在 `reactProviders` 中（命名为 `SomethingProvider` 的 React 组件属于 `reactProviders`，而不是 `serviceProviders`）。

客户端启动顺序为 `register all → boot all → finalize render configuration → validate Runtime → start all → ready all`。启动失败或调用 `app.shutdown()` 时按逆序清理 Provider。

浏览器端发起请求应始终复用宿主应用的 API 客户端（React 中使用 `useApiClient()`，容器服务中使用 `apiClientToken`），不要重复构造第二个客户端。客户端自有配置通过 `app.config.get()` 读取，服务端向浏览器公开的配置字段通过 `app.config.public.get()` 读取（在 `@nocobase/app-client` 上扩展 `PublicAppConfig` 获得类型检查）。

### 定义服务与原始 Token

下面在 `@nocobase/app-plugin-announcements` 中添加一个浏览器实例内的变更版本号服务，用于在保存公告后通知多个页面刷新。创建 `client/services/changes.ts`（路径相对于插件根目录；`@nocobase/service-provider`、`react` 和 `@nocobase/app-client` 保留在 `peerDependencies`）：

```ts
import {
  createServiceToken,
  type ServiceToken,
} from '@nocobase/service-provider';

export interface AnnouncementChanges {
  getSnapshot(): number;
  subscribe(listener: () => void): () => void;
  notifySaved(): void;
}

export const announcementChangesToken: ServiceToken<AnnouncementChanges> =
  createServiceToken<AnnouncementChanges>(
    '@nocobase/app-plugin-announcements/changes',
  );

export class DefaultAnnouncementChanges implements AnnouncementChanges {
  private revision: number = 0;
  private readonly listeners: Set<() => void> = new Set();

  public readonly getSnapshot = (): number => this.revision;

  public readonly subscribe = (listener: () => void): (() => void) => {
    this.listeners.add(listener);
    return () => {
      this.listeners.delete(listener);
    };
  };

  public notifySaved(): void {
    this.revision += 1;
    for (const listener of this.listeners) listener();
  }

  public dispose(): void {
    this.listeners.clear();
  }
}
```

`getSnapshot()` 在没有变更通知时返回稳定值，便于 React 检测更新；`dispose()` 仅由所属 Provider 调用，不暴露在消费方契约接口中。

### 通过 Provider 注册与释放

创建 `client/providers/announcements.ts`：

```ts
import type { ClientApplication } from '@nocobase/app-client';
import { ServiceProvider } from '@nocobase/service-provider';

import {
  announcementChangesToken,
  DefaultAnnouncementChanges,
} from '../services/changes.js';

export class AnnouncementChangesProvider extends ServiceProvider<ClientApplication> {
  public readonly name: string = '@nocobase/app-plugin-announcements/changes';
  private changes: DefaultAnnouncementChanges | undefined;

  public override register(): void {
    this.app.container.singleton(announcementChangesToken, () => {
      this.changes = new DefaultAnnouncementChanges();
      return this.changes;
    });
  }

  public override async shutdown(): Promise<void> {
    this.changes?.dispose();
    this.changes = undefined;
  }
}
```

仅记录本 Provider 实际创建的实例（或通过 `this.app.container.resolveIfCreated(token)` 检查），确保 `shutdown()` 不会为了清理而首次解析未使用过的服务，也不释放宿主或其他插件的资源。

在 `client/providers/index.ts` 中直接导出构造函数数组（不要在数组内实例化，也不要套动态导入），并在 `client/plugin.ts` 中传入 `defineClientPlugin()`：

```ts
import type { ClientServiceProviderConstructor } from '@nocobase/app-client/plugins';
import { AnnouncementChangesProvider } from './announcements.js';

const serviceProviders: readonly ClientServiceProviderConstructor[] = [
  AnnouncementChangesProvider,
];

export default serviceProviders;
```

### 在 React 中订阅并公开契约

创建 `client/hooks/use-announcement-revision.ts`：

```ts
import { useService } from '@nocobase/app-client';
import { useSyncExternalStore } from 'react';

import { announcementChangesToken } from '../services/changes.js';

export function useAnnouncementRevision(): number {
  const changes = useService(announcementChangesToken);
  return useSyncExternalStore(
    changes.subscribe,
    changes.getSnapshot,
    changes.getSnapshot,
  );
}
```

`useService()` 仅解析单例，`useSyncExternalStore()` 负责订阅并在组件卸载时自动退订。只在经鉴权的保存接口真正成功后调用 `changes.notifySaved()`，不要放在 `finally` 或取消分支中。页面监听 revision 变化后按常规请求取消逻辑重新加载，见[数据请求与表单](../../app/client/data-requests-and-forms.md)。

在 `client/index.ts` 中保留插件工厂默认导出，同时公开 Token、契约类型与 Hook：

```ts
export { default } from './plugin.js';
export { announcementChangesToken } from './services/changes.js';
export type { AnnouncementChanges } from './services/changes.js';
export { useAnnouncementRevision } from './hooks/use-announcement-revision.js';
```

使用方从 `@nocobase/app-plugin-announcements/client` 导入原始 Token 或 Hook，并在 `client/plugins.ts` 中注册插件工厂；仅导入 Hook 不会注册其 ServiceProvider。详见[插件清单与公开入口](../start/manifest-and-exports.md)。

### 测试客户端 ServiceProvider 生命周期与订阅

在 `tests/client/service-provider.test.tsx` 中验证真实注册、多消费者共享通知、卸载退订与 `app.shutdown()` 清理：

```tsx
import { renderWithApp } from '@nocobase/app-testing/client';
import { act, screen } from '@testing-library/react';
import type { ReactElement } from 'react';
import { expect, it, vi } from 'vitest';

import { useAnnouncementRevision } from '../../client/hooks/use-announcement-revision.js';
import plugin from '../../client/index.js';
import { announcementChangesToken } from '../../client/services/changes.js';

function Revision({ id }: { id: string }): ReactElement {
  return <output data-testid={id}>{useAnnouncementRevision()}</output>;
}

it('shares revisions and releases listeners on shutdown', async () => {
  const view = await renderWithApp(
    <>
      <Revision id='a' />
      <Revision id='b' />
    </>,
    { plugins: [plugin()] },
  );
  const changes = view.app.container.resolve(announcementChangesToken);
  act(() => changes.notifySaved());
  expect(screen.getByTestId('a').textContent).toBe('1');
  expect(screen.getByTestId('b').textContent).toBe('1');

  const listener = vi.fn();
  const stop = changes.subscribe(listener);
  stop();
  act(() => changes.notifySaved());
  expect(listener).not.toHaveBeenCalled();

  changes.subscribe(listener);
  view.unmount();
  await view.app.shutdown();
  changes.notifySaved();
  expect(listener).not.toHaveBeenCalled();
});
```

## 客户端多语言

插件负责维护自身界面和领域文案；宿主 App 决定对外提供哪些语言，并由 `@nocobase/app-plugin-i18n` 管理语言切换与持久化。客户端（`client/locales/`）与服务端（`server/locales/`）各自独立维护，禁止跨端导入。

### 创建语言资源并补齐十种支持语言

从 App 根目录通过 `--with client.locales` 生成语言骨架：

```bash
pnpm create @nocobase/plugin@beta notice-i18n --with client.components --with client.locales
```

为已有插件补充多语言时，必须同时具备三部分：`client/locales/` 下的语言资源文件、懒加载清单 `client/locales/index.ts`，以及 `defineClientPlugin()` 中的 `locales` 声明。由于 `@nocobase/i18n` 持有共享 React Context 和运行时状态，需将其声明在 `peerDependencies` 中。

在 `client/locales/en-US.ts` 中以语义化键名和 `{{placeholder}}` 插值定义完整结构：

```ts
import type { LocaleResource } from '@nocobase/i18n';

const enUS = {
  layout: 'Layout: {{mode}}',
  compact: 'Compact',
  comfortable: 'Comfortable',
};

export type NoticeI18NResource = LocaleResource<typeof enUS>;
export default enUS;
```

其余每种语言都使用完整的资源类型标注（严禁使用 `PartialLocaleResource`），确保新增英文键时未补齐的语言会在类型检查阶段报错：

```ts
// client/locales/zh-CN.ts
import type { NoticeI18NResource } from './en-US.js';

const zhCN: NoticeI18NResource = {
  layout: '布局：{{mode}}',
  compact: '紧凑',
  comfortable: '舒适',
};

export default zhCN;
```

NocoBase 3 插件在 `client/locales/` 与 `server/locales/` 中均须提供全部十种 BCP 47 语种（即使具体 App 只开放其中一部分）：

| 语言键 | 语种 | `layout` 示例 | `compact` | `comfortable` |
| --- | --- | --- | --- | --- |
| `en-US` | 英语 | `Layout: {{mode}}` | `Compact` | `Comfortable` |
| `zh-CN` | 简体中文 | `布局：{{mode}}` | `紧凑` | `舒适` |
| `zh-TW` | 繁体中文（台湾） | `版面配置：{{mode}}` | `緊湊` | `舒適` |
| `ja-JP` | 日语 | `レイアウト：{{mode}}` | `コンパクト` | `ゆったり` |
| `es-ES` | 西班牙语（西班牙） | `Diseño: {{mode}}` | `Compacto` | `Cómodo` |
| `pt-BR` | 葡萄牙语（巴西） | `Layout: {{mode}}` | `Compacto` | `Confortável` |
| `fr-FR` | 法语 | `Disposition : {{mode}}` | `Compacte` | `Confortable` |
| `de-DE` | 德语 | `Layout: {{mode}}` | `Kompakt` | `Komfortabel` |
| `vi-VN` | 越南语 | `Bố cục: {{mode}}` | `Gọn` | `Thoải mái` |
| `id-ID` | 印度尼西亚语 | `Tata letak: {{mode}}` | `Ringkas` | `Nyaman` |

在 `client/locales/index.ts` 中为每种语言保留按需动态导入（不要在启动时全量同步导入）：

```ts
import type { LocaleLoaders } from '@nocobase/i18n';

const locales: LocaleLoaders = {
  'en-US': () => import('./en-US.js'),
  'zh-CN': () => import('./zh-CN.js'),
  'zh-TW': () => import('./zh-TW.js'),
  'ja-JP': () => import('./ja-JP.js'),
  'es-ES': () => import('./es-ES.js'),
  'pt-BR': () => import('./pt-BR.js'),
  'fr-FR': () => import('./fr-FR.js'),
  'de-DE': () => import('./de-DE.js'),
  'vi-VN': () => import('./vi-VN.js'),
  'id-ID': () => import('./id-ID.js'),
};

export default locales;
```

严格使用上述 BCP 47 键名（如 `zh-TW`，不可用 `zh_TW` 或 `zh-Hant`），保留 `{{placeholders}}` 与品牌名不变；若使用 `date-fns` 或 `react-day-picker` 格式化日期，同样需要映射全部十种语言（`enUS`、`zhCN`、`zhTW`、`ja`、`es`、`ptBR`、`fr`、`de`、`vi`、`id`）。插件所依赖并自带翻译的库包（如 `@nocobase/i18n`）也适用同样的十语种完整性规则。

### 插件命名空间规则（`useTranslation('<package name>')`）

插件的多语言命名空间始终是其完整的 `package.json#name`，并与客户端和服务端插件声明中的 `packageName` 完全一致。切勿编造短名称或借用宿主 App 的包名。翻译查找按“插件命名空间 → 应用命名空间 → `@nocobase/i18n` 基础资源”依次回退。

请统一使用 `@nocobase/i18n/client`，不要直接将插件契约绑定到 `react-i18next`，并根据组件渲染位置遵守显式命名空间规则：

- **对外导出的组件与 Hook**：可能被 App 或其他插件直接渲染，由于命名空间作用域跟随 React 渲染树而非源码归属，必须显式调用 `useTranslation('<package name>')`（或使用 `withNamespace(NS, Component)`）。
- **可弹出页面（`nocobase.ejectable.client`）**：页面被 `nocobase plugin eject` 复制到 App 的 `client/overrides/` 后不再自动继承插件路由命名空间，因此凡是自行渲染文案的可弹出页面都必须显式调用 `useTranslation('<package name>')`；仅做组件组合或重定向的页面则无需调用 `useTranslation`。详见[可弹出页面与接口](../delivery/ejectable-units.md)。
- **插件内部不可弹出的页面路由或 React Provider 子树**：默认自动继承当前插件命名空间，但显式传入包名常量同样安全清晰。

```tsx
import { useTranslation } from '@nocobase/i18n/client';
import type { ReactElement } from 'react';

const NOTICE_NS = '@nocobase/app-plugin-notice-i18n';

export function NoticeLabel(): ReactElement {
  const { t } = useTranslation(NOTICE_NS);
  return <p>{t('layout', { mode: t('comfortable') })}</p>;
}
```

显式绑定命名空间只是选择读取目标，不会自动注册资源；宿主 App 仍需在 `client/plugins.ts` 注册插件的客户端工厂。不含客户端插件入口的纯组件包，要么通过 Props 接收应用文案，要么导出一个仅注册 `locales` 的客户端工厂供应用注册。

### 应用级产品文案覆盖

App 无需改动插件源码，即可在自己的语言资源中通过 `overrides` 覆盖插件键：

```ts
// my-app/client/locales/zh-CN.ts
export default {
  overrides: {
    '@nocobase/app-plugin-notice-i18n': {
      comfortable: '宽松',
    },
  },
};
```

`overrides` 用于表达特定应用的产品用词，而通用缺失翻译应补充在插件源码中。

### 验证客户端翻译与动态切换

使用 `@nocobase/i18n/testing` 提供的真实测试运行时进行测试（切勿 mock `@nocobase/i18n/client`）。测试运行时是严格模式：只要键在整个回退链中缺失，即使传入了 `defaultValue` 也会直接抛错。

测试对外组件或可弹出页面时，刻意不在 `TestI18nProvider` 上设置默认 `namespace`，以此证明组件确实显式绑定了自己的包名空间：

```tsx
import { renderWithApp } from '@nocobase/app-testing/client';
import {
  createTestI18nRuntime,
  TestI18nProvider,
} from '@nocobase/i18n/testing';
import { act, render, screen } from '@testing-library/react';
import { expect, it } from 'vitest';

import { NoticeLabel } from '../../client/components/plugin-component.js';
import plugin from '../../client/index.js';
import locales from '../../client/locales/index.js';

it.each([
  ['en-US', 'Layout: Comfortable'],
  ['zh-CN', '布局：舒适'],
])('renders the plugin namespace in %s', async (locale, text) => {
  await renderWithApp(<NoticeLabel />, { plugins: [plugin()], locale });
  expect(screen.getByText(text)).toBeInTheDocument();
});

it('updates a mounted component when the language changes', async () => {
  const runtime = await createTestI18nRuntime({
    namespaces: { '@nocobase/app-plugin-notice-i18n': locales },
  });
  render(
    <TestI18nProvider runtime={runtime}>
      <NoticeLabel />
    </TestI18nProvider>,
  );
  expect(screen.getByText('Layout: Comfortable')).toBeInTheDocument();
  await act(async () => {
    await runtime.changeLanguage('zh-CN');
  });
  expect(screen.getByText('布局：舒适')).toBeInTheDocument();
});
```

运行检查、注册插件并在真实应用中验证语言切换：

```bash
pnpm --filter @nocobase/app-plugin-notice-i18n format
pnpm --filter @nocobase/app-plugin-notice-i18n check
pnpm nocobase plugin register @nocobase/app-plugin-notice-i18n --no-install --dry-run
pnpm nocobase plugin register @nocobase/app-plugin-notice-i18n --no-install
pnpm build
```

在独立 App 中应依赖插件的类型检查和行为测试（`pnpm i18n:check` 是 NocoBase 源码仓库脚本，并非每个 App 都提供），并确认构建后的语言模块在 `dist/` 中保持按需懒加载。
