---
title: "Dịch thuật"
description: "NocoSupport dịch tin nhắn khách hàng sang ngôn ngữ của bạn và dịch phản hồi của bạn sang ngôn ngữ của khách hàng, nhận diện ngôn ngữ từng khách hàng sử dụng, đồng thời viết thư xác nhận, bản nháp và phản hồi tự động bằng ngôn ngữ của khách hàng."
---

Khách hàng của NocoSupport có thể viết bằng bất kỳ ngôn ngữ nào. **Translation** cho phép đội ngũ của bạn làm việc bằng ngôn ngữ quen thuộc của mình trong khi khách hàng nhận được phản hồi bằng ngôn ngữ của họ. Để dùng tính năng dịch thuật, cả Agent và năng lực này đều cần được bật; xem [Trang Agent](agents.md#capabilities).

## Đọc tin nhắn của khách hàng

Nhấp vào biểu tượng dịch cạnh tin nhắn khách hàng hoặc tiêu đề ticket để dịch nội dung sang ngôn ngữ giao diện của bạn; bản dịch sẽ hiển thị ngay bên dưới bản gốc. Bạn cũng có thể chọn **Choose a language to translate into** để dịch sang một ngôn ngữ khác. Nội dung gốc không bao giờ bị thay đổi và bạn có thể chọn **Hide translation** bất cứ lúc nào. Khi tin nhắn vốn đã ở ngôn ngữ của bạn, hệ thống sẽ thông báo không có nội dung cần dịch.

Các nội dung do Agent viết như bản tóm tắt, bản nháp, phản hồi tự động và mô tả của các nhóm ticket tương tự cũng có thể được dịch theo cách tương tự.

## Trả lời bằng ngôn ngữ của khách hàng

Khi khách hàng sử dụng ngôn ngữ khác, khung trả lời có thể dịch nội dung bạn viết sang ngôn ngữ của khách hàng. Sau khi dịch xong, hệ thống hiển thị thông báo "Translated into …: check it before sending" (đã dịch sang ngôn ngữ tương ứng để bạn kiểm tra trước khi gửi), và bạn gửi đi sau khi đã rà soát.

Khách hàng chỉ nhận được bản dịch của phản hồi. Dòng thời gian vẫn lưu giữ nguyên văn nội dung bạn viết, và chỉ đội của bạn mới thấy phần này.

## Ngôn ngữ của khách hàng

Mỗi ticket đều ghi nhận **Customer's language**, được xác định từ một trong ba nguồn:

- **From the customer's messages**: tự động nhận diện từ nội dung khách hàng viết;
- **Asked for by the customer**: khách hàng chủ động yêu cầu được trả lời bằng một ngôn ngữ cụ thể;
- **Chosen by a colleague**: nhân viên hỗ trợ tự thiết lập thủ công.

Ngôn ngữ của khách hàng quyết định ngôn ngữ đích khi dịch phản hồi, cũng như ngôn ngữ được dùng để viết [thư xác nhận](settings.md#acknowledgements), [bản nháp phản hồi](summary-and-drafts.md#draft-a-reply) và [phản hồi tự động](auto-reply.md).

<span id="the-language-of-acknowledgements"></span>
## Ngôn ngữ của thư xác nhận

Thư xác nhận cho ticket mới được cài đặt sẵn bằng 12 ngôn ngữ và gửi đi theo ngôn ngữ của khách hàng. Với thư xác nhận qua email và biểu mẫu web, hệ thống trước tiên tự nhận diện ngôn ngữ khách hàng ở cục bộ. Nếu chưa nhận diện được và tính năng dịch thuật đang bật, hệ thống sẽ nhờ Agent xác định; nếu vẫn không xác định được ngôn ngữ hoặc khách hàng không viết nội dung riêng nào, hệ thống dùng phiên bản theo ngôn ngữ làm việc của Agent. Với thư xác nhận trên các kênh chat, hệ thống dùng phiên bản tiếng Anh khi không xác định được ngôn ngữ. Xem [Thư xác nhận](settings.md#acknowledgements).

## Nội dung nội bộ dành cho đội ngũ

Bản tóm tắt, lý do phân loại, ghi chú tìm hiểu và báo cáo phân tích hằng tuần được viết cho đội của bạn sẽ sử dụng **Agent working language** trên trang Agent, bất kể khách hàng dùng ngôn ngữ nào.
