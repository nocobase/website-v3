---
title: Thông báo
metaDescription: "Xây dựng năng lực thông báo phía server trong NocoBase 3: gọi notify(), send() và sendTransient() cùng theo dõi trạng thái phân phối, mở rộng mẫu thông báo (hỗ trợ sửa nội dung trực tuyến và biến thể theo từng kênh), và mở rộng kênh thông báo bằng ChannelInstance, defineConfigVariant và smsProviderRegistryToken."
---

Bản mẫu mặc định của NocoBase 3 tích hợp sẵn lõi thông báo và các kênh phổ biến gồm hộp thư trong ứng dụng, email, SMS, bot nhóm và thông báo đẩy trên trình duyệt. Phát triển phía server xoay quanh ba trọng tâm: **gửi thông báo và theo dõi trạng thái**, **mở rộng mẫu thông báo** và **mở rộng kênh thông báo**.

> [!TIP]
> Để cấu hình các kênh tích hợp sẵn, xem nhật ký gửi hoặc quản lý tùy chọn cá nhân trên giao diện quản trị, hãy xem [Thông báo](../../../manual/foundation/notifications.md). Để thành viên kết nối hộp thư cá nhân hoặc nhóm nhằm gửi và nhận luồng email, hãy xem [Thư tín](../../../manual/foundation/mail.md). Đối với mã xác minh SMS và liên kết số điện thoại, hãy ưu tiên plugin xác minh khi `@nocobase/app-plugin-verification` được cài đặt.

## Gửi thông báo và theo dõi trạng thái

Resolve `notificationServiceToken` (`@nocobase/app-plugin-notification/server`) từ container và chọn phương thức phù hợp với loại người nhận cùng mức độ nhạy cảm:

| Phương thức | Người nhận | Cơ chế phân phối và trường hợp sử dụng |
| --- | --- | --- |
| `notify(kind, input)` | ID người dùng trong ứng dụng | **Khuyến nghị**. Định tuyến theo chính sách mẫu thông báo và tùy chọn người dùng, tự thử lại bất đồng bộ qua [Tác vụ nền](jobs.md) và lưu nhật ký gửi |
| `send(input)` | Địa chỉ gốc hoặc webhook nhóm | Nhắm thẳng tới kênh được đặt tên; phù hợp cho email ngoài hệ thống, số điện thoại hoặc bot nhóm cố định |
| `sendTransient(input)` | Địa chỉ gốc | **Không lưu trữ, không xếp hàng đợi, không tự thử lại**. Chỉ sử dụng riêng cho thông tin xác thực nhạy cảm dùng một lần hoặc liên kết đăng nhập tạm thời |

```ts
import { notificationServiceToken } from '@nocobase/app-plugin-notification/server';

const notifications = app.container.resolve(notificationServiceToken);

// 1. Cho người dùng hệ thống: dùng mẫu thông báo (khuyến nghị)
await notifications.notify('orders.approved', {
  to: [order.ownerId],
  data: { orderNo: order.orderNo },
  target: { type: 'route', path: `/orders/${order.id}` },
  source: {
    type: 'orders',
    referenceId: order.id,
    label: order.orderNo,
    path: `/orders/${order.id}`,
  },
  idempotencyKey: `orders.approved:${order.id}:${order.version}`,
});

// 2. Cho địa chỉ bên ngoài hoặc bot nhóm cố định: gửi trực tiếp theo tên kênh
await notifications.send({
  idempotencyKey: `deploy:${releaseId}`,
  messages: {
    'ops-feishu': {
      title: 'Triển khai hoàn tất',
      text: `Phiên bản ${releaseTag} đã chính thức vận hành.`,
      target: { type: 'url', url: 'https://apps.example.com/deployments/42' },
    },
  },
});

// 3. Thông tin xác thực nhạy cảm dùng một lần: chỉ gửi trực tiếp trên bộ nhớ (tuyệt đối không dùng notify / send)
const [result] = await notifications.sendTransient({
  channel: 'system-sms',
  message: {
    to: '+8613800138000',
    template: 'code',
    params: { code: oneTimeCode },
  },
});
```

- **Lũy đẳng và bảo vệ chống xung đột**: các sự kiện trùng lặp phải tái sử dụng cùng một `idempotencyKey`. Dùng lại cùng khóa với người nhận, dữ liệu hoặc nội dung thông điệp đã thay đổi sẽ ném `NotificationIdempotencyConflictError` (`IDEMPOTENCY_KEY_CONFLICT`).
- **Liên kết sâu (deep link) và gắn nguồn gốc**: truyền đường dẫn tương đối trong ứng dụng vào `target` mà không kèm tiền tố gắn triển khai; khi `app.publicOrigin` được cấu hình, nền tảng sẽ tự dựng `targetUrl` đầy đủ cho mẫu email. `source.label` dùng để tìm kiếm và hiển thị trong nhật ký gửi; không đưa nó vào nội dung thông điệp.
- **Theo dõi trạng thái và thử lại**: xếp hàng đợi thành công không đồng nghĩa thông điệp đã tới nơi. Hãy theo dõi trạng thái phân phối qua `getByIdempotencyKey()`, `getNotification()` và `onStatusChanged()`. Chỉ các lượt gửi kết thúc ở trạng thái `failed` mới có thể thử lại bằng `retryDelivery({ deliveryId, reason })`; với kết quả `unknown` do hết thời gian chờ mạng, hãy xác minh kết quả ở hệ thống ngoài trước khi quyết định gửi lại.

## Mở rộng mẫu thông báo

**Mẫu thông báo (được gọi là `kind` trong mã nguồn và API)** được đăng ký bằng mã nguồn tại mô-đun sở hữu sự kiện nghiệp vụ. Sau khi đăng ký, chúng tự động xuất hiện trong **System settings › Notifications › Notification templates** và **Personal settings › Notifications**.

### 1. Đăng ký mẫu thông báo cơ bản

Trong `ServiceProvider.boot()`, resolve `notificationTemplateRegistryToken` (có bí danh `notificationKindRegistryToken`), gọi `register()` và gọi callback hủy đăng ký trả về trong `shutdown()`:

```ts
// server/providers/order-notifications.ts
import { ServiceProvider } from '@nocobase/service-provider';
import type { AppPluginApplication } from '@nocobase/app-server/plugins';
import { notificationTemplateRegistryToken } from '@nocobase/app-plugin-notification/server';

export class OrderNotificationProvider extends ServiceProvider<AppPluginApplication> {
  public readonly name = 'orders.notifications';
  private unregister?: () => void;

  public override boot(): Promise<void> {
    const registry = this.app.container.resolve(
      notificationTemplateRegistryToken,
    );
    this.unregister = registry.register({
      id: 'orders.approved',
      contributor: 'orders',
      category: 'Orders',
      categoryKey: 'orders',
      name: 'Order approved',
      trigger: 'Sent when an order is approved',
      recipients: 'Order owner',
      businessRule: 'Triggered every time an approval completes',
      locales: ['en-US', 'zh-CN'],
      languagePolicy: "Sent in the recipient's language, falling back to English by default",
      variables: [{ name: 'orderNo', description: 'Order number' }],
      channels: { 'in-app': 'required', email: 'on', 'web-push': 'off' },
      content: ({ locale, data, channelType, targetUrl }) => {
        const orderNo = String(data.orderNo);
        const link =
          channelType === 'email' && targetUrl ? `\n${targetUrl}` : '';
        if (locale === 'zh-CN') {
          return {
            title: `订单 ${orderNo} 已审批通过`,
            body: `订单 ${orderNo} 已通过审批，可继续后续处理。${link}`,
          };
        }
        return {
          title: `Order ${orderNo} approved`,
          body: `Order ${orderNo} has been approved and is ready for the next step.${link}`,
        };
      },
      sample: { orderNo: 'ORD-2026-0001' },
    });
    return Promise.resolve();
  }

  public override shutdown(): Promise<void> {
    this.unregister?.();
    this.unregister = undefined;
    return Promise.resolve();
  }
}
```

- **Yêu cầu đối với `content()` và `sample`**: `content()` phải là hàm thuần túy (chỉ trả về `{ title, body, html? }`, không truy vấn cơ sở dữ liệu hay gọi API bên ngoài). Bạn cũng bắt buộc cung cấp dữ liệu mẫu tổng hợp qua `sample` (hoặc cung cấp `render` / `applicationTemplate`); nếu không `register()` sẽ ném lỗi xác thực.
- **`categoryKey`**: dùng để lọc thông báo trong ứng dụng theo danh mục. Khi bỏ qua, giá trị được suy ra từ văn bản mặc định của `category`; hãy khai báo tường minh nếu nhãn hiển thị có thể thay đổi.

### 2. Kiểm soát chế độ định tuyến kênh và ngôn ngữ

Mẫu thông báo hỗ trợ ba chế độ khai báo kênh tùy theo kịch bản nghiệp vụ:

| Chế độ | Cú pháp `channelSelection` và `channels` | Trường hợp sử dụng |
| --- | --- | --- |
| **Theo tùy chọn người dùng (mặc định)** | Bỏ qua hoặc `'recipient'`, `channels: { 'in-app': 'required', email: 'on', 'web-push': 'off' }` | Thông báo người dùng tiêu chuẩn; `'required'` luôn gửi, `'on'` / `'off'` cho phép người dùng tự chỉnh, và **`in-app` luôn là bắt buộc** |
| **Do bên gửi chỉ định** | `channelSelection: 'sender'`, `channels: ['in-app', 'email']` | Kênh gửi được quyết định từng lần theo quy tắc nghiệp vụ hoặc nút quy trình; `notify()` yêu cầu truyền `channelTypes` và mẫu này không hiển thị trong tùy chọn cá nhân |
| **Chỉ hiển thị danh mục (catalog-only)** | `channels: () => [...]` kèm `render(locale, 'definition' \| 'sample', channelType?)` | Hướng tới email bên ngoài không có tài khoản người dùng (như lời mời tham gia); mã nghiệp vụ gọi trực tiếp `send()` trong khi giao diện quản trị hiển thị và xem trước mẫu |

Các trường hiển thị trên giao diện quản trị (`category`, `name`, `trigger`, `variables[].description`, `variables[].group`) nhận chuỗi thuần hoặc đối tượng `{ ns, key, defaultValue }` được dịch từ tài nguyên namespace tương ứng ở frontend theo ngôn ngữ giao diện hiện tại. Nếu một nội dung thông báo duy nhất gộp chung tất cả các ngôn ngữ đã khai báo, hãy đặt `localeMode: 'combined'`.

### 3. Bật chỉnh sửa nội dung trực tuyến trên giao diện quản trị (`applicationTemplate`)

Mặc định, nội dung mẫu đăng ký trong mã nguồn chỉ ở chế độ đọc. Để cho phép quản trị viên tinh chỉnh tiêu đề và nội dung, chèn biến và xem trước bản nháp trực tiếp tại **System settings › Notifications › Notification templates**, hãy cung cấp `applicationTemplate` khi đăng ký:

```ts
applicationTemplate: {
  byChannel: true, // Tùy chọn: lưu phiên bản riêng theo từng loại kênh + ngôn ngữ
  async read(locale, channelType) {
    // Trả về bản ghi đè đang lưu, nội dung mặc định tích hợp sẵn và số phiên bản (revision)
    const stored = await loadOverride('orders.approved', locale, channelType);
    return {
      revision: stored.revision,
      defaults: defaultText(locale, channelType),
      overrides: stored.overrides, // { title?, body? }
    };
  },
  async save(locale, overrides, revision, actor, channelType) {
    // Kiểm tra các biến giữ chỗ và lưu với khóa lạc quan theo revision
    if (!isValidPlaceholders(overrides)) return 'invalid';
    const updated = await saveOverride({
      id: 'orders.approved',
      locale,
      channelType,
      overrides,
      expectedRevision: revision,
      updatedBy: actor?.userId,
    });
    return updated ? 'saved' : 'conflict';
  },
  sample(locale, source, channelType) {
    // Thay dữ liệu mẫu tổng hợp vào source bằng cùng logic kết xuất (cho bản xem trước nháp)
    return renderWithData(source, { orderNo: 'ORD-2026-0001' }, channelType);
  },
}
```

- Xóa trống `title` hoặc `body` trên giao diện quản trị sẽ khôi phục nội dung mặc định tích hợp sẵn. Thao tác lưu từ quản trị viên gửi kèm `revision` để tránh ghi đè đồng thời; trả về `'conflict'` sẽ khiến API phản hồi mã HTTP `409`.
- Việc lưu trữ bản ghi đè và áp dụng lúc gửi thuộc trách nhiệm của mô-đun đóng góp mẫu: `content()` cần đọc bản ghi đè đã lưu (nếu có) trước khi kết xuất.

## Mở rộng kênh thông báo

Kênh thông báo tùy chỉnh đăng ký một lớp triển khai giao diện `ChannelInstance` với lõi thông báo mà không cần kế thừa lớp cơ sở trừu tượng nào. Runtime lõi sẽ tự động quản lý cache thực thể theo từng kênh, lập lịch hàng đợi, lease và thử lại.

### 1. Triển khai và đăng ký một kênh tùy chỉnh tối giản

Một kênh tùy chỉnh tối giản định nghĩa thuộc tính tĩnh `type`, tùy chọn phương thức đồng bộ `validateConfig()` và ba phương thức thực thể: `validateMessage()`, `prepare()` và `send()`:

```ts
// server/channels/team-webhook.ts
import {
  notificationExtensionRegistryToken,
  type ChannelConfig,
  type ChannelContext,
  type ChannelInstance,
  type ChannelPreparationInput,
  type ChannelSendInput,
  type ChannelSendResult,
  type ValidatedChannelMessage,
} from '@nocobase/app-plugin-notification/server';
import type { AppPluginApplication } from '@nocobase/app-server/plugins';
import { ServiceProvider } from '@nocobase/service-provider';

export interface TeamWebhookConfig extends ChannelConfig {
  readonly type: 'team-webhook';
  readonly endpoint: string;
  readonly apiKey: string;
}

export interface TeamMessage {
  readonly text: string;
}

export interface TeamRecipient {
  readonly webhook: true;
}

export class TeamWebhookChannel implements ChannelInstance<
  TeamMessage,
  TeamRecipient,
  TeamMessage
> {
  static readonly type = 'team-webhook';
  static readonly label = 'Team Webhook';

  static validateConfig(config: TeamWebhookConfig): void {
    const url = new URL(config.endpoint);
    if (url.protocol !== 'https:' || url.hostname !== 'hooks.example.com') {
      throw new Error('Webhook endpoint must use a trusted HTTPS domain.');
    }
    if (!config.apiKey?.trim()) {
      throw new Error('apiKey configuration is required.');
    }
  }

  constructor(
    private readonly context: ChannelContext,
    private readonly config: TeamWebhookConfig,
  ) {}

  validateMessage(
    input: unknown,
  ): ValidatedChannelMessage<TeamMessage, TeamRecipient> {
    const text =
      input && typeof input === 'object' ? Reflect.get(input, 'text') : null;
    if (typeof text !== 'string' || !text.trim()) {
      throw new Error('Message text must not be empty.');
    }
    return { message: { text: text.trim() }, recipients: [{ webhook: true }] };
  }

  async prepare({
    message,
  }: ChannelPreparationInput<TeamMessage, TeamRecipient>): Promise<TeamMessage> {
    return message;
  }

  async send({
    message,
    deliveryId,
    signal,
  }: ChannelSendInput<TeamMessage>): Promise<ChannelSendResult> {
    try {
      const res = await fetch(this.config.endpoint, {
        method: 'POST',
        redirect: 'error',
        signal,
        headers: {
          'content-type': 'application/json',
          authorization: `Bearer ${this.config.apiKey}`,
          'x-notification-delivery-id': deliveryId,
        },
        body: JSON.stringify(message),
      });
      await res.body?.cancel();
      if (res.ok) return { status: 'accepted' };
      if (res.status >= 400 && res.status < 500) {
        return {
          status: 'failed',
          disposition: res.status === 429 ? 'same_provider' : 'never',
          error: {
            code: res.status === 429 ? 'TEAM_RATE_LIMITED' : 'TEAM_REJECTED',
            category: res.status === 429 ? 'rate_limit' : 'provider',
            message: 'Webhook nhóm đã từ chối thông điệp.',
          },
        };
      }
      return {
        status: 'submission_unknown',
        error: { category: 'provider', message: 'Không nhận được xác nhận tiếp nhận rõ ràng.' },
      };
    } catch {
      return {
        status: 'submission_unknown',
        error: { category: 'network', message: 'Lỗi mạng; chưa xác định được kết quả gửi.' },
      };
    }
  }
}

// Đăng ký trong ServiceProvider.boot() (registerChannel / registerProvider cũ đã lỗi thời)
export class TeamChannelProvider extends ServiceProvider<AppPluginApplication> {
  public readonly name = 'app/team-channel';

  public override boot(): Promise<void> {
    this.app.container
      .resolve(notificationExtensionRegistryToken)
      .registerChannelType(TeamWebhookChannel);
    return Promise.resolve();
  }
}

// Bổ sung kiểu mô-đun để suy luận kiểu thông điệp chính xác
declare module '@nocobase/app-plugin-notification' {
  interface NotificationChannelSchemas {
    'team-webhook': {
      readonly message: TeamMessage;
      readonly recipient: TeamRecipient;
    };
  }
}
```

`send()` phải trả về một trong ba trạng thái bám sát phản hồi từ dịch vụ bên ngoài:

| Giá trị `status` trả về | Ý nghĩa | Hành vi thử lại |
| --- | --- | --- |
| `accepted` | Dịch vụ ngoài xác nhận tiếp nhận rõ ràng (có thể kèm `providerMessageId`) | Hoàn tất phân phối |
| `failed` | Bị từ chối rõ ràng hoặc chưa hề gửi đi; bắt buộc chỉ định `disposition` | `'same_provider'` thử lại theo chu kỳ cấu hình (tùy chọn `retryAfterMs`); `'never'` đánh dấu thất bại kết thúc ngay |
| `submission_unknown` | Yêu cầu có thể đã được gửi nhưng không nhận được xác nhận (như 5xx, hết thời gian chờ, ngắt kết nối) | **Không bao giờ tự thử lại**, ngăn gửi trùng lặp |

- **Ngữ cảnh và vòng đời**: `ChannelContext` cung cấp `channelName`, `container` (để resolve dịch vụ của host), `publicOrigin` và `publicBasePath`. Triển khai `initialize()` cho bước khởi tạo kết nối bất đồng bộ và `close()` để dọn tài nguyên riêng của kênh (tuyệt đối không đóng dịch vụ thuộc container của host). Chỉ khai báo `capabilities: { idempotency: { supported: true, retentionMs? } }` khi dịch vụ bên ngoài thực sự khử trùng lặp theo `deliveryId`.
- **An toàn thông tin lỗi**: giữ `error.code` là một định danh ổn định dài tối đa 64 ký tự; nhật ký chỉ lưu `code` và `category` (tuyệt đối không ghi thông tin xác thực, địa chỉ người nhận hay phản hồi thô từ bên thứ ba vào lỗi).

### 2. Tích hợp với mẫu thông báo và định tuyến người dùng (`resolveUsers` và `compose`)

Một kênh chỉ triển khai ba phương thức trên chỉ có thể được gọi trực tiếp qua `send()` theo tên kênh. Để mẫu thông báo có thể tự động định tuyến tới kênh này qua `notify()`, hãy bổ sung ba phương thức thực thể trên lớp kênh:

```ts
// Bổ sung cho kênh tùy chỉnh hướng tới người dùng trong ứng dụng:
async resolveUsers(
  userIds: readonly string[],
): Promise<ReadonlyMap<string, readonly ChatRecipient[]>> {
  // Tra cứu theo lô ID IM ngoài của từng người dùng; bỏ qua người dùng không có để framework ghi nhận no_recipient
  return lookupChatIds(this.context.container, userIds);
}

compose(
  content: NotificationContent,
  recipients: readonly ChatRecipient[],
): ChatMessage {
  // Ánh xạ tiêu đề / nội dung / target đã kết xuất sang cấu trúc thông điệp send() của kênh này
  return {
    to: recipients,
    title: content.title,
    text: content.body,
  };
}

recipientKey(recipient: ChatRecipient): string {
  // Định danh người nhận dùng để lọc và hiển thị đã che ẩn trong nhật ký gửi
  return recipient.chatUserId;
}
```

- Các kênh có đối tượng nhận cố định như bot nhóm không cần `resolveUsers()`; chỉ cần triển khai `compose(content)` là đủ để bật nút **Test send** trên trang cài đặt quản trị.

### 3. Tích hợp với giao diện cài đặt quản trị và hướng dẫn xử lý lỗi

Để quản trị viên có thể thêm, sửa, tự kiểm tra và xem hướng dẫn khắc phục lỗi của kênh tại **System settings › Notifications › Channels**, hãy bổ sung một biến thể cấu hình và siêu dữ liệu tĩnh cho lớp kênh.

Trước tiên, khai báo quyền ghi trường và che ẩn bí mật bằng `defineConfigVariant()` từ `@nocobase/app-server/config`, sau đó gắn vào `configVariants` của plugin:

```ts
import { defineConfigVariant } from '@nocobase/app-server/config';

export const teamWebhookVariant = defineConfigVariant({
  section: 'notification',
  group: 'channels.*',
  variant: 'team-webhook',
  fields: {
    enabled: { type: 'boolean', default: true, writable: true },
    endpoint: { type: 'string', required: true, writable: true },
    apiKey: { type: 'string', required: true, secret: true, writable: true },
  },
});
// Đăng ký trong defineServerPlugin({ ..., configVariants: [teamWebhookVariant] })
```

Tiếp theo, khai báo `fields` cho biểu mẫu quản trị (hỗ trợ `'text' | 'secret' | 'number' | 'switch' | 'select'`, kèm `optionsFrom` / `optionsWhere` để tham chiếu mục cấu hình khác như `auth.authenticators`), tóm tắt đã che ẩn qua `summarize()`, tự kiểm tra qua `diagnose()` và hướng dẫn xử lý lỗi qua `describeError()` trên lớp kênh:

```ts
static readonly fields: readonly NotificationSettingField[] = [
  { key: 'endpoint', label: 'Webhook URL', input: 'text', required: true },
  { key: 'apiKey', label: 'API Key', input: 'secret', required: true },
];

static summarize(config: TeamWebhookConfig): readonly ChannelConfigSummaryItem[] {
  return [
    { label: 'Endpoint', value: new URL(config.endpoint).origin },
    { label: 'API Key', value: '***', status: config.apiKey ? 'set' : 'unset' },
  ];
}

diagnose(): readonly ChannelIssue[] {
  // Kiểm tra nhẹ, không gây tác dụng phụ; blocksTest: true sẽ khóa nút gửi thử và hiển thị lý do
  return this.config.apiKey
    ? []
    : [{ message: 'Chưa cấu hình khóa API.', blocksTest: true }];
}

static describeError({ code }: ChannelErrorInput): ChannelErrorGuidance | undefined {
  if (code !== 'TEAM_RATE_LIMITED') return undefined;
  return {
    summary: 'Đã vượt quá giới hạn tần suất API bên ngoài',
    action: 'Hãy thử lại sau, hoặc liên hệ nhà cung cấp để nâng hạn mức cho webhook này.',
  };
}
```

### 4. Mở rộng gọn nhẹ: chỉ bổ sung nhà cung cấp SMS

Nếu bạn chỉ cần tích hợp thêm một nền tảng SMS ngoài Alibaba Cloud và Tencent Cloud, **bạn không cần viết cả một lớp kênh thông báo đầy đủ**. Hãy resolve `smsProviderRegistryToken` từ `@nocobase/app-plugin-notification-providers/sms` trong `ServiceProvider.boot()` để đăng ký nhà cung cấp của bạn và tái sử dụng toàn bộ cơ chế ánh xạ mẫu, tra cứu số điện thoại và che ẩn nhật ký của kênh `type: sms` tích hợp sẵn:

```ts
import {
  maskedSecret,
  smsProviderRegistryToken,
  SmsProviderError,
} from '@nocobase/app-plugin-notification-providers/sms';

this.app.container.resolve(smsProviderRegistryToken).register({
  service: 'acme',
  validate(options) {
    if (!options.apiKey) throw new Error('acme.apiKey is required.');
  },
  summarize: (options) => [
    {
      label: 'API Key',
      value: maskedSecret(options.apiKey),
      status: options.apiKey ? 'set' : 'unset',
    },
  ],
  create: (options) => ({
    async send({ phone, templateId, params, signName, signal }) {
      const ok = await callAcmeSms({
        apiKey: String(options.apiKey),
        phone,
        templateId,
        params,
        signName,
        signal,
      });
      if (!ok) throw new SmsProviderError('SMS_REJECTED');
      return { messageId: 'msg_123' };
    },
  }),
});
```

Sau khi đăng ký, cấu hình `type: sms`, `service: acme` và khối tùy chọn `acme:` tương ứng trong `config.yml`. Nhà cung cấp SMS tùy chỉnh tuyệt đối không được ghi log hay đưa `params` vào thông báo lỗi, vì chúng có thể chứa mã xác minh.

## Các điểm mở rộng nâng cao và ràng buộc lúc chạy

### Các điểm mở rộng tùy chọn bổ sung

- **Trình gửi email giao dịch dùng chung (`mailSenderFactoryToken`, `@nocobase/app-server/mailers`)**: khi bạn cần gửi email giao dịch trực tiếp ở tầng thấp mà không qua hàng đợi thông báo hay nhật ký gửi, gọi `factory.create(name?)` để nhận một `MailSender` riêng tự động nạp lại nóng theo cấu hình `mailers` (bên gọi chịu trách nhiệm gọi `close()`).
- **Danh bạ người dùng tùy chỉnh**: khi thay thế các plugin người dùng hoặc xác minh mặc định, hãy gắn `notificationUserLocalesToken` (cung cấp ngôn ngữ người nhận cho `notify()`) hoặc `userPhoneDirectoryToken` (phân giải số điện thoại định dạng E.164 đã xác minh cho kênh SMS).
- **Hook Web Push phía server (`webPushServiceToken`)**: đăng ký `beforeSend(name, hook)` để thực hiện phân quyền nghiệp vụ hoặc chặn gửi khi đang mở ở tiền cảnh trước mỗi lượt phát (nếu thông điệp chỉ định một hook chưa đăng ký, hệ thống từ chối an toàn theo nguyên tắc fail-closed), và `afterSubscribe(name, hook)` để chạy khởi tạo sau khi lưu đăng ký trình duyệt.
- **Điểm mở rộng đi kèm ở frontend**: để thêm biểu tượng kênh tùy chỉnh, gợi ý gửi thử hoặc mục tùy chọn riêng trên giao diện, hãy dùng `notificationChannelTypesToken` và `notificationPreferenceSectionsToken` từ `@nocobase/app-plugin-notification/client`. Để tùy biến thẻ chi tiết hộp thư trong ứng dụng hoặc nguồn tác vụ chờ cho các mẫu, hãy dùng `inboxRenderersToken` và `inboxSourcesToken` từ `@nocobase/app-plugin-notification-in-app/client` kết hợp với topic thời gian thực `notifications:in-app` từ `@nocobase/app-plugin-notification-in-app/realtime`.

### Ràng buộc tích hợp và vận hành

- **Thứ tự đăng ký plugin**: trong `server/plugins.ts`, `@nocobase/app-plugin-notification/server` **phải xuất hiện trước tất cả các plugin kênh**, và bộ thực thi [Tác vụ nền](jobs.md) của host phải sẵn sàng.
- **Ranh giới cập nhật trực tuyến so với khởi động lại**: `notification.channels.**` (trong đó `inbox` được bảo vệ và không thể xóa), `notification.retry.*` và `notification.rateLimits.*` có hiệu lực ngay không cần khởi động lại. **`notification.jobs` (chọn backend tác vụ nền dùng để gửi thông báo) không cho phép ghi trực tuyến và yêu cầu khởi động lại sau khi thay đổi.**
- **Phân quyền và eject**: plugin lõi đăng ký tài nguyên cài đặt `notification` với ba hành động: `read`, `manage` (nhạy cảm) và `configure` (nhạy cảm). Khi cần tùy biến sâu các route hoặc trang tích hợp sẵn, chạy `pnpm nocobase plugin eject notification` để tách mã nguồn theo nhu cầu.

## Tài liệu liên quan

- [Tác vụ nền](jobs.md): bộ thực thi và thiết lập đa instance Redis bản Enterprise đứng sau việc gửi thông báo bất đồng bộ và thử lại có giới hạn
- [Thời gian thực](realtime.md): tín hiệu làm mới WebSocket cập nhật trực tiếp số thông báo chưa đọc trong hộp thư ứng dụng
- [Cấu hình](configuration.md): `defineConfigVariant`, che ẩn bí mật và cập nhật cấu hình trực tuyến
- [Phân quyền](authorization.md): kiểm soát truy cập đối với tài nguyên cài đặt `notification`
- [Đa ngôn ngữ](i18n.md): kết xuất thông báo phía server và tài nguyên ngôn ngữ phía client
- [Service tokens](../../reference/service-tokens.md): tra cứu nhanh đường dẫn import cho các service token thông báo và gửi thư
- [Thông báo](../../../manual/foundation/notifications.md): hướng dẫn quản trị viên thiết lập kênh tích hợp sẵn, xem trước mẫu, nhật ký gửi và tùy chọn cá nhân
- [Thư tín](../../../manual/foundation/mail.md): plugin đồng bộ hộp thư độc lập cho các luồng email cá nhân và nhóm
