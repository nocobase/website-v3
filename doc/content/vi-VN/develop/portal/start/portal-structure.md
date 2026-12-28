---
title: Cấu trúc portal
metaDescription: "Tài liệu tham chiếu vị trí của portal NocoBase 3 Enterprise trong workspace ứng dụng, cây thư mục đầy đủ do @nocobase/create-portal tạo ra, khác biệt so với plugin chuẩn, quy tắc siêu dữ liệu package.json, thứ tự đăng ký hai phía runtime, phân loại phụ thuộc và #imports cục bộ trong portal."
---

Sau khi hoàn thành [Viết portal đầu tiên](first-portal.md), hãy dùng tài liệu tham chiếu này để nắm rõ bố cục gói portal trong workspace của ứng dụng, sự khác biệt so với plugin chuẩn, hợp đồng siêu dữ liệu `package.json`, thứ tự đăng ký rõ ràng ở cả hai phía runtime, cách phân loại phụ thuộc và cơ chế `#imports` cục bộ của portal. Để xem các quy tắc đóng gói và tầng build dùng chung, hãy tham khảo [Cấu trúc plugin](../../plugins/start/plugin-structure.md).

## Vị trí của portal trong ứng dụng

Portal là một gói workspace thuộc sở hữu của ứng dụng, nằm tại `packages/app-portal-<name>/`. Ứng dụng chủ quản lý liên kết workspace (`workspace:*`) và việc đăng ký tường minh phía Client/Server:

```text
my-app/
├── client/plugins.ts                          # Đăng ký multi-portal/client trước, sau đó mới tới các mục ./client của portal
├── server/plugins.ts                          # Đăng ký multi-portal/server trước, sau đó mới tới các mục ./server của portal
├── packages/
│   └── app-portal-inventory/                  # Gói portal thuộc ứng dụng (@nocobase/app-portal-inventory)
│       ├── client/                            # Bố cục, route, trang, logo và bản dịch của portal
│       ├── server/                            # Đăng ký trung tâm portal, tài nguyên phân quyền và route nghiệp vụ
│       ├── database/main/                     # Migration thuộc portal và seed cài đặt chạy một lần
│       └── package.json                       # Manifest, siêu dữ liệu nocobase.portal, exports và #imports
├── package.json                               # Phụ thuộc vào các gói portal qua workspace:*
└── pnpm-workspace.yaml                        # Bao gồm packages/* trong pnpm workspace
```

Tương tự plugin chuẩn, ứng dụng chủ kiểm soát việc nạp thông qua `client/plugins.ts` và `server/plugins.ts`; điểm khác biệt là mọi portal bắt buộc phải được đăng ký **sau** `@nocobase/app-plugin-multi-portal`.

## Cây thư mục được sinh ra và khác biệt với plugin chuẩn

Khởi tạo khung cho portal `inventory` bằng `@nocobase/create-portal` sẽ tạo ra cây gói như sau (dấu gạch ngang trong tên portal được đổi thành dấu gạch dưới trong tên tệp seed, chẳng hạn `quality-checks` sẽ tạo `portal_quality_checks_installation.ts`):

```text
packages/app-portal-inventory/
├── package.json                                 # Định danh gói, siêu dữ liệu portal, exports theo cặp và #imports
├── package.ts                                   # Tệp đánh dấu biên dịch gốc
├── client/
│   ├── index.ts                                 # Điểm vào công khai ./client (xuất factory plugin Client)
│   ├── plugin.ts                                # defineClientPlugin({ packageName, locales, routes })
│   ├── routes.ts                                # Danh mục trang definePortalRoutes + pageAccess(...)
│   ├── layout.tsx                               # Khung PortalLayout (logo, trình chuyển portal và thanh điều hướng)
│   ├── assets/
│   │   └── logo.tsx                             # Thành phần logo mẫu để thay thế
│   ├── pages/
│   │   └── overview.tsx                         # Trang chủ khởi đầu xây dựng trên PortalPage
│   ├── locales/
│   │   └── index.ts                             # Bản dịch Client nạp lười cho 12 ngôn ngữ
│   └── styles.css                               # Điểm vào kiểu dáng shadcn / Tailwind
├── server/
│   ├── index.ts                                 # Điểm vào công khai ./server (xuất plugin Server)
│   ├── plugin.ts                                # defineServerPlugin, baseDir và database.connections.main
│   ├── access.ts                                # PORTAL_ID và các hằng số tài nguyên/thao tác nghiệp vụ
│   ├── routes.ts                                # definePortalApiRoutes gắn dưới /api/portals/<key>
│   └── providers/
│       ├── index.ts                             # Danh sách ServiceProvider phía Server
│       └── portal-provider.ts                   # Đăng ký portal và định nghĩa tài nguyên trên portalSurface
├── database/
│   └── main/
│       ├── migrations/
│       │   └── .gitkeep                         # Migration lược đồ thuộc portal (ban đầu để trống)
│       └── seeds/
│           ├── .gitkeep
│           └── portal_inventory_installation.ts # Seed chạy một lần: seedPortalInstallation(..., false)
├── components.json                              # Cấu hình shadcn (base-nova) cục bộ của portal
├── tsconfig.json                                # Cấu hình biên dịch và kiểm tra kiểu TypeScript
├── oxlint.config.ts                             # Cấu hình lint dựa trên @nocobase/dev-config/oxlint
├── vitest.config.ts                             # Cấu hình kiểm thử Vitest
├── AGENTS.md                                    # Hướng dẫn mã nguồn portal (bao gồm hợp đồng phân quyền portal)
├── CLAUDE.md                                    # Tham chiếu tới AGENTS.md
├── README.md                                    # Tổng quan gói và các lệnh kiểm tra
├── CHANGELOG.md                                 # Nhật ký thay đổi của gói
├── .gitignore
└── .prettierignore
```

Mẫu `minimal` được sinh ra chủ động lược bỏ bảng nghiệp vụ, service và `tests/`; bạn hãy bổ sung `server/services/`, `database/main/migrations/` và `tests/` khi triển khai các tính năng nghiệp vụ.

Bảng dưới đây tóm tắt sự khác biệt giữa gói portal và [plugin chuẩn](../../plugins/start/plugin-structure.md):

| Khía cạnh | Plugin chuẩn (`create-plugin`) | Gói portal (`create-portal`) |
| --- | --- | --- |
| Tên gói và thư mục | `packages/app-plugin-<name>/` | `packages/app-portal-<name>/` (`@nocobase/app-portal-<name>`) |
| Khung năng lực khởi tạo | Chọn trong 12 năng lực qua `--with` hoặc `--empty` | Khung `minimal` cố định hai phía runtime (`client` + `server` + `database`), không gồm `cli/` hay `tests/` mẫu (có thể bổ sung bất kỳ phần mở rộng plugin nào khi cần) |
| Siêu dữ liệu `package.json` | `nocobase.title`, `description`, `appConfig`, `ejectable` | Bổ sung đối tượng bắt buộc có kiểm tra chặt `nocobase.portal` (`icon`, `tone`, tùy chọn `key`), được xác thực bởi `portalFromPackage` |
| Bố cục và route Client | `defineAppRoutes` hiển thị trong bố cục ứng dụng chủ | `definePortalRoutes` gắn `/portals/<key>` với `layout: 'none'`; `client/layout.tsx` hiển thị `PortalLayout` |
| Route API Server | `defineApiRoutes` dưới `/api/...` | `definePortalApiRoutes` dưới `/api/portals/<key>/...` phía sau bộ điều phối Multi-portal |
| Mô hình phân quyền | Quyền trang ứng dụng, thao tác nghiệp vụ hoặc tài nguyên cài đặt | Công tắc tổng `portalAccess(id)`, trang portal `portal:<id>/<key>` và bề mặt riêng `portalSurface(id)` |
| Bố cục cơ sở dữ liệu và seed | `database/{migrations,seeds}` kèm tệp nháp `.ts.example` | `database/main/{migrations,seeds}` kèm seed chạy một lần đang hoạt động `portal_<id>_installation.ts` |

### Sáu năng lực mở rộng ánh xạ sang portal như thế nào

Một gói portal kế thừa đầy đủ cả sáu năng lực mở rộng của plugin chuẩn, đồng thời Multi-portal bổ sung các hợp đồng đặc thù của portal ở từng tầng:

| Phần mở rộng | Kế thừa từ plugin chuẩn | Phần bổ sung của Multi-portal | Hướng dẫn portal |
| --- | --- | --- | --- |
| **Server** | `defineServerPlugin`, `ServiceProvider`, `ServiceToken`, route Hono và Zod, tác vụ nền và hàng đợi | `portalCenterServiceToken.register(...)`, `definePortalApiRoutes` (bộ điều phối `/api/portals/<key>/*` và tiền tố `operationId`), `portalSurface(id)`, `start(onStop)` và phụ thuộc giữa các portal | [Mở rộng Server](../extensions/server.md) |
| **Client** | `defineClientPlugin`, route React Router nạp lười, thành phần UI Library, TanStack Query, `useCan` | `definePortalRoutes` (`/portals/<key>`, `layout: 'none'`), `PortalLayout` / `PortalPage` / `PortalSwitcher`, `usePortal()` / `usePortalApi()` / `portalQueryKey` và `PortalGate` | [Mở rộng Client](../extensions/client.md) |
| **Cơ sở dữ liệu** | `defineServerPlugin({ baseDir, database })`, migration và seed theo kết nối định danh, repository với `withPolicy`, `nocobase-db-manifests` | Chỉ chạy migration và seed cho portal đã cài đặt, seed một lần `seedPortalInstallation`, giữ nguyên dữ liệu nghiệp vụ và lịch sử tác vụ khi gỡ cài đặt | [Mở rộng cơ sở dữ liệu](../extensions/database.md) |
| **CLI** | Điểm vào `./cli` và `defineCliPlugin`, `AppCommand`, `devCommands`, `buildHooks`, `devHooks`, đăng ký `cli/plugins.ts` | Mẫu `minimal` mặc định không gồm `cli/` (bổ sung khi cần); `pluginTopicFor()` lược bỏ scope và tiền tố `app-portal-` để tạo topic mặc định | [Mở rộng CLI](../extensions/cli.md) |
| **Cấu hình** | Factory thuần `defineAppConfig()`, `templates/server/config/*.ts` và tự động nối ghép `nocobase.appConfig`, cập nhật trực tiếp `writable` | Dùng chung kho cấu hình của ứng dụng chủ; `plugin register @nocobase/app-portal-<name>` tự động nối ghép tệp cấu hình bằng tên gói đầy đủ có scope | [Mở rộng cấu hình](../extensions/configuration.md) |
| **Đa ngôn ngữ** | `client/locales/` và `server/locales/` nạp lười 12 ngôn ngữ, `AppI18nError`, `nocobase.title` và `description` trong `package.json` | `PortalLayout` bọc các thành phần con trong `<NamespaceScope ns={context.portal.namespace}>` để `useTranslation()` mặc định dùng namespace của portal; `usePortalText(portal)` đọc siêu dữ liệu gói | [Mở rộng đa ngôn ngữ](../extensions/i18n.md) |

## Hợp đồng siêu dữ liệu portal trong `package.json`

Văn bản hiển thị, khóa URL, biểu tượng và tông màu của portal nằm trong mục `nocobase` của `package.json`, được xác thực theo `@nocobase/portal-metadata`:

```json
{
  "name": "@nocobase/app-portal-inventory",
  "nocobase": {
    "title": {
      "en-US": "Inventory",
      "zh-CN": "库存管理",
      "ja-JP": "在庫管理"
    },
    "description": {
      "en-US": "Manage materials and stock.",
      "zh-CN": "管理物料与库存。"
    },
    "portal": {
      "key": "inventory",
      "icon": "Warehouse",
      "tone": 1
    }
  }
}
```

### Quy tắc từng trường và cơ chế dự phòng

| Trường | Bắt buộc | Quy tắc xác thực và cơ chế dự phòng |
| --- | --- | --- |
| `name` | Có | Mã gói npm hợp lệ (tối đa 214 ký tự); đóng vai trò vừa là `id` ổn định của portal vừa là `namespace` đa ngôn ngữ ở client |
| `nocobase.title` | Có | Chuỗi một dòng không rỗng (1–256 ký tự, không xuống dòng, phải chứa ký tự không phải khoảng trắng), hoặc bản đồ ngôn ngữ không rỗng dùng khóa BCP 47 (tối đa 64 ký tự). Thứ tự dự phòng: ngôn ngữ yêu cầu → `en-US` → `name` của gói |
| `nocobase.description` | Không | Chuỗi (tối đa 8192 ký tự) hoặc bản đồ ngôn ngữ BCP 47. Giá trị chỉ gồm khoảng trắng được coi là thiếu. Thứ tự dự phòng: ngôn ngữ yêu cầu → `en-US` → bỏ qua |
| `nocobase.portal` | Có | **Đối tượng kiểm tra chặt** — mọi thuộc tính ngoài `key`, `icon` và `tone` đều bị từ chối |
| `nocobase.portal.key` | Không | Chuỗi slug chữ thường khớp `^[a-z][a-z0-9]*(?:-[a-z0-9]+)*$` (tối đa 40 ký tự). Mặc định lấy từ tên gói đã bỏ scope và bỏ tiền tố `app-portal-` ở đầu. Quyết định `/portals/<key>`, `/api/portals/<key>` và tiền tố `operationId` dạng camelCase; **giữ cố định sau khi phát hành** |
| `nocobase.portal.icon` | Có | Phải là một trong 12 tên biểu tượng Lucide tích hợp sẵn được hỗ trợ |
| `nocobase.portal.tone` | Có | Số nguyên từ `1` đến `5`, ánh xạ sang biến giao diện CSS `--chart-<tone>` |

### Các biểu tượng và tông màu biểu đồ được hỗ trợ

`nocobase.portal.icon` chấp nhận chính xác 12 tên biểu tượng Lucide sau (phân biệt chữ hoa chữ thường):

- `FlaskConical`
- `ShieldAlert`
- `Monitor`
- `ClipboardCheck`
- `Leaf`
- `Package`
- `Warehouse`
- `Bot`
- `LayoutGrid` (mặc định trong `@nocobase/create-portal`)
- `ShoppingCart`
- `Users`
- `Boxes`

`nocobase.portal.tone` nhận số nguyên từ `1` đến `5` (mặc định `1`), ánh xạ tới `var(--chart-<tone>)` để tô màu biểu tượng và nền nhãn nhạt trong **My portals** và **System settings › Portals**.

### Xác thực khi khởi động bằng `portalFromPackage`

Cả Client (`definePortalRoutes`) và Server (`PortalProvider.register()`, `definePortalApiRoutes`) đều đọc manifest thông qua `portalFromPackage(manifest)` xuất từ `@nocobase/app-plugin-multi-portal/shared`. Hàm này xác thực `package.json` và trả về `{ id, namespace, entry, icon, tone, packageText }`. Bất kỳ trường bắt buộc nào bị thiếu, biểu tượng hay tông màu không hợp lệ, thuộc tính lạ trong `nocobase.portal`, hoặc `key` suy ra không hợp lệ đều ném `PortalManifestError` (kèm `field` và `derivedKey`) và dừng quá trình khởi động ngay lập tức.

## Đăng ký tường minh ở hai phía runtime, phụ thuộc và import nội bộ

### Điểm vào Client/Server và thứ tự đăng ký

Portal tuân theo đúng hợp đồng khai báo tĩnh và cặp xuất khẩu như plugin chuẩn (`exports` trỏ tới mã nguồn `.ts`; `publishConfig.exports` trỏ tới tệp biên dịch `./dist/.../*.js` và `.d.ts`):

- **Điểm vào Client (`client/plugin.ts`)**: Gọi `defineClientPlugin({ packageName, locales, routes })`, xuất lại từ `client/index.ts`.
- **Điểm vào Server (`server/plugin.ts`)**: Gọi `defineServerPlugin({ packageName, baseDir: path.resolve(import.meta.dirname, '..'), serviceProviders, routes: [routes], database: { connections: { main: {} } } })`, xuất lại từ `server/index.ts`.
  - `baseDir` đảm bảo migration và seed luôn phân giải chính xác từ mã nguồn (thư mục gốc gói) lẫn bản biên dịch `dist/server/plugin.js` (`dist/`).
  - `database: { connections: { main: {} } }` chọn các đường dẫn mặc định `database/main/migrations/` và `database/main/seeds/` trên kết nối `main` của ứng dụng chủ; đây không phải chuỗi kết nối và không tự tạo cơ sở dữ liệu (xem [Mở rộng cơ sở dữ liệu](../extensions/database.md)).

Trong `client/plugins.ts` và `server/plugins.ts` của ứng dụng chủ, luôn đăng ký `@nocobase/app-plugin-multi-portal` **trước** mọi gói portal:

```ts
// server/plugins.ts (minh họa)
import { defineServerPlugins } from '@nocobase/app-server/plugins';
import multiPortal from '@nocobase/app-plugin-multi-portal/server';
import inventory from '@nocobase/app-portal-inventory/server';

export default defineServerPlugins([
  // ...các plugin cốt lõi khác
  multiPortal,
  inventory,
]);
```

Nếu đặt một portal trước `multi-portal`, cả `PortalProvider.register()` (khi phân giải `portalCenterServiceToken`) lẫn `definePortalApiRoutes` sẽ báo lỗi ngay lúc khởi động.

### `peerDependencies` so với `dependencies`

Vì portal chạy bên trong runtime của ứng dụng chủ, hãy phân loại phụ thuộc nghiêm ngặt để tránh tạo bản sao singleton trùng lặp lúc chạy:

| Mục trong manifest | Những gì thuộc mục này | Ví dụ điển hình ở portal |
| --- | --- | --- |
| `peerDependencies` | Runtime của ứng dụng chủ, các gói chứa `ServiceToken` dùng chung, React context và mọi import giá trị phía Client (kể cả import động) | `@nocobase/app-plugin-multi-portal`, `@nocobase/app-plugin-authorization`, `@nocobase/authorization`, `@nocobase/app-client`, `@nocobase/app-server`, `@nocobase/db`, `@nocobase/i18n`, `@nocobase/service-provider`, cùng các thư viện Client được trang sử dụng (`react`, `react-router`, `@tanstack/react-query`, `lucide-react`, `cn`) |
| `dependencies` | Các thư viện runtime Server và cơ sở dữ liệu thông thường (không bao gồm singleton dùng chung của ứng dụng chủ) | `hono`, `zod` và các thư viện server thuộc riêng portal |
| `devDependencies` | Công cụ build, lint, kiểm thử và các gói chỉ dùng cho kiểu ở thời điểm biên dịch | `@nocobase/dev-config`, `@nocobase/app-skills`, `@nocobase/app-testing`, `typescript`, `oxlint`, `vitest`, `shadcn`, `@types/react` |

Dùng `workspace:*` cho các gói workspace nội bộ và dùng phiên bản cụ thể lấy từ ứng dụng chủ cho gói bên ngoài; tuyệt đối không sao chép dải phiên bản `catalog:` từ kho mã nguồn NocoBase.

### `package.json#imports` cục bộ của portal

Trình khởi tạo cấu hình sẵn cặp `imports` và `publishConfig.imports` trong `package.json` của portal:

```json
{
  "imports": {
    "#components/*": {
      "development": "./client/components/*.js",
      "default": "./dist/client/components/*.js"
    },
    "#hooks/*": {
      "development": "./client/hooks/*.js",
      "default": "./dist/client/hooks/*.js"
    },
    "#lib/*": {
      "development": "./client/lib/*.js",
      "default": "./dist/client/lib/*.js"
    },
    "#extensions/*": {
      "development": "./client/extensions/*.js",
      "default": "./dist/client/extensions/*.js"
    }
  },
  "publishConfig": {
    "imports": {
      "#components/*": "./dist/client/components/*.js",
      "#hooks/*": "./dist/client/hooks/*.js",
      "#lib/*": "./dist/client/lib/*.js",
      "#extensions/*": "./dist/client/extensions/*.js"
    }
  }
}
```

- `#components/*`, `#hooks/*`, `#lib/*` và `#extensions/*` luôn trỏ vào cây `client/` **của chính gói portal** (và `dist/client/` sau khi build), không bao giờ trỏ vào các tệp `client/` riêng tư của ứng dụng chủ.
- Các mục UI Library cài bằng `shadcn add` bên trong thư mục portal thuộc quyền duy trì của chính gói portal. Mọi import cấp thư mục như `#components/data-table` cần có mục khai báo khớp chính xác trong cả `imports` lẫn `publishConfig.imports`.

## Bước tiếp theo

- Tìm hiểu quy ước API portal, service phía server và phụ thuộc giữa các portal: [Mở rộng Server](../extensions/server.md)
- Tùy chỉnh trang portal, menu điều hướng, `PortalLayout` và `usePortalApi()`: [Mở rộng Client](../extensions/client.md)
- Thêm collection của portal, migration trên kết nối định danh và seed cài đặt: [Mở rộng cơ sở dữ liệu](../extensions/database.md)
- Tái sử dụng lệnh CLI, phân mục cấu hình ứng dụng và phạm vi đa ngôn ngữ của portal: [Mở rộng CLI](../extensions/cli.md), [Mở rộng cấu hình](../extensions/configuration.md), [Mở rộng đa ngôn ngữ](../extensions/i18n.md)
- Đi sâu vào bề mặt phân quyền, chính sách bản ghi và cơ chế điều khiển vòng đời từ ứng dụng chủ: [Phân quyền và ranh giới](../permissions-and-isolation.md), [Vòng đời và tích hợp ứng dụng chủ](../lifecycle-and-host.md)
- Viết kiểm thử cho portal và xác minh quy trình build ứng dụng: [Kiểm thử](../delivery/testing.md), [Build và xuất bản](../delivery/build-and-publish.md)
