---
title: "Tổng quan phát triển"
description: "Cấu trúc mã nguồn của NocoCRM, cách phát triển ứng dụng, các lệnh phổ biến, tài liệu API và những năng lực kế thừa từ nền móng NocoBase 3."
---

NocoCRM là một ứng dụng NocoBase 3 hoàn chỉnh: được tạo từ mẫu ứng dụng NocoBase và xây dựng mô hình dữ liệu, dịch vụ, API cùng giao diện riêng trên nền móng đó. Toàn bộ mã nguồn nằm trong [kho lưu trữ GitHub](https://github.com/nocobase/NocoCRM), và bạn có thể chỉnh sửa trực tiếp để thêm trường, trang, báo cáo hoặc năng lực agent phục vụ nghiệp vụ của riêng mình.

Phần này dành cho lập trình viên. Để tải mã nguồn và khởi chạy trên máy cục bộ, xem [Bắt đầu](get-started.md#run-from-the-source-code).

## Các năng lực nền móng NocoCRM sử dụng

Các năng lực dùng chung như phân quyền, agent, email, thông báo và tác vụ định kỳ đều đến từ NocoBase 3; NocoCRM không xây dựng lại chúng. Trước khi chỉnh sửa bất kỳ phần nào trong số này, hãy đọc tài liệu của plugin đứng sau nó.

| Từ NocoBase 3 | Mục đích sử dụng trong NocoCRM |
| --- | --- |
| Máy chủ ứng dụng, tầng cơ sở dữ liệu và dòng lệnh | Máy chủ, migration và dữ liệu seed, cấu hình, build và triển khai |
| Mẫu ứng dụng và thư viện thành phần giao diện | Bố cục, định tuyến, giao diện, trang đăng nhập và các thành phần dùng trên mọi trang |
| Xác thực, người dùng và API key | Đăng nhập, tài khoản người dùng và API key cá nhân |
| Phân quyền (bộ quyền, quy tắc truy cập bản ghi) | Ba vai trò, phạm vi xem và chỉnh sửa của từng người trên mỗi bản ghi, quyền truy cập trang và trang thiết lập vai trò |
| Plugin Agents | Các agent, cuộc hội thoại, kỹ năng, dịch vụ model, mức sử dụng và các lệnh CRM cung cấp cho agent |
| Các plugin thông báo | Hộp thư đến, các kênh thông báo khác và nhật ký gửi |
| Plugin Approvals | Gửi và rút lại phê duyệt cơ hội, các tác vụ phê duyệt cùng thông báo liên quan, và trang Approvals trong System settings |
| Tác vụ định kỳ | Lượt kiểm tra hằng ngày, chuẩn bị tác vụ và kiểm tra tín hiệu công ty |
| Plugin Mail | Hộp thư của từng thành viên: đồng bộ, đọc, soạn và gửi email |
| Plugin File và i18n | Tệp đính kèm cùng bản xem trước, và 12 ngôn ngữ giao diện |
| Database Explorer | Duyệt chỉ đọc các bảng dữ liệu của ứng dụng |

## Phát triển cùng coding agent

Chúng tôi khuyến nghị giao việc chỉnh sửa mã nguồn cho một coding agent như Claude Code hoặc Codex. Tệp `AGENTS.md` ở thư mục gốc của kho mã nguồn là tài liệu hướng dẫn phát triển viết riêng cho agent: nơi đặt mã nguồn, cách viết migration, quy tắc cho API và phân quyền, cùng những mục cần kiểm tra sau khi thay đổi. Thư mục `.agents/rules/crm-*.md` ghi lại các quy ước riêng của CRM theo từng chủ đề như trang bản ghi, phê duyệt, agent và phân quyền; lệnh `pnpm install` cũng đồng bộ các kỹ năng phát triển NocoBase 3 vào `.agents/skills/`.

Khi giao nhiệm vụ cho agent, bạn chỉ cần nêu rõ mục tiêu nghiệp vụ, ví dụ: "Thêm trường số hợp đồng vào cơ hội, hiển thị trường đó trong danh sách và trên trang chi tiết." Agent sẽ dựa theo các hướng dẫn này để tìm đúng những nơi cần sửa.

## Cấu trúc mã nguồn

Mã nguồn riêng của CRM nằm chủ yếu ở các thư mục sau:

```text
client/
  routes.ts                 Định tuyến và menu của tất cả các trang nghiệp vụ
  pages/                    Các trang: không gian làm việc, danh sách và trang chi tiết của từng loại bản ghi, To decide, báo cáo, Agents, WhatsApp, cài đặt
  components/crm/           Các thành phần CRM: biểu mẫu bản ghi, dòng thời gian, thẻ AI, nhập và xuất dữ liệu, biểu đồ báo cáo, v.v.
  components/ui/            Các thành phần cơ sở của shadcn/ui, chỉ thêm thông qua CLI
  locales/crm/              Chuỗi giao diện của CRM: index.ts chứa tiếng Anh và tiếng Trung, mỗi ngôn ngữ trong 10 ngôn ngữ còn lại có tệp riêng
server/
  providers/crm/            Phần lõi nghiệp vụ của CRM: CrmService, định nghĩa trường, phân quyền, chuyển đổi, hợp nhất, AI nền, báo cáo, thông báo
  providers/crm-agents/     Cách CRM tích hợp vào plugin Agents: Sales Expert, các agent chạy nền, kỹ năng, quy tắc hội thoại
  routes/                   Các HTTP API
  config/                   Cấu hình plugin
  locales/crm-ai/texts/     Nội dung do AI tạo ra, mỗi ngôn ngữ trong 12 ngôn ngữ có một tệp riêng
approvals/deal/             Luồng phê duyệt cơ hội
ai/skills/                  Tệp SKILL.md của sáu kỹ năng phương pháp tích hợp sẵn
database/main/migrations/   Các tệp migration cơ sở dữ liệu
database/main/seeds/        Dữ liệu khởi tạo: hai bộ quyền bán hàng
tests/                      Kiểm thử logic, kiểm thử thành phần và kiểm thử trình duyệt
```

Hai tệp quan trọng nhất:

- `server/providers/crm/schema.ts`: định nghĩa trường của sáu đối tượng nghiệp vụ. Cơ chế kiểm tra hợp lệ phía máy chủ, tài liệu API, biểu mẫu, cột danh sách, nhập/xuất dữ liệu và mô tả lệnh cho agent đều được sinh ra từ tệp này; xem [Mô hình dữ liệu](data-model.md).
- `server/providers/crm/service.ts`: `CrmService`. Mọi thao tác đọc và ghi bản ghi đều đi qua lớp này để xử lý quyền bản ghi, quy tắc trường dữ liệu và các trường do hệ thống tự duy trì.

Các thư mục trên tuân theo cấu trúc chuẩn của ứng dụng NocoBase 3; xem [Cấu trúc dự án](../../core/developing-apps/project-structure.md). Để nắm cách xây dựng trang, API, phân quyền và kiểm thử nói chung, xem [Tổng quan phát triển ứng dụng](../../core/developing-apps/overview.md).

## Các lệnh phổ biến

| Lệnh | Tác dụng |
| --- | --- |
| `pnpm dev` | Khởi chạy máy chủ và client với hot reload; tự động chạy các migration đang chờ khi khởi động |
| `pnpm build` | Build ứng dụng ra thư mục `dist/` |
| `pnpm start` | Chạy bản đã build |
| `pnpm test` | Chạy các bài kiểm thử trong `tests/` |
| `pnpm typecheck` | Kiểm tra kiểu dữ liệu cho cả client và server |
| `pnpm lint` | Kiểm tra quy chuẩn mã nguồn (lint) |
| `pnpm nocobase db apply` | Chạy các migration và seed đang chờ mà không cần khởi động lại |
| `pnpm nocobase --help` | Liệt kê tất cả các lệnh khác |

Với các thay đổi hằng ngày, bạn chỉ cần kiểm tra những tệp bị ảnh hưởng, ví dụ `pnpm exec vitest run tests/logic/crm/records.test.ts`. Lệnh `pnpm check` chạy toàn bộ các bước kiểm tra cùng lệnh build, phù hợp trước khi phát hành.

## Chạy kiểm thử trên PostgreSQL hoặc MySQL

Bộ kiểm thử chạy mặc định trên SQLite, và CI của kho mã nguồn cũng chạy chúng trên PostgreSQL 16. Để chạy các bài kiểm thử cơ sở dữ liệu trên máy chủ PostgreSQL hoặc MySQL, hãy đặt biến `NOCOBASE_TEST_DB_DIALECT`:

| Giá trị | Thông tin kết nối đọc từ | Mỗi bài kiểm thử chạy trong |
| --- | --- | --- |
| `postgres` | `PGHOST`, `PGPORT`, `PGUSER`, `PGPASSWORD`, `PGDATABASE` | Một schema riêng |
| `mysql` | `MYSQL_HOST`, `MYSQL_PORT`, `MYSQL_ADMIN_USER`, `MYSQL_ADMIN_PASSWORD` | Một cơ sở dữ liệu riêng |

Ví dụ: `NOCOBASE_TEST_DB_DIALECT=postgres pnpm exec vitest run tests/logic/crm/records.test.ts`.

## Tài liệu API và API key

Mọi API của CRM đều được khai báo trong tài liệu API và được bộ kiểm thử xác minh:

- Tài liệu OpenAPI: `<app URL>/api/swagger`
- Trang Swagger tương tác: `<app URL>/api/swagger/docs`, thường là `http://127.0.0.1:13000/main/api/swagger/docs` khi phát triển cục bộ

Các yêu cầu có thể dùng phiên đã đăng nhập hoặc gửi kèm header `x-api-key`. Quản trị viên quản lý key tại **System settings › API keys**, và mỗi thành viên cũng có thể tự tạo key trong cài đặt cá nhân. Mỗi API key gọi API với danh tính và quyền hạn của người đã tạo ra nó.

Các API của CRM nằm trực tiếp dưới `/api`, ví dụ `/api/leads` và `/api/opportunities`. Khi thành công, API trả về `{ data }`, và các endpoint danh sách trả về thêm `meta`; khi thất bại, API trả về cấu trúc lỗi tiêu chuẩn.
