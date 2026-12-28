---
title: Dịch vụ và container
metaDescription: "Tìm hiểu từng bước về dịch vụ nghiệp vụ phía máy chủ và dependency injection trong NocoBase 3: bốn khái niệm cốt lõi, tạo và gọi dịch vụ đầu tiên trong bốn bước, các token tích hợp thường dùng, các lưu ý với lifecycle hook, cùng policy, giao dịch và tái sử dụng đa điểm vào."
---

Đặt trực tiếp logic nghiệp vụ bên trong các HTTP route sẽ nhanh chóng cản trở việc tái sử dụng ở lệnh CLI của ứng dụng, tác vụ nền và kiểm thử tích hợp. Treo dịch vụ lên biến toàn cục ở cấp module lại không thể truy cập cơ sở dữ liệu, ghi nhật ký (logging) và các phụ thuộc plugin được gắn kết lúc chạy, dễ gây nhiễm chéo trạng thái giữa nhiều ứng dụng hoặc các bài kiểm thử chạy đồng thời, đồng thời thiếu cơ chế giải phóng tài nguyên theo đúng thứ tự khi tắt ứng dụng.

Với các hàm tiện ích thuần túy hoặc phép tính không lưu trạng thái (như định dạng dữ liệu hay kiểm tra hợp lệ thuần túy), bạn chỉ cần dùng `export` TypeScript thông thường mà **không cần** đưa vào container. Khi một năng lực nghiệp vụ phụ thuộc vào dịch vụ của framework hoặc plugin, cần tái sử dụng giữa route, lệnh CLI và tác vụ nền, hoặc cần khởi tạo và dọn dẹp theo vòng đời khởi động và tắt ứng dụng, hãy đóng gói nó thành một dịch vụ nghiệp vụ do `@nocobase/service-provider` quản lý. Framework sử dụng các đối tượng `ServiceToken` tường minh và không dùng decorator; mỗi `Application` duy trì một `ServiceContainer` lazy-singleton độc lập và không có phạm vi yêu cầu (request scope) ngầm định.

> [!TIP]
> Trang này tập trung vào thực hành phát triển ứng dụng phía máy chủ. Để tìm hiểu sâu về máy trạng thái bốn bước của container, lỗi tách danh tính token giữa các package, các rào chắn pha khởi động đầy đủ và thứ tự khởi chạy của ba runtime, hãy xem [Container dependency injection](../../framework/dependency-injection.md) và [Vòng đời khởi động](../../framework/startup-lifecycle.md).

## Bốn khái niệm cốt lõi

Trước khi viết code, hãy nắm rõ vai trò của từng khái niệm trong bốn thành phần sau:

| Khái niệm | Vai trò | Mẫu sử dụng tiêu biểu |
| --- | --- | --- |
| **Service** | Lớp TypeScript thuần đóng gói logic nghiệp vụ cụ thể | `class OrderService { ... }` |
| **ServiceToken** | Khóa tra cứu có kiểu chặt chẽ cho một dịch vụ, giữ nguyên toàn bộ kiểu dữ liệu khi đăng ký hoặc phân giải | `createServiceToken<OrderService>('app/order-service')` |
| **ServiceContainer** | Bộ đăng ký singleton ở phạm vi ứng dụng, quản lý thực thể và phân giải phụ thuộc | `container.singleton(...)` / `container.resolve(...)` |
| **ServiceProvider** | Đăng ký dịch vụ vào container và gắn vào các pha vòng đời khởi động, tắt ứng dụng | `class OrdersProvider extends ServiceProvider<Application>` |

Toàn bộ luồng từ đầu đến cuối chỉ gồm bốn bước: **định nghĩa Service và Token -> đăng ký trong `register()` của Provider -> thêm Provider vào `server/providers/index.ts` -> gọi `resolve(token)` trong route, lệnh CLI hoặc tác vụ nền**.

## Bắt đầu nhanh: tạo và gọi dịch vụ đầu tiên

Ví dụ tối giản dưới đây kết nối hoàn chỉnh một dịch vụ nghiệp vụ trước, chưa bổ sung phân quyền, giao dịch (transaction) hay chú thích OpenAPI.

### Bước 1: Viết lớp dịch vụ và token

Tạo `server/services/order-service.ts`, nhận các phụ thuộc sống lâu (như `DatabaseManager`) qua hàm khởi tạo và export `ServiceToken` tương ứng trong cùng module:

```ts
import type { DatabaseManager } from '@nocobase/db';
import { createServiceToken } from '@nocobase/service-provider';

export class OrderService {
  constructor(private readonly db: DatabaseManager) {}

  async getOrderSummary(orderId: string) {
    return this.db.repository('orders').findOne({
      filter: { id: orderId },
      select: (s) => s.fields('id', 'orderNo', 'status', 'amount'),
    });
  }
}

export const orderServiceToken =
  createServiceToken<OrderService>('app/order-service');
```

### Bước 2: Đăng ký dịch vụ trong ServiceProvider

Tạo `server/providers/orders.ts` và đăng ký `OrderService` dưới dạng lazy singleton bên trong phương thức đồng bộ `register()` (tham số `resolver` của hàm factory là một góc nhìn chỉ đọc dùng để phân giải các token khác của framework hoặc nghiệp vụ):

```ts
import type { Application } from '@nocobase/app-server/application';
import { databaseManagerToken } from '@nocobase/db';
import { ServiceProvider } from '@nocobase/service-provider';
import { OrderService, orderServiceToken } from '../services/order-service.js';

export default class OrdersProvider extends ServiceProvider<Application> {
  readonly name = 'app/orders';

  override register(): void {
    this.app.container.singleton(
      orderServiceToken,
      (resolver) => new OrderService(resolver.resolve(databaseManagerToken)),
    );
  }
}
```

Thuộc tính `name` của mỗi provider phải là duy nhất trong phạm vi ứng dụng; tên trùng lặp sẽ ném lỗi ngay lúc đăng ký. Khi các dịch vụ phụ thuộc lẫn nhau, bạn chỉ cần gọi `resolver.resolve(otherServiceToken)` bên trong factory. Với kiểm thử đơn vị thuần túy, hãy bỏ qua container và khởi tạo trực tiếp bằng `new OrderService(fakeDb)` (xem [Kiểm thử](../testing.md)).

### Bước 3: Thêm provider vào danh sách provider của ứng dụng

Nối `OrdersProvider` vào `server/providers/index.ts` trong khi vẫn giữ nguyên các provider tích hợp sẵn của mẫu mặc định:

```ts
import TestDataProvider from '../test-data/provider.js';
import ConversationSharingProvider from './conversation-sharing.js';
import OrdersProvider from './orders.js';
import SubmissionProvider from './submission.js';
import type { ApplicationServiceProviderConstructor } from '@nocobase/app-server/application';

const serviceProviders: readonly ApplicationServiceProviderConstructor[] = [
  SubmissionProvider,
  ConversationSharingProvider,
  TestDataProvider,
  OrdersProvider,
];

export default serviceProviders;
```

Trong quá trình khởi động, các provider do plugin đăng ký luôn chạy trước mảng `serviceProviders` của ứng dụng, nhờ đó provider của ứng dụng có thể phân giải an toàn các token do plugin chính thức export.

### Bước 4: Phân giải và gắn vào HTTP route

Tạo `server/routes/orders.ts` và phân giải dịch vụ thông qua `app.container.resolve(orderServiceToken)` (để biết cách bổ sung xác thực, phân quyền, kiểm tra dữ liệu đầu vào và khai báo OpenAPI cho route production, xem [Định tuyến](routes.md) và [Phân quyền](authorization.md)):

```ts
import type { Application } from '@nocobase/app-server/application';
import { defineApiRoutes } from '@nocobase/app-server/router';
import { Hono } from 'hono';
import { orderServiceToken } from '../services/order-service.js';

export const orderRoutes = defineApiRoutes<Application>((app) => {
  const orders = app.container.resolve(orderServiceToken);
  const router = new Hono();

  router.get('/orders/:id/summary', async (c) => {
    const summary = await orders.getOrderSummary(c.req.param('id'));
    return c.json({ data: summary });
  });

  return router;
});
```

Sau đó nối `orderRoutes` vào mảng export trong `server/routes/index.ts` để kích hoạt (truy cập qua `/api/orders/:id/summary`):

```ts
import { orderRoutes } from './orders.js';

const routes: readonly AppRouteContribution<Application>[] = [
  manifest,
  orderRoutes,
];

export default routes;
```

## Các service token tích hợp phổ biến và lưu ý vòng đời

### Các token phía máy chủ thường được tiêm vào

Bên trong factory hoặc lifecycle hook của `ServiceProvider`, hãy import các token tích hợp thường dùng sau đây từ đường dẫn con chuyên biệt của chúng (để tra cứu danh sách đầy đủ, xem [Danh mục Service token](../../reference/service-tokens.md)):

| Token | Đường dẫn import khuyến nghị | Mục đích |
| --- | --- | --- |
| `databaseManagerToken` | `@nocobase/db` | Kết nối cơ sở dữ liệu, Repository và quản lý giao dịch |
| `loggingToken` | `@nocobase/app-server/logging` | Logger có cấu trúc theo từng module (`getLogger('orders')`) |
| `cachingToken` | `@nocobase/app-server/caching` | Bộ nhớ đệm ứng dụng (Cache), bộ đếm (Counter) và Bloom filter |
| `driveManagerToken` | `@nocobase/app-server/drive` | Các driver lưu trữ tệp cục bộ, S3, OSS và nhiều loại khác |
| `jobExecutorServiceToken` | `@nocobase/app-server/jobs` | Đăng ký và lập lịch các tác vụ nền bất đồng bộ và tác vụ định kỳ |
| `authenticationToken` | `@nocobase/app-plugin-authentication/server` | Thực thể xác thực và các middleware bảo vệ route (`required()` / `optional()`) |
| `authorizationToken` | `@nocobase/app-plugin-authorization/server` | Middleware bảo vệ phân quyền phía máy chủ và đánh giá chính sách dữ liệu |

### Lựa chọn lifecycle hook và tránh các lỗi thường gặp

Ngoài `register()`, `ServiceProvider` thực thi các rào chắn pha theo đúng thứ tự: `boot()` -> *(gắn HTTP route)* -> `start()` -> `ready()`, và chạy `shutdown()` theo **thứ tự đăng ký đảo ngược** khi ứng dụng dừng hoặc gặp lỗi trong lúc khởi động (để xem trình tự đầy đủ và các bất biến của container, hãy tham khảo [Vòng đời khởi động](../../framework/startup-lifecycle.md) và [Container dependency injection](../../framework/dependency-injection.md)). Hãy tránh bốn lỗi phổ biến sau khi phát triển ứng dụng:

- **`register()` hoàn toàn đồng bộ; cấm I/O và đọc sớm cấu hình có thể ghi**: Chỉ đăng ký các liên kết `singleton()` / `instance()` tại đây. Đặt phần khởi tạo phụ thuộc vào cơ sở dữ liệu, cấu hình đầy đủ hoặc đăng ký sự kiện trong `boot()`, còn các thành phần chạy chủ động như consumer hàng đợi hay bộ lập lịch đặt trong `start()`.
- **Không gọi các thành phần chỉ sẵn sàng ở `start()` ở cấp cao nhất của route factory**: Vì `defineApiRoutes` chạy sau `boot()` và trước `start()`, route factory có thể phân giải dịch vụ nghiệp vụ ở cấp cao nhất, nhưng các năng lực chỉ được khởi chạy trong `start()` phải được gọi vào thời điểm xử lý yêu cầu.
- **Tra cứu dựa trên danh tính đối tượng token, và singleton tuyệt đối không lưu trạng thái theo yêu cầu**: Luôn import cùng một đối tượng token từ một module duy nhất (không bao giờ gọi `createServiceToken('same-name')` hai lần). Các singleton được dùng chung giữa mọi yêu cầu đồng thời, nên người dùng hiện tại, giao dịch `tx` và `RepositoryPolicy` phải được truyền qua tham số phương thức.
- **`shutdown()` phải lũy đẳng và dùng `resolveIfCreated()` để giải phóng tài nguyên tự quản lý**: Nếu khởi động lỗi giữa chừng, hệ thống vẫn gọi `shutdown()` theo thứ tự ngược lại cho mọi provider đã chạy qua. Không bao giờ gọi `resolve()` trong `shutdown()` (sẽ kích hoạt khởi tạo trễ), và không đóng các dịch vụ dùng chung mượn từ framework:

```ts
override async boot(): Promise<void> {
  // Đặt phần khởi tạo phụ thuộc vào cơ sở dữ liệu hoặc kho cấu hình đã gắn trong boot()
}

override async shutdown(): Promise<void> {
  const service = this.app.container.resolveIfCreated(orderServiceToken);
  if (!service) return;
  await service.close();
}
```

## Mẫu thiết kế cho production và tái sử dụng đa điểm vào

### Ranh giới trách nhiệm giữa dịch vụ và điểm vào

Hãy giữ **các quy tắc nghiệp vụ có thể tái sử dụng** ở tầng dịch vụ và **chi tiết giao vận, giao thức** ở tầng điểm vào (entrypoint):

| Tầng | Đảm nhiệm | Không đảm nhiệm |
| --- | --- | --- |
| **Điểm vào (route / CLI / tác vụ nền)** | Xác thực, phân tích tham số yêu cầu hoặc tùy chọn dòng lệnh, đánh giá chính sách phân quyền, ánh xạ mã trạng thái HTTP hoặc đầu ra CLI | Kiểm tra nghiệp vụ liên bảng, điều phối giao dịch, tự lắp ghép thao tác ghi cơ sở dữ liệu trực tiếp |
| **Dịch vụ nghiệp vụ** | Đọc và ghi dữ liệu, kiểm tra trạng thái nghiệp vụ, quản lý giao dịch và `afterCommit`, ném lỗi nghiệp vụ mang ngữ nghĩa rõ ràng | Phụ thuộc vào `Context` của Hono, lưu đệm trạng thái theo yêu cầu, khởi tạo đối tượng HTTP `Response` |

### Truyền chính sách phân quyền, giao dịch và lỗi nghiệp vụ

Truyền **ngữ cảnh theo từng lượt gọi** (như `actorId` của người thực hiện và `policy` tùy chọn) qua tham số phương thức, áp dụng `withPolicy()` bên trong giao dịch, và ném ngoại lệ nghiệp vụ tách biệt khỏi HTTP:

```ts
import type { DatabaseManager, RepositoryPolicy } from '@nocobase/db';

export class OrderServiceError extends Error {
  constructor(
    readonly code: 'ORDER_NOT_FOUND' | 'ORDER_ALREADY_CONFIRMED',
    message: string,
  ) {
    super(message);
    this.name = 'OrderServiceError';
  }
}

export class OrderService {
  constructor(private readonly db: DatabaseManager) {}

  async confirmOrder(
    orderId: string,
    actorId: string,
    policy?: RepositoryPolicy,
  ) {
    return this.db.transaction(async (tx) => {
      const repo = tx.repository('orders');
      const orders = policy ? repo.withPolicy(policy) : repo;
      const order = await orders.findOne({ filter: { id: orderId } });
      if (!order) {
        throw new OrderServiceError('ORDER_NOT_FOUND', 'Không tìm thấy đơn hàng.');
      }
      if (order.status !== 'draft') {
        throw new OrderServiceError(
          'ORDER_ALREADY_CONFIRMED',
          'Chỉ có thể xác nhận đơn hàng ở trạng thái nháp.',
        );
      }
      return orders.updateOne({
        filter: { id: orderId },
        values: { status: 'confirmed', confirmedBy: actorId },
      });
    });
  }
}
```

Trong HTTP route, hãy phân giải `authenticationToken` (`auth`) và `authorizationToken` (`authz`), tính toán `policy` của yêu cầu hiện tại để truyền vào dịch vụ, rồi ánh xạ lỗi nghiệp vụ nhất quán sang `ApiError` được export từ `@nocobase/app-server/router` (về giao dịch và hook sau khi commit, xem [Giao dịch](../database/transactions.md) và [Sự kiện thay đổi dữ liệu](../database/events.md)):

```ts
// Phân giải auth / authz từ container qua authenticationToken / authorizationToken
// Import ApiError từ @nocobase/app-server/router
router.post('/orders/:id/confirm', auth.required(), authz.guard(ORDERS_CONFIRM), async (c) => {
  const { user } = c.get('auth')!;
  const policy = await c.var.authz.policy(ORDERS_CONFIRM);

  try {
    const result = await orders.confirmOrder(c.req.param('id'), user.id, policy);
    return c.json({ data: result });
  } catch (error) {
    if (error instanceof OrderServiceError) {
      throw new ApiError({
        status: error.code === 'ORDER_NOT_FOUND' ? 'NOT_FOUND' : 'FAILED_PRECONDITION',
        reason: error.code,
        domain: 'orders',
        message: error.message,
      });
    }
    throw error;
  }
});
```

### Tái sử dụng dịch vụ trong lệnh CLI và tác vụ nền

- **Lệnh CLI của ứng dụng** (xem [Viết lệnh CLI cho ứng dụng](../cli/app-commands.md)): Khởi tạo ứng dụng theo nhu cầu bằng `this.withApp(async ({ app }) => ...)` để hệ thống tự động dọn dẹp khi callback kết thúc hoặc ném lỗi. Gọi `app.registerProviders()` khi chỉ cần các dịch vụ nhẹ hoặc cấu hình tĩnh, hoặc gọi `await app.start()` khi cần truy cập cơ sở dữ liệu và toàn bộ dịch vụ runtime:

```ts
await this.withApp(async ({ app }) => {
  await app.start();
  const orders = app.container.resolve(orderServiceToken);
  // Lệnh bảo trì cấp hệ thống có thể bỏ qua policy; hãy chủ động tạo và truyền RepositoryPolicy khi thực thi theo quyền của một người dùng cụ thể
  await orders.confirmOrder(orderId, 'cli-operator');
});
```

- **Tác vụ nền** (xem [Tác vụ nền](jobs.md)): Tác vụ nền không có ngữ cảnh yêu cầu HTTP. Thông thường bạn phân giải `jobExecutorServiceToken` trong `boot()` của provider để đăng ký handler tác vụ và khởi chạy executor trong `start()`. Khi tác vụ phải thực thi theo quyền của một người dùng cụ thể, hãy gọi tường minh `authz.for(identity)` và truyền `subjects` (xem [Phân quyền](authorization.md)).

## Tài liệu liên quan

- Máy trạng thái tầng thấp của container, danh tính token và đối tượng thay thế trong kiểm thử: [Container dependency injection](../../framework/dependency-injection.md)
- Rào chắn pha của `ServiceProvider` và thứ tự khởi động/tắt của ba runtime: [Vòng đời khởi động](../../framework/startup-lifecycle.md)
- Danh mục đầy đủ các token của framework và plugin chính thức: [Danh mục Service token](../../reference/service-tokens.md)
- Đăng ký dịch vụ phía trình duyệt và theo dõi trạng thái: [Dịch vụ và container phía client](../client/services-and-container.md)
- Định nghĩa HTTP route, kiểm tra dữ liệu đầu vào và guard phân quyền: [Định tuyến](routes.md), [Phân quyền](authorization.md)
