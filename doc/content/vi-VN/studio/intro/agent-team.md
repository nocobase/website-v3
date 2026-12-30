---
title: Cách đội agent vận hành
metaDescription: "Tìm hiểu cách Lead Agent và các Execution Agent phối hợp trong Studio, bao gồm phân công nhiệm vụ, review chéo model, quy trình tích hợp sẵn, cô lập chạy song song, giới hạn phân quyền và tự động khôi phục lỗi."
---

Studio tổ chức các công cụ coding mà đội bạn kết nối — như Claude Code, Codex, OpenCode và Pi — thành một đội agent phối hợp ăn ý. Lead Agent (agent điều phối) lập kế hoạch và phân công từng bước, các Execution Agent thực hiện thiết kế, lập trình, kiểm thử và review, còn con người đưa ra quyết định quan trọng và nghiệm thu kết quả.

## Lead Agent và Execution Agent

| Vai trò | Nguồn cung cấp | Trách nhiệm |
| --- | --- | --- |
| Lead Agent | Tích hợp sẵn trong Studio, dùng chung toàn không gian làm việc | Theo dõi tiến độ, phân công từng bước và quyết định bước tiếp theo; chuyển câu hỏi lên người phụ trách hoặc gửi kết quả đi nghiệm thu. Không bao giờ tự viết code hay merge PR. |
| Execution Agent | Công cụ coding được cài đặt và đăng nhập trên một runtime | Thực hiện đề xuất thiết kế, lập trình, kiểm thử, review code hoặc điều tra lỗi CI. Báo cáo kết quả trở lại nhưng không tự đổi trạng thái nhiệm vụ hay tự phân công lại công việc. |

Mỗi tổ hợp **Công cụ coding · Model** tương ứng với một Execution Agent. Quản trị viên mô tả thế mạnh của từng agent — chẳng hạn thiết kế kiến trúc, gỡ lỗi phức tạp hay review code — tại mục **Good at**.

Quản trị viên chọn một model chính cho Lead Agent và có thể cấu hình thêm model dự phòng. Nếu model chính chờ trong hàng đợi lâu hơn ngưỡng cấu hình (mặc định 120 giây), model dự phòng đang rảnh sẽ tự động tiếp quản. Nếu không có runtime trực tuyến nào hỗ trợ model chính, Studio sẽ gọi model dự phòng ngay lập tức.

![Danh sách agent hiển thị thế mạnh từng model, các runtime khả dụng cùng model chính và dự phòng của Lead Agent](https://static-docs.nocobase.com/studio-en-agents-20261111-normal-2x.webp)

Cột **Where it runs** cho biết những runtime nào đang cung cấp từng agent: runtime dùng chung phục vụ toàn đội, còn runtime cá nhân chỉ chạy những nhiệm vụ do chính chủ sở hữu khởi tạo. Xem thêm tại [Runtime](../configure/runtimes.md). Thành viên cũng có thể trao đổi yêu cầu với Runner Agent trong [My Sessions](../join/runner-agent.md) rồi chuyển cuộc thảo luận thành nhiệm vụ chỉ với một cú nhấp chuột.

## Phân công nhiệm vụ

Khi nhiệm vụ bắt đầu, Lead Agent sẽ điều phối bước đầu tiên. Mỗi khi Execution Agent trả lời, thành viên bình luận hoặc trạng thái kiểm tra PR thay đổi, Lead Agent rà soát lại tình hình mới nhất và phân công bước kế tiếp.

Các khâu thiết kế, lập trình, kiểm thử và xử lý sự cố được giao cho agent phù hợp nhất với từng giai đoạn. Mọi lần bàn giao đều được ghi thành bình luận ngay trên nhiệm vụ, nêu rõ Execution Agent được chọn, mục tiêu, tài liệu tham chiếu, tiêu chí hoàn thành và lý do chọn agent đó.

![Lead Agent phân công bước thiết kế kèm tài liệu nghiệp vụ tham chiếu và tiêu chí kiểm chứng](https://static-docs.nocobase.com/studio-en-req-dispatch-20261111-normal-2x.webp)

Quản trị viên có thể điều chỉnh nguyên tắc phân công hoặc khôi phục mặc định bất kỳ lúc nào tại [Cấu hình đội agent](../configure/agents.md).

## Review code chéo model

Mặc định, khâu review code tuân thủ **nguyên tắc độc lập chéo model**: Studio ưu tiên chọn một model từ nhà cung cấp khác; nếu không có model nào như vậy đang trực tuyến, Studio sẽ chọn một model khác của cùng nhà cung cấp. Một model không bao giờ tự review đoạn code do chính mình viết.

Khi review phát hiện vấn đề, Lead Agent chuyển phản hồi quay lại cho agent đã viết code để sửa. Vòng lặp này tiếp diễn cho đến khi cả kiểm tra tự động lẫn review độc lập đều đạt, sau đó Lead Agent tổng hợp báo cáo bàn giao để gửi nghiệm thu.

![Codex sửa các lỗi do kiểm tra tự động phát hiện trong khi Claude thực hiện review code độc lập](https://static-docs.nocobase.com/studio-en-review-thread-20261111-normal-2x.webp)

## Quy trình thực thi tích hợp sẵn

Quy trình của nhiệm vụ xác định các giai đoạn thực thi. Với quy trình Standard mặc định, Lead Agent điều phối bốn giai đoạn:

| Giai đoạn | Cách tiến hành | Skill tích hợp sẵn |
| --- | --- | --- |
| Thiết kế | Soạn phương án ngắn gọn khi thay đổi trải rộng nhiều phân hệ, chỉnh sửa lược đồ dữ liệu hoặc đụng tới ranh giới đồng thời và phân quyền. Các thay đổi nhỏ, rõ ràng sẽ đi thẳng vào bước lập trình. | `studio-workflow`, `studio-approach` |
| Phát triển và kiểm chứng | Triển khai theo phương án đã chốt và chạy kiểm chứng; bất kỳ thay đổi nào làm phình phạm vi đều phải trao đổi với Lead Agent trước. | `studio-development` |
| Kiểm tra và review | Chạy các bài kiểm tra tự động và review độc lập; trả lỗi về cho agent phát triển sửa cho đến khi cả kiểm tra và review đều đạt. | `studio-development`, `studio-review` |
| Bàn giao nghiệm thu | Khi PR đáp ứng đủ yêu cầu review và các bước kiểm tra bắt buộc, tổng hợp báo cáo bàn giao và gửi cho người phụ trách nhiệm vụ. | `studio-workflow`, `studio-comment-style` |

Khi cần phán đoán từ con người, Lead Agent chuyển nhiệm vụ sang **Blocked** và liệt kê rõ từng câu hỏi. Khi mọi thứ đã sẵn sàng để kiểm chứng, Lead Agent chuyển nhiệm vụ sang **In review** kèm báo cáo bàn giao. Bản thân các Execution Agent không bao giờ tự đổi trạng thái nhiệm vụ. Đội ngũ cũng có thể đóng gói danh sách kiểm tra review hoặc chuẩn kiểm thử thành [Skills](../project/skills.md) dùng chung toàn cục, theo dự án hoặc theo kho mã nguồn. Để tùy chỉnh các giai đoạn, xem [Quy trình](../project/workflows.md).

## Cô lập khi chạy song song nhiều nhiệm vụ

Nhiều nhiệm vụ có thể chạy đồng thời trên các runtime trong trạng thái cô lập hoàn toàn. Các bước tiếp theo của cùng một nhiệm vụ luôn ưu tiên runtime ban đầu để tái sử dụng thư mục làm việc và bộ nhớ đệm build. Nếu runtime đó đã kín khe chạy, thiếu RAM hoặc quá tải CPU, một runtime đủ điều kiện khác sẽ tiếp quản sau tối đa 90 giây chờ trong hàng đợi. Nếu runtime ban đầu ngoại tuyến, cạn dung lượng đĩa hoặc hết hạn mức, runtime khác sẽ tiếp quản ngay lập tức. Xem thêm [Quy tắc điều phối](../configure/runtimes.md#runtime-selection).

| Cơ chế | Hành vi |
| --- | --- |
| Cô lập từng nhiệm vụ | Mỗi nhiệm vụ có thư mục làm việc và branch riêng, mặc định là `agent/<task-id>`. |
| Đồng thời trong cùng nhiệm vụ | Tại một thời điểm chỉ có một bước được chỉnh sửa code. Các bước chỉ đọc — như review và điều tra CI — chạy trên bản sao tách biệt song song với nhánh phát triển chính. |
| Năng lực và bảo vệ quá tải | Mỗi runtime mặc định chạy tối đa 3 khe đồng thời và có thể tinh chỉnh theo cấu hình phần cứng cũng như hạn mức model. Khi CPU, RAM hoặc đĩa vượt ngưỡng, runtime tạm dừng nhận việc mới và tự khôi phục khi tài nguyên ổn định trở lại. Nhiệm vụ khẩn cấp được ưu tiên nhận khe trước. |
| Phụ thuộc giữa nhiệm vụ | Nhiệm vụ có điều kiện tiên quyết hoặc nhiệm vụ con chưa xong sẽ tự động chờ và tự chạy tiếp ngay khi phần phụ thuộc hoàn tất. |
| Thực thi liên tục | Các runtime đang trực tuyến liên tục nhận việc từ hàng đợi mà không cần con người canh chừng. |

![Hàng đợi agent hiển thị các lượt đang chạy, các mục đang xếp hàng và các nhiệm vụ chờ điều kiện phụ thuộc](https://static-docs.nocobase.com/studio-en-agent-queue-20261111-normal-2x.webp)

## Ranh giới phân quyền

Những nhiệm vụ đang chờ con người xử lý sẽ tự động nổi lên đầu trang **My Tasks**:

| Tình huống | Trạng thái nhiệm vụ | Việc người phụ trách cần làm |
| --- | --- | --- |
| Quy tắc nghiệp vụ hoặc phương án cần xác nhận, hoặc thiếu quyền truy cập / thông tin bí mật | Blocked | Trả lời câu hỏi hoặc bổ sung thông tin, quyền truy cập còn thiếu. |
| Không có agent phù hợp nào đang trực tuyến, hoặc một bước vẫn lỗi sau khi đã đổi agent | Blocked | Tháo gỡ điểm chặn hoặc điều chỉnh lại phân công. |
| PR đã vượt qua kiểm tra tự động và review độc lập | In review | Xem báo cáo bàn giao và bản xem trước, sau đó merge hoặc yêu cầu chỉnh sửa. |

Studio áp đặt ba ranh giới phân quyền nghiêm ngặt đối với các agent:

- **Kế thừa quyền**: Agent hành động thay mặt người gửi yêu cầu và không bao giờ vượt quá quyền của người đó.
- **Rào chắn kho mã nguồn**: Execution Agent có thể commit, push và mở PR trên branch của nhiệm vụ, nhưng không thể viết lại lịch sử đã push hay vượt qua quy tắc bảo vệ branch trên máy chủ Git của bạn.
- **Con người quyết định nghiệm thu**: Lead Agent không bao giờ đánh dấu nhiệm vụ là **Done** hay **Canceled** và không bao giờ tự merge PR. Merge code, phê duyệt triển khai lên môi trường được bảo vệ và quản lý thành viên luôn là thao tác của con người.

Xem mô hình phân quyền đầy đủ tại [Thành viên và vai trò](../admin/members-and-roles.md).

## Tự động khôi phục khi gặp lỗi

| Tình huống | Cơ chế xử lý tự động |
| --- | --- |
| Kiểm tra tự động lỗi hoặc PR có xung đột | Lead Agent phân công sửa lỗi; nếu ba commit liên tiếp vẫn thất bại, hệ thống báo cho người phụ trách nhiệm vụ. |
| Cùng một bước thất bại hai lần | Studio tự chuyển sang agent phù hợp khác để thử lại; nếu vẫn lỗi, nhiệm vụ được chuyển sang **Blocked**. |
| Công cụ coding chạm giới hạn tốc độ | Khi có thời điểm đặt lại hạn mức, Studio giữ nguyên phiên và thư mục làm việc rồi tự chạy tiếp khi hạn mức được mở lại. Người phụ trách cũng có thể chủ động đổi agent hoặc runtime bất kỳ lúc nào. |
| Runtime quá tải hoặc ngoại tuyến | Runtime quá tải sẽ tạm dừng nhận việc mới và tự hoạt động lại khi tài nguyên phục hồi; khi runtime ngoại tuyến, công việc quay về hàng đợi để runtime đủ điều kiện khác tiếp quản. |
| Chờ trong hàng đợi quá 24 giờ không có máy nhận | Lượt chạy tự động đánh dấu thất bại và thông báo cho người phụ trách thử lại, phân công lại hoặc hủy. |
| Agent bàn giao qua lại quá nhiều lần | Số lượt chạy kích hoạt bởi bình luận mặc định giới hạn ở 20 lượt mỗi nhiệm vụ trong 24 giờ; khi chạm ngưỡng, Studio tạm dừng và hỏi người phụ trách có muốn tiếp tục không. |
