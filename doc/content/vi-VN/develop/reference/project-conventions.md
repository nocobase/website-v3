---
title: Quy ước dự án
metaDescription: "Tra cứu bố cục thư mục ứng dụng, plugin và portal trong NocoBase 3, cơ chế ghi đè client/server overrides, cấu hình menu, thư mục ai/ và shared/, quy tắc và skills trong .agents, subpath import #components/*, phần mở rộng ESM .js và quy tắc dependencies so với devDependencies."
---

Đọc [Cấu trúc dự án](../app/start/project-structure.md) để nắm phần giới thiệu tổng quan. Tài liệu tham chiếu này ánh xạ từng đường dẫn trong một ứng dụng NocoBase 3 mặc định, plugin cục bộ và portal nghiệp vụ bản Enterprise tới vai trò, quy ước import, quy tắc phụ thuộc và quyền sở hữu bảo trì của nó.

## Bố cục thư mục ứng dụng

```tree
my-app/
├── .agents/
│   ├── rules/                    # Quy tắc Agent thuộc dự án (shell, components, workspace, build)
│   └── skills/                   # Skills đồng bộ từ gói phụ thuộc (tự sinh; nhân bản sang .claude/skills/)
├── ai/
│   └── skills/                   # Skills thuộc ứng dụng đóng gói kèm CLI riêng của ứng dụng (nocobase.cli)
├── cli/
│   ├── commands/                 # Lệnh ứng dụng dưới nhóm `app` (tùy chọn)
│   └── plugins.ts                # Đăng ký plugin CLI
├── client/
│   ├── config/                   # Cấu hình client và bố cục menu (app-menu.ts, settings-menu.ts, shell.ts, ...)
│   ├── pages/                    # Các trang nghiệp vụ (dùng thư mục kèm index.tsx khi có route con hoặc tệp cục bộ)
│   ├── layouts/                  # Khung ứng dụng và bố cục trang
│   ├── routing/                  # Mã khung định tuyến của bản mẫu
│   ├── components/               # Component dùng chung toàn ứng dụng (`ui/` chứa thành phần gốc shadcn/ui)
│   ├── hooks/                    # Hook dùng chung giữa các tính năng
│   ├── lib/                      # Tiện ích phía client (thương hiệu, phiên bản, hàm hỗ trợ)
│   ├── extensions/               # Trợ giúp mở rộng phía client
│   ├── locales/                  # Chuỗi hiển thị cho người dùng (`system/` chứa câu chữ bản mẫu)
│   ├── theme/                    # Bộ chủ đề mẫu và stylesheet
│   ├── overrides/                # Trang plugin được tiếp quản qua `plugin eject` (`index.ts` tự sinh)
│   ├── routes.ts                 # Khai báo route trang, phân quyền và điều hướng
│   ├── react-providers.ts        # Các React provider phân tầng (`root`, `application`, `extension`)
│   ├── service-provider.ts       # ServiceProvider khởi động phía client
│   ├── plugins.ts                # Đăng ký plugin client
│   ├── runtime.ts                # Lắp ráp runtime client
│   └── app.ts                    # Điểm vào ứng dụng client
├── database/
│   └── main/
│       ├── migrations/           # Migration lược đồ và siêu dữ liệu có thể thực thi
│       ├── seeds/                # Dữ liệu khởi tạo và seed dữ liệu mẫu
│       ├── metadata/             # Siêu dữ liệu viết tay cho kết nối ngoài (tùy chọn)
│       └── collections/          # Bộ nhớ đệm Collection đã phân giải (tự sinh, nằm trong gitignore)
├── server/
│   ├── routes/                   # HTTP API route và tệp tổng hợp `index.ts`
│   ├── services/                 # Dịch vụ miền nghiệp vụ (tùy chọn)
│   ├── providers/                # ServiceProvider phía server, hook vòng đời và tác vụ/consumer
│   ├── config/                   # Mặc định theo mục, ánh xạ biến môi trường, kiểm tra hợp lệ và `index.ts`
│   ├── overrides/                # API route của plugin hoặc framework tiếp quản qua `plugin eject` (`index.ts` tự sinh)
│   ├── plugins.ts                # Đăng ký plugin server
│   ├── config.ts                 # Trình nạp tệp cấu hình
│   ├── runtime.ts                # Lắp ráp runtime server và `AppPaths`
│   ├── app.ts                    # Lắp ráp `createAppFromRuntime()`
│   ├── standalone.ts             # Điểm vào Node HTTP độc lập
│   └── embedded.ts               # Điểm vào gắn nhúng trên host
├── shared/                       # Mã đẳng cấu dùng chung cho client và server (ví dụ `access.ts`, tùy chọn)
├── packages/                     # Plugin cục bộ, portal nghiệp vụ và gói nội bộ workspace (tùy chọn)
├── scripts/                      # Build, kiểm tra gói (`check-packages.mjs`) và công cụ lint giao diện
├── public/                       # Tài nguyên tĩnh phục vụ trực tiếp
├── tests/                        # Kiểm thử đơn vị, tích hợp và Playwright (không bao giờ đặt cạnh mã nguồn)
├── storage/                      # Cơ sở dữ liệu lúc chạy, tệp tải lên và tệp xuất (tự sinh, dữ liệu bền vững)
├── dist/                         # Sản phẩm build production (tự sinh)
├── node_modules/                 # Gói phụ thuộc đã cài đặt (tự sinh)
├── AGENTS.md                     # Mục lục hướng dẫn dự án luôn nạp (giữ gọn <= 32 KB)
├── CLAUDE.md                     # Điểm vào hướng dẫn cho Claude Code
├── config.example.yml            # Tệp cấu hình mẫu có thể commit
├── config.yml                    # Cấu hình cục bộ/triển khai (nằm trong gitignore)
├── components.json               # Cấu hình shadcn/ui
├── package.json                  # Script, phụ thuộc, ánh xạ `imports` và `nocobase.cli`
├── pnpm-lock.yaml                # Tệp khóa dùng chung toàn workspace
└── pnpm-workspace.yaml           # Mẫu gói workspace (`packages/*`)
```

Chỉ tạo các thư mục tùy chọn (`shared/`, `server/services/`, `cli/commands/`, `packages/`, `database/<connection>/metadata/` cho kết nối ngoài) khi cần. Tuyệt đối không đặt tệp kiểm thử cạnh tệp mã nguồn; giữ mọi tệp kiểm thử trong `tests/`.

## Bản đồ triển khai và đăng ký

| Thành phần | Nơi triển khai | Điểm tích hợp |
| --- | --- | --- |
| Trang nghiệp vụ | `client/pages/` | `client/routes.ts` |
| Menu thanh bên và menu cài đặt | `client/config/app-menu.ts`, `client/config/settings-menu.ts`, `client/config/header-menu.ts` | Import bởi client shell (`client/config/shell.ts` cho tùy chọn khung) |
| Component và hook dùng chung | `client/components/`, `client/hooks/` | Import qua `#components/*` và `#hooks/*` |
| Thành phần gốc shadcn/ui | `client/components/ui/` | Thêm qua shadcn CLI; tuyệt đối không tự viết hay sửa tay thành phần gốc |
| Trang plugin đã eject | `client/overrides/` | `client/overrides/index.ts` (do `pnpm nocobase plugin eject` sinh ra) |
| API của plugin/framework đã eject | `server/overrides/` | `server/overrides/index.ts` (do `pnpm nocobase plugin eject` sinh ra) |
| HTTP API route | `server/routes/` | `server/routes/index.ts` |
| Hằng số / ID quyền dùng chung | `shared/` (ví dụ `shared/access.ts`) | Import bởi cả `client/` và `server/` |
| Dịch vụ nghiệp vụ và tác vụ nền | `server/providers/`, tùy chọn `server/services/`, `client/service-provider.ts` | Đăng ký trong `runtime.ts` / `app.ts` của runtime tương ứng |
| Mục cấu hình server | `server/config/<section>.ts` | `server/config/index.ts` (`defaultAppConfigs`) |
| Lệnh CLI ứng dụng | `cli/commands/` | Tự động phát hiện dưới `pnpm nocobase app ...` |
| Agent Skills đóng gói kèm CLI | `ai/skills/<bin>-cli/SKILL.md` | Tham chiếu bởi `package.json -> nocobase.cli.skills` |
| Plugin | Gói đã cài đặt hoặc `packages/app-plugin-<name>/` | Đăng ký trong `client/plugins.ts`, `server/plugins.ts` và `cli/plugins.ts` |
| Portal nghiệp vụ (Enterprise) | `packages/app-portal-<name>/` (tạo bằng `@nocobase/create-portal`) | Tham chiếu qua `workspace:*` và đăng ký trong `client/plugins.ts` cùng `server/plugins.ts` sau `@nocobase/app-plugin-multi-portal` (thêm `cli/plugins.ts` khi cần) |

## Lắp ráp runtime, menu và ghi đè plugin

- **Lắp ráp phía client:** `client/runtime.ts` lắp ráp runtime trình duyệt. `client/react-providers.ts` khai báo các React provider theo ba tầng từ ngoài vào trong: `root`, `application` và `extension` (ứng dụng dùng hai tầng đầu; plugin dùng `extension`; `before`/`after` chỉ sắp xếp thứ tự trong cùng một tầng).
- **Cấu hình menu (`client/config/`):**
  - `client/config/app-menu.ts` xuất `appMenu` (bố cục thanh bên chính tùy chỉnh dùng `item`, `group`, `divider`, `hide`, `remaining` — có thể kết hợp trang nghiệp vụ, trang plugin tùy chọn và trang System settings được đưa ra ngoài) cùng `sidebarMenus` (thanh bên độc lập theo route hoặc `false` để giữ mô-đun bên trong thanh bên chính). Để `undefined` nếu muốn dùng điều hướng tự động theo route mặc định.
  - `client/config/settings-menu.ts` xuất `systemSettingsMenu` và `personalSettingsMenu` để tùy biến điều hướng của System settings và Personal settings.
- **Lắp ráp phía server:** `server/runtime.ts` nối cấu hình, plugin, provider và route; `server/app.ts` gọi `createAppFromRuntime(runtime)` và `startApplicationInScope` quản lý khởi động cùng tắt ứng dụng. `server/standalone.ts` chạy bộ lắng nghe Node trong khi `server/embedded.ts` cho phép host gắn cùng runtime đó. `runtime.paths`, `paths` trong ngữ cảnh cấu hình và `app.paths` chia sẻ cùng một thực thể `AppPaths` đã phân giải (`paths.storage(...)`, `paths.database(...)`). Consumer hàng đợi và tác vụ nền được đăng ký tường minh trong `ServiceProvider`, không tự quét từ thư mục.
- **Ghi đè plugin (`client/overrides/` và `server/overrides/`):** được tạo và kiểm tra bằng `pnpm nocobase plugin eject`. Mỗi bản sao đã eject mang phần đầu tệp theo dõi phiên bản và mã băm của plugin gốc; `index.ts` ở cả hai thư mục đều tự sinh. Xem [Tùy biến mã nguồn](../plugins/delivery/source-customization.md).
- **Mã nghiệp vụ so với khung bản mẫu:** `client/routing/`, `client/layouts/`, `client/theme/`, các tệp đầu vào server, script build và tsconfig thuộc về ứng dụng và có thể sửa khi các tùy chọn dựng sẵn không đáp ứng được yêu cầu. Hãy ghi chú lý do cần sửa phần khung và ghi nhận lại trong `.agents/rules/` để các đợt nâng cấp bản mẫu về sau đối soát gọn gàng.

## Import, phần mở rộng ESM `.js` và `dependencies` so với `devDependencies`

### Subpath imports (`#components/*`)

Tệp `package.json` của bản mẫu mặc định khai báo Node package subpath imports để mã client tránh các đường dẫn tương đối dễ gãy:

```json
{
  "imports": {
    "#components/*": "./client/components/*.js",
    "#components/data-table": "./client/components/data-table/index.js",
    "#hooks/*": "./client/hooks/*.js",
    "#lib/*": "./client/lib/*.js",
    "#extensions/*": "./client/extensions/*.js",
    "#pages/*": "./client/pages/*.js"
  }
}
```

Hãy dùng `#components/...`, `#hooks/...`, `#lib/...`, `#extensions/...` và `#pages/...` xuyên suốt mã client. Giữ các hàm trợ giúp cục bộ của trang ngay trong thư mục riêng của trang đó (`client/pages/<feature>/`) và dành `client/components/` cho các component dùng chung toàn ứng dụng.

### Phần mở rộng ESM `.js`

Ứng dụng khai báo `"type": "module"`. Hãy viết tường minh phần mở rộng `.js` trên các lệnh import TypeScript tương đối trong các mô-đun ESM thuộc server, cơ sở dữ liệu, CLI và shared (ví dụ `import { orders } from './orders.js'`) để cơ chế phân giải ESM của Node khớp với đầu ra biên dịch trong `dist/` (`tsconfig.server.json` cũng bật `tsc-alias` với `resolveFullPaths: true`). Luôn import các gói ngoài từ mục `exports` công khai khai báo trong `package.json`, tuyệt đối không từ đường dẫn nội bộ `src/` hay `dist/`.

### `dependencies` so với `devDependencies`

Vị trí khai báo trong `package.json` phụ thuộc vào phần nào của ứng dụng import gói đó, vì Vite đóng gói `client/` thành `dist/client`, còn `dist/server` phân giải các lệnh import trần lúc chạy dựa trên `dist/package.json` (chỉ sinh từ `dependencies`):

| Nơi gói được import | Đặt vào |
| --- | --- |
| Import giá trị lúc chạy (gồm cả `import()` động) trong `server/`, `database/` hoặc `cli/` | `dependencies` |
| Plugin runtime đang đăng ký hoạt động (`preinstall-and-enable` hoặc bật qua `plugin register`) | `dependencies` |
| `@nocobase/db` cùng các driver cơ sở dữ liệu | `dependencies` |
| Import runtime của `client/`, công cụ build, linter, framework kiểm thử | `devDependencies` |
| Chỉ `import type` (ở bất kỳ đâu trong kho mã) | `devDependencies` |
| Plugin tùy chọn cài sẵn nhưng chưa đăng ký (`preinstall-only`) | `devDependencies` |

- `pnpm build` kiểm tra tĩnh để đảm bảo mọi import giá trị trong `server/`, `database/` và `cli/` đều được bao phủ trong `dist/package.json` (các chuỗi import tính động như ``import(`${name}/index.js`)`` không kiểm tra tĩnh được và phải thêm thủ công vào `dependencies`).
- Khi shadcn CLI thêm các gói chỉ dành cho client (như `react-day-picker`), hãy chuyển chúng từ `dependencies` sang `devDependencies` để chúng không bị cài vào `node_modules` của server production. Giữ `@nocobase/i18n` trong `dependencies` với dải `^` vì server cũng sử dụng gói này.

## Tài nguyên cơ sở dữ liệu

Tài nguyên cơ sở dữ liệu được nhóm theo từng kết nối dưới `database/<connection>/`:

- `migrations/`: các thay đổi lược đồ và siêu dữ liệu chỉ bổ sung nối tiếp (append-only). Tuyệt đối không sửa migration đã áp dụng; hãy tạo migration mới.
- `seeds/`: dữ liệu khởi tạo bắt buộc và dữ liệu mẫu kích hoạt theo nhu cầu (`sample: true`).
- `metadata/`: tệp JSON siêu dữ liệu tùy chọn có commit (`<name>.json`) bổ sung tiêu đề, mô tả và quan hệ cho cơ sở dữ liệu ngoài.
- `collections/`: bộ nhớ đệm kết quả quét tự sinh (`collection.json`, `metadata.json`, `schema.json`, `_manifest.json`). Nằm trong gitignore, không chỉnh tay, tự động cập nhật bởi `db apply` / `pnpm dev` hoặc tạo lại bằng `pnpm nocobase collections generate`.

Các plugin dùng kết nối mặc định đặt tài nguyên cơ sở dữ liệu trong `database/migrations/` và `database/seeds/`. Khi khai báo kết nối có tên qua `database.connections` (như `main: {}` trong portal nghiệp vụ bản Enterprise hoặc plugin đa kết nối), tài nguyên nằm trong `database/<connection>/migrations/` và `database/<connection>/seeds/`. Xem [Mở rộng cơ sở dữ liệu](../plugins/extensions/database.md).

## Plugin cục bộ, portal và gói nội bộ trong workspace

Ứng dụng nằm ở gốc workspace và khai báo `packages: ['packages/*']` trong `pnpm-workspace.yaml` với một tệp `pnpm-lock.yaml` dùng chung:

```tree
packages/
├── app-plugin-orders/            # Plugin runtime cục bộ
│   ├── client/
│   ├── server/
│   ├── cli/
│   ├── database/
│   ├── skills/
│   ├── tests/
│   ├── AGENTS.md
│   └── package.json
├── app-portal-inventory/         # Portal nghiệp vụ Enterprise (tạo bằng `@nocobase/create-portal`, tùy chọn)
│   ├── client/
│   ├── server/
│   ├── database/
│   │   └── main/
│   ├── AGENTS.md
│   └── package.json
├── orders-ui/                    # Gói UI Registry độc lập (tùy chọn)
│   ├── registry/
│   ├── registry.json
│   └── package.json
└── shared-domain/                # Gói dùng chung nội bộ thông thường (tùy chọn)
    ├── src/
    └── package.json
```

- Các gói nội bộ thông thường có thể giữ `"private": true` và được tham chiếu qua `"workspace:*"` (đặt trong `dependencies` nếu server/CLI import, hoặc `devDependencies` nếu chỉ dùng cho client). Tuyệt đối không import gói ngang hàng bằng đường dẫn hệ thống tệp tương đối.
- Khai báo `exports` trỏ tới `./src/...` cho phát triển (cùng `./dist/*.d.ts` cho khai báo kiểu) và `publishConfig.exports` trỏ tới `./dist/*.js` để `pnpm build` đóng gói các gói runtime đã biên dịch vào `dist/vendor`.
- Mọi gói nội bộ trong `packages/**` đều phải định nghĩa script `check` không rỗng của riêng nó (`pnpm check:packages` kiểm tra và chạy toàn bộ chúng trước các bước kiểm tra của ứng dụng; Oxlint và Prettier ở thư mục gốc loại trừ `packages/`). Xem [Cấu trúc plugin](../plugins/start/plugin-structure.md) và [Cấu trúc portal](../portal/start/portal-structure.md).

## Quyền sở hữu tài liệu hướng dẫn Agent

| Đường dẫn | Đối tượng và quyền sở hữu |
| --- | --- |
| `AGENTS.md` | Mục lục luôn nạp ngắn gọn (`<= 32 KB`) trỏ tới `.agents/rules/`; do ứng dụng bảo trì |
| `.agents/rules/` | Quy tắc riêng của dự án (`workspace.md`, `components.md`, `shell.md`, `build-and-deploy.md`, `notification-templates.md`); do ứng dụng bảo trì |
| `.agents/skills/` (và `.claude/skills/`) | Bản sao chỉ đọc đồng bộ từ các gói và plugin NocoBase đã cài đặt; làm mới qua `pnpm nocobase skills sync`, tuyệt đối không sửa tay |
| `ai/skills/` | Skills thuộc ứng dụng đi kèm CLI thương hiệu riêng của ứng dụng (`nocobase.cli`) |
| `AGENTS.md` và `skills/<name>/SKILL.md` của plugin/portal | Hướng dẫn cho người bảo trì plugin/portal và Skills cho bên sử dụng; bảo trì ngay bên trong gói |

## Tệp tự sinh và quản lý phiên bản

- **Không commit:** `dist/`, `node_modules/`, `storage/` (dữ liệu runtime bền vững — tự sinh không có nghĩa là có thể xóa bỏ tùy tiện), `database/<connection>/collections/`, `.agents/skills/`, `.claude/skills/`, `config.yml`.
- **Cần commit:** `config.example.yml` (không chứa bí mật thật), `pnpm-lock.yaml`, `pnpm-workspace.yaml`, `.agents/rules/`, `AGENTS.md`, `ai/skills/`, `client/overrides/`, `server/overrides/` và `database/<connection>/metadata/` (cho cơ sở dữ liệu ngoài).

## Tài liệu liên quan

- Vai trò các thư mục, bí danh đường dẫn và lệnh dự án hằng ngày: [Cấu trúc dự án](../app/start/project-structure.md)
- Các mục cấu hình tích hợp sẵn, biến môi trường và mã lỗi: [Tham chiếu cấu hình](configuration.md)
- Tham chiếu đầy đủ lệnh `pnpm nocobase` và định dạng đầu ra JSON: [Tham chiếu CLI](cli.md)
- Các gói lõi framework và danh sách plugin ứng dụng cài sẵn: [Các gói lõi và plugin](packages-and-plugins.md)
