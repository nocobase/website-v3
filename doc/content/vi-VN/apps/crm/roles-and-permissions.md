---
title: "Vai trò và phân quyền"
description: "Các vai trò tích hợp sẵn trong NocoCRM, phạm vi xem và thao tác của từng vai trò, cùng cách quản trị viên gán và điều chỉnh vai trò."
---

Phạm vi dữ liệu mà một người có thể xem và thao tác trong NocoCRM phụ thuộc vào vai trò của họ. Một người có thể có nhiều vai trò và các quyền hạn sẽ được cộng dồn lại.

## Các vai trò tích hợp sẵn

| Vai trò | Bản ghi | Năng lực bán hàng |
| --- | --- | --- |
| **Salesperson** | Xem tất cả bản ghi, tạo bản ghi, chỉnh sửa các bản ghi mình phụ trách. Chỉ có thể xóa bản nháp phê duyệt và các yêu cầu đã rút lại của chính mình. | **Send WhatsApp messages** |
| **Sales manager** | Xem và chỉnh sửa tất cả bản ghi. Xóa các bản ghi do mình tạo. | **Assign records to others**, **Decide approvals**, **Export records**, **Send WhatsApp messages** |
| **System administrator** | Toàn bộ, bao gồm tất cả các cài đặt. | Tất cả |

**Bản ghi** bao gồm việc xem, tạo, chỉnh sửa và xóa khách hàng tiềm năng, cơ hội, công ty, liên hệ, tác vụ và phê duyệt; **Năng lực bán hàng** là các thao tác được cấp quyền riêng biệt so với quyền trên bản ghi.

Cả hai vai trò bán hàng đều có thể mở mọi trang CRM, email và WhatsApp, nhưng không mở được System settings. Người không có vai trò bán hàng vẫn có thể đăng nhập nhưng sẽ không thấy bất kỳ dữ liệu CRM nào.

Bất kể vai trò là gì, phân tích của Approval review chỉ hiển thị cho những người phê duyệt nhận được yêu cầu, và chuẩn bị tác vụ của Task preparation chỉ hiển thị cho người phụ trách và những người tham gia tác vụ đó.

<span id="add-members-and-assign-roles"></span>
## Thêm thành viên và gán vai trò

1. Mở **System settings › Users** rồi chọn **New user**, hoặc chọn **Invite users** để gửi liên kết mời có hiệu lực trong 7 ngày.
2. Chọn các vai trò cho thành viên đó trong biểu mẫu người dùng.

Người dùng không thể tự đăng ký tài khoản. Không thể xóa người vẫn đang phụ trách, đã tạo hoặc cần phê duyệt các bản ghi CRM; thay vào đó, hãy vô hiệu hóa tài khoản của họ.

![Trang Users hiển thị đội bán hàng mẫu cùng các vai trò của họ](https://static-docs.nocobase.com/v3/apps/crm/users.webp)

## Thay đổi quyền của một vai trò

Mở **System settings › Roles & permissions** và chọn một vai trò. **Page access** thiết lập các trang mà vai trò đó được phép mở. **Business operations** thiết lập các thao tác được phép thực hiện trên **Leads**, **Opportunities**, **Companies**, **Contacts**, **Tasks** và **Approvals**: **View**, **Create**, **Edit** và **Delete**. Mỗi quyền **View**, **Edit** và **Delete** có thể được đặt thành **All Records**, **Records I Own** hoặc **Records I Created**. Mục **Sales capabilities** ngay tại đó chứa bốn năng lực được liệt kê trong bảng trên.

Mọi thay đổi có hiệu lực ngay lập tức.

![Trang Roles & permissions khi đang chọn vai trò Salesperson](https://static-docs.nocobase.com/v3/apps/crm/roles.webp)

**Permission check** hiển thị những gì một người có thể làm và lý do tương ứng.

Các vai trò bán hàng chỉ được tạo một lần duy nhất khi cài đặt NocoCRM. Bạn có thể chỉnh sửa hoặc xóa chúng, và vai trò đã xóa sẽ không được tự động tạo lại.

## Người phụ trách và người phê duyệt

- Người phụ trách của một bản ghi mới là người đã tạo ra bản ghi đó. Để chuyển quyền phụ trách sang người khác, bạn cần có năng lực **Assign records to others**, và người phụ trách mới phải là người dùng bán hàng đang ở trạng thái hoạt động.
- Mọi thành viên có vai trò **Sales manager** đều là người phê duyệt và bất kỳ ai trong số họ cũng có thể đưa ra quyết định; xem [Ai có thể phê duyệt](approvals.md#who-can-approve). Quản trị viên không có vai trò Sales manager sẽ không nhận yêu cầu phê duyệt.
