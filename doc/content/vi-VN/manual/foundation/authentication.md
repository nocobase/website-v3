---
title: Xác thực
metaDescription: "Tìm hiểu các phương thức đăng nhập NocoBase hỗ trợ (mật khẩu, 2FA tích hợp sẵn, đăng nhập mạng xã hội, OIDC, Feishu/DingTalk/WeCom ở bản Professional, passkey và LDAP), cùng cách quản lý trực tuyến, đặt chính sách phiên và bảo vệ tài khoản cá nhân."
---

**Xác thực** xác minh ai đang truy cập ứng dụng của bạn. NocoBase hỗ trợ mật khẩu, xác thực hai yếu tố (2FA) tích hợp sẵn, đăng nhập mạng xã hội, đăng nhập một lần cho doanh nghiệp (OIDC), đăng nhập qua nền tảng làm việc (Feishu / Lark, DingTalk và WeCom, từ bản Professional), passkey và LDAP, kèm theo tự đăng ký, khôi phục mật khẩu qua email và quản lý phiên trên nhiều thiết bị. Những gì người dùng được xem và thao tác sau khi đăng nhập do [Vai trò và phân quyền](roles-and-permissions.md) quyết định, còn tài khoản thành viên được quản lý tại [Người dùng](users.md).

- **Lối vào quản trị**: **System settings › Authentication** (`/main/settings/authentication`)
- **Lối vào cá nhân**: **Personal settings › Account & security** (`/main/me/security`)
- **Phiên bản**: Đăng nhập bằng mật khẩu, xác thực hai yếu tố (2FA), đăng nhập mạng xã hội, đăng nhập một lần (OIDC), passkey, LDAP, đăng nhập bằng dòng lệnh và API key có từ bản Community trở lên. Đăng nhập bằng **Feishu / Lark, DingTalk và WeCom**, cùng thông báo qua chính các ứng dụng này, cần bản Professional trở lên.

## Các phương thức đăng nhập được hỗ trợ

| Nhóm | Phương thức bao gồm | Cách bật |
| --- | --- | --- |
| **Bật sẵn** | **Email và mật khẩu** (email hoặc tên đăng nhập), **Đăng nhập bằng dòng lệnh** (phê duyệt tại `/device` cho [CLI ứng dụng](cli-and-mcp.md)), **[API key](api-keys.md)** | Dùng được ngay và có thể bật/tắt trực tuyến (luôn phải giữ ít nhất một phương thức có thể đăng nhập độc lập) |
| **Tích hợp sẵn, cấu hình trực tuyến** | **Xác thực hai yếu tố (2FA)** (ứng dụng xác thực + mã dự phòng dùng một lần), **Đăng nhập mạng xã hội** (GitHub, Google, Microsoft, Apple, GitLab, Discord, Slack, WeChat, LINE), **Đăng nhập một lần (OIDC)** (Okta, Microsoft Entra ID, v.v.) | Bật hoặc thêm bằng **`+`** trong tab **Authenticators**; có hiệu lực ngay khi lưu, không cần khởi động lại |
| **Plugin cài sẵn** | **Passkey** (cài sẵn ở bản Community), **Feishu / Lark**, **DingTalk**, **WeCom** (cài sẵn từ bản Professional) | Kích hoạt plugin và khởi động lại, sau đó cấu hình trực tuyến trong tab **Authenticators** |
| **Theo nhu cầu** | **LDAP / Active Directory** (gán nhóm thư mục vào vai trò, kiểm tra kết nối), **Xác minh lại trước thao tác nhạy cảm** (mã SMS và xác nhận lần hai) | Cài plugin khi cần và nhờ coding agent tích hợp |

## Quản lý phương thức đăng nhập trực tuyến

**System settings › Authentication** có hai tab: **Authenticators** và **Sessions & security**. Tab **Authenticators** tập hợp mọi phương thức đăng nhập, với danh sách bên trái và phần cài đặt bên phải. Mọi thay đổi và thao tác bật/tắt đều có hiệu lực ngay, không ảnh hưởng đến thành viên đang đăng nhập.

![System settings › Authentication: 1 tab phương thức đăng nhập và phiên, 2 danh sách phương thức và nút thêm, 3 phần cài đặt với công tắc có hiệu lực ngay, 4 tab mật khẩu, đăng ký và khôi phục](https://static-docs.nocobase.com/v3/manual/foundation/authentication-two-pane-20261229-en.webp)

1. **Tab phương thức đăng nhập và phiên**: **Authenticators** quản lý mọi phương thức đăng nhập; **Sessions & security** điều chỉnh thời gian duy trì đăng nhập, nơi lưu phiên và giới hạn tần suất đăng nhập.
2. **Danh sách phương thức và nút `+`**: Dấu chấm bên cạnh mỗi mục cho biết phương thức đó đang bật hay tắt. Nhấn **`+`** phía trên danh sách để thêm đăng nhập mạng xã hội, OIDC, passkey hoặc nền tảng làm việc. Nếu plugin cài sẵn chưa được kích hoạt, trang sẽ hiện một dòng lệnh để sao chép. Phương thức do bạn tự thêm có thể xóa từ menu bên cạnh (nếu đang được một kênh thông báo sử dụng, hãy gỡ liên kết ở đó trước).
3. **Phần cài đặt và công tắc**: Công tắc ở trên cùng có hiệu lực ngay. Để tránh trường hợp không ai đăng nhập được, bạn không thể tắt hoặc xóa phương thức đăng nhập độc lập cuối cùng. Với OIDC và nền tảng làm việc, bạn có thể nhấn **Test connection** trước khi lưu, và trang cung cấp sẵn URL callback để sao chép.
4. **Chính sách email và mật khẩu**: Chọn **Email & password** để điều chỉnh ba tab: **Sign-in & password** (đăng nhập bằng tên đăng nhập, độ dài mật khẩu), **Registration & invitations** (tự đăng ký, đăng nhập ngay sau khi đăng ký, xác minh email) và **Password recovery** (khôi phục qua email và chọn dịch vụ gửi thư). Những mục bị khóa khi triển khai chỉ có thể xem.

- **Bật xác thực hai yếu tố (2FA)**: Chọn **Two-factor authentication** trong danh sách rồi bật công tắc. Có thể điều chỉnh **Name in the authenticator app** và **Trust devices for (days)** (`0–365`, mặc định `30`) nếu cần, không phải khởi động lại. Tính năng này không bắt buộc với tất cả mọi người: từng thành viên tự thiết lập trong **Account & security**. Đăng nhập bằng SSO, mạng xã hội, LDAP hoặc passkey không qua bước này.
- **Trang đăng nhập tự cập nhật**: Các dịch vụ bên thứ ba và passkey đang bật sẽ tự xuất hiện trên trang đăng nhập. Khi đã có phương thức khác và bạn tắt **Email & password**, biểu mẫu mật khẩu sẽ được ẩn đi.

## Đăng nhập bằng Feishu, DingTalk và WeCom

<span class="edition-badge professional" title="Có sẵn trong phiên bản Professional và Enterprise">Professional+</span>

Plugin Feishu / Lark, DingTalk và WeCom được cài sẵn trong bản Professional và Enterprise nhưng mặc định chưa kích hoạt.

### Kích hoạt và cấu hình trực tuyến

1. Chạy lệnh tương ứng với nền tảng của bạn trong thư mục ứng dụng (hoặc nhấn **`+`** trong **System settings › Authentication** rồi sao chép lệnh cho coding agent):

```bash
pnpm nocobase plugin register feishu    # Feishu / Lark
pnpm nocobase plugin register dingtalk  # DingTalk
pnpm nocobase plugin register wecom     # WeCom
```

2. Khởi động lại ứng dụng.
3. Quay lại **System settings › Authentication**, nhấn **`+`** và chọn nền tảng. Nhập thông tin xác thực và đăng ký URL callback theo hướng dẫn trên trang. Khi **Test connection** thành công, nhấn **Add and turn on**. Phương thức có hiệu lực ngay.

![Cấu hình Feishu / Lark trong System settings › Authentication: 1 kiểm tra kết nối và công tắc bật/tắt, 2 URL callback, 3 nền tảng và thông tin xác thực ứng dụng, 4 tự động đăng nhập trong ứng dụng khách](https://static-docs.nocobase.com/v3/manual/foundation/authentication-im-platform-20261229-en.webp)

### Quyền cần xin trên từng nền tảng

**Feishu / Lark**

Mở ứng dụng của bạn trong bảng điều khiển dành cho nhà phát triển Feishu / Lark, vào **Permissions & Scopes** và bật riêng quyền người dùng và quyền ứng dụng (hai loại quyền này độc lập với nhau). Sau mỗi lần thay đổi, hãy phát hành phiên bản mới và đặt phạm vi người được dùng ứng dụng:

| Quyền | Mã quyền | Bắt buộc | Mục đích |
| --- | --- | --- | --- |
| Đọc địa chỉ email của người dùng | `contact:user.email:readonly` | Có | Quyền người dùng; lưu địa chỉ email thật khi đăng nhập |
| Đọc user ID của người dùng | `contact:user.employee_id:readonly` | Khi mã định danh người dùng là `user_id` | Quyền người dùng; đọc `user_id` |
| Gửi tin nhắn với tư cách ứng dụng | `im:message:send_as_bot` | Khi gửi thông báo qua tin nhắn trực tiếp | Quyền ứng dụng; cần bật cả tính năng bot |
| Tìm user ID theo số điện thoại hoặc email | `contact:user.id:readonly` | Tùy chọn | Quyền ứng dụng; khi gửi thông báo, tìm thành viên chưa liên kết theo số điện thoại |

**DingTalk**

Mở ứng dụng của bạn trong bảng điều khiển dành cho nhà phát triển DingTalk và bật các quyền sau trong trang quản lý quyền. Đồng thời đặt phạm vi truy cập danh bạ và phạm vi hiển thị của ứng dụng, rồi phát hành phiên bản sau mỗi lần thay đổi:

| Quyền | Mã quyền | Bắt buộc | Mục đích |
| --- | --- | --- | --- |
| Đọc thông tin cá nhân trong danh bạ | `Contact.User.Read` | Có | Lấy tên, ảnh và email khi đăng nhập trên trình duyệt |
| Đọc thông tin thành viên | `qyapi_get_member` | Khi đăng nhập qua micro app hoặc gửi thông báo | Lấy chi tiết thành viên trong micro app và gửi thông báo đến tài khoản đã liên kết |
| Thông tin cá nhân như email | `fieldEmail` | Tùy chọn | Lấy địa chỉ email thật của người dùng mới khi đăng nhập qua micro app |
| Tìm thành viên theo số điện thoại | `qyapi_get_member_by_mobile` | Tùy chọn | Khi gửi thông báo công việc, tìm thành viên chưa liên kết theo số điện thoại |
| Số điện thoại nhân viên | `fieldMobile` | Tùy chọn | Dùng cùng quyền trên để tìm theo số điện thoại |

**WeCom**

Trong bảng điều khiển quản trị WeCom, mở ứng dụng tự tạo của bạn tại **App Management › Apps** và hoàn tất các thiết lập sau:

| Thiết lập / quyền | Bắt buộc | Mục đích |
| --- | --- | --- |
| Phạm vi hiển thị | Có | Giới hạn thành viên và phòng ban được đăng nhập và nhận tin nhắn từ ứng dụng |
| Địa chỉ IP tin cậy | Có | Cho phép IP đi ra của máy chủ (hoặc proxy); nếu thiếu, WeCom sẽ báo lỗi `60020` |
| Trường nhạy cảm (email, email doanh nghiệp, ảnh) | Tùy chọn | Lưu email và ảnh thật sau khi thành viên đồng ý, khi đăng nhập trong ứng dụng khách |
| Quyền tra cứu danh bạ | Tùy chọn | Khi gửi thông báo, tìm thành viên chưa liên kết theo số điện thoại hoặc email đã xác minh |

### Quy tắc chung

- **Nhiều ứng dụng và tự động đăng nhập**: Bạn có thể thêm nhiều phương thức cho cùng một nền tảng, nhưng mỗi nền tảng chỉ có một phương thức được tự động đăng nhập trong ứng dụng khách.
- **Người dùng mới và liên kết tài khoản**: Tại **New users**, chọn **Create a user** (mặc định; với DingTalk cần nhập thêm **CorpId** để chỉ thành viên trong tổ chức của bạn đăng nhập được) hoặc **Only linked users may sign in**. Tài khoản không bao giờ được tự động gộp theo địa chỉ email: thành viên hiện có cần đăng nhập bằng cách khác trước, rồi liên kết trong **Account & security**. Thay đổi tên phương thức hoặc các trường định danh chính sẽ làm mất các liên kết hiện có.
- **Dùng lại thông tin xác thực cho thông báo**: Sau khi cấu hình xong, bạn có thể thêm kênh tin nhắn trực tiếp Feishu, thông báo công việc DingTalk hoặc tin nhắn WeCom trong [Thông báo](notifications.md). Kênh này dùng chung thông tin xác thực nên không cần nhập lại khóa bí mật.

## Passkey

Đăng nhập bằng vân tay, khuôn mặt hoặc khóa bảo mật phần cứng thay cho mật khẩu. Tính năng này mặc định chưa bật, nên trước tiên hãy kích hoạt plugin:

1. Chạy trong thư mục ứng dụng:

```bash
pnpm nocobase plugin register auth-passkey
```

2. Khởi động lại ứng dụng.
3. Trong **System settings › Authentication**, nhấn **`+`**, thêm **Passkey** rồi bật lên.

![Cấu hình passkey trong System settings › Authentication: 1 phương thức Passkey, 2 công tắc bật/tắt, 3 tên hiển thị trên trình duyệt](https://static-docs.nocobase.com/v3/manual/foundation/authentication-passkey-20261229-en.webp)

- Trình duyệt chỉ hỗ trợ passkey qua HTTPS hoặc trên `localhost` (không hỗ trợ địa chỉ IP). Đăng nhập bằng passkey không yêu cầu mã xác thực hai yếu tố.
- Sau khi bật, thành viên có thể thêm, đổi tên hoặc xóa passkey của mình trong **Personal settings › Account & security**. Luôn phải giữ ít nhất một phương thức đăng nhập khác; passkey không thể là phương thức duy nhất.

Trang đăng nhập tự động hiển thị các phương thức đang bật (khi có từ ba lựa chọn bên thứ ba và passkey trở lên, chỉ biểu tượng được hiển thị):

![Trang đăng nhập: 1 biểu mẫu tài khoản và mật khẩu, 2 nút Feishu, DingTalk và WeCom, 3 đăng nhập bằng passkey](https://static-docs.nocobase.com/v3/manual/foundation/authentication-login-20261229-en.webp)

## Chính sách phiên và bảo mật

Quản lý phiên và việc bảo vệ đăng nhập tại **System settings › Authentication › Sessions & security**:

- **Phiên**: Điều chỉnh **Stay signed in for** (thời gian duy trì đăng nhập), **Refresh interval** (khoảng làm mới), **Stored in** (cơ sở dữ liệu hoặc chỉ bộ nhớ đệm) và **Cookie cache**.
- **Giới hạn tần suất đăng nhập**: Bật hoặc tắt giới hạn, đồng thời đặt **Time window** (khung thời gian) và **Requests per window** (số yêu cầu mỗi khung).
- **Khóa, cookie và tài khoản không thể đăng nhập**: Xem trạng thái khóa ký, mức độ an toàn của cookie và việc mã hóa token bên thứ ba, cùng số lượng **Disabled users** (người dùng bị vô hiệu hóa) và **Service accounts** (tài khoản dịch vụ).
- **Xác minh lại trước thao tác nhạy cảm**: Khi bật plugin xác minh, thành viên có thể được yêu cầu xác minh lại danh tính trước các thao tác rủi ro cao như xuất dữ liệu nhạy cảm hoặc vô hiệu hóa tài khoản quan trọng.

## Bảo mật cá nhân và thiết bị đang đăng nhập

Thành viên tự quản lý bảo mật của mình tại **Personal settings › Account & security** (`/main/me/security`):

- **Hồ sơ và mật khẩu**: Đổi tên hiển thị và mật khẩu, có thể chọn đăng xuất đồng thời khỏi các thiết bị khác.
- **Tài khoản đã liên kết**: Xem các tài khoản SSO doanh nghiệp, Feishu / DingTalk / WeCom và mạng xã hội có thể dùng, rồi liên kết hoặc hủy liên kết (không thể hủy cách đăng nhập duy nhất còn lại).
- **Xác thực hai yếu tố và passkey**: Xuất hiện sau khi quản trị viên bật. Thành viên quét mã QR bằng ứng dụng xác thực, lưu hoặc tạo lại mã dự phòng; hoặc nhấn **Add passkey** và làm theo hướng dẫn với vân tay, khuôn mặt, khóa màn hình hoặc khóa bảo mật.
- **Thiết bị đang đăng nhập**: Xem mọi phiên đang hoạt động trên trình duyệt và dòng lệnh, đăng xuất từng thiết bị hoặc dùng **Sign out of all other devices** để đăng xuất khỏi tất cả thiết bị khác.

![Personal settings › Account & security: 1 liên kết tài khoản bên thứ ba, 2 xác thực hai yếu tố, 3 quản lý passkey, 4 thiết bị đang đăng nhập](https://static-docs.nocobase.com/v3/manual/foundation/authentication-security-20261229-en.webp)

## Phân quyền quản trị

Trong [Vai trò và phân quyền](roles-and-permissions.md), quyền vào trang xác thực tách riêng với quyền **View** và **Configure** (nhạy cảm) đối với phần cài đặt. Cả hai chỉ có hiệu lực trong phiên trình duyệt đã đăng nhập; API key sẽ bị từ chối.

## Nhờ coding agent thiết lập xác thực

```prompt
Kích hoạt plugin Feishu và passkey đã cài sẵn, sau đó cho tôi biết cần cấu hình gì tiếp theo trong trang quản trị.
```

```prompt
Kết nối Active Directory của công ty để đăng nhập, gán nhóm Sales-East vào vai trò nhân viên kinh doanh và giữ đăng nhập bằng mật khẩu làm phương án dự phòng.
```

## Tài liệu liên quan

- Quản lý tài khoản thành viên, gửi lời mời và thu hồi phiên với tư cách quản trị viên: [Người dùng](users.md)
- Cấu hình gửi email và các kênh thông báo Feishu, DingTalk, WeCom: [Thông báo](notifications.md)
- Cấp thông tin xác thực cho script và tích hợp: [API key](api-keys.md)
- Hướng dẫn cấu hình và mở rộng xác thực dành cho nhà phát triển: [Phát triển › Xác thực](../../develop/app/server/authentication.md)
