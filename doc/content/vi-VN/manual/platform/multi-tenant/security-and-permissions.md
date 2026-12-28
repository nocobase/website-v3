---
title: Bảo mật & phân quyền
metaDescription: "Tăng cường bảo mật đăng nhập cho bảng điều khiển Nền tảng đa khách thuê NocoBase và quản trị đội ngũ nhà cung cấp bằng năm vai trò định sẵn, cô lập theo phạm vi tenant và nhật ký kiểm toán 180 ngày."
minimumEdition: enterprise
---

Quản trị viên hệ thống thiết lập chính sách bảo mật cho toàn bộ bảng điều khiển tại **System settings › Login & security**, đồng thời quản lý vai trò của đội ngũ vận hành và lịch sử kiểm toán tại **Accounts**, **Roles & permissions** và **Logs**.

## Chính sách đăng nhập và bảo mật

Mở **System settings › Login & security** để áp dụng các biện pháp kiểm soát bảo mật chung cho toàn bộ bảng điều khiển nhà cung cấp (mọi thay đổi có hiệu lực ngay trên các yêu cầu tiếp theo):

![Trang System settings › Login & security của Nền tảng đa khách thuê hiển thị trạng thái 2FA, quy tắc và thời hạn mật khẩu, khóa tài khoản, thời gian chờ phiên không hoạt động và danh sách IP cho phép](https://static-docs.nocobase.com/v3/manual/platform/multi-tenant-security.webp)

- **Xác thực hai yếu tố (TOTP)**: Thành viên tự bật 2FA trong **Personal settings**; quản trị viên có thể đặt lại thiết bị bị mất ngay từ **Accounts**.
- **Quy tắc & thời hạn mật khẩu**: Yêu cầu độ dài tối thiểu và các nhóm ký tự (chữ hoa, chữ thường, chữ số, ký tự đặc biệt). Khi đặt **thời hạn hiệu lực (theo ngày)**, người dùng buộc phải đổi mật khẩu đã hết hạn trước khi tiếp tục làm việc (`0` để tắt tính năng hết hạn).
- **Khóa tài khoản & hết phiên khi không hoạt động**: Mặc định khóa tài khoản trong **30 phút** sau **5 lần đăng nhập sai liên tiếp** (tính chung cả đăng nhập bằng tên tài khoản và email; quản trị viên có thể mở khóa sớm). Thiết lập **thời gian không hoạt động tối đa (theo giờ)** sẽ tự động thu hồi các phiên nhàn rỗi trên mọi thẻ trình duyệt.
- **Danh sách IP cho phép truy cập bảng điều khiển**: Để trống nếu cho phép tất cả địa chỉ, hoặc nhập các địa chỉ IPv4/IPv6 hay dải CIDR ngăn cách bằng dấu phẩy (luôn nhớ đưa địa chỉ hiện tại của chính bạn vào danh sách).

## Tài khoản đội ngũ và vai trò

Quản lý nhân sự phía nhà cung cấp tại **Accounts** (hỗ trợ nhập hàng loạt bằng CSV và đặt ngày hết hạn cho tài khoản tạm thời; việc vô hiệu hóa một thành viên nghỉ việc sẽ lập tức thu hồi quyền truy cập vào cả nền tảng lẫn mọi tenant; **để trống vai trò nền tảng** đối với tài khoản quản trị viên tenant của khách hàng), và phân công trách nhiệm trong **Roles & permissions**.

Năm vai trò định sẵn tương ứng với các nhóm vận hành phổ biến, có thể gán trực tiếp hoặc nhân bản để tùy chỉnh:

| Vai trò định sẵn | Người đảm nhiệm thường gặp | Phạm vi công việc chính |
| --- | --- | --- |
| **Operations** | Chăm sóc khách hàng / vận hành kinh doanh | Cấp phát tenant, điều chỉnh portal và giới hạn người dùng, gia hạn giấy phép, quản lý quản trị viên tenant |
| **Release** | Quản lý sản phẩm / quản lý phát hành | Tải lên và phát hành phiên bản ứng dụng, quản lý gói portal, thực hiện nâng cấp/rollback tenant |
| **SRE / Ops** | Kỹ sư hạ tầng | Quản lý nút triển khai, cảnh báo và sao lưu/khôi phục |
| **Support** | Hỗ trợ khách hàng | Kiểm tra các tenant được phân công và vào phiên xử lý sự cố chỉ đọc có ghi nhận kiểm toán |
| **Vendor support** | Hỗ trợ bên ngoài tạm thời | Xử lý sự cố chỉ đọc có giới hạn thời gian (nên kết hợp với ngày hết hạn tài khoản) |

- **Phạm vi tenant được thao tác**: Ngoài quyền trên menu và thao tác, mỗi vai trò còn quy định **được thao tác trên những tenant nào** — **All tenants** (bắt buộc nếu cần tạo tenant mới), **Specific applications** (chỉ giới hạn trong một dòng sản phẩm), hoặc **Specific tenants** (chỉ các khách hàng được giao cho kỹ sư hỗ trợ đó). Dùng **Permissions by user** để kiểm tra quyền thực tế tổng hợp của bất kỳ thành viên nào.
- **Nhật ký kiểm toán 180 ngày**: **Logs** lưu giữ 180 ngày lịch sử đăng nhập và thao tác vận hành (cấp phát, gia hạn, chỉnh sửa giấy phép, nâng cấp và phiên xử lý sự cố), kèm bộ lọc và xuất dữ liệu.

## Tài liệu liên quan

- Quay lại tổng quan kiến trúc đa khách thuê và lộ trình đọc 7 bước: [Đa khách thuê](overview.md)
- Thực hiện tra cứu chỉ đọc có lưu vết và quản lý vòng đời khách thuê: [Quản lý tenant](tenants.md)
- Quản lý lịch sao lưu, khôi phục và chính sách cảnh báo gom nhóm: [Sao lưu & cảnh báo](backups-and-alerts.md)
