---
title: "Sửa chữa"
description: "Tạo phiếu sửa chữa thiết bị trong NocoITAM, ghi nhận báo giá từ nhà cung cấp để cân nhắc giữa sửa chữa và thay mới, và khi sửa xong thì đưa thiết bị về trạng thái trước đó hoặc chuyển sang chờ thanh lý."
---

Phiếu sửa chữa ghi lại toàn bộ hành trình của một thiết bị từ lúc gửi đi sửa cho đến khi sửa xong, hoặc cho đến khi quyết định không sửa nữa. Chỉ thiết bị mới có quy trình sửa chữa; phụ kiện, vật tư tiêu hao và linh kiện không dùng phiếu sửa chữa.

**Tạo phiếu sửa chữa.** Trên trang thiết bị hoặc trong danh sách **Repairs**, chọn **New repair**. Các thiết bị đang sử dụng, đang cho mượn hoặc đang trong kho đều có thể gửi đi sửa, và ngay khi phiếu sửa chữa được tạo, thiết bị chuyển sang trạng thái **In repair**. Phần đầu biểu mẫu hiển thị tình trạng bảo hành, tuổi đời, giá trị sổ sách và số lần đã sửa của thiết bị; thiết bị còn bảo hành mặc định được gửi về nhà cung cấp theo hình thức **Vendor warranty**.

Hãy mô tả sự cố trước rồi chọn **Repair diagnosis**: Asset Steward sẽ chuẩn hóa mô tả lỗi, điền sẵn loại sự cố và hình thức sửa chữa, đồng thời gợi ý nên sửa, kiểm tra thêm hay thay mới ngay. Nếu hệ thống gợi ý thay mới, bạn có thể chọn **Request disposal instead** để chuyển thẳng sang tạo [đề xuất thanh lý](disposals.md). Tính năng chẩn đoán cần có model AI; bạn cũng có thể bỏ qua và tự điền biểu mẫu:

| Trường | Nội dung |
| --- | --- |
| **Kind of fault** | Screen, Keyboard / touchpad, Battery, Power / start-up, Storage, Network, System / software, Ports / peripherals, Physical damage, Other |
| **Repair method** | Vendor warranty, Sent out, Internal |
| **Vendor, Sent on, Expected back** | Nơi gửi sửa, ngày gửi và ngày dự kiến nhận lại |
| **Owner** | Nhân sự CNTT theo dõi phiếu sửa chữa; mặc định là người tạo phiếu và có thể thay đổi |

**Ghi nhận báo giá.** Khi nhà cung cấp gửi báo giá, chọn **Record quote** trên phiếu sửa chữa rồi dán hoặc tải lên báo giá; AI sẽ tự điền số tiền và hạng mục sửa chữa đề xuất. Asset Steward so sánh báo giá với giá trị sổ sách, tuổi đời và số lần sửa của thiết bị để khuyến nghị nên sửa, nên thay mới hay cần kiểm tra lại báo giá kèm lý do cụ thể. Sau đó bạn chọn:

- **Keep repairing**: tiếp tục tiến hành sửa chữa.
- **Dispose instead**: phiếu sửa chữa kết thúc với trạng thái "Disposed instead", thiết bị chuyển sang chờ thanh lý, và bạn tạo đề xuất thanh lý cho thiết bị đó.

**Hoàn tất sửa chữa.** Khi nhận lại thiết bị, chọn **Complete repair**, ghi nhận kết quả (Repaired, Unrepairable, Replaced hoặc Cancelled), chi phí và ghi chú, rồi chọn hướng xử lý tiếp theo cho thiết bị: quay về trạng thái trước khi sửa (trả lại người dùng cũ, người mượn cũ hoặc đưa về kho) hoặc chuyển sang chờ thanh lý. Bạn có thể tải lên biên bản sửa chữa hoặc hóa đơn để AI tự điền kết quả, chi phí và ghi chú; AI cũng sẽ cảnh báo nếu tài liệu tải lên thuộc về một thiết bị khác.

Người phụ trách phiếu sửa chữa là người xác nhận hoàn tất. Khi người phụ trách vắng mặt hoặc đã nghỉ việc, IT Asset Manager và quản trị viên cũng có thể hoàn tất thay. Các phiếu sửa chữa đang xử lý hiển thị trong cột **In repair** trên trang [Bảng điều khiển](workbench-and-reports.md#workbench), kèm số ngày quá hạn nếu đã vượt quá ngày dự kiến nhận lại.

Phiếu sửa chữa tạo nhầm có thể xóa đi để thiết bị quay về trạng thái trước lúc sửa; chỉ IT Asset Manager và quản trị viên mới có quyền xóa phiếu sửa chữa. Dữ liệu sửa chữa được tổng hợp trong mục **Repairs** của [Báo cáo](workbench-and-reports.md#reports), gồm tỷ lệ hỏng hóc theo từng model và hiệu suất xử lý của từng nhà cung cấp.
