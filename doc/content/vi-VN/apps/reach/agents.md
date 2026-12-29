---
title: Quản lý agent
description: Xem model hoặc agent nào đảm nhận từng loại công việc, kết nối Claude Code hoặc Codex trên máy tính của bạn, thiết lập dịch vụ mô hình và kiểm tra mức sử dụng.
---

NocoReach sử dụng hai loại AI. Model đám mây đảm nhận phân tích hằng ngày, gợi ý chỉnh sửa và trò chuyện; agent cục bộ viết bài, thay đổi trang web và mở PR. **Đội ngũ AI › Tác nhân AI** cho biết ai làm từng loại công việc, hiện có dùng được không và cần làm gì khi có vấn đề.

![Trang Tác nhân AI, với model cho từng loại công việc và trạng thái agent cục bộ](https://static-docs.nocobase.com/v3/apps/reach/en/agents.webp)

| Công việc | Do ai thực hiện | Nội dung |
| --- | --- | --- |
| **Phân tích hằng ngày** | Model đám mây | Tìm cơ hội mỗi ngày và sắp xếp kiến thức dự án mỗi tuần |
| **Chỉnh sửa và gợi ý** | Model đám mây, mặc định giống phân tích hằng ngày | Viết lại văn bản đã chọn, sắp xếp tác vụ mới, gợi ý từ khóa và đối thủ |
| **Khung trò chuyện** | Model đám mây, mặc định giống phân tích hằng ngày | Trả lời câu hỏi |
| **Tác vụ** | Agent cục bộ | Viết bài, soạn nháp phản hồi cộng đồng, thay đổi trang web và mở PR |

<span id="local-agents"></span>
## Agent cục bộ

Agent cục bộ dùng Claude Code hoặc Codex trên máy tính hoặc máy chủ của bạn, và mức sử dụng được tính vào tài khoản đã đăng nhập trên máy đó. Bật agent cục bộ và đặt làm mặc định của dự án, agent đó sẽ thực hiện mọi tác vụ không chọn agent khác. Bạn cũng có thể đổi agent trong **Thuộc tính** của tác vụ.

Bạn có thể bật nhiều agent, chẳng hạn một agent viết nội dung bằng Claude Code và một agent thay đổi trang web bằng Codex.

Khi tác vụ thất bại, lý do được hiển thị tại đây, chẳng hạn công cụ chưa đăng nhập, hết hạn mức, model không khả dụng hoặc thiếu công cụ; xem [Thử lại sau khi thất bại](execution-and-review.md#retry-after-a-failure).

<span id="runtimes"></span>
## Môi trường thực thi

Môi trường thực thi là máy tính hoặc máy chủ đã cài Runner. Runner nhận tác vụ từ NocoReach và gọi Claude Code hoặc Codex trên máy đó.

1. Cài đặt Claude Code hoặc Codex trên máy tính và đăng nhập. Để thay đổi trang web, hãy đăng nhập thêm tài khoản GitHub có quyền ghi vào kho mã.
2. Trên trang **Tác nhân AI**, nhấp **Thêm môi trường thực thi**, sao chép lệnh được hiển thị và chạy trên máy tính đó.
3. Khi trang hiển thị **Trực tuyến**, môi trường đã sẵn sàng sử dụng.

Máy tính phải luôn bật và có mạng. Khi máy ngoại tuyến, tác vụ chờ trong hàng đợi.

Môi trường thực thi có thể chia sẻ cho cả nhóm hoặc chỉ dành cho chủ sở hữu. Khi chia sẻ, tác vụ của các thành viên khác cũng dùng tài khoản đã đăng nhập trên máy tính đó. Về các cài đặt khác, hãy xem [Runtime](../../manual/foundation/runtimes.md).

<span id="model-services"></span>
## Dịch vụ mô hình

Trong tab **Dịch vụ mô hình**, thêm nhà cung cấp, nhập khóa API và bật những model bạn muốn dùng sau khi kiểm tra thành công. Về các nhà cung cấp được hỗ trợ, hãy xem [Cấu hình model AI](../../manual/foundation/models.md).

Phân tích hằng ngày, chỉnh sửa và gợi ý, cùng khung trò chuyện có thể dùng model khác nhau. Phân tích hằng ngày xử lý nhiều nội dung mỗi ngày, còn chỉnh sửa và gợi ý được gọi thường xuyên, vì vậy hãy chọn cho từng phần theo chất lượng và giá.

<span id="usage"></span>
## Mức sử dụng

Tab **Mức sử dụng** hiển thị số lần gọi, token và chi phí theo model và agent. Hãy điền đơn giá của từng model để ước tính được chi phí.

Phần này chỉ gồm mức sử dụng AI. Về chi phí tra cứu dữ liệu, hãy xem [Nguồn dữ liệu](connections.md#costs-and-quotas). Để biết thêm, hãy xem [Mức sử dụng](../../manual/foundation/usage.md).
