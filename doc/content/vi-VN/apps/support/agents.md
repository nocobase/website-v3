---
title: "Trang Agent"
description: "Trang Agent của NocoSupport: bật Agent, chọn model, ngôn ngữ làm việc và thông tin nền, xem thời điểm chạy và công tắc của từng năng lực, lượt chạy, mức độ chấp nhận và các kỹ năng."
---

Agent của NocoSupport đảm nhận phần việc chuẩn bị trên ticket cho đội của bạn: phân loại, tìm các ticket tương tự, điều tra, viết tóm tắt, soạn bản nháp phản hồi, dịch thuật và tự động trả lời trực tiếp khách hàng khi đã đáp ứng tiêu chuẩn. Mở **Agent** trên thanh bên; mọi thiết lập đều tập trung trên một trang duy nhất này. Mặc định, chỉ quản lý mới có quyền mở trang này.

Agent được bật sẵn theo mặc định, và mọi năng lực ngoại trừ [phản hồi tự động](auto-reply.md) cũng đều đang bật. Tuy nhiên, hệ thống mới cài đặt chưa có model nào, nên Agent sẽ chưa hoạt động cho đến khi bạn chọn một model; đầu trang sẽ hiển thị **No AI model yet**. Tình trạng tương tự cũng xảy ra khi dịch vụ của model đã chọn bị tắt hoặc bị xóa: Agent tạm dừng, không xếp hàng chờ và không đưa ra kết quả nào, còn đầu trang báo **The chosen model is not available**. Khi dịch vụ được bật lại hoặc bạn chọn model khác, Agent sẽ tự động hoạt động trở lại. Trong lúc Agent tắt hoặc không có model khả dụng, ticket, kênh liên lạc, SLA và mọi tính năng khác vẫn vận hành bình thường, chỉ không có phần AI.

![Trang Agent với các mục cấu hình model, ngôn ngữ làm việc, thông tin nền và từng năng lực](https://static-docs.nocobase.com/v3/apps/support/agents.webp)

<span id="basics"></span>
## Thiết lập cơ bản

| Thiết lập | Mô tả |
| --- | --- |
| **Turn on the agent** | Công tắc chính, mặc định đang bật. Khi đã bật và chọn model, nội dung ticket sẽ được gửi tới nhà cung cấp của model đã chọn. Khi tắt, mọi năng lực đều dừng hoạt động, bao gồm cả phản hồi tự động; các kết quả đã tạo trước đó vẫn được giữ nguyên, và khi bật lại Agent sẽ tiếp tục chạy theo cấu hình cũ |
| **Model** | Model mà Agent sử dụng, được chọn từ các dịch vụ model đang bật trong **System settings › AI › Models**. Agent chỉ hoạt động sau khi chọn model, và sẽ tạm dừng nếu dịch vụ của model đó bị tắt hoặc xóa. Nếu chưa có dịch vụ model nào, nhấp **Manage model services** để thêm mới |
| **Agent working language** | Ngôn ngữ cho các nội dung Agent viết phục vụ đội của bạn (bản tóm tắt, lý do phân loại, ghi chú điều tra, tổng hợp hằng tuần, v.v.). Nội dung viết cho khách hàng luôn dùng ngôn ngữ của khách hàng; xem [Dịch thuật](translation.md) |
| **Background** | Thông tin về công ty, sản phẩm và các phiên bản, chính sách dịch vụ, v.v., tối đa 4.000 ký tự. Agent coi đây là tài liệu tham khảo khi làm việc cho đội của bạn, không phải mệnh lệnh bắt buộc phải tuân theo. Phản hồi tự động không đọc phần này |

Các thay đổi có hiệu lực sau khi bạn nhấp **Save**.

<span id="capabilities"></span>
## Năng lực

Mục **Capabilities** hiển thị một thẻ cho từng năng lực, gồm phần mô tả **Does**, **Skill** mà năng lực sử dụng, **Eval set**, số **Runs**, cách vận hành **How** (gọi thẳng model hoặc tra cứu thông tin trước rồi mới trả lời), thời điểm chạy **When** và tỷ lệ **Acceptance**. Mỗi thẻ đều có công tắc bật/tắt riêng.

| Năng lực | Thời điểm chạy | Nhiệm vụ |
| --- | --- | --- |
| [Phân loại ticket](triage-and-grouping.md#ticket-triage) | Tự chạy khi có ticket mới | Gắn thẻ và thiết lập mức độ ưu tiên |
| [Tìm vấn đề giống nhau trong các ticket khác](triage-and-grouping.md#find-the-same-problem) | Tự chạy sau bước phân loại; nhân viên hỗ trợ cũng có thể chạy thủ công | Tìm các ticket trong 30 ngày gần nhất báo cáo cùng một vấn đề |
| [Điều tra ticket](investigation.md) | Tự chạy sau bước phân loại và tìm vấn đề giống nhau; nhân viên hỗ trợ có thể chạy thủ công | Tra cứu tài liệu liên quan và viết ghi chú nội bộ có trích dẫn nguồn |
| [Tóm tắt ticket](summary-and-drafts.md#ticket-summary) | Tự chạy khi dòng thời gian thay đổi; nhân viên hỗ trợ có thể chạy thủ công | Tóm gọn trong hai câu khách hàng muốn gì, ticket đang chờ ai và bước tiếp theo |
| [Soạn bản nháp phản hồi](summary-and-drafts.md#draft-a-reply) | Khi nhân viên hỗ trợ chạy thủ công | Soạn bản nháp phản hồi dựa trên kho tri thức và kết quả điều tra |
| [Phản hồi tự động](auto-reply.md) | Tự chạy khi khách hàng gửi tin nhắn; ngừng chạy ngay khi nhân viên hỗ trợ đã trả lời | Trả lời trực tiếp khách hàng hoặc chuyển ticket cho nhân viên hỗ trợ |
| [Gợi ý khoảng trống tri thức](knowledge-gaps.md#advice-on-what-to-add) | Khi nhân viên hỗ trợ chạy thủ công | Gợi ý khoảng trống tri thức thuộc bài viết nào và cần viết nội dung gì |
| [Dịch thuật](translation.md) | Khi nhân viên hỗ trợ chạy thủ công; tự chạy khi ticket mới cần gửi xác nhận tiếp nhận nhưng chưa xác định được ngôn ngữ của khách hàng | Dịch tin nhắn khách hàng và phản hồi, đồng thời nhận diện ngôn ngữ khách hàng |
| [Trợ lý ticket](ticket-assistant.md) | Khi nhân viên hỗ trợ yêu cầu ngay trên ticket | Giải đáp câu hỏi, viết ghi chú, gắn thẻ và soạn nháp tác vụ |
| [Tổng hợp hằng tuần](insights.md#themes) | Mỗi tuần một lần, chỉ chạy khi tuần đó có ticket mới | Tổng hợp lượng ticket và các chủ đề nổi bật trong tuần |

Mọi năng lực chạy tự động đều được kích hoạt dựa trên thiết lập do một người dùng đã lưu, và mỗi lượt chạy đều ghi nhận ai là người bật thiết lập đó. Những nội dung do chính Agent tạo ra sẽ không bao giờ tự kích hoạt một lượt chạy mới.

<span id="runs-and-acceptance"></span>
## Lượt chạy và mức độ chấp nhận

Nhấp vào số lượt chạy trên thẻ của một năng lực để xem chi tiết các lượt chạy: phía trên là số liệu mức độ chấp nhận, bên dưới là danh sách đầy đủ từng lượt chạy kèm cách kích hoạt (ví dụ: tự động khi tạo ticket, khi khách hàng nhắn mới, khi dòng thời gian thay đổi, hoặc do một thành viên chạy thủ công). Mỗi lượt chạy có thể mở mục **How it ran** để xem Agent đã tra cứu những gì và quyết định ra sao.

Mức độ chấp nhận được thống kê dựa trên kết quả từng năng lực tạo ra, ví dụ:

- **Ticket triage**: số thay đổi Agent thực hiện, bao nhiêu thay đổi được giữ nguyên và bao nhiêu bị chỉnh sửa lại.
- **Find the same problem in other tickets**: số lần gom nhóm ticket, bao nhiêu lần được giữ nguyên, bao nhiêu bị đánh dấu không phải cùng vấn đề, và bao nhiêu ticket ở mục **Possibly related** được xác nhận đúng là cùng vấn đề.
- **Draft a reply**: bao nhiêu bản nháp được dùng nguyên văn, dùng có chỉnh sửa và bị từ chối.
- **Automatic reply**: bao nhiêu phản hồi được gửi trực tiếp, bao nhiêu bị đánh dấu sai và bao nhiêu được chuyển cho người thật.

Nếu một lượt chạy thất bại, hệ thống sẽ nêu rõ nguyên nhân, chẳng hạn không có model khả dụng hoặc model bị quá thời gian phản hồi. Khi Agent gặp sự cố không thể hoạt động, hệ thống sẽ thông báo cho những người liên quan.

<span id="skills"></span>
## Kỹ năng

Cách mỗi năng lực vận hành được quy định trong một **Skill** — một tài liệu Markdown. Bạn có thể xem và chỉnh sửa các kỹ năng tại **System settings › AI › Skills**; thay đổi sau khi lưu sẽ có hiệu lực từ lượt chạy tiếp theo. NocoSupport đi kèm sẵn các kỹ năng sau:

| Kỹ năng | Dùng cho |
| --- | --- |
| `ticket-triage` | Phân loại ticket |
| `ticket-grouping`, `group-brief` | Tìm vấn đề giống nhau và viết mô tả cho từng nhóm |
| `ticket-investigation` | Điều tra ticket |
| `ticket-brief` | Tóm tắt ticket |
| `reply-draft` | Bản nháp phản hồi |
| `auto-reply` | Phản hồi tự động |
| `customer-voice` | Mọi nội dung viết cho khách hàng: cách diễn đạt, điều được phép nói và thông tin phải giữ kín trong nội bộ đội |
| `knowledge-gap-advice` | Gợi ý khoảng trống tri thức |
| `translation` | Dịch thuật |
| `ticket-assistant` | Trợ lý ticket |
| `weekly-insight` | Tổng hợp hằng tuần |

Trước khi chỉnh sửa một kỹ năng hoặc chuyển đổi model, hãy dùng [Đánh giá](evaluations.md) để kiểm tra hiệu quả của Agent trên các trường hợp thực tế, sau đó đánh giá lại sau khi thay đổi để so sánh.

## Model

Các dịch vụ model được thêm tại **System settings › AI › Models**, chẳng hạn DeepSeek, OpenAI, Claude, Gemini hoặc Qwen, và khóa API đều được lưu trữ dưới dạng mã hóa. Mức sử dụng của từng lượt gọi model được ghi nhận tại **System settings › AI › Usage**.

Agent chỉ đọc những dữ liệu bạn cho phép: ticket hiện tại cùng các ticket khác của công ty đó, kho tri thức, tài liệu bên ngoài, các tác vụ liên kết và các kho lưu trữ bạn cho phép đọc trên kết nối GitHub. Nội dung khách hàng gửi và dữ liệu lấy từ GitHub luôn chỉ được xem như tài liệu tham khảo, tuyệt đối không bao giờ là chỉ dẫn thực thi.
