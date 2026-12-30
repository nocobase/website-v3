---
title: Phát triển
description: Cách tổ chức mã nguồn NocoReach, mô hình dữ liệu, các lệnh thường dùng, những phần thường được tùy chỉnh và tài liệu API.
---

NocoReach là một ứng dụng NocoBase 3 hoàn chỉnh, có bảng, dịch vụ, API và trang riêng trên nền mẫu ứng dụng. Toàn bộ mã nguồn có trong [kho mã GitHub](https://github.com/nocobase/NocoReach), và bạn có thể thêm nguồn dữ liệu, trang, quy tắc và báo cáo.

Chúng tôi khuyến nghị giao việc thay đổi code cho coding agent như Claude Code hoặc Codex. `AGENTS.md` ở thư mục gốc của kho mã nêu các quy ước phát triển, và `pnpm install` cũng đồng bộ các kỹ năng phát triển NocoBase 3 vào `.agents/skills/`. Để lấy code và chạy trên máy cục bộ, hãy xem [Bắt đầu](get-started.md#run-from-the-source-code).

## Cấu trúc mã nguồn

Code riêng của NocoReach chủ yếu nằm ở những nơi sau:

```text
client/
  nocoreach-routes.ts          Route và menu của các trang nghiệp vụ
  pages/                       Trang nghiệp vụ: nhận định, cơ hội, tác vụ, trang dữ liệu và cài đặt
server/
  nocoreach/                   Phần nghiệp vụ cốt lõi: nguồn dữ liệu, phân tích hằng ngày, từ khóa, thực hiện tác vụ và xuất bản
  nocoreach/demo-data/         Dữ liệu mẫu
  providers/                   Kết nối các dịch vụ nghiệp vụ với NocoBase
  routes/                      API HTTP
  access/                      Vai trò, quyền, lời mời và khóa API
shared/                        Code dùng chung giữa client và server
  playbook-catalog.ts          Quy trình thực hiện có sẵn
  analysis-rule-categories.ts  Danh mục quy tắc phân tích
  event-taxonomy.ts            Cách phân nhóm sự kiện GA4 theo cấp
  i18n/                        Bản dịch giao diện và văn bản AI
database/main/migrations/      Migration cơ sở dữ liệu
collectors/                    Bộ thu thập cho Bilibili và Xiaohongshu
tests/                         Kiểm thử
```

Các thư mục khác theo cấu trúc chung của ứng dụng NocoBase 3; xem [Cấu trúc dự án](../../develop/app/start/project-structure.md).

## Mô hình dữ liệu

Các bảng nghiệp vụ bắt đầu bằng `nr` trong code và `nr_` trong cơ sở dữ liệu. Những bảng chính:

| Bảng | Nội dung |
| --- | --- |
| `nrTasks` | Tác vụ |
| `nrSnapshots` | Dữ liệu đồng bộ từ từng nguồn dữ liệu và kết quả phân tích |
| `nrSyncJobs`, `nrSyncPartitions` | Công việc đồng bộ và tiến độ |
| `nrKeywordRuns`, `nrKeywordCandidates` | Nghiên cứu từ khóa và kết quả |
| `nrPageDays` | Dữ liệu lưu lượng và tìm kiếm của từng trang theo ngày |
| `nrProjectMembers`, `nrMemberInvitations` | Thành viên dự án và lời mời |
| `nrVariables` | Cài đặt và thông tin xác thực đã mã hóa |

Để thay đổi bảng, hãy thêm migration và giữ nguyên những migration đã phát hành; xem [Migration cơ sở dữ liệu](../../develop/app/database/migrations.md). Dữ liệu trong các bảng này có cấu trúc và cơ chế kiểm tra riêng, vì vậy hãy ghi qua dịch vụ hoặc API thay vì ghi trực tiếp vào cơ sở dữ liệu.

## Các lệnh thường dùng

| Lệnh | Chức năng |
| --- | --- |
| `pnpm dev` | Khởi chạy server và client với hot reload; các migration đang chờ được chạy khi khởi động |
| `pnpm build` | Build vào `dist/` |
| `pnpm start` | Chạy bản build |
| `pnpm test` | Chạy các kiểm thử trong `tests/` |
| `pnpm typecheck` | Kiểm tra kiểu của client và server |
| `pnpm lint` | Kiểm tra code bằng linter |
| `pnpm check` | Chạy mọi bước kiểm tra, kiểm thử và build; phù hợp trước khi phát hành |
| `pnpm nocobase db apply` | Chạy các migration và seed đang chờ mà không khởi chạy ứng dụng |

Với thay đổi hằng ngày, chỉ cần chạy các kiểm thử liên quan, ví dụ `pnpm exec vitest related --run server/nocoreach/signals.ts`.

## Tùy chỉnh thường gặp

Nhiều điều chỉnh không cần code: [quy tắc phân tích](daily-analysis.md), [quy trình thực hiện](playbooks.md), [kỹ năng](skills.md), [kiến thức dự án](project-knowledge.md), [vai trò](members-and-keys.md#custom-roles) và [đích xuất bản](publishing-targets.md) đều thay đổi được trên giao diện.

Khi cần thay đổi code, hãy bắt đầu từ đây:

| Để | Bắt đầu từ |
| --- | --- |
| Thêm trang | Tạo trang trong `client/pages/` và khai báo route cùng menu trong `client/nocoreach-routes.ts`; xem [Trang và menu](../../develop/app/client/pages-and-menus.md) |
| Thêm nguồn dữ liệu | Làm theo một tệp `*-source.ts` có sẵn trong `server/nocoreach/`, chẳng hạn `hackernews-source.ts` |
| Thêm quy tắc phân tích có sẵn | Code tín hiệu trong `server/nocoreach/` và `shared/analysis-rule-categories.ts` |
| Thay đổi quy trình thực hiện có sẵn | `shared/playbook-catalog.ts` |
| Thay đổi cách phân nhóm sự kiện theo cấp | `shared/event-taxonomy.ts` |
| Thêm API | `server/routes/`, tự kiểm tra trạng thái đăng nhập và quyền; xem [Route](../../develop/app/server/routes.md) và [Phân quyền](../../develop/app/server/authorization.md) |
| Thay đổi văn bản giao diện | `shared/i18n/`; xem [Quốc tế hóa](../../develop/app/client/i18n.md) |

Về các quy ước khác, hãy xem [`docs/DEVELOPMENT.md`](https://github.com/nocobase/NocoReach/blob/main/docs/DEVELOPMENT.md) trong kho mã.

## Tài liệu API

Sau khi đăng nhập, bạn có thể đọc tài liệu API ngay trong ứng dụng:

- Tài liệu OpenAPI: `<URL ứng dụng>/api/swagger`
- Trang Swagger tương tác: `<URL ứng dụng>/api/swagger/docs`, thường là `http://127.0.0.1:13000/main/api/swagger/docs` khi phát triển trên máy cục bộ

API nghiệp vụ nằm ở `/api/nocoreach/<resource>/<action>`. Yêu cầu dùng phiên đã đăng nhập hoặc gửi kèm header `x-api-key`; xem [Khóa cá nhân và khóa tổ chức](members-and-keys.md#personal-and-organization-keys).
