---
title: Tác vụ nền
metaDescription: "Hướng dẫn từng bước về tác vụ nền phía máy chủ NocoBase 3: chạy tác vụ bất đồng bộ một lần trong ba bước, xây dựng tác vụ định kỳ từ quy tắc tối giản đến tích hợp giao diện quản trị, tuân thủ ba nguyên tắc tin cậy, đẩy tính toán nặng sang worker thread, cấu hình Enterprise Redis đa instance và viết kiểm thử đơn vị."
---

Khi một API endpoint cần thực hiện công việc tốn thời gian (như xuất báo cáo lớn, tạo tài liệu hàng loạt hoặc đồng bộ với API bên ngoài chậm) hoặc chạy tác vụ theo lịch định kỳ, bạn không nên chặn yêu cầu HTTP; thay vào đó hãy chuyển công việc đó sang thực thi bất đồng bộ ở nền.

NocoBase 3 tích hợp sẵn động cơ tác vụ nền dựa trên `@nocobase/jobs` và `@nocobase/app-server/jobs`. Mẫu mặc định đã đăng ký sẵn `JobExecutorServiceProvider` trong `server/app.ts` và cấu hình sẵn backend `memory` đơn tiến trình dùng được ngay trong `server/config/jobs.ts`. **Bạn có thể viết code nghiệp vụ và chạy tác vụ ngay lập tức mà không cần cấu hình trước.**

> [!TIP]
> Để kết nối tác vụ định kỳ với giao diện quản trị, lịch sử chạy và cơ chế chống chồng lấn giữa nhiều instance, xem [Bộ lập lịch](scheduler.md). Với nhu cầu giao chậm, độ ưu tiên thông điệp, khử trùng lặp tùy chỉnh hoặc giới hạn tần suất toàn cục, xem [Hàng đợi](queues.md). Với các sự kiện bất đồng bộ phải commit nguyên tử cùng giao dịch cơ sở dữ liệu nghiệp vụ, xem [Message broker](message-broker.md).

## Khi nào nên dùng tác vụ nền

| Kịch bản phổ biến | Giải pháp khuyến nghị | Điểm khác biệt cốt lõi |
| --- | --- | --- |
| Xuất báo cáo, tạo tệp hàng loạt, đồng bộ ngoài tốn thời gian | Tác vụ nền chạy một lần (`JobExecutor`, trang này) | Lớp tác vụ chuyên biệt, báo cáo tiến độ (`0..100`), khôi phục khi bị gián đoạn lúc tắt ứng dụng êm ái |
| Tổng hợp hằng ngày, kiểm tra sức khỏe định kỳ, dọn dữ liệu hết hạn | Bộ thực thi lịch định kỳ (`ScheduleExecutor`, trang này) + [Bộ lập lịch](scheduler.md) | Quy tắc cron/interval bền vững; khai báo `meta` sẽ tự động nối vào giao diện quản trị và lịch sử chạy |
| Thực thi có độ trễ, sắp xếp ưu tiên, khử trùng lặp, giới hạn tần suất toàn cục hoặc hủy chủ động | [Hàng đợi](queues.md) | Kiểm soát lập lịch hàng đợi chi tiết hơn và hỗ trợ kênh đa handler |
| Ghi CSDL và sự kiện bất đồng bộ phải commit nguyên tử, hoặc nhiều module tiêu thụ độc lập | [Message broker](message-broker.md) | Outbox giao dịch và Inbox lũy đẳng đảm bảo không mất sự kiện sau khi commit |

## Tác vụ nền chạy một lần

Chạy một tác vụ nền một lần gồm ba bước: **định nghĩa lớp tác vụ, đăng ký và khởi chạy executor trong Provider, sau đó đưa tác vụ vào hàng chờ từ code nghiệp vụ**.

### Bước 1: Định nghĩa lớp tác vụ

Kế thừa `Job<TPayload>` từ `@nocobase/jobs`, khai báo `jobName` tĩnh và đọc tham số tác vụ từ `this.payload` bên trong `execute()`:

```ts
// server/jobs/export-orders.ts
import { Job, type JobExecutionContext } from '@nocobase/jobs';

export interface ExportOrdersPayload {
  reportId: string;
  branch: string;
}

export class ExportOrdersJob extends Job<ExportOrdersPayload> {
  static readonly jobName = 'export-orders';

  async execute(_context: JobExecutionContext): Promise<void> {
    const { reportId, branch } = this.payload;
    await buildOrderReport(reportId, branch);
  }
}
```

- `static readonly jobName` phải được khai báo trên **chính** lớp con (`jobName` kế thừa từ lớp cha sẽ bị từ chối) và không được chứa khoảng trắng hoặc dấu `:`. Hàm khởi tạo chỉ nhận duy nhất một tham số `payload`.

### Bước 2: Đăng ký và khởi chạy executor trong Provider

Phân giải `jobExecutorServiceToken` từ `@nocobase/app-server/jobs` trong một `ServiceProvider` của ứng dụng và quản lý executor theo đúng thứ tự vòng đời: đăng ký lớp tác vụ trong `boot()`, bắt đầu tiêu thụ trong `start()` và dừng êm ái trong `shutdown()`:

```ts
// server/providers/report-jobs.ts
import type { Application } from '@nocobase/app-server/application';
import { jobExecutorServiceToken } from '@nocobase/app-server/jobs';
import type { JobExecutor } from '@nocobase/jobs';
import { ServiceProvider } from '@nocobase/service-provider';
import { ExportOrdersJob } from '../jobs/export-orders.js';

export default class ReportJobsProvider extends ServiceProvider<Application> {
  readonly name = 'app/report-jobs';
  private executor?: JobExecutor;

  override async boot(): Promise<void> {
    const jobs = this.app.container.resolve(jobExecutorServiceToken);
    this.executor = jobs.getJobExecutor('@my-app/reports');
    this.executor.registerJob(ExportOrdersJob);
  }

  override async start(): Promise<void> {
    // Truyền { consume: false } trên các instance chỉ sản xuất (producer-only) và không tiêu thụ tác vụ
    await this.executor?.setup({ consume: true });
  }

  override async shutdown(): Promise<void> {
    await this.executor?.shutdown();
  }
}
```

- **Khuyến nghị đặt tên `scope`**: Dùng định dạng `@app-name/module-name` (như `'@my-app/reports'`) hoặc tên không chứa `/` (như `'app.reports'`). Framework yêu cầu `scope` không chứa `:`, `\` và khoảng trắng, đồng thời cấm `.` hoặc `..` làm đoạn đường dẫn. Dấu `/` duy nhất chỉ được phép trong định dạng `@scope/name` (viết trực tiếp `'app/reports'` sẽ ném lỗi kiểm tra hợp lệ).

### Bước 3: Đưa tác vụ vào hàng chờ từ route hoặc dịch vụ

Gọi `jobs.getJobExecutor('@my-app/reports')` với **cùng `scope`**, framework sẽ trả về đúng thực thể executor đã được `ReportJobsProvider` đăng ký và khởi chạy. Gọi `executor.addJob(...)` để đưa tác vụ vào hàng chờ bất đồng bộ và nhận ngay biên nhận tác vụ:

```ts
// Bên trong route handler hoặc dịch vụ nghiệp vụ
const jobs = app.container.resolve(jobExecutorServiceToken);
const executor = jobs.getJobExecutor('@my-app/reports');

const receipt = await executor.addJob(
  new ExportOrdersJob({ reportId: 'rpt_001', branch: 'north' }),
);
// receipt: { jobId, jobName: 'export-orders', enqueuedAt }
```

### Cải tiến phổ biến: báo cáo tiến độ và lắng nghe sự kiện

Với các tác vụ chạy lâu cần báo cáo tiến độ ra nhật ký hoặc frontend, hãy gọi `await context.reportProgress(value)` (`0..100`) bên trong `execute(context)`:

```ts
async execute(context: JobExecutionContext): Promise<void> {
  context.signal.throwIfAborted();
  await context.reportProgress(30);
  await buildOrderReport(this.payload.reportId, this.payload.branch);
  await context.reportProgress(100);
}
```

Từ bên ngoài, gọi `const off = executor.subscribe(listener)` để đăng ký nhận các sự kiện vòng đời cục bộ trên instance này: `JobStart`, `JobProgress` (gồm `progress`), `JobEnd` và `JobError` (`reason`: `'handler-not-registered' | 'execute-failed' | 'interrupted'`). Nếu một instance chưa đăng ký lớp tác vụ tương ứng, tác vụ sẽ thất bại ngay lập tức mà không thử lại.

## Bộ thực thi lịch định kỳ

Để chạy mã theo biểu thức cron hoặc khoảng thời gian cố định, hãy dùng `jobs.getScheduleExecutor(scope)`. Bắt đầu từ một tác vụ định kỳ tối giản, sau đó mở rộng sang giao diện quản trị khi cần.

### Bước 1: Đăng ký tác vụ định kỳ tối giản

Khai báo tác vụ định kỳ trong một `ServiceProvider` theo vòng đời đăng ký trong `boot()`, tiêu thụ trong `start()` và dừng êm ái trong `shutdown()`:

```ts
// server/providers/daily-summary.ts
import type { Application } from '@nocobase/app-server/application';
import { jobExecutorServiceToken } from '@nocobase/app-server/jobs';
import type { ScheduleExecutor } from '@nocobase/jobs';
import { ServiceProvider } from '@nocobase/service-provider';

export default class DailySummaryProvider extends ServiceProvider<Application> {
  readonly name = 'app/daily-summary';
  private schedule?: ScheduleExecutor;

  override async boot(): Promise<void> {
    const jobs = this.app.container.resolve(jobExecutorServiceToken);
    this.schedule = jobs.getScheduleExecutor('@my-app/reports');

    await this.schedule.addJob({
      name: 'daily-order-summary',
      options: { cron: '0 2 * * *', tz: 'UTC' },
      payload: { branch: 'all' },
      execute: async (context) => {
        context.signal.throwIfAborted();
        await generateDailySummary(context.signal);
      },
    });
  }

  override async start(): Promise<void> {
    await this.schedule?.setup({ consume: true });
  }

  override async shutdown(): Promise<void> {
    await this.schedule?.shutdown();
  }
}
```

Mỗi quy tắc phải chỉ định đúng một trong hai trường `cron` hoặc `every` (tính bằng mili-giây). Bộ trường đầy đủ của `ScheduleJobOption` được liệt kê dưới đây:

| Trường | Mô tả |
| --- | --- |
| `cron` / `every` | Bắt buộc có đúng một trường: biểu thức cron hoặc chu kỳ theo mili-giây |
| `tz` | Múi giờ IANA (mặc định `'UTC'`) |
| `limit` | Số lần kích hoạt theo lịch tối đa (các lượt chạy thủ công qua `triggerNow` không tính vào giới hạn này) |
| `startDate` / `endDate` | Cửa sổ thời gian hiệu lực; `startDate` không thể dùng cùng `immediately: true`; `endDate <= Date.now()` sẽ xóa quy tắc hiện có và không ghi quy tắc mới |
| `immediately` | Có chạy ngay một lần khi quy tắc được tạo lần đầu hay không (bị bỏ qua khi cập nhật quy tắc đã tồn tại) |

Lưu ý: framework **cấm** truyền `enabled`, `retry`, `retries`, `attempts`, `timeout` hoặc `concurrency` trên `job` hay `job.options` và sẽ ném lỗi ngay nếu xuất hiện bất kỳ trường nào trong số này (hãy dùng `meta.pausable`, `attempts` cấp backend, `AbortSignal` và `meta.overlap` thay thế).

### Bước 2: Thêm meta cho giao diện quản trị và chống chồng lấn

Mặc định, các tác vụ định kỳ đã đăng ký mang tính nội bộ (`visibility: 'internal'`) và không xuất hiện trên giao diện quản trị. Khi bổ sung `meta` vào `addJob(...)` và trả về một đối tượng tóm tắt thuần từ `execute`, tác vụ sẽ tự động kết nối với [Bộ lập lịch](scheduler.md) (`@nocobase/app-plugin-scheduler`), hiển thị tại **System settings › Automation › Schedules** kèm lịch sử chạy và cơ chế chống chồng lấn trên nhiều instance:

```ts
import { APP_NS } from '@nocobase/i18n';

await this.schedule.addJob({
  name: 'daily-order-summary',
  options: { cron: '0 2 * * *', tz: 'UTC' },
  payload: { branch: 'all' },
  meta: {
    visibility: 'business', // 'internal' (mặc định) | 'system' | 'business'
    title: { key: 'schedules.dailySummary.title', ns: APP_NS },
    description: { key: 'schedules.dailySummary.description', ns: APP_NS },
    overlap: 'skip', // Mặc định: lease phân tán trên CSDL chống chồng lấn; đặt 'allow' nếu cho phép chạy đồng thời
    pausable: true, // Cho phép quản trị viên tạm dừng/tiếp tục trên giao diện (mặc định false)
    manualTrigger: true, // Cho phép quản trị viên kích hoạt thủ công trên giao diện (mặc định false)
  },
  execute: async (context) => {
    context.signal.throwIfAborted();
    const count = await generateDailySummary(context.signal);
    return { summarizedOrders: count }; // Tự động che dữ liệu nhạy cảm và lưu làm tóm tắt lượt chạy
  },
});
```

### Kích hoạt thủ công, tra cứu và xóa quy tắc

- **Kích hoạt ngay lập tức**: `await schedule.triggerNow('daily-order-summary', { jobId?, payload? })` đưa một lượt chạy tức thì vào hàng chờ và trả về `ScheduleTriggerReceipt`. Lưu ý đây là thao tác **xếp hàng bất đồng bộ** và không chờ `execute` chạy xong; hãy đăng ký qua `schedule.subscribe(...)` và lắng nghe sự kiện `ScheduleEnd` để biết khi hoàn tất (`attempts` cố định bằng `1`; backend `memory` yêu cầu executor đang ở chế độ tiêu thụ; trên Redis, `jobId` trùng lặp trong cửa sổ lưu giữ sẽ tự động bị khử trùng lặp âm thầm).
- **Tra cứu và xóa quy tắc**: Dùng `getJob(name)`, `listJob(start, end)` và `countJob()` để kiểm tra các quy tắc đã đăng ký, và `removeJob(name)` để xóa một quy tắc bền vững (khi tắt ứng dụng, chỉ gọi `shutdown()` và tuyệt đối không xóa quy tắc; bạn vẫn phải đăng ký lại handler khi khởi động lại).
- **Đăng ký sự kiện**: `schedule.subscribe(...)` cho phép bạn lắng nghe `ScheduleStart`, `ScheduleEnd`, `ScheduleError` và `ScheduleSkipped`.

## Ba nguyên tắc để viết tác vụ tin cậy

Khi chuyển từ phát triển cục bộ sang vận hành tin cậy trên production, hãy luôn tuân thủ ba nguyên tắc sau trong mọi cài đặt `Job` và `ScheduleJob`:

1. **Chỉ truyền dữ liệu JSON thuần trong payload**: Khi đưa vào hàng chờ, framework thực hiện kiểm tra sao chép sâu JSON nghiêm ngặt đối với `payload`, từ chối `undefined`, `NaN` / `Infinity`, `BigInt`, `Symbol`, hàm, `Date` hoặc thực thể lớp, tham chiếu vòng, mảng thưa và thuộc tính accessor. Hãy truyền dữ liệu thuần như ID khóa chính và chuỗi thời gian thay vì thực thể ORM hay đối tượng `Date`.
2. **Đảm bảo logic tác vụ có tính lũy đẳng**: Việc thử lại khi lỗi, khôi phục sau tắt ứng dụng và gửi trùng có thể khiến code nghiệp vụ chạy nhiều hơn một lần. Hãy bảo vệ các thao tác ghi cơ sở dữ liệu bằng ràng buộc duy nhất hoặc khóa lũy đẳng, và khi tạo tệp hãy ghi ra tệp tạm trước rồi thay thế nguyên tử. `addJob()` không tham gia vào giao dịch cơ sở dữ liệu nghiệp vụ của bạn; nếu cần đảm bảo phát sự kiện không mất mát sau khi commit giao dịch, hãy dùng outbox giao dịch trong [Message broker](message-broker.md).
3. **Phản hồi `context.signal` để ngắt êm ái và khôi phục**: `context.attempt` theo dõi số lần thực thi thực tế. Gọi `executor.shutdown()` khi dừng ứng dụng sẽ hủy `context.signal`:
   - Nếu tác vụ phát hiện tín hiệu hủy và gọi `context.signal.throwIfAborted()` hoặc ném `JobInterruptedError` (chỉ khi `signal.aborted === true`), lượt chạy được ghi nhận là `'interrupted'` và tự động đưa lại vào hàng chờ để tiếp tục ở lần khởi động sau **mà không tiêu tốn `attempts`**;
   - Nếu tác vụ đã commit xong kết quả nghiệp vụ, hãy trả về bình thường thay vì ném lỗi gián đoạn sau đó;
   - Tuân thủ thứ tự tắt: đóng `ScheduleExecutor` trước, ngừng tiếp nhận tác vụ mới, và đóng `JobExecutor` sau cùng (`JobExecutorServiceProvider.shutdown()` đóng vai trò lưới an toàn giúp đóng mọi executor còn sót lại).

## Nâng cao: Đẩy tác vụ nặng CPU sang worker thread

Khi một tác vụ nền chứa xử lý nặng CPU như phân tích tệp lớn, xử lý ảnh hoặc nén dữ liệu, chạy trên luồng chính sẽ làm nghẽn các yêu cầu HTTP. Hãy dùng `jobs.createWorker()` (kết hợp với `@nocobase/jobs/worker`) để đẩy phần tính toán sang Node.js Worker Thread:

```ts
// server/workers/build-report.ts (chế độ module)
import type { JobExecutionContext } from '@nocobase/jobs';
import { WorkerJob } from '@nocobase/jobs/worker';

export default class BuildReportWorker extends WorkerJob<{ rows: number }> {
  static readonly jobName = 'build-report';

  async execute(context: JobExecutionContext): Promise<void> {
    await context.reportProgress(50);
    // Thực thi tính toán nặng CPU
    await context.reportProgress(100);
  }
}
```

```ts
// Tạo và đăng ký tác vụ worker-thread trong Provider.boot()
const jobs = this.app.container.resolve(jobExecutorServiceToken);
const executor = jobs.getJobExecutor('@my-app/reports');
const BuildReportJob = await jobs.createWorker<typeof BuildReportWorker>(
  new URL('../workers/build-report.js', import.meta.url),
  { abortTimeout: 5_000 },
);
executor.registerJob(BuildReportJob);
```

- Bên cạnh chế độ module (`WorkerJob` / `WorkerScheduleJob` kèm RPC hai chiều qua `createWorkerRpc`), hệ thống còn hỗ trợ chế độ native: `jobs.createWorker(entry, { mode: 'native', type: 'job' | 'schedule', name, ... })` (nếu dùng `transferList`, `workerOptions` phải là một hàm trả về cấu hình cho từng lần chạy).
- `abortTimeout` mặc định là `5000` ms (`0` sẽ kết thúc worker thread ngay lập tức khi có lệnh hủy). Các module worker được nạp lại trong luồng con, vì vậy hãy luôn dùng `import type` khi import kiểu từ module máy chủ để tránh kích hoạt tác dụng phụ.

## Cấu hình production: Tinh chỉnh và backend Enterprise Redis

Cấu hình mặc định hoạt động ngay cho phát triển đơn node. Khi bạn cần điều chỉnh mức độ đồng thời và số lần thử lại, hoặc chuẩn bị triển khai production đa instance, hãy cấu hình mục `jobs` trong `config.yml`.

### Tinh chỉnh mức độ đồng thời và số lần thử lại cục bộ (config.yml)

Mục cấu hình `jobs` áp dụng **kiểm tra cấp cao nhất nghiêm ngặt**: chỉ cho phép `default` và `backends` ở gốc. Bất kỳ khóa cấp cao nhất kiểu cũ nào (như `jobs.memory` hay `jobs.redis`), dù không được chọn, đều ném lỗi ngay khi kiểm tra lúc khởi động.

Tệp `server/config/jobs.ts` của mẫu mặc định dùng `validateAppJobsConfig` để cấu hình sẵn backend `memory` đơn tiến trình (đường dẫn lưu trạng thái mặc định `storage/jobs`, mặc định `concurrency` và `attempts` đều là `1`, `backends.*.connection.password` và `url` tự động được đánh dấu bí mật, và không có biến môi trường `JOBS_*` tích hợp sẵn). Bạn có thể tinh chỉnh trong `config.yml` khi cần:

```yaml
# Ví dụ tinh chỉnh trong config.yml
jobs:
  default: memory
  backends:
    memory:
      adapter: memory
      namespace: my-app
      concurrency: 2
      attempts: 3
      persistence:
        path: storage/jobs
```

| Tùy chọn | Mặc định | Mô tả |
| --- | --- | --- |
| `adapter` | Bắt buộc | `'memory'` (tích hợp sẵn) hoặc `'redis'` (plugin Enterprise) |
| `namespace` | `appName` | Không gian tên cô lập vật lý; dùng làm tiền tố BullMQ trên Redis |
| `concurrency` | `1` | Mức độ đồng thời cục bộ trong một thực thể executor (số nguyên dương, không phải giới hạn toàn cụm) |
| `attempts` | `1` | Số lần thực thi tối đa cho lỗi thông thường (bao gồm lần chạy đầu tiên, số nguyên dương) |
| `persistence.path` | `storage/jobs` | Thư mục tệp trạng thái chỉ dành cho `memory` |

**Thứ tự phân giải backend và ranh giới của `memory` đơn tiến trình**:

1. Tham số `name` tường minh truyền vào `getJobExecutor(scope, name?)` (khi khác `'default'` và đã khai báo trong `jobs.backends`);
2. `jobs.default` (**ném lỗi trực tiếp** nếu trỏ tới tên không có trong `jobs.backends`);
3. Dự phòng về `memory` tích hợp sẵn (ghi cảnh báo ngoài môi trường `develop` / `development`).

Backend `memory` đơn tiến trình chỉ ghi trạng thái xuống `storage/jobs/` khi tắt êm ái. Dừng cưỡng bức tiến trình có thể làm mất tác vụ hoặc chạy lại tác vụ cũ, và **nhiều tiến trình tuyệt đối không được dùng chung cùng một thư mục trạng thái**. Trong cùng một tiến trình, hai cấu hình `memory` trỏ tới cùng một tệp trạng thái tác vụ chạy một lần sẽ dùng chung một executor và ném lỗi nếu `concurrency` hoặc `attempts` khác nhau.

### Triển khai đa instance: Chuyển sang backend Enterprise Redis

> [!NOTE]
> Backend thực thi Redis được cung cấp bởi plugin Enterprise `@nocobase/app-plugin-jobs-redis`. Các mẫu Community và Professional không bao gồm plugin này; mẫu Enterprise cài đặt sẵn nhưng chưa bật, nên trước khi dùng bạn phải đăng ký tường minh `@nocobase/app-plugin-jobs-redis/server` trong `server/plugins.ts` trên mọi instance producer và consumer.

Sau khi đăng ký plugin, chuyển backend mặc định sang `redis` trong `config.yml`:

```yaml
jobs:
  default: redis
  backends:
    redis:
      adapter: redis
      namespace: my-app
      concurrency: 4
      attempts: 3
      connection:
        host: 127.0.0.1
        port: 6379
        db: 0
      removeOnComplete:
        count: 1000
      removeOnFail:
        age: 604800
```

- **Không tự hạ cấp âm thầm**: Chọn `adapter: redis` khi chưa đăng ký plugin Redis sẽ ném `JobsBackendNotRegisteredError` và tuyệt đối không âm thầm quay về `memory`.
- **Yêu cầu vận hành Redis**: Bật lưu trữ bền vững và đặt `maxmemory-policy noeviction`. Không khuyến nghị kết nối Redis Cluster (nếu bắt buộc, hãy đưa `{hash-tag}` vào `namespace`). `removeOnComplete` mặc định là `{ count: 1000 }` và `removeOnFail` mặc định là `{ age: 604800 }` (7 ngày, tính bằng giây).

## Kiểm thử đơn vị

Trong kiểm thử đơn vị, gọi hàm đồng bộ `createTestJobExecutorService()` được export từ `@nocobase/jobs/testing` để tạo dịch vụ kiểm thử gắn với một thư mục tạm cô lập mà không cần khởi chạy toàn bộ ứng dụng. Khi kiểm thử tác vụ định kỳ, hãy gọi `schedule.triggerNow()` và đợi sự kiện `ScheduleEnd` thông qua `schedule.subscribe(...)` trước khi kiểm chứng kết quả:

```ts
import { createTestJobExecutorService } from '@nocobase/jobs/testing';
import { afterEach, expect, it } from 'vitest';

let cleanup: (() => Promise<void>) | undefined;

afterEach(async () => {
  await cleanup?.();
  cleanup = undefined;
});

it('runs a scheduled job via triggerNow', async () => {
  const harness = createTestJobExecutorService({ attempts: 2 });
  cleanup = harness.cleanup;

  const schedule = harness.service.getScheduleExecutor('@my-app/reports');
  let runs = 0;

  let resolveDone!: () => void;
  const done = new Promise<void>((resolve) => {
    resolveDone = resolve;
  });

  schedule.subscribe(async (event) => {
    if (event.name === 'ScheduleEnd' && event.jobName === 'ping') {
      resolveDone();
    }
  });

  await schedule.addJob({
    name: 'ping',
    options: { cron: '0 0 1 1 *', tz: 'UTC' },
    payload: {},
    execute: async () => {
      runs += 1;
    },
  });
  await schedule.setup({ consume: true });
  await schedule.triggerNow('ping');
  await done;

  expect(runs).toBe(1);
});
```

Kịch bản tiêu thụ cạnh tranh đa instance và khôi phục khi sự cố nút phải được kiểm chứng trên môi trường Redis thật cùng `@nocobase/app-plugin-jobs-redis` (xem [Kiểm thử](../testing.md)).

## Tài liệu liên quan

- [Bộ lập lịch](scheduler.md): Giao diện quản trị lịch định kỳ, lease chống chồng lấn phân tán, lịch sử chạy và cấu hình trực tuyến
- [Hàng đợi](queues.md): Hàng đợi tác vụ hỗ trợ độ trễ, ưu tiên, khử trùng lặp và giới hạn tần suất toàn cục
- [Message broker](message-broker.md): Sự kiện bất đồng bộ liên module dựa trên Outbox giao dịch và Inbox lũy đẳng
- [Danh mục Service token](../../reference/service-tokens.md): Tra cứu nhanh đường dẫn import cho các service token cốt lõi và plugin
- [Kiểm thử](../testing.md): Môi trường kiểm thử cô lập và tổ chức kiểm thử tích hợp
