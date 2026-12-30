---
title: "Approval assistant"
description: "Khi một đơn mua hàng hoặc đợt thanh lý được gửi phê duyệt, Approval assistant phân tích yêu cầu cho người phê duyệt, khuyến nghị quyết định và soạn sẵn nhận xét quyết định."
---

Khi một đơn mua hàng hoặc đợt thanh lý được gửi phê duyệt, Approval assistant sẽ đọc các bản ghi liên quan với quyền hạn của người phê duyệt, đánh giá xem có nên phê duyệt hay không và phê duyệt theo điều kiện nào, đồng thời soạn sẵn bản nháp nhận xét quyết định. Đề xuất chỉ hiển thị với người phê duyệt; cả người gửi yêu cầu lẫn người khác đều không nhìn thấy. Người phê duyệt luôn là người đưa ra quyết định cuối cùng.

Dữ liệu agent đọc để phân tích:

| Loại yêu cầu | Nội dung agent đọc |
| --- | --- |
| Đơn mua hàng | Lý do mua, người phụ trách, phòng ban và ghi chú; model hoặc sản phẩm phần mềm, số lượng và đơn giá của từng dòng; thiết bị đang còn trong kho và thiết bị nhàn rỗi cùng model hoặc danh mục có thể cấp phát ngay; đơn giá của cùng model trên các đơn mua hàng khác (không đọc nếu người phê duyệt không có quyền xem giá) |
| Đợt thanh lý | Lý do và phương thức thanh lý; ngày mua, giá trị sổ sách và lịch sử sửa chữa của từng thiết bị |
| Cả hai loại | Các yêu cầu cùng loại đã quyết định gần đây kèm nhận xét quyết định; tài liệu [Business guidance](agents.md#business-guidance) |

**Thời điểm chạy**: tự động chạy khi yêu cầu được gửi phê duyệt (trình kích hoạt **Sent for approval**; xem cách bật/tắt tại [Trình kích hoạt tự động](agents.md#automatic-triggers)). Khi một yêu cầu đang chờ bạn phê duyệt nhưng chưa có đề xuất nào, mục **Waiting on you** trên trang yêu cầu sẽ có nút **Review** để bạn kích hoạt thủ công; nếu một lượt rà soát trước đó chưa hoàn tất, thẻ sẽ hiển thị nút **Review again**.

**Thẻ đề xuất** xuất hiện trong [To decide](inbox.md#to-decide) và trong mục **Waiting on you** trên trang yêu cầu:

| Thành phần | Nội dung |
| --- | --- |
| Khuyến nghị | **Recommends approving**, **Recommends approving on conditions**, **Recommends rejecting** hoặc **Recommends asking for more**, kèm một câu tóm tắt |
| **What is asked** | Số lượng, giá trị tiền hoặc giá trị sổ sách kèm cách tính cụ thể |
| **Conditions** | Với khuyến nghị phê duyệt có điều kiện, nêu rõ các điều kiện đi kèm, chẳng hạn "cấp phát trước 2 máy có sẵn trong kho và chỉ mua thêm 3 máy còn lại" |
| **Basis and details** | Thu gọn mặc định. Chứa **Basis**, **What could serve instead** từ tồn kho hoặc thiết bị nhàn rỗi, **Earlier requests of the kind**, **Risks** và **To add** |
| **Decision comment** | Bản nháp nhận xét quyết định mà bạn có thể chỉnh sửa trực tiếp |

![Đề xuất của Approval assistant trong trang To decide](https://static-docs.nocobase.com/v3/apps/itam/approval-suggestion.webp)

Nút thao tác trên thẻ đi theo khuyến nghị: là **Approve** khi agent khuyên phê duyệt (có điều kiện hoặc không), và là **Reject** khi agent khuyên từ chối hoặc yêu cầu bổ sung thông tin. Nhấp vào nút đó sẽ thực hiện quyết định cùng nhận xét đã soạn. Khi từ chối bắt buộc phải có nhận xét. Hệ thống không có trạng thái "trả lại để bổ sung thông tin", nên khi cần thêm tài liệu, nhận xét sẽ nêu rõ nội dung cần bổ sung để người gửi chỉnh sửa yêu cầu và gửi lại.

- **Dismiss**: gác đề xuất này sang một bên. Yêu cầu vẫn tiếp tục chờ bạn phê duyệt và bạn có thể tự quyết định trực tiếp trên trang yêu cầu.
- **Revise**: nhập yêu cầu điều chỉnh của bạn — chẳng hạn "chỉ mua 3 chiếc" — rồi nhấp **Adjust**. Approval assistant sẽ lập lại đề xuất theo hướng bạn muốn và thay thế bản cũ.

Nếu yêu cầu đã được quyết định hoặc bị thu hồi ở nơi khác, đề xuất sẽ mang nhãn **Handled elsewhere**. Khi xóa đơn mua hàng hoặc đợt thanh lý, các đề xuất gắn với nó cũng bị xóa theo.

**Điều chỉnh tiêu chí đánh giá**: Approval assistant không cài cứng ngưỡng số tiền hay số lượng. Hãy ghi rõ ngân sách, bộ thiết bị tiêu chuẩn và chu kỳ thay thế trong [Business guidance](agents.md#business-guidance) để agent ưu tiên áp dụng. Phương pháp phân tích của agent nằm trong skill `approval-review` — bạn có thể chỉnh sửa tại **System settings › AI › Skills**, còn model, skill và chỉ dẫn được thiết lập ngay trên trang của agent trong **Agents**; xem [Model, skill và chỉ dẫn](agents.md#models-skills-and-instructions). Quy định ai được quyền phê duyệt được cấu hình trong [Cài đặt nghiệp vụ](settings.md#who-may-approve).
