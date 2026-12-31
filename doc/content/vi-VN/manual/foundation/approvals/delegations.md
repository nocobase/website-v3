---
title: Ủy quyền phê duyệt
minimumEdition: professional
description: "Thiết lập quy tắc ủy quyền phê duyệt cá nhân trên NocoBase 3 Pro để tự động chuyển yêu cầu mới khi vắng mặt và theo dõi, thu hồi hoặc chỉ định lại việc đã ủy quyền."
---

Trước khi đi công tác hoặc nghỉ phép, bạn có thể ủy quyền cho người khác xử lý các yêu cầu phê duyệt gửi đến trong thời gian vắng mặt. Tính năng ủy quyền gồm hai lối vào trong trung tâm phê duyệt: **Delegation rules** ở cuối thanh bên để quản lý quy tắc, và **Delegated by me** liệt kê các phiếu đã ủy quyền kèm chi tiết từng phiếu ngay bên cạnh.

## Quy tắc ủy quyền

Mở **Delegation rules** ở cuối thanh bên, gồm hai tab:

- **My delegations**: Nhấn **New delegation**, chọn người nhận ủy quyền cùng ngày bắt đầu và ngày kết thúc (tính gộp cả hai ngày), rồi lưu lại.
  - Chỉ những yêu cầu gửi đến trong thời gian hiệu lực mới chuyển sang người nhận ủy quyền; các yêu cầu đã giao trước đó vẫn ở lại với người xử lý ban đầu.
  - Những bước không cho phép ủy quyền vẫn yêu cầu người xử lý gốc thực hiện, và người nhận ủy quyền không bao giờ tự duyệt yêu cầu của chính mình.
  - Ủy quyền chỉ áp dụng một cấp: yêu cầu do người khác ủy quyền cho bạn sẽ không tiếp tục chuyển sang người nhận ủy quyền của bạn.
  - Bạn có thể sửa hoặc hủy quy tắc chưa bắt đầu hiệu lực. Với quy tắc đang chạy, hãy dùng **Change end date** hoặc **End now**.
- **Delegated to me**: Liệt kê các ủy quyền mà người khác giao cho bạn. Các yêu cầu được ủy quyền xuất hiện thẳng trong **Waiting for me** kèm nhãn ghi rõ bạn đang xử lý thay ai, và nhật ký hoạt động cũng ghi nhận thao tác được thực hiện thay mặt ai.

![Ngăn kéo New delegation: chọn người nhận ủy quyền, khoảng ngày và múi giờ cùng phần xem trước khung thời gian bên dưới](https://static-docs.nocobase.com/v3/manual/foundation/approvals/delegation-new-20261225.webp)

## Phiếu đã ủy quyền và thu hồi

Mở **Delegated by me** trên thanh bên trung tâm phê duyệt để theo dõi các yêu cầu đã ủy quyền cùng chi tiết phiếu qua các tab **All**, **Needs assignee**, **Pending** và **Handled**. Khi hết thời hạn ủy quyền, những phiếu mà người nhận ủy quyền chưa xử lý sẽ không tự động quay về:

- **Bạn tự thu hồi**: Chọn yêu cầu trong **Delegated by me** rồi nhấn **Recall** trên thanh tiêu đề để tự xử lý.
- **Người nhận ủy quyền trả lại**: Người nhận ủy quyền nhấn **Give back** trong menu **More** trên thẻ tác vụ.

Nếu tài khoản người nhận ủy quyền bị vô hiệu hóa hoặc người đó chính là người gửi yêu cầu, quy tắc ủy quyền không có hiệu lực và yêu cầu sẽ nằm trong mục **Needs assignee** kèm huy hiệu đỏ. Hãy mở phiếu và nhấn **Choose an assignee** để giao lại cho chính bạn hoặc một người khác.

![Danh sách Delegated by me hai cột với các tab All, Needs assignee, Pending, Handled và nút Choose an assignee ở bên phải](https://static-docs.nocobase.com/v3/manual/foundation/approvals/delegated-list-20261225.webp)
