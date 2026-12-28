---
title: Dịch vụ và container
metaDescription: "Nắm vững dịch vụ nghiệp vụ phía client và Dependency Injection trong NocoBase 3 từng bước: bốn khái niệm cốt lõi, tạo và đăng ký dịch vụ client đầu tiên trong bốn bước, các token và hook tích hợp phổ biến, thứ tự đăng ký và các lưu ý vòng đời, cùng kiểm thử component."
---

Đặt trạng thái dùng chung giữa nhiều trang, cơ chế polling hoặc đăng ký thời gian thực trực tiếp trong component React sẽ nhanh chóng gây khó đồng bộ giữa các màn hình. Gắn đối tượng vào biến toàn cục cấp module lại không thể truy cập `ApiClient`, cấu hình và dịch vụ plugin được lắp ráp ở thời điểm chạy, gây nhiễm chéo giữa các bài kiểm thử và không có cơ chế giải phóng tài nguyên theo thứ tự khi rollback lúc khởi động hoặc khi gỡ bỏ.

Không phải mọi logic giao diện đều nên đưa vào service container:

- **Hàm tiện ích thuần túy** (như định dạng hoặc kiểm tra không trạng thái) chỉ cần nhập trực tiếp bằng `export` TypeScript thông thường.
- **Tải và lưu đệm dữ liệu từ máy chủ** nên ưu tiên dùng TanStack Query (xem [Yêu cầu API](api-requests.md)).
- **React Context giao diện và các component bao bọc toàn cục** trong cây React (như chủ đề và vùng hiển thị toast) thuộc về `client/react-providers.ts` (xem [Component giao diện › React Provider toàn cục](components.md#react-provider-toàn-cục)).

Khi một tính năng phụ thuộc vào `apiClientToken`, `realtimeClientToken` hoặc các dịch vụ plugin khác, chia sẻ trạng thái có thể thay đổi và thao tác trên nhiều trang, hoặc quản lý tài nguyên sống lâu dài theo vòng đời khởi động và tắt ứng dụng, hãy đóng gói thành dịch vụ client do `@nocobase/service-provider` quản lý. Mỗi `ClientApplication` duy trì một `ServiceContainer` singleton khởi tạo lười độc lập bên ngoài cây component React, và các component sẽ phân giải dịch vụ khi cần thông qua React Hooks.

> [!TIP]
> Trang này tập trung vào thực hành phát triển ứng dụng phía client. Để tìm hiểu sâu về máy bốn trạng thái của container, sự tách danh tính token giữa các gói và thứ tự khởi động đầy đủ của ba runtime, xem [Container Dependency Injection](../../framework/dependency-injection.md) và [Vòng đời khởi động](../../framework/startup-lifecycle.md).

## Bốn khái niệm cốt lõi

Trước khi viết mã, hãy phân rõ vai trò của bốn khái niệm ở phía client:

| Khái niệm | Vai trò | Cách viết phổ biến |
| --- | --- | --- |
| **Service (Dịch vụ client)** | Lớp TypeScript thông thường đóng gói thao tác liên màn hình, trạng thái bên ngoài hoặc tài nguyên sống lâu dài | `class OrderDraftService { ... }` |
| **ServiceToken** | Khóa định kiểu chặt được đối chiếu theo tham chiếu đối tượng và bảo toàn đầy đủ kiểu dữ liệu | `createServiceToken<OrderDraftService>('app/order-draft-service')` |
| **ServiceContainer** | Kho đăng ký singleton cấp ứng dụng quản lý thể hiện và phân giải phụ thuộc (giao diện chỉ đọc: `app.services`) | `container.singleton(...)` / `app.services.resolve(...)` |
| **ServiceProvider** | Đăng ký dịch vụ vào container bên ngoài cây React và gắn vào vòng đời khởi động/tắt ứng dụng | `class OrdersClientProvider extends ServiceProvider<ClientApplication>` |

Toàn bộ luồng chỉ gồm bốn bước: **định nghĩa Service và Token -> đăng ký trong `register()` của Provider -> thêm Provider vào `client/service-provider.ts` -> phân giải và theo dõi trong component bằng `useService(token)`**.

## Bắt đầu nhanh: tạo và gọi dịch vụ client đầu tiên

Ví dụ tối giản dưới đây dựng một dịch vụ client hoàn chỉnh để chia sẻ số lượng đơn hàng nháp giữa nhiều trang, tải dữ liệu khi mount và hủy yêu cầu đang chạy khi unmount.

### Bước 1: Viết lớp dịch vụ và token

Tạo `client/services/order-draft-service.ts`, nhận các phụ thuộc (như `ApiClient`) qua hàm khởi tạo và xuất `ServiceToken` tương ứng từ cùng một module:

```ts
// client/services/order-draft-service.ts
import type { ApiClient } from '@nocobase/app-client';
import { createServiceToken } from '@nocobase/service-provider';

export interface OrderDraftSnapshot {
  readonly count: number;
  readonly syncing: boolean;
}

export class OrderDraftService {
  private snapshot: OrderDraftSnapshot = { count: 0, syncing: false };
  private readonly listeners = new Set<() => void>();

  constructor(private readonly api: ApiClient) {}

  getSnapshot = (): OrderDraftSnapshot => this.snapshot;

  subscribe = (listener: () => void): (() => void) => {
    this.listeners.add(listener);
    return () => {
      this.listeners.delete(listener);
    };
  };

  async refreshCount(signal?: AbortSignal): Promise<void> {
    this.update({ ...this.snapshot, syncing: true });
    try {
      const response = await this.api.request<{ data: { count: number } }>({
        path: '/orders/draft-summary',
        signal,
      });
      this.update({ count: response.data.count, syncing: false });
    } catch (error) {
      this.update({ ...this.snapshot, syncing: false });
      throw error;
    }
  }

  dispose(): void {
    this.listeners.clear();
  }

  private update(next: OrderDraftSnapshot): void {
    this.snapshot = next;
    for (const listener of this.listeners) listener();
  }
}

export const orderDraftServiceToken =
  createServiceToken<OrderDraftService>('app/order-draft-service');
```

### Bước 2: Viết ServiceProvider để đăng ký vào container

Tạo `client/providers/orders.ts`, đăng ký `OrderDraftService` dưới dạng singleton khởi tạo lười trong phương thức đồng bộ `register()` (tham số `resolver` của factory là giao diện chỉ đọc để phân giải các token tích hợp hoặc nghiệp vụ khác) và giải phóng tài nguyên tự tạo trong `shutdown()`:

```ts
// client/providers/orders.ts
import {
  apiClientToken,
  type ClientApplication,
} from '@nocobase/app-client';
import { ServiceProvider } from '@nocobase/service-provider';
import {
  OrderDraftService,
  orderDraftServiceToken,
} from '../services/order-draft-service.js';

export default class OrdersClientProvider extends ServiceProvider<ClientApplication> {
  readonly name = 'app/orders-client';

  override register(): void {
    this.app.container.singleton(
      orderDraftServiceToken,
      (resolver) => new OrderDraftService(resolver.resolve(apiClientToken)),
    );
  }

  override shutdown(): void {
    // Luôn dùng resolveIfCreated để tránh vô tình khởi tạo singleton lười chưa từng dùng lúc tắt
    this.app.container.resolveIfCreated(orderDraftServiceToken)?.dispose();
  }
}
```

Mỗi `name` của Provider phải là duy nhất trong toàn ứng dụng, nếu trùng sẽ báo lỗi ngay khi đăng ký. Khi các dịch vụ phụ thuộc lẫn nhau, chỉ cần gọi `resolver.resolve(otherToken)` trong factory. Khi viết Provider client bên trong plugin độc lập, bạn cũng có thể đọc tùy chọn plugin qua tham số thứ hai `context` của hàm khởi tạo (xem [Mở rộng Client](../../plugins/extensions/client.md)).

### Bước 3: Thêm Provider vào danh sách của ứng dụng

Thêm `OrdersClientProvider` vào mảng xuất mặc định trong `client/service-provider.ts` (`client/runtime.ts` tự động nhập xuất mặc định này nên không cần sửa `runtime.ts`):

```ts
// client/service-provider.ts
import { ClientApplication, toasterToken } from '@nocobase/app-client';
import type { ClientServiceProviderConstructor } from '@nocobase/app-client/plugins';
import { ServiceProvider } from '@nocobase/service-provider';

import { createToaster } from './lib/toaster.js';
import OrdersClientProvider from './providers/orders.js';

export class DefaultClientServiceProvider extends ServiceProvider<ClientApplication> {
  readonly name = '@nocobase/app-template-default/client';
  // ... giữ nguyên phần cài đặt register / boot / shutdown mặc định của mẫu ứng dụng
}

const serviceProviders: readonly ClientServiceProviderConstructor[] = [
  DefaultClientServiceProvider,
  OrdersClientProvider,
];

export default serviceProviders;
```

> [!IMPORTANT]
> Luôn giữ lại `DefaultClientServiceProvider` có sẵn của mẫu ứng dụng khi thêm Provider tùy chỉnh: lớp này đăng ký `toasterToken` (phục vụ `useToaster()` trên toàn ứng dụng) và đồng bộ `document.title` khi khởi động. Xóa nó sẽ làm mất toàn bộ thông báo toast toàn cục.

### Bước 4: Phân giải và theo dõi trạng thái trong component

Gọi `useService(orderDraftServiceToken)` trong trang hoặc component dùng chung để lấy singleton dịch vụ, rồi đăng ký nhận cập nhật bằng `useSyncExternalStore` của React:

```tsx
// client/components/draft-orders-badge.tsx
import { useEffect, useSyncExternalStore } from 'react';
import { useService } from '@nocobase/app-client';
import { orderDraftServiceToken } from '../services/order-draft-service.js';

export function DraftOrdersBadge() {
  const drafts = useService(orderDraftServiceToken);
  const { count } = useSyncExternalStore(drafts.subscribe, drafts.getSnapshot);

  useEffect(() => {
    const controller = new AbortController();
    void drafts.refreshCount(controller.signal).catch(() => {});
    return () => controller.abort();
  }, [drafts]);

  return <span>{count}</span>;
}
```

`useService()` chỉ trả về tham chiếu dịch vụ từ container một cách đồng bộ; nó không theo dõi thuộc tính nội bộ và không tự kích hoạt kết xuất lại. Mọi trạng thái có thể thay đổi điều khiển giao diện phải được kết nối qua `useSyncExternalStore`.

## Các service token tích hợp phổ biến và lưu ý vòng đời

### Token client tích hợp thường dùng và các hook truy cập

Sử dụng các token tích hợp sau trong factory của `ServiceProvider` client, dịch vụ nghiệp vụ hoặc component (xem danh sách đầy đủ tại [Service tokens](../../reference/service-tokens.md)):

| Token | Đường dẫn nhập | Công dụng và hook rút gọn |
| --- | --- | --- |
| `apiClientToken` | `@nocobase/app-client` | Client HTTP, streaming và Repository từ xa; tự động gửi `Accept-Language` (`useApiClient()` trong component) |
| `realtimeClientToken` | `@nocobase/app-client` | Client WebSocket thời gian thực kết nối lười, tự đóng khi tắt (ưu tiên dùng hook trong [Đăng ký thời gian thực](realtime.md) để làm mới trang) |
| `toasterToken` | `@nocobase/app-client` | Dịch vụ thông báo toast toàn cục (`useToaster()` trong component, `resolveToaster(app.services)` ngoài React) |
| `authenticationClientToken` | `@nocobase/app-plugin-authentication/client` | Singleton trình duyệt của Better Auth (ưu tiên dùng `useAuthentication()` trong component) |
| `authorizationClientToken` | `@nocobase/app-plugin-authorization/client` | Client chụp nhanh quyền hạn và kiểm tra truy cập phía giao diện (ưu tiên dùng `useCan()` trong component) |

`@nocobase/app-client` xuất các hàm trợ giúp truy cập container sau:

- **`useService(token)`**: phân giải token từ `ClientApplication` hiện tại; báo lỗi nếu gọi bên ngoài `<AppClientRoot>` / `<AppClientProviders>`.
- **`useClientApplication()`**: trả về thể hiện `ClientApplication` hiện tại để truy cập `app.services` chỉ đọc, `app.runtime` hoặc `app.config` hai kênh (xem [Client › Cấu hình](configuration.md) để biết ranh giới giữa `app.config.get()` và `app.config.public.get()`).
- **`useApiClient()`**: hàm rút gọn cho `useService(apiClientToken)`.
- **`useToaster()` và `resolveToaster(app.services)`**: tương ứng cho component React và mã dịch vụ ngoài React; khi `toasterToken` chưa được đăng ký hoặc gọi ngoài cây ứng dụng, cả hai đều dự phòng an toàn bằng ghi log ra console mà không ném lỗi.

### Vòng đời client và các bẫy về thứ tự đăng ký

Trong `ClientApplication.start()`, các Provider đi qua hàng rào pha toàn cục theo đúng thứ tự: `register()` -> `boot()` -> *(đóng băng `renderConfig` và chạy `runtime.validate`)* -> `start()` -> `ready()`, chỉ bàn giao cho `<AppClientRoot app={app} />` sau khi vào trạng thái `'started'` (xem [Vòng đời khởi động](../../framework/startup-lifecycle.md) và [Container Dependency Injection](../../framework/dependency-injection.md)). Cần tránh bốn lỗi phổ biến sau ở phía client:

- **Provider của ứng dụng đăng ký trước plugin (ngược với máy chủ)**: thứ tự phía client là lõi framework -> ứng dụng `client/service-provider.ts` -> plugin `client/plugins.ts` (nhờ vậy `toasterToken` của mẫu ứng dụng sẵn sàng trước khi plugin boot). Vì toàn bộ `register()` chạy xong trước khi bất kỳ `boot()` nào bắt đầu, factory `singleton()` lười của ứng dụng vẫn có thể phân giải token của plugin. Tuy nhiên **`boot()` của ứng dụng chạy trước `boot()` của plugin**, nên logic phụ thuộc vào đăng ký hoặc trạng thái được khởi tạo trong `boot()` của plugin cần đặt ở `start()`, `ready()` hoặc hoãn tới lần gọi đầu tiên.
- **`register()` phải đồng bộ nghiêm ngặt và token đối chiếu theo tham chiếu**: trong `register()` chỉ gọi `singleton()` hoặc `instance()`, không gọi mạng hay xử lý bất đồng bộ. Luôn xuất và dùng lại cùng một đối tượng token từ một module duy nhất (gọi `createServiceToken('cung-ten')` hai lần tạo ra hai đối tượng khác nhau). Đăng ký trùng hoặc phụ thuộc vòng tròn sẽ báo lỗi ngay, và ngoại lệ từ factory sẽ được lưu đệm thành trạng thái lỗi.
- **Đóng tab trình duyệt không kích hoạt `shutdown()`**: `shutdown()` chỉ chạy theo thứ tự ngược đăng ký khi rollback lỗi khởi động, dọn dẹp kiểm thử đơn vị và gỡ bỏ ứng dụng nhúng. Giữ `shutdown()` lũy đẳng, dùng `resolveIfCreated()` để tránh khởi tạo singleton lười khi dọn dẹp và chỉ giải phóng tài nguyên của riêng mình — không bao giờ đóng dịch vụ dùng chung của framework như `realtimeClientToken`.
- **Singleton trong container không tự xóa khi đổi tài khoản**: khác với bộ nhớ đệm TanStack Query ở cấp route được gắn lại và xóa sạch mỗi khi phiên đăng nhập thay đổi, dịch vụ trong container tồn tại suốt vòng đời trang. Nếu dịch vụ lưu đệm dữ liệu hoặc đăng ký gắn với người dùng hiện tại, hãy đặt lại tường minh khi đăng xuất hoặc đổi phiên để tránh rò rỉ dữ liệu chéo tài khoản.

## Thực hành sản xuất và kiểm thử

### Ranh giới trách nhiệm giữa dịch vụ và component

Giữ **trạng thái liên màn hình và thao tác dùng lại** ở dịch vụ client, và giữ **hiển thị cùng vòng đời tương tác** ở tầng component:

| Tầng | Chịu trách nhiệm | Không chịu trách nhiệm |
| --- | --- | --- |
| **Component (trang và component UI)** | Kết xuất giao diện, xử lý sự kiện người dùng, tạo và hủy `AbortController`, gửi biểu mẫu và phản hồi qua `useSubmission` và `useToaster` | Nhân bản logic đồng bộ trạng thái giữa các trang, lưu singleton hoặc kết nối dùng chung ở cấp module |
| **Dịch vụ client** | Quản lý trạng thái dùng chung liên trang và điều phối thao tác, đóng gói lời gọi `ApiClient` / `RealtimeClient`, quản lý đăng ký và giải phóng tài nguyên | Lưu bản nháp cục bộ của một biểu mẫu đơn lẻ, thao tác DOM trực tiếp hoặc gắn chặt vào một bố cục trang cụ thể |

### Theo dõi trạng thái, hủy yêu cầu và tái sử dụng ngoài React

- **Giữ bản chụp của `useSyncExternalStore` ổn định tham chiếu**: `getSnapshot()` phải trả về đúng cùng một tham chiếu đối tượng khi trạng thái không đổi, chỉ thay bằng đối tượng mới khi cập nhật (ví dụ `this.snapshot = next`). Trả về đối tượng mới mỗi lần gọi (`() => ({ count: this.count })`) sẽ gây vòng lặp kết xuất vô hạn trong React.
- **Nhận `AbortSignal` tùy chọn cho thao tác đọc bất đồng bộ**: giúp component gọi có thể hủy các yêu cầu cũ trong hàm dọn dẹp `useEffect` hoặc khi kích hoạt lại. Với thao tác ghi biểu mẫu, kết hợp `useSubmission` trong [Yêu cầu API](api-requests.md) để quản lý khóa lũy đẳng và thời gian chờ.
- **Dùng lại dịch vụ container và toast ngoài React**: trong dịch vụ client khác hoặc hook của `ServiceProvider`, phân giải phụ thuộc qua `app.services` chỉ đọc hoặc tiêm qua hàm khởi tạo, và dùng `resolveToaster(app.services)` cùng `errorToastOptions(error)` để giữ lại `requestId` từ máy chủ:

```ts
import { errorToastOptions, resolveToaster } from '@nocobase/app-client';

const toaster = resolveToaster(this.app.services);

try {
  await orderDrafts.refreshCount();
} catch (error) {
  toaster.show({
    type: 'error',
    title: 'Không thể làm mới số lượng đơn hàng nháp',
    ...errorToastOptions(error),
  });
}
```

### Tiêm dịch vụ trong kiểm thử đơn vị và kiểm thử component

Vì container từ chối ràng buộc trùng lặp cho cùng một token, hãy tiêm bản thay thế kiểm thử ngay ở giai đoạn lắp ráp theo ba cấp độ (hướng dẫn đầy đủ tại [Kiểm thử](../testing.md)):

- **Kiểm thử đơn vị dịch vụ thuần túy**: bỏ qua container và truyền đối tượng giả tối giản trực tiếp vào `new OrderDraftService(fakeApi)` để kiểm tra chuyển đổi trạng thái, tín hiệu hủy và xử lý lỗi.
- **Kiểm thử tích hợp component và container (khuyến nghị)**: dùng `renderWithApp()` và `answerApi()` từ `@nocobase/app-testing/client`. Hàm này tự khởi động một `ClientApplication` kiểm thử kèm `<MemoryRouter>`, `<AppClientProviders>`, `TestToaster` (kiểm tra qua `view.toasts()`) và tự gọi `app.shutdown()` khi kết thúc; dùng callback `services` để đăng ký dịch vụ hoặc bản giả ngay lúc khởi động:

```tsx
// tests/client/draft-orders-badge.test.tsx
import { apiClientToken } from '@nocobase/app-client';
import { answerApi, renderWithApp } from '@nocobase/app-testing/client';
import { screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import { DraftOrdersBadge } from '../../client/components/draft-orders-badge.js';
import {
  OrderDraftService,
  orderDraftServiceToken,
} from '../../client/services/order-draft-service.js';

describe('DraftOrdersBadge', () => {
  it('renders draft order count from client service', async () => {
    await renderWithApp(<DraftOrdersBadge />, {
      services: (app) => {
        app.container.singleton(
          orderDraftServiceToken,
          (resolver) =>
            new OrderDraftService(resolver.resolve(apiClientToken)),
        );
      },
      fetch: answerApi((call) => {
        if (call.method === 'GET' && call.path === 'orders/draft-summary') {
          return { data: { count: 3 } };
        }
        throw new Error(`Unexpected request: ${call.method} ${call.path}`);
      }),
    });

    expect(await screen.findByText('3')).toBeVisible();
  });
});
```

- **Kiểm thử lắp ráp runtime tùy chỉnh**: chỉ khi cần kiểm tra toàn bộ `client/runtime.ts` hoặc `createRenderConfig` tùy biến, hãy tự chạy `resolveAppRuntime()` -> `createApp()` -> `await app.start()`, bọc `<AppClientProviders app={app}>` bên trong `<MemoryRouter>` (do `<AppClientRoot>` đã tích hợp `<BrowserRouter>`) và gọi `await app.shutdown()` khi dọn dẹp.

## Tài liệu liên quan

- Máy trạng thái container, danh tính token và đối tượng kiểm thử thay thế: [Container Dependency Injection](../../framework/dependency-injection.md)
- Hàng rào pha `ServiceProvider` và thứ tự khởi động ba runtime: [Vòng đời khởi động](../../framework/startup-lifecycle.md)
- Danh mục đầy đủ token của framework và plugin chính thức: [Service tokens](../../reference/service-tokens.md)
- Đăng ký dịch vụ phía máy chủ và tái sử dụng đa điểm vào: [Máy chủ › Dịch vụ và container](../server/services-and-container.md)
- React Context toàn cục và ràng buộc tầng: [Component giao diện › React Provider toàn cục](components.md#react-provider-toàn-cục), [Lắp ráp plugin](../../framework/plugin-assembly.md)
- Cấu hình trình duyệt hai kênh, yêu cầu API và kiểm thử frontend: [Client › Cấu hình](configuration.md), [Yêu cầu API](api-requests.md), [Kiểm thử](../testing.md)
