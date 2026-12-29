---
title: CLI
metaDescription: "Cài đặt và đăng ký plugin phê duyệt thủ công, ranh giới CLI ứng dụng, lệnh kỹ thuật cục bộ pnpm nocobase approvals, đồng bộ phiên bản, cấu hình config.yml và mã lỗi phát triển."
---

Tài liệu tham chiếu về cài đặt và đăng ký thủ công plugin phê duyệt, ranh giới thao tác trên CLI ứng dụng, bộ lệnh kỹ thuật cục bộ `pnpm nocobase approvals`, cấu hình mức thấp trong `config.yml` và mã lỗi phát triển.

## Cài đặt và đăng ký thủ công

Thông thường, bạn chỉ cần yêu cầu Coding Agent bật plugin giúp mình. Để đăng ký bản Community thủ công từ thư mục gốc ứng dụng:

```bash
pnpm nocobase plugin register approvals
```

Lệnh này đăng ký plugin trong `server/plugins.ts`, `client/plugins.ts` và `cli/plugins.ts` (đăng ký CLI gắn vào `pnpm build` để bản dựng đóng gói kèm các định nghĩa phê duyệt), tạo và đăng ký `server/config/approvals.ts` (dùng `defineApprovalsConfig()`), và đồng bộ skill phê duyệt.

Với các tính năng Pro (trình thiết kế, agent trực tuyến, trang biểu mẫu tùy chỉnh, ghi ngược cơ sở dữ liệu bên ngoài), trước tiên hãy cấu hình quyền truy cập registry thương mại (xem [Nâng cấp phiên bản](../../../manual/operations/upgrade.md)), cài thêm các gói phụ thuộc cho trình soạn thảo mã trong trình thiết kế, rồi đăng ký đồng thời cả hai plugin với Community đứng trước (chuyển cấu hình sang `defineApprovalsProConfig()`):

```bash
pnpm add @codemirror/commands @codemirror/lang-javascript @codemirror/lang-json @codemirror/language @codemirror/merge @codemirror/search @codemirror/state @codemirror/view @lezer/highlight
pnpm nocobase plugin register approvals approvals-pro
```

Khởi động lại ứng dụng sau khi đăng ký. Để xem danh sách đầy đủ các service token công khai của phê duyệt, xem [Service tokens](../../reference/service-tokens.md#agent-phê-duyệt-và-kho-tri-thức).

> [!NOTE]
> `@nocobase/app-plugin-approvals` không dùng chung bảng, route hay định danh toàn cục nào với các plugin đã lỗi thời `@nocobase/app-plugin-approval` hoặc `@nocobase/app-plugin-task-center`, đồng thời không đọc hay di trú dữ liệu từ chúng.

## Ranh giới thao tác trên CLI ứng dụng

Quản trị viên vận hành hoặc agent cục bộ được ủy quyền đã đăng nhập vào [CLI ứng dụng](../cli/app-cli.md) có thể truy vấn và quản lý phê duyệt trên ứng dụng đang chạy qua `nocobase-app approvals` (chạy `nocobase-app approvals --help` để xem các lệnh khả dụng với tài khoản của bạn):

- **Cưỡng chế quyền theo vai trò**: mọi lệnh chạy dưới tài khoản đang đăng nhập với cùng phạm vi quyền như trên giao diện quản trị.
- **Thao tác rủi ro cao chỉ dành cho con người**: nhập quy trình phê duyệt, kích hoạt phiên bản, bật hoặc tắt quy trình, xóa quy trình hoặc phiên bản, xem hoặc xử lý yêu cầu của người khác, thử đồng bộ ngoài lại và thực hiện bàn giao tác vụ đều từ chối lời gọi từ agent. Agent được ủy quyền chỉ có thể tra cứu người dùng (`people list`), kiểm tra trạng thái phiên bản hoặc xem trước bàn giao (`preview-handover`).
- **Tình huống vận hành tiêu biểu**: gán người xử lý cho phiên bản ứng viên trên môi trường đích bản Community (xem [Người xử lý trên nhiều môi trường](../../../manual/foundation/approvals/config.md#kiểm-soát-phiên-bản)), tra cứu `retryId` khi đồng bộ ngoài thất bại, hoặc kiểm tra danh sách phiên bản và lịch sử bàn giao từ dòng lệnh.

## Lệnh kỹ thuật cục bộ và kiểm chứng bản dựng

Chạy `pnpm nocobase approvals <command>` tại thư mục gốc kho mã nguồn ứng dụng để thao tác trên các thư mục phê duyệt cục bộ và cơ sở dữ liệu ứng dụng cục bộ mà không cần đăng nhập hay kiểm tra quyền phê duyệt (thêm `--json` để xuất kết quả có cấu trúc: `result` khi thành công, `error.code` và `error.details` khi lỗi; gói triển khai sau khi build chỉ bao gồm lệnh `check`). Các lệnh bản Pro yêu cầu đã đăng ký cả hai plugin phê duyệt trong `cli/plugins.ts`.

| Lệnh | Phiên bản | Nơi chạy | Mục đích |
| --- | --- | --- | --- |
| `check [dir]` | Community | Thư mục mã nguồn, gói triển khai | Kiểm tra một hoặc tất cả thư mục phê duyệt mà không nhập (`--offline` chỉ kiểm tra tệp; `--version <no>` đối chiếu với nhân sự đã lưu của phiên bản). Thoát mã 1 khi có lỗi |
| `test [dir]` | Community | Thư mục mã nguồn | Chạy các ca trong `tests/` trên cơ sở dữ liệu SQLite tạm (`--only <id>`, `--tag <tag>`). Thoát mã 1 khi có ca thất bại |
| `build` | Community | Thư mục mã nguồn | Kiểm tra toàn bộ quy trình phê duyệt, sao chép sang `dist/approvals/` và sinh `manifest.json` (tự động chạy trong `pnpm build`) |
| `verify <dir>` | Community | Thư mục mã nguồn | Xác minh gói triển khai đã giải nén khớp với mã nguồn hiện tại và `manifest.json` |
| `simulate <key> <no> --file <json>` | Pro | Thư mục mã nguồn | Mô phỏng đường đi, người xử lý và sự kiện mà không tạo yêu cầu |
| `diff <key> <no>` | Pro | Thư mục mã nguồn | So sánh với phiên bản cha, phiên bản khác (`--against <no>`) hoặc thư mục cục bộ (`--dir <path>`) |
| `pull` / `status` / `push` | Pro | Thư mục mã nguồn | Đồng bộ tệp cục bộ với các phiên bản trong cơ sở dữ liệu cục bộ |

Trong CI hoặc trước khi phát hành thủ công, chạy từ thư mục gốc ứng dụng:

```bash
pnpm nocobase approvals check approvals/expense-claim --offline
pnpm nocobase approvals check approvals/expense-claim
pnpm nocobase approvals test approvals/expense-claim
pnpm build
```

Bạn có thể chạy `sh .agents/skills/nocobase-app-plugin-approvals/scripts/verify-build.sh` trên một bản checkout sạch để xác minh bản dựng đã giải nén khớp với mã nguồn.

## Đồng bộ tệp cục bộ với một phiên bản

<span class="edition-badge professional" title="Có sẵn trên phiên bản Professional và Enterprise">Professional+</span>

Các lệnh này chỉ thao tác trên tệp kho mã nguồn cục bộ và cơ sở dữ liệu phát triển cục bộ (không bao giờ chạy với production) và không bao giờ ghi tệp nhân sự:

| Lệnh | Mục đích |
| --- | --- |
| `pnpm nocobase approvals pull <key> --version <no>` | Kéo một phiên bản vào `approvals/<key>/` và gắn kết với nó (`--current` chọn phiên bản hiện hành, `--dir <path>` chỉ định thư mục) |
| `pnpm nocobase approvals pull <key> --version <no> --bind` | Gắn kết mà không ghi đè các tệp cục bộ hiện có |
| `pnpm nocobase approvals status <key>` | So sánh thay đổi cục bộ với phiên bản đang gắn kết |
| `pnpm nocobase approvals push <key>` | Ghi tệp cục bộ ngược lên phiên bản đang gắn kết và giữ nguyên nhân sự môi trường; thêm `--as version` để bàn giao thành phiên bản ứng viên mới |

Nếu cả hai phía đều thay đổi, hãy sao lưu bản sửa cục bộ, kéo phiên bản đích vào một thư mục tạm để gộp, sau đó gắn kết lại bằng `pull --version <no> --bind`.

## Cấu hình và biến môi trường

Các thiết lập vận hành mức thấp nằm dưới mục `approvals` trong `config.yml` và có hiệu lực sau khi khởi động lại ứng dụng. Biến môi trường ghi đè `config.yml`; **một biến `APPROVALS_*` được đặt nhưng để rỗng sẽ ngăn ứng dụng khởi động**. Các tùy chọn ghi chú Pro bên dưới có hiệu lực khi đã đăng ký `@nocobase/app-plugin-approvals-pro`; hãy bỏ qua chúng nếu không bật Pro.

| Thiết lập | Phiên bản | Giá trị | Mặc định | Biến môi trường | Mô tả |
| --- | --- | --- | --- | --- | --- |
| `dir` | Community | Đường dẫn | `approvals/` (`dist/approvals/` khi triển khai) | `APPROVALS_DIR` | Đường dẫn thư mục phê duyệt, tính tương đối từ thư mục gốc ứng dụng |
| `agentMaxSteps` | Pro | Số nguyên dương | — | `APPROVALS_AGENT_MAX_STEPS` | Số bước tối đa của model cho mỗi lượt chạy của agent trực tuyến |
| `ui.packages` | Pro | Danh sách tên gói npm | `[]` | `APPROVALS_UI_PACKAGES` (phân cách bằng dấu phẩy) | Các gói bên thứ ba bổ sung được phép dùng trong trang biểu mẫu tùy chỉnh (phải được cài trong `dependencies` của ứng dụng) |

## Mã lỗi phát triển và biên dịch

Các mã dưới đây phát sinh khi viết gói phê duyệt, kiểm tra kiểu hook hoặc biên dịch trang biểu mẫu tùy chỉnh:

| Mã lỗi | Ý nghĩa và cách xử lý |
| --- | --- |
| `LOCALE_KEY_MISSING` | Thiếu khóa bản dịch được tham chiếu trong ngôn ngữ mặc định; bổ sung trước khi nhập |
| `DRAFT_HAS_ERRORS` / `DRAFT_CHANGED` | Phiên bản đang có lỗi kiểm tra nên chưa thể mô phỏng hoặc kích hoạt, hoặc `revision` đã cũ cần tải lại |
| `HOOKS_SHAPE`, `HOOKS_METADATA_REQUIRED`, `HOOKS_DUPLICATE_ID`, `HOOKS_WHEN_INVALID` | Sai đường dẫn hook, export, siêu dữ liệu (`id`/`title`/`description`/`kind`) hoặc bộ lọc `when` |
| `HOOKS_TYPE`, `HOOKS_UNKNOWN_FUNCTION`, `HOOKS_FUNCTION_NOT_READONLY`, `HOOKS_DATA_NOT_ALLOWED` | Lỗi kiểu dữ liệu trong hook, hàm chưa đăng ký trong `register()`, gọi hàm ghi trong hook chặn trước hoặc truy cập bảng phê duyệt không được phép |
| `UI_COMPILE`, `UI_IMPORT` | Lỗi biên dịch trang biểu mẫu tùy chỉnh hoặc import gói npm ngoài danh sách cho phép |
| `INVALID_PACKAGE` | Tệp gói ZIP phê duyệt tải lên có cấu trúc hoặc định dạng không hợp lệ |
