---
title: "Tóm tắt và bản nháp phản hồi"
description: "Bản tóm tắt ticket của NocoSupport nêu gọn trong hai câu khách hàng muốn gì, ticket đang chờ ai và bước tiếp theo; bản nháp phản hồi được soạn từ kho tri thức, ghi chú nội bộ và kết quả điều tra để nhân viên hỗ trợ sử dụng, chỉnh sửa hoặc từ chối."
---

<span id="ticket-summary"></span>
## Tóm tắt ticket

Phần tóm tắt ticket hiển thị ở cuối dòng thời gian, ngay phía trên khung trả lời. Chỉ trong hai câu, tóm tắt cho biết khách hàng cần gì và ticket đang chờ ai, kết lại bằng một câu bắt đầu với "Next:" nêu rõ một việc duy nhất cần làm tiếp theo — chẳng hạn trả lời khách hàng, hỏi thêm thông tin từ khách hàng, theo sát một tác vụ liên kết hoặc gửi yêu cầu phê duyệt.

- Khi dòng thời gian thay đổi, bản tóm tắt sẽ được tạo lại: ngay lập tức nếu có người đang mở ticket, hoặc ở lần tiếp theo có người mở ticket đó.
- Nhấp **Regenerate summary** để làm mới thủ công bất kỳ lúc nào.
- Bản tóm tắt có thể dựa trên ghi chú nội bộ nên chỉ hiển thị trong đội của bạn, khách hàng không nhìn thấy.

Bản tóm tắt được viết bằng [ngôn ngữ làm việc của Agent](agents.md#basics) và có thể dịch sang ngôn ngữ của bạn.

![Bản tóm tắt ticket ở cuối dòng thời gian, cho biết khách hàng cần gì và bước tiếp theo](https://static-docs.nocobase.com/v3/apps/support/ticket-page.webp)

<span id="draft-a-reply"></span>
## Soạn bản nháp phản hồi

Nhấp **Draft a reply** bên cạnh khung trả lời để Agent viết một bản nháp phản hồi cho ticket:

1. Trước hết, Agent xác định cần tra cứu nội dung gì từ ticket, sau đó tìm kiếm trong kho tri thức và tài liệu bên ngoài với quyền truy cập của chính bạn.
2. Agent soạn bản nháp dựa trên các bài viết tìm được, ghi chú nội bộ trên ticket, kết quả [điều tra](investigation.md) và các phản hồi từ những ticket tương tự đã được giải quyết.
3. Bản nháp được viết bằng ngôn ngữ của khách hàng, kèm danh sách các bài viết đã sử dụng ở mục **Sources:**.

Trên thẻ bản nháp, bạn có thể chọn:

- **Use and send**: gửi nguyên văn cho khách hàng.
- **Edit**: đưa nội dung vào khung trả lời để chỉnh sửa trước khi gửi.
- **Reject**: không sử dụng bản nháp này.

Một số trường hợp sẽ đi kèm ghi chú đặc biệt:

- Khi kho tri thức chưa có căn cứ xác thực cho câu trả lời, bản nháp sẽ hiển thị cảnh báo "The knowledge base does not back this, so check it before sending." (kho tri thức chưa có căn cứ cho nội dung này, hãy kiểm tra lại trước khi gửi), đồng thời câu hỏi sẽ được ghi nhận là một [khoảng trống tri thức](knowledge-gaps.md).
- Khi khách hàng gửi tin nhắn mới sau thời điểm tạo bản nháp, bản nháp sẽ được đánh dấu là đã lỗi thời.
- Bài viết nội bộ có thể được dùng làm tài liệu tham khảo, nhưng bản nháp không bao giờ đưa nguyên văn nội dung của chúng cho khách hàng, cũng không nhắc tới đồng nghiệp, tác vụ nội bộ hay mã số của các ticket khác.

Khi phản hồi trích dẫn một bài viết thuộc trung tâm trợ giúp, đường dẫn bài viết sẽ được tự động gắn ở cuối phản hồi; xem [Trung tâm trợ giúp](knowledge.md#help-center).

Bản nháp phản hồi chỉ được tạo khi có người nhấp chọn; Agent không tự soạn trước. Nếu muốn Agent tự chuẩn bị và xử lý phản hồi ngay khi khách hàng nhắn tới, xem [Phản hồi tự động](auto-reply.md).

<span id="rules-for-writing-to-customers"></span>
## Quy tắc viết phản hồi cho khách hàng

Bản nháp phản hồi và phản hồi tự động cùng tuân theo một bộ quy tắc lưu trong kỹ năng `customer-voice`: cách trình bày phản hồi, những gì được phép nói và những gì phải giữ kín trong nội bộ đội — như ghi chú nội bộ, bài viết nội bộ, tên đồng nghiệp, tác vụ và phê duyệt. Để điều chỉnh văn phong phản hồi, hãy chỉnh sửa kỹ năng này trong **System settings › AI › Skills**.

## Mức độ chấp nhận

Trên [trang Agent](agents.md#runs-and-acceptance), thẻ bản nháp phản hồi thống kê bao nhiêu bản nháp được dùng nguyên văn, dùng có chỉnh sửa và bị từ chối. Khi tỷ lệ chỉnh sửa hoặc từ chối cao, trước tiên hãy kiểm tra xem kho tri thức có đang thiếu nội dung hay không, sau đó mới cân nhắc tinh chỉnh kỹ năng.
