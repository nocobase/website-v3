---
title: "Kiểm kê"
description: "Tạo đợt kiểm kê trong NocoITAM theo địa điểm, phòng ban hoặc danh mục, rà soát từng thiết bị và xử lý từng trường hợp chênh lệch, không tìm thấy hoặc chưa đăng ký."
---

Một nhiệm vụ kiểm kê giúp kiểm tra xem các thiết bị ghi trong sổ tài sản có khớp với thực tế tại hiện trường hay không. Kiểm kê chỉ áp dụng cho thiết bị; chênh lệch số lượng của phụ kiện, vật tư tiêu hao và linh kiện được xử lý bằng [Adjust quantity](stock.md#stock-and-locations) ngay trên bản ghi tồn kho. Danh sách **Audits** mặc định hiển thị ở dạng board với từng cột trạng thái: Not started, In progress, To handle, Completed và Cancelled.

**Tạo nhiệm vụ kiểm kê.** Trong danh sách **Audits**, chọn **New audit task**, nhập tên nhiệm vụ, người phụ trách, người thực hiện (ít nhất một người) và ngày dự kiến, sau đó chọn **Scope**: lọc theo địa điểm, phòng ban, danh mục hoặc thiết bị cụ thể với ít nhất một điều kiện. Hộp thoại sẽ hiển thị số lượng thiết bị nằm trong phạm vi. Người phụ trách chịu trách nhiệm chung cho cả đợt kiểm kê (mặc định là người tạo nhiệm vụ); người thực hiện là những người trực tiếp đi kiểm đếm.

**Bắt đầu kiểm kê.** Khi bắt đầu, hệ thống tạo danh sách mục kiểm kê theo phạm vi tại đúng thời điểm đó, và sau khi bắt đầu thì không thể thay đổi phạm vi nữa. Những người thực hiện sẽ nhận thông báo trong [**Inbox**](inbox.md#inbox), còn nhiệm vụ kiểm kê xuất hiện trong cột **Auditing** trên [Bảng điều khiển](workbench-and-reports.md#workbench) của cả người thực hiện lẫn người phụ trách.

**Kiểm đếm.** Trong mục **Audit items**, kiểm tra từng thiết bị bằng cách tìm theo mã, tên hoặc số sê-ri, rồi chọn kết quả tương ứng cho mỗi chiếc:

| Kết quả | Khi nào chọn |
| --- | --- |
| **Matched** | Thiết bị có mặt tại chỗ, đồng thời địa điểm, người/đối tượng đang giữ và trạng thái đều khớp với sổ tài sản |
| **Difference** | Thiết bị có mặt tại chỗ, nhưng địa điểm, người/đối tượng đang giữ hoặc trạng thái khác với sổ tài sản. Ghi lại thông tin thực tế bạn kiểm đếm được; ít nhất một giá trị phải khác với sổ tài sản |
| **Not found** | Không tìm thấy thiết bị tại hiện trường |

Khi phát hiện tại hiện trường một thiết bị chưa có trong sổ tài sản, hãy ghi nhận bằng nút **Add unregistered device**. Tiến độ kiểm đếm hiển thị ngay phía trên danh sách mục kiểm kê, và bạn có thể lọc theo đã kiểm đếm, chưa kiểm đếm hoặc từng loại kết quả.

**Kết thúc kiểm kê.** Nút **Finish count** chỉ xuất hiện khi toàn bộ thiết bị đã được kiểm đếm. Nếu không có chênh lệch nào, nhiệm vụ hoàn tất ngay lập tức; nếu có chênh lệch, nhiệm vụ chuyển sang trạng thái "To handle" để bạn xử lý lần lượt từng trường hợp:

| Chênh lệch | Cách xử lý |
| --- | --- |
| **Difference** | **Update to what was counted**: cập nhật lại địa điểm, đối tượng đang giữ và trạng thái của thiết bị theo kết quả kiểm đếm thực tế |
| **Not found** | **Mark lost**: chuyển thiết bị sang trạng thái thất lạc; nếu sau này tìm lại được vẫn có thể khôi phục |
| **Unregistered** | **Register**: tạo hồ sơ thiết bị mới cho thiết bị đó |

Bạn cũng có thể chọn **Leave as is** cho bất kỳ mục nào. Khi có nhiều mục chênh lệch, chọn **Explain the differences**: Asset Steward sẽ gom nhóm chúng theo nguyên nhân khả dĩ nhất (đổi bàn làm việc, ghi nhầm người dùng, đang sửa chữa, người nghỉ việc chưa trả, thất lạc thực sự, v.v.) và gợi ý cách xử lý cho từng mục. Khi mọi chênh lệch đã được giải quyết, nhiệm vụ chuyển sang hoàn tất và từng thiết bị đã kiểm đếm sẽ lưu lại thời điểm của đợt kiểm kê này.

Những thiết bị quá một số ngày chưa được kiểm kê sẽ xuất hiện trong mục "Devices not audited for N days" tại **Needs attention**; số ngày này được thiết lập trong [ngưỡng nhắc nhở](settings.md#reminder-thresholds). Tỷ lệ bao phủ và số chênh lệch của từng đợt kiểm kê được tổng hợp trong mục **Audit results** thuộc [Báo cáo](workbench-and-reports.md#reports).
