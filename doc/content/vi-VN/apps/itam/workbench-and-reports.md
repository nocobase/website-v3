---
title: "Workbench và báo cáo"
description: "Theo dõi các rủi ro cần lưu ý và đầu việc đang chờ xử lý của đội trên Workbench của NocoITAM, đồng thời xem dữ liệu tài sản, chi phí, tuân thủ phần mềm và vận hành trong các báo cáo."
---

<span id="workbench"></span>
## Workbench

**Workbench** là trang đầu tiên bạn thấy sau khi đăng nhập, trả lời câu hỏi "ngay lúc này cần làm gì". Mục [Needs attention](#needs-attention) nằm ở đầu trang, bên dưới là danh sách việc cần làm chia theo từng cột loại công việc:

![Trang Workbench với mục Needs attention ở phía trên và danh sách việc cần làm chia cột theo loại công việc ở bên dưới](https://static-docs.nocobase.com/v3/apps/itam/workbench.webp)

| Cột | Nội dung |
| --- | --- |
| **To approve** | Các đơn mua hàng và đợt thanh lý đang chờ phê duyệt |
| **Staff changes** | Nhân viên mới chưa được trang bị đầy đủ và người nghỉ việc chưa hoàn tất thu hồi, bàn giao |
| **Loans overdue** | Các thiết bị đã quá ngày dự kiến trả nhưng chưa được trả về |
| **MDM review** | Các thiết bị có dữ liệu sai lệch với Intune hoặc Jamf, và thiết bị chỉ được ghi nhận ở một bên |
| **Purchasing** | Các đơn mua hàng đã phê duyệt chờ đặt hàng, hoặc đã đặt hàng chờ giao, ưu tiên hiển thị các đơn giao trễ lên đầu |
| **In repair** | Các phiếu sửa chữa đang xử lý |
| **Disposing** | Các đợt thanh lý đã phê duyệt chờ thực hiện |
| **Auditing** | Các tác vụ kiểm kê đang thực hiện |

Công tắc **All / Mine** trên trang xác định phạm vi công việc hiển thị; mặc định là **Mine**:

- Các cột To approve, Purchasing, In repair, Disposing và Auditing chỉ hiển thị những bản ghi bạn phụ trách, chờ bạn phê duyệt hoặc bạn đang thực hiện kiểm kê.
- Các nhân viên mới trong cột Staff changes chỉ hiển thị những người mà bạn làm người phụ trách nhận việc.
- Bàn giao người nghỉ việc và thiết bị mượn quá hạn là việc chung của cả đội nên mọi người đều nhìn thấy toàn bộ, và trên thẻ có đánh dấu rõ phần bạn phụ trách.

Chọn **All** để xem toàn bộ việc cần làm của cả đội, chẳng hạn khi bạn cần xử lý thay công việc của đồng nghiệp đang nghỉ phép. Hàng số liệu phía trên các cột cho biết số lượng thẻ trong từng cột; nhấp vào một con số để cuộn thẳng tới cột đó. Bạn có thể chuyển đổi giữa dạng bảng Kanban và dạng danh sách. Nhấp vào thẻ sẽ mở bản ghi tương ứng, và thẻ sẽ tự động biến mất khỏi Workbench ngay khi được xử lý xong. Con số hiển thị cạnh **Workbench** trên menu là tổng số việc cần làm của riêng bạn.

<span id="needs-attention"></span>
## Needs attention

**Needs attention** liệt kê các rủi ro liên quan đến tài sản của bạn, được tính toán lại từ dữ liệu hiện tại mỗi khi bạn mở trang. Mỗi mục hiển thị số lượng, quy tắc cảnh báo và bản ghi đầu tiên phát hiện được; mở mục đó để xem đầy đủ danh sách. Những quy tắc không phát hiện vấn đề nào sẽ không hiển thị.

| Quy tắc | Ghi chú |
| --- | --- |
| **Device warranty ends within N days** | Áp dụng cho thiết bị đang sử dụng |
| **Subscriptions auto-renewing within N days** | Hệ thống sẽ tự động gia hạn và tính phí; nếu không muốn gia hạn nữa, hãy hủy ngay (không tính các gói gia hạn theo tháng) |
| **Subscriptions ending within N days** | Tự động gia hạn đang tắt nên gói sẽ dừng vào ngày hết hạn; nếu muốn dùng tiếp, hãy gia hạn ngay |
| **Perpetual maintenance ending within N days** | Bản thân giấy phép vĩnh viễn không hết hạn; phần kết thúc là dịch vụ hỗ trợ và cập nhật |
| **Subscriptions ended but still holding seats** | Đã ngừng gia hạn và quá ngày kết thúc, nhưng vẫn còn gán suất bản quyền |
| **Entitlements over-allocated** | Số suất bản quyền đã gán vượt quá số suất sở hữu |
| **Subscriptions over N% idle seats** | Bạn có thể giảm số lượng suất bản quyền trước kỳ gia hạn |
| **Devices in stock over N days** | Các thiết bị sẵn sàng trong kho nhưng đã lâu không có ai sử dụng |
| **Devices not audited for N days** | Áp dụng cho các thiết bị chưa thanh lý |
| **Device department differs from the holder’s** | Phòng ban sở hữu thiết bị khác với phòng ban hiện tại của người đang sử dụng |
| **Accessories / Consumables / Components below minimum** | Số lượng khả dụng thấp hơn mức tồn kho tối thiểu, tính riêng cho từng loại |
| **Joiner items past their last order day** | Các hạng mục cần mua trước khi nhân viên mới nhận việc nhưng đã quá hạn chót đặt hàng |

Số ngày và tỷ lệ trong các quy tắc này được thiết lập trong mục **Reminder thresholds** của [cài đặt nghiệp vụ](settings.md#reminder-thresholds).

<span id="reports"></span>
## Báo cáo

**Reports** cung cấp mười báo cáo dựng sẵn chia thành bốn nhóm:

| Nhóm | Báo cáo |
| --- | --- |
| **Assets** | **Overview** (các chỉ số then chốt), **Asset ledger** (toàn bộ thiết bị, bản ghi tồn kho và bản quyền phần mềm kèm người đang giữ và chi phí), **Distribution** (phân bổ theo trạng thái, danh mục, vị trí, phòng ban và tuổi đời) |
| **Cost** | **Costs & depreciation** (chi tiêu mua sắm, giá trị sổ sách, khấu hao trong kỳ và chi phí gói thuê bao), **IT cost per person** (khấu hao, phụ kiện, suất bản quyền và chi phí thuê bao phân bổ theo từng nhân sự và phòng ban) |
| **Software and expiry** | **Warranty & expiry** (bảo hành và bản quyền phần mềm sắp hết hạn trong 12 tháng tới), **Software compliance** (tình hình suất bản quyền và phân bổ, làm rõ các mục cấp vượt mức và nhàn rỗi) |
| **Operations** | **Repairs** (tỷ lệ hỏng hóc theo model và hiệu quả của nhà cung cấp), **Audit results** (độ phủ và chênh lệch của từng đợt kiểm kê), **Changes** (thiết bị thêm mới, thanh lý, chuyển giao và thay đổi trạng thái trong kỳ) |

Tất cả báo cáo dùng chung một bộ lọc gồm: kỳ báo cáo (tháng này, quý này, năm nay hoặc tùy chọn), vị trí, phòng ban và danh mục. Mỗi phần được trình bày dưới dạng biểu đồ và có thể mở rộng bảng số liệu chi tiết; mọi bảng đều hỗ trợ xuất tệp bằng **Export CSV**. Nút **Interpret this report** nhờ Asset Steward diễn giải báo cáo theo bộ lọc hiện tại: các con số và biến động đáng chú ý nhất, điểm bất thường và một khuyến nghị hành động.
