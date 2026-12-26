---
title: "Trò chuyện với Sales Expert"
description: "Hỏi Sales Expert của NocoCRM về các bản ghi của bạn, nhờ soạn thảo và lên kế hoạch thay đổi, rồi xác nhận trước khi bất kỳ thao tác nào được thực thi."
---

**Sales Expert** là agent để bạn trò chuyện trực tiếp trong NocoCRM. Agent này giải đáp các câu hỏi về khách hàng và hoạt động bán hàng, đồng thời đề xuất những thay đổi để bạn xác nhận. Nó truy cập dữ liệu CRM theo đúng phạm vi quyền hạn của bạn.

![Khung trò chuyện của Sales Expert mở ngay bên cạnh một bản ghi](https://static-docs.nocobase.com/v3/apps/crm/assistant-panel.webp)

## Mở Sales Expert

- **Thanh tiêu đề**: nhấp nút **Open chat** ở góc trên bên phải hoặc nhấn ⌘J (Ctrl+J trên Windows) để mở khung trò chuyện ngay cạnh trang hiện tại. Khi đang xem một bản ghi, bản ghi đó được đính kèm sẵn vào cuộc trò chuyện, nên bạn chỉ cần hỏi đơn giản như "Bước tiếp theo tôi nên làm gì?".
- **Tổng quan**: trang [Tổng quan](overview-and-reports.md#overview) có sẵn ô đặt câu hỏi với tối đa ba câu hỏi gợi ý từ dữ liệu của bạn, kèm danh sách các cuộc trò chuyện gần đây.
- **Tìm kiếm**: trong khung tìm kiếm toàn cục (⌘K), dòng cuối cùng là **Ask AI**, giúp trả lời ngay trong hộp thoại tìm kiếm. Nhấp **Continue asking** để lưu câu trả lời đó thành một cuộc trò chuyện.
- **Thẻ đề xuất và báo cáo**: nhấp **Discuss** trên một thẻ đề xuất để mở cuộc trò chuyện có đính kèm sẵn bản ghi và thẻ đó. Trong trang báo cáo, nút **Analyze sales and make a report** sẽ yêu cầu AI viết bản phân tích.

Trong khung trò chuyện, bạn có thể tạo cuộc trò chuyện mới, xem lại các cuộc trò chuyện cũ hoặc mở rộng toàn màn hình. Toàn bộ cuộc trò chuyện của bạn đều nằm ở trang **My conversations**, truy cập qua nút **View all** trên trang Tổng quan; tại đó bạn có thể tìm kiếm, lọc và lưu trữ chúng.

![Trang My conversations hiển thị một cuộc trò chuyện về việc thương lượng chiết khấu](https://static-docs.nocobase.com/v3/apps/crm/conversation.webp)

<span id="ask-and-look-things-up"></span>
## Đặt câu hỏi và tra cứu

Sales Expert có thể đọc các bản ghi, email trong hộp thư của chính bạn, báo cáo, thẻ đề xuất và skill của các agent. Ví dụ:

- "Với cơ hội H World, bước tiếp theo tôi nên làm gì?"
- "Những cơ hội nào của tôi dự kiến chốt trong tháng này, và cơ hội nào có dấu hiệu chững lại?"
- "Tóm tắt các email gần đây với Kevin Liang."

Dùng biểu tượng kẹp giấy để đính kèm tệp. Sales Expert đọc được nội dung của hình ảnh, còn với các loại tệp khác thì chỉ thấy tên tệp. Bạn có thể đổi model ngay trong ô nhập tin nhắn trong danh sách model được quản trị viên cho phép; xem [Chọn model cho cuộc trò chuyện](#choose-the-conversation-models).

Sales Expert trả lời theo đúng ngôn ngữ bạn dùng để hỏi. Nó làm việc dựa trên dữ liệu có sẵn trong CRM. Để cho phép agent tìm kiếm thêm trên web, hãy bật **Search the web** (biểu tượng quả địa cầu) trong ô nhập tin nhắn; nút này chỉ hoạt động với các model hỗ trợ tìm kiếm, xem [Tìm kiếm trên web](agents.md#web-search).

Để lưu lại tin tức mới nhất của một công ty vào CRM, hãy nhờ Sales Expert kiểm tra tín hiệu cho công ty đó. Thao tác này không cần xác nhận kế hoạch; bạn chỉ cần có quyền chỉnh sửa công ty. Agent [Company signals](company-signals.md) sẽ tìm kiếm ở chế độ nền, trả kết quả về cuộc trò chuyện và lưu lại trên trang công ty.

Khi câu hỏi yêu cầu đánh giá về một khách hàng tiềm năng, cơ hội, phê duyệt hoặc tác vụ — chẳng hạn "Chúng ta có nên tiếp tục theo đuổi cơ hội này không?" — Sales Expert sẽ chuyển yêu cầu cho agent tác nghiệp phụ trách bản ghi đó và hiển thị thẻ đề xuất của agent ngay trong cuộc trò chuyện.

## Để Sales Expert thay đổi bản ghi

Sales Expert không bao giờ tự ý thay đổi bất kỳ dữ liệu nào. Mọi thay đổi đều hiển thị dưới dạng **Suggested changes** trên một thẻ ngay trong cuộc trò chuyện:

1. Mỗi bước hiển thị giá trị cũ có gạch ngang, đặt cạnh giá trị mới.
2. Bạn có thể bỏ chọn từng bước hoặc chỉnh sửa giá trị, sau đó thực thi hoặc bỏ qua thẻ.

Thẻ đề xuất sẽ hết hạn sau một ngày. Nếu bản ghi của một bước nào đó bị thay đổi trong thời gian chờ, bước đó sẽ không được thực thi. Gửi email cũng có thể là một bước trong kế hoạch: thẻ hiển thị đầy đủ nội dung email, email chỉ được gửi từ hộp thư của bạn khi bạn thực thi kế hoạch, và người nhận phải là một địa chỉ đã được ghi nhận trong CRM.

Sales Expert không bao giờ xóa bản ghi, xuất dữ liệu, tự quyết định phê duyệt ngoài kế hoạch đã được người phê duyệt xác nhận, hay chỉnh sửa tin nhắn gốc của khách hàng tiềm năng.

<span id="choose-the-conversation-models"></span>
## Chọn model cho cuộc trò chuyện

Quản trị viên mở Sales Expert trong **AI › Agents** và thiết lập:

- **Available models**: danh sách các model người dùng được phép chọn trong cuộc trò chuyện (tối thiểu một model). Nếu không có model khả dụng nào, người dùng sẽ không thể bắt đầu cuộc trò chuyện.
- **Default model**: model được dùng mặc định khi bắt đầu cuộc trò chuyện mới.

## Tắt Sales Expert

Quản trị viên có thể tắt Sales Expert bằng công tắc trên thẻ của agent này trong **AI › Agents**. Khi đó, nút mở chat trên thanh tiêu đề, ô đặt câu hỏi ở trang Tổng quan, mục **Ask AI** trong tìm kiếm, nút **Discuss** trên thẻ đề xuất và tính năng phân tích trong báo cáo sẽ biến mất. Các agent chạy nền không bị ảnh hưởng.
