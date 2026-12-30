---
title: "Trò chuyện với Asset Steward"
description: "Hỏi Asset Steward về sổ tài sản của bạn và để agent biến những thay đổi bạn cần thành một phương án chạy ngay sau khi bạn xác nhận."
---

**Asset Steward** là agent để bạn trò chuyện trực tiếp trong NocoITAM. Agent tra cứu sổ tài sản để trả lời câu hỏi, và khi cần thay đổi dữ liệu, nó sẽ đề xuất một phương án để thực thi ngay khi bạn xác nhận. Asset Steward đọc sổ tài sản với đúng phạm vi quyền hạn của bạn.

Các cách mở Asset Steward:

- **Thanh tiêu đề**: nhấp nút trò chuyện ở góc trên bên phải hoặc nhấn ⌘J để mở khung trò chuyện bên phải. Trên điện thoại, đây là cách truy cập duy nhất.
- **Ô hỏi nhanh**: hầu hết các trang đều có ô hỏi ở phía dưới ("Ask anything…"); nhấp vào đó để xem các câu hỏi gợi ý cho trang hiện tại. Khi bạn đặt câu hỏi ngay trên trang của một bản ghi, Asset Steward tự hiểu bạn đang nhắc đến bản ghi đó. Ô hỏi nhanh không hiển thị trên Workbench, trang cuộc trò chuyện hay trong System settings. Quản trị viên có thể tắt **Ask box at the bottom of pages** cho toàn hệ thống ngay trên trang của Asset Steward; xem [Model, skill và chỉ dẫn](agents.md#models-skills-and-instructions).
- **Tìm kiếm toàn cục**: nhấn ⌘K (Ctrl+K trên Windows) rồi chuyển sang **Ask AI**; câu trả lời của Asset Steward hiện ngay trong hộp tìm kiếm. Câu hỏi được lưu lại như một cuộc trò chuyện bình thường; nhấp **Keep asking** để hỏi tiếp trong khung trò chuyện.

![Khung trò chuyện được mở ngay trên trang Agents](https://static-docs.nocobase.com/v3/apps/itam/chat-panel.webp)

![Câu trả lời của Asset Steward trong thanh tìm kiếm toàn cục](https://static-docs.nocobase.com/v3/apps/itam/global-search-ai.webp)

Từ khung trò chuyện, bạn có thể mở trang danh sách cuộc trò chuyện để xem lại hoặc lưu trữ. Mỗi cuộc trò chuyện trống sẽ chào bạn dưới danh nghĩa Asset Steward. Cuộc trò chuyện mới bắt đầu bằng **Default model** được thiết lập trên trang Asset Steward, và bạn có thể đổi sang model khả dụng khác ngay trong cuộc trò chuyện. Xem [Model, skill và chỉ dẫn](agents.md#models-skills-and-instructions).

Khi chưa có model nào khả dụng, nút trò chuyện sẽ hiển thị trạng thái không khả dụng kèm gợi ý kiểm tra **System settings › AI › Model services**. Khi quản trị viên tắt Asset Steward trên [trang Agents](agents.md#the-agents-page), ô hỏi nhanh, nút trò chuyện và các lối tắt AI trên trang sẽ bị ẩn, đồng thời không thể tạo cuộc trò chuyện mới. Trên trang dùng thử trực tuyến, bạn không thể bắt đầu cuộc trò chuyện mới nhưng vẫn đọc được các cuộc trò chuyện mẫu đi kèm.

## Hỏi về tài sản của bạn

Asset Steward có thể đọc dữ liệu thiết bị, tồn kho, bản quyền phần mềm, đơn mua hàng, sửa chữa, kiểm kê, thanh lý, nhân sự và dữ liệu tham chiếu. Agent cũng có thể đếm và tổng hợp số liệu, kiểm tra tồn kho khả dụng, xem bộ thiết bị nhận việc của nhân viên mới cũng như các sai lệch MDM. Ví dụ:

- "Thiết bị này nên sửa hay thay mới?"
- "Những gói thuê bao nào sắp đến hạn gia hạn?"
- "Có bản quyền phần mềm nào đang bị cấp vượt số suất không?"
- "Những người nghỉ việc gần đây còn tài sản nào chưa trả lại?"
- "Trong phòng R&D còn ai chưa có màn hình không?"

Agent chỉ nhìn thấy các bản ghi và trường dữ liệu mà bạn được phép xem: nếu bạn không có quyền xem chi phí, agent cũng không xem được. Trong cuộc trò chuyện, agent tóm tắt thao tác vừa thực hiện chỉ trong một dòng, chẳng hạn "Searched the register" hoặc "Counted the figures".

Bạn có thể dùng **Attach files** để đặt câu hỏi về tệp đính kèm. Khi model đang dùng hỗ trợ tìm kiếm web, Asset Steward cũng có thể tra cứu trực tuyến và dẫn liên kết tới các trang đã tham khảo; xem [Model, skill và chỉ dẫn](agents.md#models-skills-and-instructions).

Asset Steward trả lời bằng chính ngôn ngữ bạn dùng để hỏi và tuân theo các quy tắc doanh nghiệp viết trong [Business guidance](agents.md#business-guidance).

## Nhờ agent thực hiện thay đổi

Asset Steward không bao giờ tự ý sửa đổi sổ tài sản. Khi có việc cần cập nhật, agent đề xuất một **phương án** ngay trong cuộc trò chuyện. Mỗi bước tương ứng một thao tác, ví dụ "Cấp phát DE-000012 cho Li Na":

1. Kiểm tra nội dung từng bước; nhấp **Show details** để xem các tham số chi tiết.
2. Bỏ chọn những bước bạn không muốn thực hiện.
3. Nhấp **Carry out** để thực thi các bước đã chọn, hoặc **Decline** để hủy toàn bộ phương án.

Các thao tác có thể xuất hiện trong một phương án:

| Đối tượng | Thao tác |
| --- | --- |
| Thiết bị | Cấp phát, cho mượn, trả về, chuyển giao, đặt trước, hiệu chỉnh trạng thái |
| MDM | Liên kết thiết bị nền tảng, hủy liên kết, không đưa vào sổ tài sản, bỏ qua sai lệch, đánh dấu thiết bị không cần quản lý qua nền tảng |
| Bản quyền phần mềm | Gán suất bản quyền, thu hồi suất bản quyền, thay đổi số lượng suất bản quyền, đổi cài đặt tự động gia hạn |
| Tồn kho | Nhập kho, cấp phát / lắp đặt, thu hồi / tháo gỡ |
| Chứng từ | Tạo nháp đơn mua hàng, tạo nháp đợt thanh lý, nhận hàng |
| Bản ghi | Tạo bản ghi, cập nhật model hoặc sản phẩm phần mềm |

Phương án được kiểm tra quyền hạn của bạn cả ở lúc đề xuất lẫn lúc thực thi. Các bước chạy tuần tự dưới danh nghĩa của bạn; nếu một bước bị từ chối, phương án dừng lại ngay tại đó, những bước đã chạy vẫn được giữ nguyên và thẻ hiển thị rõ tiến độ đã thực hiện. Mỗi phương án có hiệu lực trong một ngày. Các thay đổi thực hiện qua phương án đều được gắn nhãn **Proposed by Asset Steward** trong lịch sử bản ghi.

Những thao tác gửi phê duyệt, phê duyệt, đặt hàng, hủy bỏ, thực hiện thanh lý và xóa bản ghi không bao giờ xuất hiện trong phương án; các thao tác này chỉ có thể thực hiện trực tiếp trên trang.

<span id="ai-on-the-pages"></span>
## AI trên các trang

Một số công việc gắn liền với chứng từ hoặc cần đánh giá chuyên môn nên AI hỗ trợ ngay trên trang: AI điền sẵn biểu mẫu để bạn kiểm tra lại rồi lưu. Các điểm truy cập này hiển thị dưới dạng nút văn bản kèm biểu tượng ✨ hoặc một tab riêng, và chỉ xuất hiện khi có model khả dụng cùng quyền hạn tương ứng của bạn. Các điểm truy cập **AI organise**, **Parse a document**, **Receive from delivery note**, **Refine**, chẩn đoán và **Record quote** thuộc nhóm [Form capture](form-capture.md), cho phép quản trị viên tắt theo từng nhóm biểu mẫu.

| Vị trí | Điểm truy cập | Việc AI thực hiện |
| --- | --- | --- |
| Tạo mới đơn mua hàng | **AI organise** | Chuyển yêu cầu dán vào, email hoặc báo giá tải lên thành đơn mua hàng, đối khớp các dòng với model và sản phẩm phần mềm sẵn có. Xem [AI organise](form-capture.md#ai-organise). |
| Danh sách dòng của đơn mua hàng nháp | **Parse a document** | Đọc báo giá, hóa đơn và tài liệu tương tự rồi thêm vào các dòng mua hàng. |
| Đơn mua hàng đã đặt hàng | **Receive from delivery note** | Đọc phiếu giao hàng và điền sẵn số lượng, số sê-ri cùng bảo hành để nhận hàng. Xem [Nhận hàng từ phiếu giao hàng](form-capture.md#receiving-from-delivery-notes). |
| Tạo mới model, sản phẩm phần mềm, hãng sản xuất hoặc danh mục | **AI organise** | Điền nốt phần thông tin còn lại từ tên gọi, chủ động tra cứu web nếu có thể. |
| Trang của model, sản phẩm phần mềm, hãng sản xuất hoặc danh mục | **Refine** | Kiểm tra, bổ sung và hiệu chỉnh bản ghi. |
| Phê duyệt đơn mua hàng hoặc đợt thanh lý | **Review** | Phân tích yêu cầu cho người phê duyệt. Xem [Approval assistant](approval-review.md). |
| Tạo mới phiếu sửa chữa | **Repair diagnosis** | Đánh giá loại lỗi, phương án sửa chữa và gợi ý nên sửa hay thay mới. Xem [Sửa chữa](repairs.md). |
| Trang phiếu sửa chữa | **Record quote** | Đọc báo giá của nhà cung cấp, so sánh với giá trị thiết bị và gợi ý nên sửa hay thay mới. |
| Hoàn tất phiếu sửa chữa | **AI organise** | Đọc báo cáo sửa chữa hoặc hóa đơn và điền kết quả, chi phí cùng nội dung đã xử lý. |
| Tạo mới đợt thanh lý | **Disposal diagnosis** | Điền lý do, phương thức thanh lý, cách xóa dữ liệu và chỉ ra những thiết bị chưa nên thanh lý. Xem [Thanh lý](disposals.md). |
| Thực hiện thanh lý | **AI organise** | Đọc chứng thư tái chế hoặc hủy dữ liệu và điền đơn vị tiếp nhận, ngày thực hiện, số tiền cùng phương thức xóa dữ liệu. |
| Thẻ **Onboarding** trên trang nhân sự | **Choose** | Chọn thiết bị, phụ kiện và bản quyền phần mềm từ tồn kho cho nhân viên mới kèm lời giải thích. Xem [Onboarding suggestions](onboarding-suggestions.md). |
| Trang MDM review | **MDM difference follow-up** | Chuyển các sai lệch thành phương án xử lý. Xem [MDM difference follow-up](mdm-follow-up.md). |
| Báo cáo | **Interpret this report** | Diễn giải báo cáo hiện tại ngay trong cuộc trò chuyện. Xem [Workbench và báo cáo](workbench-and-reports.md#reports). |
| Hạng mục kiểm kê | **Explain the differences** | Gom nhóm các chênh lệch theo nguyên nhân khả dĩ trong cuộc trò chuyện và đề xuất cách xử lý. Xem [Kiểm kê](audits.md). |

Những giá trị AI chưa chắc chắn được gắn nhãn **Check**. Không có dữ liệu nào được ghi cho đến khi bạn lưu; sau khi lưu, các thay đổi do AI điền sẽ mang nhãn **AI suggested** trong lịch sử bản ghi. Tính năng chọn thiết bị cho nhân viên mới có thể tắt bằng công tắc **Onboarding suggestions** trên [trang Agents](agents.md#the-agents-page).
