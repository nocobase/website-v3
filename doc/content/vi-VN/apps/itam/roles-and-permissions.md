---
title: "Vai trò và phân quyền"
description: "Các vai trò tích hợp sẵn của NocoITAM, phạm vi thao tác của từng vai trò, các quy tắc nghiệp vụ chung cùng cách thêm thành viên và điều chỉnh quyền hạn cho vai trò."
---

NocoITAM chỉ cấp tài khoản đăng nhập cho đội CNTT. Nhân viên công ty là các bản ghi nhân sự trong sổ tài sản: họ có thể nắm giữ thiết bị, suất bản quyền và vật tư tồn kho nhưng không đăng nhập vào hệ thống. Phạm vi xem và thao tác của mỗi người trong NocoITAM phụ thuộc vào vai trò được gán; một người có thể giữ nhiều vai trò và quyền hạn sẽ được cộng gộp.

| Vai trò | Phạm vi thao tác |
| --- | --- |
| **System administrator** | Toàn quyền: mọi cài đặt hệ thống, người dùng và vai trò, cùng dịch vụ model, kỹ năng và mức sử dụng trong **System settings › AI**. Chỉ vai trò này mới được xóa thiết bị và có thể xóa bản ghi bất kể trạng thái nghiệp vụ (miễn là không còn bản ghi khác phụ thuộc vào nó). |
| **IT Asset Manager** | Thực hiện mọi nghiệp vụ trên sổ tài sản, bao gồm phê duyệt đơn mua hàng, thanh lý và xóa bản ghi. |
| **IT Support** | Tương tự IT Asset Manager, nhưng không được phê duyệt hoặc xóa bản ghi. |

IT Support và IT Asset Manager có thể mở cùng các trang như nhau. Cả hai vai trò đều xem được chi phí và khóa sản phẩm (product key), bảo trì dữ liệu danh mục và nhân sự (bao gồm đánh dấu nhân sự đã nghỉ việc), xem báo cáo, tác vụ định kỳ và cài đặt nghiệp vụ, đồng thời chỉnh sửa hướng dẫn nghiệp vụ cũng như bật/tắt các agent. Tài khoản quản trị viên tạo ra khi cài đặt (`nocobase`) cũng được gán sẵn vai trò IT Asset Manager để tài khoản đầu tiên của hệ thống mới có thể được chọn làm người phê duyệt hoặc người phụ trách.

Người dùng không có vai trò nào vẫn đăng nhập được nhưng sẽ không thấy bất kỳ dữ liệu nào trong sổ tài sản.

Bất kể vai trò là gì, mọi người đều tuân theo các quy tắc sau:

- Mỗi đơn mua hàng, phiếu thanh lý hoặc phiếu sửa chữa do **người phụ trách** thúc đẩy xử lý: chỉ người phụ trách mới có thể hoàn tất hoặc bàn giao phiếu cho người khác.
- Chỉ những người phê duyệt được chỉ định trong yêu cầu mới có quyền phê duyệt; các đề xuất của [Approval assistant](approval-review.md) cũng chỉ hiển thị cho người phê duyệt.
- Khi chọn người phụ trách hoặc người phê duyệt, danh sách chỉ hiển thị các tài khoản có vai trò nghiệp vụ như IT Asset Manager hoặc IT Support và chưa nghỉ việc.
- Khi một nhân sự được đánh dấu đã nghỉ việc, tài khoản người dùng liên kết với họ sẽ tự động bị vô hiệu hóa, và được khôi phục lại nếu hủy trạng thái nghỉ việc. Tài khoản quản trị viên hệ thống cuối cùng và tài khoản của chính bạn sẽ không bao giờ bị vô hiệu hóa.

**Thêm thành viên và gán vai trò**

1. Mở **System settings › Users** và nhấn **New user**; hoặc nhấn **Invite users** rồi nhập các địa chỉ email. Mỗi địa chỉ sẽ nhận một liên kết tạo tài khoản có hiệu lực trong 7 ngày.
2. Chọn các vai trò cho thành viên đó ngay trên biểu mẫu.
3. Nếu thành viên này cũng là một nhân sự trong sổ tài sản, hãy điền trường **Linked user account** trên hồ sơ nhân sự của họ để ghép nối nhân sự với tài khoản.

Tính năng tự đăng ký tài khoản được tắt theo mặc định.

**Điều chỉnh quyền hạn của vai trò**

Mở **System settings › Roles & permissions** và chỉnh sửa vai trò. Với mỗi vai trò, bạn có thể thiết lập:

- Các trang được phép mở, sắp xếp theo cấu trúc menu.
- Các thao tác nghiệp vụ được phép thực hiện, liệt kê theo đối tượng: ví dụ cấp phát, thu hồi, luân chuyển, cho mượn, giữ chỗ, hiệu chỉnh trạng thái và xuất dữ liệu thiết bị; gửi duyệt, phê duyệt, đặt hàng và nhận hàng cho đơn mua hàng; gán suất bản quyền và xem khóa bản quyền phần mềm; đánh dấu nhân sự nghỉ việc.
- Các mục cấu hình được phép sử dụng, chẳng hạn như cài đặt nghiệp vụ và tác vụ định kỳ.

Quyền mở trang được thiết lập tách biệt với quyền thao tác trên bản ghi. Ẩn một trang không làm mất quyền thao tác: mọi API đều tự kiểm tra phân quyền độc lập.

Hai vai trò nghiệp vụ chỉ được tạo một lần duy nhất lúc cài đặt và mọi chỉnh sửa của bạn đều được giữ nguyên; khi nâng cấp, các trang mới bổ sung ở phiên bản mới sẽ được tự động thêm vào cả hai vai trò.

> [!NOTE]
> Không nên gán các vai trò nghiệp vụ cho mọi người dùng đã đăng nhập để tiện sử dụng, và không mở rộng quyền cho vai trò Member tích hợp sẵn của nền tảng. Khi ai đó cần quyền truy cập, hãy gán vai trò rõ ràng cho họ trong mục Users.
