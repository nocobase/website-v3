---
title: "Phê duyệt"
description: "Gửi yêu cầu phê duyệt cho chiết khấu, điều khoản thanh toán và các điều kiện khác trên cơ hội, đồng thời xử lý những yêu cầu phê duyệt gửi tới bạn."
---

Khi khách hàng yêu cầu điều kiện vượt ngoài tiêu chuẩn của doanh nghiệp, chẳng hạn mức chiết khấu cao hơn hoặc kỳ hạn thanh toán dài hơn, hãy gửi yêu cầu phê duyệt trước khi cam kết. Người phê duyệt sẽ ra quyết định với sự hỗ trợ từ bản đánh giá do AI chuẩn bị sẵn.

![Tab To approve trong danh sách phê duyệt](https://static-docs.nocobase.com/v3/apps/crm/approvals.webp)

## Gửi yêu cầu phê duyệt

Tại tab **Approvals** của cơ hội hoặc qua nút **New approval** trên trang **Approvals**, chọn hạng mục cần phê duyệt rồi mô tả điều kiện bạn đề nghị cùng lý do khách hàng cần điều đó. Chỉ người phụ trách cơ hội mới có thể gửi yêu cầu phê duyệt cho cơ hội ấy. Bạn có thể chọn **Save draft** trước rồi gửi đi khi sẵn sàng.

Bạn không cần chỉ định người phê duyệt: yêu cầu sẽ được gửi tới toàn bộ **Sales manager**, và bất kỳ ai trong số họ cũng có thể quyết định.

Agent [Opportunity follow-up](opportunity-follow-up.md#opportunity-card) cũng liệt kê những hạng mục cần phê duyệt của cơ hội, và nút **Accept and submit** cho phép gửi ngay lập tức.

Sau khi đã gửi, yêu cầu không thể chỉnh sửa nữa mà chỉ có thể rút lại; sau khi rút lại, bạn có thể sửa và gửi lại. Yêu cầu đã được phê duyệt hoặc bị từ chối không thể gửi lại; nếu muốn đề nghị lần nữa, hãy tạo yêu cầu mới.

## Xử lý yêu cầu

Số lượng yêu cầu đang chờ bạn xử lý sẽ hiển thị cạnh mục **Approvals** trên thanh điều hướng. Trang này gồm bốn tab:

| Tab | Nội dung hiển thị |
| --- | --- |
| **All** | Mọi yêu cầu phê duyệt mà bạn có quyền xem |
| **My requests** | Các yêu cầu và bản nháp do chính bạn tạo |
| **To approve** | Các yêu cầu đang chờ bạn ra quyết định |
| **Decided by me** | Các yêu cầu bạn đã quyết định |

Hai tab cuối chỉ hiển thị với người có quyền phê duyệt.

Mở một yêu cầu rồi chọn **Approve** hoặc **Reject**. Nhận xét là tùy chọn khi phê duyệt; nhưng khi từ chối, hãy nêu rõ lý do để người gửi biết cần điều chỉnh gì. Quyết định có hiệu lực ngay lập tức và không thể thay đổi, đồng thời người gửi sẽ nhận được thông báo. [Approval review](approval-review.md) ngay trong yêu cầu sẽ đề xuất quyết định và soạn sẵn nhận xét — bạn có thể dùng nguyên vẹn hoặc tự ra quyết định theo ý mình.

<span id="who-can-approve"></span>
## Ai có quyền phê duyệt

Tất cả thành viên mang vai trò **Sales manager** đều là người phê duyệt. Quản trị viên gán vai trò này trong **System settings › Users**; xem [Vai trò và phân quyền](roles-and-permissions.md#add-members-and-assign-roles). Nếu chưa có ai giữ vai trò này, hệ thống sẽ không cho gửi yêu cầu phê duyệt.

Yêu cầu do chính một **Sales manager** tạo sẽ do các **Sales manager** khác quyết định; họ chỉ tự phê duyệt yêu cầu của mình khi không có **Sales manager** nào khác.

Trong **System settings › Approvals**, quản trị viên có thể tắt quy trình phê duyệt thương vụ hoặc gỡ kẹt cho một yêu cầu bị treo. Khi tắt, người dùng không thể gửi thêm yêu cầu mới, nhưng các yêu cầu đang xử lý vẫn tiếp tục hoàn tất bình thường.

## Tiêu chí phê duyệt

Các điều kiện cần phê duyệt được định nghĩa trong một skill. Skill tích hợp sẵn đi kèm một bộ tiêu chí mẫu: chiết khấu trên 10%, thanh toán không trả đủ một lần trong vòng 30 ngày, điều khoản hợp đồng ngoài chuẩn, và các cam kết về ngày vận hành chính thức (go-live) hay tính năng tùy chỉnh. Hãy sửa lại bộ tiêu chí này theo đúng quy định của công ty bạn; xem [Tiêu chuẩn phê duyệt](approval-review.md#approval-standards).
