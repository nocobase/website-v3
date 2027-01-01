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

Với các tính năng Pro (trình thiết kế, agent trực tuyến, trang biểu mẫu tùy chỉnh, ghi ngược cơ sở dữ liệu bên ngoài), trước tiên hãy cấu hình quyền truy cập registry thương mại (xem [Nâng cấp phiên bản](../../../manual/operations/upgrade.md)), sau đó đăng ký đồng thời cả hai plugin với Community đứng trước (chuyển cấu hình sang `defineApprovalsProConfig()`; trình thiết kế không còn yêu cầu `@codemirror/*` hay `@lezer/highlight`, nên các ứng dụng từng cài chúng chỉ cho trình thiết kế có thể gỡ bỏ):

```bash
pnpm nocobase plugin register approvals approvals-pro
```

Khởi động lại ứng dụng sau khi đăng ký. `@nocobase/app-plugin-agents` và `@nocobase/app-plugin-template-print` là các peer dependency tùy chọn của Pro: nếu bỏ qua một trong hai gói, các phần còn lại của Pro (trình thiết kế, phê duyệt song song, luồng con, ủy quyền, thêm người ký và in biểu mẫu chuẩn) vẫn hoạt động bình thường trong khi ẩn các điểm vào Agent hoặc tắt mẫu in Word. Để xem danh sách đầy đủ các service token công khai của phê duyệt, xem [Service tokens](../../reference/service-tokens.md#agent-phê-duyệt-và-kho-tri-thức).

> [!NOTE]
> `@nocobase/app-plugin-approvals` không dùng chung bảng, route hay định danh toàn cục nào với các plugin đã lỗi thời `@nocobase/app-plugin-approval` hoặc `@nocobase/app-plugin-task-center`, đồng thời không đọc hay di trú dữ liệu từ chúng.

## Ranh giới thao tác trên CLI ứng dụng

Quản trị viên vận hành hoặc agent cục bộ được ủy quyền đã đăng nhập vào [CLI ứng dụng](../cli/app-cli.md) có thể truy vấn và quản lý phê duyệt trên ứng dụng đang chạy qua `nocobase-app approvals` (chạy `nocobase-app approvals --help` để xem các lệnh khả dụng với tài khoản của bạn):

- **Kiểm tra theo quyền của bạn**: mọi lệnh chạy dưới tài khoản đang đăng nhập, với cùng quyền như trên giao diện quản trị. Agent cũng được kiểm tra như vậy: chẳng hạn, khi có `documents/view`, agent xem được yêu cầu do người khác gửi.
- **Lệnh cần xác nhận**: các lệnh có dấu ✓ ở cột "Xác nhận" sẽ hỏi trước khi chạy trên máy của bạn, và cần `--yes` khi chạy không tương tác. Agent trực tuyến không chạy được các lệnh này: agent nhận lỗi `CONFIRMATION_REQUIRED` kể cả khi có `--yes`, và con người phải hoàn tất thao tác.
- **Tình huống vận hành tiêu biểu**: sao chép một phiên bản đã sử dụng và gán người xử lý trên môi trường đích bản Community (`versions copy` + `versions env set`), kiểm tra tác vụ chờ xử lý của cá nhân (`tasks list --box pending`), tra cứu `retryId` khi đồng bộ ngoài thất bại, và quản lý luồng con bản Pro bằng `approvals subflows options / issues / source / sources / retry / reassign / continue`.

### Lệnh từ xa

Truy cập CLI mặc định bị tắt; quản trị viên cần [bật](../../../manual/foundation/cli-and-mcp.md) trước. Mọi lệnh dưới đây bắt đầu bằng `nocobase-app approvals` và chỉ ghi các tùy chọn bắt buộc. Chạy `nocobase-app approvals <lệnh> --help` để xem đầy đủ.

Cột quyền lược bỏ tiền tố `approvalFlows.`; khi các quyền cách nhau bằng `/`, chỉ cần một trong số đó. `versions copy` và các lệnh cần quyền quản lý, cấu hình, phát hành, xóa hoặc bàn giao còn cần quyền xem của cùng nhóm (`flows/view` hoặc `documents/view`).

| Lệnh | Phiên bản | Quyền | Xác nhận | Công dụng |
| --- | --- | --- | --- | --- |
| `list` | Community | `flows/view` | | Liệt kê quy trình phê duyệt |
| `get <key>` | Community | `flows/view` | | Xem tổng quan quy trình, gồm `settingsRevision` và phiên bản hiện tại |
| `functions list` | Community | `flows/view` | | Liệt kê các hàm đã đăng ký mà hook gọi được |
| `roles list` | Community | `flows/view` | | Liệt kê vai trò có thể chọn làm người đề xuất hoặc người xử lý |
| `people list` | Community | `flows/configure` / `documents/manage` / `documents/handover` | | Tra cứu người dùng và ID của họ |
| `deliveries list <key>` | Community | `flows/view` | | Xem lịch sử nhập và phân phối của quy trình |
| `settings update <key> --revision --enabled` | Community | `flows/publish` | ✓ | Mở hoặc đóng nhận yêu cầu |
| `delete <key>` | Community | `flows/delete` | ✓ | Xóa quy trình chưa có yêu cầu nào |
| `versions list <key>` | Community | `flows/view` | | Liệt kê phiên bản |
| `versions get <key> <no>` | Community | `flows/view` | | Xem người xử lý, mục còn thiếu và tệp của phiên bản |
| `versions copy <key> <no>` | Community | `flows/configure` / `flows/manage` | | Sao chép phiên bản kèm người xử lý thành phiên bản ứng viên mới |
| `versions env set <key> <no>` | Community | `flows/configure` | | Đặt người xử lý cho môi trường này |
| `versions enable <key> <no> --revision` | Community | `flows/publish` | ✓ | Sử dụng một phiên bản |
| `versions delete <key> <no>` | Community | `flows/delete` | ✓ | Xóa phiên bản chưa sử dụng |
| `tasks list` | Community | — | | Liệt kê việc chờ xử lý, đã xử lý và được CC của chính bạn |
| `documents list` | Community | `documents/view` | | Liệt kê mọi yêu cầu |
| `documents get <id>` | Community | `documents/view` | | Xem chi tiết yêu cầu |
| `documents events list <id>` | Community | `documents/view` | | Xem hoạt động của yêu cầu |
| `documents terminate <id> --request-id --reason` | Community | `documents/manage` | ✓ | Chấm dứt yêu cầu |
| `options` | Pro | `flows/view` | | Liệt kê nút, thao tác, vai trò và bảng có thể chọn khi thiết kế |
| `data options` | Pro | `flows/view` | | Liệt kê kết nối, bảng và trường mà hook truy cập được |
| `create` | Pro | `flows/manage` | | Tạo quy trình phê duyệt |
| `import` | Pro | `flows/manage` | ✓ | Nhập gói phê duyệt thành phiên bản ứng viên |
| `export <key> --version` | Pro | `flows/view` | | Xuất một phiên bản thành tệp ZIP |
| `versions create <key>` | Pro | `flows/manage` | | Tạo phiên bản ứng viên có thể chỉnh sửa |
| `versions editor <key> <no>` | Pro | `flows/view` | | Xem tệp, kết quả chẩn đoán và người sửa của phiên bản |
| `versions edit <key> <no>` | Pro | `flows/manage` | | Sửa nhiều tệp của phiên bản |
| `versions file get <key> <no> <path>` | Pro | `flows/view` | | Đọc một tệp |
| `versions file put <key> <no> <path>` | Pro | `flows/manage` | | Ghi một tệp |
| `versions file delete <key> <no> <path> --revision` | Pro | `flows/manage` | | Xóa một tệp |
| `check <key> <no>` | Pro | `flows/view` | | Kiểm tra một phiên bản |
| `diff <key> <no>` | Pro | `flows/view` | | So sánh hai phiên bản |
| `simulate <key> <no>` | Pro | `flows/view` | | Mô phỏng đường đi với một bộ giá trị |
| `test run <key>` | Pro | `flows/manage` | | Chạy các ca kiểm thử |
| `test get <runId>` | Pro | `flows/view` | | Xem kết quả kiểm thử |
| `test cancel <runId>` | Pro | `flows/manage` | | Hủy lượt kiểm thử |
| `preview-handover` | Pro | `documents/handover` | | Xem trước các tác vụ sẽ bàn giao |
| `handover` | Pro | `documents/handover` | ✓ | Thực hiện bàn giao tác vụ |
| `documents retry-external-sync <id> <effectId>` | Pro | `documents/manage` | ✓ | Thử lại đồng bộ ngoài bị lỗi |
| `subflows options` | Pro | `flows/view` | | Liệt kê quy trình dùng được làm luồng con và các trường |
| `subflows issues` | Pro | `documents/view` | | Liệt kê sự cố luồng con cần xử lý |
| `subflows source <id>` | Pro | `documents/view` | | Xem nguồn của yêu cầu luồng con |
| `subflows sources --document-ids` | Pro | `documents/view` | | Xem nguồn của nhiều yêu cầu luồng con đang chờ bạn gửi |
| `subflows retry <nodeRunId> --attempt` | Pro | `documents/manage` | ✓ | Thử lại bước luồng con bị lỗi |
| `subflows reassign <nodeRunId> --attempt --initiator-id` | Pro | `documents/manage` | ✓ | Đổi người đề xuất của luồng con |
| `subflows continue <nodeRunId> --attempt` | Pro | `documents/manage` | ✓ | Bỏ qua việc lưu kết quả và tiếp tục |

Lưu ý khi sử dụng:

- **`settings update`**: mở hoặc đóng nhận yêu cầu bằng `--enabled=true` hoặc `--enabled=false`. Truyền `settingsRevision` do `approvals get <key>` trả về vào `--revision`. Nếu thiết lập đã bị người khác thay đổi, bạn nhận được `SETTINGS_CHANGED`; hãy đọc lại rồi thử lại.
- **`versions enable`**: mặc định cũng mở nhận yêu cầu; truyền `--enable-flow=false` để giữ nguyên trạng thái hiện tại.
- **`test run`**: mặc định trả về ngay, các ca kiểm thử tiếp tục chạy nền. Truyền `--wait-ms <mili giây>` (tối đa 6000) để chờ kết quả; nếu vẫn chưa xong, dùng `test get <runId>`.
- **`diff`**: với `--summary-only`, mỗi tệp chỉ hiển thị đường dẫn và loại thay đổi, không kèm nội dung.
- **`versions get`**: `--names-only` chỉ liệt kê đường dẫn tệp; `--paths` chọn các tệp cần đọc.
- **`check`**: trả về `valid`, `errors` (số lỗi), `warnings` (số cảnh báo) và `problems` (chi tiết). Lệnh vẫn thành công khi phát hiện lỗi, vì vậy hãy kiểm tra `valid` trong script.
- **Tệp mã**: nhập hoặc sửa mã như hook và trang biểu mẫu tùy chỉnh còn cần `flows/code`; sửa phiên bản đang dùng còn cần `flows/publish`.
- **Phạm vi sử dụng**: `tasks list` cần đăng nhập cá nhân hoặc khóa API cá nhân; `export` tải tệp xuống nên agent trực tuyến không dùng được.

## Lệnh kỹ thuật cục bộ và kiểm chứng bản dựng

Chạy `pnpm nocobase approvals <command>` tại thư mục gốc kho mã nguồn ứng dụng để thao tác trên các thư mục phê duyệt cục bộ và cơ sở dữ liệu ứng dụng cục bộ mà không cần đăng nhập hay kiểm tra quyền phê duyệt (thêm `--json` để xuất kết quả có cấu trúc: `result` khi thành công, `error.code` và `error.details` khi lỗi; gói triển khai sau khi build chỉ bao gồm lệnh `check`). Các lệnh bản Pro yêu cầu đã đăng ký cả hai plugin phê duyệt trong `cli/plugins.ts`.

| Lệnh | Phiên bản | Nơi chạy | Mục đích |
| --- | --- | --- | --- |
| `check [dir]` | Community | Thư mục mã nguồn, gói triển khai | Kiểm tra một hoặc tất cả thư mục phê duyệt mà không nhập (`--offline` nạp các mở rộng đã đăng ký và điều kiện phòng ban; `--version <no>` đối chiếu với nhân sự đã lưu của phiên bản). Thoát mã 1 khi có lỗi |
| `list` / `versions list <key>` | Community | Thư mục mã nguồn | Liệt kê các quy trình phê duyệt và phiên bản trong cơ sở dữ liệu phát triển cục bộ mà không cần khởi động lại |
| `import <dir>` / `enable <key>` / `disable <key>` | Community | Thư mục mã nguồn | Nhập phiên bản ứng viên (bao gồm mẫu Word) hoặc bật/tắt quy trình trong môi trường phát triển cục bộ; hỗ trợ `--dry-run` (chỉ dùng cho phát triển, bỏ qua kiểm tra quyền ứng dụng) |
| `test [dir]` | Community | Thư mục mã nguồn | Chạy các ca trong `tests/` trên cơ sở dữ liệu SQLite tạm (`--only <id>`, `--tag <tag>`). Thoát mã 1 khi có ca thất bại |
| `build` | Community | Thư mục mã nguồn | Kiểm tra toàn bộ quy trình phê duyệt, sao chép sang `dist/approvals/` và sinh `manifest.json` (tự động chạy trong `pnpm build`) |
| `verify <dir>` | Community | Thư mục mã nguồn | Xác minh gói triển khai đã giải nén khớp với mã nguồn hiện tại và `manifest.json` |
| `simulate <key> <no>` | Pro | Thư mục mã nguồn | Mô phỏng đường đi, người xử lý và sự kiện qua `--file <json>` hoặc tham số trực tiếp `--applicant` / `--values` / `--action-steps` (`--path-only` bỏ qua giao dịch hook), mà không tạo yêu cầu |
| `diff <key> <no>` | Pro | Thư mục mã nguồn | So sánh với phiên bản cha, phiên bản khác (`--against <no>`) hoặc thư mục cục bộ (`--dir <path>`); `--summary-only` lược bỏ nội dung tệp |
| `sync pull` / `sync status` / `sync push` | Pro | Thư mục mã nguồn | Đồng bộ tệp cục bộ với các phiên bản đang gắn kết trong cơ sở dữ liệu cục bộ |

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
| `pnpm nocobase approvals sync pull <key> --version <no>` | Kéo một phiên bản vào `approvals/<key>/` và gắn kết với nó (`--current` chọn phiên bản hiện hành, `--dir <path>` chỉ định thư mục) |
| `pnpm nocobase approvals sync pull <key> --version <no> --bind` | Gắn kết mà không ghi đè các tệp cục bộ hiện có |
| `pnpm nocobase approvals sync status <key>` | So sánh thay đổi cục bộ với phiên bản đang gắn kết |
| `pnpm nocobase approvals sync push <key>` | Ghi tệp cục bộ ngược lên một phiên bản ứng viên chưa sử dụng đang gắn kết và giữ nguyên nhân sự môi trường |

Nếu cả hai phía đều thay đổi, hãy sao lưu bản sửa cục bộ, kéo phiên bản đích vào một thư mục tạm để gộp, sau đó gắn kết lại bằng `sync pull --version <no> --bind`. Để bàn giao thành một phiên bản ứng viên mới độc lập, chạy `pnpm nocobase approvals import <dir>`.

## Cấu hình và biến môi trường

Các thiết lập vận hành mức thấp nằm dưới mục `approvals` trong `config.yml` và có hiệu lực sau khi khởi động lại ứng dụng. Biến môi trường ghi đè `config.yml`; **một biến `APPROVALS_*` được đặt nhưng để rỗng sẽ ngăn ứng dụng khởi động**. Các tùy chọn ghi chú Pro bên dưới có hiệu lực khi đã đăng ký `@nocobase/app-plugin-approvals-pro`; hãy bỏ qua chúng nếu không bật Pro.

| Thiết lập | Phiên bản | Giá trị | Mặc định | Biến môi trường | Mô tả |
| --- | --- | --- | --- | --- | --- |
| `dir` | Community | Đường dẫn | `approvals/` (`dist/approvals/` khi triển khai) | `APPROVALS_DIR` | Đường dẫn thư mục phê duyệt, tính tương đối từ thư mục gốc ứng dụng |
| `timeZone` | Community | Múi giờ IANA | Múi giờ máy chủ | `APPROVALS_TIME_ZONE` | Múi giờ dùng để tính các thành phần ngày trong số chứng từ trên mọi quy trình phê duyệt (ví dụ: `Asia/Shanghai`) |
| `agentMaxSteps` | Pro | Số nguyên dương | `200` | `APPROVALS_AGENT_MAX_STEPS` | Số bước tối đa của model cho mỗi lượt chạy đối với các phiên phê duyệt trực tuyến mới |
| `env.file` | Pro | Tên | Không đặt (đọc `env.json`) | `APPROVALS_ENV_FILE` | Ví dụ: `prod` đọc `env.prod.json` và không quay về `env.json` nếu tệp bị thiếu |
| `ui.packages` | Pro | Danh sách tên gói npm | `[]` | `APPROVALS_UI_PACKAGES` (phân cách bằng dấu phẩy) | Các gói bên thứ ba bổ sung được phép dùng trong trang biểu mẫu tùy chỉnh (phải được cài trong `dependencies` của ứng dụng) |

`approvals.agent` đã ngừng dùng và bị bỏ qua; quyền chỉnh sửa của agent trực tuyến hoàn toàn do các quyền quản lý luồng phê duyệt quyết định.

## Mã lỗi phát triển và biên dịch

Các mã dưới đây phát sinh khi viết gói phê duyệt, kiểm tra kiểu hook hoặc biên dịch trang biểu mẫu tùy chỉnh:

| Mã lỗi | Ý nghĩa và cách xử lý |
| --- | --- |
| `LOCALE_KEY_MISSING` | Thiếu khóa bản dịch được tham chiếu trong ngôn ngữ mặc định; bổ sung trước khi nhập |
| `DRAFT_HAS_ERRORS` / `DRAFT_CHANGED` | Phiên bản đang có lỗi kiểm tra nên chưa thể mô phỏng hoặc kích hoạt, hoặc `revision` đã cũ cần tải lại |
| `HOOKS_SHAPE`, `HOOKS_METADATA_REQUIRED`, `HOOKS_DUPLICATE_ID`, `HOOKS_WHEN_INVALID` | Sai đường dẫn hook, export, siêu dữ liệu (`id`/`title`/`description`/`kind`) hoặc bộ lọc `when` |
| `HOOKS_TYPE`, `HOOKS_UNKNOWN_FUNCTION`, `HOOKS_FUNCTION_NOT_READONLY`, `HOOKS_DATA_NOT_ALLOWED` | Lỗi kiểu dữ liệu trong hook, hàm chưa đăng ký trong `register()`, gọi hàm ghi trong hook chặn trước hoặc truy cập bảng phê duyệt không được phép |
| `UI_COMPILE`, `UI_IMPORT` | Lỗi biên dịch trang biểu mẫu tùy chỉnh hoặc import gói npm ngoài danh sách cho phép |
| `PARALLEL_INVALID` / `SUBFLOW_INVALID` / `NUMBERING_INVALID` | Có ít hơn hai nhánh phê duyệt song song, quy trình đích/người đề xuất/ánh xạ của luồng con không hợp lệ, hoặc định dạng số chứng từ không hợp lệ |
| `PEOPLE_NOT_PORTABLE` / `REFERENCE_NOT_FOUND` | Cảnh báo khi `flow.json` chỉ định đích danh ID người dùng/phòng ban (nên ưu tiên `env` hoặc vai trò); hoặc thiếu phòng ban/vai trò trên môi trường đích làm chặn kích hoạt |
| `INVALID_PACKAGE` | Tệp gói ZIP phê duyệt tải lên có cấu trúc hoặc định dạng không hợp lệ |
