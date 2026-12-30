---
title: Sử dụng Studio từ coding agent cục bộ
metaDescription: "Kết nối Claude Code, Codex, OpenCode hoặc coding agent cục bộ khác với NocoBase Studio qua nb-studio để tra cứu nhiệm vụ, tạo yêu cầu và theo dõi bàn giao bằng ngôn ngữ tự nhiên."
---

Nếu bạn quen làm việc ngay trong **coding agent trên máy tính cá nhân** (như Claude Code, Codex, OpenCode hoặc Pi cài cục bộ), bạn có thể kết nối agent đó với NocoBase Studio của đội nhóm thông qua CLI `nb-studio`. Sau khi kết nối, bạn chỉ cần ở nguyên trong cuộc trò chuyện cục bộ để tra cứu nhiệm vụ đang chờ xử lý, chuyển tài liệu trên máy thành yêu cầu trên Studio, kiểm tra nguyên nhân bị chặn hoặc gửi phản hồi bằng ngôn ngữ tự nhiên — còn việc viết code, chạy kiểm tra tự động và review chéo model vẫn diễn ra trên các runtime dùng chung của đội.

Nếu bạn là quản trị viên cần triển khai runner, kiểm tra cụm máy chủ, xử lý sự cố từ nhật ký và tinh chỉnh Studio bằng coding agent cục bộ, xem thêm tại [Vận hành Studio bằng agent cục bộ](../admin/local-agent-ops.md).

## Yêu cầu chuẩn bị

- Đã cài sẵn **Node.js 24+** và **npm** trên máy.
- Đã cài đặt và đăng nhập ít nhất một coding agent cục bộ.
- Máy có kết nối mạng tới địa chỉ Studio của đội và bạn có tài khoản Studio đang hoạt động.

## Kết nối trong một bước

1. Đăng nhập vào Studio, mở menu ảnh đại diện ở góc trên bên phải và chọn **Use Studio in your agent**.
2. Sao chép prompt thiết lập vừa tạo và dán thẳng vào coding agent cục bộ của bạn.
3. Agent sẽ tải đúng phiên bản CLI `nb-studio` tương ứng từ hệ thống Studio của bạn và in ra một đường dẫn xác thực trên trình duyệt. Hãy mở đường dẫn đó trên trình duyệt để xác nhận đăng nhập (giữ lệnh trên terminal tiếp tục chạy cho đến khi xác thực xong).
4. Ngay sau khi xác thực hoàn tất, agent sẽ kiểm tra danh tính của bạn và tự động cài đặt skill chính thức `nb-studio-cli`.

![Sao chép hướng dẫn thiết lập Studio và dán vào coding agent cục bộ của bạn](https://static-docs.nocobase.com/v3/studio/local-agent-connect-en-20261225.webp)

> [!NOTE] Thời hạn đường dẫn và phạm vi quyền
> Đường dẫn tải về trong prompt thiết lập có hiệu lực trong 30 phút; nếu quá hạn, hãy tạo lại từ menu ảnh đại diện. Thông tin đăng nhập được lưu trong keychain của hệ điều hành chứ không lưu dạng văn bản thuần. `nb-studio` tuân thủ nghiêm ngặt phân quyền tài khoản cá nhân của bạn và không thể truy cập các dự án ngoài phạm vi được cấp quyền.

## Các thao tác hằng ngày bằng ngôn ngữ tự nhiên

Khi đã kết nối, bạn không cần nhớ cờ lệnh CLI — chỉ cần trao đổi trực tiếp với coding agent cục bộ bằng ngôn ngữ tự nhiên:

```prompt
Kiểm tra xem những nhiệm vụ nào trên Studio đang chờ tôi xử lý và sắp xếp theo mức độ khẩn cấp.
```

```prompt
Đọc tệp docs/supplier-rating.md rồi tạo các nhiệm vụ tương ứng trong dự án Quản lý nhà cung cấp. Để tất cả ở Backlog, chưa cần bắt đầu ngay.
```

```prompt
Kiểm tra xem PUR-23 đang bị chặn ở đâu và liệt kê các quy tắc nghiệp vụ cần tôi làm rõ. Tạm thời chưa gửi bình luận.
```

Bạn cũng có thể dán trực tiếp URL của bất kỳ nhiệm vụ nào trên Studio từ trình duyệt để agent cục bộ đọc ngữ cảnh, phân tích tình hình hoặc soạn sẵn nội dung phản hồi.

## Kiểm tra trạng thái và chuyển đổi môi trường

Để tự kiểm tra trạng thái đăng nhập, xem các lệnh mà máy chủ đang hỗ trợ hoặc chuyển đổi qua lại giữa nhiều hệ thống Studio trên terminal, chạy:

```bash
nb-studio whoami
nb-studio docs
nb-studio profile list
nb-studio profile use <profile-name>
nb-studio update
```

Xem danh sách đầy đủ các lệnh con và tùy chọn tại [Tài liệu tham khảo CLI nb-studio](../reference/cli.md). Nếu bạn muốn trao đổi trực tiếp trên trình duyệt với agent chạy trên runtime của đội, hãy dùng [My Sessions](runner-agent.md).
