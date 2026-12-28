---
title: Cấu hình
metaDescription: "Làm chủ từng bước hệ thống cấu hình máy chủ NocoBase 3: tách biệt AppConfig với bảng cơ sở dữ liệu nghiệp vụ, khai báo cấu hình tĩnh theo nhóm trường trong server/config/, công bố khóa an toàn ra trình duyệt qua public và bật cập nhật trực tuyến với các endpoint sectionSettings()."
---

Khi phát triển máy chủ ứng dụng, bạn luôn gặp những tham số không nên ghi cứng trong mã nguồn nhưng cũng không cần tạo riêng bảng cơ sở dữ liệu nghiệp vụ: thời gian chờ (timeout) và khóa bí mật ký cho dịch vụ bên ngoài, cờ bật/tắt tính năng theo module, kích thước trang mặc định, URL callback của bên thứ ba, v.v. Việc đọc trực tiếp `process.env` rải rác khắp mã nguồn khiến việc rà soát các biến bị thiếu trước khi phát hành trở nên khó khăn và dễ làm rò rỉ dữ liệu bí mật vào nhật ký hoặc phản hồi lỗi.

Hệ thống cấu hình của NocoBase 3 (`AppConfig`) gom các tham số này vào một bản khai báo duy nhất: **chỉ cần khai báo mục cấu hình một lần** trong `server/config/`, bạn sẽ tự động có giá trị mặc định, ánh xạ tường minh với `config.yml` và biến môi trường, kiểm tra hợp lệ trước khi khởi động (`config check`) và tự động ẩn dữ liệu nhạy cảm. Khi cần, bạn chỉ cần thêm một thuộc tính để công bố các trường an toàn ra trình duyệt hoặc cho phép quản trị viên chỉnh sửa trực tuyến với cơ chế đồng bộ trực tiếp trên nhiều phiên bản (instance).

> [!TIP]
> Nếu bạn chỉ cần chỉnh sửa `config.yml` và `.env` khi triển khai, hãy xem [Hướng dẫn sử dụng › Cấu hình ứng dụng](../../../manual/operations/configuration.md). Nếu bạn đang viết một plugin có thể tái sử dụng, hãy xem [Phát triển plugin › Mở rộng cấu hình](../../plugins/extensions/configuration.md). Để tìm hiểu sâu hơn về cơ chế hợp nhất năm lớp, bộ đối soát và lưu trữ mã hóa bên dưới, hãy xem [Nạp cấu hình](../../framework/configuration-loading.md).

## Chọn đúng nơi lưu trữ trước: dữ liệu nào thuộc về AppConfig

Không phải thiết lập nào có thể điều chỉnh cũng nên đặt trong `AppConfig`. Trước khi khai báo một mục cấu hình, hãy chọn đúng ranh giới lưu trữ dựa trên đặc tính dữ liệu:

| Đặc tính dữ liệu | Nơi lưu trữ khuyến nghị | Ví dụ tiêu biểu |
| --- | --- | --- |
| Thay đổi theo môi trường, cần dùng trước khi kết nối CSDL hoặc do đội vận hành quản lý trong `config.yml` / biến môi trường | **Cấu hình tĩnh (`AppConfig` chỉ đọc)** | Timeout dịch vụ bên ngoài, công tắc tính năng chỉ đọc, tham số kết nối triển khai |
| Tham số toàn cục cấp ứng dụng có mức nền do vận hành đặt và thỉnh thoảng quản trị viên chỉnh trực tuyến, đồng bộ giữa các instance | **Cấu hình có thể ghi (`AppConfig` có `writable`)** | Công tắc module, kích thước trang mặc định, thông tin xác thực tích hợp ngoài, tập dịch vụ đặt tên động (`dynamicEntries`) |
| Bản ghi được tạo/xóa thường xuyên, phân phạm vi theo phòng ban/người dùng/dự án hoặc cần phân trang và khóa ngoại | **Bảng cơ sở dữ liệu nghiệp vụ (`@nocobase/db`)** | Danh mục tra cứu, mẫu luồng phê duyệt, gói cước thanh toán, mẫu xuất dữ liệu |
| Tùy chọn cá nhân của từng người dùng cuối | **Tùy chọn người dùng (`userPreferences`)** | Ngôn ngữ cá nhân, bảng màu, bộ giao diện, độ rộng cột bảng |

Kho cấu hình runtime được thiết kế cho các thiết lập cấp ứng dụng ít thay đổi (giới hạn tối đa `2000` mục tổng cộng và `64 KiB` cho mỗi giá trị). Bất cứ khi nào dữ liệu cần tìm kiếm phân trang, có quan hệ với bảng nghiệp vụ hoặc có thể tăng lên hàng trăm dòng, hãy tạo trực tiếp một bảng cơ sở dữ liệu nghiệp vụ.

## Bước 1: Khai báo và đọc cấu hình tĩnh chỉ đọc

Lấy một mục cấu hình ứng dụng trung tính tên là **`feature`** làm ví dụ, hãy bắt đầu với loại cấu hình tĩnh chỉ đọc phổ biến nhất (hỗ trợ `config.yml`, ánh xạ biến môi trường tường minh, kiểm tra trước khi khởi động và tự động che dữ liệu nhạy cảm, không phát sinh sai lệch khi chạy).

### 1. Tạo tệp mục cấu hình trong `server/config/`

Tạo `server/config/feature.ts` và khai báo đồng thời kiểu dữ liệu, giá trị mặc định, biến môi trường cùng chính sách ẩn bí mật của từng trường bên trong `fields`:

```ts
// server/config/feature.ts
import {
  defineAppConfig,
  type AppConfigFactory,
} from '@nocobase/app-server/config';

export interface FeatureConfig {
  readonly timeoutMs?: number;
  readonly enabled?: boolean;
  readonly pageSize?: number;
  readonly apiSecret?: string;
}

const feature: AppConfigFactory<FeatureConfig> = defineAppConfig<FeatureConfig>(
  {
    fields: {
      timeoutMs: {
        type: 'number',
        default: 3_000,
        env: { name: 'FEATURE_TIMEOUT_MS', integer: true },
        description:
          'Request timeout in milliseconds (100-30000). Changing it requires a restart.',
        examples: [1500, 3000, 5000],
      },
      enabled: {
        type: 'boolean',
        default: true,
        env: 'FEATURE_ENABLED',
        description: 'Enable or disable the application feature.',
      },
      pageSize: {
        type: 'number',
        default: 20,
        env: { name: 'FEATURE_PAGE_SIZE', integer: true },
        description: 'Default number of items returned per page (1-100).',
        examples: [10, 20, 50],
      },
      apiSecret: {
        type: 'string',
        secret: true, // Tự động che thành [redacted]; kiểm tra kiểu tĩnh cấm dùng kèm public: true
        env: 'FEATURE_API_SECRET',
        description: 'Server-only shared secret sealed in the config store.',
      },
    },
    // Kiểm tra hợp lệ thuần túy trước khi khởi động (không gọi mạng, không truy cập CSDL, không bao giờ đưa giá trị bí mật vào thông báo lỗi)
    validate(value, context) {
      if (
        value.timeoutMs !== undefined &&
        (!Number.isInteger(value.timeoutMs) ||
          value.timeoutMs < 100 ||
          value.timeoutMs > 30_000)
      ) {
        context.error(
          'timeoutMs',
          'must be an integer between 100 and 30000 milliseconds.',
        );
      }
      if (
        value.pageSize !== undefined &&
        (!Number.isInteger(value.pageSize) ||
          value.pageSize < 1 ||
          value.pageSize > 100)
      ) {
        context.error('pageSize', 'must be an integer from 1 through 100.');
      }
    },
  },
);

export default feature;
```

- Thuộc tính `env` nội tuyến tự động suy luận bộ phân tích biến môi trường từ `type`, kế thừa `secret: true` và đánh dấu các trường có giá trị mặc định là tùy chọn. Với các trường số bắt buộc là số nguyên chặt chẽ, hãy truyền `{ name: '...', integer: true }` để từ chối số thập phân ngay lúc phân tích cú pháp.
- Không bao giờ viết `${VAR}` trong `config.yml` hoặc `config.example.yml`: YAML không mở rộng biến môi trường; hãy khai báo ánh xạ tường minh thông qua `env`.

### 2. Đăng ký trong `server/config/index.ts`

Giữ nguyên toàn bộ các mục cấu hình mặc định của mẫu, gắn mục mới vào bên trong `defaultAppConfigs({ ... })` (tên thuộc tính trùng với khóa cấp cao nhất trong `config.yml`), đồng thời thêm ví dụ được chú thích vào `config.example.yml` mà không chứa bí mật thật:

```ts
// server/config/index.ts
import { defaultAppConfigs } from '@nocobase/app-server/config';
import feature from './feature.js';
// ... giữ nguyên các import mặc định của mẫu

export default defaultAppConfigs({
  // ... giữ nguyên các mục cấu hình mặc định của mẫu
  feature,
});
```

Thiết lập mức nền triển khai trong `config.yml` khi cần:

```yaml
# config.yml
feature:
  timeoutMs: 4500
  pageSize: 30
```

### 3. Đọc cấu hình trên máy chủ

Luôn đọc giá trị nhất quán qua `app.config.get()` bên trong các lớp `ServiceProvider`, dịch vụ nghiệp vụ và route handler thay vì đọc trực tiếp `process.env`:

```ts
import type { FeatureConfig } from '../config/feature.js';

const timeoutMs = app.config.get<number>('feature.timeoutMs') ?? 3_000;
const feature = app.config.get<FeatureConfig>('feature');
```

Các mục cấu hình tĩnh chỉ đọc có thể được đọc trong `register()` hoặc `boot()`. Các thiết lập tích hợp sẵn (như `app.publicOrigin` và `i18n.defaultLocale`) dùng đúng cùng API này; xem [Tham chiếu cấu hình](../../reference/configuration.md). Về cách đọc cấu hình ở các mức khởi tạo khác nhau trong lệnh CLI, xem [Viết lệnh CLI cho ứng dụng](../cli/app-commands.md).

## Bước 2: Công bố trường an toàn ra trình duyệt

Khi trình duyệt cần đọc một trường cấu hình phía máy chủ (chẳng hạn công tắc `enabled` và `pageSize` mặc định), chỉ cần thêm `public: true` vào các trường đó:

```ts
// server/config/feature.ts (chỉ minh họa các trường bổ sung)
fields: {
  timeoutMs: { /* Chỉ dùng trên máy chủ; không thêm public */ },
  enabled: {
    type: 'boolean',
    default: true,
    public: true, // Được tiêm vào app.config.public của trình duyệt qua HTML ban đầu
    env: 'FEATURE_ENABLED',
  },
  pageSize: {
    type: 'number',
    default: 20,
    public: true,
    env: { name: 'FEATURE_PAGE_SIZE', integer: true },
  },
  apiSecret: { /* Đã đánh dấu secret: true; cả TypeScript lẫn kiểm tra khởi động đều cấm public: true */ },
}
```

Để xem cách đọc các giá trị máy chủ công bố trên trình duyệt và khai báo hook code chỉ chạy phía trình duyệt, hãy xem [Client › Cấu hình](../client/configuration.md).

## Bước 3: Bật chỉnh sửa trực tuyến và cập nhật trực tiếp theo nhu cầu

Chỉ bật chế độ có thể ghi khi quản trị viên cần lưu thay đổi trực tiếp trên giao diện quản trị và tự động đồng bộ trên toàn cụm nhiều instance. Khi được bật, cấu hình được phân giải qua năm lớp từ độ ưu tiên thấp nhất đến cao nhất: **mặc định trong code < `config.yml` < kho cấu hình trực tuyến trong CSDL < biến môi trường < ghi đè trong bộ nhớ tiến trình** (để xem chi tiết đầy đủ về phân lớp và đối soát, xem [Nạp cấu hình](../../framework/configuration-loading.md)).

### Khai báo `writable`, `apply` và đăng ký nhận cập nhật trực tiếp

Trong `server/config/feature.ts`, thêm dần `writable: true` và `apply: 'live'` cho những trường được phép chỉnh sửa trực tuyến (khi bỏ qua `apply` hoặc đặt là `'restart'`, thay đổi chỉ có hiệu lực sau khi khởi động lại):

```ts
// server/config/feature.ts (bật dần chỉnh sửa trực tuyến)
defineAppConfig<FeatureConfig>({
  // Mặc định liveMode là 'read-on-use'; chỉ khai báo 'subscribe' khi lưu đệm kết nối hoặc client sống lâu:
  // liveMode: 'subscribe',
  fields: {
    timeoutMs: {
      /* Giữ nguyên làm tham số triển khai tĩnh không có writable */
      apply: 'restart',
    },
    enabled: { /* ...khai báo trường ban đầu */, writable: true, apply: 'live' },
    pageSize: { /* ...khai báo trường ban đầu */, writable: true, apply: 'live' },
    apiSecret: {
      /* ...khai báo trường ban đầu (gồm cả secret: true) */,
      writable: true, // Tự động mã hóa khi lưu trữ bằng secrets.keys
      apply: 'live',
    },
  },
  validate(value, context) { /* Giữ nguyên hàm kiểm tra hiện có */ },
});
```

Tuân thủ hai quy tắc khi sử dụng cấu hình có thể ghi:

1. **Không bao giờ đọc mục có thể ghi trong `ServiceProvider.register()`**: kho cấu hình CSDL lúc này chưa được gắn, dẫn đến cảnh báo `CONFIG_READ_BEFORE_STORE` và trả về giá trị trước khi nạp kho. Luôn đọc trong `boot()` hoặc lúc xử lý yêu cầu.
2. **`liveMode` mặc định là `'read-on-use'`**: miễn là code của bạn gọi `app.config.get()` tại thời điểm sử dụng, mọi cập nhật trực tiếp sẽ tự có hiệu lực mà không cần viết code đăng ký lắng nghe. Chỉ khai báo `liveMode: 'subscribe'` trên mục cấu hình khi một dịch vụ giữ kết nối, thực thể client hoặc bộ hẹn giờ trong bộ nhớ, sau đó đăng ký trong `boot()` và hủy đăng ký trong `shutdown()` (tuyệt đối không gọi `update()` hay `reload()` bên trong callback):

```ts
import type { Application } from '@nocobase/app-server/application';
import { ServiceProvider } from '@nocobase/service-provider';
import type { FeatureConfig } from '../config/feature.js';

export class FeatureClientProvider extends ServiceProvider<Application> {
  readonly name = 'app/feature-client';
  private unsubscribe?: () => void;

  override async boot(): Promise<void> {
    this.applyRuntimeConfig(this.app.config.get<FeatureConfig>('feature'));
    this.unsubscribe = this.app.config.subscribe<FeatureConfig>(
      'feature',
      ({ current }) => {
        this.applyRuntimeConfig(current);
      },
    );
  }

  override async shutdown(): Promise<void> {
    this.unsubscribe?.();
    this.unsubscribe = undefined;
  }

  private applyRuntimeConfig(_config: FeatureConfig | undefined): void {
    // Làm mới client trong bộ nhớ hoặc chính sách cache
  }
}
```

> [!NOTE]
> Không bao giờ khai báo đồng thời `bootstrap: true` và `writable` trên cùng một mục cấu hình: các mục bootstrap được đọc trước khi kết nối cơ sở dữ liệu nên luôn ở chế độ chỉ đọc.

### Xây dựng endpoint thiết lập được bảo vệ với `sectionSettings()`

NocoBase 3 chủ đích không cung cấp một endpoint ghi chung `/api/config` gom lẫn mọi thiết lập của ứng dụng. Các thiết lập có thể chỉnh sửa thuộc về route riêng của từng phân hệ nghiệp vụ (ví dụ `/api/feature/settings`) và trang System settings tương ứng, được bảo vệ bằng middleware xác thực và guard phân quyền quản trị (xem [Định tuyến](routes.md) và [Phân quyền](authorization.md)).

Hàm trợ giúp `sectionSettings()` từ `@nocobase/app-server/config` xử lý trọn gói việc đọc có che bí mật, tự động chuyển sang chỉ đọc khi `config.store.type: none`, danh sách trường cho phép (allowlist), bỏ qua giá trị giữ chỗ `[redacted]`, chuyển đổi `null` hoặc giá trị nền về `unset`, khóa lạc quan qua `expectedRevision` và ánh xạ chuẩn sang `ApiError` (tự gọi `app.config.toApiError()` bên trong nên bạn không cần tự dịch lỗi trong `onError`):

```ts
// server/routes/feature-settings.ts
import type { Application } from '@nocobase/app-server/application';
import { sectionSettings } from '@nocobase/app-server/config';
import { apiValidator, defineApiRoutes } from '@nocobase/app-server/router';
import { authenticationToken } from '@nocobase/app-plugin-authentication/server';
import { authorizationToken } from '@nocobase/app-plugin-authorization/server';
import { Hono } from 'hono';
import { z } from 'zod';

const READ_FIELDS = ['timeoutMs', 'enabled', 'pageSize', 'apiSecret'] as const;
const WRITE_FIELDS = ['enabled', 'pageSize', 'apiSecret'] as const;

const PatchInput = z.object({
  revision: z.string().min(1),
  enabled: z.boolean().optional(),
  pageSize: z.number().int().min(1).max(100).optional(),
  apiSecret: z.string().nullable().optional(),
});

// FEATURE_SETTINGS_READ / FEATURE_SETTINGS_MANAGE là các hành động phân quyền được khai báo trong module phân quyền của bạn
export const featureSettingsRoutes = defineApiRoutes<Application>((app) => {
  const auth = app.container.resolve(authenticationToken);
  const authz = app.container.resolve(authorizationToken);
  const readFacade = sectionSettings(app.config, 'feature', {
    fields: READ_FIELDS,
  });
  const writeFacade = sectionSettings(app.config, 'feature', {
    fields: WRITE_FIELDS,
  });

  const router = new Hono();

  router.get(
    '/feature/settings',
    auth.required(),
    authz.guard(FEATURE_SETTINGS_READ),
    async (c) => {
      const canManage = await c.var.authz.can(FEATURE_SETTINGS_MANAGE);
      return c.json({ data: readFacade.read({ canUpdate: canManage }) });
    },
  );

  router.patch(
    '/feature/settings',
    auth.required(),
    authz.guard(FEATURE_SETTINGS_MANAGE),
    apiValidator('json', PatchInput),
    async (c) => {
      const { revision, ...values } = c.req.valid('json');
      const result = await writeFacade.update(values, {
        expectedRevision: revision,
        actor: c.var.authz.identity.principal.id,
      });
      return c.json({
        data: {
          ...readFacade.read({ canUpdate: true }),
          takesEffect: result.takesEffect,
          hint: result.hint,
        },
      });
    },
  );

  return router;
});
```

Nối `featureSettingsRoutes` vào mảng export trong `server/routes/index.ts` để phục vụ `/api/feature/settings`. Khi đã nối với trang **System settings › Feature configuration** và lưu thay đổi, giao diện sẽ tự động hiển thị nguồn hiệu lực của từng trường (`deployment`, `defaults`, `store`), nhãn yêu cầu khởi động lại, ký hiệu giữ chỗ bí mật `[redacted]` và phản hồi hiệu lực trực tiếp:

![System settings › Feature configuration: khung bên trái hiển thị tham số tĩnh chỉ áp dụng sau khởi động lại (nguồn: deployment), công tắc và kích thước trang chỉnh sửa trực tiếp (nguồn: store) cùng API secret đã được che ([redacted]); khung bên phải đọc cả app.config.public lẫn hook client/config/feature.ts](/assets/develop/configuration/app-server-feature-settings-zh.png)

- Khi thao tác ghi sửa đổi một trường `apply: 'restart'`, frontend có thể kiểm tra `takesEffect` (`'restart'` / `'restartAll'`) để nhắc quản trị viên khởi động lại, hoặc gọi `app.config.requestRestart({ scope: 'auto', reason, actor })` khi có quyền khởi động lại và có trình điều phối (orchestrator).
- Để điều phối thao tác ghi chi tiết hơn, hãy dùng trực tiếp các hàm tầng thấp `planLeafPatch()`, `commitNamedEntryChanges()` và `app.config.toApiError()`.

### Quản lý các mục đặt tên động (như `providers.*`)

Nếu một mục cấu hình quản lý các mục đặt tên có thể thêm/xóa động (chẳng hạn nhiều kết nối dịch vụ bên ngoài), hãy kết hợp `dynamicEntries`, `variants` và `references` trong `defineAppConfig()`, rồi dùng `namedEntryConfig()` và `findConfigReferences()` trong route. Để xem bản khai báo đầy đủ và ví dụ thực tế, hãy tham khảo [Phát triển plugin › Mở rộng cấu hình](../../plugins/extensions/configuration.md).

## Kiểm tra trong quá trình phát triển và chẩn đoán qua CLI

Sau khi thêm hoặc cập nhật `server/config/*.ts`, hãy dùng CLI tích hợp sẵn để kiểm tra khai báo, rà soát các khóa công bố, xem biến môi trường và truy vết thứ tự ghi đè giữa các lớp.

### 1. Kiểm tra khai báo và xem các khóa công bố

```bash
pnpm nocobase config check --strict
```

Đầu ra mẫu (cho thấy `feature.enabled` và `feature.pageSize` được công bố an toàn vào `config.public`, trong khi `feature.timeoutMs` và `feature.apiSecret` chỉ giữ lại trên máy chủ):

```text
Checked /path/to/app/config.yml
Published to the browser (config.public):
  auth.emailAndPassword.enabled = true
  feature.enabled = true
  feature.pageSize = 30
No problems found.
```

### 2. Truy vết ghi đè theo từng lớp cho một đường dẫn (`--explain`)

Ví dụ, với mặc định trong code là `20`, `config.yml` đặt là `30` và quản trị viên đã lưu trực tuyến là `25`, hãy truyền tạm `FEATURE_PAGE_SIZE=15` để kiểm chứng thứ tự ưu tiên:

```bash
FEATURE_PAGE_SIZE=15 pnpm nocobase config get feature.pageSize --explain
```

Đầu ra hiển thị đủ bốn lớp nguồn, giá trị hiệu lực cuối cùng và lý do trường bị chuyển sang chỉ đọc do biến môi trường (`lockedByEnv`):

```text
feature.pageSize = 15 (FEATURE_PAGE_SIZE)
feature.pageSize:
  defaults: 20
  deployment (config.yml): 30
  store: 25
  env (FEATURE_PAGE_SIZE): 15
  effective: 15 from FEATURE_PAGE_SIZE (lockedByEnv)
  policy: editable=false, apply=live, recommendedTarget=env
Revisions: file=d7b78bebd9c5083c, store=5
```

### 3. Xem danh sách biến môi trường đã khai báo và manifest cấu hình

```bash
# Liệt kê toàn bộ biến môi trường do ứng dụng khai báo (các mục [secret] tự động được che)
pnpm nocobase config env

# Xuất siêu dữ liệu cấu hình đầy đủ của một mục (writable, public, secret, apply, liveMode, v.v.)
pnpm nocobase config manifest --section feature
```

Trích đoạn đầu ra `config env` cho mục `feature`:

```text
○ FEATURE_API_SECRET   feature.apiSecret — Server-only shared secret sealed in the config store.  [secret]
○ FEATURE_ENABLED      feature.enabled — Enable or disable the application feature.
○ FEATURE_PAGE_SIZE    feature.pageSize — Default number of items returned per page (1-100).
○ FEATURE_TIMEOUT_MS   feature.timeoutMs — Request timeout in milliseconds (100-30000). Changing it requires a restart.
```

Khi chạy `pnpm build`, hệ thống tự động sinh `dist/config-manifest.json` và `dist/variables.json` phục vụ công cụ triển khai mà không bao giờ đóng gói tệp `.env` hay `config.yml` cục bộ vào sản phẩm build.

### Danh mục kiểm tra lỗi thường gặp

- **Truyền `null` thay vì chuỗi rỗng `""` để đặt lại về mặc định**: ghi `""` sẽ để lại một bản ghi đè trong `store` tiếp tục che lấp `config.yml`. Truyền `null` hoặc giá trị nền triển khai để `sectionSettings()` / `planLeafPatch()` tự động chuyển thay đổi thành `unset`.
- **Không bao giờ commit `config.yml` hoặc `.env` lên Git**: chỉ commit `config.example.yml`, và tuyệt đối không đưa mật khẩu hay bí mật thật vào tệp ví dụ.
- **Khai báo mọi biến môi trường thông qua `defineAppConfig()`**: bỏ qua `app.config.get()` để đọc trực tiếp `process.env` sẽ làm mất khả năng liệt kê trong `config env`, `dist/variables.json`, tự động ẩn bí mật và kiểm tra kiểu dữ liệu.

## Tài liệu liên quan

- Đọc hai kênh trên trình duyệt và cấu hình client mức mã nguồn: [Client › Cấu hình](../client/configuration.md)
- Hướng dẫn vận hành `config.yml` và xoay vòng khóa chính: [Hướng dẫn sử dụng › Cấu hình ứng dụng](../../../manual/operations/configuration.md)
- Cấu hình plugin hai phía không cần mẫu, biến thể động và migration khi nâng cấp: [Phát triển plugin › Mở rộng cấu hình](../../plugins/extensions/configuration.md)
- Ranh giới cấu hình Portal và lưu giữ khi gỡ cài đặt: [Phát triển portal › Mở rộng cấu hình](../../portal/extensions/configuration.md)
- Nạp cấu hình năm lớp, bộ đối soát, lưu trữ mã hóa và đồng bộ đa instance: [Nạp cấu hình](../../framework/configuration-loading.md)
- Các mục tích hợp sẵn, biến môi trường và mã lỗi: [Tham chiếu cấu hình](../../reference/configuration.md)
- Đầy đủ tùy chọn dòng lệnh: [Tham chiếu CLI](../../reference/cli.md)
