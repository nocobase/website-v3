---
title: Sự kiện
metaDescription: "Các mốc kích hoạt và giới hạn năng lực của sự kiện phê duyệt, viết sự kiện đọc ghi dữ liệu nghiệp vụ, ghi ngược cơ sở dữ liệu ngoài và đăng ký hàm server."
---

Mặc định, phê duyệt chỉ đọc và ghi chứng từ của riêng mình. Khi cần kiểm tra quy tắc nghiệp vụ trước khi gửi, cập nhật bảng nghiệp vụ sau khi được duyệt hoặc đồng bộ hệ thống bên ngoài, hãy định nghĩa sự kiện (`hooks/<moment>.ts`) trong gói phê duyệt.

> [!NOTE]
> Bản Community hỗ trợ viết và chạy các sự kiện cơ bản đọc/ghi bảng trong cơ sở dữ liệu chính hoặc gọi hàm server đồng bộ, đồng thời hiển thị góc nhìn Events chỉ đọc trong Flow design. Bản Pro bổ sung viết sự kiện bằng Agent trực tuyến, ghi ngược cơ sở dữ liệu ngoài và gọi dịch vụ ngoài bất đồng bộ.

## Các mốc kích hoạt và giới hạn năng lực

Hook gắn vào các thời điểm then chốt trong vòng đời yêu cầu phê duyệt và chia làm hai loại — hook **chặn trước** (kiểm tra hợp lệ hoặc tính toán trước khi lưu; nếu thất bại sẽ chặn thao tác và hiển thị lỗi) và hook **hậu xử lý** (đọc hoặc ghi bảng nghiệp vụ, hoặc kích hoạt lời gọi ngoài sau khi lưu):

| Thời điểm | Loại | Khi nào chạy |
| --- | --- | --- |
| Trước khi gửi / gửi lại | Chặn trước | Kiểm tra quy tắc nghiệp vụ hoặc tính toán các trường không cho phép sửa ở bước đó |
| Sau khi gửi / gửi lại | Hậu xử lý | Thực hiện ghi dữ liệu nghiệp vụ sau khi đã lưu yêu cầu (chẳng hạn tạm giữ ngân sách) |
| Sau khi vào một nút | Hậu xử lý | Khi luồng đi tới một nút phê duyệt, xử lý hoặc gửi bản sao và tạo ra tác vụ hay bản sao |
| Trước khi xử lý tác vụ | Chặn trước | Kiểm tra hợp lệ hoặc tính toán trước khi lưu thao tác của người xử lý |
| Sau khi xử lý tác vụ | Hậu xử lý | Sau khi thao tác trên tác vụ hoàn tất (bao gồm tự động duyệt, chuyển tiếp, thêm người ký hoặc chỉ định) |
| Sau khi rời khỏi nút | Hậu xử lý | Khi nút kết thúc hoặc bị ngắt do trả về, từ chối, thu hồi hoặc chấm dứt |
| Sau khi yêu cầu kết thúc | Hậu xử lý | Khi yêu cầu kết thúc với trạng thái đã duyệt, bị từ chối, đã hủy hoặc bị chấm dứt |

Hook hoạt động trong các ranh giới nghiêm ngặt:

- **Không thể đổi hướng luồng**: hook không thể thay đổi luồng định tuyến, người xử lý hay trạng thái yêu cầu. Nút nhánh điều kiện và nút luồng con không có hook. Nút phê duyệt song song chạy riêng `node.<key>.afterEnter` (trước `afterEnter` của các nhánh, kể cả khi không có nhánh nào tham gia) và `node.<key>.afterLeave` (`ctx.outcome`: `approved`, `rejected`, `returned`, `skipped` hoặc `cancelled`), đồng thời từ chối `beforeAct` và `afterAct` (mỗi nút phê duyệt trong nhánh giữ đầy đủ cả bốn hook bước).
- **Nhất quán giao dịch**: hook thao tác trên cơ sở dữ liệu chính chạy bên trong giao dịch cơ sở dữ liệu của thao tác phê duyệt và dùng chung quỹ thời gian chờ 3 giây cho toàn bộ hook đồng bộ trong một thao tác. Mọi lỗi hoặc quá thời gian đều rollback toàn bộ thao tác đó.
- **Ranh giới bảo mật**: hook chạy trong sandbox trên máy chủ, không có quyền truy cập hệ thống tệp hay gọi mạng tùy ý, nhưng mang quyền cơ sở dữ liệu cấp hệ thống trên các bảng ngoài hệ thống phê duyệt (thao tác ghi hàng loạt giới hạn tối đa 200 dòng). Việc viết hoặc nhập mã hook yêu cầu quyền rủi ro cao **Edit approval code** (`approvalFlows.flows/code`) — chỉ cấp cho quản trị viên hệ thống.

### Tác động của thu hồi và hủy yêu cầu lên dữ liệu nghiệp vụ

Khi yêu cầu agent tạm giữ ngân sách hoặc tồn kho lúc gửi và giải phóng nếu yêu cầu không được thông qua, cần phân biệt rõ giữa **Withdraw** (thu hồi) và **Cancel request** (hủy yêu cầu):

- **Withdraw**: người đề xuất rút yêu cầu về để chỉnh sửa. Yêu cầu chưa kết thúc nên hook "sau khi yêu cầu kết thúc" sẽ không chạy. Khi gửi lại, các hook trước/sau khi gửi sẽ chạy lại một lần nữa, vì vậy hãy nhắc agent tránh tạm giữ hạn mức hai lần.
- **Cancel request**: người đề xuất từ bỏ vĩnh viễn yêu cầu. Thao tác này kết thúc yêu cầu và chạy hook "sau khi yêu cầu kết thúc" một lần để giải phóng hạn mức đã tạm giữ (tương tự khi bị từ chối hoặc bị quản trị viên chấm dứt).

## Viết sự kiện cùng thao tác đọc và ghi dữ liệu nghiệp vụ

Hook phê duyệt thực thi trong sandbox bị giới hạn phía server, không có quyền truy cập hệ thống tệp hay mạng. Bạn có thể đọc hoặc ghi trực tiếp các bảng cơ sở dữ liệu chính qua `ctx.db.repository(...)`, ghi ngược ra cơ sở dữ liệu ngoài qua `outbox` trên Pro, hoặc đăng ký hàm server trong ứng dụng rồi gọi qua `ctx.fn` hay `ctx.enqueue`.

Đặt từng hook tại `approvals/<key>/hooks/<moment>.ts` và export mặc định `defineHook(...)` từ `@nocobase/app-plugin-approvals/hooks`. Hook chạy bên trong giao dịch cơ sở dữ liệu của thao tác phê duyệt hiện tại và rollback toàn bộ thao tác khi xảy ra lỗi.

```ts
// approvals/expense-claim/hooks/afterEnd.ts
import { defineHook } from '@nocobase/app-plugin-approvals/hooks';
import type { Values } from '../approval-env';

export default defineHook<Values, 'afterEnd'>({
  id: 'record-claim',
  title: 'hook.claim.title',
  description: 'hook.claim.description',
  kind: 'write',
  when: { outcome: ['approved'] },
  async run(ctx) {
    await ctx.db.repository('expenseRecords').createOne({
      values: {
        documentId: ctx.document.id,
        applicantId: ctx.document.applicant.id,
        title: ctx.values.title,
        amount: ctx.values.amount,
        spentOn: ctx.values.expenseDate,
      },
    });
  },
});
```

- **Siêu dữ liệu và kiểu**: giữ `id` duy nhất và ổn định; `title` và `description` là khóa bản dịch; `kind` là `validate`, `compute`, `write`, `function` hoặc `custom`. Các kiểu như `Values` được sinh từ `model.json` và `flow.json`; đặt các hàm tiện ích thuần dùng chung trong `lib/*.ts`.
- **Các mốc sự kiện**: hook chặn trước gồm `beforeStart` và `node.<key>.beforeAct` (có thể gọi `ctx.reject({ field, message })` hoặc tính toán các trường không cho sửa); hook hậu xử lý gồm `afterStart`, `node.<key>.afterEnter`, `node.<key>.afterAct`, `node.<key>.afterLeave` và `afterEnd`. Lọc `afterLeave`/`afterEnd` theo `outcome`, và `beforeAct`/`afterAct` theo `action`.
- **Tên kết quả khi thu hồi và khi hủy**: nhấn **Withdraw** chạy `afterLeave` của nút hiện tại với `outcome: 'cancelled'` mà không chạy `afterEnd`, và gửi lại sẽ chạy lại `beforeStart`/`afterStart`; nhấn **Cancel request** kết thúc yêu cầu và chạy `afterEnd` một lần với `outcome: 'withdrawn'`.
- **Truy cập cơ sở dữ liệu**: `ctx.db.repository(<table>)` hỗ trợ `findOne`, `findMany`, `count` và `exists`; hook hậu xử lý hỗ trợ thêm `createOne`, `updateMany`, `upsertOne`, `deleteMany` (gồm toán tử nguyên tử `{ increment }` / `{ decrement }`) và `ctx.writeBack(...)`. Thao tác ghi hàng loạt bắt buộc có bộ lọc và lỗi nếu khớp trên 200 dòng; không thể truy cập các bảng phê duyệt; ưu tiên dùng tên bảng tĩnh để hộp thoại kích hoạt của Pro không hiển thị `*`. Trên Pro, tra cứu kết nối, bảng và trường khả dụng qua `nocobase-app approvals data options --json`.

## Ghi ngược cơ sở dữ liệu bên ngoài và lời gọi ngoài

Khi ghi ra cơ sở dữ liệu bên ngoài hoặc gọi hệ thống ngoài (qua hàm server do lập trình viên đăng ký), hãy cho agent biết hành vi xử lý lỗi mà nghiệp vụ mong muốn:

| Yêu cầu nghiệp vụ | Cơ chế | Hành vi khi hệ thống ngoài lỗi | Phiên bản |
| --- | --- | --- | --- |
| Đọc hoặc ghi các bảng cơ sở dữ liệu chính của ứng dụng | Truy cập repository trong giao dịch | Rollback cùng thao tác phê duyệt | Community |
| Dịch vụ ngoài bắt buộc thành công mới cho phê duyệt đi tiếp | Hàm server đồng bộ | Chặn và rollback thao tác phê duyệt; người thao tác thấy thông báo lỗi | Community |
| Ghi ra cơ sở dữ liệu ngoài, hoặc thông điệp không được phép thất lạc | Ghi ngược ngoài / hàng đợi bất đồng bộ | Phê duyệt vẫn hoàn tất; tự thử lại 3 lần, sau đó hiển thị "External sync failed" trong nhật ký hoạt động để quản trị viên nhấn **Retry external sync** sau khi khôi phục | Pro |
| Thông báo ngoài theo kiểu nỗ lực tối đa, chấp nhận thất lạc | Lời gọi bất đồng bộ tùy chọn | Phê duyệt vẫn hoàn tất; chỉ thử một lần và ghi nhận lỗi, không có nút thử lại | Pro |

Trước khi kích hoạt một phiên bản có dùng hook, hãy rà soát các kết nối, bảng và thao tác mới thêm hoặc gỡ bỏ trong hộp thoại xác nhận trên Pro (hoặc tóm tắt diff của agent cục bộ). Nếu có mục nào hiển thị `*` (tên bảng động), hãy nhờ lập trình viên kiểm tra mã nguồn hook; [nhật ký kiểm toán](../server/audit-logs.md) ghi nhận đầy đủ các thao tác ghi thực tế lúc chạy.

- **Ghi ngược cơ sở dữ liệu bên ngoài (Pro)**: hook hậu xử lý có thể ghi vào nguồn dữ liệu bên ngoài sau commit qua `ctx.db.connection(...).outbox(...)`. Trước khi bật, xác minh: (1) mỗi cơ sở dữ liệu đích đã tạo và đăng ký bảng biên nhận `approvalHookReceipts` (khóa chính dạng chuỗi `id` dài ≥ 64 ký tự, cột số nguyên `affectedRows`); (2) tài khoản cơ sở dữ liệu của ứng dụng có đủ quyền CRUD trên bảng biên nhận, quyền tối thiểu trên các bảng nghiệp vụ đích và vượt qua kiểm thử rollback nguyên tử; (3) dịch vụ đồng thời (backend khóa chia sẻ), tác vụ nền và kênh truyền kiểm toán hoạt động bình thường. Mỗi lượt ghi thử tối đa 3 lần (chờ 1 giây, 2 giây); biên nhận đã xác nhận quá 30 ngày được dọn theo lô tối đa 100 dòng. Cách khai báo kết nối và lưu tệp đi kèm: xem [Tệp kết nối ngoài](definition.md#tệp-kết-nối-ngoài).
- **Gọi hàm đã đăng ký từ hook**: dùng `ctx.fn(...)` cho lời gọi đồng bộ (Community/Pro; lỗi hoặc quá thời gian sẽ rollback với mã `HOOK_FAILED`, không thể chặn bằng `try/catch`) và `ctx.enqueue(...)` cho phân phối bất đồng bộ sau commit (Pro, chỉ dùng trong hook hậu xử lý, tham số JSON thuần không chứa bí mật; thử lại 3 lần, sau đó quản trị viên nhấn **Retry external sync** hoặc chạy `nocobase-app approvals documents retry-external-sync <request ID> <retryId>`; `{ optional: true }` chỉ thử một lần và không có nút thử lại). Hook chặn trước chỉ được gọi các hàm `readOnly: true`.
- **Thời gian chờ và dữ liệu giả lập kiểm thử**: toàn bộ hook đồng bộ trong một thao tác (gồm cả `ctx.fn`) dùng chung quỹ thời gian **3 giây**; truy vấn đọc cơ sở dữ liệu ngoài giới hạn 1 giây (Pro); `ctx.enqueue` chạy ngoài quỹ thời gian này. `pnpm nocobase approvals test` giả lập hàm server qua `tests/fixtures/functions.json` (ví dụ `{ "finance.reserveBudget": { "result": null } }` hoặc `{ "error": "Unavailable" }`) và kiểm chứng lời gọi cùng thao tác ghi bằng `calls` và `writes`.

```ts
// approvals/expense-claim/hooks/afterEnd.ts
import { defineHook } from '@nocobase/app-plugin-approvals/hooks';
import type { Values } from '../approval-env';

export default defineHook<Values, 'afterEnd'>({
  id: 'settle-claim',
  title: 'hook.settle.title',
  description: 'hook.settle.description',
  kind: 'function',
  when: { outcome: ['approved'] },
  async run(ctx) {
    const claim = { documentId: ctx.document.id, amount: Number(ctx.values.amount) };
    await ctx.fn('finance.reserveBudget', claim);
    await ctx.enqueue('finance.recordClaim', claim); // Pro
    await ctx.enqueue('chat.announce', { text: `${ctx.values.title}: approved` }, { optional: true }); // Pro
  },
});
```

## Đăng ký hàm server cho sự kiện

Định nghĩa hàm bằng `defineApprovalFunction` và đăng ký vào `approvalFunctionsToken` bên trong `ServiceProvider.register()`:

- Dùng khóa `<namespace>.<name>` duy nhất toàn cục; khai báo `args` và `result` bằng Zod để kiểm tra hợp lệ lúc chạy và sinh kiểu dữ liệu cho hook khi build.
- Đặt `delivery` là `'sync'` (mặc định, cho `ctx.fn`), `'async'` (Pro, cho `ctx.enqueue` trong hook hậu xử lý) hoặc `'both'` (phân biệt qua `context.delivery`).
- Hook chặn trước chỉ được gọi các hàm `readOnly: true`. Các hàm có thao tác ghi dữ liệu đặt `readOnly: false` và nhận `transaction` trong đối số ngữ cảnh để tham gia chung giao dịch phê duyệt.
- Luôn đăng ký bên trong **`register()`**, tuyệt đối không đặt trong `boot()`: lệnh kiểm tra lúc build chỉ chạy qua `register()`, nên đăng ký trong `boot()` sẽ gây lỗi `HOOKS_UNKNOWN_FUNCTION`.

```ts
// server/providers/expense-policy.ts
import {
  approvalFunctionsToken,
  defineApprovalFunction,
} from '@nocobase/app-plugin-approvals/server';
import type { Application } from '@nocobase/app-server/application';
import { ServiceProvider } from '@nocobase/service-provider';
import { z } from 'zod';

const limits: Record<string, number> = { travel: 5000, meals: 2000, office: 1000 };

const limitFor = defineApprovalFunction({
  name: 'expense.limitFor',
  title: 'Expense limit',
  readOnly: true,
  args: z.object({ expenseType: z.string() }),
  result: z.object({ limit: z.number() }),
  run: (_context, { expenseType }) => ({ limit: limits[expenseType] ?? 0 }),
});

export default class ExpensePolicyProvider extends ServiceProvider<Application> {
  readonly name = 'app/expense-policy';

  override register(): void {
    this.app.container.resolve(approvalFunctionsToken).register(limitFor);
  }
}
```

Thêm provider vào `server/providers/index.ts` để hook có thể gọi `await ctx.fn('expense.limitFor', { expenseType })`. Hãy build lại ứng dụng mỗi khi chữ ký hàm thay đổi.

### Dịch vụ bên ngoài và tính lũy đẳng

Truyền `idempotencyKey` và `signal` từ ngữ cảnh hàm khi gọi các dịch vụ HTTP bên ngoài:

```ts
// server/providers/finance-service.ts
import {
  approvalFunctionsToken,
  defineApprovalFunction,
} from '@nocobase/app-plugin-approvals/server';
import type { Application } from '@nocobase/app-server/application';
import { ServiceProvider } from '@nocobase/service-provider';
import { z } from 'zod';

const claimSchema = z.object({ documentId: z.string(), amount: z.number() });

async function post(path: string, body: unknown, key: string, signal: AbortSignal): Promise<null> {
  const res = await fetch(new URL(path, process.env.FINANCE_URL), {
    method: 'POST',
    headers: { 'content-type': 'application/json', 'idempotency-key': key },
    body: JSON.stringify(body),
    signal,
  });
  if (!res.ok) throw Object.assign(new Error('Service refused'), { status: res.status });
  return null;
}

export default class FinanceServiceProvider extends ServiceProvider<Application> {
  readonly name = 'app/finance-service';

  override register(): void {
    const functions = this.app.container.resolve(approvalFunctionsToken);
    functions.register(
      defineApprovalFunction({
        name: 'finance.reserveBudget',
        title: 'Reserve budget',
        readOnly: false,
        timeoutMs: 1500,
        args: claimSchema,
        result: z.null(),
        run: ({ idempotencyKey, signal }, args) => post('/reservations', args, idempotencyKey, signal),
      }),
    );
    functions.register(
      defineApprovalFunction({
        name: 'finance.recordClaim',
        title: 'Record claim',
        delivery: 'async',
        readOnly: false,
        args: claimSchema,
        result: z.null(),
        run: ({ idempotencyKey, signal }, args) =>
          post('/claims', args, idempotencyKey, AbortSignal.any([signal, AbortSignal.timeout(20_000)])),
      }),
    );
  }
}
```

- **Thời gian chờ và hủy bỏ**: `timeoutMs` nhận giá trị từ 1–3000 ms; luôn chuyển tiếp `signal`. Các hàm `delivery: 'async'` thực thi sau commit và không có `db`, `transaction`, `setRefKey` hay `afterCommit` (lấy kết nối cơ sở dữ liệu mới từ container nếu cần), đồng thời nên kết hợp `AbortSignal.timeout(...)` trong phạm vi 5 phút cho các endpoint chậm.
- **Tính lũy đẳng**: chuyển tiếp `idempotencyKey` để dịch vụ từ xa khử trùng lặp trong cùng giao dịch. Nhiều lệnh `ctx.fn` trong cùng một hook dùng chung một khóa — hãy kèm chỉ số dòng khi lặp, và bổ sung khóa nghiệp vụ cho các lần thử lại `afterStart`.
- **Nhật ký lỗi**: gắn `status` vào lỗi được ném ra để nhật ký lỗi ghi lại mã trạng thái HTTP mà không ghi nội dung phản hồi. Lệnh `ctx.fn` trên Community hỗ trợ `afterCommit(...)` cho tác vụ hậu commit theo kiểu nỗ lực tối đa, nhưng không tự thử lại và không được dùng cho thông điệp không được phép thất lạc.
