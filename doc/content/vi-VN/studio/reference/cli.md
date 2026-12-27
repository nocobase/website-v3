---
title: Tài liệu tham khảo CLI nb-studio
metaDescription: Cài đặt và đăng nhập CLI nb-studio, quản lý profile nhiều máy chủ và biến môi trường CI, tra cứu lệnh động và đồng bộ skill cho coding agent cục bộ.
---

`nb-studio` là giao diện dòng lệnh (CLI) chính thức của Studio dành cho coding agent cục bộ, terminal của lập trình viên, script và pipeline CI. Các lệnh nghiệp vụ được cung cấp động từ phiên bản Studio đang kết nối, tự động thích ứng theo phiên bản máy chủ và phân quyền của người gọi. Để đăng ký runner và quản lý dịch vụ, xem [Tài liệu tham khảo CLI nocobase-runner](runner.md).

## Cài đặt và đăng nhập

`nb-studio` yêu cầu **Node.js 24 trở lên** trên máy của bạn. Cách thiết lập nhanh nhất là thao tác trực tiếp từ Studio: mở menu ảnh đại diện ở góc trên bên phải, nhấp **Use Studio in your agent**, sau đó dán hướng dẫn thiết lập vừa tạo vào coding agent cục bộ để agent tự động cài đặt và ủy quyền CLI. Xem thêm [Sử dụng trong coding agent cục bộ](../join/local-agent.md) và [Vận hành Studio bằng agent cục bộ](../admin/local-agent-ops.md).

Sau khi cài đặt, đăng nhập từ terminal bằng cơ chế ủy quyền thiết bị qua trình duyệt (nhớ kèm theo đường dẫn ứng dụng, thường là `/main`):

```bash
nb-studio login --server https://studio.example.com/main
nb-studio whoami
nb-studio skills install
```

- **Ủy quyền thiết bị qua trình duyệt**: `nb-studio login` in ra một mã xác minh dùng một lần và mở trang phê duyệt `/device` của Studio. Hãy giữ lệnh tiếp tục chạy trong lúc bạn đối chiếu mã và phê duyệt trên trình duyệt. Thông tin xác thực mặc định được lưu trong keychain của hệ thống, có hiệu lực 7 ngày và tự động gia hạn khi sử dụng thường xuyên.
- **Môi trường không giao diện (headless)**: Truyền `--no-browser` để in ra URL phê duyệt để bạn có thể mở và phê duyệt trên một thiết bị khác đã đăng nhập Studio, hoặc truyền `--api-key-stdin` để cấp API key qua đầu vào chuẩn (stdin).
- **Kiểm tra danh tính và phân quyền**: Chạy `nb-studio whoami` để xem URL máy chủ đang hoạt động, người dùng, tên profile, thời hạn phiên và các quyền được cấp. Chạy `nb-studio whoami --missing` để liệt kê các lệnh chưa dùng được phân nhóm theo quyền còn thiếu khi cần chẩn đoán lỗi `403`.
- **Đăng xuất**: Chạy `nb-studio logout` để xóa thông tin xác thực cục bộ và thu hồi phiên thiết bị phía máy chủ (các API key nhập thủ công cần được thu hồi riêng trong Studio).

## Cấu hình đa môi trường

### Quản lý profile

Mỗi phiên bản Studio mà bạn đăng nhập có thể được lưu dưới dạng một profile có tên riêng (profile đầu tiên mặc định là `default`):

```bash
nb-studio login --server https://staging.example.com/main --profile staging
nb-studio profile list
nb-studio profile use default
nb-studio issue search --profile staging --q login
nb-studio profile remove staging
```

Ngoài cờ `--profile`, bạn cũng có thể chọn profile cho từng lần gọi lệnh bằng biến môi trường `NB_STUDIO_PROFILE`.

### Biến môi trường cho CI và script

Các pipeline CI và script chạy tự động không cần đăng nhập qua trình duyệt — thay vào đó, hãy trỏ chúng đến Studio bằng biến môi trường:

```bash
export NB_STUDIO_SERVER=https://studio.example.com/main
export NB_STUDIO_API_KEY="$STUDIO_CI_API_KEY"
nb-studio whoami --json
```

| Biến môi trường | Mô tả |
| --- | --- |
| `NB_STUDIO_SERVER` | URL máy chủ Studio (bao gồm đường dẫn ứng dụng `/main`) |
| `NB_STUDIO_API_KEY` | API key để xác thực không tương tác; được ưu tiên cao hơn các profile cục bộ đã lưu. Hãy lưu khóa cấp tổ chức trong trình quản lý secret của CI — xem [API key](../admin/api-keys.md) |
| `NB_STUDIO_HOME` | Ghi đè tùy chọn cho thư mục lưu trạng thái, cấu hình và bộ đệm của CLI (mặc định là `~/.nb-studio`) |

> [!NOTE]
> Biến `NB_STUDIO_URL` xuất hiện trong Jenkinsfile hoặc các đoạn mẫu CI khác là biến của script pipeline, không phải biến môi trường tích hợp sẵn mà `nb-studio` đọc. Luôn sử dụng `NB_STUDIO_SERVER` khi truyền URL máy chủ cho chính CLI.

<span id="common-commands"></span>

## Các lệnh thường dùng

Danh mục lệnh khả dụng được tải trực tiếp theo danh tính hiện tại của bạn và có thể tra cứu ngay từ terminal bất cứ lúc nào:

```bash
nb-studio docs                        # Xem danh mục lệnh và các nhóm lệnh khả dụng
nb-studio docs issue comment add      # Xem tùy chọn, quyền cần thiết và ví dụ cho một lệnh cụ thể
nb-studio issue --help                # Liệt kê các lệnh con trong một nhóm
```

Các nhóm lệnh phổ biến gồm:

| Nhóm lệnh | Mục đích |
| --- | --- |
| `issue`, `comment`, `attachment` | Tạo và truy vấn nhiệm vụ, thêm bình luận và quản lý tệp đính kèm |
| `project`, `label` | Dự án, thành viên và nhãn trong không gian làm việc |
| `project-manager`, `agent`, `runtime` | Trạng thái điều phối, cấu hình agent và runtime |
| `skill`, `variable`, `run` | Thư viện skill, biến runtime và lịch sử thực thi |
| `kb`, `memory` | Đọc/ghi kho tri thức, đề xuất nạp tệp đính kèm (`kb offer`) và bộ nhớ dự án |
| `git`, `pr`, `commit` | Kho mã nguồn, PR/MR và trạng thái kiểm tra |
| `report` | Chỉ số bàn giao, phân bổ runner và thống kê sử dụng |
| `quality` | Kiểm thử chất lượng, báo cáo, kịch bản cốt lõi và chỉ số — xem [Quản lý chất lượng](../quality/overview.md) |
| `app`, `deploy`, `preview`, `env`, `release`, `build` | Ứng dụng, báo cáo bản build, bản xem trước PR và phát hành |
| `conversation` | Quản lý hội thoại của agent trên runner |
| `logs` | Xuất nhật ký chẩn đoán (`logs export`) và gộp dòng thời gian cục bộ (`logs timeline`) — xem [Nhật ký chẩn đoán](../admin/logs.md) |
| `user`, `access`, `api-key` | Quản trị thành viên, vai trò và API key trong phạm vi quyền được cấp |

### Ví dụ tự động hóa thường gặp

Kiểm tra hoặc chạy lại bản xem trước PR cho một nhiệm vụ, tải lên tệp nén bản build trong CI, hoặc bật tính năng tự động hoàn tất lệnh (shell completion):

```bash
# Kiểm tra trạng thái và chạy lại ứng dụng xem trước cho một nhiệm vụ
nb-studio preview status --issue PM-12
nb-studio preview retry PM-12 <app-id>

# Phát hành bản xem trước khi dùng bản build của agent hoặc tải lên artifact từ CI
nb-studio deploy --preview --issue PM-12 --sha "$PR_HEAD_SHA" --file dist.tar.gz --json

# Bật tự động hoàn tất lệnh trên shell (ví dụ với zsh)
nb-studio completion zsh > "${fpath[1]}/_nb-studio"
```

## Tùy chọn toàn cục và mã thoát

### Tùy chọn toàn cục

| Tùy chọn | Mô tả |
| --- | --- |
| `--json` | Trả về một khối JSON có cấu trúc duy nhất (`ok`, `status`, `result` hoặc `error`) để script phân tích |
| `--profile <name>` | Ghi đè profile đang hoạt động chỉ cho lần chạy lệnh này |
| `-y`, `--yes` | Bỏ qua bước hỏi xác nhận tương tác; bắt buộc trong môi trường CI không tương tác đối với các thao tác yêu cầu xác nhận |
| `--dry-run` | Xem trước thay đổi mà không ghi dữ liệu; trả về lỗi mà không gửi yêu cầu ghi nếu endpoint không hỗ trợ chạy thử |
| `-q`, `--quiet` | Ẩn stdout khi thành công (vẫn in JSON nếu kết hợp với `--json`) |
| `--no-color` | Tắt màu sắc hiển thị trên terminal |

### Mã thoát (exit code)

Script CI có thể kết hợp mã thoát của tiến trình với trường `.error.code` trong đầu ra `--json` để xử lý lỗi rõ ràng:

| Mã thoát | Ý nghĩa |
| --- | --- |
| `0` | Thành công |
| `1` | Lỗi chung hoặc lỗi chưa phân loại |
| `2` | Lỗi kết nối mạng hoặc lỗi truyền tải |
| `3` | Chưa đăng nhập, phiên xác thực đã hết hạn hoặc không đủ quyền |
| `4` | Không tìm thấy tài nguyên đích |
| `5` | Tham số không hợp lệ hoặc lỗi kiểm tra dữ liệu đầu vào (ví dụ: thiếu tùy chọn bắt buộc hoặc không phát hiện thấy công cụ coding) |
| `6` | Xung đột tài nguyên hoặc tranh chấp khóa (ví dụ: quá thời gian chờ khóa khi cập nhật đồng thời) |

## Cập nhật CLI và skill

`nb-studio` tải trực tiếp bản cập nhật tương thích từ phiên bản Studio đang kết nối, kiểm tra tính toàn vẹn và tự động đồng bộ các skill cục bộ `nb-studio-cli` đã đăng ký:

```bash
nb-studio update --check   # Kiểm tra xem máy chủ có phiên bản mới hơn không
nb-studio update           # Cập nhật CLI và đồng bộ các skill cục bộ đã đăng ký
```

### Quản lý skill cho công cụ coding cục bộ

`nb-studio skills` hoạt động ngoại tuyến mà không cần đăng nhập, giúp bạn cài đặt và kiểm tra skill `nb-studio-cli` đi kèm cho Claude Code hoặc Codex:

```bash
nb-studio skills install                          # Tự động phát hiện công cụ cục bộ và cài đặt hoặc cập nhật skill
nb-studio skills install --tool all               # Cài đặt cho cả Claude Code và Codex
nb-studio skills install --tool codex --dry-run   # Xem trước kế hoạch cài đặt mà không ghi tệp
nb-studio skills status --json                    # Kiểm tra xem skill đã cài có khớp phiên bản CLI hiện tại không
```

- Đường dẫn cài đặt mặc định: `~/.claude/skills/nb-studio-cli` cho Claude Code (tuân theo biến `CLAUDE_CONFIG_DIR`) và `~/.agents/skills/nb-studio-cli` cho Codex.
- Runner tự động nạp sẵn skill này vào các lượt chạy của agent từ xa, nên lệnh `skills install` bị chặn khi chạy trong môi trường runtime của nhiệm vụ (`skills status` vẫn dùng bình thường).
- Nếu bạn tự thay thế tệp thực thi CLI ngoài lệnh `nb-studio update`, hãy chạy `nb-studio skills install` ngay sau đó để giữ skill cục bộ luôn đồng bộ.
