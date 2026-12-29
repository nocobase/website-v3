---
title: Phát triển mở rộng
metaDescription: "Mở rộng Phê duyệt NocoBase 3 trong mã nguồn ứng dụng hoặc plugin: lối vào trung tâm phê duyệt, thao tác tùy chỉnh, sự kiện thông báo tùy chỉnh, nút luồng tùy chỉnh và điều khiển chứng từ bằng mã nguồn."
---

Ngoài tệp gói phê duyệt, hook dữ liệu nghiệp vụ và trang biểu mẫu tùy chỉnh, ứng dụng hoặc plugin có thể tùy biến lối vào trung tâm phê duyệt, bổ sung thao tác và sự kiện thông báo tùy chỉnh, đăng ký loại nút luồng tùy chỉnh cũng như khởi tạo hoặc chấm dứt chứng từ phê duyệt bằng mã nguồn.

## Tùy biến lối vào trung tâm phê duyệt và tái sử dụng component

Mặc định, trung tâm phê duyệt (`/approvals`) hiển thị trên menu chính kèm số lượng tác vụ chờ xử lý:

- Ẩn mục trên menu chính trong `client/config/app-menu.ts` bằng `hide('@nocobase/app-plugin-approvals:approvals')`.
- Hiển thị nút huy hiệu số tác vụ chờ trên thanh tiêu đề bằng cách thêm `headerAction('approval-flows-todo')` trong `client/config/header-menu.ts`.
- Tái sử dụng `ApprovalTaskBoxView` và `useTaskCounts` từ `@nocobase/app-plugin-approvals/client` bên trong các trang tùy chỉnh mà không cần ghi đè trang hay route phê duyệt tích hợp sẵn.

## Thao tác phê duyệt tùy chỉnh

Khi các thao tác tích hợp sẵn chưa đủ đáp ứng — ví dụ cho phép tài chính đặt câu hỏi cho người rà soát ở bước trước mà không cần trả yêu cầu về — hãy mở rộng phê duyệt theo ba bước (hỗ trợ trên cả Community và Pro): đăng ký thao tác phía server, đăng ký nút phía client và bật nó trong phiên bản phê duyệt. Xem ứng dụng mẫu chạy được tại [approvals-expense-claim](https://github.com/nocobase/docs-examples-v3/tree/3123e46257239b0e93dac66ae5ea7091bddb4d24/apps/approvals-expense-claim).

![Tài chính chọn một người rà soát ở bước trước và nhập câu hỏi trong hộp thoại thao tác tùy chỉnh ngay trong không gian làm việc hai cột](https://static-docs.nocobase.com/v3/manual/foundation/approvals/custom-action-dialog-20261225.webp)

![Sau khi quản lý phản hồi, phần trao đổi hiển thị trong dòng thời gian hoạt động ở bên phải](https://static-docs.nocobase.com/v3/manual/foundation/approvals/custom-action-activity-20261225.webp)

### Đăng ký thao tác phía server

Gọi `registerApprovalAction` bên trong `boot()` của server provider (đăng ký trước mọi sự kiện thông báo cần thiết bằng `registerApprovalNoticeEvent`):

```ts
// server/providers/expense-feedback.ts (trích từ ứng dụng mẫu)
import type { Application } from '@nocobase/app-server/application';
import {
  ApprovalFlowsError,
  registerApprovalAction,
  registerApprovalNoticeEvent,
  type ApprovalActionContext,
} from '@nocobase/app-plugin-approvals/server';
import { ServiceProvider } from '@nocobase/service-provider';
import { z } from 'zod';

function earlierReviewers(context: ApprovalActionContext): string[] {
  return [
    ...new Set(
      context.tasks
        .filter(
          (t) =>
            t.kind !== 'cc' &&
            t.nodeKey !== context.node.key &&
            t.status !== 'pending' &&
            !t.auto &&
            t.assigneeId &&
            t.assigneeId !== context.actorId &&
            context.participants.has(t.assigneeId),
        )
        .map((t) => t.assigneeId as string),
    ),
  ];
}

export default class ExpenseFeedbackProvider extends ServiceProvider<Application> {
  readonly name = 'app/expense-feedback';

  override async boot(): Promise<void> {
    await registerApprovalNoticeEvent(this.app, {
      event: 'expense.infoRequested',
      context: 'cc',
      contributor: 'approvals-expense-claim',
      contributorLabel: 'Expense claims',
      name: 'Information requested',
      trigger: 'A finance reviewer asks you about a claim',
      recipients: 'The earlier reviewer who was asked',
      locales: ['en-US'],
      variables: [],
      defaults: () => ({
        title: '{{actor.nickname}} asks about “{{document.title}}”',
        body: '{{actor.nickname}} needs more information about {{approval.name}} “{{document.title}}”. Open it to answer: {{document.url}}',
      }),
    });

    registerApprovalAction(this.app, {
      key: 'expense.requestInfo',
      label: { 'en-US': 'Request info', 'zh-CN': '请求补充说明' },
      target: 'task',
      nodes: ['approve'],
      roles: ['assignee'],
      statuses: ['running'],
      bumpRevision: false,
      schema: z.strictObject({
        recipientId: z.string().min(1),
        comment: z.string().trim().min(1).max(2000),
      }),
      available: (ctx) => earlierReviewers(ctx).map((userId) => ({ id: userId, userId })),
      execute: (ctx, input) => {
        if (!earlierReviewers(ctx).includes(input.recipientId)) {
          throw new ApprovalFlowsError('INVALID_ARGUMENT', 'Ask someone who reviewed an earlier step.');
        }
        return {
          data: { recipientId: input.recipientId, comment: input.comment },
          notify: { event: 'expense.infoRequested', userIds: [input.recipientId], comment: input.comment },
        };
      },
    });
  }
}
```

| Tùy chọn | Mô tả |
| --- | --- |
| `key` / `label` | Khóa duy nhất có không gian tên và nhãn đa ngôn ngữ |
| `target` | `task` (tác vụ của người dùng hiện tại) hoặc `document` (toàn bộ yêu cầu) |
| `nodes` / `roles` / `statuses` | Loại nút áp dụng (`approve` / `handle`), vai trò (`applicant` / `assignee` / `cc` / `admin`) và trạng thái yêu cầu |
| `bumpRevision` | Có tăng số `revision` của yêu cầu khi thực thi hay không (yêu cầu người gọi truyền đúng revision lúc mở) |
| `schema` | Lược đồ Zod kiểm tra đầu vào của thao tác |
| `available` | Hàm thuần tùy chọn trả về tính khả dụng hoặc danh sách lựa chọn; danh sách rỗng sẽ ẩn nút |
| `execute` | Kiểm tra lại đầu vào và trả về `data` hiển thị công khai trên dòng thời gian cùng `notify` tùy chọn; không được sửa tác vụ/định tuyến hay tạo tác động phụ ra ngoài (các lượt precheck sẽ rollback) |
| `switchKey` | Khóa tùy chọn dùng chung công tắc cấp nút với một thao tác đi cặp (ví dụ Answer dùng chung công tắc của Request info) |

> [!NOTE]
> Khi đăng ký từ một provider của ứng dụng, không gọi hủy đăng ký trong `shutdown()`: các đăng ký sẽ tự giải phóng cùng container ứng dụng, và hủy đăng ký sớm sẽ khiến `approvals test` không phát hiện được các thao tác đã đăng ký.

### Đăng ký nút phía client

Gọi `registerApprovalActionButton` trong `register()` phía client với `key` khớp nhau:

```ts
import { registerApprovalActionButton } from '@nocobase/app-plugin-approvals/client';
import { AnswerInfoForm, RequestInfoActivity, RequestInfoForm } from './expense-feedback-forms.js';

registerApprovalActionButton({
  key: 'expense.requestInfo',
  label: { 'en-US': 'Request info', 'zh-CN': '请求补充说明' },
  position: 'taskMore',
  form: RequestInfoForm,
  activity: RequestInfoActivity,
});
registerApprovalActionButton({
  key: 'expense.answerInfo',
  label: { 'en-US': 'Answer request', 'zh-CN': '回复补充说明' },
  position: 'header',
  form: AnswerInfoForm,
});
```

`position` nhận một trong các giá trị `task`, `taskMore` hoặc `header`. Bỏ qua `form` để dùng ô nhập nhận xét mặc định; cung cấp `form` tùy chỉnh khi cần hiển thị danh sách lựa chọn từ `available`, và `activity` để tùy biến cách hiển thị trên dòng thời gian.

### Bật trong phiên bản phê duyệt và kiểm thử

Bật thao tác dưới `actions.extensions` trên nút đích trong `flow.json` (hoặc trong mục Allowed actions của trình thiết kế bản Pro; thao tác đi cặp dùng `switchKey` không cần khai báo mục riêng):

```json
{
  "key": "fin",
  "type": "approve",
  "name": "node.fin",
  "assignee": { "type": "env" },
  "actions": {
    "return": ["applicant", "previous"],
    "extensions": { "expense.requestInfo": true }
  }
}
```

Chạy `pnpm nocobase approvals check` (không có `--offline`) để xác minh thao tác đã được đăng ký và hợp lệ với loại nút đó (thao tác chưa đăng ký sẽ không vượt qua kiểm tra). Trong `tests/*.test.json`, kiểm thử thao tác tùy chỉnh bằng `executeAction` (tham chiếu người dùng qua `{ "$user": "mike" }` và sự kiện đã lưu qua `{ "$event": "request" }`); vì `pnpm nocobase approvals test` khởi chạy ứng dụng để nạp các phần mở rộng, hãy chạy `pnpm nocobase config init` trước.

### Gọi qua HTTP API

Chi tiết yêu cầu liệt kê các thao tác tùy chỉnh khả dụng trong `actions.extensions`:

- **Kiểm tra trước (Precheck)**: `POST /api/approvalFlows/documents/{id}/precheck` với `event: "extension"`, `key`, `input`, ID tác vụ (với đích `task`) và revision hiện tại.
- **Thực thi**: thay `event` bằng một `requestId` lũy đẳng duy nhất. Gửi lại cùng `requestId` sẽ trả về chi tiết hiện tại kèm header `Idempotency-Replayed: true`.

## Sự kiện thông báo tùy chỉnh

Đăng ký các sự kiện thông báo phê duyệt tùy chỉnh (như nhắc quá hạn hoặc thông báo cho thao tác tùy chỉnh) trong `boot()`:

```ts
import { registerApprovalNoticeEvent } from '@nocobase/app-plugin-approvals/server';

this.handle = await registerApprovalNoticeEvent(this.app, {
  event: 'expense.overdue',
  context: 'todo', // Kế thừa ngữ nghĩa vai trò người nhận từ sự kiện tích hợp sẵn
  contributor: 'expense-plugin',
  contributorLabel: 'Expense',
  name: 'Claim overdue',
  trigger: 'A claim exceeds its review SLA',
  recipients: 'Current reviewer',
  locales: ['en-US'],
  variables: [],
  defaults: () => ({
    title: 'Overdue: {{document.title}}',
    body: 'Please review {{document.title}}: {{document.url}}',
  }),
});
```

Các sự kiện đã đăng ký sẽ tự động xuất hiện trong mẫu thông báo hệ thống và trình thiết kế bản Pro. Sau khi giao dịch nghiệp vụ của bạn commit, gọi `handle.notify({ documentId, taskId, factId, variables })` (truyền `taskId` cho sự kiện phạm vi tác vụ, bỏ qua cho sự kiện gửi người đề xuất và dùng lại `factId` khi thử lại); hệ thống Phê duyệt sẽ tự phân giải người nhận, các bản ghi đè của phiên bản đã khóa, ngôn ngữ, trường được phép xem và kênh gửi. Gọi `handle.unregister()` trong `shutdown()`.

## Nút luồng tùy chỉnh

Ngoài bốn loại nút tích hợp sẵn `approve`, `handle`, `branch` và `cc`, các plugin có thể đăng ký loại nút luồng tùy chỉnh (bước plugin) như kiểm tra tuân thủ bên ngoài hoặc luồng con lồng nhau. Đăng ký cùng một `type` ở cả server và client trước khi nhập quy trình phê duyệt, và giữ cả hai đăng ký luôn được nạp trong suốt vòng đời các phiên bản có sử dụng chúng.

### Định dạng cấu hình nút

Trong `flow.json`, một bước plugin dùng các khóa chuẩn `key`, `name` cùng `description` tùy chọn, và lưu cấu hình riêng của plugin trong `config`. Không thêm cột vào `permissions.json` hay mục vào `env.json` trừ khi loại nút có khai báo `envUsers`:

```json
{
  "type": "verification",
  "key": "vendor",
  "name": "Verify vendor",
  "config": "Procurement"
}
```

### Đăng ký phía server và tiếp tục thực thi

Trong `ServiceProvider.register()` phía server của plugin (sau khi Approvals đăng ký các dịch vụ của mình), resolve `approvalExtensionsToken` từ `@nocobase/app-plugin-approvals/server/tokens` và gọi `registry.nodeTypes.set(type, definition)`. Tiếp tục các nút đang chờ sau đó thông qua `kernel.resumeNode(...)` của `approvalEngineToken`:

```ts
import {
  approvalEngineToken,
  approvalExtensionsToken,
} from '@nocobase/app-plugin-approvals/server/tokens';

// 1. Đăng ký loại nút một lần cho mỗi ứng dụng trong Provider.register()
const registry = app.container.resolve(approvalExtensionsToken);
registry.nodeTypes.set('verification', {
  type: 'verification',
  schema: { type: 'string', minLength: 1 },
  outcomes: ['verified', 'unconfirmed'],
  resultFields: () => ({ score: 'number' }),
  compile: (team) => String(team).trim(),
  async preview(team) {
    return { description: String(team), outcome: 'verified', values: { score: 90 } };
  },
  async enter({ db, nodeRun, compiled, afterCommit }) {
    await saveVerification(db, String(nodeRun.id), compiled);
    afterCommit(() => notifyTeam(String(nodeRun.id)));
    return { kind: 'wait' };
  },
  async leave({ db, nodeRun }, reason) {
    await closeVerification(db, String(nodeRun.id), reason);
  },
  async view(run, viewer) {
    return visibleVerification(String(run.id), viewer.id);
  },
});

// 2. Tiếp tục một bước bất đồng bộ khi công việc bên ngoài hoàn tất (dùng lại requestId khi thử lại)
const { kernel } = app.container.resolve(approvalEngineToken);
await kernel.resumeNode({
  nodeRunId,
  requestId,
  result: { kind: 'complete', outcome: 'verified', values: { score: 90 } },
});
```

Các hợp đồng chính:

- **Kiểm tra hợp lệ và biểu thức phía sau**: kiểm tra `config` qua JSON Schema `schema` và hàm `check(config, context)` tùy chọn (có quyền đọc `context.flow` và `context.documentModel`). Khai báo `outcomes` và `resultFields(config)` để các nhánh sau đánh giá được `steps.vendor.outcome == "verified"` và `steps.vendor.values.score >= 80`.
- **Kết quả đồng bộ và bất đồng bộ**: thực hiện mọi thao tác ghi cơ sở dữ liệu bên trong `enter` và `leave` bằng giao dịch `db` được truyền vào, đồng thời lập lịch công việc bên ngoài qua `afterCommit` hoặc outbox. Nút đồng bộ trả thẳng kết quả cuối cùng từ `enter`; nút chờ trả về `{ kind: 'wait' }` và kết thúc qua `kernel.resumeNode`. Kết quả hỗ trợ `complete`, `reject`, `return` và `cancel` (kết thúc yêu cầu ở trạng thái `withdrawn`); hoàn tất bình thường gọi `leave(..., 'completed')`, còn thu hồi hoặc chấm dứt gọi `leave(..., 'cancelled')`.
- **Ghi ngược trường tin cậy (`save`)**: kết quả `complete` có thể kèm `save: { ... }` để cập nhật trường chứng từ và tiêu đề trong cùng giao dịch. **`save` là dữ liệu tin cậy** — nó bỏ qua quyền ghi trường và kiểm tra quyền sở hữu tệp đính kèm, vì vậy hãy kiểm tra phân quyền và tạo dữ liệu cập nhật chặt chẽ ở phía server.
- **Hiển thị theo người xem và lý do đa ngôn ngữ**: chỉ trả về dữ liệu mà người xem được phép thấy từ `view(run, viewer)` (hiển thị phía client dưới `node.pluginView`). Ưu tiên dữ kiện `cause` có cấu trúc thay vì `comment` thuần để `view` và `describe(run, { userId, locale })` điều chỉnh câu chữ theo từng người nhận mà không làm lộ thông tin hạn chế.
- **Nhân sự theo môi trường và theo dõi thu hồi**: khai báo `envUsers: { requiredWhen: { ... } }` để lưu nhân sự theo môi trường trong `env.json` dưới `nodes.<key>.users` (ID đã phân giải được truyền vào `compile`); cài đặt `hasProcessed(db, nodeRun)` để công việc bên ngoài được tính là hành động đầu tiên theo quy tắc thu hồi.
- **Loại nút bị thiếu và kiểm thử**: phiên bản tham chiếu loại nút chưa đăng ký sẽ không thể kích hoạt, và yêu cầu đang chạy sẽ tạm dừng nếu đi tới loại nút bị thiếu. Ca kiểm thử của gói mô phỏng việc tiếp tục bằng `{"action": "resumeNode", "node": "vendor", "result": ...}`.

### Đăng ký phía client và mở rộng slot giao diện

Import `ApprovalClientNodeType`, `ApprovalSlotContext` và `useApprovalSlots` từ `@nocobase/app-plugin-approvals/client` rồi ghép nối lên các slot hiện có thông qua `ApprovalSlotContext.Provider`:

```tsx
import {
  ApprovalSlotContext,
  useApprovalSlots,
  type ApprovalClientNodeType,
} from '@nocobase/app-plugin-approvals/client';
import { BadgeCheck } from 'lucide-react';

const verificationNode: ApprovalClientNodeType = {
  type: 'verification',
  icon: BadgeCheck,
  name: 'Vendor verification',
  description: 'Confirm vendor eligibility',
  defaultConfig: () => 'Procurement',
  summary: (team) => String(team),
  tags: () => ['External check'],
  Settings: ({ config, readOnly, onChange }) => (
    <input
      aria-label='Team'
      value={String(config)}
      readOnly={readOnly}
      onChange={(e) => onChange?.(e.target.value)}
    />
  ),
  activity: (event) => String(event.data.outcome ?? 'Verification requested'),
  step: (node) => String(node.pluginView ?? node.description ?? 'Vendor verification'),
};

export function VerificationSlotsProvider({ children }: { children: React.ReactNode }) {
  const base = useApprovalSlots();
  return (
    <ApprovalSlotContext.Provider
      value={{
        ...base,
        nodeTypes: [...base.nodeTypes, verificationNode],
      }}
    >
      {children}
    </ApprovalSlotContext.Provider>
  );
}
```

- Thay `activity` bằng `timelineRow({ document, event, last, view, node })` để kiểm soát hoàn toàn sắc thái dòng thời gian, huy hiệu hoặc thao tác quản trị; cài đặt `returnReason(node)` để hiển thị lý do một bước trả yêu cầu về.
- Các bước có khai báo `envUsers` cũng nên cài đặt `people(config)` để danh sách nút và bước kiểm tra thiếu nhân sự nhận diện đúng điều kiện của chúng.
- Bên cạnh `nodeTypes`, `ApprovalSlotContext` hỗ trợ `documentBanners`, `documentBadges`, `confirmations`, `adminQueues` và `deleteDialog`.

## Khởi tạo hoặc chấm dứt chứng từ bằng mã nguồn

Mã nguồn phía server đáng tin cậy có thể khởi tạo hoặc chấm dứt yêu cầu và hủy bỏ bản nháp do plugin tạo ra thông qua `kernel` của `approvalEngineToken` (xác thực và phân quyền người gọi trước, đồng thời truyền một `requestId` lũy đẳng ổn định và nhãn `source` an toàn để hiển thị):

```ts
const { kernel } = app.container.resolve(approvalEngineToken);

const { documentId } = await kernel.startDocument({
  key: 'equipment',
  applicantId,
  requestId,
  submit: false,
  values: { item: 'Laptop' },
  source: 'Procurement',
});

await kernel.terminateDocument({
  documentId,
  requestId: stopId,
  reason: 'Order canceled',
  source: 'Procurement',
});
```

- Truyền `submit: true` để gửi ngay lập tức. `skipEnabled`, `skipInitiator`, `skipDraft` và `trustedValues` là các cờ chỉ dành cho server (không bao giờ được đặt bởi HTTP client); truyền `versionId` và `revision` để tránh dùng nhầm định nghĩa cũ và truyền `onCreated(db, documentId)` để lưu liên kết của plugin trong cùng giao dịch.
- Hủy bỏ bản nháp của plugin bằng `kernel.deleteDraft({ documentId, source, onDelete })` để dọn bản ghi plugin một cách nguyên tử trước khi commit.

### Bảo vệ xóa và lắng nghe trạng thái kết thúc

Để ngăn xóa các quy trình phê duyệt đang được tham chiếu hoặc phản ứng với các trạng thái kết thúc, đăng ký `registry.beforeDeleteFlow.add(async (db, key) => ...)` và `registry.onDocumentEnd.add(async ({ documentId, actorId, status }) => ...)` trên `approvalExtensionsToken` (đảm bảo các handler `onDocumentEnd` có tính lũy đẳng).
