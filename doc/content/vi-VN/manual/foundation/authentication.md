---
title: Xác thực
metaDescription: "Tìm hiểu các phương thức đăng nhập NocoBase hỗ trợ (mật khẩu, Enterprise SSO, đăng nhập mạng xã hội, 2FA, passkey, CLI, API keys), cùng tự đăng ký, khôi phục mật khẩu, bảo mật phiên và quản lý thiết bị."
---

**Xác thực** xác minh danh tính người truy cập và mở rộng liền mạch từ đăng nhập mật khẩu có sẵn sang Enterprise SSO, đăng nhập mạng xã hội, xác thực hai yếu tố (2FA) và passkey, đi kèm tính năng tự đăng ký, đặt lại mật khẩu qua email và kiểm soát phiên trên nhiều thiết bị. Quyền truy cập sau khi đăng nhập được quản lý tại [Vai trò và phân quyền](roles-and-permissions.md), còn vòng đời tài khoản do [Người dùng](users.md) phụ trách.

- **Lối vào quản trị**: **System settings › Authentication** (`/main/settings/authentication`)
- **Lối vào cá nhân**: **Personal settings › Account & security** (`/main/me/security`)

## Các phương thức đăng nhập được hỗ trợ

| Nhóm | Phương thức bao gồm | Cách bật |
| --- | --- | --- |
| **Có sẵn** | **Email/tên đăng nhập & mật khẩu**, **Đăng nhập thiết bị CLI** (phê duyệt qua trình duyệt tại `/device` cho [CLI ứng dụng](cli-and-mcp.md)), **[API keys](api-keys.md)** | Sẵn sàng dùng ngay |
| **Theo nhu cầu** | **Enterprise SSO** (Feishu, DingTalk, WeCom, Okta, Microsoft Entra ID và các nhà cung cấp OIDC / SAML khác), **LDAP / Active Directory** (ánh xạ vai trò và kiểm tra kết nối tích hợp), **Đăng nhập mạng xã hội** (Google, GitHub, Microsoft), **Xác thực hai yếu tố (2FA)** (ứng dụng tạo mã OTP + mã khôi phục dùng một lần), **Passkeys** (vân tay, khuôn mặt và khóa bảo mật phần cứng) | Nhờ coding agent thêm cấu hình/code rồi triển khai lại (2FA và passkeys cần chạy thêm migration) |

![System settings › Authentication: 1 các tab phương thức và chính sách, 2 phương thức có sẵn và theo nhu cầu, 3 tóm tắt trang đăng nhập đang bật](https://static-docs.nocobase.com/v3/manual/foundation/authentication-methods-v2.webp)

1. **Các tab phương thức và chính sách**: Xem trạng thái đăng nhập tại **Sign-in methods**, và điều chỉnh trực tuyến **Registration**, **Password & recovery** cùng **Sessions & security** (những mục bị khóa bởi biến môi trường hoặc cấu hình triển khai sẽ hiển thị ở chế độ chỉ đọc).
2. **Phương thức có sẵn và theo nhu cầu**: Hiển thị trạng thái và nguồn cấu hình của từng phương thức; nhấn **How to enable** hoặc **Add provider** để sao chép sẵn một prompt giao cho coding agent.
3. **Tóm tắt trang đăng nhập đang áp dụng**: Xem trước chính xác biểu mẫu và các nút đăng nhập bên thứ ba sẽ hiển thị trên màn hình đăng nhập trước khi đưa vào vận hành.

## Chính sách đăng ký, khôi phục mật khẩu và phiên làm việc

- **Đăng ký (Registration)**: Bật/tắt tự đăng ký, tự động đăng nhập sau khi đăng ký, xác minh email và chọn kênh email trong [Thông báo](notifications.md) dùng để gửi lời mời và thư xác minh.
- **Mật khẩu và khôi phục (Password & recovery)**: Đặt độ dài mật khẩu tối thiểu/tối đa và bật **Reset password by email** cùng dịch vụ gửi mail tương ứng.
- **Phiên và bảo mật (Sessions & security)**: Cấu hình thời hạn phiên, chu kỳ làm mới, nơi lưu phiên (cơ sở dữ liệu hoặc chỉ bộ nhớ đệm), giới hạn tần suất đăng nhập, đồng thời theo dõi số tài khoản bị vô hiệu hóa và tài khoản dịch vụ. Hệ thống cũng hỗ trợ **xác thực lại cho thao tác nhạy cảm**, yêu cầu người dùng xác minh lại danh tính trước khi xuất dữ liệu, vô hiệu hóa tài khoản hoặc thay đổi thiết lập bảo mật rủi ro cao.

## Bảo mật cá nhân và thiết bị đang đăng nhập

Tại **Personal settings › Account & security** (`/main/me/security`), mỗi thành viên có thể đổi mật khẩu (tùy chọn đăng xuất các thiết bị khác), xem và thu hồi các phiên trình duyệt hoặc CLI đang hoạt động, cũng như liên kết hoặc hủy liên kết tài khoản SSO/mạng xã hội khi tính năng này được bật.

![Personal settings › Account & security hiển thị mục đổi mật khẩu và danh sách thiết bị đang đăng nhập](https://static-docs.nocobase.com/v3/manual/foundation/authentication-security-v2.webp)

## Phân quyền quản trị

Trong [Vai trò và phân quyền](roles-and-permissions.md), quyền quản trị xác thực tách riêng quyền vào trang với hai quyền `authentication.settings` **View** và **Configure** (nhạy cảm); cả hai đều yêu cầu phiên đăng nhập trên trình duyệt và từ chối API keys.

## Yêu cầu coding agent tích hợp SSO hoặc 2FA

```prompt
Thêm đăng nhập Feishu SSO cho ứng dụng này. Chỉ cho phép những thành viên đã được mời sẵn trong Users liên kết và đăng nhập (không tự động tạo tài khoản mới), đồng thời hiển thị nút đăng nhập bằng Feishu trên trang đăng nhập.
```

## Tài liệu liên quan

- Quản lý tài khoản, lời mời và thu hồi phiên từ phía quản trị: [Người dùng](users.md)
- Cấu hình gửi email cho lời mời và đặt lại mật khẩu: [Thông báo](notifications.md)
- Cấp khóa giới hạn phạm vi cho script và tích hợp: [API keys](api-keys.md)
- Cấu hình quyền truy cập trang, thao tác nghiệp vụ và phạm vi dữ liệu sau khi đăng nhập: [Vai trò và phân quyền](roles-and-permissions.md)
- Tài liệu dành cho nhà phát triển: [Phát triển › Xác thực](../../develop/app/server/authentication.md)
