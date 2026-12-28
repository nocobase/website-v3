---
title: Máy trạng thái
metaDescription: "Từng bước xây dựng máy trạng thái phía server theo hướng code-first trong NocoBase 3 với @nocobase/lifecycle và điều phối đa quy trình bản Pro: dựng máy trạng thái tối giản trong ba bước, bổ sung hiệu ứng bất đồng bộ và bộ kích hoạt theo thời gian, quản lý phiên bản và ảnh chụp tham số, xử lý can thiệp quản trị và viết kiểm thử đơn vị với đồng hồ ảo."
---

Khi một bản ghi nghiệp vụ kéo dài qua nhiều yêu cầu và tiến triển dựa trên thao tác của con người, callback từ bên ngoài và điều kiện hết thời gian chờ (chẳng hạn thanh toán và xử lý đơn hàng, thanh toán chi phí hoặc phiếu hỗ trợ), hãy sử dụng công cụ máy trạng thái code-first `@nocobase/lifecycle` của NocoBase 3. Trong lúc chờ đợi, chỉ cần lưu cột trạng thái trên bảng nghiệp vụ mà không cần tác vụ nền thường trực.

> [!TIP]
> Với quy trình phê duyệt theo biểu mẫu trực quan hỗ trợ ký nháy và thêm người duyệt dành cho quản trị viên nghiệp vụ, hãy dùng plugin phê duyệt (`@nocobase/app-plugin-approvals`, xem [Tổng quan](../../../manual/foundation/approvals/overview.md)). Để xem sơ đồ luồng và các bản ghi đang vận hành trên giao diện quản trị, hãy xem [Vòng đời bản ghi](../../../manual/foundation/lifecycles.md).

`@nocobase/lifecycle` không cung cấp sẵn `ServiceToken` lõi nào; ứng dụng và plugin tự lắp ráp theo nhu cầu thông qua bốn điểm vào:

- `@nocobase/lifecycle`: khai báo máy trạng thái, runtime, bộ điều hợp lưu trữ `@nocobase/db`, ánh xạ lỗi chuẩn và kho tham số;
- `@nocobase/lifecycle/jobs`: `createLifecycleJobs`, tích hợp hiệu ứng bất đồng bộ và quét định kỳ với [Tác vụ nền](jobs.md);
- `@nocobase/lifecycle/react`: `createLifecycleClient`, `useLifecycle` và `createLifecycleHook`;
- `@nocobase/lifecycle/testing`: `createLifecycleTestKit`, `MemoryLifecycleStore` và `InProcessDispatcher`.

Khi phát triển plugin, hãy luôn khai báo `@nocobase/lifecycle` trong `peerDependencies` để tránh nạp nhiều bản sao lớp giữa các gói, ngăn việc kiểm tra `instanceof LifecycleError` hay `instanceof EffectFailure` bị sai lệch.

## Bắt đầu nhanh: xây dựng máy trạng thái đầu tiên trong ba bước

Hãy bắt đầu bằng một luồng đơn hàng đồng bộ tối giản để hoàn thiện toàn bộ chu trình: **khai báo máy trạng thái → nối cơ sở dữ liệu và runtime → tạo bản ghi và chuyển trạng thái trong endpoint**.

### Bước 1: Khai báo máy trạng thái tối giản (`defineLifecycle`)

Dùng `defineLifecycle()` để khai báo collection nghiệp vụ, mảng trạng thái và các quy tắc chuyển trạng thái. Framework chạy kiểm tra đồ thị tĩnh ngay khi nạp định nghĩa (mọi trạng thái đều phải đi tới được từ `initial`, trạng thái `final: true` không được có cạnh đi ra, trạng thái không phải kết thúc phải có ít nhất một cạnh đi ra, và các định danh phải khớp `/^[A-Za-z][A-Za-z0-9_.:-]*$/`):

```ts
// server/lifecycles/order.ts
import {
  defineLifecycle,
  type LifecycleRecord,
  type LifecycleTypes,
} from '@nocobase/lifecycle';

export interface OrderRecord extends LifecycleRecord {
  id: string;
  status: 'pending' | 'paid' | 'shipped' | 'cancelled';
  statusChangedAt: string;
  lifecycleVersion: number;
  amountCents: number;
  cancelReason?: string;
  cancelledBy?: string;
}

export interface OrderLifecycleTypes extends LifecycleTypes {
  state: OrderRecord['status'];
  record: OrderRecord;
}

export const orderLifecycleV1 = defineLifecycle<OrderLifecycleTypes>({
  name: 'order_v1',
  key: 'order',
  version: 1,
  collection: 'orders',
  initial: 'pending',
  stateField: 'status',
  changedAtField: 'statusChangedAt',
  versionField: 'lifecycleVersion',
  states: [
    { name: 'pending', title: 'Chờ thanh toán' },
    { name: 'paid', title: 'Đã thanh toán' },
    { name: 'shipped', title: 'Đã giao hàng', final: true },
    { name: 'cancelled', title: 'Đã hủy', final: true },
  ],
  transitions: {
    pay: {
      from: 'pending',
      to: 'paid',
      guard: ({ record }) =>
        record.amountCents > 0
          ? true
          : {
              code: 'ZERO_AMOUNT',
              message: 'Số tiền đơn hàng phải lớn hơn 0',
              kind: 'precondition',
            },
    },
    ship: { from: 'paid', to: 'shipped' },
    cancel: {
      from: ['pending', 'paid'],
      to: 'cancelled',
      accept: ['cancelReason'], // Tên các trường được phép sao chép trực tiếp từ input sang bản ghi
      validate: (input) =>
        typeof input.cancelReason === 'string' && input.cancelReason.length > 200
          ? [{ field: 'cancelReason', message: 'Lý do hủy không được vượt quá 200 ký tự' }]
          : null,
      set: ({ actor }) => ({ cancelledBy: actor.id }), // Các trường do server tính toán được ghi nguyên tử
    },
  },
});
```

- **Vai trò của `accept`, `validate` và `set`**: `accept` chỉ liệt kê tên chuỗi của các trường được phép sao chép trực tiếp từ `input`; việc kiểm tra đầu vào thuộc về `validate(input)`; các trường dẫn xuất từ phía server thuộc về `set()` (nếu một tên trường xuất hiện ở cả hai nơi, `set` sẽ ghi đè `accept`). Không mục nào trong ba mục này — cũng như giá trị khởi tạo truyền vào `create` — được phép sửa các trường thuộc quyền quản lý của lifecycle (`stateField`, `changedAtField`, `versionField`, `definitionField`, `dueAtField`, v.v.).
- Để xuất sơ đồ luồng, hãy gọi `toMermaid(describeLifecycle(orderLifecycleV1))`.

### Bước 2: Kết nối cơ sở dữ liệu và đăng ký runtime

`@nocobase/lifecycle` không đi kèm tệp migration cơ sở dữ liệu. Ứng dụng của bạn cần thêm các cột `stateField`, `changedAtField` và `versionField` (cùng `definitionField` và `dueAtField` nếu cần) vào bảng nghiệp vụ trong migration, đồng thời tạo các bảng phụ trợ:

- Hai bảng cốt lõi xuất trong `LIFECYCLE_COLLECTIONS`: `lifecycleTransitions` (lịch sử chuyển trạng thái) và `lifecycleEffectRuns` (các lượt chạy hiệu ứng bất đồng bộ);
- Khi dùng `runtime.create(..., { requestId })` để tạo bản ghi lũy đẳng, hãy tạo thêm `lifecycleCreationRequests` (có thể tùy chỉnh qua `new LifecycleRuntime({ creationRequestsCollection })`).

Lắp ráp `LifecycleRuntime` trong một `ServiceProvider` và đăng ký vào container:

```ts
// server/providers/order-lifecycle.ts
import type { Application } from '@nocobase/app-server/application';
import { databaseManagerToken } from '@nocobase/db';
import {
  LifecycleRuntime,
  createRepositoryLifecycleStore,
} from '@nocobase/lifecycle';
import { ServiceProvider, createServiceToken } from '@nocobase/service-provider';
import { orderLifecycleV1 } from '../lifecycles/order.js';

export const orderLifecycleRuntimeToken = createServiceToken<LifecycleRuntime>(
  'app/order-lifecycle-runtime',
);

export default class OrderLifecycleProvider extends ServiceProvider<Application> {
  readonly name = 'app/order-lifecycle';

  override boot(): void {
    const database = this.app.container.resolve(databaseManagerToken);
    const store = createRepositoryLifecycleStore(database);
    const runtime = new LifecycleRuntime({ store });

    runtime.register(orderLifecycleV1);
    this.app.container.instance(orderLifecycleRuntimeToken, runtime);
  }
}
```

- **Lưu ý deadlock trên SQLite**: nếu guard hoặc hook giao dịch có truy vấn cơ sở dữ liệu thông qua `services`, hãy luôn truyền một hàm factory `services: (txHandle) => ({ ... })` khi đăng ký để các truy vấn tái sử dụng kết nối giao dịch đang hoạt động. Truy cập lại qua kết nối `database` bên ngoài khi đang ở trong giao dịch SQLite sẽ gây deadlock.

### Bước 3: Tạo bản ghi và thực hiện chuyển trạng thái trong endpoint

Gọi `runtime.create()` và `runtime.fire()` trong các route hoặc dịch vụ nghiệp vụ, đồng thời kết hợp `lifecycleErrorFields(error)` để chuyển đổi các lỗi từ chối nghiệp vụ sang phản hồi `ApiError` chuẩn (xem [Routes](routes.md)):

```ts
import { ApiError } from '@nocobase/app-server/router';
import {
  LifecycleError,
  lifecycleErrorFields,
  type LifecycleRuntime,
} from '@nocobase/lifecycle';

export async function createAndPayOrder(
  runtime: LifecycleRuntime,
  userId: string,
  createKey: string,
  payKey: string,
) {
  try {
    // 1. Tạo bản ghi ở trạng thái ban đầu (truyền requestId để tạo lũy đẳng)
    const { record } = await runtime.create(
      'order_v1',
      { amountCents: 19_900 },
      { actor: { id: userId }, requestId: createKey },
    );

    // 2. Chuyển trạng thái (manual: true từ chối các chuyển đổi chỉ dành cho hệ thống có manual: false)
    const moved = await runtime.fire('order_v1', record.id, 'pay', {
      actor: { id: userId },
      manual: true,
      requestId: payKey,
    });
    return moved.record;
  } catch (error) {
    if (error instanceof LifecycleError) {
      // Lỗi phía server (như định nghĩa không hợp lệ hoặc ghi set không được phép) trả về undefined; ném lại để trả 500
      const fields = lifecycleErrorFields(error);
      if (fields) {
        throw new ApiError({ ...fields, domain: 'orders' });
      }
    }
    throw error;
  }
}
```

- **Ánh xạ mã lỗi**: `GUARD_REJECTED` mặc định ánh xạ sang `PERMISSION_DENIED` (`403`); khi mọi điều kiện chặn đều có `kind: 'precondition'`, nó ánh xạ sang `FAILED_PRECONDITION` (`400`).
- **Quy tắc `requestId` lũy đẳng**: giá trị không được bắt đầu bằng `'$'` (dành riêng cho các khóa phiên bản nội bộ). Phát lại cùng `requestId` với payload khác nhau sẽ ném `REQUEST_REUSED` (`400`) trong `create()` / `fire()`, và `CONFLICT` (`409`) trong `management.manage()`.

## Bổ sung các năng lực cốt lõi theo nhu cầu

### Rẽ nhánh nhiều đích, guard cắt ngang và hook trong giao dịch

- **Rẽ nhánh nhiều đích và chuyển đổi hệ thống**: khi `to` là mảng các trạng thái đích (ví dụ `to: ['paid', 'cancelled']`), hãy cung cấp `route({ record, input })` để chọn đích động. Các chuyển đổi chỉ do mã server hoặc callback hiệu ứng kích hoạt có thể đặt `manual: false` để chặn gọi thủ công trực tiếp. Các plugin khác có thể gắn thêm guard cắt ngang lúc chạy qua `runtime.addGuard(lifecycle, transitions, guard)`.
- **Thứ tự chạy hook trong giao dịch**: dùng hook trạng thái hoặc hook chuyển đổi khi cần ghi các bảng liên quan trong cùng giao dịch (lỗi ném ra từ bất kỳ hook nào sẽ rollback toàn bộ bước chuyển trạng thái; tuyệt đối không gọi yêu cầu mạng bên ngoài trong hook giao dịch):
  1. `onLeaveState` (hook riêng của trạng thái trước, sau đó là hook cấp lifecycle);
  2. `onEnterState` (hook riêng của trạng thái trước, sau đó là hook cấp lifecycle; có thể đăng ký `afterEntry()`);
  3. `onTransition` (hook trên chuyển đổi hiện tại);
  4. Lưu các bản ghi lượt chạy hiệu ứng bất đồng bộ khai báo trong `onEnter` của trạng thái đích;
  5. Thực thi các callback `afterEntry()` đã đăng ký ở bước 2.

### Hiệu ứng bất đồng bộ, bộ kích hoạt theo thời gian và lập lịch nền

Với cổng thanh toán bên ngoài hoặc gửi email, hãy khai báo hiệu ứng bất đồng bộ bằng `defineEffect()` và gắn qua `onEnter` ở cấp cao nhất (hoặc `effects` ở cấp chuyển đổi) trong `defineLifecycle`. Khai báo tự động chuyển trạng thái khi hết hạn thông qua **bảng ánh xạ đối tượng** `triggers` ở cấp cao nhất:

```ts
// server/lifecycles/order-payment.ts
import {
  EffectFailure,
  defineEffect,
  defineLifecycle,
  type LifecycleRecord,
  type LifecycleTypes,
} from '@nocobase/lifecycle';

export interface OrderPaymentRecord extends LifecycleRecord {
  id: string;
  status: 'pending' | 'paying' | 'paid' | 'shipped' | 'cancelled';
  statusChangedAt: string;
  lifecycleVersion: number;
  amountCents: number;
  paidAmountCents?: number;
}

export interface OrderPaymentTypes extends LifecycleTypes {
  state: OrderPaymentRecord['status'];
  record: OrderPaymentRecord;
  services: {
    paymentGateway: {
      createCharge(orderId: string, amountCents: number): Promise<{ chargeId: string }>;
    };
  };
  parameters: { paymentTimeoutMinutes: number };
}

export const createPaymentCharge = defineEffect<OrderPaymentTypes>({
  name: 'createPaymentCharge',
  timeoutMs: 30_000, // Thời gian chờ mỗi lần thử; leaseMs khóa đồng thời cấu hình trong LifecycleRuntimeOptions (mặc định 5 phút)
  retry: { attempts: 3, backoffMs: 2_000, factor: 2 },
  onSuccess: 'confirmPayment',
  onFailure: 'cancel',
  async run({ record, services }) {
    if (record.amountCents > 50_000_000) {
      // EffectFailure mặc định retry: false, dừng thử lại ngay và chuyển sang onFailure
      throw new EffectFailure('AMOUNT_LIMIT_EXCEEDED', 'Vượt quá hạn mức thanh toán một lần');
    }
    const charge = await services.paymentGateway.createCharge(
      record.id,
      record.amountCents,
    );
    return { paidAmountCents: record.amountCents, chargeId: charge.chargeId };
  },
});

export const orderPaymentV1 = defineLifecycle<OrderPaymentTypes>({
  name: 'order_payment_v1',
  key: 'order_payment',
  version: 1,
  collection: 'orders',
  initial: 'pending',
  stateField: 'status',
  changedAtField: 'statusChangedAt',
  versionField: 'lifecycleVersion',
  parameters: { paymentTimeoutMinutes: 30 },
  states: [
    { name: 'pending', title: 'Chờ thanh toán' },
    { name: 'paying', title: 'Đang thanh toán' },
    { name: 'paid', title: 'Đã thanh toán' },
    { name: 'shipped', title: 'Đã giao hàng', final: true },
    { name: 'cancelled', title: 'Đã hủy', final: true },
  ],
  onEnter: {
    paying: [createPaymentCharge],
  },
  transitions: {
    startPayment: { from: 'pending', to: 'paying' },
    confirmPayment: {
      from: 'paying',
      to: ['paid', 'cancelled'],
      manual: false,
      route: ({ record, input }) =>
        Number(input.paidAmountCents) >= record.amountCents ? 'paid' : 'cancelled',
      set: ({ input }) => ({ paidAmountCents: Number(input.paidAmountCents) }),
    },
    ship: { from: 'paid', to: 'shipped' },
    cancel: { from: ['pending', 'paying'], to: 'cancelled' },
  },
  triggers: {
    expireUnpaidOrder: {
      when: 'pending',
      after: (parameters) => parameters.paymentTimeoutMinutes * 60_000,
      transition: 'cancel',
    },
  },
});
```

Nối phần điều phối hiệu ứng bất đồng bộ và vòng quét định kỳ 60 giây (thu hồi lease `reclaim` → kích hoạt theo thời gian `runTriggers` → dọn dẹp `onSweep`) vào [Tác vụ nền](jobs.md) bằng `createLifecycleJobs` từ `@nocobase/lifecycle/jobs` trong một `ServiceProvider`:

```ts
// server/providers/order-payment-lifecycle.ts
import type { Application } from '@nocobase/app-server/application';
import { jobExecutorServiceToken } from '@nocobase/app-server/jobs';
import { databaseManagerToken } from '@nocobase/db';
import {
  LifecycleRuntime,
  createRepositoryLifecycleStore,
} from '@nocobase/lifecycle';
import {
  createLifecycleJobs,
  type LifecycleJobs,
} from '@nocobase/lifecycle/jobs';
import { ServiceProvider } from '@nocobase/service-provider';
import { orderPaymentV1 } from '../lifecycles/order-payment.js';

export default class OrderPaymentLifecycleProvider extends ServiceProvider<Application> {
  readonly name = 'app/order-payment-lifecycle';
  private runtime?: LifecycleRuntime;
  private lifecycleJobs?: LifecycleJobs;

  override boot(): void {
    const database = this.app.container.resolve(databaseManagerToken);
    const jobsService = this.app.container.resolve(jobExecutorServiceToken);
    const store = createRepositoryLifecycleStore(database);

    this.lifecycleJobs = createLifecycleJobs({
      jobs: jobsService.getJobExecutor('@my-app/orders-lifecycle'),
      schedule: jobsService.getScheduleExecutor('@my-app/orders-lifecycle'),
      jobName: 'orders/lifecycle-effect',
      sweepEveryMs: 60_000,
      onSweep: async () => {
        const cutoff = new Date(Date.now() - 30 * 86_400_000);
        await this.runtime?.prune({ olderThan: cutoff });
      },
    });

    this.runtime = new LifecycleRuntime({
      store,
      dispatcher: this.lifecycleJobs,
    });
    this.runtime.register(orderPaymentV1, {
      services: (txHandle) => ({
        paymentGateway: createPaymentGateway(txHandle),
      }),
    });
  }

  override async start(): Promise<void> {
    if (this.runtime && this.lifecycleJobs) {
      await this.lifecycleJobs.start(this.runtime);
    }
  }

  override async shutdown(): Promise<void> {
    await this.lifecycleJobs?.shutdown();
  }
}
```

- **`Error` thông thường so với `EffectFailure`**: ngoại lệ thông thường được thử lại có giãn cách (backoff) theo cấu hình `retry`; `EffectFailure` mặc định `retry: false`, dừng thử lại ngay và kích hoạt `onFailure` (truyền tường minh `{ retry: true }` khi vẫn muốn thử lại).
- **Bù trừ tiếp nối đang chờ (pending continuation)**: nếu việc kích hoạt `onSuccess` hoặc `onFailure` sau khi hiệu ứng kết thúc gặp lỗi do tranh chấp khóa, engine sẽ lưu lại một bước tiếp nối đang chờ và tự động thử lại có giãn cách (mặc định tối đa 10 lần; sau giới hạn này, người vận hành vẫn có thể tiếp tục thủ công bằng `runtime.continueRun()`). `runtime.prune()` mặc định chỉ dọn các lượt chạy `succeeded` và `cancelled`, và không bao giờ xóa bản ghi còn đang giữ bước tiếp nối đang chờ.

## Nâng cao: quản lý phiên bản, can thiệp bản ghi đang chạy và điều phối đa quy trình

### Định nghĩa nhiều phiên bản và ảnh chụp tham số

Khi quy tắc có thay đổi không tương thích ngược, tuyệt đối không chỉnh sửa trực tiếp định nghĩa hiện có. Hãy thêm định nghĩa mới có cùng `key` và tăng `version` (ví dụ `order_payment_v2`), dùng chung bảng nghiệp vụ và `definitionField`. Bản ghi mới sẽ gắn với phiên bản mới nhất trong khi các bản ghi đang chạy tiếp tục hoàn thành theo phiên bản ban đầu của chúng.

Khi người vận hành cần tinh chỉnh tham số linh hoạt **mà không ảnh hưởng đến các bản ghi đang chạy**, hãy khai báo `parameterConfiguration` trên định nghĩa (khi có thêm `triggers`, **bắt buộc phải khai báo `dueAtField`**, nếu không bước nạp sẽ ném `INVALID_DEFINITION`, và tác vụ quét sẽ sử dụng chỉ mục `(stateField, dueAtField)`; nếu không có `parameterConfiguration`, `runTriggers()` chỉ đọc tham số đồng bộ và tính thời điểm đến hạn từ `changedAtField`). Sau khi tạo 6 bảng tham số từ `LIFECYCLE_PARAMETER_COLLECTIONS` trong migration, hãy đăng ký cùng `StoredLifecycleParameters`:

```ts
import { StoredLifecycleParameters } from '@nocobase/lifecycle';

const paramStore = new StoredLifecycleParameters(store);
runtime.register(orderPaymentV2, {
  parameterConfiguration: {
    store: paramStore,
    scope: (context) => String(context.record?.tenantId ?? 'default'),
  },
});
```

### Can thiệp quản trị với bản ghi đang chạy và tích hợp frontend thời gian thực

- **Quản trị bản ghi đang chạy (`management`)**: khai báo chính sách `management` sẽ mở ra các thao tác có kiểm tra quyền gồm `suspend` / `resume` (cấm gọi `tx.fire()` bên trong `onResume`) và `reset` / `restartAt` (đi kèm `onReenter` để dọn dẹp và khởi tạo lại). `runtime.history()` tự động lọc bỏ các bản ghi `$manage` của quản trị viên; hãy đọc chi tiết và lịch sử quản trị qua `await runtime.managementDetails(key, recordId, actor, authorize)`.
- **Lưu ý sự kiện cập nhật không đổi dữ liệu (no-op update)**: khi lấy khóa dòng bên trong một giao dịch, engine thực hiện một câu `UPDATE` không làm thay đổi trường nghiệp vụ nào, điều này vẫn kích hoạt callback `updated` của [Sự kiện thay đổi dữ liệu](../database/events.md). Các listener nghiệp vụ cần kiểm tra xem các trường thực sự quan trọng có thay đổi hay không trước khi chạy logic phía sau.
- **Làm mới thời gian thực và tích hợp frontend**: nối `runtime.onChange(filter, listener)` sang một topic [Thời gian thực](realtime.md) để làm mới frontend tức thì. Ở phía frontend, sử dụng các endpoint chuẩn qua `@nocobase/lifecycle/react` (`createLifecycleClient`, `useLifecycle`, `createLifecycleHook`) và tái sử dụng thành phần `#components/lifecycle-diagram` của bản mẫu mặc định để vẽ sơ đồ trạng thái.

### Điều phối đa quy trình bản Pro

Khi một bản ghi cha ở trạng thái chờ cần khởi tạo nhiều quy trình con (ví dụ đơn hàng vào trạng thái `fulfilling` đồng thời tạo bản ghi soạn hàng tại kho và bản ghi soát xét gian lận) rồi tự động tiến bước khi kết quả các nhánh con thỏa mãn quy tắc, hãy dùng plugin bản Pro `@nocobase/app-plugin-lifecycle-coordination` (được cài sẵn nhưng tắt mặc định trong bản mẫu Professional và Enterprise; hãy đăng ký tường minh trong `server/plugins.ts` trước khi dùng):

- **Trạng thái chờ và gắn kết nhánh con**: khai báo trạng thái chờ của bản ghi cha bằng `LifecycleCoordinator.waitingState(resolveCoordinator, stateName, key, planner)`. Các bảng con phải dành sẵn một cột JSON tên là `coordination`.
- **Bảo vệ các chuyển đổi kết luận**: các chuyển đổi kết luận của bản ghi cha bắt buộc khai báo `manual: false`, và gọi `coordinator.protect(parentLifecycle, [...])` sau khi đăng ký để ngăn bên ngoài gọi vượt qua bộ điều phối.
- **Tổng hợp kết quả và xử lý các nhánh còn lại**: hỗ trợ ngưỡng thành công `required` hoặc chiến lược tùy chỉnh đăng ký qua `coordinator.registerStrategy(...)`. Trạng thái kết thúc của bản ghi con gọi `coordinator.complete()`, và các nhánh anh em chưa hoàn tất sẽ xử lý theo `remaining: 'retain' | 'cancel'`.
- **Tái nhập và khôi phục**: khi bản ghi cha mở `reset` / `restartAt`, bạn bắt buộc phải nối `waitingState.onReenter` vào `management.onReenter`. Hãy gọi `coordinator.recover()` lúc ứng dụng khởi động và bên trong `onSweep` của `createLifecycleJobs`, đồng thời bao bọc các giao dịch nghiệp vụ có chạm vào sổ điều phối bằng `coordinator.transaction()` để tự động thử lại khi có xung đột đồng thời.

## Kiểm thử đơn vị

`@nocobase/lifecycle/testing` đi kèm bộ lưu trữ trên bộ nhớ, đồng hồ ảo và trình điều phối đồng bộ nội tiến trình, giúp bạn kiểm thử cơ chế thử lại có giãn cách của hiệu ứng và tự động hủy khi hết hạn trên `orderPaymentV1` mà không cần cơ sở dữ liệu hay hàng đợi nền thật:

```ts
import { createLifecycleTestKit } from '@nocobase/lifecycle/testing';
import { describe, expect, it } from 'vitest';
import { orderPaymentV1 } from '../server/lifecycles/order-payment.js';

describe('order payment lifecycle', () => {
  it('retries failed payment charge and expires unpaid orders', async () => {
    const kit = createLifecycleTestKit(orderPaymentV1, {
      now: '2026-06-01T00:00:00Z',
      services: {
        paymentGateway: {
          createCharge: async (orderId) => ({ chargeId: `chg_${orderId}` }),
        },
      },
      parameters: { paymentTimeoutMinutes: 15 },
    });

    const order = await kit.start({ amountCents: 12_000 }, { actor: 'customer-1' });

    // Mô phỏng một lần gọi cổng thanh toán thất bại và kiểm chứng thử lại có giãn cách
    kit.failEffect('createPaymentCharge', { times: 1 });
    await kit.fire(order, 'startPayment', {}, { actor: 'customer-1' });

    kit.advance({ seconds: 5 });
    expect(await kit.runDue()).toBe(1);
    expect(kit.get(order).status).toBe('paid');

    // Kiểm chứng tự động hủy khi hết thời gian chờ
    const unpaid = await kit.start({ amountCents: 8_000 }, { actor: 'customer-2' });
    kit.advance({ minutes: 16 });
    expect(await kit.runTriggers()).toBe(1);
    expect(kit.get(unpaid).status).toBe('cancelled');
  });
});
```

## Tài liệu liên quan

- [Tác vụ nền](jobs.md): cách sử dụng `jobExecutorServiceToken`, `JobExecutor` và `ScheduleExecutor`
- [Thời gian thực](realtime.md): nối `runtime.onChange()` sang các kênh đăng ký cập nhật trực tiếp trên frontend
- [Routes](routes.md): phản hồi lỗi `ApiError` chuẩn và quy ước endpoint ghi lũy đẳng
- [Giao dịch](../database/transactions.md) và [Sự kiện thay đổi dữ liệu](../database/events.md): ranh giới giao dịch cơ sở dữ liệu và lưu ý với listener theo dõi biến đổi Repository
- [Vòng đời bản ghi](../../../manual/foundation/lifecycles.md) và [Tổng quan](../../../manual/foundation/approvals/overview.md): xem quy trình trên giao diện quản trị và lựa chọn giữa vòng đời bản ghi với plugin phê duyệt
- [Kiểm thử](../testing.md): tổ chức môi trường kiểm thử ứng dụng cô lập
