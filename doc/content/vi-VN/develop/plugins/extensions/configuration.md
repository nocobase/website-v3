---
title: Mở rộng cấu hình
metaDescription: "Làm chủ trọn vòng đời cấu hình plugin NocoBase 3: chọn đúng điểm vào với ba ranh giới tách biệt, cung cấp cấu hình server và client không cần tệp mẫu qua defineServerPlugin({ config }) và defineClientPlugin({ config }), hỗ trợ ghi đè phía ứng dụng chủ, tiếp quản bằng replaces, biến thể động và migration kho cấu hình."
---

Khi xây dựng một plugin có thể tái sử dụng, bạn sẽ gặp một bài toán thực tế: mã nguồn plugin không thể biết trước thông tin xác thực ngoài, ngưỡng timeout hay nhu cầu tùy biến giao diện của từng ứng dụng chủ; đồng thời, plugin tuyệt đối không được đọc ghi trực tiếp `config.yml` của ứng dụng chủ, cũng không được ép ứng dụng chủ phải duy trì các tệp cấu hình khuôn mẫu cho mọi plugin được cài đặt.

Để giải quyết bài toán này, NocoBase 3 thiết kế cấu hình plugin theo mô hình **không tệp mẫu (zero-template)** đối xứng hai phía — **plugin tích hợp sẵn cấu hình mặc định, còn ứng dụng chủ chỉ ghi đè khi thực sự cần**:

- Plugin khai báo trực tiếp mục cấu hình server ngay bên trong `defineServerPlugin({ config })` (và đối xứng trong `defineClientPlugin({ config })` khi cần móc mã nguồn chỉ chạy trên trình duyệt), **mà không phải sao chép bất kỳ tệp mẫu nào vào kho mã nguồn của ứng dụng chủ**.
- Ứng dụng chủ chỉ cần đăng ký plugin trong `server/plugins.ts` và `client/plugins.ts` là có thể dùng ngay — các lệnh `config check`, `config env` và `config manifest` sẽ tự động nhận diện.
- Chỉ khi ứng dụng chủ thực sự cần tùy chỉnh giá trị mặc định, điều chỉnh quy tắc hoặc thay đổi callback phía frontend, ứng dụng mới ghi đè mục cùng tên dưới `server/config/` hoặc `client/config/` của mình.

Về các kiến thức cơ bản phía ứng dụng như `defineAppConfig()`, `writable`, `sectionSettings()` và mô hình hai kênh trình duyệt, hãy xem [Cấu hình server](../../app/server/configuration.md) và [Cấu hình client](../../app/client/configuration.md). Dưới đây, chúng ta dùng plugin tham chiếu chính thức **`@nocobase/app-plugin-config-example` (mục `example`)** để đi từng bước qua mở rộng cấu hình hai phía chạy được thực tế, tích hợp không tệp mẫu, biến thể động, tiếp quản thương mại và migration nâng cấp.

## Chọn đúng điểm vào với ba ranh giới

Trước khi thêm tham số hay móc tùy biến vào plugin, hãy chọn đúng nơi đặt dựa trên ba ranh giới không chồng chéo:

| Nhu cầu | Bên sở hữu duy nhất | Cách ứng dụng chủ thay đổi / đọc lúc chạy |
| --- | --- | --- |
| **Thiết lập do người vận hành hoặc quản trị viên thay đổi** (cần `config.yml`, biến môi trường, `secret`, xác thực dữ liệu hoặc lưu trực tuyến — dù dùng ở server hay client) | `defineServerPlugin({ config })` (đánh dấu các trường trình duyệt được đọc là `public: true`) | Ứng dụng chủ cấu hình qua `config.yml` / `.env` / giao diện Settings, hoặc ghi đè `server/config/<name>.ts` khi cần; server đọc `app.config.get()`, client đọc `app.config.public.get()` |
| **Giá trị mặc định runtime hoặc móc không tuần tự hóa được chỉ dùng trên trình duyệt** (callback, instance lớp, mảng client plugin) | `defineClientPlugin({ config })` (tùy chọn; bỏ qua nếu không dùng) | Ứng dụng chủ ghi đè `client/config/<name>.ts` khi cần; client đọc `app.config.get()` |
| **Công tắc cấu trúc tại thời điểm lắp ráp** (kiểm soát những route hay provider nào của plugin được đăng ký) | Tham số `options` của `defineClientPlugin<TOptions>()` | Ứng dụng chủ truyền tùy chọn trong `client/plugins.ts`, ví dụ `configExample({ ... })` |

*(Nếu bạn cần lưu nhiều bản ghi nghiệp vụ, phân trang/lọc truy vấn hoặc cô lập dữ liệu theo phòng ban/vai trò, hãy tạo bảng nghiệp vụ trong `database/migrations/` — những dữ liệu đó không thuộc về `AppConfig`.)*

Tuân thủ ba nguyên tắc cứng:

- **Không bao giờ đọc ghi trực tiếp `config.yml` hay đọc tùy tiện `process.env`**: hãy khai báo `env` trong `fields` của `defineAppConfig()` ở phía server và chỉ đọc giá trị đã phân giải thông qua `app.config`.
- **Không bao giờ đưa dữ liệu bí mật vào `public`**: giá trị nhạy cảm phải ở lại phía server; cả kiểu TypeScript lẫn bước kiểm tra khởi động đều từ chối khai báo đồng thời `public: true` và `secret: true` trên cùng một trường.
- **Không bao giờ mặc định kho lưu trữ cấu hình trong cơ sở dữ liệu luôn bật**: ứng dụng chủ có thể chạy với `config.store.type: none`.

## Bước 1: Cung cấp cấu hình server tích hợp sẵn (không tệp mẫu)

### Viết factory cấu hình không có tác dụng phụ

Đặt factory cấu hình trong một mô-đun độc lập `server/config.ts` và export nó từ `./config` và `./server`. Việc import tệp này tuyệt đối không được mở kết nối, truy cập cơ sở dữ liệu hay đọc trực tiếp `process.env`:

```ts
// packages/app-plugin-config-example/server/config.ts
import {
  defineAppConfig,
  type AppConfigDefinition,
  type AppConfigFactory,
} from '@nocobase/app-server/config';

export interface ExampleConfig {
  readonly timeoutMs?: number;
  readonly enabled?: boolean;
  readonly pageSize?: number;
  readonly apiSecret?: string;
  readonly defaultProvider?: string;
  readonly providers?: Readonly<Record<string, ExampleProviderConfig>>;
}

export function defineExampleConfig(
  overrides: Partial<AppConfigDefinition<ExampleConfig>> = {},
): AppConfigFactory<ExampleConfig> {
  return defineAppConfig<ExampleConfig>({
    ...overrides,
    fields: {
      timeoutMs: {
        type: 'number',
        default: 3_000,
        apply: 'restart', // Tham số triển khai tĩnh; cần khởi động lại và không sửa trên UI
        env: { name: 'EXAMPLE_TIMEOUT_MS', integer: true },
        description:
          'Request timeout in milliseconds (100-30000). Changing it requires a restart.',
        examples: [1500, 3000, 5000],
      },
      enabled: {
        type: 'boolean',
        default: true,
        writable: true,
        apply: 'live',
        public: true,
        env: 'EXAMPLE_ENABLED',
        description: 'Enable or disable the example feature.',
      },
      pageSize: {
        type: 'number',
        default: 20,
        writable: true,
        apply: 'live',
        public: true,
        env: { name: 'EXAMPLE_PAGE_SIZE', integer: true },
        description: 'Maximum number of items returned per request (1-100).',
        examples: [10, 20, 50],
      },
      apiSecret: {
        type: 'string',
        secret: true, // Tự động ẩn khi trả ra và mã hóa khi lưu; env kế thừa secret: true và tính tùy chọn
        writable: true,
        apply: 'live',
        env: 'EXAMPLE_API_SECRET',
        description: 'Server-only shared secret sealed in the store.',
      },
      defaultProvider: {
        type: 'string',
        writable: true,
        apply: 'live',
        references: 'example.providers',
        description: 'Default provider name under example.providers.',
      },
      ...overrides.fields,
    },
    validate: [validateExample, ...extraValidators],
  });
}

export const exampleConfig: AppConfigFactory<ExampleConfig> =
  defineExampleConfig();
```

### Gắn vào `defineServerPlugin({ config })`

Khai báo trực tiếp mục cấu hình tích hợp sẵn của plugin (cùng các biến thể động tích hợp sẵn trong `configVariants`) ngay trong `server/plugin.ts`. Bạn không cần thư mục `templates/`, tệp `tsconfig.templates.json` hay bất kỳ khai báo manifest cấu hình bổ sung nào trong `package.json`:

```ts
// packages/app-plugin-config-example/server/plugin.ts
import path from 'node:path';
import {
  defineServerPlugin,
  type AppServerPlugin,
} from '@nocobase/app-server/plugins';
import {
  exampleConfig,
  httpProviderVariant,
  localProviderVariant,
} from './config.js';
import { ExampleServiceProvider } from './provider.js';
import { settingsRoutes } from './routes.js';

const exampleServerPlugin: AppServerPlugin = defineServerPlugin({
  packageName: '@nocobase/app-plugin-config-example',
  baseDir: path.resolve(import.meta.dirname, '..'),
  // Tự động kích hoạt khi ứng dụng chủ đăng ký; được nhận diện bởi config check, config env và config manifest
  config: {
    example: exampleConfig,
  },
  configVariants: [localProviderVariant, httpProviderVariant],
  serviceProviders: [ExampleServiceProvider],
  routes: [settingsRoutes],
  database: {
    migrations: './database/migrations',
  },
});

export default exampleServerPlugin;
```

- Các lớp `ServiceProvider` phía server tuyệt đối không được đọc các mục `writable` trong `register()` (làm vậy sẽ phát lỗi `CONFIG_READ_BEFORE_STORE`); hãy đọc bằng `this.app.config.get<ExampleConfig>('example')` trong `boot()` hoặc ngay lúc sử dụng. `liveMode` mặc định là `'read-on-use'` và không cần viết mã đăng ký theo dõi; chỉ khai báo `liveMode: 'subscribe'` và đăng ký trong `boot()` / hủy đăng ký trong `shutdown()` khi cần chủ động dựng lại kết nối hoặc cache trong bộ nhớ.
- Dùng `requiredConfigSections` khi **phụ thuộc vào một mục cấu hình đã có thuộc về plugin khác hoặc framework** (ví dụ plugin mở rộng phụ thuộc vào `example` hoặc `notification`); các mục được khai báo qua chính `config` của plugin sẽ tự động được đăng ký.

## Bước 2: Đọc cấu hình phía Client và cấu hình mã chỉ dành cho trình duyệt

### Đọc cấu hình do server công bố (`app.config.public`)

Mở rộng kiểu `PublicAppConfig` trong một mô-đun client (và import từ `client/plugin.ts`) để ứng dụng chủ cùng các plugin tuyến sau có đầy đủ gợi ý kiểu:

```ts
// packages/app-plugin-config-example/client/public-config.ts
import type { ClientApplication } from '@nocobase/app-client';

declare module '@nocobase/app-client' {
  interface PublicAppConfig {
    example: {
      enabled?: boolean;
      pageSize?: number;
    };
  }
}

export function readExamplePublic(app: Pick<ClientApplication, 'config'>) {
  return {
    enabled: app.config.public.get('example.enabled', true),
    pageSize: app.config.public.get('example.pageSize', 20),
  };
}
```

### Khai báo móc mã trình duyệt theo nhu cầu (`defineClientPlugin({ config })`)

Nếu plugin không có callback hook hay mảng client plugin nào chỉ dùng trên trình duyệt, hãy bỏ qua hoàn toàn bước này. Khi cần các giá trị mặc định và callback trên trình duyệt để ứng dụng chủ có thể ghi đè theo nhu cầu, hãy gắn chúng đối xứng vào `defineClientPlugin({ config })`:

```ts
// packages/app-plugin-config-example/client/config.ts
import { defineAppConfig, type AppConfigFactory } from '@nocobase/app-client';

export interface ExampleClientItem {
  readonly id: string;
  readonly category: string;
  readonly title: string;
  readonly summary: string;
}

export interface ExampleClientConfig {
  readonly labelPrefix?: string;
  readonly minQueryLength?: number;
  readonly formatTitle?: (item: ExampleClientItem) => string;
}

declare module '@nocobase/app-client' {
  interface ClientAppConfig {
    example: ExampleClientConfig;
  }
}

export function defaultFormatTitle(item: ExampleClientItem): string {
  return item.title.trim();
}

export const defaultExampleClientConfig: AppConfigFactory<ExampleClientConfig> =
  defineAppConfig<ExampleClientConfig>(() => ({
    labelPrefix: 'Example',
    minQueryLength: 2,
    formatTitle: defaultFormatTitle,
  }));

export function defineExampleClientConfig(
  factory: AppConfigFactory<ExampleClientConfig> = defaultExampleClientConfig,
): AppConfigFactory<ExampleClientConfig> {
  return defineAppConfig(factory);
}
```

Đăng ký cấu hình client mặc định qua `config` trong `client/plugin.ts` và gắn trang cài đặt dưới nhóm **System settings › Application**:

```ts
// packages/app-plugin-config-example/client/plugin.ts
import {
  defineClientPlugin,
  defineSystemSettingsRoutes,
  SYSTEM_SETTINGS_CATEGORIES,
  type AppClientPluginFactory,
} from '@nocobase/app-client/plugins';
import { SlidersHorizontal } from 'lucide-react';
import { exampleSettingsPageAccess } from '../shared/access.js';
import { defaultExampleClientConfig } from './config.js';
import locales from './locales/index.js';
import './public-config.js';
import serviceProviders from './service-provider.js';

const exampleClientPlugin: AppClientPluginFactory = defineClientPlugin({
  packageName: '@nocobase/app-plugin-config-example',
  locales,
  // Cấu hình mặc định không tệp mẫu, độ ưu tiên thấp hơn client/config/index.ts của ứng dụng chủ và server client.*
  config: {
    example: defaultExampleClientConfig,
  },
  serviceProviders,
  routes: defineSystemSettingsRoutes([
    {
      name: 'exampleSettings',
      parent: SYSTEM_SETTINGS_CATEGORIES.application,
      path: '/example',
      auth: 'required',
      authz: exampleSettingsPageAccess,
      navigation: {
        title: 'navigation.title',
        description: 'navigation.description',
        icon: SlidersHorizontal,
        order: 250,
      },
      breadcrumb: { title: 'navigation.title' },
      componentLoader: () => import('./pages/settings-page.js'),
    },
  ]),
});

export default exampleClientPlugin;
```

## Bước 3: Xác minh tích hợp không tệp mẫu, ghi đè từ ứng dụng chủ và tiếp quản thương mại

### Tích hợp không tệp mẫu vào ứng dụng chủ và kết quả thực tế

Trong ứng dụng chủ, chỉ cần đăng ký điểm vào của plugin là đủ (**không cần thêm tệp mẫu `example.ts` nào** dưới `server/config/` hay `client/config/`):

```bash
pnpm nocobase plugin register @nocobase/app-plugin-config-example --no-install
pnpm nocobase config check --strict
pnpm nocobase config manifest --section example
pnpm nocobase config env
```

Khởi chạy ứng dụng và mở **System settings › Config example** để sử dụng ngay các tham số tĩnh chỉ đọc, cập nhật trực tuyến áp dụng ngay, xoay vòng secret dạng `[redacted]`, gắn nhà cung cấp mặc định và khung xem trước trực tiếp ở bên phải:

![System settings › Config example (Basic settings): hoạt động trọn vẹn không cần tệp mẫu cấu hình phía ứng dụng chủ; khung bên trái hiển thị các thiết lập server chỉ đọc và chỉnh sửa trực tuyến, khung bên phải xem trước cả cấu hình công khai từ server lẫn móc cấu hình phía client](/assets/develop/configuration/plugin-example-basic-zh.png)

Chạy `pnpm nocobase config manifest --section example` xác nhận hệ thống cấu hình tự động nhận diện đầy đủ mọi trường, mục kênh công khai, secret và biến thể động do plugin khai báo:

```json
{
  "schemaVersion": 1,
  "sections": {
    "example": {
      "bootstrap": false,
      "writable": ["providers.*.type", "enabled", "pageSize", "apiSecret", "defaultProvider"],
      "liveMode": "read-on-use",
      "secret": ["apiSecret"],
      "public": ["enabled", "pageSize"],
      "variants": {
        "providers.*": {
          "by": "type",
          "fields": {
            "local": ["enabled", "prefix"],
            "http": ["enabled", "endpoint", "apiKey"]
          }
        }
      },
      "dynamicEntries": {
        "providers.*": {
          "keyPattern": "^[a-z][a-z0-9-]*$",
          "reserved": ["default"],
          "isolated": true
        }
      }
    }
  }
}
```

`pnpm nocobase config env` cũng tự động liệt kê toàn bộ biến môi trường do plugin khai báo:

```text
○ EXAMPLE_API_SECRET   example.apiSecret — Server-only shared secret sealed in the store.  [secret]
○ EXAMPLE_ENABLED      example.enabled — Enable or disable the example feature.
○ EXAMPLE_PAGE_SIZE    example.pageSize — Maximum number of items returned per request (1-100).
○ EXAMPLE_TIMEOUT_MS   example.timeoutMs — Request timeout in milliseconds (100-30000). Changing it requires a restart.
```

### Ghi đè theo nhu cầu phía ứng dụng chủ và thứ tự ưu tiên gộp

Chỉ khi ứng dụng chủ thực sự cần tùy biến giá trị mặc định, quy tắc hoặc móc giao diện frontend, ứng dụng mới tự tạo tệp mục cấu hình cùng tên và đăng ký nó trong `index.ts`:

- **Ghi đè móc mã client (`client/config/example.ts` của ứng dụng chủ)**: export ``defineExampleClientConfig(() => ({ formatTitle: (item) => `[${item.id}] ${item.title}` }))``; mọi trường không bị ghi đè sẽ tự động giữ nguyên giá trị mặc định của plugin.
- **Ghi đè mục cấu hình server (`server/config/example.ts` của ứng dụng chủ)**:
  - Export một factory gọn nhẹ không có `.rules`, ví dụ `defineAppConfig(() => ({ pageSize: 50 }))`, sẽ gộp sâu các giá trị mặc định bị ghi đè trong khi vẫn giữ nguyên toàn bộ quy tắc `fields`, `env`, `public`, `secret`, `writable` và `validate` của plugin;
  - Export một factory đầy đủ có `.rules`, ví dụ `defineExampleConfig({ ... })`, sẽ chuyển toàn bộ quyền sở hữu quy tắc và bộ xác thực của mục đó cho ứng dụng chủ (mà không chạy trùng bộ xác thực).

Thứ tự ưu tiên gộp (từ thấp nhất đến cao nhất):
- **Server**: `cấu hình plugin < server/config/ của ứng dụng chủ < config.yml < kho cấu hình trực tuyến trong cơ sở dữ liệu < biến môi trường < ghi đè trong bộ nhớ tiến trình`
- **Client**: `cấu hình plugin < client/config/ của ứng dụng chủ < server client.* (các khóa shell đã khai báo)`

### Bảo vệ chống xung đột và tiếp quản thương mại (`replaces`)

Hai plugin thông thường cùng khai báo một tên mục sẽ báo lỗi ngay lúc khởi động. Khi một plugin mở rộng hoặc plugin thương mại cần tiếp quản mục cấu hình của plugin nền (ví dụ để bổ sung trường và quy tắc xác thực thương mại), hãy khai báo tường minh `replaces` trong `defineServerPlugin({ config })` (hoặc đối xứng trong `defineClientPlugin({ config })`) mà không cần sửa bất kỳ tệp nào của ứng dụng chủ:

```ts
// packages/app-plugin-config-example-pro/server/plugin.ts
export default defineServerPlugin({
  packageName: '@acme/app-plugin-config-example-pro',
  baseDir: path.resolve(import.meta.dirname, '..'),
  config: {
    example: {
      factory: defineExampleProConfig(),
      replaces: '@nocobase/app-plugin-config-example',
    },
  },
  serviceProviders,
  routes,
});
```

Bất kể thứ tự đăng ký giữa plugin nền và plugin mở rộng, plugin khai báo thay thế luôn thắng một cách tất định. Khi gỡ plugin mở rộng, hệ thống tự động quay về mục cấu hình của plugin nền, trong khi các bản ghi đè thuộc ứng dụng chủ luôn giữ độ ưu tiên cao nhất.

## Trang cài đặt của plugin và các ràng buộc API

Khi plugin mở chức năng chỉnh sửa trực tuyến cho quản trị viên, hãy tái sử dụng `sectionSettings()` trong [Cấu hình server](../../app/server/configuration.md) (hàm này xử lý sẵn che giấu secret, chế độ chỉ đọc dự phòng khi `config.store.type: none`, danh sách trường cho phép, bỏ qua giá trị `[redacted]`, khóa lạc quan và ánh xạ `ApiError`) và tuân thủ ba ranh giới plugin sau:

- **System settings và Personal settings**: gắn các thiết lập ghi được toàn ứng dụng vào System settings bằng `defineSystemSettingsRoutes()` (xem [Mở rộng Client](client.md)) và đăng ký phân quyền bằng `authz.resources.define()` trong pha `boot()` phía server; lưu các tùy chọn cá nhân qua `definePersonalSettingsRoutes()` vào tùy chọn người dùng thay vì `AppConfig`.
- **Phản hồi người dùng và nhật ký kiểm toán**: báo kết quả thao tác trên giao diện thông qua `useToaster()` (kết hợp `errorToastOptions(error)` khi lỗi); chú thích các route ghi bằng `describeAudit(false)` (`@nocobase/audit`) để tránh ghi trùng với nhật ký kiểm toán đã ẩn dữ liệu nhạy cảm của chính dịch vụ cấu hình, và tùy chọn đánh dấu các route đọc bằng `'x-agent-read-opt-out'` trong `describeRoute()`.
- **Tuyệt đối không làm lộ secret dạng văn bản thuần**: payload phản hồi phải luôn lấy từ `settings.read()` / `config.items()` đã ẩn secret; không bao giờ gửi `layers({ redacted: false })` về client.

## Mục động có tên và mở rộng biến thể liên plugin

### Nhóm mục động và bảo vệ tham chiếu chéo giữa các trường

Khi một plugin quản lý nhiều mục có tên đồng nhất hoặc dị thể (như `example.providers.*` trong `@nocobase/app-plugin-config-example`, hỗ trợ biến thể `local` và `http`), hãy kết hợp `dynamicEntries`, `variants`, `defineConfigVariant()` và `references`, đồng thời ghép đôi với `namedEntryConfig()` và `findConfigReferences()` trong các route:

```ts
// packages/app-plugin-config-example/server/config.ts
import {
  defineConfigVariant,
  type NormalizedConfigVariant,
} from '@nocobase/app-server/config';

export const localProviderVariant: NormalizedConfigVariant =
  defineConfigVariant({
    section: 'example',
    group: 'providers.*',
    variant: 'local',
    fields: {
      enabled: { type: 'boolean', writable: true },
      prefix: {
        type: 'string',
        writable: true,
        description: 'Optional key prefix used by the local provider.',
        examples: ['app_', 'demo_'],
      },
    },
  });

export const httpProviderVariant: NormalizedConfigVariant = defineConfigVariant(
  {
    section: 'example',
    group: 'providers.*',
    variant: 'http',
    fields: {
      enabled: { type: 'boolean', writable: true },
      endpoint: {
        type: 'string',
        required: true,
        writable: true,
        description: 'Remote HTTP provider endpoint URL.',
      },
      apiKey: {
        type: 'string',
        secret: true,
        writable: true,
        description: 'API key sent to the remote HTTP provider.',
      },
    },
    validate(entry, context) {
      if (
        typeof entry.endpoint !== 'string' ||
        !/^https?:\/\/\S+$/u.test(entry.endpoint.trim())
      ) {
        context.error('endpoint', 'must be an http:// or https:// URL.');
      }
    },
  },
);
```

Sau khi bật `dynamicEntries`, `variants` và `defaultProvider.references: 'example.providers'` trong `defineExampleConfig()`, quản trị viên có thể tạo mới mục trực tuyến, chuyển đổi giữa các biểu mẫu biến thể và xóa mục an toàn với lớp bảo vệ tham chiếu trên tab **Named providers**:

![System settings › Config example (Named providers): tạo trực tuyến các nhà cung cấp có tên dị thể gồm local (primary) và http (remote, đã cấu hình secret), với findConfigReferences() ngăn chặn xóa nhầm nhà cung cấp mặc định đang hoạt động](/assets/develop/configuration/plugin-example-providers-zh.png)

> [!TIP]
> Trong các plugin tích hợp sẵn dùng ở môi trường production, quản lý đa nhà cung cấp như **System settings › Mail** được xây dựng trên chính cơ chế `dynamicEntries` và `variants` này:
>
> ![Ví dụ đa biến thể tích hợp sẵn: System settings › Mail quản lý nhiều nhà cung cấp email bằng cùng cơ chế nhóm động và xác thực biến thể](https://static-docs.nocobase.com/v3/manual/foundation/mail-settings-v2.webp)

### Mở rộng nhóm động của ứng dụng chủ giữa các plugin (`configVariants`)

Để bổ sung một biến thể mới vào nhóm động sẵn có thuộc framework hoặc một plugin khác (như `example.providers.*`, `auth.authenticators.*` hay `notification.channels.*`), không bao giờ sao chép mục cấu hình của ứng dụng chủ — hãy export biến thể đó và gắn vào qua `defineServerPlugin({ configVariants })`:

```ts
// packages/app-plugin-config-example-webhook/server/plugin.ts
import path from 'node:path';
import { defineConfigVariant } from '@nocobase/app-server/config';
import { defineServerPlugin } from '@nocobase/app-server/plugins';

export const webhookProviderVariant = defineConfigVariant({
  section: 'example',
  group: 'providers.*',
  variant: 'webhook',
  fields: {
    enabled: { type: 'boolean', default: true, writable: true },
    url: { type: 'string', required: true, writable: true },
    signingSecret: { type: 'string', secret: true, writable: true },
  },
});

export default defineServerPlugin({
  packageName: '@acme/app-plugin-config-example-webhook',
  baseDir: path.resolve(import.meta.dirname, '..'),
  requiredConfigSections: ['example'],
  configVariants: [webhookProviderVariant],
  serviceProviders: [],
});
```

`resolveAppRuntime()` tự động hợp nhất toàn bộ `configVariants` của mọi plugin trước khi nạp biến môi trường và mở kho cấu hình. Để bổ sung phương thức xác thực, hãy tái sử dụng `defineAuthenticatorVariant()` từ `@nocobase/app-plugin-authentication/server`.

## Migration nâng cấp cho cấu hình ghi được và secret

Các giá trị ghi được do quản trị viên lưu trực tuyến được lưu theo đường dẫn đầy đủ (như `example.pageSize`) trong bảng `configEntries`. Khi phiên bản sau đổi tên hoặc xóa một đường dẫn ghi được, hay di chuyển thiết lập cũ từ bảng nghiệp vụ sang kho cấu hình runtime, hãy sử dụng các hàm trợ giúp migration từ `@nocobase/app-plugin-config/server/migration` (và khai báo `@nocobase/app-plugin-config` trong `peerDependencies`).

**Luôn giữ nguyên transaction migration mặc định (không đặt `transaction: false`)** để việc cập nhật dữ liệu và `configMeta.revision` được commit nguyên tử; trên cơ sở dữ liệu mới tinh chưa có bảng này, các hàm trợ giúp sẽ trả về `'missing'` an toàn:

```ts
// packages/app-plugin-config-example/database/migrations/202702010001_migrate_example_store.ts
import {
  removeConfigStoreEntry,
  renameConfigStoreEntry,
  seedConfigStoreEntries,
} from '@nocobase/app-plugin-config/server/migration';
import { defineMigration, type MigrationDefinition } from '@nocobase/db';

const migration: MigrationDefinition = defineMigration({
  name: '202702010001_migrate_example_store',
  async up(context) {
    // 1. Đổi tên đường dẫn cũ (giá trị niêm phong được mở khóa theo đường dẫn cũ và niêm phong lại theo đường dẫn mới; trả về 'skipped' nếu đích đã tồn tại)
    if (
      (await renameConfigStoreEntry(
        context,
        'example.limit',
        'example.pageSize',
      )) === 'skipped'
    ) {
      await removeConfigStoreEntry(context, 'example.limit');
    }

    // 2. Xóa đường dẫn đã ngừng dùng
    await removeConfigStoreEntry(context, 'example.legacyFlag');

    // 3. Khi nạp các giá trị hiện có từ bảng cũ, luôn đánh dấu secret: true cho đường dẫn nhạy cảm
    await seedConfigStoreEntries(context, [
      { path: 'example.apiSecret', value: legacySecret, secret: true, updatedBy: 'migration' },
    ]);
  },
  irreversible: true,
});

export default migration;
```

- Không bao giờ đổi tên trực tiếp một đường dẫn văn bản thuần thành đường dẫn secret (lúc khởi động sẽ lỗi `CONFIG_STORE_UNSEALABLE`). `seedConfigStoreEntries()` bỏ qua giá trị `null` / `undefined`, mặc định chạy lũy đẳng (bỏ qua khóa đã tồn tại trừ khi truyền `{ overwrite: true }`), và dừng kèm lỗi `CONFIG_SECRET_REQUIRES_SEALED_STORE` nếu dùng `secret: true` khi `secrets.keys` chưa sẵn sàng.

## Danh sách kiểm tra xác minh và tài liệu liên quan

Trước khi phát hành plugin, hãy bao phủ ba nhóm kiểm thử:

1. **Kiểm thử cấu hình server không tệp mẫu và kho lưu trữ**: xác minh `config check` / `manifest` / `env` hoạt động tự động không cần tệp mẫu phía ứng dụng chủ, thứ tự ưu tiên (`env > kho runtime > tệp cấu hình > mặc định`), không có secret trong `publicValues()`, chế độ chỉ đọc dự phòng của `sectionSettings()` khi `config.store.type: none`, xử lý đa biến thể và lớp chặn xóa `findConfigReferences()`, cùng các migration kho cấu hình.
2. **Kiểm thử gộp cấu hình phía Client và an toàn kiểu**: xác minh thứ tự ưu tiên `cấu hình plugin < client/config/ của ứng dụng chủ < server client.*`, ghi đè móc `formatTitle`, tự động hoàn tất đường dẫn `ClientAppConfig` và sự cô lập của `app.config.public`.
3. **Kiểm thử xung đột và tiếp quản**: xác minh ứng dụng lỗi khi khởi động nếu hai plugin cùng khai báo một mục mà không có `replaces`, tiếp quản tất định với `replaces` bất kể thứ tự đăng ký, và `server/config/` của ứng dụng chủ luôn giữ độ ưu tiên ghi đè cao nhất.

Tài liệu liên quan:

- Hướng dẫn cấu hình ứng dụng: [Cấu hình server](../../app/server/configuration.md), [Cấu hình client](../../app/client/configuration.md)
- Điểm vào server và client của plugin: [Mở rộng Server](server.md), [Mở rộng Client](client.md)
- Mô hình 5 lớp, bộ đối soát và đồng bộ đa instance: [Nạp cấu hình](../../framework/configuration-loading.md)
- Danh sách mục cấu hình tích hợp sẵn và tra cứu mã lỗi: [Tài liệu tham khảo cấu hình](../../reference/configuration.md)
- Khác biệt cấu hình đặc thù của Portal và ngữ nghĩa giữ lại giá trị: [Mở rộng cấu hình Portal](../../portal/extensions/configuration.md)
