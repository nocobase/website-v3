---
title: Tổng quan dành cho nhà phát triển
metaDescription: "Điểm khởi đầu của Hướng dẫn phát triển NocoBase 3: khám phá quy trình phát triển mã nguồn full-stack qua Phát triển ứng dụng, Phát triển plugin, Phát triển phê duyệt, Phát triển portal và Framework và tham chiếu, đồng thời nắm rõ quyền sở hữu mã nguồn, ranh giới tùy chỉnh và ngăn xếp công nghệ."
---

Một ứng dụng NocoBase 3 là một dự án TypeScript, React và Node.js tiêu chuẩn, chạy độc lập. Ứng dụng của bạn sở hữu toàn bộ mã nghiệp vụ (migration cơ sở dữ liệu, API endpoint, service, trang giao diện và bài kiểm thử), trong khi các năng lực dùng chung như xác thực, phân quyền, lưu trữ tệp, thông báo và tác vụ định kỳ được cung cấp bởi các gói framework và plugin có thể lắp ghép, liên tục được nâng cấp qua từng phiên bản.

Hướng dẫn này dành cho các kỹ sư cần đọc và viết mã nguồn, rà soát hoặc tiếp quản đầu ra của Coding Agent, tùy chỉnh có chọn lọc các plugin chính thức, hoặc xây dựng plugin độc lập và portal nghiệp vụ. Nếu bạn chỉ cần cài đặt và khởi chạy ứng dụng, xây dựng cùng Coding Agent bằng ngôn ngữ tự nhiên, cấu hình các tính năng tích hợp sẵn hoặc quản trị vận hành production, hãy bắt đầu từ [Sổ tay hướng dẫn](../manual/index.md).

## Các phần trong hướng dẫn

Hướng dẫn này phản ánh đúng thanh điều hướng bên trái và được tổ chức thành năm phần:

<div class="learn">

- [**Phát triển ứng dụng**](app/start/project-structure.md)
  Phát triển full-stack từ đầu đến cuối cho một ứng dụng nghiệp vụ đơn lẻ: cấu trúc dự án, migration cơ sở dữ liệu và truy cập dữ liệu, server, client, CLI, cấu hình, kiểm thử, build và triển khai.
- [**Phát triển plugin**](plugins/start/when-to-write.md)
  Đóng gói các năng lực dùng chung giữa nhiều ứng dụng thành các gói plugin độc lập, bao gồm phần mở rộng theo từng runtime, tùy chỉnh mã nguồn, Plugin Skills, kiểm thử, build và phát hành.
- [**Phát triển phê duyệt**](approvals/index.md)
  Xây dựng, mở rộng, kiểm thử và phát hành quy trình phê duyệt ngay trong kho mã nguồn ứng dụng với tệp định nghĩa khai báo, hook nghiệp vụ, thao tác tùy chỉnh, trang biểu mẫu tùy chỉnh và CLI.
- [**Phát triển portal (Enterprise)**](portal/start/when-to-write.md)
  Xây dựng các portal nghiệp vụ ngay bên trong một ứng dụng Enterprise duy nhất với bố cục độc lập, không gian tên route riêng, cô lập phân quyền và vòng đời cài đặt riêng.
- [**Framework và tham chiếu**](framework/startup-lifecycle.md)
  Tìm hiểu vòng đời khởi động, dependency injection, cơ chế lắp ráp plugin, nạp cấu hình và kiến trúc bên trong của App Host, đồng thời tra cứu các gói lõi, token, HTTP API, tùy chọn cấu hình và lệnh CLI.

</div>

## Quyền sở hữu mã nguồn và ranh giới tùy chỉnh

Trước khi viết code, hãy nắm rõ ranh giới sở hữu của ba lớp dưới đây. Ưu tiên viết code trong các thư mục của ứng dụng, chỉ tiếp quản từng trang hoặc endpoint riêng lẻ của plugin khi thực sự cần thiết, và tuyệt đối không chỉnh sửa trực tiếp `node_modules/` (xem [Cấu trúc dự án](app/start/project-structure.md) để nắm đầy đủ sơ đồ thư mục):

| Lớp | Vị trí điển hình | Quyền sở hữu và cách tùy chỉnh |
| --- | --- | --- |
| **Mã nguồn thuộc ứng dụng** | `database/`, `server/`, `client/`, `cli/`, `tests/` | Thuộc quyền sở hữu của đội ngũ phát triển ứng dụng; chỉnh sửa và quản lý phiên bản trực tiếp. `client/components/ui/` cũng thuộc sở hữu của ứng dụng; tạo thêm `packages/` theo nhu cầu khi tách các plugin cục bộ |
| **Mã nguồn plugin được tách có chọn lọc** | `client/overrides/`, `server/overrides/` | Dùng `pnpm nocobase plugin eject` để chỉ sao chép đúng trang hoặc endpoint cần tùy chỉnh và ghi đè bản triển khai mặc định, trong khi phần còn lại của plugin vẫn nâng cấp bình thường |
| **Framework và plugin chính thức** | `node_modules/@nocobase/*` | Được duy trì thông qua phiên bản gói; không bao giờ chỉnh sửa trực tiếp, mà tích hợp qua các export công khai, `ServiceToken`, cấu hình và các điểm mở rộng |

## Ngăn xếp công nghệ và yêu cầu hệ thống

Phát triển mã nguồn cục bộ yêu cầu **Node.js 24+** và **pnpm 11** (trên Windows, hãy chạy bên trong WSL). Ngăn xếp công nghệ cốt lõi được liệt kê dưới đây (xem [Các gói và plugin cốt lõi](reference/packages-and-plugins.md) để xem danh mục đầy đủ):

| Lớp | Công nghệ và gói cốt lõi |
| --- | --- |
| **Cơ sở dữ liệu** | `@nocobase/db`, hỗ trợ SQLite, PostgreSQL, MySQL / MariaDB, SQL Server, Oracle và các cơ sở dữ liệu doanh nghiệp như Dameng, Kingbase và OceanBase, tích hợp sẵn migration, seed, Repository và Query |
| **Server** | Node.js 24+, Hono, `@nocobase/app-server`, container dependency injection và `ServiceToken`, xác thực dữ liệu bằng Zod và OpenAPI |
| **Client** | React 19, React Router 7, TanStack Query, Base UI / shadcn, Tailwind CSS và `@nocobase/app-client` |
| **CLI** | `@nocobase/app-cli` (các lệnh vận hành và lệnh ứng dụng tùy chỉnh), CLI riêng cho ứng dụng và MCP |
| **Công cụ phát triển** | pnpm 11, TypeScript, Vite, Vitest, Playwright, Oxlint và Prettier |

## Liên kết nhanh

- **Vừa tạo dự án và muốn nắm tổng quan full-stack**: Đọc [Cấu trúc dự án](app/start/project-structure.md), tiếp theo là [Giải phẫu tính năng đầu tiên](app/start/first-feature.md).
- **Chỉ tùy chỉnh một vài trang hoặc endpoint trong plugin chính thức**: Dùng `pnpm nocobase plugin eject` để ghi đè trang client hoặc endpoint server; xem [Trang và menu](app/client/pages-and-menus.md) và [Route](app/server/routes.md).
- **Đóng gói plugin dùng chung nhiều ứng dụng hoặc portal Enterprise**: Bắt đầu với [Viết plugin đầu tiên](plugins/start/first-plugin.md) hoặc [Viết portal đầu tiên](portal/start/first-portal.md).
- **Tra cứu hợp đồng API và lệnh**: Đi thẳng tới [Service token](reference/service-tokens.md), [Đặc tả HTTP API](reference/http-api.md), [Tham chiếu cấu hình](reference/configuration.md) và [Tham chiếu CLI](reference/cli.md).
