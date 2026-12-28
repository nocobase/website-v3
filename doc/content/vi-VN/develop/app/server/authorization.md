---
title: Phân quyền
metaDescription: "Khai báo thống nhất quyền tài nguyên và hành động trong NocoBase 3 với @nocobase/app-plugin-authorization, gắn policy Repository đơn bảng và đa bảng, cấu hình bốn lớp quy tắc dữ liệu, kiểm soát truy cập API key và Agent, đồng thời mở rộng vai trò, chủ thể và kiểm tra tĩnh."
---

NocoBase 3 tách biệt "được phép vào trang" với "được phép gọi endpoint và thao tác trên từng dòng, từng trường dữ liệu cụ thể" trong cùng một mô hình phân quyền thống nhất. Việc đánh giá quyền do `@nocobase/authorization` và `@nocobase/app-plugin-authorization` đảm nhiệm, trong khi các quy tắc dữ liệu cấp dòng phát huy hiệu lực phối hợp thông qua ba plugin quy tắc dữ liệu được cài đặt sẵn.

> [!TIP]
> Để quản lý vai trò, bộ quyền và quy tắc dữ liệu trên giao diện quản trị, hãy xem [Vai trò và phân quyền](../../../manual/foundation/roles-and-permissions.md). Về xác minh danh tính máy chủ và bốn tầng guard đăng nhập, xem [Xác thực](authentication.md). Về guard route phía frontend và hiển thị nút bằng `useCan()`, xem [Xác thực và phân quyền](../client/auth.md).

## Mô hình cốt lõi và kết nối cấu hình

### Quyền truy cập trang, quyền hành động và bốn danh tính bên gọi

Hệ thống phân quyền xoay quanh hai kiểu tham chiếu (từ `@nocobase/authorization/core`):

- **Quyền truy cập trang (`pageAccess('<key>')`)**: Kiểm soát hiển thị menu và truy cập route phía frontend (`page:<key>/access`), và **không bao giờ tự cấp bất kỳ quyền API dữ liệu nào phía backend**.
- **Quyền hành động (`actionAccess('<resource>', '<action>')`)**: Kiểm soát hành động nghiệp vụ phía máy chủ, bảng dữ liệu được phép đọc và ghi, danh sách trường cho phép (allowlist) và phạm vi dữ liệu cấp dòng.

Mỗi bản khai báo hành động được diễn giải theo ba chiều: phân vùng sở hữu (`surface`: `app`, `settings` hoặc portal `portalSurface(id)`), gắn kết bảng dữ liệu (`collection` / `collections`) và mức độ rủi ro (`risk`: `normal`, `sensitive`, `high`). Quyền hiệu lực của bốn loại danh tính bên gọi được đánh giá như sau:

| Loại danh tính | Quy tắc đánh giá quyền | Ranh giới trọng yếu |
| --- | --- | --- |
| **Phiên đăng nhập người dùng thật** | Hợp của tất cả bộ quyền vai trò được gán kết hợp bốn lớp quy tắc dữ liệu | Nắm giữ vai trò được bảo vệ `root` sẽ bỏ qua bốn lớp quy tắc dữ liệu (nhưng vẫn chịu ràng buộc bởi `surface.beforeAuthorize`) |
| **API key cá nhân giới hạn phạm vi** | Quyền hiện tại của người gọi ∩ các hành động và phạm vi đối tượng đã chọn trên khóa | Chỉ được gọi các endpoint chủ động bật `auth.required({ scopedKeys: true })` |
| **API key hệ thống (tài khoản dịch vụ)** | Bộ quyền gắn trực tiếp với khóa hệ thống | Chỉ hỗ trợ phạm vi `allRecords` hoặc danh sách đối tượng chỉ định rõ `records`; không hỗ trợ phạm vi cá nhân như "bản ghi tôi sở hữu" |
| **In-App Agent (`runToken`)** | Mặc định đi theo người gọi (`caller_business`) hoặc chế độ `custom` | Ở chế độ đi theo người gọi, các hành động `normal` và **`sensitive`** ngoài `settings` đều được bao gồm mặc định; chỉ loại trừ `surface === 'settings'`, `risk === 'high'` và `humanOnly`. Chế độ `custom` tuân theo danh sách chọn tường minh và `agentDefault` |

### Bật các plugin quy tắc dữ liệu trong server/config/authorization.ts

Ba plugin quy tắc dữ liệu (`app-plugin-authz-default-access`, `app-plugin-authz-sharing-rules`, `app-plugin-authz-restriction-rules`) đã được cài sẵn trong mẫu mặc định và đăng ký trong `server/plugins.ts`, nhưng **chỉ đăng ký plugin thôi là chưa đủ để kích hoạt chúng**; bạn còn phải lắp ghép chúng vào mảng `plugins` trong `server/config/authorization.ts`:

```ts
// server/config/authorization.ts
import { defaultAccess } from '@nocobase/app-plugin-authz-default-access/server';
import { restrictionRules } from '@nocobase/app-plugin-authz-restriction-rules/server';
import { sharingRules } from '@nocobase/app-plugin-authz-sharing-rules/server';
import { type AuthorizationConfig } from '@nocobase/app-plugin-authorization/server';
import {
  defineAppConfig,
  type AppConfigFactory,
} from '@nocobase/app-server/config';

const authorization: AppConfigFactory<AuthorizationConfig> = defineAppConfig(
  (_runtime) => ({
    permissionSets: { rootSet: 'root', defaultSet: 'member' },
    plugins: [defaultAccess(), sharingRules(), restrictionRules()],
  }),
);

export default authorization;
```

- `rootSet: 'root'` chỉ định bộ quyền quản trị viên tối cao được bảo vệ (không được đặt thành `'member'`).
- Khi `defaultSet` là `'member'`, hệ thống không coi đây là quyền dự phòng ngầm toàn cục; thay vào đó, `auth.addUserInitializer` tự động gán vai trò `member` cho mỗi người dùng thật vừa tạo (bỏ qua tài khoản dịch vụ có `user.kind === 'service'`).

## Khai báo tài nguyên, hành động và quy tắc quan hệ

### Hằng số truy cập dùng chung và chuyển đổi quyền cũ

Hãy tạo một module dùng chung không có tác dụng phụ trong ứng dụng (chẳng hạn `shared/access.ts`) để export tập trung các hằng số trang và hành động dùng cho route frontend và backend, guard cùng Seed:

```ts
// shared/access.ts
import { actionAccess, pageAccess } from '@nocobase/authorization/core';

export const ORDERS_PAGE = pageAccess('sales.orders');
export const ORDERS_VIEW = actionAccess('orders', 'view');
export const ORDERS_CREATE = actionAccess('orders', 'create');
export const ORDERS_UPDATE = actionAccess('orders', 'update');
export const ORDERS_APPROVE = actionAccess('orders', 'approve');
export const QUOTES_SUBMIT = actionAccess('sales.quotes', 'submit');
```

Khi đổi tên hành động cũ hoặc nâng cấp quyền từ phiên bản trước, hãy khai báo `legacyAliases` trên định nghĩa tài nguyên và kết hợp với `defineAuthorizationMigrationV1` được export từ `@nocobase/app-plugin-authorization/server` để chuyển đổi các quyền vai trò đã lưu mà không làm mất quyền hiện có.

### Ba mức khai báo tài nguyên

Phân giải `authorizationToken` (`@nocobase/app-plugin-authorization/server`) bên trong `boot()` của một server provider và chọn một trong ba mức khai báo trong `authz.resources.define(...)` tùy theo độ phức tạp gắn kết dữ liệu:

| Mức khai báo | Cú pháp gắn kết | Phù hợp nhất cho và ranh giới |
| --- | --- | --- |
| **Công tắc năng lực không gắn bảng** | Bỏ qua `collection` và `collections`; chỉ khai báo `actions` | Lệnh thuần túy, dựng lại chỉ mục hoặc công tắc cấu hình toàn cục |
| **Dạng rút gọn đơn bảng** | Khai báo `collection: '<tableName>'` ở cấp cao nhất; hành động tự ánh xạ theo tên hoặc ghi đè bằng `on` | Tài nguyên đơn bảng đơn giản; mặc định cho phép mọi trường (`fields: '*'`) và tắt ghi quan hệ lồng nhau (`relations: false`); **không được** viết trực tiếp `fields`, `relations` hay `scopes` trên từng hành động |
| **Slot đặt tên và kiểm soát chi tiết** | Khai báo `collections: { <slot>: '<tableName>' }` ở cấp cao nhất, kèm mảng `scopes: [...]` ở cấp hành động | Hành động phối hợp nhiều bảng, **hoặc hành động đơn bảng cần danh sách `fields` cho phép tường minh và ghi quan hệ lồng nhau `relations`**; không thể dùng trộn với `collection` |

**Ví dụ dạng rút gọn đơn bảng** (`view` / `read` tự động ánh xạ sang `read`, `create` / `delete` ánh xạ sang thao tác tương ứng, còn các động từ nghiệp vụ khác mặc định là `update` hoặc có thể chỉ định rõ qua `on`):

```ts
// server/providers/sales-authorization.ts
import type { Application } from '@nocobase/app-server/application';
import { authorizationToken } from '@nocobase/app-plugin-authorization/server';
import { ServiceProvider } from '@nocobase/service-provider';

const label = (key: string) => ({ key, ns: 'sales' });

export class SalesAuthorizationProvider extends ServiceProvider<Application> {
  readonly name = 'sales-authorization';

  boot(): void {
    const authz = this.app.container.resolve(authorizationToken);

    authz.resources.define({
      id: 'orders',
      title: label('authz.orders.title'),
      surface: 'app',
      usedOn: ['sales.orders'],
      collection: 'orders',
      recordAccess: ['recordsIOwn', 'allRecords', 'customFilter'],
      actions: {
        view: {
          title: label('authz.orders.view'),
          defaultFor: ['sales.orders'],
          agentDefault: true,
        },
        create: {
          title: label('authz.orders.create'),
          requires: ['view'], // Mảng chuỗi tên hành động trong cùng tài nguyên; không truyền đối tượng AccessCheck
        },
        update: {
          title: label('authz.orders.update'),
          requires: ['view'],
        },
        approve: {
          title: label('authz.orders.approve'),
          on: 'update',
          risk: 'sensitive',
          requires: ['view'],
        },
      },
    });
  }
}
```

**Ví dụ slot đặt tên và ghi trường / quan hệ chi tiết** (khi một thao tác trải qua nhiều bảng hoặc cần giới hạn các trường được ghi và quan hệ lồng nhau, hãy dùng `collections` + `objectSlot` ở cấp cao nhất + mảng `scopes` ở cấp hành động):

```ts
authz.resources.define({
  id: 'sales.quotes',
  title: label('authz.quotes.title'),
  surface: 'app',
  collections: {
    quote: 'quotes',
    order: 'orders',
  },
  objectSlot: 'quote', // Khai báo cấp cao nhất dùng để xác định slot bản ghi chính cho phạm vi đối tượng của API key
  actions: {
    submit: {
      title: label('authz.quotes.submit'),
      risk: 'sensitive',
      scopes: [
        { slot: 'quote', on: 'update', fields: ['status'] },
        {
          slot: 'order',
          on: 'create',
          fields: ['quoteId', 'customerId', 'amount'],
          relations: {
            items: { create: { fields: ['sku', 'quantity'] } },
          },
        },
      ],
    },
  },
});
```

Khi cho phép ghi `relations` lồng nhau bên trong `scopes`, chỉ cấp phép đúng những thao tác cần thiết (ví dụ `create` hoặc `connect: { through: { fields: ['note'] } }`) và tránh mở các cột khóa ngoại thô trong `fields` vì có thể vô tình bỏ qua kiểm tra quan hệ.

### Phân vùng, mức rủi ro, hành động tiên quyết và quy ước đặt tên

- **`requires` được thực thi lúc chạy**: `requires` nhận một mảng chuỗi tên hành động trong cùng tài nguyên (như `['view']`, không có vòng lặp phụ thuộc), và cả bước kiểm tra cấp quyền lẫn bước phân quyền lúc chạy đều bắt buộc thỏa mãn hành động tiên quyết. `usedOn` và `defaultFor` chỉ là gợi ý gom nhóm và chọn mặc định trên giao diện quản trị, không tự cấp quyền.
- **`risk` và `humanOnly`**: Đánh dấu thao tác nhạy cảm hoặc rủi ro cao bằng `risk: 'sensitive'` hoặc `risk: 'high'` (cả hai đều không được chọn bởi "Select all" hay mặc định của mẫu vai trò, riêng `risk: 'high'` còn yêu cầu xác nhận và bị loại trừ khỏi chế độ Agent đi theo người gọi). `humanOnly` chỉ dùng cho quyền truy cập trang (`page:*`) và không bao giờ được cấp cho bất kỳ API key hay Agent nào.
- **`agentDefault` và đặt tên hành động**: `agentDefault` quy định các hành động khuyến nghị mặc định cho Agent ở chế độ `custom`. Hãy dùng các động từ rõ ràng, nhất quán giữa các module như `view`, `create`, `update`, `delete`, `approve`, `export` và `manage`.

## Phân quyền endpoint và chính sách dữ liệu Repository

### Guard trên route và ranh giới các phương thức ngữ cảnh

Gắn `authz.guard(action)` ngay sau middleware xác thực (truyền một mảng sẽ đánh giá theo logic OR; gắn nhiều guard nối tiếp cho logic AND) để từ chối bên gọi trái phép trước khi kiểm tra tham số và cung cấp đầy đủ ngữ cảnh phân quyền trên `c.var.authz` (các route không dùng `guard` phải gắn `authz.middleware()` trước):

| Phương thức ngữ cảnh | Tình huống dùng và giá trị trả về | Ranh giới bắt buộc |
| --- | --- | --- |
| `c.var.authz.can(check)` | Kiểm tra xem một hành động có được phép hay không, trả về `boolean` | Hữu ích để rẽ nhánh điều kiện hoặc tổng hợp cờ năng lực trả về; không thay thế được kiểm tra dữ liệu cấp dòng |
| `c.var.authz.require(check)` | **Chỉ dành cho công tắc năng lực không gắn bảng**; ném `403` khi bị từ chối | **Luôn ném `403`** trên mọi hành động có gắn `collection` / `collections` (vì quyết định ở dạng `conditional` chứ không phải `permit` vô điều kiện) |
| `c.var.authz.policy(check)` | Hành động đơn bảng (`collection`); trả về `RepositoryPolicy` | Ném `403 SINGLE_COLLECTION_REQUIRED` trên `collections` đa bảng; `on: 'update'` / `'delete'` tự động căn chỉnh `read` theo cùng phạm vi dòng và **đúng danh sách `fields` đó**; **`on: 'create'` trả về `read: false`** |
| `c.var.authz.policies(check)` | Hành động đa bảng hoặc dùng slot đặt tên (`collections`); trả về bảng ánh xạ policy theo tên slot | Mỗi slot tuân theo cùng quy tắc căn chỉnh `read` như `policy()` |
| `c.var.authz.snapshot()` | Trả về ảnh chụp (snapshot) quyền của bên gọi hiện tại | Dùng để hiển thị menu và nút phía frontend; tuyệt đối không dùng thay cho cơ chế cưỡng chế cấp dòng phía backend |
| `authz.for(identity)` | Tác vụ nền, CLI hoặc ngữ cảnh ngoài HTTP | **Không** tự điền `authenticated:*` hay gọi `subjects.resolveFor(principal)`; bên gọi phải truyền tường minh `subjects` |

### Gắn policy cho thao tác đơn bảng và đa bảng

Với **các thao tác đọc hoặc cập nhật đơn bảng không thu hẹp trường**, hãy truyền trực tiếp `c.var.authz.policy(...)` vào `repository.withPolicy(policy)`:

```ts
// Bên trong Hono handler đã gắn auth.required(...) và authz.guard(ORDERS_VIEW)
const policy = await c.var.authz.policy(ORDERS_VIEW);
const rows = await database
  .repository('orders')
  .withPolicy(policy)
  .findMany({ limit: 20 });
```

**Bẫy nghiêm trọng với cập nhật giới hạn trường và chuyển trạng thái đa bảng**: Khi một slot chỉ cho phép ghi một vài cột (chẳng hạn `{ slot: 'quote', on: 'update', fields: ['status'] }`), `policies.quote.read.fields` do `c.var.authz.policies()` sinh ra cũng chỉ chứa `['status']` (với `relations: false`). Đọc trực tiếp `draft.customerId` hay `draft.amount` thông qua `policies.quote` sẽ ném ngay **`FIELD_READ_FORBIDDEN`**.

Cách làm đúng là **tạo một policy chỉ đọc giới hạn theo `write.scope` phục vụ riêng cho bước kiểm tra chuyển trạng thái nội bộ trên máy chủ** (tuyệt đối không trả thẳng bản chiếu dữ liệu đó về client), đồng thời giữ thao tác ghi thực sự gắn chặt với `policies.quote` và `policies.order` gốc. Với `on: 'create'` (vốn có `read: false`), nếu `createOne()` cần đọc lại bản ghi vừa tạo, hãy chủ động ghép thêm một bản chiếu đọc được kiểm soát:

```ts
// Bên trong handler đã gắn auth.required({ scopedKeys: true }) và authz.guard(QUOTES_SUBMIT)
const policies = await c.var.authz.policies(QUOTES_SUBMIT);
const quoteWrite = policies.quote.update;
if (!quoteWrite) {
  throw new ApiError({
    status: 'PERMISSION_DENIED',
    reason: 'FORBIDDEN',
    domain: 'quotes',
    message: 'Không có quyền gửi báo giá.',
  });
}

await database.transaction(async (tx) => {
  // 1. Chỉ đọc các trường cần cho bước kiểm tra chuyển trạng thái nội bộ trong phạm vi dòng được phép cập nhật (không trả thô về bên gọi)
  const quoteCheckRepo = tx.repository('quotes').withPolicy({
    read: {
      scope: quoteWrite === true ? true : quoteWrite.scope,
      fields: ['id', 'status', 'customerId', 'amount'],
      relations: false,
    },
    create: false,
    update: false,
    delete: false,
  });

  const draft = await quoteCheckRepo.findOne({
    filter: { id: quoteId, status: 'draft' },
  });
  if (!draft) {
    throw new ApiError({
      status: 'FAILED_PRECONDITION',
      reason: 'STATE_CONFLICT',
      domain: 'quotes',
      message: 'Báo giá không tồn tại, ngoài phạm vi cho phép hoặc không ở trạng thái nháp.',
    });
  }

  // 2. Gắn chặt policy hành động gốc cho thao tác ghi và xác minh lại trạng thái mong đợi trong filter
  await tx
    .repository('quotes')
    .withPolicy(policies.quote)
    .updateMany({
      filter: { id: quoteId, status: 'draft' },
      values: { status: 'submitted' },
    });

  // 3. Policy tạo mới mặc định có read: false; gắn tường minh bản chiếu đọc có kiểm soát khi cần trả về bản ghi mới
  const orderCreatePolicy = {
    ...policies.order,
    read: { scope: true, fields: ['id', 'quoteId', 'customerId', 'amount'] },
  };
  await tx.repository('orders').withPolicy(orderCreatePolicy).createOne({
    values: {
      quoteId: String(draft.id),
      customerId: String(draft.customerId),
      amount: draft.amount,
    },
  });
});
```

### Phân quyền cho các endpoint Repository

Khi các route mở `POST /api/{name}/{action}` thông qua `defineRepositoryApiRoutes()`, hãy gắn middleware xác thực trước trên một sub-router riêng biệt, tiếp đến là `authz.database.authorizeRepository(...)`, và cuối cùng là router Repository được sinh ra:

```ts
// Bên trong defineApiRoutes<Application>(async (app) => { ... })
const routes = new Hono<AuthEnv & AuthorizationEnv>();
routes.use('*', auth.required({ scopedKeys: true }));
routes.use(
  '*',
  authz.database.authorizeRepository({
    repository: 'orders',
    resource: ORDERS_VIEW.resource, // Tương đương { type: 'resource', id: 'orders' }
    actions: {
      findMany: 'view',
      findOne: 'view',
      count: 'view',
      exists: 'view',
      updateOne: 'update',
      deleteOne: 'delete',
    },
  }),
);
routes.route('/', await orderRepositoryRoutes.createRouter(app));
```

- `authorizeRepository()` yêu cầu tài nguyên đích phải ở dạng đơn bảng (`collection`) và mỗi hành động phải chứa thao tác CSDL tương ứng; các endpoint không được liệt kê trong `actions` sẽ trả về `403 AUTHORIZATION_DENIED`.
- **Lưu ý quan trọng đối với `createOne`**: `authorizeRepository()` gọi trực tiếp `c.var.authz.policy(...)` cho từng hành động. Vì `on: 'create'` tạo ra policy có `read: false`, trong khi `DefaultRepository.createOne()` lại kiểm tra quyền `read` lúc đọc lại các trường trả về, nên việc gắn thẳng `createOne` vào một hành động `create` thuần túy sẽ ném **`403 READ_FORBIDDEN`** lúc chạy (và các lần phát lại lũy đẳng sẽ kích hoạt `403 REPLAY_FORBIDDEN`). Với các endpoint tạo mới có kiểm tra đầu vào phức tạp hoặc payload trả về tùy chỉnh, hãy ưu tiên tạo một route `POST /orders` tùy chỉnh riêng (xem [Định tuyến](routes.md#ghi-dữ-liệu-lũy-đẳng-với-executeidempotentmutation)).

### Ranh giới cô lập trên bảy điểm vào phía backend

| Điểm vào backend | Yêu cầu phân quyền và policy |
| --- | --- |
| API nghiệp vụ tùy chỉnh | `auth.required({ scopedKeys: true })` + `authz.guard(...)` + `policy()` / `policies()` |
| API dữ liệu Repository | Middleware xác thực + `authz.database.authorizeRepository(...)` (chỉ mở bảng nghiệp vụ; tuyệt đối không mở bảng hệ thống) |
| Các topic Realtime (`@nocobase/realtime`) | Đánh giá quyền cho từng người đăng ký trong `authorize()` của topic hoặc họ topic; xem [Realtime](realtime.md) |
| Tải lên và tải xuống tệp riêng tư | Phân quyền độc lập cho cả route siêu dữ liệu lẫn route nội dung `<accessPath>/*`; xem [Lưu trữ tệp](file-storage.md) |
| Lệnh CLI của ứng dụng | Công cụ vận hành cục bộ trên máy chủ được tin cậy mặc định; dùng tường minh `authz.for(identity)` khi hành động thay mặt một người dùng |
| Tác vụ nền và tác vụ định kỳ | Không có phiên HTTP; gọi tường minh `authz.for(identity)` kèm `subjects` khi hành động thay mặt một người dùng |
| Migration và Seed | Khởi tạo lược đồ và dữ liệu nền chạy trong ngữ cảnh cơ sở dữ liệu bị giới hạn, nằm ngoài đường ống phân quyền người dùng |

## Phạm vi cấp dòng và bốn lớp quy tắc dữ liệu

### Kết hợp quy tắc bốn lớp và ngữ nghĩa phạm vi rỗng

Với các hành động gắn với bảng dữ liệu, phạm vi đọc và ghi cấp dòng cuối cùng cho mỗi nhánh phạm vi được tính theo công thức:

**Phạm vi hiệu lực = (Phạm vi vai trò ∪ Quyền mặc định ∪ Quy tắc chia sẻ) ∩ Quy tắc giới hạn ∩ Phạm vi đối tượng của khóa áp dụng**

- Nắm giữ bộ quyền `root` sẽ bỏ qua trực tiếp bốn lớp quy tắc dữ liệu (nhưng vẫn chịu ràng buộc của `surface.beforeAuthorize`).
- **Phân biệt `NO_RECORD_ACCESS` (`403`) với phạm vi đánh giá rỗng (danh sách rỗng / `404`)**: Nếu cả ba lớp mở rộng đều không cấu hình phạm vi bản ghi nào, hệ thống phân quyền ném `403 NO_RECORD_ACCESS`. Nếu có cấu hình phạm vi nhưng kết quả đánh giá cho chủ thể hiện tại ra tập rỗng (ví dụ người dùng chưa thuộc phòng ban nào), bước phân quyền vẫn vượt qua với `noRowsScope`: truy vấn danh sách trả về `[]`, `count` trả về `0`, còn truy vấn theo ID trả về `404` để không làm lộ sự tồn tại của bản ghi.

### Phạm vi bản ghi tích hợp sẵn và tùy chỉnh

Bốn phạm vi bản ghi được tích hợp sẵn gồm: **`allRecords`**, **`recordsIOwn`** (dựa trên `ownerId`), **`recordsICreated`** (dựa trên `createdById`) và **`customFilter`** (biểu thức lọc vô hướng trên một bảng). Các module nghiệp vụ có thể đăng ký phạm vi tùy chỉnh trong `boot()` của provider bằng `defineRecordAccess` từ `@nocobase/authorization/core` kết hợp cùng các hàm dựng điều kiện từ `@nocobase/app-plugin-authorization/server`:

```ts
import { defineRecordAccess } from '@nocobase/authorization/core';
import {
  anyScope,
  condition,
} from '@nocobase/app-plugin-authorization/server';

authz.recordAccess.define(
  defineRecordAccess('sales.myTeamOrders', (access) =>
    access
      .title({ key: 'authz.scopes.myTeamOrders', ns: 'sales' })
      .personal()
      .collections('orders')
      .resolver(async ({ principal }) => {
        if (principal.type !== 'user') return false;
        const deptIds = await departmentsFor(principal.id);
        return anyScope([
          condition('ownerId', '$eq', principal.id),
          ...(deptIds.length
            ? [condition('departmentId', '$in', deptIds)]
            : []),
        ]);
      }),
  ),
);
```

- Sau khi đăng ký, nếu tài nguyên khai báo danh sách cho phép `recordAccess` tường minh, bạn cũng phải bổ sung `'sales.myTeamOrders'` vào mảng `recordAccess` của tài nguyên đó.
- Kết hợp `condition(field, op, value)`, `anyScope([...])` và `idsScope(ids)` để xây dựng cây bộ lọc.
- **Giới hạn cột vô hướng trực tiếp (`assertDatabaseScope`)**: Các phạm vi bản ghi tùy chỉnh và `customFilter` chỉ được phép tham chiếu **các cột vô hướng trực tiếp** trên Collection hiện tại (`path.length === 1`), không hỗ trợ duyệt qua quan hệ hay toán tử JSON. Payload `customFilter` gửi qua HTTP còn bị giới hạn tối đa 100 nút và độ sâu 8.
- Các phạm vi đánh dấu `.personal()` phụ thuộc vào danh tính con người, nên API key hệ thống (tài khoản dịch vụ) không nhận được quyền truy cập dòng nào từ chúng.

### Quyền mặc định, quy tắc chia sẻ và quy tắc giới hạn

Ba plugin quy tắc dữ liệu được gắn trong `server/config/authorization.ts` đều cưỡng chế các bất biến nghiêm ngặt, và mỗi quy tắc có thể nhắm tới `{ type: 'resource', id }` (kèm `scopeKey` để trỏ đích danh một nhánh hành động) hoặc `{ type: 'database.collection', id }` (không có `scopeKey`, bao phủ mọi nhánh hành động trên bảng đó):

| Plugin | Cách kết hợp | Bất biến trọng yếu |
| --- | --- | --- |
| `@nocobase/app-plugin-authz-default-access` | Hợp mở rộng (`expand`) | Không phân theo chủ thể (`bySubject: false`), cho phép `allRecords`; **tối đa một quy tắc cho mỗi đích** (trùng lặp trả về `409 DEFAULT_ACCESS_CONFLICT`) |
| `@nocobase/app-plugin-authz-sharing-rules` | Hợp mở rộng (`expand`) | Phân theo chủ thể (`bySubject: true`), **cấm `allRecords`** (`allowAll: false`); tạo qua HTTP yêu cầu ít nhất một chủ thể vượt qua kiểm tra `SubjectType.filterShareable` |
| `@nocobase/app-plugin-authz-restriction-rules` | Giao thu hẹp cứng (`restrict`) | Phân theo chủ thể (`bySubject: true`), cho phép `allRecords`; biểu thức quy tắc mô tả **tập cho phép dương gồm các bản ghi vẫn được phép truy cập** (không phải bộ lọc loại trừ) |

## API key và In-App Agent

### Scoped key, phạm vi cấp đối tượng và mẫu quyền

- **Đăng ký mở route**: Các endpoint cho phép scoped key hoặc Agent phải dùng `auth.required({ scopedKeys: true })`; các endpoint bảo mật và tùy chọn cá nhân tiếp tục xếp chồng `requireSignInSession()`.
- **Phạm vi cấp đối tượng (`authz.credentials.objectSources.add`)**: Để thu hẹp phạm vi xuống các bản ghi cụ thể trong trình chỉnh sửa API key, hãy đăng ký `CredentialObjectSource` theo ID tài nguyên. Phương thức `list({ identity, search?, ids? })` của nó lọc danh sách ứng viên hiển thị với người cấp khóa bằng `await authz.for(identity).policy(ORDERS_VIEW)` và trả về mảng tối giản `{ id, title, description? }` (**không có tham số phân trang và không có `total`**). Các tài nguyên đa bảng bắt buộc phải khai báo `objectSlot` ở cấp cao nhất; nếu thiếu, phạm vi cấp đối tượng sẽ tự động đóng kín (fail closed).
- **Mẫu quyền (`authz.credentials.templates.add`)**: Khai báo sẵn các mẫu chỉ đọc hoặc giới hạn hành động cho các kịch bản tích hợp phổ biến giúp quản trị viên tạo khóa nhanh gọn hơn.

### Quyền truy cập của In-App Agent và khai báo OpenAPI

Các endpoint `GET` chỉ đọc nghiệp vụ nên kết hợp `auth.required({ scopedKeys: true })`, `authz.guard(...)`, `security: credentialRouteSecurity` và `...cliRoute({ action })` (xem ví dụ route đầy đủ tại [Xác thực](authentication.md) và [Định tuyến](routes.md)) để vừa vượt qua `pnpm nocobase openapi check` vừa chấp nhận chính xác `runToken` của Agent lúc chạy:

- Mọi endpoint `GET` thuộc sở hữu ứng dụng không mở cho Agent (kể cả `hide: true`) đều phải khai báo `'x-agent-read-opt-out': '<reason>'` không rỗng trong `describeRoute()`.
- Các endpoint ghi mặc định không chấp nhận `runToken`; nếu một thao tác ghi rủi ro cao thực sự cần mở cho Agent, hãy đánh dấu hành động tài nguyên đó là `risk: 'high'` và chọn tường minh trong cấu hình quyền của Agent.
- Quyền hiệu lực của một Agent bằng "quyền hiện tại của người gọi ∩ phạm vi khóa đang gọi (nếu có) ∩ danh sách cho phép của Agent". Luôn tính lại policy cấp dòng theo từng phiên cho danh tính hiện tại; tuyệt đối không dùng chung bộ nhớ đệm giữa các người dùng.

## Khởi tạo vai trò và mở rộng nâng cao

### Định nghĩa vai trò, kiểm soát đồng thời theo revision và vai trò được bảo vệ

Dùng `definePermissionSet()` từ `@nocobase/authorization/permission-sets` bên trong Seed khởi tạo để chỉ chèn các vai trò mặc định khi chúng chưa tồn tại (để việc khởi động lại không bao giờ ghi đè chỉnh sửa của quản trị viên trên giao diện):

```ts
import {
  actionAccess,
  pageAccess,
  selection,
} from '@nocobase/authorization/core';
import { definePermissionSet } from '@nocobase/authorization/permission-sets';
import { buildFilter } from '@nocobase/repository-input';

const northOnly = selection.recordAccess('customFilter', {
  filter: buildFilter((f) => f.string('branch').eq('north')).root,
});

const northManager = definePermissionSet('north-sales-manager')
  .title('North sales manager')
  .grant(pageAccess('sales.orders'))
  .grant(actionAccess('orders', 'view'), { scope: northOnly })
  .grant(actionAccess('orders', 'approve'), { scope: northOnly })
  .build();
```

Với các tài nguyên có nhiều slot `scopes` (như `submit` trên `sales.quotes`), dạng rút gọn đơn slot `{ scope }` không thể diễn đạt nhiều phạm vi độc lập; thay vào đó hãy truyền đầy đủ đối tượng cấp quyền `{ resource: { type: 'resource', id: 'sales.quotes' }, actions: [{ action: 'submit', policy: { type: 'composite', scopes: { quote: 'recordsIOwn', order: northOnly } } }] }`.

Các quy tắc an toàn lúc chạy khi duy trì vai trò và gán quyền:

- **Không bao giờ nới rộng quyền mặc định cho tất cả mọi người**: Không cấp quyền nghiệp vụ cho `authenticated:*` hay nhồi chúng vào vai trò `member` mặc định; hãy gán tường minh qua quản lý người dùng hoặc `authz.permissionSets.assign(...)` / `replaceSubjectAssignments(...)`.
- **Kiểm soát đồng thời lạc quan theo revision**: Ở tầng dịch vụ, `permissionSets.update(key, fullInput, expectedRevision)` nhận toàn bộ định nghĩa, trong khi HTTP `PATCH /api/authorization/permissionSets/:key` hỗ trợ cập nhật từng phần (thay thế trọn bộ `grants` khi có truyền `grants`). Cả hai đều bắt buộc có `expectedRevision` và trả về `409 PERMISSION_SET_CONFLICT` khi không khớp.
- **Vai trò được bảo vệ và phối hợp giao dịch**: Các vai trò trọng yếu như `root` được bảo vệ bởi `authz.permissionSets.protect(...)` (đảm bảo luôn còn ít nhất một quản trị viên đang hoạt động). Khi vô hiệu hóa hoặc xóa tài khoản, hãy gọi `assertSubjectRemovable(subject)` và `notifyAssignmentsChanged(subject)` thông qua `authz.permissionSets.withTransaction(tx)` trong cùng một giao dịch.

### Chủ thể phân quyền và phân vùng (surface) tùy chỉnh

- **Chủ thể phân quyền tùy chỉnh (nhóm / phòng ban)**: Trong `boot()` của provider, gọi `authz.subjects.add('org.team', { resolveFor, filterActive, filterShareable, administration })`, và gọi hàm hủy trả về trong `shutdown()` (`filterActive(ids, tx?)` chấp nhận kết nối giao dịch tùy chọn; hãy gọi `notifyAssignmentsChanged` trong cùng giao dịch khi danh sách thành viên thay đổi).
- **Phân vùng tùy chỉnh (`surface`)**: Trước khi khai báo tài nguyên cho một phân hệ độc lập hoặc portal, hãy gọi `authz.surfaces.register({ id, agentDefaultVisible, beforeAuthorize })`. Lưu ý rằng `beforeAuthorize` chặn toàn bộ đường ống qua `authorize`, `can`, `policy`, `policies` và `snapshot` **bao gồm cả `root`**, và việc gọi lồng lại cùng một surface bên trong callback sẽ ném lỗi `Circular surface check`.

## Kiểm tra tĩnh và chẩn đoán quyền

Sau khi cập nhật khai báo phân quyền, guard route hoặc Seed vai trò, hãy chạy các lệnh kiểm tra tĩnh tích hợp sẵn cùng bộ kiểm thử bảo mật nền của mẫu mặc định:

```bash
pnpm nocobase authorization check
pnpm nocobase openapi check
pnpm exec vitest run tests/server/authorization-assignment-safety.test.ts tests/server/authorization-rule-audit.test.ts
```

- **Kiểm tra tĩnh**: `authorization check` quét các route trang, khai báo tài nguyên, nhãn đa ngôn ngữ và liên kết guard; `openapi check` xác minh tính khớp giữa `runToken` và `cliRoute`.
- **Kiểm tra khởi động nghiêm ngặt ở môi trường phát triển**: Khi `NODE_ENV !== 'production'`, `AuthorizationProvider.start()` ném lỗi ngay lập tức và dừng khởi động nếu phát hiện quyền đã lưu không hợp lệ hoặc sai vị trí không gian làm việc (ở production chỉ ghi cảnh báo).
- **API chẩn đoán quyền**: Quản trị viên có thể truy vấn `/api/authorization/inspector/*` để kiểm tra nguồn gốc quyết định thực tế và các quy tắc hiệu lực cho một chủ thể, hành động và bản ghi cụ thể.

## Tài liệu liên quan

- [Xác thực](authentication.md): Bốn tầng guard xác thực route, authenticator khai báo, API key và quản lý người dùng
- [Định tuyến](routes.md): API tùy chỉnh, gắn route Repository và thao tác ghi lũy đẳng
- [Xác thực và phân quyền](../client/auth.md): Hook phiên phía frontend, guard route `pageAccess` / `actionAccess` và `useCan()`
- [Vai trò và phân quyền](../../../manual/foundation/roles-and-permissions.md): Hướng dẫn quản trị vai trò và quy tắc dữ liệu trên giao diện
- [Danh mục Service token](../../reference/service-tokens.md): Tra cứu nhanh đường dẫn import cho các service token cốt lõi và plugin
- [Kiểm thử](../testing.md): Tổ chức môi trường kiểm thử cô lập và kiểm thử bảo mật ứng dụng
