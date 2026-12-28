---
title: Bộ lập lịch
metaDescription: "Kết nối tác vụ định kỳ của @nocobase/jobs vào giao diện quản trị NocoBase 3 với @nocobase/app-plugin-scheduler: tự động phát hiện qua meta, chuyển việc nặng sang JobExecutor, cấu hình thời gian lưu trữ trực tuyến, lease chống chồng lấn phân tán, che dữ liệu tóm tắt, HTTP API quản lý và kiểm tra sẵn sàng cụm."
---

`ScheduleExecutor` trong [Tác vụ nền](jobs.md) giúp các tác vụ định kỳ định nghĩa bằng code chạy đúng lịch, còn `@nocobase/app-plugin-scheduler` (được cài sẵn và bật mặc định) đưa các lịch đã chọn vào phạm vi quản trị: tự động đồng bộ lên giao diện quản trị, ghi nhận toàn bộ lịch sử thực thi, ngăn chồng lấn đa instance bằng lease phân tán và cung cấp nút bật/tắt cùng kích hoạt thủ công, chứ không phải một động cơ lập lịch tách biệt.

> [!TIP]
> Để xem hướng dẫn cho quản trị viên về việc theo dõi, bật/tắt hoặc chạy thủ công tác vụ trên giao diện, hãy xem [Tác vụ định kỳ](../../../manual/foundation/schedules.md). Về các tùy chọn quy tắc lịch cơ bản (`cron`, `every`, `tz`, `triggerNow`) và cách viết tác vụ nền chạy một lần, xem [Tác vụ nền](jobs.md).

## Kết nối tác vụ định kỳ vào giao diện quản trị

### Tự động phát hiện lịch hiển thị thông qua meta

Ứng dụng hoặc bất kỳ plugin nào chỉ cần đăng ký tác vụ định kỳ như bình thường thông qua `jobExecutorServiceToken` từ `@nocobase/app-server/jobs` và đặt `meta.visibility` thành `'business'` hoặc `'system'`. `@nocobase/app-plugin-scheduler` sẽ tự động đồng bộ tác vụ đó lên **System settings › Automation › Schedules** (`/settings/automation/schedules`) và ghi nhận lịch sử chạy:

```ts
// server/providers/daily-summary.ts
import type { Application } from '@nocobase/app-server/application';
import { jobExecutorServiceToken } from '@nocobase/app-server/jobs';
import { APP_NS } from '@nocobase/i18n';
import type { ScheduleExecutor } from '@nocobase/jobs';
import { ServiceProvider } from '@nocobase/service-provider';

export default class DailySummaryProvider extends ServiceProvider<Application> {
  readonly name = 'app/daily-summary';
  private schedule?: ScheduleExecutor;

  override async boot(): Promise<void> {
    if (!this.app.container.has(jobExecutorServiceToken)) return;
    const jobs = this.app.container.resolve(jobExecutorServiceToken);
    this.schedule = jobs.getScheduleExecutor('@my-app/reports');

    await this.schedule.addJob({
      name: 'generate-summary',
      options: { cron: '0 2 * * *', tz: 'UTC' },
      payload: {},
      meta: {
        visibility: 'business',
        title: { key: 'schedules.dailySummary.title', ns: APP_NS },
        description: { key: 'schedules.dailySummary.description', ns: APP_NS },
        overlap: 'skip',
        pausable: true,
        manualTrigger: true,
      },
      execute: async (context) => {
        context.signal.throwIfAborted();
        const processed = await runDailySummary(context.signal);
        return { processedOrders: processed };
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

Khi khai báo `meta`, hãy ghi nhớ ba hành vi mặc định sau:

- **Khả năng hiển thị và giới hạn tần suất**: `meta.visibility` mặc định là `'internal'` (không xuất hiện trên trang quản trị và không ghi lịch sử chạy); đặt `'business'` hoặc `'system'` để đưa tác vụ vào phạm vi quản lý. Không nên hiển thị các tác vụ thăm dò tần suất cao có chu kỳ dưới 60 giây để tránh phình to bảng lịch sử (lúc đăng ký sẽ ghi cảnh báo).
- **Quyền điều khiển thao tác mặc định tắt**: Cả `meta.pausable` và `meta.manualTrigger` đều mặc định là `false`. Nếu không bật tường minh, các endpoint bật/tắt và chạy thủ công sẽ trả về `403 SCHEDULE_OPERATION_DISABLED`. Nếu về sau code đổi `pausable` từ `true` về `false`, lần đồng bộ lúc khởi động kế tiếp sẽ tự động đưa tác vụ trở về trạng thái bật.
- **Giá trị trả về tóm tắt thực thi**: `execute` có thể tùy chọn trả về một đối tượng thuần (như `{ processedOrders: processed }`), plugin sẽ tự động che dữ liệu nhạy cảm, ghi vào nhật ký lượt chạy và hiển thị trên giao diện.

### Mẫu thiết kế khuyến nghị: Chuyển công việc nặng sang JobExecutor

Các handler của tác vụ định kỳ chạy bên trong cửa sổ gia hạn nhịp tim lease cơ sở dữ liệu và không được thiết kế để chiếm dụng độc quyền kéo dài hay tính toán phân mảnh nặng. Mẫu khuyến nghị là để tác vụ định kỳ kiểm tra điều kiện tiên quyết, đưa một tác vụ nền chạy một lần vào hàng chờ và trả về biên nhận tóm tắt, bàn giao phần xử lý kéo dài cho [Tác vụ nền chạy một lần](jobs.md#tác-vụ-nền-chạy-một-lần):

```ts
// Phân giải executor tác vụ nghiệp vụ trong boot() của cùng Provider
const reportJobs = jobs.getJobExecutor('@my-app/reports');

await this.schedule.addJob({
  name: 'dispatch-daily-export',
  options: { cron: '0 3 * * *', tz: 'UTC' },
  payload: {},
  meta: {
    visibility: 'business',
    title: { key: 'schedules.dailyExport.title', ns: APP_NS },
    overlap: 'skip',
    pausable: true,
    manualTrigger: true,
  },
  execute: async (context) => {
    const receipt = await reportJobs.addJob(
      new ExportOrdersJob({ reportId: `daily-${context.jobId}`, branch: 'all' }),
    );
    return { queuedJobId: receipt.jobId };
  },
});
```

## Cấu hình, quyền trang và tùy biến

### server/config/scheduler.ts và biến môi trường

Mẫu mặc định đã gọi sẵn `defineSchedulerConfig()` (từ `@nocobase/app-plugin-scheduler/server`) trong `server/config/scheduler.ts`. Hai thiết lập lưu trữ có hiệu lực ngay mà không cần khởi động lại, còn hai thiết lập triển khai còn lại yêu cầu khởi động lại:

| Khóa cấu hình | Biến môi trường | Mặc định và miền giá trị | Chế độ áp dụng và ghi chú |
| --- | --- | --- | --- |
| `scheduler.retentionDays` | `SCHEDULER_RETENTION_DAYS` | `90` (số nguyên `1..3650`) | Áp dụng trực tiếp (`read-on-use`), có hiệu lực ở đợt dọn dẹp tiếp theo |
| `scheduler.maxOccurrencesPerSchedule` | `SCHEDULER_MAX_OCCURRENCES_PER_SCHEDULE` | `1000` (số nguyên `100..50000`) | Áp dụng trực tiếp (`read-on-use`), có hiệu lực ở đợt dọn dẹp tiếp theo |
| `scheduler.jobs` | `SCHEDULER_JOBS` | Chưa đặt (theo `jobs.default`) | Cần khởi động lại, chỉ đọc trên UI; chỉ điều khiển backend dùng cho tác vụ bảo trì nội bộ của plugin (`prune-occurrences`), truyền tên không có trong `jobs.backends` sẽ chặn khởi động |
| `scheduler.autoPrune` | `SCHEDULER_AUTO_PRUNE` | `true` | Cần khởi động lại, chỉ đọc trên UI; quyết định có lưu trữ (archive) các tác vụ cũ thuộc những scope chưa đăng ký lúc khởi động hay không |

Khi cập nhật `retentionDays` hoặc `maxOccurrencesPerSchedule` (hoặc truyền `restore: true` để khôi phục mặc định) qua tab **Configuration** hoặc `PATCH /api/scheduler/config`, bạn bắt buộc phải gửi kèm số revision đọc từ `settings.revision` trong `GET /api/scheduler/schedules`. Xung đột đồng thời trả về `409 CONFIG_REVISION_CONFLICT`.

### Trang quản trị, ranh giới phân quyền và tùy biến mã nguồn

Plugin phía client tự động đăng ký trang **System settings › Automation › Schedules** (`/settings/automation/schedules`, route ID `@nocobase/app-plugin-scheduler:schedules`) với ba tab: **Tasks**, **Runs** và **Configuration**:

- **Quyền truy cập trang**: `page:settings.schedules/access` (`pageAccess('settings.schedules')`).
- **Quyền hành động API (độc lập với nhau, được cưỡng chế trước bước kiểm tra tham số)**:
  - `scheduler.schedules/read`: truy vấn danh sách lịch định kỳ và lịch sử chạy (thiếu quyền trả về `403 SCHEDULE_ACCESS_REQUIRED`);
  - `scheduler.schedules/manage` (`risk: 'high'`): bật/tắt, kích hoạt thủ công, chạy lại lượt lỗi và cập nhật cấu hình lưu trữ (thiếu quyền trả về `403 SCHEDULE_MANAGE_REQUIRED`).
- **Tùy biến trang và route**: Thay thế `@nocobase/app-plugin-scheduler:schedules` qua `routeComponentOverrides`, hoặc chạy `pnpm nocobase plugin eject scheduler --list` để tách mã nguồn trang client `schedules` cùng toàn bộ 9 đơn vị route phía máy chủ (xem [Tùy biến mã nguồn](../../plugins/delivery/source-customization.md)).

## Nâng cao: Điều phối phân tán và cơ chế bảo vệ vận hành

### Lease chống chồng lấn giữa nhiều instance và giới hạn lượt chạy

- **Lease 60 giây + nhịp tim gia hạn 20 giây**: Với các lịch mặc định `overlap: 'skip'`, mỗi lần kích hoạt sẽ chiếm nguyên tử `schedule_definitions.activeLeaseToken` qua lệnh cập nhật có điều kiện (đồng thời xác minh `enabled = true`) và gia hạn lease mỗi 20 giây trong lúc chạy. Nếu một instance khác đang chạy lịch đó hoặc lịch đang tạm dừng, lượt chạy sẽ bỏ qua gọn gàng và phát sự kiện `ScheduleSkipped`. Nếu nút giữ lease gặp sự cố và bỏ lỡ gia hạn quá 60 giây, instance tiếp theo sẽ tiếp quản và đánh dấu lượt trước là `interrupted` (`reason: 'lease-expired'`); mọi thao tác ghi trạng thái trễ từ instance hết hạn đều bị chặn đứng bởi kiểm tra điều kiện trên lease token.
- **Ngữ nghĩa đồng thời và thử lại**: `overlap: 'allow'` sử dụng lease riêng cho từng lượt chạy để cho phép thực thi song song. Khi backend thử lại (`attempts > 1`), hệ thống tái sử dụng cùng `jobId` và cập nhật bản ghi lượt chạy với giá trị `attempt` tăng dần. Lease phân tán không thay thế tính lũy đẳng nghiệp vụ; hãy tiếp tục bảo vệ các thao tác ghi bằng `context.jobId`.
- **Cách tính `limit`**: Chỉ các lượt kích hoạt theo lịch (`trigger: 'scheduled'`) mới tiêu tốn `options.limit`; các lượt kích hoạt thủ công bởi quản trị viên không bị trừ vào giới hạn còn lại.

### Tự động đồng bộ, lưu trữ và lưu ý khi nâng cấp cuốn chiếu

Trong quá trình khởi động, `SchedulerProvider` gắn bộ điều phối (governor) vào dịch vụ lập lịch nội bộ của framework và tự động duy trì hai bảng `schedule_definitions` và `schedule_occurrences`:

- **An toàn theo nguyên tắc đóng kín (fail-closed)**: Trước khi đọc hoặc ghi `schedule_definitions`, bộ điều phối thử lại tối đa 3 lần. Nếu không kết nối được cơ sở dữ liệu, nó ném `SchedulerUnavailableError`, không ghi cũng không thực thi các tác vụ hiển thị, nhờ đó các lịch đã được quản trị viên tạm dừng không bao giờ bị tự bật lại ngoài ý muốn.
- **Trạng thái lưu trữ tự động**: Nếu một tác vụ trước đó hiển thị trong một `scope` bị gỡ bỏ `meta.visibility` khỏi code, nó được lưu trữ với trạng thái `definition_hidden` (trong khi quy tắc bên dưới vẫn tiếp tục chạy). Nếu tác vụ bị xóa hẳn khỏi code, nó được lưu trữ với trạng thái `definition_removed` và quy tắc bền vững trên backend tự động bị gỡ bỏ.
- **Tắt `autoPrune` trong quá trình nâng cấp cuốn chiếu**: `scheduler.autoPrune` mặc định là `true`. Ngay khi khởi động hoàn tất, hệ thống sẽ lưu trữ các scope còn sót lại của những plugin không còn được nạp (`plugin_removed`) và mở một executor `{ consume: false }` để dọn các quy tắc mồ côi. **Trong quá trình triển khai canary đa phiên bản hoặc cụm nút không đồng nhất, luôn đặt `SCHEDULER_AUTO_PRUNE=false`** để các nút phiên bản cũ hoặc nút chạy tập con không vô tình lưu trữ nhầm lịch thuộc về các nút khác; chỉ bật lại khi toàn bộ cụm đã đồng nhất phiên bản.

### Che dữ liệu tóm tắt và tự động dọn dẹp hằng ngày

- **Tự động che bí mật và cắt gọn kích thước**: Giá trị `reason` khi lỗi được gom thành một dòng duy nhất, lọc bỏ `Bearer` / `Basic` / `password=` / `token:` cùng thông tin đăng nhập trong URL và cắt tối đa **255 ký tự**. Đối tượng `resultSummary` trả về từ `execute` được duyệt đệ quy để che thành `'[redacted]'` mọi trường có tên chứa các từ mang ngữ nghĩa nhạy cảm như `password`, `passwd`, `secret`, `token`, `key`, `authorization` hoặc `cookie` (độ sâu tối đa 8, tối đa 100 phần tử mảng, tối đa **16.384 byte UTF-8** JSON; vượt ngưỡng sẽ bị thay bằng `{ truncated: true, bytes, limit }`).
- **Tự động dọn dẹp hằng ngày**: Tác vụ hệ thống tích hợp sẵn `prune-occurrences` (chạy hằng ngày lúc `04:00` UTC) sẽ đóng các lượt chạy `running` quá hạn lease và các lượt kích hoạt thủ công `pending` chưa khởi chạy quá 24 giờ (`never-started`), xóa các bản ghi đã hoàn tất cũ hơn `retentionDays`, đồng thời cắt bớt lịch sử vượt quá `maxOccurrencesPerSchedule` cho từng lịch (ưu tiên giữ lại các bản ghi `failed` và `interrupted` còn trong cửa sổ lưu trữ).

## Tham chiếu: HTTP API quản lý và kiểm tra sẵn sàng cụm

Mọi endpoint quản lý đều trả về `Cache-Control: private, no-store`, và mọi endpoint ghi đều lưu nhật ký kiểm toán:

| Thao tác | Endpoint (`operationId`) | Quyền yêu cầu |
| --- | --- | --- |
| Liệt kê lịch định kỳ và tổng quan | `GET /api/scheduler/schedules` (`schedulerListSchedules`) | `read` |
| Chi tiết lịch và 3 thời điểm chạy kế tiếp | `GET /api/scheduler/schedules/:scheduleId` (`schedulerGetSchedule`) | `read` |
| Lịch sử chạy theo từng lịch (phân trang con trỏ) | `GET /api/scheduler/schedules/:scheduleId/occurrences` (`schedulerListOccurrences`) | `read` |
| Lịch sử chạy toàn ứng dụng | `GET /api/scheduler/occurrences` (`schedulerListAllOccurrences`) | `read` |
| Bật / tắt lịch định kỳ | `POST /api/scheduler/schedules/:scheduleId/enable`, `.../disable` (`schedulerEnableSchedule` / `schedulerDisableSchedule`) | `manage` |
| Kích hoạt chạy ngay | `POST /api/scheduler/schedules/:scheduleId/run` (`schedulerRunSchedule`) | `manage` |
| Chạy lại lượt bị lỗi hoặc gián đoạn | `POST /api/scheduler/occurrences/:occurrenceId/retry` (`schedulerRetryOccurrence`) | `manage` |
| Cập nhật cấu hình lưu trữ | `PATCH /api/scheduler/config` (`schedulerUpdateConfig`) | `manage` |

- **Các mã lỗi nghiệp vụ phổ biến**: `400 SCHEDULE_INACTIVE` / `INVALID_SETTINGS`, `403 SCHEDULE_OPERATION_DISABLED`, `404 SCHEDULE_NOT_FOUND` / `OCCURRENCE_NOT_FOUND`, `409 SCHEDULE_ALREADY_RUNNING` / `OCCURRENCE_NOT_RETRYABLE` / `CONFIG_REVISION_CONFLICT`, `503 SCHEDULER_UNAVAILABLE`.
- **Kiểm tra sẵn sàng cụm**: Để kiểm tra khả năng kết nối tới backend lập lịch, phân giải `schedulerReadinessToken` từ `@nocobase/app-plugin-scheduler/server` và gọi `await readiness.probe()` (timeout 3 giây), trả về `{ status: 'reachable' | 'unreachable' | 'unverified', evidence, configuration, adapter, multiInstance, checkedAt }`.

> [!NOTE]
> **Lưu ý chuyển đổi từ API cũ**: `schedulerServiceToken`, `registerTarget()` và `defineSchedule()` từ `@nocobase/app-plugin-scheduler/server/tokens`, cũng như lệnh `pnpm nocobase scheduler sync`, đã bị ngừng khuyến nghị (deprecated). Hãy đăng ký mọi tác vụ định kỳ mới thông qua `jobExecutorServiceToken.getScheduleExecutor(scope).addJob({ ..., meta })`.

## Tài liệu liên quan

- [Tác vụ nền](jobs.md): Tác vụ chạy một lần (`JobExecutor`), tùy chọn quy tắc `ScheduleExecutor`, worker thread, backend Redis và kiểm thử đơn vị
- [Tác vụ định kỳ](../../../manual/foundation/schedules.md): Hướng dẫn cho quản trị viên xem, bật/tắt và chạy thủ công tác vụ định kỳ trên giao diện
- [Tùy biến mã nguồn](../../plugins/delivery/source-customization.md): Tách mã nguồn trang quản trị tác vụ định kỳ và route máy chủ để tùy biến
- [Danh mục Service token](../../reference/service-tokens.md): Tra cứu nhanh đường dẫn import cho các service token cốt lõi và plugin
- [Kiểm thử](../testing.md): Môi trường kiểm thử cô lập và tổ chức kiểm thử tích hợp ứng dụng
