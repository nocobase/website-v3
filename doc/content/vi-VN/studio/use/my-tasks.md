---
title: My Tasks
metaDescription: "Phân loại nhiệm vụ theo đối tượng đang chờ xử lý trong My Tasks, chuyển đổi linh hoạt giữa bốn chế độ xem gồm cả hàng đợi agent và bám sát cập nhật qua Inbox cùng mục Following."
---

**My Tasks** gom toàn bộ nhiệm vụ bạn phụ trách, thực thi hoặc theo dõi về một nơi và tự động phân nhóm theo đối tượng đang nắm bước tiếp theo — giúp bạn tập trung xử lý ngay các quyết định, câu trả lời và yêu cầu nghiệm thu, đồng thời vẫn quan sát rõ hàng đợi và tiến độ hiện tại của đội agent.

![Danh sách nhiệm vụ theo nhóm ở bên trái đi kèm khung chi tiết xử lý trực tiếp ở bên phải](https://static-docs.nocobase.com/studio-en-my-issues-20261111-normal-2x.webp)

## Các nhóm nhiệm vụ

Nhiệm vụ được tự động phân nhóm dựa trên giai đoạn hiện tại và người đang cần hành động:

| Nhóm | Nhiệm vụ hiển thị tại đây |
| --- | --- |
| Following | Các nhiệm vụ bạn đang theo dõi cùng hoạt động mới từ đồng đội |
| Waiting for you | Các mục đang chờ bạn ra quyết định, ưu tiên mục lâu nhất lên trước |
| In progress | Các nhiệm vụ đang được đội agent hoặc thành viên tích cực xử lý |
| Waiting for others | Các nhiệm vụ đang chờ người phụ trách khác phản hồi hoặc nghiệm thu |
| Backlog | Các nhiệm vụ chưa bắt đầu |
| Done | Các nhiệm vụ hoàn thành trong bảy ngày gần nhất (mặc định thu gọn) |

Mỗi nhiệm vụ chỉ xuất hiện trong một nhóm duy nhất. Nhiệm vụ đã hủy (**Canceled**) mặc định bị ẩn và có thể tìm lại bằng bộ lọc trạng thái. Con số trên huy hiệu ở thanh điều hướng bên trái đếm số nhiệm vụ và kế hoạch nhiệm vụ đang cần bạn xử lý — không phải tổng số nhiệm vụ của bạn.

Nhóm **Waiting for you** tập hợp mọi đầu việc đang bị chặn ở phía bạn kèm gợi ý thao tác rõ ràng:

| Gợi ý | Bước tiếp theo |
| --- | --- |
| Needs your acceptance | [Xem báo cáo bàn giao và merge](accept.md) |
| Needs your reply | [Trả lời câu hỏi gây chặn](follow-progress.md#answer-blocking-questions) |
| Run failed | [Kiểm tra nguyên nhân lỗi và quyết định có thử lại hay không](follow-progress.md#run-failures) |
| Plan awaiting confirmation | Kiểm tra bản kế hoạch nháp và phê duyệt hoặc yêu cầu chỉnh sửa |
| Ownership handoff | Chấp nhận hoặc từ chối bàn giao quyền phụ trách |

Sau khi bạn xử lý xong một mục, mục đó vẫn giữ vị trí trong giây lát để bạn có thể hoàn tác hoặc chuyển ngay sang mục tiếp theo. Trên phiên bản Professional và Enterprise có bật quy trình đa vai trò, hãy lọc theo **My role** để xem riêng những nhiệm vụ mà bạn là Requester hoặc Development Owner. Xem [Quy trình đa vai trò](multi-role-workflow.md#requester).

<span id="agent-queue"></span>
<span id="views"></span>

## Chuyển đổi chế độ xem

Cả **My Tasks** và **Development › Tasks** đều cung cấp bốn chế độ xem, và Studio tự động ghi nhớ lựa chọn gần nhất của bạn:

- **Split**: Danh sách và khung chi tiết hiển thị song song — phù hợp khi xử lý lần lượt từng mục trong danh sách chờ. Khi nhiệm vụ cha vẫn ở **Backlog** nhưng nhiệm vụ con đã khởi chạy, chế độ **Split** sẽ đưa nhiệm vụ con đang chạy đó lên thẳng nhóm **In progress** kèm đường dẫn về nhiệm vụ cha.
- **Table**: Mở rộng nhiệm vụ cha và con theo dạng cây kèm các thuộc tính chính — phù hợp để rà soát cấu trúc và tiến độ hàng loạt.
- **Board**: Sắp xếp các thẻ nhiệm vụ theo cột trạng thái; kéo thả thẻ để cập nhật trạng thái.
- **Agent queue**: Nhóm các nhiệm vụ đang chạy, đang xếp hàng, chờ phản hồi và chưa bắt đầu theo từng Execution Agent.

![Xem các nhiệm vụ đang chạy, đang xếp hàng và đang chờ được sắp xếp theo từng agent](https://static-docs.nocobase.com/studio-en-agent-queue-20261111-normal-2x.webp)

Mở rộng bất kỳ nhiệm vụ nào đang xếp hàng trong **Agent queue** để xem lý do nhiệm vụ phải chờ. Để quan sát công việc của các thành viên khác trong đội, mở **Development › Tasks** rồi chuyển sang **Agent queue** (hệ thống chỉ hiển thị các nhiệm vụ bạn có quyền truy cập). Nếu nhiệm vụ thường xuyên phải đợi suất chạy trống, hãy nhờ quản trị viên kiểm tra năng lực và giới hạn chạy đồng thời của [Runtimes](../configure/runtimes.md); nếu một agent cụ thể ít khi được chọn, hãy xem lại mô tả năng lực và trạng thái kích hoạt của agent đó trong [Agents](../configure/agents.md).

## Lọc nhiệm vụ

Thu hẹp danh sách nhiệm vụ nhanh chóng bằng thanh tìm kiếm và các bộ lọc theo dự án, trạng thái, độ ưu tiên, nhãn và **My role**. Khi lọc theo Requester hoặc Development Owner, hệ thống cũng khớp trực tiếp cả những nhiệm vụ con đáp ứng điều kiện.

Khi con trỏ chuột không nằm trong ô nhập văn bản, bạn có thể dùng phím tắt để thao tác nhanh hơn:

| Phím tắt | Thao tác |
| --- | --- |
| <kbd>J</kbd> / <kbd>K</kbd> hoặc phím mũi tên | Di chuyển tới nhiệm vụ tiếp theo / trước đó |
| <kbd>S</kbd> | Theo dõi hoặc bỏ theo dõi nhiệm vụ đang chọn |
| <kbd>/</kbd> | Chuyển con trỏ vào ô tìm kiếm |
| <kbd>C</kbd> | Tạo nhiệm vụ mới |

<span id="inbox"></span>

## Inbox

Nhấp biểu tượng hộp thư ở góc trên bên phải để xem tập trung bình luận từ đồng đội, lượt nhắc tên, phân công nhiệm vụ và thông báo hệ thống tại cùng một chỗ. Ba điểm vào chính đều có trọng tâm riêng biệt:

| Điểm vào | Nội dung thuộc khu vực này |
| --- | --- |
| My Tasks | Yêu cầu nghiệm thu, câu hỏi gây chặn, lỗi thực thi và bàn giao quyền phụ trách |
| My Sessions | Phản hồi từ agent, câu hỏi trong phiên làm việc và yêu cầu cấp quyền |
| Inbox | Bình luận từ đồng đội, lượt nhắc tên, phân công, thông báo hệ thống và các quyết định đang chờ bạn |

![Đọc thông báo và mở nhanh các nhiệm vụ liên quan ngay từ Inbox](https://static-docs.nocobase.com/studio-en-inbox-20261111-normal-2x.webp)

Inbox hỗ trợ ba chế độ xem:

- **All**: Toàn bộ tin nhắn đi kèm các quyết định đang chờ bạn xử lý.
- **Decisions**: Các hạng mục đang đợi hành động từ bạn. Requester có thể chuyển **All types** sang **Requester decisions** để [xác nhận yêu cầu, trả lời câu hỏi và nghiệm thu kết quả bàn giao](multi-role-workflow.md#requester) tại một nơi duy nhất.
- **Notifications**: Các cập nhật thông tin và thông báo từ hệ thống.

Bạn cũng có thể di chuyển trong Inbox bằng phím <kbd>J</kbd> / <kbd>K</kbd>. Đánh dấu đã đọc hoặc xóa một tin nhắn chỉ áp dụng cho hộp thư của riêng bạn — thao tác này không làm thay đổi hay hoàn tất nhiệm vụ gốc.

## Theo dõi nhiệm vụ

Nhấp biểu tượng ngôi sao ở góc trên bên phải của bất kỳ nhiệm vụ nào bạn có quyền xem (hoặc nhấn phím <kbd>S</kbd>) để thêm nhiệm vụ đó vào nhóm **Following** (tối đa 100 nhiệm vụ). Cách này giúp bạn bám sát tiến độ ngay đầu trang **My Tasks** ngay cả khi không phải là người phụ trách.

Để nhận thông báo khi có bình luận mới hoặc thay đổi trạng thái, hãy bật đăng ký thông báo trong phần thuộc tính của nhiệm vụ. Cấu hình các kênh cảnh báo cá nhân (âm thanh, thông báo màn hình máy tính và thông báo đẩy trên di động) trong **Account settings › Notifications** (xem [Thành viên và vai trò](../admin/members-and-roles.md)); với hướng dẫn thiết lập và xử lý sự cố thông báo đẩy trình duyệt phía máy chủ, xem [Thông báo](../admin/notifications.md).
