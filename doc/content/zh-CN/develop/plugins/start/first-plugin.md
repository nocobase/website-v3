---
title: 编写第一个插件
metaDescription: 在已有 NocoBase 3 应用中使用 @nocobase/create-plugin 创建公告栏插件骨架，逐步完成服务端接口、前端页面、菜单、多语言、测试、注册与构建验证。
---

本篇在已有 NocoBase 3 应用中从零创建并实现一个“公告栏插件”：在应用菜单中打开公告栏，页面请求插件提供的接口并展示公告列表。这个例子同时包含 Client 与 Server，带你完整走通创建骨架、编写接口和页面、补齐测试以及注册到应用的全过程。

先用一条固定公告跑通端到端链路，暂不引入数据库表和编辑后台。跑通后再按需结合[插件结构](plugin-structure.md)与各端扩展文档补充表结构、权限和配置。

## 1. 创建插件骨架并安装页面组件

前提是已按[创建并启动应用](../../../manual/start/create-and-start.md)准备好一个安装完依赖并能正常启动的 App。**以下所有命令均在 App 根目录执行，文件路径均相对于 App 根目录。**

使用 `@nocobase/create-plugin` 生成公告栏插件骨架。`--with` 显式声明要生成的能力（可重复传入），建议先加 `--dry-run --json` 预览生成文件与根工程改动，确认无误后再去掉 `--dry-run` 写入：

```bash
# 预览生成计划（不写入磁盘）
pnpm create @nocobase/plugin@beta announcements \
  --with client.routes --with client.locales --with server.routes \
  --dry-run --json

# 正式创建并安装依赖
pnpm create @nocobase/plugin@beta announcements \
  --with client.routes --with client.locales --with server.routes
```

创建工具会自动完成以下初始化工作：

- 在 `packages/app-plugin-announcements/` 下生成插件骨架（初始版本 `3.0.0-beta.0`，本地插件默认 `private: true`），并根据所选能力自动推导 `./client` 与 `./server` 入口以及 `oxlint.config.ts`、`vitest.config.ts`、`tsconfig.json` 等共享开发配置。
- 将插件目录纳入 `pnpm-workspace.yaml`，向 App 根 `package.json` 写入 `"@nocobase/app-plugin-announcements": "workspace:*"`，并从 App 已安装包解析兼容版本后执行 `pnpm install`。
- 传入短名 `announcements` 默认生成 `@nocobase/app-plugin-announcements`；如需组织作用域，可直接传入完整包名（如 `@my-company/app-plugin-announcements`），生成目录仍为 `packages/app-plugin-announcements/`。全部 `--with` 能力对照见[插件结构](plugin-structure.md)，完整命令参数见[命令行参考](../../reference/cli.md)。

保留脚手架生成的 `client/plugin.ts`、`server/plugin.ts` 及两个 `index.ts`。接下来为公告页面安装 NocoBase UI Library 的容器与标题组件，组件源码落在插件自己的 `client/components/` 下并由插件维护：

```bash
pnpm --filter @nocobase/app-plugin-announcements exec shadcn add \
  @nocobase/page-container @nocobase/page-header
```

检查插件的 `package.json`：页面组件在运行时使用 `react`，将 `react` 与组件安装新增的客户端依赖（如 `cn`）放在 `peerDependencies` 中并保留兼容版本范围；服务端使用的 `hono` 放在 `dependencies`。修改完后在 App 根目录运行 `pnpm install` 同步锁文件。

## 2. 提供公告接口

新增 `packages/app-plugin-announcements/shared/announcement.ts`，供接口与页面共用数据结构：

```ts
export interface Announcement {
  readonly id: string;
  readonly title: string;
  readonly content: string;
}
```

新增 `packages/app-plugin-announcements/server/routes/schemas.ts`，声明 OpenAPI 响应结构：

```ts
import type { ApiSchema } from '@nocobase/app-server/router';

export const announcementSchema: ApiSchema = {
  type: 'object',
  required: ['id', 'title', 'content'],
  properties: {
    id: { type: 'string', description: 'Announcement ID.' },
    title: { type: 'string', description: 'Announcement title.' },
    content: { type: 'string', description: 'Announcement body.' },
  },
};
```

将 `packages/app-plugin-announcements/server/routes/index.ts` 的空路由列表替换为：

```ts
import type { AppPluginApplication } from '@nocobase/app-server/plugins';
import {
  defineApiRoutes,
  describeRoute,
  listResponse,
  type AppApiRouteContribution,
} from '@nocobase/app-server/router';
import { Hono } from 'hono';

import type { Announcement } from '../../shared/announcement.js';
import { announcementSchema } from './schemas.js';

const announcements: Announcement[] = [
  { id: 'welcome', title: 'Welcome', content: 'Your first plugin is ready.' },
];

export const apiRoutes: AppApiRouteContribution<AppPluginApplication> =
  defineApiRoutes(() => {
    const router = new Hono();
    router.get(
      '/announcements',
      describeRoute({
        operationId: 'announcementsList',
        summary: 'List public announcements',
        tags: ['Announcements'],
        security: [],
        responses: { 200: listResponse(announcementSchema) },
      }),
      (context) =>
        context.json({
          data: announcements,
          meta: { total: announcements.length },
        }),
    );
    return router;
  });

const routes: readonly AppApiRouteContribution<AppPluginApplication>[] = [
  apiRoutes,
];
export default routes;
```

`defineApiRoutes()` 将路由接入 App 的 API 路由器，路径只写 `/announcements`，由 App 统一补上基础路径与 `/api` 前缀。本例返回的是公开示例公告，因此显式声明 `security: []`；改造成内部业务接口时必须在服务端补齐认证与权限守卫，不能依赖前端页面的登录要求保护接口。

## 3. 编写公告页面

新增 `packages/app-plugin-announcements/client/pages/announcements.tsx`：

```tsx
import { useApiClient } from '@nocobase/app-client';
import { useTranslation } from '@nocobase/i18n/client';
import { useEffect, useState, type ReactElement } from 'react';

import { PageContainer } from '#components/page-container';
import { PageHeader } from '#components/page-header';
import type { Announcement } from '../../shared/announcement.js';

export default function AnnouncementsPage(): ReactElement {
  const api = useApiClient();
  const { t } = useTranslation('@nocobase/app-plugin-announcements');
  const [items, setItems] = useState<Announcement[] | null>(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    let active = true;
    void api.request<{ data: Announcement[] }>({ path: 'announcements' }).then(
      ({ data }) => {
        if (active) setItems(data);
      },
      () => {
        if (active) setFailed(true);
      },
    );
    return () => {
      active = false;
    };
  }, [api]);

  return (
    <PageContainer>
      <PageHeader title={t('title')} />
      {failed ? (
        <p role='alert'>{t('error')}</p>
      ) : items === null ? (
        <p role='status'>{t('loading')}</p>
      ) : items.length === 0 ? (
        <p>{t('empty')}</p>
      ) : (
        <ul className='space-y-4'>
          {items.map((item) => (
            <li key={item.id} className='rounded-lg border p-4'>
              <h2 className='font-semibold'>{item.title}</h2>
              <p className='mt-2 text-sm text-muted-foreground'>
                {item.content}
              </p>
            </li>
          ))}
        </ul>
      )}
    </PageContainer>
  );
}
```

- `useApiClient()` 复用宿主 App 的 API 客户端，`path` 相对 API 根路径编写，不写死域名或 `/main/api`。
- `useTranslation('<插件包名>')` 显式传入插件命名空间，即使组件在插件自有路由子树之外复用也能稳定命中翻译。
- `#components/*` 由插件自身 `package.json#imports` 解析，不引用宿主私有文件。

## 4. 加入菜单与语言资源

将 `packages/app-plugin-announcements/client/routes.ts` 替换为：

```ts
import {
  defineAppRoutes,
  type AppClientRouteContribution,
} from '@nocobase/app-client/plugins';

const routes: readonly AppClientRouteContribution[] = [
  defineAppRoutes([
    {
      name: 'announcements',
      path: '/announcements',
      auth: 'required',
      authz: 'skip',
      navigation: { title: 'title' },
      componentLoader: () => import('./pages/announcements.js'),
    },
  ]),
];
export default routes;
```

`navigation` 声明侧栏菜单项，`componentLoader` 懒加载页面模块，路径同样不包含应用部署前缀（如 `/main`）。`auth: 'required'` 表示需登录后访问页面，`authz: 'skip'` 表示本示例暂不要求单独的页面权限。

脚手架在 `client/locales/` 中预置了 12 种支持语言的文件骨架并以 `en-US` 作为类型基准。修改 `packages/app-plugin-announcements/client/locales/en-US.ts`：

```ts
import type { LocaleResource } from '@nocobase/i18n';

const enUS = {
  title: 'Announcements',
  loading: 'Loading announcements…',
  empty: 'No announcements yet.',
  error: 'Could not load announcements. Please refresh to try again.',
};
export type AnnouncementsResource = LocaleResource<typeof enUS>;
export default enUS;
```

修改 `packages/app-plugin-announcements/client/locales/zh-CN.ts`：

```ts
import type { AnnouncementsResource } from './en-US.js';

const zhCN: AnnouncementsResource = {
  title: '公告栏',
  loading: '正在加载公告…',
  empty: '暂无公告。',
  error: '公告加载失败，请刷新页面重试。',
};
export default zhCN;
```

本示例仅演示中英文，可将 `packages/app-plugin-announcements/client/locales/index.ts` 精简为以下两项并删除其余尚未翻译的语言文件（若计划对外发布插件，应按 12 种语言补齐所有翻译）：

```ts
import type { LocaleLoaders } from '@nocobase/i18n';

const locales: LocaleLoaders = {
  'en-US': () => import('./en-US.js'),
  'zh-CN': () => import('./zh-CN.js'),
};
export default locales;
```

## 5. 编写测试并运行插件检查

脚手架生成的默认路由测试断言路由为空，实现功能后需替换为真实行为断言。

更新 `packages/app-plugin-announcements/tests/server/routes.test.ts`：

```ts
import {
  findApiDocumentSchemaProblems,
  findUndeclaredApiRoutes,
  generateApiDocument,
} from '@nocobase/app-server/router';
import { describe, expect, it } from 'vitest';

import { apiRoutes } from '../../server/routes/index.js';

describe('announcements API', () => {
  it('returns public announcements without credentials', async () => {
    const router = await apiRoutes.createRouter(undefined);
    const response = await router.request('/announcements');
    expect(response.status).toBe(200);
    expect(await response.json()).toEqual({
      data: [
        {
          id: 'welcome',
          title: 'Welcome',
          content: 'Your first plugin is ready.',
        },
      ],
      meta: { total: 1 },
    });
    expect(findUndeclaredApiRoutes(router)).toEqual([]);
    const document = await generateApiDocument(router, {
      info: { title: 'Announcements', version: '1' },
    });
    expect(findApiDocumentSchemaProblems(document)).toEqual([]);
    expect(
      (await router.request('/announcements', { method: 'POST' })).status,
    ).toBe(404);
  });
});
```

更新 `packages/app-plugin-announcements/tests/client/routes.test.ts`：

```ts
import { describe, expect, it } from 'vitest';

import routes from '../../client/routes.js';

describe('announcements navigation', () => {
  it('declares the page and menu', () => {
    expect(routes).toMatchObject([
      {
        parent: 'app',
        routes: [
          {
            name: 'announcements',
            path: '/announcements',
            auth: 'required',
            authz: 'skip',
            navigation: { title: 'title' },
          },
        ],
      },
    ]);
  });
});
```

新增 `packages/app-plugin-announcements/tests/client/page.test.tsx`，验证加载、成功展示、空列表和失败提示：

```tsx
import { answerApi, renderWithApp } from '@nocobase/app-testing/client';
import { screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import announcements from '../../client/index.js';
import AnnouncementsPage from '../../client/pages/announcements.js';

const options = {
  plugins: [announcements()],
  namespace: '@nocobase/app-plugin-announcements',
  locale: 'zh-CN',
};

describe('announcements page', () => {
  it('requests the API and displays announcements', async () => {
    await renderWithApp(<AnnouncementsPage />, {
      ...options,
      fetch: answerApi((call) => {
        expect(call).toMatchObject({ method: 'GET', path: 'announcements' });
        return {
          data: [{ id: 'one', title: 'Test announcement', content: 'Hello!' }],
          meta: { total: 1 },
        };
      }),
    });
    expect(await screen.findByText('Test announcement')).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: '公告栏' })).toBeInTheDocument();
  });

  it('shows an empty state', async () => {
    await renderWithApp(<AnnouncementsPage />, {
      ...options,
      fetch: answerApi(() => ({ data: [], meta: { total: 0 } })),
    });
    expect(await screen.findByText('暂无公告。')).toBeInTheDocument();
  });

  it('shows an API failure', async () => {
    await renderWithApp(<AnnouncementsPage />, {
      ...options,
      fetch: answerApi(() => new Response(null, { status: 500 })),
    });
    expect(await screen.findByRole('alert')).toHaveTextContent('公告加载失败');
  });
});
```

运行插件的格式化与全套质量门禁（包含 Oxlint、Prettier、TypeScript 类型检查、Vitest 测试与构建）：

```bash
pnpm --filter @nocobase/app-plugin-announcements format
pnpm --filter @nocobase/app-plugin-announcements check
```

## 6. 注册到 App 并验证运行与构建

工作区依赖安装只让包可被解析，运行时是否加载仍由 App 显式注册决定。先预览注册改动，再执行注册（因已是本地工作区依赖，加 `--no-install` 避免重复安装）：

```bash
pnpm nocobase plugin register @nocobase/app-plugin-announcements --no-install --dry-run
pnpm nocobase plugin register @nocobase/app-plugin-announcements --no-install
```

命令会自动向 App 的 `client/plugins.ts` 与 `server/plugins.ts` 追加该插件入口，保留原有注册。启动或重启本地开发服务：

```bash
pnpm dev
```

登录后在左侧菜单点击 **公告栏**（默认部署前缀为 `/main`）：

| 验证位置 | 预期结果 |
| --- | --- |
| `/main/announcements` | 页面正常渲染 `Welcome` 与 `Your first plugin is ready.` |
| `/main/api/announcements` | 无需登录即可返回 `{ data, meta: { total: 1 } }` |
| 切换界面语言 | 侧栏标题与页面提示随中英文切换，公告数据来自服务端 |

最后在 App 根目录验证完整构建（应用构建会按依赖顺序编译本地插件并打入 `dist/vendor/`）：

```bash
pnpm build
```

## 下一步

- 系统掌握插件完整目录、12 项 `--with` 能力映射、包导出与依赖分类规则：[插件结构](plugin-structure.md)
- 为插件补充数据库表、权限校验、自定义配置或 CLI 命令：[数据库扩展](../extensions/database.md)、[服务端扩展](../extensions/server.md)、[客户端扩展](../extensions/client.md)、[配置扩展](../extensions/configuration.md)
- 准备跨应用共享与独立发版时：[构建与发布](../delivery/build-and-publish.md)
