---
title: "Phê duyệt"
description: "Gửi yêu cầu phê duyệt tới quản lý cho hoàn tiền, chiết khấu, gia hạn dịch vụ hoặc các ngoại lệ khác trước khi cam kết với khách hàng, đồng thời xử lý những yêu cầu phê duyệt gửi tới bạn."
---

Khi khách hàng yêu cầu một nội dung vượt ngoài thẩm quyền quyết định của bạn, chẳng hạn hoàn tiền hoặc chiết khấu, hãy gửi yêu cầu phê duyệt trước khi cam kết. Quản lý sẽ ra quyết định và kết quả được ghi nhận trực tiếp trên ticket.

![Danh sách phê duyệt hiển thị các yêu cầu đang chờ quyết định](https://static-docs.nocobase.com/v3/apps/support/approvals.webp)

## Gửi yêu cầu phê duyệt

Trong mục **Approvals** ở khung bên phải của ticket, nhấp **New approval**. Bạn cũng có thể tạo yêu cầu ngay trên trang **Approvals** rồi chọn ticket tương ứng tại đó.

1. Chọn hạng mục: **Refund**, **Discount**, **Service extension**, **Out-of-scope support** hoặc **Other**.
2. Mô tả nội dung bạn đề nghị và lý do. Bổ sung **Amount** và đính kèm tệp nếu cần.
3. Chọn **Submit for approval**, hoặc chọn **Save draft** để lưu nháp và gửi sau.

Bạn không cần chỉ định người phê duyệt: mọi quản lý đều sẽ nhận được thông báo và bất kỳ ai trong số họ cũng có thể ra quyết định.

Trong thời gian đang chờ duyệt, yêu cầu không thể chỉnh sửa nhưng bạn có thể chọn **Withdraw** để rút lại. Yêu cầu đã rút không thể gửi lại; nếu vẫn cần, hãy tạo một yêu cầu mới. Mỗi yêu cầu phê duyệt gắn với một ticket duy nhất và không thể đổi ticket về sau.

Agent không bao giờ tự gửi yêu cầu phê duyệt. Khi khách hàng đề nghị hoàn tiền hoặc chiết khấu, Agent sẽ chuyển ticket cho nhân viên hỗ trợ xử lý.

## Xử lý yêu cầu phê duyệt

Con số bên cạnh mục **Approvals** trên thanh điều hướng cho biết có bao nhiêu yêu cầu đang chờ bạn xử lý. Trang này có ba chế độ xem: **Assigned to me**, **Created by me** và **All**. Mặc định chỉ quản lý mới xem được **All**.

Mở một yêu cầu phê duyệt và chọn:

- **Approve**: nhận xét là tùy chọn.
- **Reject**: nêu rõ lý do từ chối.
- **Return**: nêu rõ phần cần điều chỉnh. Người gửi sẽ chỉnh sửa lại yêu cầu và gửi lên lần nữa.

Người gửi sẽ nhận được thông báo về quyết định và một dòng ghi nhận sẽ được thêm vào dòng thời gian của ticket.

> [!NOTE]
> Phê duyệt chỉ ghi nhận quyết định, không tự động thực hiện hoàn tiền hay áp dụng chiết khấu: người phụ trách vẫn cần tiến hành thao tác thực tế rồi phản hồi lại cho khách hàng.

Bạn có thể bình luận trên yêu cầu phê duyệt ở bất kỳ giai đoạn nào. Bình luận không hỗ trợ đính kèm tệp; người gửi chỉ thêm tệp khi chỉnh sửa bản nháp hoặc yêu cầu bị trả lại.

## Các trạng thái

| Trạng thái | Ý nghĩa |
| --- | --- |
| **Draft** | Chưa được gửi đi. Chỉ người tạo mới có thể xem, sửa hoặc xóa; quản lý và quản trị viên không mở được |
| **Pending** | Đang chờ quản lý xử lý |
| **Returned** | Đã trả lại cho người gửi để chỉnh sửa và gửi lại |
| **Approved**, **Rejected** | Đã có quyết định |
| **Withdrawn** | Đã được người gửi rút lại |
| **Terminated** | Đã bị quản trị viên chấm dứt |

Chỉ các bản nháp mới có thể xóa. Ticket đã gắn yêu cầu phê duyệt, kể cả khi chỉ là bản nháp, đều không thể xóa.

## Ai có quyền phê duyệt

Tất cả thành viên có vai trò **Supervisor** đều là người phê duyệt. Quản trị viên gán vai trò này tại **System settings › Users**; xem thêm [Vai trò và phân quyền](roles-and-permissions.md#assign-roles). Khi chưa có ai giữ vai trò này, hệ thống sẽ không cho gửi yêu cầu phê duyệt.

Quản lý cũng có thể tự gửi yêu cầu phê duyệt. Yêu cầu sẽ được gửi tới toàn bộ quản lý, bao gồm cả chính người đã tạo yêu cầu đó.

<span id="pause-approvals-and-resolve-stuck-ones"></span>
## Tạm dừng phê duyệt và xử lý yêu cầu bị treo

Cả hai thao tác đều dành cho quản trị viên trong **System settings › Approvals**:

- **Tạm dừng phê duyệt**: tắt **Business approval** trong danh sách quy trình. Hệ thống sẽ ngừng nhận yêu cầu phê duyệt mới, còn các yêu cầu đang xử lý vẫn tiếp tục hoàn tất bình thường.
- **Xử lý yêu cầu bị treo**: mục **Needs attention** đếm số yêu cầu không thể đi tiếp, ví dụ vì không còn người phê duyệt nào. Hãy gán vai trò **Supervisor** cho một thành viên, hoặc mở yêu cầu đó trong mục **Items** rồi chọn **Terminate** trong menu của nó.
