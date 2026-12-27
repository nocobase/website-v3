---
title: "Trả lời tự động"
description: "Tính năng trả lời tự động của NocoSupport giải đáp những câu hỏi kho tri thức có thể trả lời ngay khi khách hàng nhắn tin, và chuyển phần còn lại cho đội của bạn. Tính năng chạy thử nghiệm trước và chỉ được gửi trực tiếp khi tỷ lệ phản hồi dùng nguyên bản đạt ngưỡng quy định."
---

**Automatic reply** là tính năng giao tiếp trực tiếp với khách hàng: khi khách hàng gửi tin nhắn, Agent sẽ quyết định xem có thể trả lời trực tiếp hay không. Nếu có thể, Agent sẽ chuẩn bị câu trả lời; nếu không, Agent chuyển ticket cho nhân viên hỗ trợ và ghi rõ lý do. Tính năng có ba mức độ:

| Mức độ | Cách hoạt động |
| --- | --- |
| **Off** | Mặc định. Không trả lời tự động |
| **On trial** | Chỉ soạn sẵn bản nháp phản hồi để nhân viên hỗ trợ xác nhận trước khi gửi |
| **Send directly** | Trả lời trực tiếp cho khách hàng. Chỉ có thể bật sau khi đạt ngưỡng trong giai đoạn chạy thử nghiệm |

Bạn chọn mức độ trên thẻ **Automatic reply** tại [trang Agent](agents.md#capabilities).

## Những nội dung được trả lời tự động

Tính năng trả lời tự động chỉ xử lý các trường hợp sau:

- câu trả lời có tài liệu làm nguồn đối chiếu;
- câu xã giao, chẳng hạn khi khách hàng nói lời cảm ơn;
- hỏi thêm thông tin còn thiếu từ khách hàng, tối đa một lần cho mỗi ticket.

Mọi trường hợp còn lại đều được chuyển cho nhân viên hỗ trợ, ví dụ khi khách hàng yêu cầu gặp người thật, khách hàng không hài lòng, vấn đề liên quan đến chi phí, hợp đồng hoặc bảo mật, nội dung không phải câu hỏi hỗ trợ, khách hàng lặp lại cùng một câu hỏi nhiều lần, kho tri thức không có câu trả lời hoặc cần phê duyệt. Khi chuyển cho người thật, Agent ghi rõ lý do lên ticket và thông báo cho người phụ trách (**Agent hands over**).

Tính năng trả lời tự động chỉ đọc **Help center** (khi trung tâm trợ giúp đang mở) và [tài liệu bên ngoài](knowledge.md#external-documents). Nó không đọc bài viết nội bộ hay phần thông tin bối cảnh trên trang Agent, nên mọi nội dung gửi cho khách hàng đều xuất phát từ tài liệu công khai.

Một khi nhân viên hỗ trợ đã trực tiếp trả lời trên ticket, ticket đó sẽ không còn nhận phản hồi tự động nữa; điều tương tự cũng áp dụng ngay khi khách hàng yêu cầu làm việc với người thật.

## Chạy thử nghiệm

Ở chế độ chạy thử nghiệm, câu trả lời do Agent chuẩn bị sẽ hiển thị trên ticket dưới dạng thẻ **Automatic reply · On trial**. Nhân viên hỗ trợ có thể dùng và gửi ngay, chỉnh sửa rồi gửi hoặc từ chối, tương tự như với [bản nháp phản hồi](summary-and-drafts.md#draft-a-reply). Thẻ này cũng cho biết nếu chế độ gửi trực tiếp đang bật thì câu trả lời này sẽ được gửi tự động hay để lại cho người thật xử lý kèm lý do cụ thể, chẳng hạn chưa có tài liệu đối chiếu hoặc đã hỏi thêm khách hàng một lần trước đó.

![Câu trả lời do tính năng trả lời tự động chạy thử nghiệm chuẩn bị phía trên khung trả lời, kèm bài viết trung tâm trợ giúp được trích dẫn](https://static-docs.nocobase.com/v3/apps/support/reply-draft.webp)

## Bật chế độ gửi trực tiếp

Chế độ gửi trực tiếp phải đạt ngưỡng trước khi bật. Cột **Sending directly** hiển thị tiến độ hiện tại:

- **Replies decided**: số lượng phản hồi thử nghiệm gần đây đã được nhân viên hỗ trợ sử dụng hoặc chỉnh sửa; mặc định xét tối thiểu 30 phản hồi;
- **Sent as drafted**: tỷ lệ phản hồi trong số đó được gửi nguyên bản không cần sửa; mặc định tối thiểu 90%.

Bạn có thể điều chỉnh cả hai thông số: từ 20 đến 500 phản hồi và từ 70% đến 100%. Chỉ khi đạt ngưỡng, bạn mới có thể chọn **Send directly**.

Khi đã bật, mỗi phản hồi vẫn được kiểm tra lại trước khi gửi; nếu không còn đạt ngưỡng, hệ thống sẽ tự động hạ về chế độ chạy thử nghiệm. Những phản hồi không có tài liệu đối chiếu hoặc sẽ hỏi lại khách hàng lần thứ hai vẫn được để lại cho người thật ngay cả khi chế độ gửi trực tiếp đang bật.

**Sender name** là tên hiển thị của các phản hồi gửi trực tiếp trên dòng thời gian của ticket; mặc định hiển thị là "Agent".

## Sau khi phản hồi được gửi

Các phản hồi gửi trực tiếp sẽ xuất hiện trên dòng thời gian của ticket. Khi nhân viên hỗ trợ thấy một phản hồi không chính xác, họ có thể chọn **Mark as wrong** trong menu thao tác của tin nhắn đó, và đánh dấu này sẽ được tính vào số liệu của chế độ gửi trực tiếp.

Tỷ lệ **without problems** trên thẻ Automatic reply thống kê số phản hồi gửi trực tiếp không bị đánh dấu sai, cùng với tổng số phản hồi đã gửi, số phản hồi bị đánh dấu sai và số trường hợp đã chuyển cho người thật.
