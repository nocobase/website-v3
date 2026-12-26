---
title: Thông báo
metaDescription: Cấu hình dịch vụ email SMTP và Resend, thông báo đẩy Web Push qua HTTPS và các kênh webhook Feishu/DingTalk trong tệp config.yml của Studio.
---

Studio thông báo cho những thành viên liên quan ngay khi nhiệm vụ chuyển sang giai đoạn review, agent đặt câu hỏi hoặc cần phê duyệt để quá trình cộng tác không bị gián đoạn. Ngoài nhắc việc tích hợp sẵn trong ứng dụng, các kênh gửi email, Web Push và bot nhóm đều được cấu hình phía máy chủ trong tệp `config.yml`:

| Kênh | Cấu hình máy chủ cần thiết | Phù hợp cho |
| --- | --- | --- |
| Nhắc việc trong ứng dụng | Không cần | Bộ đếm **My tasks**, âm báo và thông báo trên màn hình trình duyệt |
| Email | `app.publicOrigin` và `mailers` trong `config.yml` | Email mời thành viên và quy trình đặt lại mật khẩu |
| Web Push | HTTPS, `app.publicOrigin` và `push` trong `config.yml` | Gửi nhắc việc cho nhiệm vụ và phiên làm việc ngay cả khi trình duyệt đã đóng hoặc điện thoại đang khóa màn hình |

Để xem hướng dẫn bật âm báo, thông báo máy tính và đăng ký nhận thông báo đẩy trên điện thoại hoặc trình duyệt máy tính trong **Account settings › Notifications**, xem [Thành viên và vai trò](members-and-roles.md#personal-settings).

![Bật cảnh báo và đăng ký thiết bị trong phần tùy chọn thông báo](https://static-docs.nocobase.com/studio-en-notifications-20261111-normal-2x.webp)

<span id="invitation-email"></span>

## Cấu hình dịch vụ email

Để gửi email mời thành viên và email đặt lại mật khẩu, bạn cần cấu hình đồng thời cả địa chỉ công khai `app.publicOrigin` (gồm giao thức, tên miền và cổng nếu có — không kèm `/main`) lẫn dịch vụ gửi mail trong mục `mailers` của `config.yml`. Nếu chỉ cấu hình `mailers` mà thiếu `app.publicOrigin`, Studio sẽ không gửi email, tuy nhiên quản trị viên vẫn có thể sao chép thủ công liên kết mời từ hộp thoại mời thành viên.

### Ví dụ cấu hình SMTP

```yaml
app:
  publicOrigin: https://studio.example.com

mailers:
  default: system
  system:
    provider: smtp
    host: smtp.example.com
    port: 587
    secure: false
    auth:
      user: notifications@example.com
      pass: replace-with-smtp-password
    from: "Studio <notifications@example.com>"

auth:
  emailAndPassword:
    enabled: true
    autoSignIn: false
    disableSignUp: true
  passwordReset:
    enabled: true
```

- Đảm bảo `port`, chế độ TLS (`secure`) và địa chỉ người gửi (`from`) khớp với yêu cầu của nhà cung cấp email.
- Trên môi trường production, hãy truyền mật khẩu SMTP qua biến môi trường `MAILERS_SYSTEM_PASSWORD`. Xem danh sách đầy đủ các biến môi trường ghi đè tại [Tài liệu tham khảo cấu hình](../reference/config.md).

### Ví dụ cấu hình Resend

Để dùng Resend thay cho SMTP, thay mục `mailers` bằng cấu hình sau (không trộn các trường của SMTP vào mailer dùng Resend):

```yaml
mailers:
  default: system
  system:
    provider: resend
    apiKey: replace-with-resend-api-key
    from: "Studio <notifications@example.com>"
```

Cả email mời thành viên và email đặt lại mật khẩu đều mặc định dùng `mailers.default`. Nếu muốn định tuyến chúng qua hai mailer riêng biệt, hãy thiết lập `users.invitations.mailer` và `auth.passwordReset.mailer` trong `config.yml`.

### Áp dụng và kiểm tra gửi email

Lưu `config.yml`, đảm bảo người dùng chạy container có quyền đọc tệp, sau đó tạo lại container Studio:

```bash
docker compose up -d --force-recreate studio
```

Kiểm tra cả hai luồng email:

1. Mở **Settings › Members & permissions › Members** và gửi lời mời tới một hộp thư thử nghiệm. Xác nhận email đã tới nơi và liên kết bên trong trỏ đúng URL của Studio.
2. Đăng xuất, nhấp **Forgot password** trên trang đăng nhập và xác nhận bạn nhận được email đặt lại mật khẩu cũng như đặt được mật khẩu mới.

> [!NOTE]
> Thông báo **Submitted** trên giao diện chỉ xác nhận Studio đã tiếp nhận yêu cầu — không đảm bảo thư đã vào hộp thư đến. Nếu không nhận được email, hãy kiểm tra cấu hình xác thực người gửi, thư mục spam và nhật ký máy chủ; tuyệt đối không chia sẻ công khai các đoạn nhật ký có chứa mật khẩu hoặc liên kết đặt lại mật khẩu.

## Cấu hình Web Push

Web Push sử dụng giao thức VAPID tiêu chuẩn để thành viên vẫn nhận được nhắc nhở cần xử lý ngay cả khi đã đóng thẻ trình duyệt hoặc khóa màn hình điện thoại. Cần đáp ứng hai điều kiện tiên quyết:

1. **Vận hành Studio qua HTTPS**: `app.publicOrigin` phải là một địa chỉ `https://` có thể truy cập từ bên ngoài. Các địa chỉ mạng nội bộ dùng `http://` thuần không thể đăng ký nhận thông báo đẩy (`localhost` chỉ dùng được khi phát triển cục bộ).
2. **Cấu hình khóa bí mật VAPID cố định và địa chỉ liên hệ**: Tạo một khóa bí mật P-256 dài 32 byte (mã hóa dạng base64url hoặc 64 ký tự thập lục phân), đặt `push.privateKey` trong `config.yml` (hoặc truyền qua `WEB_PUSH_PRIVATE_KEY`) và đặt `push.contact` là email vận hành (`mailto:`) hoặc URL HTTPS.

```yaml
push:
  privateKey: replace-with-32-byte-p256-private-key
  contact: mailto:admin@example.com
  # Proxy tùy chọn nếu máy chủ của bạn cần proxy để kết nối tới cổng push của trình duyệt:
  # proxyUrl: socks5://proxy.example.com:1080
```

Nếu không có `push.privateKey`, thành viên sẽ không thể đăng ký thiết bị trong phần cài đặt thông báo. Khi đã bật, trình duyệt di động và máy tính hỗ trợ cài đặt ra màn hình chính (PWA) cũng sẽ hiển thị số lượng mục chờ xử lý trên biểu tượng ứng dụng. Thành viên có thể gửi thử một thông báo đẩy từ **Account settings › Notifications** để kiểm tra kết nối tới cổng push.

> [!WARNING] Bảo vệ khóa bí mật push
> Thay đổi `push.privateKey` sẽ làm mất hiệu lực toàn bộ đăng ký thiết bị hiện có và buộc tất cả thành viên phải đăng ký lại. Hãy lưu trữ và sao lưu khóa này cùng với `secrets.keys`, đồng thời không bao giờ commit vào kho mã nguồn.

## Bot nhóm và các kênh khác

Bên cạnh kênh trong ứng dụng tích hợp sẵn (`type: in-app`) và kênh email (`type: email`), mục `notification.channels` trong `config.yml` còn hỗ trợ webhook bot nhóm của Feishu (`feishu-webhook`) và DingTalk (`dingtalk-webhook`):

```yaml
notification:
  channels:
    inbox:
      type: in-app
    # Cấu hình mailers không tự động tạo kênh thông báo email; hãy khai báo tường minh nếu cần:
    # system-email:
    #   type: email
    #   mailer: system
    # ops-feishu:
    #   type: feishu-webhook
    #   webhookUrl: https://open.feishu.cn/open-apis/bot/v2/hook/replace-with-token
    # ops-dingtalk:
    #   type: dingtalk-webhook
    #   webhookUrl: https://oapi.dingtalk.com/robot/send?access_token=replace-with-token
```

Các cảnh báo cộng tác tích hợp sẵn của Studio mặc định dùng nhắc việc trong ứng dụng, email và Web Push. Xem [Tài liệu tham khảo cấu hình](../reference/config.md) để tra cứu cấu trúc đầy đủ khi kết nối các kênh tùy chỉnh hoặc mở rộng.
