---
title: Tài liệu tham khảo CLI nocobase-runner
metaDescription: Cài đặt và quản lý dịch vụ nền nocobase-runner, kiểm tra công cụ và model, cấu hình biến môi trường và chính sách ổ đĩa, xem nhật ký, cũng như nâng cấp hoặc gỡ cài đặt runner.
---

`nocobase-runner` là tiến trình nền (daemon) chạy trên mỗi máy runtime. Tiến trình này tiếp nhận nhiệm vụ và phiên làm việc do Studio điều phối, gọi các công cụ coding cục bộ và truyền liên tục cập nhật trạng thái cùng nhật ký về máy chủ. Dùng [nb-studio](cli.md) để quản lý dự án và nhiệm vụ; dùng `nocobase-runner` để vận hành và bảo trì chính runner.

Luôn chạy các lệnh trên máy runner dưới **cùng một người dùng hệ thống đang chạy dịch vụ runner**. Mọi lệnh (trừ các lệnh xem nhật ký dạng stream) đều hỗ trợ `--json` để xuất dữ liệu có cấu trúc, và bạn có thể xem đầy đủ các cờ qua `nocobase-runner <subcommand> --help`.

## Cài đặt và quản lý dịch vụ

### Đăng ký và kết nối nhiều Studio

Trong lần thiết lập đầu tiên, mở **Agent management › Runtimes** trong Studio và nhấp **Add runtime** để tạo lệnh cài đặt một dòng. Xem [Runtimes](../configure/runtimes.md). Một runner chuyên dụng cho đội ngũ nên có tối thiểu **16 vCPU / 32 GB RAM / 200 GB+ ổ đĩa** (môi trường dùng thử cục bộ có thể bắt đầu với **mức đồng thời 2 / 8 GB RAM**; xem [Quy hoạch phần cứng và dung lượng](../setup/hardware.md)) và nên chạy bên trong máy ảo hoặc container cô lập, vì runner thực thi công cụ coding với quyền của người dùng hệ thống hiện tại.

Để kết nối một runner sẵn có với phiên bản Studio khác, hoặc kết nối lại sau khi thu hồi thông tin xác thực, hãy đăng ký bằng một token dùng một lần mới:

```bash
nocobase-runner register --server https://studio.example.com/main --token '<registration-token>'
```

| Cờ | Mô tả |
| --- | --- |
| `--server` | URL Studio bao gồm đường dẫn ứng dụng (thường là `/main`) |
| `--token` | Token đăng ký dùng một lần lấy từ **Add runtime** trong Studio |
| `--name` | Tên hiển thị của runner (mặc định là hostname của máy) |
| `--force` | Thay thế bản đăng ký đang hoạt động cho cùng một Studio (không cần thiết nếu bản đăng ký trước đã bị thu hồi) |

Một runner duy nhất có thể đăng ký đồng thời với nhiều phiên bản Studio; giới hạn mức đồng thời và danh sách công cụ được phép sẽ được cấu hình độc lập trên trang Runtimes của từng Studio. Nếu runner đang hoạt động, hãy dừng rồi khởi động lại sau khi thêm bản đăng ký mới để runner nhận kết nối mới.

### Khởi động, dừng và dịch vụ nền

Các lệnh điều khiển vòng đời thủ công:

```bash
nocobase-runner start               # Khởi động ở chế độ nền (thêm --foreground để chạy trực tiếp trên terminal hiện tại)
nocobase-runner status              # Hiển thị trạng thái tiến trình, các Studio đã kết nối, cấu hình đồng thời và lượt chạy đang hoạt động
nocobase-runner stop --timeout 60   # Dừng an toàn (thời gian chờ mặc định: 30s) và báo về Studio để điều phối lại
```

Trên máy production, hãy cài runner làm dịch vụ nền cấp người dùng hệ thống (`launchd` trên macOS, `systemd` user service trên Linux; trên Windows, chạy các lệnh Linux bên trong WSL Ubuntu):

```bash
nocobase-runner service install --dry-run   # Xem trước những gì lệnh service install sẽ cấu hình
nocobase-runner service install             # Cài đặt và khởi động dịch vụ nền cấp người dùng
nocobase-runner service uninstall           # Dừng và gỡ bỏ định nghĩa dịch vụ (giữ nguyên tệp thực thi và dữ liệu)
```

Truyền `--label` nếu muốn tùy chỉnh tên dịch vụ. Khi cài đặt dịch vụ, lệnh sẽ ghi nhận `PATH`, thiết lập proxy, chứng chỉ CA và mọi biến `--pass-env` từ shell hiện tại. Bất cứ khi nào `PATH` trên terminal hoặc proxy thay đổi — hoặc nếu công cụ coding chạy được trong shell nhưng dịch vụ nền không tìm thấy — hãy chạy lại `nocobase-runner service install` từ một terminal hoạt động bình thường để làm mới cấu hình.

## Phát hiện công cụ và kiểm tra trạng thái

Runner không tự cài đặt hoặc đăng nhập thay bạn các công cụ coding như Claude Code hay Codex. Khi xử lý sự cố thiếu công cụ hoặc model, hãy kiểm tra các bước sau dưới đúng người dùng hệ thống của dịch vụ:

1. Chạy `nocobase-runner status` và xác nhận kết nối tới Studio đích đang trực tuyến, cùng với các công cụ đã phát hiện và hạn mức đồng thời.
2. Đảm bảo các công cụ coding và CLI của nền tảng Git cần thiết (`gh`, `glab`, `gt`, `gitee`) đều có thể thực thi trong `PATH` của người dùng và đã đăng nhập.
3. Nếu bạn vừa cập nhật đường dẫn công cụ hoặc thiết lập proxy, chạy lại `nocobase-runner service install` rồi kiểm tra lại trạng thái.

### Chuyển đổi giữa Node.js/pnpm đóng gói sẵn và bản hệ thống

Mặc định, runner cung cấp sẵn phiên bản Node.js và pnpm đóng gói riêng cho các agent. Để sử dụng phiên bản đã cài sẵn trong `PATH` của máy chủ:

```bash
nocobase-runner config set agent-tools system   # Dùng Node.js / pnpm từ PATH của máy chủ
nocobase-runner config set agent-tools runner   # Khôi phục phiên bản đóng gói sẵn của runner
```

Thay đổi sẽ có hiệu lực với các nhiệm vụ mới khởi chạy sau đó.

### Điều chỉnh danh sách model báo cáo

Các model khả dụng thường được tự động phát hiện từ từng công cụ coding. Để thêm hoặc xóa thủ công các model báo cáo lên Studio (ví dụ với `codex` — thay bằng tên công cụ tương ứng của bạn):

| Lệnh | Mục đích |
| --- | --- |
| `nocobase-runner config models codex show` | Xem các mục ghi đè thủ công và danh sách dự phòng tích hợp sẵn |
| `nocobase-runner config models codex add '<model-id>'` | Thêm một ID model vào danh sách báo cáo |
| `nocobase-runner config models codex remove '<model-id>'` | Xóa một model khỏi danh sách báo cáo |
| `nocobase-runner config models codex reset` | Xóa toàn bộ mục ghi đè thủ công cho công cụ này |

Các cập nhật sẽ đồng bộ lên Studio ở nhịp kiểm tra (heartbeat) tiếp theo. Việc thêm model thủ công chỉ thay đổi danh sách công bố; tài khoản của công cụ coding vẫn phải có quyền truy cập vào model đó.

<span id="env-and-policy"></span>
<span id="environment-variables"></span>

## Biến môi trường và chính sách

### Cấu hình biến nhiệm vụ cục bộ trên runner

Lưu trữ các biến nhạy cảm hoặc đặc thù theo máy ngay tại runner cho những nhiệm vụ có yêu cầu. Giá trị biến không bao giờ rời khỏi runner — Studio chỉ nhận tên biến, và `env list` ẩn toàn bộ giá trị dạng văn bản thuần:

```bash
nocobase-runner env set API_BASE_URL https://api.example.com --server https://studio.example.com/main
nocobase-runner env list --server https://studio.example.com/main
nocobase-runner env unset API_BASE_URL --server https://studio.example.com/main
```

Nếu bỏ qua `--server`, thay đổi sẽ áp dụng cho mọi kết nối Studio đã đăng ký trên máy. Hãy truyền secret qua đầu vào chuẩn (stdin) để tránh lưu lại trong lịch sử shell:

```bash
printf '%s' "$SERVICE_API_KEY" | nocobase-runner env set SERVICE_API_KEY --server https://studio.example.com/main
```

Để chuyển tiếp các biến sẵn có của shell vào tiến trình runner, lặp lại tùy chọn `--pass-env NAME` khi chạy `start` hoặc `service install`.

### Biến môi trường thư mục của runner

| Biến môi trường | Mô tả |
| --- | --- |
| `NOCOBASE_RUNNER_HOME` | Thư mục lưu trạng thái, thông tin đăng ký, bộ đệm và nhật ký của runner (mặc định `~/.nocobase-runner`) |
| `NOCOBASE_RUNNER_WORK_ROOT` | Thư mục gốc cho bản checkout và workspace của agent (mặc định `~/.nocobase-runner-work`, hoặc `<HOME>-work` khi tùy chỉnh `NOCOBASE_RUNNER_HOME`) |

Thư mục trạng thái và thư mục làm việc không được trùng hoặc lồng vào nhau. Hãy giữ nguyên cùng bộ biến môi trường thư mục cho `service install` và tất cả các lệnh bảo trì về sau.

### Ngưỡng ổ đĩa và tự động dọn dẹp artifact

Cấu hình bảo vệ dung lượng đĩa cục bộ và dọn dẹp các thư mục phụ thuộc có thể tái tạo bằng `nocobase-runner config set <key> <value>` (thay đổi có hiệu lực ngay mà không cần khởi động lại):

| Thiết lập | Mặc định | Mô tả |
| --- | --- | --- |
| `min-free-disk` | `5G` | Dung lượng trống tối thiểu cần duy trì (chấp nhận kích thước như `20G`, tỷ lệ phần trăm như `10%` hoặc `off`). Nhiệm vụ mới sẽ tạm dừng nếu dung lượng vẫn dưới ngưỡng sau khi dọn dẹp |
| `artifact-ttl` | `24h` | Thời gian một workspace ở trạng thái nhàn rỗi trước khi các thư mục phụ thuộc và thư mục build có thể tái tạo bị dọn sạch (chấp nhận `30m`, `2d` hoặc `off`) |
| `artifact-patterns` | `node_modules,.next,.turbo` | Danh sách tên thư mục phân tách bằng dấu phẩy cần dọn định kỳ; đặt thành `default` để khôi phục mặc định |

Khi ngưỡng đĩa được cấu hình cho runtime trên giao diện Studio (xem [Tinh chỉnh runtime](../configure/runtime-tuning.md)), thiết lập từ Studio sẽ được ưu tiên hơn `min-free-disk` cục bộ. Nhấp **Restore defaults** trong Studio để kích hoạt lại thiết lập cục bộ.

## Nhật ký và dọn dẹp ổ đĩa

### Xem nhật ký cục bộ của runner

Nhật ký chính của runner mặc định nằm tại `~/.nocobase-runner/logs/runner.log`. Kiểm tra theo thời gian thực bằng các lệnh sau:

| Lệnh | Mục đích |
| --- | --- |
| `nocobase-runner logs` | Hiển thị 100 dòng cuối của nhật ký runner |
| `nocobase-runner logs --lines 200` | Hiển thị số dòng tùy chọn |
| `nocobase-runner logs --follow` | Theo dõi liên tục các dòng nhật ký mới |
| `nocobase-runner logs --run '<run-id>'` | Xem toàn bộ nhật ký của một lượt chạy cụ thể (tra `<run-id>` bằng `status`) |

Khi cần đối chiếu hoạt động của runner với nhật ký máy chủ Studio, hãy xuất gói chẩn đoán đã tự động che giấu thông tin nhạy cảm từ Studio; xem [Nhật ký chẩn đoán](../admin/logs.md).

### Dọn dẹp thủ công các workspace cũ

Khi dung lượng đĩa xuống thấp hoặc cần thu hồi các thư mục làm việc cũ, luôn xem trước danh sách trước khi xóa:

```bash
nocobase-runner gc                    # Xem trước toàn bộ workspace và các mục có thể dọn dẹp
nocobase-runner gc --ended --apply    # Xóa workspace của những công việc đã được Studio đánh dấu hoàn tất
```

Các bộ lọc bổ sung gồm `--older-than 14d` (theo thời gian nhàn rỗi) và `--subject '<task-key>'` (theo mã nhiệm vụ). Khi kết hợp nhiều bộ lọc, tất cả các điều kiện đều phải khớp.

> [!WARNING] Dọn dẹp thủ công sẽ xóa vĩnh viễn workspace
> Workspace của công việc đã hoàn tất sẽ bị xóa kể cả khi còn tệp chưa commit hoặc commit chưa push. Các workspace khác có thay đổi chưa push sẽ yêu cầu thêm cờ `--force`. Các workspace đang hoạt động sẽ không bao giờ bị xóa. Hãy kiểm tra kỹ đầu ra xem trước và push mọi thay đổi cần giữ trước khi chạy `--apply`.

## Nâng cấp và gỡ cài đặt

### Nâng cấp runner

Runner được cài đặt bằng script thiết lập sẽ bật tự động cập nhật theo mặc định và tự nâng cấp cho khớp với phiên bản máy chủ Studio đang kết nối vào khoảng nghỉ giữa các nhiệm vụ:

```bash
nocobase-runner update --check        # Kiểm tra xem Studio có phiên bản mới hơn không
nocobase-runner update                # Cập nhật và khởi động lại ngay lập tức (thêm --server nếu kết nối nhiều Studio)
nocobase-runner update --auto off     # Tắt tự động cập nhật (--auto on để bật lại; có hiệu lực sau khi khởi động lại)
```

Chạy `update` thủ công sẽ khởi động lại daemon runner và có thể làm gián đoạn nhiệm vụ đang chạy; nên thực hiện trong khung thời gian rảnh nếu có thể.

### Hủy đăng ký và gỡ cài đặt

Để ngắt kết nối khỏi một phiên bản Studio cụ thể:

```bash
nocobase-runner stop
nocobase-runner unregister --server https://studio.example.com/main
```

`unregister` chỉ xóa thông tin xác thực cục bộ và không xóa bản ghi runtime trong Studio — hãy thu hồi và xóa thêm runtime không còn dùng trong Studio. Nếu runner vẫn phục vụ các phiên bản Studio khác, chạy `nocobase-runner start` để tiếp tục.

Trước khi gỡ cài đặt hoàn toàn runner, xem trước phạm vi dọn dẹp bằng `--dry-run`:

```bash
nocobase-runner uninstall --dry-run
nocobase-runner uninstall             # Dừng dịch vụ và xóa tệp thực thi, giữ lại bản đăng ký, nhật ký và workspace
nocobase-runner uninstall --purge     # Xóa thêm cấu hình, bộ đệm, nhật ký và toàn bộ workspace của agent
```
