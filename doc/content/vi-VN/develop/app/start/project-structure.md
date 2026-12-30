---
title: Cấu trúc dự án
metaDescription: "Hiểu rõ bố cục thư mục của ứng dụng NocoBase 3, nơi đặt mã nghiệp vụ, các điểm đầu vào lắp ráp cốt lõi, ranh giới Git và gói phụ thuộc, cùng các lệnh phát triển hằng ngày."
---

Sau khi tạo và khởi chạy `my-app/` theo [Tạo và khởi chạy ứng dụng](../../../manual/start/create-and-start.md), trang này sẽ mở kho mã nguồn vừa sinh ra để đi qua bố cục thư mục, vị trí đặt mã nghiệp vụ, các điểm gốc lắp ráp (composition root), ranh giới Git và gói phụ thuộc, cùng các lệnh dùng hằng ngày.

Ứng dụng NocoBase 3 được tạo ra là một dự án ESM TypeScript tiêu chuẩn (`"type": "module"`, yêu cầu Node.js `>= 24.0.0`), đặt chung mã frontend, server, cơ sở dữ liệu và CLI trong một kho mã nguồn duy nhất. Bạn sở hữu toàn bộ mã nguồn tại đây và trực tiếp viết các bảng nghiệp vụ, API, trang giao diện cũng như lệnh CLI của mình.

## Tổng quan thư mục

```text
my-app/
├── client/                     # Ứng dụng frontend React
│   ├── pages/                  # Các thành phần trang nghiệp vụ
│   ├── routes.ts               # Đăng ký route trang frontend
│   ├── components/             # Thành phần nghiệp vụ (gồm data-table) và các thành phần gốc shadcn dưới ui/
│   ├── config/                 # Cấu hình runtime frontend và định nghĩa menu
│   ├── layouts/ / routing/     # Bố cục khung ứng dụng, kết xuất route và kiểm soát truy cập
│   ├── extensions/ / theme/    # Khối mở rộng nghiệp vụ và kiểu giao diện chủ đề
│   ├── overrides/              # Trang plugin đã tách mã nguồn để ghi đè (index.ts do CLI tự sinh)
│   ├── locales/                # Chuỗi đa ngôn ngữ phía frontend
│   ├── plugins.ts              # Danh sách khai báo plugin phía client
│   └── runtime.ts              # Điểm gốc lắp ráp phía client
├── server/                     # Ứng dụng server Node.js
│   ├── routes/                 # Các HTTP / Repository API route tùy chỉnh
│   ├── providers/              # ServiceProvider nghiệp vụ và các hook vòng đời
│   ├── config/                 # Khai báo các mục cấu hình của ứng dụng
│   ├── overrides/              # API route plugin đã tách mã nguồn để ghi đè (index.ts do CLI tự sinh)
│   ├── locales/                # Chuỗi đa ngôn ngữ phía server
│   ├── plugins.ts              # Danh sách khai báo plugin phía server
│   ├── runtime.ts              # Điểm gốc lắp ráp phía server
│   └── standalone.ts / embedded.ts  # Điểm đầu vào chạy độc lập và chạy nhúng trong host
├── database/
│   └── main/
│       ├── migrations/         # Migration cơ sở dữ liệu (thay đổi lược đồ và bổ sung dữ liệu khi nâng cấp)
│       ├── seeds/              # Dữ liệu khởi tạo (seed) và dữ liệu mẫu
│       ├── metadata/           # Siêu dữ liệu viết tay tùy chọn cho các bảng chỉ đọc bên ngoài
│       └── collections/        # Bộ nhớ đệm collection logic tự làm mới khi phát triển (đã gitignore)
├── cli/
│   ├── plugins.ts              # Danh sách khai báo plugin phía CLI
│   └── commands/               # Lệnh ứng dụng tùy chỉnh (tạo theo nhu cầu, tự động phát hiện)
├── tests/                      # Kiểm thử đơn vị/tích hợp Vitest và kiểm thử E2E Playwright
├── public/                     # Tài nguyên tĩnh (favicon, logo tùy chỉnh, v.v.)
├── config.example.yml          # Bản mẫu cấu hình có chú thích (commit lên Git)
├── config.yml                  # Cấu hình runtime cục bộ (sinh bởi config init, đã gitignore)
└── storage/                    # Cơ sở dữ liệu SQLite cục bộ, nhật ký, tệp tải lên và tệp xuất (đã gitignore)
```

- **Đọc ứng dụng từ các điểm gốc lắp ráp**: Để nhanh chóng biết ứng dụng nạp những mô-đun nào và theo thứ tự nào, hãy bắt đầu từ `server/runtime.ts`, `client/runtime.ts`, cùng các tệp `plugins.ts` và `routes.ts` ở cả hai phía.
- **Khác biệt ở các bản mẫu thương mại**: Bản Professional và Enterprise dùng chung bộ khung thư mục này và khác ở chỗ cài sẵn các plugin thương mại cùng driver cơ sở dữ liệu tương ứng với từng phiên bản. Bản Enterprise có thêm thư mục `presets/` và lệnh `pnpm app:enable` để bật theo nhu cầu các năng lực multi-app, sub-app, multi-portal và đa khách thuê.
- **Thư mục `packages/` tùy chọn**: Ứng dụng mới tạo không có sẵn `packages/` theo mặc định. Hãy tạo thư mục này khi cần tách các plugin cục bộ của ứng dụng và khai báo trong `pnpm-workspace.yaml` để các lệnh kiểm tra workspace bao phủ chúng.

## Vị trí đặt mã nghiệp vụ

| Tác vụ phát triển | Vị trí viết mã | Tài liệu liên quan |
| --- | --- | --- |
| Tạo hoặc chỉnh sửa bảng, thêm chỉ mục và bổ sung dữ liệu lịch sử | `database/main/migrations/` | [Collection và trường dữ liệu](../database/collections.md), [Bảng và migration](../database/migrations.md) |
| Khởi tạo từ điển mặc định, vai trò tích hợp sẵn hoặc dữ liệu demo | `database/main/seeds/` và `sampleDataToken` | [Seed và dữ liệu mẫu](../database/seeds.md) |
| Viết service nghiệp vụ backend và hook vòng đời khởi động | `server/providers/` | [Service và container](../server/services-and-container.md) |
| Viết endpoint tùy chỉnh hoặc cung cấp API dữ liệu | `server/routes/` | [Route](../server/routes.md) |
| Xây dựng trang frontend, menu và thành phần dùng lại | `client/pages/`, `client/routes.ts`, `client/components/` | [Trang và menu](../client/pages-and-menus.md), [Thành phần frontend](../client/components.md) |
| Thêm các mục cấu hình và ánh xạ biến môi trường | `server/config/` và `config.example.yml` | [Cấu hình server](../server/configuration.md), [Cấu hình client](../client/configuration.md) |
| Thêm bản dịch đa ngôn ngữ cho frontend và backend | `client/locales/` và `server/locales/` | [Đa ngôn ngữ client](../client/i18n.md), [Đa ngôn ngữ server](../server/i18n.md) |
| Viết lệnh CLI tùy chỉnh và bài kiểm thử | `cli/commands/`, `tests/` | [Viết lệnh ứng dụng](../cli/app-commands.md), [Kiểm thử](../testing.md) |

Khi bạn đã sẵn sàng bắt tay xây dựng, hãy theo dõi [Giải phẫu tính năng đầu tiên](first-feature.md) để đi qua trọn vẹn một luồng phát triển từ frontend tới backend.

## Những ranh giới quan trọng cần lưu ý

- **Giữ bí mật cục bộ và tệp sinh lúc chạy ngoài Git**: `config.yml` (chứa khóa mã hóa chính), `.env`, `storage/`, `dist/`, `database/*/collections/` và `.agents/skills/` được đồng bộ tự động đều đã nằm trong `.gitignore`. Tuyệt đối không ép commit các tệp này.
- **Không sửa tay các tệp được sinh tự động**: `client/overrides/index.ts` và `server/overrides/index.ts` được quản lý bởi `pnpm nocobase plugin eject`; `.agents/skills/` và `.claude/skills/` tự động đồng bộ sau `pnpm install` (hãy giữ các quy tắc AI của ứng dụng trong `.agents/rules/` và `AGENTS.md`, rồi commit bình thường).
- **Giữ nguyên các mục nền từ bản mẫu**: Khi bổ sung mã nghiệp vụ vào `server/providers/index.ts`, `server/routes/index.ts` và `database/main/migrations/`, không xóa các mục mặc định đi kèm bản mẫu.
- **Quản lý plugin thông qua CLI**: Sử dụng `pnpm nocobase plugin register`, `unregister` hoặc `remove` để bật, tắt hoặc gỡ bỏ plugin để công cụ cập nhật đồng bộ `package.json` cùng cả hai tệp `plugins.ts` phía frontend và backend.
- **Đặt gói phụ thuộc theo đúng đích runtime**: Mã server, cơ sở dữ liệu và CLI được Node.js nạp trực tiếp từ thư mục `dist/` ở production, nên mọi import lúc chạy và driver cơ sở dữ liệu đang kích hoạt bắt buộc phải đặt trong `dependencies`, trong khi các thành phần chỉ dùng ở client cùng công cụ phát triển hoặc kiểm thử thuộc `devDependencies` (xem [Build](../build.md)). Mã client có thể dùng trực tiếp các bí danh đường dẫn `#components/*`, `#components/data-table`, `#hooks/*`, `#lib/*`, `#extensions/*` và `#pages/*`.

## Các lệnh sử dụng hằng ngày

| Lệnh | Mục đích |
| --- | --- |
| `pnpm dev` | Khởi chạy máy chủ phát triển hot-reload cục bộ cho cả frontend và backend (khi đặt `PROXY_TARGET_URL`, chỉ chạy frontend và proxy tới backend từ xa) |
| `pnpm check` | Cổng kiểm tra chất lượng đầy đủ trước khi commit, lần lượt chạy kiểm tra package, kiểm tra OpenAPI, lint, kiểm tra định dạng, kiểm tra kiểu, kiểm thử và build |
| `pnpm fix` | Tự động sửa lỗi lint và định dạng mã nguồn |
| `pnpm test` / `pnpm test:e2e` | Chạy kiểm thử đơn vị và tích hợp bằng Vitest, hoặc kiểm thử end-to-end bằng Playwright |
| `pnpm build` / `pnpm start` | Build bản dựng production `dist/` có thể di chuyển linh hoạt và khởi chạy dịch vụ (xem [Build](../build.md) và [Triển khai](../deployment.md)) |
| `pnpm nocobase <command>` | Chạy các lệnh CLI của ứng dụng như migration cơ sở dữ liệu, quản lý cấu hình, quản lý plugin và kiểm tra đa ngôn ngữ (chạy `pnpm nocobase --help` để xem toàn bộ lệnh; xem [Tham chiếu CLI](../../reference/cli.md)) |

## Bước tiếp theo

- Theo dõi trọn vẹn một tính năng qua migration, route, phân quyền và trang React: [Giải phẫu tính năng đầu tiên](first-feature.md)
- Bắt đầu xây dựng mô hình dữ liệu và dịch vụ phía server: [Collection và trường dữ liệu](../database/collections.md), [Dịch vụ và container](../server/services-and-container.md)
- Tra cứu quy ước thư mục, tệp tự sinh và quy tắc quản lý Git: [Quy ước dự án](../../reference/project-conventions.md)
