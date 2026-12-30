---
title: "Thanh lý"
description: "Đề xuất thanh lý một hoặc nhiều thiết bị trong NocoITAM, thực hiện sau khi được phê duyệt, đồng thời ghi nhận bên tiếp nhận, khoản thu chi và việc xóa dữ liệu."
---

Thanh lý là quy trình đưa thiết bị ra khỏi sổ tài sản sau khi được phê duyệt: loại bỏ phế liệu, bán thanh lý, quyên góp, trả lại bên cho thuê hoặc xóa sổ do thất lạc. Thanh lý chỉ áp dụng cho thiết bị; các linh kiện đang lắp trong thiết bị và các suất bản quyền phần mềm đang gán cho thiết bị sẽ tự động được thu hồi ngay khi đề xuất thanh lý được phê duyệt. Danh sách **Disposals** mặc định hiển thị ở dạng board với mỗi trạng thái là một cột: Draft, Pending approval, Approved, Rejected và Executed.

**Tạo đề xuất thanh lý.** Trên trang chi tiết thiết bị, chọn **Request disposal** để thanh lý riêng thiết bị đó; nếu cần thanh lý nhiều thiết bị cùng lúc, chọn **New disposal request** trong danh sách **Disposals** rồi thêm các thiết bị cần xử lý. Khi một phiếu [sửa chữa](repairs.md) kết thúc bằng quyết định không sửa nữa, bạn cũng có thể chuyển thẳng từ phiếu sửa chữa sang đề xuất thanh lý.

| Trường | Nội dung |
| --- | --- |
| **Owner** | Nhân sự CNTT theo dõi đề xuất thanh lý, mặc định là người tạo đề xuất |
| **Reason** | End of life, Damaged beyond repair, Uneconomical to repair, Insufficient performance, Lost, Lease ended, Other |
| **Devices to dispose of** | Danh sách thiết bị cần thanh lý, ít nhất một chiếc |
| **Method** | Scrap, Sale, Donation, Return to lessor, Loss write-off, Other |
| **Recipient** | Chọn một nhà cung cấp hoặc nhập tên bên tiếp nhận khác |
| **Data wipe** | Wiped, Not wiped hoặc Not required; nếu đã xóa dữ liệu, chọn thêm phương thức: Format, Secure erase hoặc Physical destruction |

Chọn **Disposal diagnosis**, Asset Steward sẽ chuẩn hóa mô tả của bạn, điền sẵn lý do, hình thức thanh lý và phương thức xóa dữ liệu, đồng thời chỉ ra những thiết bị chưa nên thanh lý — chẳng hạn thiết bị vẫn còn bảo hành, giá trị sổ sách còn cao hoặc là thiết bị đi thuê. Nếu thiết bị vẫn đang được quản lý trên Intune hoặc Jamf, biểu mẫu sẽ nhắc bạn xóa dữ liệu hoặc khóa máy từ xa trên MDM trước.

**Phê duyệt.** Bạn có thể lưu đề xuất thanh lý ở dạng nháp, hoặc chọn một người phê duyệt rồi nhấn **Submit for approval** ngay. Quy trình phê duyệt vận hành giống như đơn mua hàng: bạn chọn một người phê duyệt, [**Approval assistant**](approval-review.md) chuẩn bị sẵn khuyến nghị cùng nhận xét cho họ, và họ chọn **Approve** hoặc **Reject** (bắt buộc nhập nhận xét khi từ chối); xem [Phê duyệt đơn mua hàng](purchases.md#approval). Đề xuất đang chờ phê duyệt cần rút lại bằng **Withdraw** về trạng thái nháp trước khi chỉnh sửa; đề xuất bị từ chối có thể sửa lại rồi gửi bằng **Resubmit for approval**.

Sau khi được phê duyệt, các thiết bị trong danh sách chuyển sang trạng thái **Pending disposal** và không thể cấp phát được nữa, đồng thời linh kiện và suất bản quyền đi kèm được tự động thu hồi. Tại bước này, bạn vẫn có thể cập nhật bên tiếp nhận và thông tin xóa dữ liệu, nhưng không thể sửa các trường khác.

**Thực hiện thanh lý.** Khi thiết bị đã thực sự được bàn giao, chọn **Execute disposal**, nhập ngày thanh lý, khoản thu, chi phí phát sinh, người thực hiện (mặc định là bạn) và kết quả xử lý dữ liệu cuối cùng. Bạn có thể tải lên giấy chứng nhận tái chế hoặc biên bản hủy dữ liệu để AI tự điền bên tiếp nhận, ngày tháng, các khoản tiền, phương thức xóa dữ liệu, đồng thời đối chiếu số sê-ri trên chứng từ với danh sách thiết bị trong đề xuất thanh lý. Sau khi thực hiện xong, các thiết bị chuyển sang trạng thái **Disposed** và vĩnh viễn ở chế độ chỉ đọc.

Người gửi đề xuất hoặc người phê duyệt là người thực hiện thanh lý. Các đề xuất đang chờ duyệt và đang chờ thực hiện sẽ hiển thị trong cột **To approve** và **Disposing** trên [Bảng điều khiển](workbench-and-reports.md#workbench).
