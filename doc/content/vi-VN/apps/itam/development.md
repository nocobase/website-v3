---
title: "Tổng quan phát triển"
description: "Cấu trúc mã nguồn của NocoITAM, cách phát triển ứng dụng, các lệnh phổ biến, tài liệu API và những năng lực kế thừa từ nền móng NocoBase 3."
---

NocoITAM là một ứng dụng NocoBase 3 hoàn chỉnh: được khởi tạo từ mẫu ứng dụng NocoBase và xây dựng mô hình dữ liệu, dịch vụ, API cùng các trang giao diện riêng trên nền móng đó. Toàn bộ mã nguồn nằm trong [kho lưu trữ GitHub](https://github.com/nocobase/NocoITAM), và bạn có thể chỉnh sửa trực tiếp để thêm trường, trang, báo cáo hoặc năng lực agent cho nghiệp vụ của riêng mình. Để tải mã nguồn và khởi chạy cục bộ, xem [Bắt đầu](get-started.md#run-from-the-source-code).

**Các năng lực nền móng NocoITAM sử dụng**

Các năng lực dùng chung như phân quyền, agent, thông báo và tác vụ định kỳ đều đến từ NocoBase 3; NocoITAM không xây dựng lại chúng. Trước khi chỉnh sửa bất kỳ phần nào trong số này, hãy đọc tài liệu của plugin đứng sau nó.

| Từ NocoBase 3 | Mục đích sử dụng trong NocoITAM |
| --- | --- |
| Máy chủ ứng dụng, tầng cơ sở dữ liệu và dòng lệnh | Máy chủ, migration và dữ liệu seed, cấu hình, build và triển khai |
| Mẫu ứng dụng và thư viện thành phần giao diện | Bố cục, định tuyến, chủ đề, trang đăng nhập và các thành phần dùng trên mọi trang |
| Xác thực, người dùng và API key | Đăng nhập, tài khoản của đội CNTT và API key cá nhân |
| Phân quyền (bộ quyền, quy tắc truy cập bản ghi) | Hai vai trò nghiệp vụ, quyền cấp bản ghi và cấp trường, quyền mở trang và trang thiết lập vai trò |
| Plugin Agents | Asset Steward, cuộc hội thoại, kỹ năng, dịch vụ model, mức sử dụng và các lệnh NocoITAM cung cấp cho agent |
| Plugin Approvals | Phê duyệt đơn mua hàng và phiếu thanh lý, cùng trang quản lý phê duyệt |
| Các plugin thông báo | Hộp thư đến, các kênh thông báo khác và cài đặt thông báo |
| Plugin cài đặt bảng | Cột hiển thị, thứ tự sắp xếp và bộ lọc mặc định riêng của từng người trên các danh sách chính |
| Thư viện vòng đời (Lifecycle) | Các trạng thái và bước chuyển trạng thái của thiết bị, đơn mua hàng, sửa chữa, kiểm kê và thanh lý |
| Tác vụ định kỳ | Đồng bộ MDM hằng đêm, cập nhật trạng thái nhân sự, bảo trì hằng ngày và khấu hao hằng tháng |
| Plugin File và i18n | Tệp đính kèm, ảnh mẫu thiết bị, tài liệu AI đọc và 12 ngôn ngữ giao diện |
| Database Explorer | Duyệt chỉ đọc các bảng dữ liệu của ứng dụng |

**Phát triển cùng coding agent**

Chúng tôi khuyến nghị giao việc chỉnh sửa mã nguồn cho một coding agent như Claude Code hoặc Codex. Tệp `AGENTS.md` ở thư mục gốc của kho mã nguồn là tài liệu hướng dẫn phát triển viết riêng cho agent: nơi đặt mã nguồn, cách viết migration, quy tắc cho API và phân quyền, cùng những mục cần kiểm tra sau khi thay đổi. Các tệp `.agents/rules/itam-*.md` ghi lại quy ước riêng của NocoITAM và các quyết định thiết kế đã chốt theo từng chủ đề như thiết bị, mua sắm, đồng bộ MDM, Asset Steward và phân quyền; bảng mục lục trong `AGENTS.md` chỉ rõ cần đọc tệp nào khi chỉnh sửa phần nào. Lệnh `pnpm install` cũng tự động đồng bộ các kỹ năng phát triển NocoBase 3 vào `.agents/skills/`.

Khi giao nhiệm vụ cho agent, bạn chỉ cần nêu rõ mục tiêu nghiệp vụ, ví dụ: "Thêm trường màu nhãn tài sản vào thiết bị, hiển thị trường đó trên danh sách và trang chi tiết." Agent sẽ dựa theo các hướng dẫn này để tìm đúng những phần cần thay đổi.

**Cấu trúc mã nguồn**

Mã nguồn riêng của NocoITAM nằm chủ yếu ở các thư mục sau:

```text
client/
  routes.ts                    Định tuyến và menu của tất cả các trang
  pages/itam/                  Các trang: Workbench, To decide, danh sách và trang chi tiết của từng loại bản ghi, báo cáo, Agents, hướng dẫn nghiệp vụ, cài đặt
  components/itam/             Các thành phần của NocoITAM: tiêu đề trang, bảng dữ liệu, trang chi tiết, biểu mẫu, thẻ AI, v.v.
  components/ui/               Các thành phần cơ sở của shadcn/ui, chỉ thêm thông qua CLI
  lib/itam/                    Gọi API, siêu dữ liệu trường, định dạng dữ liệu, v.v.
  layouts/agent-chat.tsx       Khung hội thoại Asset Steward và nút mở trên thanh tiêu đề
  locales/                     Văn bản giao diện, mỗi ngôn ngữ trong 12 ngôn ngữ có một tệp riêng
server/
  providers/itam/              Phần lõi nghiệp vụ: dịch vụ cài đặt, đánh mã, lịch sử, dữ liệu danh mục, thiết bị, mua sắm, đồng bộ MDM, AI nền, v.v.
  providers/itam/collections.ts  Định nghĩa các bảng dưới góc nhìn phân quyền: thao tác, trường dữ liệu và các trường chi phí
  providers/itam-agents/       Cách NocoITAM tích hợp với plugin Agents: công cụ, quy tắc và kỹ năng của Asset Steward, các agent chạy nền
  routes/itam/                 Các API /api/itam/*; tệp http.ts chứa logic xác thực và xử lý lỗi dùng chung
  routes/itam/agent-commands.ts  Các lệnh itam mà agent gọi (/api/assistant/*)
  lifecycles/                  Định nghĩa chuyển đổi trạng thái của thiết bị, đơn mua hàng, sửa chữa, kiểm kê và thanh lý
approvals/                     Luồng phê duyệt đơn mua hàng và thanh lý
ai/skills/                     Tệp SKILL.md của bảy kỹ năng phương pháp tích hợp sẵn
database/main/migrations/      Các tệp migration cơ sở dữ liệu
database/main/seeds/           Dữ liệu khởi tạo: cài đặt, danh mục, mẫu thiết bị, sản phẩm phần mềm, địa điểm, phòng ban, bộ thiết bị nhận việc và hai vai trò
tests/                         Kiểm thử logic, kiểm thử thành phần và kiểm thử trình duyệt
```

Các thư mục này tuân theo cấu trúc chuẩn của ứng dụng NocoBase 3; xem [Cấu trúc dự án](../../core/developing-apps/project-structure.md). Để nắm cách xây dựng trang, API, phân quyền và kiểm thử nói chung, xem [Tổng quan phát triển ứng dụng](../../core/developing-apps/overview.md).

**Các lệnh phổ biến**

| Lệnh | Tác dụng |
| --- | --- |
| `pnpm dev` | Khởi chạy máy chủ và máy khách với hot reload; tự động chạy các migration đang chờ khi khởi động |
| `pnpm build` | Build ứng dụng ra thư mục `dist/` |
| `pnpm start` | Chạy bản đã build |
| `pnpm test` | Chạy các bài kiểm thử trong `tests/` |
| `pnpm typecheck` | Kiểm tra kiểu dữ liệu cho cả phía máy khách và máy chủ |
| `pnpm lint` | Kiểm tra quy chuẩn mã nguồn (lint) |
| `pnpm nocobase db apply` | Chạy các migration và seed đang chờ mà không cần khởi động lại |
| `pnpm --silent data:reset --demo` | Dùng cho phát triển cục bộ: xóa dữ liệu NocoITAM, chạy lại seed và tạo lại dữ liệu mẫu (không tạo tài khoản mẫu) |
| `pnpm nocobase --help` | Liệt kê tất cả các lệnh khác |

Với các thay đổi hằng ngày, bạn chỉ cần chạy kiểm thử cho các tệp bị ảnh hưởng, ví dụ `pnpm exec vitest run tests/logic/devices.test.ts`. Lệnh `pnpm check` chạy toàn bộ bước kiểm tra và build, phù hợp trước khi phát hành.

**Chạy kiểm thử trên PostgreSQL hoặc MySQL**

Mặc định các bài kiểm thử chạy trên SQLite. Để chạy kiểm thử cơ sở dữ liệu trên máy chủ PostgreSQL hoặc MySQL, hãy thiết lập biến môi trường `NOCOBASE_TEST_DB_DIALECT`:

| Giá trị | Đọc thông tin kết nối từ | Mỗi bài kiểm thử chạy trong |
| --- | --- | --- |
| `postgres` | `PGHOST`, `PGPORT`, `PGUSER`, `PGPASSWORD`, `PGDATABASE` | Schema riêng của nó |
| `mysql` | `MYSQL_HOST`, `MYSQL_PORT`, `MYSQL_ADMIN_USER`, `MYSQL_ADMIN_PASSWORD` | Cơ sở dữ liệu riêng của nó |

Ví dụ: `NOCOBASE_TEST_DB_DIALECT=postgres pnpm exec vitest run tests/logic/approver-range.test.ts`.

**Tài liệu API và API key**

Mọi API của NocoITAM đều được khai báo trong tài liệu API:

- Tài liệu OpenAPI: `<app URL>/api/swagger`
- Trang Swagger tương tác: `<app URL>/api/swagger/docs`, thường là `http://127.0.0.1:13000/main/api/swagger/docs` khi phát triển cục bộ

Các yêu cầu có thể dùng phiên đã đăng nhập hoặc truyền header `x-api-key`. Mỗi người tự quản lý khóa của mình trong **System settings › API keys**, và một API key sẽ gọi API với danh tính cùng quyền hạn của người tạo ra nó.

Các API của NocoITAM nằm dưới đường dẫn `/api/itam/`, ví dụ `/api/itam/devices`. Khi thành công, API trả về `{ data }`; khi thất bại, API trả về cấu trúc lỗi tiêu chuẩn.
