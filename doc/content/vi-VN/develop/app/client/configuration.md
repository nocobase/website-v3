---
title: Cấu hình
metaDescription: "Làm chủ hai kênh cấu hình phía trình duyệt trong NocoBase 3: đọc cấu hình công khai từ máy chủ qua app.config.public.get(), khai báo hook mã nguồn và giá trị mặc định chỉ dành cho trình duyệt với client/config/ và ClientAppConfig, đồng thời hiểu rõ cấu hình khung mặc định và cơ chế ghi đè client.* từ máy chủ."
---

Khi xây dựng giao diện trên trình duyệt, bạn thường gặp hai nhóm thiết lập không nên viết cứng bên trong component:

1. **Công tắc hoặc ngưỡng công khai do máy chủ quản lý** (chẳng hạn một phân hệ có đang bật ở môi trường hiện tại hay không, hay kích thước trang mặc định): đội vận hành duy trì chúng trong `config.yml`, biến môi trường hoặc giao diện quản trị. Frontend chỉ cần quyền đọc an toàn mà không bao giờ làm lộ bí mật của máy chủ hay tham số kết nối nội bộ ra trình duyệt.
2. **Thiết lập cấp mã nguồn chỉ tồn tại ở trình duyệt** (như hàm callback định dạng tiêu đề tùy chỉnh, mảng plugin phía client của Better Auth, cùng tiêu đề, logo và bố cục thanh bên mặc định của khung ứng dụng): những cấu hình này có thể chứa hàm hoặc thể hiện đối tượng không thể biểu diễn trong YAML, nhưng vẫn cần được đọc đồng nhất và ghi đè theo nhu cầu trên toàn frontend.

Nhằm tránh rò rỉ dữ liệu nhạy cảm đồng thời tách bạch hai nhóm nhu cầu trên, NocoBase 3 cung cấp hai kênh đọc cô lập nghiêm ngặt trên `app.config` của `ClientApplication`:

| API | Nguồn và phạm vi | Ví dụ điển hình |
| --- | --- | --- |
| `app.config.public.get(path, defaultValue?)` | Các giá trị chỉ đọc được những mục cấu hình máy chủ công bố tường minh qua `public: true`, kèm siêu dữ liệu thời điểm chạy `i18n.defaultLocale`, `app.displayName` và `app.version` | `feature.enabled`, `feature.pageSize`, `i18n.defaultLocale` |
| `app.config.get(path, defaultValue?)` | Giá trị mặc định phía client (`defineClientPlugin({ config })` của plugin và `client/config/index.ts` của ứng dụng chủ), phủ lên trên là lớp ghi đè khung ứng dụng ở thời điểm chạy từ `server/config/client.ts` phía máy chủ | `feature.formatTitle`, `app.title`, `api.baseURL`, `layout.sidebarVariant` |

Việc chọn kênh tuân theo một ranh giới duy nhất: **mọi tham số mà đội vận hành hoặc quản trị viên quản lý qua `config.yml`, biến môi trường hay giao diện quản trị (dù do máy chủ hay trình duyệt tiêu thụ) đều thuộc về [Server > Cấu hình](../server/configuration.md) với cờ `public: true`**. Chỉ dành `client/config/` cho các hook mã nguồn không thể tuần tự hóa ở trình duyệt và giá trị mặc định của khung ứng dụng.

## Gói dữ liệu hai kênh được nhúng vào HTML ban đầu

Khi máy chủ kết xuất trang HTML đầu vào của SPA, máy chủ tuần tự hóa riêng biệt cả hai kênh vào thẻ `<script id="nocobase-runtime-config" type="application/json">`. Dưới đây là một gói dữ liệu thời điểm chạy thực tế (khi `feature.pageSize` đã được cập nhật trực tuyến lên `25` và plugin mẫu `example` đã được cài đặt):

```json
{
  "version": 1,
  "config": {
    "personalSettings": { "openMode": "page" },
    "app": {
      "title": "NocoBase Configuration Demo App",
      "basePath": "/main"
    },
    "systemSettings": { "entry": "sidebar" },
    "layout": { "sidebarVariant": "sidebar" },
    "api": { "baseURL": "/main/api" }
  },
  "public": {
    "feature": {
      "enabled": true,
      "pageSize": 25
    },
    "example": {
      "enabled": true,
      "pageSize": 4
    },
    "auth": {
      "emailAndPassword": { "enabled": true }
    },
    "i18n": { "defaultLocale": "en-US" },
    "app": {
      "displayName": "Configuration Demo App",
      "version": "3.0.0-beta.15"
    }
  }
}
```

Lưu ý sự tách biệt chặt chẽ:

- Kênh `config` chỉ mang các giá trị ghi đè giao diện khung từ `client.*` phía máy chủ và các đường dẫn gắn kết dẫn xuất tại thời điểm chạy (`app.basePath`, `api.baseURL`), được hợp nhất với `client/config/` ở trình duyệt và đọc qua `app.config.get()`.
- Kênh `public` chỉ mang các trường được đánh dấu tường minh `public: true` cùng siêu dữ liệu công khai của ứng dụng. Các trường không công khai như `timeoutMs` và các trường đánh dấu `secret: true` như `apiSecret` hay `secrets.keys` không bao giờ xuất hiện trong HTML.

## Đọc cấu hình công khai do máy chủ phát hành (`app.config.public`)

Tiếp nối mục `feature` từ [Server > Cấu hình](../server/configuration.md), sau khi đánh dấu `enabled` và `pageSize` bằng `public: true` trong `server/config/feature.ts`, hãy mở rộng kiểu `PublicAppConfig` phía client (trong một tệp riêng `client/config/public.ts` hoặc ngay cạnh `ClientAppConfig` trong `client/config/feature.ts`):

```ts
// client/config/feature.ts (mở rộng module cho PublicAppConfig)
declare module '@nocobase/app-client' {
  interface PublicAppConfig {
    feature: {
      enabled?: boolean;
      pageSize?: number;
    };
  }
}
```

Đọc các giá trị đó trong bất kỳ React component hay dịch vụ phía client nào thông qua `useClientApplication()`:

```tsx
import { useClientApplication } from '@nocobase/app-client';

export function useFeaturePublicConfig() {
  const app = useClientApplication();
  return {
    // Truyền giá trị mặc định để tự rơi về khi chưa công bố mà không cần gọi thêm has()
    enabled: app.config.public.get('feature.enabled', true),
    pageSize: app.config.public.get('feature.pageSize', 20),
  };
}
```

Ghi nhớ hai cơ chế bảo vệ sau:

- **Không bao giờ đọc khóa do máy chủ công bố bằng `app.config.get()`**: gọi `app.config.get()` trên một đường dẫn máy chủ đã công bố sẽ ném lỗi ở chế độ phát triển nhắc bạn chuyển sang `app.config.public.get()`, còn ở môi trường production sẽ trả về `undefined` hoặc giá trị mặc định.
- **Bỏ trống giá trị mặc định sẽ phát cảnh báo ở chế độ phát triển**: nếu bạn gọi `app.config.public.get('feature.enabled')` mà không truyền đối số thứ hai và máy chủ chưa công bố đường dẫn đó, chế độ phát triển sẽ ghi cảnh báo giúp bạn sớm phát hiện việc quên đánh dấu `public: true`.

## Khai báo cấu hình cấp mã nguồn chỉ dành cho trình duyệt (`client/config/`)

Khi ứng dụng cần quản lý cấu hình cấp mã nguồn chỉ dành cho trình duyệt có chứa hàm callback, thể hiện đối tượng hoặc mảng client plugin (ví dụ hàm định dạng tiêu đề tùy chỉnh `formatTitle(item)`), hãy thêm một tệp mục cấu hình trong `client/config/` và mở rộng `ClientAppConfig` để hưởng đầy đủ tự động gợi ý đường dẫn và an toàn kiểu như `PublicAppConfig`:

```ts
// client/config/feature.ts
import { defineAppConfig, type AppConfigFactory } from '@nocobase/app-client';

export interface FeaturePreviewItem {
  readonly id: string;
  readonly title: string;
  readonly summary: string;
}

export interface FeatureClientConfig {
  readonly labelPrefix: string;
  readonly minQueryLength: number;
  readonly formatTitle: (item: FeaturePreviewItem) => string;
}

declare module '@nocobase/app-client' {
  interface ClientAppConfig {
    feature: FeatureClientConfig;
  }

  interface PublicAppConfig {
    feature: {
      enabled?: boolean;
      pageSize?: number;
    };
  }
}

const feature: AppConfigFactory<FeatureClientConfig> = defineAppConfig(() => ({
  labelPrefix: '#',
  minQueryLength: 2,
  formatTitle: (item) => `#${item.id} ${item.title.trim()}`,
}));

export default feature;
```

Đăng ký mục mới vào `defaultAppConfigs({ ... })` bên trong `client/config/index.ts` (giữ nguyên toàn bộ các mục khung tích hợp sẵn):

```ts
// client/config/index.ts
import { defaultAppConfigs, type AppConfigFactory } from '@nocobase/app-client';
import type { AuthConfig } from '@nocobase/app-plugin-authentication/client';
import api from './api.js';
import app from './app.js';
import auth from './auth.js';
import feature from './feature.js';
import { layout, systemSettings } from './shell.js';

const defaultConfigs: AppConfigFactory<{
  auth: AuthConfig;
  app: ReturnType<typeof app>;
  api: ReturnType<typeof api>;
  feature: ReturnType<typeof feature>;
  systemSettings: ReturnType<typeof systemSettings>;
  layout: ReturnType<typeof layout>;
}> = defaultAppConfigs({
  auth,
  app,
  api,
  feature,
  systemSettings,
  layout,
});

export default defaultConfigs;
```

Sau đó bạn có thể đọc cả mục hoặc từng đường dẫn lồng bên trong với đầy đủ kiểm tra kiểu ở bất kỳ component hay dịch vụ phía client nào:

```tsx
const app = useClientApplication();
const featureClientConfig = app.config.get('feature');
const labelPrefix = app.config.get('feature.labelPrefix');
```

Hàm `defineAppConfig((runtime) => ...)` phía client nhận ngữ cảnh thời điểm chạy (cho phép gọi `resolveAppUrl()` thích ứng với mọi tiền tố đường dẫn con) và không cung cấp các tính năng `env`, `secret` hay `writable` vào cơ sở dữ liệu như phía máy chủ. Nếu ứng dụng cài đặt một client plugin tự đi kèm `config`, ứng dụng chủ chỉ cần tạo tệp cùng tên khi muốn ghi đè hook hoặc tùy chọn mặc định của plugin đó (xem [Phát triển plugin > Mở rộng cấu hình](../../plugins/extensions/configuration.md)).

## Cấu trúc thư mục `client/config/` của mẫu mặc định và cơ chế ghi đè từ máy chủ

Thư mục `client/config/` của mẫu mặc định chứa hai loại tệp hoàn toàn khác nhau, và chỉ nhóm đầu tiên tham gia vào cơ chế hợp nhất `AppConfig`:

| Nhóm | Tệp | Vai trò và hành vi thời điểm chạy |
| --- | --- | --- |
| **Mục cấu hình khung ứng dụng (trong `defaultAppConfigs`)** | `app.ts`, `api.ts`, `auth.ts`, `shell.ts`, `index.ts` | Khai báo cấu hình khung mặc định (`app`, `api`, `auth`, `systemSettings`, `layout`), trong đó các khóa giao diện và bố cục có thể bị ghi đè ở thời điểm chạy bởi `server/config/client.ts` phía máy chủ |
| **Tùy biến điều hướng và biểu tượng tĩnh** | `app-menu.ts`, `settings-menu.ts`, `header-menu.ts`, `menu-icons.ts` | Các module mã tĩnh được bố cục frontend import trực tiếp để điều khiển điều hướng chính, menu cài đặt, thao tác thanh tiêu đề và ánh xạ biểu tượng tùy chỉnh; không thuộc `AppConfig` (xem [Trang và menu](pages-and-menus.md)) |

Mỗi mục trong năm mục cấu hình khung tích hợp sẵn đều có phạm vi rạch ròi:

- `app` (`app.ts`): tiêu đề ứng dụng, các biến thể logo (`light`, `dark`, `mark`, `markDark`), `favicon` và hình mờ nền (watermark).
- `api` (`api.ts`): URL gốc của API dẫn xuất qua `resolveAppUrl('/api')` theo tiền tố gắn kết hiện hành.
- `auth` (`auth.ts`): tùy chọn Better Auth client và tham số trình xác thực tùy chỉnh phía trình duyệt.
- `systemSettings` (`shell.ts`): vị trí lối vào Cài đặt hệ thống (`sidebar`, `header`, `none`) và công tắc bật/tắt toàn cục (`enabled`).
- `layout` (`shell.ts`): kiểu thanh bên (`sidebar`, `floating`, `inset`) và thiết lập chân thanh bên (`sidebarFooter`).

### Ghi đè ở thời điểm chạy từ mục `client` phía máy chủ

Mẫu mặc định khai báo mục `client` phía máy chủ trong `server/config/client.ts` (mọi trường khai báo đều có `writable`, `apply: 'live'`, `liveMode: 'read-on-use'`) và nhúng các giá trị đã phân giải vào kênh `config` của thẻ `<script id="nocobase-runtime-config">` trên phản hồi HTML, ghi đè các giá trị mặc định tương ứng từ `client/config/app.ts` và `client/config/shell.ts`.

Khi quản trị viên điều chỉnh tên ứng dụng, tài nguyên thương hiệu, bảng màu mặc định hoặc bố cục điều hướng tại **System settings › Appearance**, giao diện sẽ ghi vào `client.*` phía máy chủ qua một endpoint được bảo vệ và có hiệu lực ngay lập tức:

![System settings › Appearance: chỉnh sửa trực tuyến tên ứng dụng, ngôn ngữ mặc định, tài nguyên thương hiệu và bộ chủ đề; khi lưu sẽ ghi vào kho lưu thời gian chạy cho server/config/client.ts và ghi đè giá trị mặc định trong client/config/ ngay trên HTML ban đầu](/assets/develop/configuration/app-client-appearance-zh.png)

- **Các đường dẫn có thể ghi đè qua `config.yml` hoặc System settings › Appearance**: `app.title`, `app.defaultColorScheme`, `app.defaultTheme`, `app.logo.{light,dark,mark,markDark}`, `app.favicon`, `app.watermark`, `personalSettings.openMode`, `systemSettings.entry` và `layout.sidebarVariant` (phiên bản Professional và Enterprise mở thêm `layout.sidebarFooter.{title,subtitle,href}`).
- **Ranh giới theo phiên bản**: phiên bản Community không khai báo các trường chân thanh bên tùy chỉnh trong `server/config/client.ts` và khung ứng dụng sẽ bỏ qua chúng; nội dung và liên kết chân thanh bên tùy chỉnh chỉ khả dụng trên Professional và Enterprise.
- **Không bao giờ đưa giá trị nhạy cảm hay cấu hình nghiệp vụ/plugin vào `client.*`**: `client.*` được nhúng dạng văn bản rõ vào HTML frontend và chỉ dành riêng cho giao diện, bố cục của khung ứng dụng. Hãy khai báo thiết lập thời điểm chạy của nghiệp vụ và plugin trong mục cấu hình riêng phía máy chủ và công bố các trường an toàn qua `public: true`.

## Tài liệu liên quan

- Khai báo cấu hình máy chủ, biến môi trường và cập nhật trực tuyến: [Máy chủ › Cấu hình](../server/configuration.md)
- Cấu hình plugin hai phía không cần mẫu và cơ chế ghi đè: [Phát triển plugin › Mở rộng cấu hình](../../plugins/extensions/configuration.md)
- Container phía client, các provider và cơ chế nhúng HTML: [Dịch vụ và container](services-and-container.md), [Tải cấu hình](../../framework/configuration-loading.md)
- Các mục cấu hình tích hợp sẵn và từ điển khóa `client.*`: [Tham chiếu cấu hình](../../reference/configuration.md)
