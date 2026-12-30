---
title: Câu hỏi thường gặp và xử lý sự cố
metaDescription: Bắt đầu với coding agent cục bộ để chẩn đoán nhanh và xử lý các sự cố phổ biến của Studio liên quan đến cài đặt, đăng nhập, runtime, xử lý đồng thời, nền tảng Git và bản xem trước.
---

Khi gặp lỗi, nhiệm vụ bị kẹt hoặc bản xem trước không hoạt động, hãy bắt đầu bằng cách nhờ coding agent cục bộ đã kết nối Studio kiểm tra trạng thái thực tế và nhật ký — sau đó dùng các bảng kiểm tra theo tình huống bên dưới để xác định nguyên nhân gốc.

## Hỏi coding agent cục bộ trước

Nếu bạn đã thiết lập vận hành cục bộ theo [Vận hành Studio bằng agent cục bộ](../admin/local-agent-ops.md) (hoặc đã kết nối `nb-studio` theo [Sử dụng trong coding agent cục bộ](../join/local-agent.md)), bạn không cần tự dò từng trang và cửa sổ terminal thủ công. Hãy gửi trực tiếp hiện tượng lỗi, mã nhiệm vụ và **Request ID** đã sao chép cho coding agent cục bộ để agent truy vấn trạng thái nhiệm vụ, các lượt chạy gần đây, tình trạng runtime và nhật ký chẩn đoán đã che giấu thông tin nhạy cảm qua `nb-studio` (không bao giờ dán mật khẩu, token hoặc secret vào prompt):

```prompt
Nhiệm vụ PM-12 đang bị kẹt ở hàng đợi trên runner, còn thông báo lỗi hiển thị request ID req_xxx. Hãy dùng nb-studio (xem https://docs.nocobase.com/studio/reference/cli) để kiểm tra nhiệm vụ này, các runtime liên quan và các lượt chạy gần đây, sau đó giải thích nguyên nhân bị chặn và việc tôi cần làm tiếp theo.
```

Với những sự cố phức tạp liên quan đến cả máy chủ Studio lẫn runner, hãy kết hợp chẩn đoán theo ba bước:

1. Nhấp **Copy request ID** trong phần chi tiết lỗi và ghi lại mã nhiệm vụ, tên runtime cùng thời điểm xảy ra.
2. Xuất gói nhật ký máy chủ và runtime đã tự động che giấu thông tin nhạy cảm từ **Settings › Diagnostics › Logs** hoặc qua `nb-studio logs export` (xem [Nhật ký chẩn đoán](../admin/logs.md)).
3. Gộp nhật ký theo trình tự thời gian dựa trên request ID bằng lệnh `nb-studio logs timeline`, sau đó đưa tệp `timeline.jsonl` kết quả cho coding agent cục bộ phân tích.

## Cài đặt và đăng nhập

| Hiện tượng | Cách kiểm tra và khắc phục |
| --- | --- |
| Tải được tên miền nhưng không hiện trang đăng nhập | Kiểm tra xem URL đã có `/main/` chưa (ví dụ `https://studio.example.com/main/`), đồng thời kiểm tra tình trạng container và quy tắc chuyển tiếp của reverse proxy. Xem [Triển khai Studio](../setup/install.md) |
| Tài khoản quản trị ban đầu không đăng nhập được | Kiểm tra lại `INITIAL_ADMIN_USERNAME` và mật khẩu đã đặt trong lần khởi tạo đầu tiên; chỉnh sửa các biến môi trường này về sau sẽ không đặt lại tài khoản đã tồn tại |
| Container khởi động lại liên tục | Chạy `docker compose logs --tail=100 studio` và kiểm tra cú pháp `config.yml`, kết nối cơ sở dữ liệu cũng như quyền ghi vào thư mục `storage` |
| CLI vẫn ở trạng thái chưa đăng nhập sau khi phê duyệt trên trình duyệt | Giữ lệnh `nb-studio login` tiếp tục chạy trên terminal cho đến khi phê duyệt xong trên trình duyệt; nếu mã hết hạn, chạy lại lệnh để lấy mã mới |
| Lời mời hiển thị **Email not sent** | Sao chép liên kết mời trực tiếp từ hộp thoại để thêm thành viên ngay, sau đó kiểm tra lại `app.publicOrigin`, `mailers` và `users.invitations.mailer` trong `config.yml`. Xem [Thông báo](../admin/notifications.md#invitation-email) |
| Thiếu một số mục menu nâng cao | Xác nhận tài khoản của bạn có đủ vai trò và quyền truy cập trang trong dự án đích (xem [Thành viên và vai trò](../admin/members-and-roles.md)). Quyền vào không gian Chất lượng cũng phụ thuộc vào cấu hình phiên bản Studio và quyền truy cập dự án — xem [Quản lý chất lượng](../quality/overview.md) |

## Runtime và xử lý đồng thời

| Hiện tượng | Cách kiểm tra và khắc phục |
| --- | --- |
| Runtime hiển thị **Offline** | Chạy `nocobase-runner status` trên máy runner dưới đúng người dùng hệ thống của dịch vụ để kiểm tra daemon nền, kết nối mạng và URL Studio |
| Thiếu công cụ coding hoặc bị đăng xuất | Chuyển sang người dùng hệ thống của dịch vụ, cài đặt và đăng nhập công cụ coding, sau đó phát hiện lại công cụ trên trang **Runtimes** của Studio |
| Công cụ chạy được trong terminal nhưng không chạy trong dịch vụ nền | Từ một cửa sổ terminal nơi công cụ hoạt động bình thường, chạy lại `nocobase-runner service install` để ghi nhận lại biến `PATH` và cấu hình proxy |
| Nhiệm vụ dừng mãi ở **Backlog** không tiến triển | Nhấp **Start** để bàn giao cho agent điều phối, đồng thời kiểm tra các nhiệm vụ tiền đề, trạng thái khởi tạo dự án và lý do xếp hàng |
| Nhiệm vụ vẫn xếp hàng dù các runner khác đang rảnh | Mở chế độ xem **Agent queue** trong [Nhiệm vụ của tôi](../use/my-tasks.md#agent-queue) để xem lý do chờ — kiểm tra xem runner ban đầu có đang đầy không, bước khác của cùng nhiệm vụ có đang chạy không, hoặc có runner trực tuyến nào đã đăng nhập công cụ và model yêu cầu không. Xem [Tinh chỉnh runtime](../configure/runtime-tuning.md) |
| Runner trực tuyến nhưng hiển thị **Paused** | Kiểm tra các nhãn **Low disk**, **Low memory** hoặc **High CPU** bên cạnh trạng thái và làm theo hướng dẫn khôi phục tại [Tinh chỉnh runtime](../configure/runtime-tuning.md). Khi thiếu dung lượng đĩa, thu hồi workspace cũ bằng `nocobase-runner gc`. Runner chuyên dụng cho đội ngũ nên có tối thiểu **16 vCPU / 32 GB RAM / 200 GB+ ổ đĩa**; môi trường dùng thử cục bộ có thể bắt đầu với **mức đồng thời 2 / 8 GB RAM** (xem [Quy hoạch phần cứng và dung lượng](../setup/hardware.md)) |
| Công cụ coding hết hạn mức hoặc bị giới hạn tần suất (rate limit) | Khi có thông báo thời điểm đặt lại hạn mức, nhiệm vụ sẽ tự động chờ. Sau ba lần thất bại liên tiếp do giới hạn tần suất, người phụ trách nhiệm vụ có thể chọn tiếp tục, đổi agent hoặc chuyển runtime; code chưa push vẫn được giữ an toàn trong workspace của runner ban đầu. Xem [Theo dõi tiến độ](../use/follow-progress.md) |

## Nền tảng Git và bản xem trước

### GitHub, GitLab và quyền truy cập kho mã nguồn

- **Lỗi webhook trong mạng nội bộ**: Nếu nền tảng Git không thể gọi ngược về địa chỉ Studio nội bộ, hãy tắt webhook cho kết nối đó tại **Settings › Integrations › Git** để Studio tự động kiểm tra định kỳ mỗi phút.
- **Kho mã nguồn mới không xuất hiện trong danh sách**: Kiểm tra xem GitHub App đã được cài đặt với quyền **All repositories** hay đã chọn tường minh kho mã nguồn mới đó chưa, sau đó liên kết lại trong [Cài đặt dự án](../project/settings.md).
- **Tài khoản Git cá nhân không thể push PR**: Nếu tài khoản cá nhân đã liên kết chỉ có quyền đọc hoặc ủy quyền đã hết hạn, thao tác ghi sẽ báo lỗi trực tiếp thay vì âm thầm chuyển sang kết nối của đội. Hãy cấp quyền ghi, ủy quyền lại tài khoản hoặc gỡ liên kết để dùng kết nối của đội.
- **Đăng nhập Git hoặc CLI trên máy runner không có tác dụng**: Với các kho mã nguồn đã kết nối trong Studio, agent chỉ dùng **ủy quyền Git cá nhân → kết nối của đội / tổ chức** và không dùng đăng nhập cục bộ trên runner. Thông tin xác thực cục bộ trên runner chỉ áp dụng cho kho chưa kết nối hoặc phiên không chọn dự án; xem [Thứ tự ưu tiên thông tin xác thực Git](../configure/git.md#git-credential-order).

| Hiện tượng trên GitLab | Cách kiểm tra |
| --- | --- |
| Khi lưu kết nối báo token không thấy nhóm (group) | Đối chiếu đường dẫn phụ triển khai GitLab và chính tả đường dẫn nhóm đầy đủ với URL kho mã nguồn; kiểm tra nhóm sở hữu token, ngày hết hạn và phạm vi `api` |
| Kết nối có vẻ bình thường nhưng checkout thất bại với lỗi `HTTP Basic: Access denied` | Mở rộng danh sách kho mã nguồn trên thẻ kết nối để xem dự án đang dùng kết nối và phương thức clone nào; nếu đang bật ủy quyền Git cá nhân, kiểm tra thêm quyền truy cập của tài khoản cá nhân đó với kho riêng tư |
| Nhiệm vụ báo không tìm thấy CLI của nền tảng (ví dụ `glab: command not found`) | Trên runner thực thi nhiệm vụ, kiểm tra CLI dưới đúng người dùng hệ thống của dịch vụ và chạy lại `nocobase-runner service install` để cập nhật `PATH` của dịch vụ |
| Bước kiểm tra thất bại nhưng không đọc được nhật ký job | Xác nhận lỗi đến từ GitLab CI và đường dẫn dự án, số MR cùng tài khoản có quyền đọc pipeline. Bạn có thể kiểm tra trực tiếp trên runner bằng `glab ci get --merge-request <mr-number> -R <repo-path>` và `glab ci trace <job-id> -R <repo-path>` |
| Liên kết thủ công một MR nhưng không đọc được MR hoặc không hiện bước kiểm tra | Kiểm tra lại đường dẫn kho mã nguồn và số MR, đồng thời xác nhận kết nối GitLab của Studio có quyền đọc cả MR lẫn pipeline của MR đó |

Để xem phạm vi token trên các nền tảng khác, cách kiểm tra khóa SSH, thứ tự ưu tiên thông tin xác thực và tùy chọn bật/tắt ủy quyền cá nhân, xem [Tích hợp nền tảng Git](../configure/git.md).

### Kiểm tra mã nguồn, bản xem trước PR và bàn giao

- **Không hiển thị kết quả kiểm tra**: Kiểm tra nguồn kiểm tra đã cấu hình cho kho mã nguồn — CI của nền tảng lưu trữ mã, CI bên ngoài và bước tự kiểm tra của agent hoạt động độc lập và không trộn kết quả với nhau. Xem [Kiểm tra kho mã nguồn](../configure/checks.md).
- **Không tạo được bản xem trước PR**: Đảm bảo nhiệm vụ không tích chọn **No preview environment** và PR không gắn nhãn `no-preview`, sau đó kiểm tra chế độ build của kho mã nguồn, bản ghi build của commit mới nhất và kết nối từ CI tới Studio. Xem [Bản xem trước PR](../configure/pr-previews.md).
- **Triển khai thất bại với lỗi `BUILD_TARGET_MISMATCH`**: Artifact bản build tải lên không khớp hệ điều hành/kiến trúc hoặc phiên bản Node.js của môi trường vận hành đích. Hãy build lại đúng nền tảng đích và phiên bản Node.js nêu trong thông báo lỗi rồi tải lên lại.
- **PR đã merge nhưng nhiệm vụ chưa hoàn tất**: Chờ chu kỳ webhook hoặc kiểm tra định kỳ tiếp theo và xác nhận mọi PR liên kết với nhiệm vụ đều đã được merge. Hãy xử lý hết xung đột merge, trạng thái bản nháp (draft) hoặc các bước kiểm tra bắt buộc đang lỗi trước.
- **Bản triển khai vẫn chờ phê duyệt hoặc phiên bản production bị cũ**: Các môi trường được bảo vệ yêu cầu sự phê duyệt từ người phê duyệt môi trường. Sau khi triển khai lên production, hãy ghi nhận bản phát hành production trên trang Phát hành của dự án để cập nhật trạng thái bàn giao — xem [Tổng quan phát hành](../release/overview.md).
