---
title: Viết plugin đầu tiên của bạn
metaDescription: "Khởi tạo khung plugin thông báo (announcements) trong một ứng dụng NocoBase 3 hiện có bằng @nocobase/create-plugin, sau đó xây dựng và xác minh đầy đủ API route, trang, menu, đa ngôn ngữ, kiểm thử, đăng ký và bản build production."
---

Hướng dẫn này đưa bạn đi qua toàn bộ quá trình tạo và triển khai plugin "announcements" (thông báo) ngay trong một ứng dụng NocoBase 3 hiện có: người dùng mở mục Thông báo từ thanh menu bên, và trang giao diện sẽ lấy danh sách mục từ API của plugin. Ví dụ này bao gồm cả Client và Server để bạn trải nghiệm trọn vẹn các bước khởi tạo khung, triển khai, kiểm thử, đăng ký và build toàn bộ ứng dụng.

Ở bước đầu, chúng ta dùng một thông báo cố định để tập trung vào cách kết nối các thành phần. Sau khi plugin chạy thành công, bạn có thể bổ sung bảng cơ sở dữ liệu, phân quyền và cấu hình dựa trên [Cấu trúc plugin](plugin-structure.md) cùng các hướng dẫn mở rộng.

## 1. Khởi tạo khung plugin và thêm thành phần giao diện

Hãy bắt đầu từ một ứng dụng đã cài đặt và chạy được, được tạo theo hướng dẫn [Tạo và khởi chạy ứng dụng](../../../manual/start/create-and-start.md). **Chạy mọi câu lệnh dưới đây từ thư mục gốc của ứng dụng; mọi đường dẫn tệp đều tính tương đối từ thư mục gốc đó.**

Sử dụng `@nocobase/create-plugin` để khởi tạo khung plugin với các năng lực `--with` được chỉ định rõ ràng. Xem trước kế hoạch khởi tạo bằng `--dry-run --json`, sau đó chạy lại mà không có `--dry-run` để ghi tệp và cài đặt phụ thuộc:

```bash
# Xem trước các tệp sẽ được sinh và các chỉnh sửa ở workspace gốc mà chưa ghi ra đĩa
pnpm create @nocobase/plugin@beta announcements \
  --with client.routes --with client.locales --with server.routes \
  --dry-run --json

# Tạo plugin và đồng bộ các gói phụ thuộc
pnpm create @nocobase/plugin@beta announcements \
  --with client.routes --with client.locales --with server.routes
```

Trình khởi tạo sẽ tự động thiết lập gói plugin:

- Tạo thư mục `packages/app-plugin-announcements/` (phiên bản `3.0.0-beta.0`, đặt `private: true` cho plugin cục bộ trong ứng dụng), tự suy ra các điểm vào `./client` và `./server` từ các năng lực đã chọn, đồng thời sinh các tệp cấu hình dùng chung (`oxlint.config.ts`, `vitest.config.ts`, `tsconfig.json`).
- Thêm thư mục vào `pnpm-workspace.yaml`, thêm `"@nocobase/app-plugin-announcements": "workspace:*"` vào `package.json` của ứng dụng, phân giải phiên bản phụ thuộc tương thích từ ứng dụng và chạy `pnpm install`.
- Tên ngắn như `announcements` mặc định sẽ ánh xạ thành `@nocobase/app-plugin-announcements`; hãy truyền đầy đủ tên có scope (ví dụ `@my-company/app-plugin-announcements`) để giữ scope của tổ chức (thư mục vẫn là `packages/app-plugin-announcements/`). Xem [Cấu trúc plugin](plugin-structure.md) để biết tất cả 12 năng lực và [Tài liệu tham khảo CLI](../../reference/cli.md) để xem toàn bộ cờ của trình khởi tạo.

Giữ nguyên các tệp `client/plugin.ts`, `server/plugin.ts` cùng hai tệp `index.ts` vừa sinh ra. Tiếp theo, cài đặt các thành phần khung trang và tiêu đề trang từ UI Library của NocoBase vào thư mục `client/components/` của chính plugin:

```bash
pnpm --filter @nocobase/app-plugin-announcements exec shadcn add \
  @nocobase/page-container @nocobase/page-header
```

Kiểm tra lại `package.json` của plugin: đặt các gói runtime phía client (`react` và các tiện ích client do shadcn thêm vào như `cn`) vào `peerDependencies` với dải phiên bản tương thích, đồng thời giữ các gói runtime phía server như `hono` trong `dependencies`. Chạy `pnpm install` tại thư mục gốc ứng dụng để đồng bộ lockfile.

## 2. Thêm API route cho thông báo

Tạo tệp `packages/app-plugin-announcements/shared/announcement.ts` để khai báo kiểu dữ liệu dùng chung:

```ts
export interface Announcement {
  readonly id: string;
  readonly title: string;
  readonly content: string;
}
```

Tạo tệp `packages/app-plugin-announcements/server/routes/schemas.ts` cho lược đồ phản hồi OpenAPI:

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

Thay thế danh sách route trống trong `packages/app-plugin-announcements/server/routes/index.ts`:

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

`defineApiRoutes()` gắn router dưới tiền tố API của ứng dụng, nên bạn chỉ khai báo `/announcements` mà không cần thêm base path hay `/api`. Vì ví dụ này trả về danh sách công khai cố định, nó khai báo tường minh `security: []`; khi chuyển sang dữ liệu nội bộ, hãy luôn thực thi xác thực và phân quyền ở phía server thay vì chỉ dựa vào cơ chế bảo vệ trang phía client.

## 3. Xây dựng trang thông báo

Tạo tệp `packages/app-plugin-announcements/client/pages/announcements.tsx`:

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

- `useApiClient()` tái sử dụng API client của ứng dụng chủ; `path` tính tương đối từ gốc API mà không cần ghi cứng origin hay `/main/api`.
- Truyền tên gói plugin vào `useTranslation('@nocobase/app-plugin-announcements')` đảm bảo namespace luôn được phân giải đúng ngay cả khi render bên ngoài nhánh route riêng của plugin.
- `#components/*` được phân giải thông qua `package.json#imports` của chính plugin, giúp plugin độc lập với cấu trúc nội bộ của ứng dụng chủ.

## 4. Đăng ký route menu và bản dịch đa ngôn ngữ

Thay thế nội dung tệp `packages/app-plugin-announcements/client/routes.ts`:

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

`navigation` bổ sung một mục vào thanh menu bên và `componentLoader` nạp lười (lazy-load) trang; bỏ qua tiền tố mount của ứng dụng (như `/main`). `auth: 'required'` yêu cầu người dùng phải đăng nhập, trong khi `authz: 'skip'` tạm bỏ qua kiểm tra quyền riêng cho trang trong ví dụ khởi đầu này.

Bộ khung sinh sẵn đầy đủ 12 tệp ngôn ngữ được hỗ trợ trong `client/locales/` với kiểu suy ra từ `en-US`. Cập nhật `packages/app-plugin-announcements/client/locales/en-US.ts`:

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

Cập nhật `packages/app-plugin-announcements/client/locales/zh-CN.ts`:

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

Với bản khởi đầu cục bộ này, bạn có thể rút gọn `packages/app-plugin-announcements/client/locales/index.ts` về đúng các ngôn ngữ đã dịch và xóa các tệp chưa dùng (đối với plugin phát hành công khai, hãy dịch đầy đủ cả 12 ngôn ngữ được hỗ trợ):

```ts
import type { LocaleLoaders } from '@nocobase/i18n';

const locales: LocaleLoaders = {
  'en-US': () => import('./en-US.js'),
  'zh-CN': () => import('./zh-CN.js'),
};
export default locales;
```

## 5. Viết kiểm thử và chạy bộ kiểm tra của plugin

Thay thế các kiểm thử route rỗng trong khung mẫu bằng các bài kiểm thử hành vi thực tế.

Cập nhật `packages/app-plugin-announcements/tests/server/routes.test.ts`:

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

Cập nhật `packages/app-plugin-announcements/tests/client/routes.test.ts`:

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

Tạo tệp `packages/app-plugin-announcements/tests/client/page.test.tsx` để bao phủ các trạng thái tải dữ liệu, hiển thị, trạng thái trống và xử lý lỗi:

```tsx
import { answerApi, renderWithApp } from '@nocobase/app-testing/client';
import { screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import announcements from '../../client/index.js';
import AnnouncementsPage from '../../client/pages/announcements.js';

const options = {
  plugins: [announcements()],
  namespace: '@nocobase/app-plugin-announcements',
  locale: 'en-US',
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
    expect(
      screen.getByRole('heading', { name: 'Announcements' }),
    ).toBeInTheDocument();
  });

  it('shows an empty state', async () => {
    await renderWithApp(<AnnouncementsPage />, {
      ...options,
      fetch: answerApi(() => ({ data: [], meta: { total: 0 } })),
    });
    expect(await screen.findByText('No announcements yet.')).toBeInTheDocument();
  });

  it('shows an API failure', async () => {
    await renderWithApp(<AnnouncementsPage />, {
      ...options,
      fetch: answerApi(() => new Response(null, { status: 500 })),
    });
    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Could not load announcements',
    );
  });
});
```

Định dạng mã nguồn và chạy đầy đủ bộ kiểm tra chất lượng của plugin (Oxlint, Prettier, TypeScript, Vitest và build):

```bash
pnpm --filter @nocobase/app-plugin-announcements format
pnpm --filter @nocobase/app-plugin-announcements check
```

## 6. Đăng ký vào ứng dụng và xác minh lúc chạy cùng bản build

Việc cài đặt phụ thuộc trong workspace mới chỉ giúp phân giải được gói; để nạp ở thời điểm chạy, bạn cần đăng ký tường minh trong ứng dụng. Hãy xem trước thay đổi rồi áp dụng kèm cờ `--no-install` vì phụ thuộc workspace đã được cài đặt sẵn:

```bash
pnpm nocobase plugin register @nocobase/app-plugin-announcements --no-install --dry-run
pnpm nocobase plugin register @nocobase/app-plugin-announcements --no-install
```

CLI sẽ nối plugin vào `client/plugins.ts` và `server/plugins.ts` mà vẫn giữ nguyên các mục hiện có. Khởi chạy hoặc khởi động lại dev server:

```bash
pnpm dev
```

Đăng nhập và mở mục **Announcements** trên thanh bên (giả sử đường dẫn mount mặc định là `/main`):

| Hạng mục kiểm tra | Kết quả kỳ vọng |
| --- | --- |
| `/main/announcements` | Hiển thị `Welcome` và `Your first plugin is ready.` |
| `/main/api/announcements` | Trả về `{ data, meta: { total: 1 } }` mà không cần thông tin xác thực |
| Chuyển ngôn ngữ | Tiêu đề menu và câu chữ giao diện chuyển theo ngôn ngữ mới, trong khi dữ liệu từ server giữ nguyên |

Cuối cùng, kiểm tra bản build toàn bộ ứng dụng (quá trình này biên dịch các plugin cục bộ trong workspace theo đúng thứ tự và đóng gói chúng vào `dist/vendor/`):

```bash
pnpm build
```

## Bước tiếp theo

- Xem đầy đủ bố cục thư mục, tất cả 12 năng lực `--with`, cấu hình export và quy tắc phụ thuộc: [Cấu trúc plugin](plugin-structure.md)
- Bổ sung bảng cơ sở dữ liệu, phân quyền phía server, cấu hình tùy chỉnh hoặc lệnh CLI: [Mở rộng cơ sở dữ liệu](../extensions/database.md), [Mở rộng Server](../extensions/server.md), [Mở rộng Client](../extensions/client.md), [Mở rộng cấu hình](../extensions/configuration.md)
- Chia sẻ và quản lý phiên bản trên nhiều ứng dụng: [Build và phát hành](../delivery/build-and-publish.md)
