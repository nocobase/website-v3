---
title: Dịch vụ và container
metaDescription: "Đăng ký và phân giải service token phía client trong NocoBase 3, triển khai lớp ServiceProvider, đăng ký theo dõi trạng thái dùng chung, phân biệt app.config.get với app.config.public.get, đồng thời nắm vững vòng đời khởi động năm giai đoạn và ba lớp React Provider."
---

Dịch vụ phía client chia sẻ các thao tác nghiệp vụ, trạng thái dùng chung giữa nhiều màn hình hoặc tài nguyên ở phạm vi toàn ứng dụng giữa các trang và component mà không gắn chặt chúng vào cây React. Các lớp `ServiceProvider` đăng ký dịch vụ vào container tiêm phụ thuộc `ClientApplication`, và các React component phân giải chúng thông qua hook.

Để tìm hiểu khái niệm container và vòng đời ở tầng framework, xem [Tiêm phụ thuộc và container dịch vụ](../../framework/dependency-injection.md) và [Khởi động và vòng đời](../../framework/startup-lifecycle.md).

## Khi nào nên dùng dịch vụ và các token tích hợp sẵn

Hãy tách logic thành một dịch vụ phía client thay vì state cục bộ trong component hay React context tự phát khi:

- Nhiều trang dùng chung trạng thái, bộ nhớ đệm hoặc kết nối theo dõi (ví dụ trạng thái kết nối thời gian thực, snapshot phân quyền hoặc bộ điều khiển toast toàn cục).
- Logic cần đến `apiClientToken`, `realtimeClientToken` hay dịch vụ của plugin ngay khi khởi động và đòi hỏi dọn dẹp có thứ tự khi hoàn tác khởi động hoặc dọn dẹp sau kiểm thử.
- Cả React component lẫn các hook `ServiceProvider` của plugin khác cùng cần sử dụng chung một module.

Các client token lõi và của mẫu mặc định được tự động đăng ký khi khởi động:

| Service token | Gói nguồn | Đăng ký bởi | Vai trò |
| --- | --- | --- | --- |
| `apiClientToken` | `@nocobase/app-client` | `CoreClientServiceProvider` | Singleton client cho HTTP và Repository; tự động đính kèm header `Accept-Language` |
| `realtimeClientToken` | `@nocobase/app-client` | `CoreClientServiceProvider` | Singleton client thời gian thực WebSocket khởi tạo theo nhu cầu; tự đóng khi `shutdown()` |
| `toasterToken` | `@nocobase/app-client` | `DefaultClientServiceProvider` của mẫu mặc định | Bộ điều khiển toast toàn cục (`show` / `close`) |
| `authenticationClientToken` | `@nocobase/app-plugin-authentication/client` | Plugin xác thực phía client | Singleton trình duyệt cho Better Auth client |
| `authorizationClientToken` | `@nocobase/app-plugin-authorization/client` | Plugin phân quyền phía client | Client quản lý snapshot quyền frontend và vô hiệu hóa theo thời gian thực |

## Viết và đăng ký dịch vụ phía client

### Định nghĩa token và triển khai ServiceProvider

Tạo token định danh đối tượng bất biến bằng `createServiceToken<T>(name)` từ `@nocobase/service-provider` (gọi hai lần với cùng tên sẽ tạo ra hai token khác biệt, do đó luôn xuất và tái sử dụng đúng một token duy nhất).

Trong `ClientApplication`, hàm khởi tạo của provider còn nhận thêm tham số thứ hai tùy chọn `context` (`{ packageName, source, options }`) để đọc cấu hình truyền cho plugin:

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

  public constructor(private readonly api: ApiClient) {}

  public getSnapshot = (): OrderDraftSnapshot => this.snapshot;

  public subscribe = (listener: () => void): (() => void) => {
    this.listeners.add(listener);
    return () => {
      this.listeners.delete(listener);
    };
  };

  public async refreshCount(signal?: AbortSignal): Promise<void> {
    this.update({ ...this.snapshot, syncing: true });
    try {
      const count = await this.api.repository('orders').count({
        filter: { status: 'draft' },
        signal,
      });
      this.update({ count, syncing: false });
    } catch (error) {
      this.update({ ...this.snapshot, syncing: false });
      throw error;
    }
  }

  public dispose(): void {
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

Đăng ký dịch vụ trong `client/service-provider.ts` (hoặc đăng ký thêm provider trong `client/runtime.ts`):

```ts
// client/service-provider.ts
import {
  apiClientToken,
  type ClientApplication,
} from '@nocobase/app-client';
import type { ClientServiceProviderContext } from '@nocobase/app-client/plugins';
import { ServiceProvider } from '@nocobase/service-provider';
import {
  OrderDraftService,
  orderDraftServiceToken,
} from './services/order-draft-service.js';

export class OrdersClientServiceProvider extends ServiceProvider<ClientApplication> {
  public readonly name = 'app/orders-client';

  public constructor(
    app: ClientApplication,
    private readonly context?: ClientServiceProviderContext,
  ) {
    super(app);
  }

  public override register(): void {
    this.app.container.singleton(orderDraftServiceToken, (resolver) => {
      return new OrderDraftService(resolver.resolve(apiClientToken));
    });
  }

  public override shutdown(): void {
    // Luôn dùng resolveIfCreated để shutdown không vô tình khởi tạo một singleton chưa từng được dùng
    this.app.container.resolveIfCreated(orderDraftServiceToken)?.dispose();
  }
}
```

### singleton, instance và các ràng buộc của container

Container phía client thực thi các bất biến nghiêm ngặt:

- **`singleton(token, factory)`**: khởi tạo theo yêu cầu trong lần gọi `resolve(token)` đầu tiên, lưu đệm cả thể hiện đã tạo lẫn lỗi khởi tạo (`state: 'failed'`) và tự phát hiện phụ thuộc vòng (`A -> B -> A`).
- **`instance(token, value)`**: gắn trực tiếp một đối tượng đã khởi tạo sẵn (được mẫu mặc định dùng cho `toasterToken`).
- **Không trùng token hoặc tên provider**: đăng ký cùng một `ServiceToken` hai lần hoặc đăng ký hai provider trùng `name` sẽ ném lỗi khi khởi động.
- **`app.services` chỉ đọc**: ưu tiên truyền `ServiceResolver` (`has`, `resolve`, `resolveIfCreated`) khi phía tiêu thụ chỉ cần đọc dịch vụ.

## Sử dụng dịch vụ trong component và kiểm thử

### Sử dụng useService, useClientApplication và đăng ký theo dõi trạng thái

`@nocobase/app-client` xuất bốn hook làm việc với container:

- `useService(token)`: phân giải token từ `ClientApplication` đang hoạt động; ném lỗi nếu gọi ngoài `AppClientRoot` / `AppClientProviders`.
- `useClientApplication()`: trả về `ClientApplication` hiện hành (`app.config`, `app.runtime`, `app.services`).
- `useApiClient()`: hàm rút gọn phân giải `apiClientToken`.
- `useToaster()`: phân giải `toasterToken`, tự rơi về bản ghi log ra console an toàn khi gọi ngoài ứng dụng hoặc trước khi đăng ký thay vì ném lỗi.

Đăng ký component theo dõi trạng thái thay đổi của dịch vụ bằng `useSyncExternalStore` của React:

```tsx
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

### Hủy yêu cầu và kiểm thử đơn vị với AppClientProviders

- **Hủy yêu cầu khi gỡ component**: nhận tham số tùy chọn `AbortSignal` trên các phương thức bất đồng bộ của dịch vụ và gọi `abort()` trong hàm dọn dẹp của component. Với các biểu mẫu ghi dữ liệu do người dùng gửi, kết hợp lời gọi dịch vụ với `useSubmission` trong [Yêu cầu API](api-requests.md) để bảo đảm khóa lũy đẳng và chống gửi trùng lặp.
- **Gắn cây ứng dụng trong kiểm thử đơn vị**: điểm vào trên trình duyệt kết xuất `<AppClientRoot app={app} />` (sở hữu `<BrowserRouter basename>`). Trong kiểm thử Vitest / Testing Library, hãy tự bọc `<MemoryRouter>` quanh `<AppClientProviders app={app}>` và gọi `await app.shutdown()` trong `afterEach`.

## Cấu hình phía client và cấu hình công khai do máy chủ phát hành

Mã chạy trên trình duyệt truy cập hai không gian tên cấu hình tách biệt nghiêm ngặt qua `app.config`: `app.config.get(path)` đọc giá trị mặc định từ `client/config/index.ts` đã hợp nhất dưới lớp ghi đè `client.*` từ máy chủ, còn `app.config.public.get(path)` đọc các giá trị chỉ đọc được máy chủ công bố tường minh qua danh sách cho phép `public` (trộn lẫn hai kênh sẽ ném lỗi hoặc cảnh báo ở chế độ phát triển).

Để xem cấu trúc thư mục `client/config/`, cách khai báo mục cấu hình client tùy chỉnh, cơ chế bảo vệ hai kênh và mở rộng kiểu `PublicAppConfig`, xem [Client > Cấu hình](configuration.md).

## Vòng đời khởi động và các lớp React Provider

### Thứ tự khởi động năm giai đoạn và thời điểm tắt

Điểm vào trên trình duyệt (`client/index.tsx`) thực thi tuần tự `resolveAppRuntime(appRuntime)` -> `createApp(runtime)` -> `await app.start()` -> `root.render(<AppClientRoot app={app} />)`, đồng thời kết xuất `<AppStartupError>` và dọn dẹp nếu gặp lỗi.

Các provider được đăng ký theo thứ tự cố định: `CoreClientServiceProvider` (đầu tiên) -> `client/service-provider.ts` của ứng dụng -> `serviceProviders` của plugin theo thứ tự khai báo trong `client/plugins.ts`. Quá trình `app.start()` chạy theo đúng trình tự sau:

1. `register()` (đăng ký token đồng bộ)
2. `await boot()` (khởi tạo bất đồng bộ và liên kết giữa các plugin)
3. Đóng băng `renderConfig` (`createRenderConfig(this)`) và chạy `await runtime.validate?.(this)`
4. `await start()` (khởi chạy các trình lắng nghe thời gian chạy, chẳng hạn `CoreClientServiceProvider` đồng bộ ngôn ngữ tài liệu)
5. `await ready()` (hoàn tất công việc sẵn sàng; chuyển trạng thái sang `'started'`, việc đọc `app.renderConfig` trước bước này sẽ ném lỗi)

Bất kỳ lỗi nào đều chuyển ứng dụng sang trạng thái `'failed'` và chạy `shutdown()` theo thứ tự ngược lại qua các provider đã khởi tạo (bỏ qua `'new'` và `'shutdown'`, gộp nhiều lỗi thành `AggregateError`). Lưu ý rằng **đóng tab trình duyệt không gọi `app.shutdown()`**; `shutdown()` chỉ chạy khi hoàn tác khởi động thất bại, dọn dẹp kiểm thử hoặc khi gỡ ứng dụng nhúng.

### Ba lớp React Provider và vị trí đặt QueryClient

`<AppClientProviders>` gắn các provider theo thứ tự cố định từ ngoài vào trong:

1. `<ClientApplicationContext.Provider>` và `<NavigationGuardProvider>`
2. Các provider vòng ngoài cố định của mẫu mặc định (`AppI18nProvider`, `AppSidebarPreferenceProvider`)
3. Các `reactProviders` sắp xếp theo lớp:
   - **Lớp `'root'`**: chỉ dành cho `client/react-providers.ts` của ứng dụng (ví dụ `theme`)
   - **Lớp `'application'`**: chỉ dành cho `client/react-providers.ts` của ứng dụng (lớp mặc định, ví dụ `toaster`)
   - **Lớp `'extension'`**: chỉ dành cho client plugin (ví dụ `authentication` -> `authorization`)
4. **`<RoutesQueryClientProvider>` (trong cùng)** bao quanh `<AppRouter>`

Ba quy tắc cứng chi phối `reactProviders`:

- **Quyền sở hữu lớp nghiêm ngặt**: khai báo `layer: 'extension'` trong mã ứng dụng hoặc `layer: 'root' | 'application'` trong plugin sẽ ném lỗi khi khởi động.
- **Sắp xếp tô-pô trong cùng một lớp**: `before` và `after` bắt buộc dùng ID đầy đủ kèm tên gói (`<packageName>:<name>`), không được tham chiếu provider ở lớp khác và từ chối phụ thuộc vòng.
- **`QueryClient` nằm trong cùng**: do `<RoutesQueryClientProvider>` bọc các route ở bên trong toàn bộ `reactProviders`, nên **các React Provider không thể đọc bộ nhớ đệm TanStack Query của các route**. Hãy chia sẻ trạng thái liên route qua dịch vụ phía client hoặc các component gắn bên trong route.

## Tài liệu liên quan

- Container dependency injection và vòng đời `ServiceProvider` phía server: [Máy chủ › Dịch vụ và container](../server/services-and-container.md)
- Khai báo trang ứng dụng, route lồng nhau và menu điều hướng: [Trang và menu](pages-and-menus.md)
- Máy trạng thái container, định danh token và rào cản pha khởi động: [Container Dependency Injection](../../framework/dependency-injection.md), [Vòng đời khởi động](../../framework/startup-lifecycle.md)
- Bảng tra cứu service token tích hợp sẵn cho client và server: [Service tokens](../../reference/service-tokens.md)
