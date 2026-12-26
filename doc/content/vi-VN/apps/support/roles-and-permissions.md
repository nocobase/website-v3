---
title: "Vai trò và phân quyền"
description: "Phạm vi quyền hạn của hai vai trò Agent và Supervisor trong NocoSupport, cách gán vai trò cho thành viên, sự khác biệt giữa tài khoản cổng khách hàng và tài khoản nhân viên, cùng cách vô hiệu hóa và xóa tài khoản."
---

NocoSupport đi kèm hai vai trò nghiệp vụ: **Agent** xử lý ticket và khách hàng, còn **Supervisor** có thêm quyền quản lý cài đặt, trang Agent và Insights. Thành viên mới không tự động được cấp vai trò; quản trị viên cần gán vai trò cho từng người một cách tường minh.

## Hai vai trò mặc định

| Phạm vi thao tác | Agent | Supervisor |
| --- | --- | --- |
| Xem, tạo và xử lý mọi ticket; phản hồi, viết ghi chú, gộp ticket | ✓ | ✓ |
| Phân công ticket cho người khác | | ✓ |
| Xóa ticket (chỉ các ticket do nhân viên nhập và chưa có phê duyệt) | | ✓ |
| Xem, tạo và chỉnh sửa công ty, liên hệ; cấp quyền truy cập cổng khách hàng cho liên hệ | ✓ | ✓ |
| Xóa công ty và liên hệ | | ✓ |
| Xem các dịch vụ mà một công ty đã mua | ✓ | ✓ |
| Thêm, thay đổi và xóa các dịch vụ mà một công ty đã mua | | ✓ |
| Tạo tác vụ; xử lý các tác vụ do mình phụ trách hoặc tạo ra | ✓ | ✓ |
| Xử lý và xóa mọi tác vụ | | ✓ |
| Gửi yêu cầu phê duyệt; xóa các bản nháp của chính mình | ✓ | ✓ |
| Xem và quyết định mọi yêu cầu phê duyệt | | ✓ |
| Xử lý email chờ xử lý và yêu cầu từ biểu mẫu web | ✓ | ✓ |
| Đọc kho tri thức và đề xuất chỉnh sửa | ✓ | ✓ |
| Chỉnh sửa và quản lý kho tri thức, quản lý tài liệu ngoài và trung tâm trợ giúp | | ✓ |
| [Insights](insights.md), [trang Agent](agents.md), chạy đánh giá | | ✓ |
| [Cấu hình nghiệp vụ](settings.md): danh mục dịch vụ, thẻ, quy tắc phân công, kết nối, Ticket push | | ✓ |
| [Quy tắc ticket](ticket-rules.md) | | ✓ |

Liên kết nhóm chat là công việc hằng ngày và có thể được cấp riêng cho vai trò Agent mà không cần cấp quyền thiết lập kết nối.

<span id="assign-roles"></span>
## Gán vai trò

NocoSupport không có chức năng tự đăng ký. Quản trị viên tạo tài khoản hoặc gửi lời mời tại **System settings › Users**, sau đó gán vai trò **Agent** hoặc **Supervisor** cho từng người. Trang này hiển thị tài khoản nhân viên và tài khoản khách hàng ở các tab riêng biệt. Một người có thể có nhiều vai trò và các quyền hạn sẽ được cộng dồn.

Để thay đổi quyền hạn của một vai trò hoặc tạo vai trò mới, hãy vào **System settings › Roles & permissions**. Trình chỉnh sửa vai trò liệt kê các thao tác và phạm vi dữ liệu cho từng đối tượng nghiệp vụ (ticket, công ty, tác vụ, v.v.), cùng danh sách các trang mà từng vai trò được phép mở.

> [!NOTE]
> Không cấp các vai trò nghiệp vụ cho "tất cả người dùng đã đăng nhập" và không mở rộng vai trò thành viên tích hợp sẵn của nền tảng. Bỏ chọn một quyền trong một vai trò sẽ không thu hồi lại quyền đó nếu vai trò khác vẫn đang cấp.

## Tài khoản khách hàng

Liên hệ khách hàng đăng nhập vào [cổng khách hàng](customer-portal.md). Đội của bạn mở tài khoản cho họ ngay trên bản ghi liên hệ, và tài khoản này không có bất kỳ quyền nhân viên nào: họ chỉ thấy ticket của riêng mình, cộng thêm ticket của đồng nghiệp khi công ty bật tùy chọn "Share tickets". Tài khoản khách hàng không thể mở các trang dành cho đội của bạn, và nếu tài khoản nhân viên mở cổng khách hàng thì sẽ chỉ thấy thông báo "This page is for customers".

Không thể xóa tài khoản cổng khách hàng của liên hệ; bạn chỉ có thể tắt **Portal sign-in** trên bản ghi liên hệ đó.

## Vô hiệu hóa và xóa tài khoản thành viên

Khi một thành viên rời khỏi đội, hãy vô hiệu hóa tài khoản của họ tại **System settings › Users**.

Để xóa một tài khoản, hãy chọn **Delete** trong menu của dòng tương ứng. Hệ thống sẽ từ chối xóa nếu người đó vẫn còn công việc đứng tên mình, chẳng hạn như ticket đang mở, tác vụ chưa hoàn thành, công ty, liên hệ hoặc yêu cầu phê duyệt đang chờ; hãy chuyển giao các mục này cho người khác trước.
