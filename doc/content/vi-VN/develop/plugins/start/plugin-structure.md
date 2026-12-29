---
title: Cấu trúc plugin
metaDescription: "Tìm hiểu vị trí đặt plugin NocoBase 3 trong workspace của ứng dụng, bố cục thư mục đầy đủ tương ứng 12 năng lực --with, luồng kết nối ba runtime, siêu dữ liệu package.json cùng cặp exports, quy tắc phụ thuộc và đầu ra build giữa plugin với ứng dụng."
---

Sau khi hoàn thành [Viết plugin đầu tiên của bạn](first-plugin.md), hãy dùng trang này làm tài liệu tham khảo cấu trúc cho một plugin NocoBase 3: vị trí trong workspace, ánh xạ giữa thư mục và năng lực `--with`, luồng kết nối ba runtime, hợp đồng manifest, quy tắc phụ thuộc và ranh giới build.

## Vị trí của plugin trong ứng dụng

Các plugin cục bộ được tạo dưới `packages/app-plugin-<name>/` bên trong pnpm workspace của ứng dụng. Ứng dụng làm chủ việc liên kết gói phụ thuộc và đăng ký tường minh ở thời điểm chạy:

```text
my-app/
├── client/plugins.ts                          # Đăng ký các điểm vào ./client của plugin
├── server/plugins.ts                          # Đăng ký các điểm vào ./server của plugin
├── cli/plugins.ts                             # Đăng ký các điểm vào ./cli của plugin (nếu có)
├── packages/
│   └── app-plugin-announcements/
│       ├── client/                            # Trang, route, component và bản dịch phía Client
│       ├── server/                            # Route, service, job và bản dịch phía Server
│       ├── shared/                            # Kiểu dữ liệu và tiện ích thuần dùng chung
│       ├── tests/                             # Kiểm thử phân nhóm theo năng lực
│       ├── package.json                       # Manifest độc lập, exports và các script
│       └── AGENTS.md                          # Hướng dẫn duy trì mã nguồn plugin
├── package.json                               # Phụ thuộc vào plugin cục bộ thông qua workspace:*
└── pnpm-workspace.yaml                        # Bao gồm packages/* trong workspace
```

Các tệp `client/plugins.ts`, `server/plugins.ts` và `cli/plugins.ts` của ứng dụng quyết định những plugin nào được nạp; các tệp `client/plugin.ts`, `server/plugin.ts` và `cli/index.ts` của plugin khai báo những gì plugin đóng góp.

## Bố cục thư mục và ánh xạ năng lực

Cây thư mục bên dưới thể hiện hợp nhất toàn bộ năng lực được `@nocobase/create-plugin` hỗ trợ. Chỉ những thư mục tương ứng với các năng lực `--with` bạn chọn mới được sinh ra; `client/pages/` và `templates/` được bổ sung theo nhu cầu, còn `dist/` được tạo ra khi build:

```text
packages/app-plugin-demo/
├── client/                                     # Client (tùy chọn)
│   ├── components/                             # Component do plugin sở hữu (gồm cả mã nguồn shadcn)
│   ├── contexts.ts                             # Khai báo React Context
│   ├── index.ts                                # Điểm vào ./client công khai (export hàm factory)
│   ├── locales/                                # Bản dịch Client nạp lười 12 ngôn ngữ
│   ├── pages/                                  # Thêm theo nhu cầu: các mô-đun trang nạp lười
│   ├── plugin.ts                               # Khai báo tĩnh phía Client (defineClientPlugin)
│   ├── providers/                              # ServiceProvider phía Client và vòng đời
│   ├── react-providers/                        # Khai báo React Provider
│   ├── routes.ts                               # Khai báo route và menu
│   └── styles.css                              # Điểm vào sinh mã của shadcn
├── server/                                     # Server (tùy chọn)
│   ├── config.ts                               # Thêm theo nhu cầu: factory cấu hình thuần
│   ├── index.ts                                # Điểm vào ./server công khai và các export có chủ đích
│   ├── jobs/                                   # Các tác vụ JobExecutor và Provider sở hữu
│   ├── locales/                                # Bản dịch Server nạp lười 12 ngôn ngữ
│   ├── plugin.ts                               # Tổ hợp tĩnh phía Server và baseDir tuyệt đối
│   ├── providers/                              # Đăng ký ServiceProvider và vòng đời
│   ├── routes/                                 # Đóng góp HTTP (defineApiRoutes / defineRootRoutes)
│   ├── services/                               # Triển khai nghiệp vụ miền
│   └── tokens.ts                               # Hợp đồng service công khai và ServiceToken gốc
├── database/                                   # Tài nguyên cơ sở dữ liệu (tùy chọn)
│   ├── migrations/                             # Bản nháp (.ts.example chỉ kích hoạt khi đổi thành .ts)
│   └── seeds/                                  # Bản nháp (.ts.example chỉ kích hoạt khi đổi thành .ts)
├── cli/                                        # CLI (tùy chọn)
│   ├── index.ts                                # Khai báo plugin ./cli công khai
│   └── info.ts                                 # Triển khai lệnh CLI
├── templates/                                  # Thêm theo nhu cầu: tệp mẫu nocobase.appConfig
├── skills/                                     # Hướng dẫn tích hợp cho App Agent (tùy chọn)
│   └── nocobase-app-plugin-demo/SKILL.md
├── tests/                                      # Tổ chức theo client / server / database / cli
├── dist/                                       # Đầu ra build (JS, .d.ts, .manifest.json cơ sở dữ liệu)
├── components.json                             # Cấu hình shadcn (base-nova) cho mã Client
├── package.json                                # Manifest, siêu dữ liệu nocobase, exports, scripts
├── package.ts                                  # Tệp đánh dấu để gói rỗng vẫn build được
├── tsconfig.json                               # Cấu hình biên dịch và kiểm tra kiểu TypeScript
├── oxlint.config.ts                            # Cấu hình lint dựa trên @nocobase/dev-config/oxlint
├── vitest.config.ts                            # Cấu hình kiểm thử
├── AGENTS.md / CLAUDE.md                       # Quy ước duy trì mã nguồn plugin
└── README.md / CHANGELOG.md                    # Tài liệu gói và lịch sử thay đổi
```

Mỗi năng lực `--with` ánh xạ tới các tệp được sinh ra và điểm vào runtime suy dẫn tương ứng (`--empty` chỉ tạo khung gói cơ bản không có điểm vào runtime; `--with all` chọn cả 12 năng lực):

| Nhóm | Giá trị `--with` | Thư mục / tệp được sinh | Điểm vào runtime suy dẫn |
| --- | --- | --- | --- |
| Client | `client.routes` | `client/routes.ts` và kiểm thử | `./client` (`client/index.ts`, `client/plugin.ts`) |
| Client | `client.service-providers` | `client/providers/` và kiểm thử | `./client` |
| Client | `client.react-providers` | `client/contexts.ts`, `client/react-providers/`, `client/components/provider.tsx` | `./client` |
| Client | `client.locales` | `client/locales/` (bộ khung 12 ngôn ngữ) | `./client` |
| Client | `client.components` | `client/components/plugin-component.tsx` và export công khai | Chỉ export component (không có điểm vào plugin `./client`) |
| Server | `server.service-providers` | `server/services/`, `server/providers/`, `server/tokens.ts` | `./server` (`server/index.ts`, `server/plugin.ts`) |
| Server | `server.routes` | `server/routes/index.ts` và kiểm thử | `./server` |
| Server | `server.jobs` | `server/jobs/` (`JobExecutor` và Provider sở hữu) | `./server` |
| Server | `server.locales` | `server/locales/` (bộ khung 12 ngôn ngữ) | `./server` |
| Database | `database` | `database/migrations/`, `database/seeds/` (`.ts.example`) và build manifest | `./server` |
| CLI | `cli` | `cli/index.ts`, `cli/info.ts` và kiểm thử | `./cli` (`cli/index.ts`) |
| Skills | `skills` | Bản nháp `skills/<plugin-skill-name>/SKILL.md` | Không có điểm vào runtime |

Lưu ý hai quy ước sau:
- Tạo tệp trong `client/pages/` không tự động đăng ký route (cần khai báo trong `client/routes.ts`), và các tệp trong `server/jobs/` không được tự động phát hiện (cần đăng ký executor trong `ServiceProvider` sở hữu).
- Thư mục bản dịch yêu cầu chọn tường minh `client.locales` hoặc `server.locales`; chỉ chọn route hay provider sẽ không tạo chúng.

## Khai báo tĩnh và luồng kết nối ba runtime

Luồng kết nối Client, Server và CLI hoàn toàn độc lập với nhau:

```text
Client: client/pages/*.tsx → client/routes.ts → client/plugin.ts
       → client/index.ts → package.json (./client) → App client/plugins.ts

Server: server/routes/index.ts → server/plugin.ts
       → server/index.ts → package.json (./server) → App server/plugins.ts

CLI:    cli/info.ts → cli/index.ts → package.json (./cli) → App cli/plugins.ts
```

- **Điểm vào Client (`defineClientPlugin()`)**: export một hàm factory nhận tùy chọn đăng ký có kiểu dữ liệu rõ ràng và khai báo `serviceProviders`, `reactProviders`, `routes`, `locales` cùng `routeComponentOverrides` tùy chọn (không có mục đóng góp `config` phía client).
- **Điểm vào Server (`defineServerPlugin()`)**: export trực tiếp định nghĩa plugin tĩnh và bắt buộc khai báo `baseDir: path.resolve(import.meta.dirname, '..')` tuyệt đối (ngay cả khi không có tài nguyên cơ sở dữ liệu) để plugin sau khi biên dịch định vị chính xác migration, seed và job.
- **Khai báo tĩnh không có tác dụng phụ ở cấp top-level**: việc import mô-đun khai báo tuyệt đối không được mở kết nối dịch vụ, gắn listener, chạy timer hay thao tác với DOM. Hãy nạp lười (lazy-load) các component trang, tài nguyên ngôn ngữ và SDK nặng ở ranh giới lá. Khi thêm route hoặc trang trong một plugin đã đăng ký, bạn không cần đăng ký lại trong ứng dụng.

## Manifest, phụ thuộc và quyền sở hữu tài nguyên

### Siêu dữ liệu `package.json` và cặp `exports`

Mỗi plugin duy trì `package.json` riêng (bắt đầu từ `3.0.0-beta.0` trên nhánh `>= 3.0.0` của NocoBase 3, với `private: true` cho plugin cục bộ trong ứng dụng):

- **Giữ cặp `exports` và `publishConfig.exports` đồng bộ**: trong quá trình phát triển, `exports` trỏ tới mã nguồn TypeScript (`./client/index.ts`, `./server/index.ts`); `publishConfig.exports` trỏ tới các tệp đã biên dịch `./dist/.../*.js` và `.d.ts`. Quá trình build ứng dụng đọc `publishConfig.exports` ngay cả với plugin cục bộ trong workspace, nên hãy luôn giữ cả hai bảng ánh xạ khớp nhau.
- **Siêu dữ liệu `nocobase`**:
  - `title`, `description` (một chuỗi đơn hoặc bản đồ 12 ngôn ngữ) và `docs` tùy chọn: hiển thị tại **System settings › System › Plugins** (trường `package.json#description` dành cho lập trình viên không bao giờ hiển thị ở đó).
  - `appConfig`: khai báo siêu dữ liệu mục cấu hình tự động kết nối và tệp mẫu (xem [Mở rộng cấu hình](../extensions/configuration.md)).
  - `ejectable`: khai báo các trang và API route mà ứng dụng có thể tiếp quản bằng `nocobase plugin eject` (xem [Tùy biến mã nguồn](../delivery/source-customization.md)).
  - `deprecatedEntries`: ngừng sử dụng một điểm vào runtime (như `["cli"]`) mà không làm vỡ các đăng ký hiện có.
- **`scripts.check`**: mọi gói nằm dưới `packages/**` đều phải định nghĩa một script `check` không rỗng để lệnh `pnpm check:packages` ở thư mục gốc ứng dụng gọi tới.

### Phân loại gói phụ thuộc

| Mục đích sử dụng | Mục trong manifest |
| --- | --- |
| Runtime ứng dụng chủ, `ServiceToken` dùng chung, React Context, singleton và mọi import giá trị phía Client (kể cả dynamic import) | `peerDependencies` |
| Các gói phụ thuộc runtime thông thường phía Server, cơ sở dữ liệu và CLI (ngoại trừ các peer dùng chung với ứng dụng chủ) | `dependencies` |
| Công cụ kiểm thử, build, lint và các import chỉ dùng kiểu (type-only) bị xóa khi biên dịch | `devDependencies` |

Trong plugin cục bộ của ứng dụng, hãy tham chiếu các gói workspace cục bộ bằng `workspace:*` và giữ phiên bản cụ thể được phân giải từ ứng dụng cho các phụ thuộc ngoài — tuyệt đối không sao chép dải phiên bản `catalog:` từ kho mã nguồn NocoBase. Trang Plugins cũng kiểm tra các mục `app-plugin-*` trong `peerDependencies` để nhắc người dùng về các plugin tiền đề.

### `baseDir` cơ sở dữ liệu, component giao diện và quyền sở hữu Skills

- **Tài nguyên cơ sở dữ liệu và `baseDir`**: các tệp `.ts.example` được sinh trong `database/migrations/` và `database/seeds/` không hoạt động cho tới khi được đổi tên thành `.ts` với tên tác vụ export khớp tên tệp. Khi chạy từ mã nguồn, `baseDir` trỏ về thư mục gốc plugin; khi chạy từ `dist/server/plugin.js`, `baseDir` trỏ về `dist/`, cạnh các tệp checksum `.manifest.json` được tạo lúc build. Không bao giờ đưa thư mục mã nguồn `database/` thô vào tarball phát hành vì chúng có thể che khuất `dist/`.
- **Component giao diện và `#imports`**: các plugin có khả năng Client đi kèm `components.json` (kiểu `base-nova` và registry UI Library `@nocobase`) cùng `client/styles.css`. Các component shadcn / UI Library cài vào plugin thuộc quyền sở hữu của plugin và được phân giải qua `package.json#imports` và `publishConfig.imports` (`#components/*`, `#hooks/*`, `#lib/*`, `#extensions/*`). Các component gốc sinh ra sẽ import `cn` từ gói `cn` thay vì tự thêm `clsx` hay `tailwind-merge`.
- **`AGENTS.md` và `skills/`**: tệp `AGENTS.md` ở gốc plugin (được tham chiếu bởi `CLAUDE.md`) hướng dẫn lập trình viên duy trì mã nguồn plugin; `skills/*/SKILL.md` hướng dẫn App Agent cách sử dụng plugin và được đồng bộ vào `.agents/skills/` của ứng dụng thông qua `pnpm nocobase skills sync` (không chỉnh sửa các bản sao đã đồng bộ).
- **Cấu hình phát triển dùng chung**: giữ nguyên các tệp `oxlint.config.ts`, `tsconfig.json` và `vitest.config.ts` dùng `@nocobase/dev-config` thay vì sao chép lại toàn bộ cấu hình.

## Build plugin so với build ứng dụng

Thư mục `dist/` của plugin và `dist/` của ứng dụng phục vụ hai tầng build khác nhau:

| Thư mục | Nội dung |
| --- | --- |
| `packages/app-plugin-<name>/dist/` | Mã JS đã biên dịch, `.d.ts` và các manifest cơ sở dữ liệu cho riêng một plugin |
| `dist/` ở gốc ứng dụng | Toàn bộ ứng dụng sẵn sàng triển khai, với các plugin cục bộ trong workspace đã biên dịch được gom vào `dist/vendor/` |

Build từng plugin riêng lẻ bằng `pnpm --filter <package> build`, hoặc build toàn bộ ứng dụng sẵn sàng triển khai bằng `pnpm build`. **Plugin cục bộ được build và triển khai cùng ứng dụng mà không cần phát hành lên npm trước.** Không bao giờ chỉnh sửa thủ công các tệp trong `dist/`.

## Bước tiếp theo

- Triển khai mở rộng server, client và cơ sở dữ liệu trong plugin: [Mở rộng Server](../extensions/server.md), [Mở rộng Client](../extensions/client.md), [Mở rộng cơ sở dữ liệu](../extensions/database.md)
- Bổ sung cấu hình không tệp mẫu, đa ngôn ngữ và lệnh CLI mở rộng: [Mở rộng cấu hình](../extensions/configuration.md), [Mở rộng đa ngôn ngữ](../extensions/i18n.md), [Mở rộng CLI](../extensions/cli.md)
- Khai báo tùy biến mã nguồn, viết Skills plugin, kiểm thử và phát hành gói: [Tùy biến mã nguồn](../delivery/source-customization.md), [Plugin Skills](../delivery/plugin-skills.md), [Kiểm thử](../delivery/testing.md), [Build và phát hành](../delivery/build-and-publish.md)
- Toàn bộ tùy chọn lệnh để khởi tạo và quản lý vòng đời plugin: [Tham chiếu CLI](../../reference/cli.md)
