---
title: Cấu hình đội agent
metaDescription: "Cấu hình các Execution Agent trong không gian làm việc, mô tả năng lực và mức độ suy luận, đồng thời thiết lập Lead Agent, nguyên tắc phân công và giới hạn lượt chạy theo bình luận trên mỗi nhiệm vụ."
---

Ngay khi một runtime trực tuyến, mọi tổ hợp **Coding tool · Model** mà runtime đó báo cáo đều có thể được cấu hình thành một agent trong đội của bạn. Khi xác định rõ thế mạnh, mức độ suy luận, model cho Lead Agent và nguyên tắc phân công, các bước lập kế hoạch, lập trình, review code độc lập và gỡ lỗi sẽ luôn được giao cho đúng model phù hợp.

## Thêm Execution Agent

Mở **Agent Management › Agents** trên thanh bên. Các model phổ biến do một runtime mới báo cáo sẽ được thêm và bật tự động. Để thêm các model khác, nhấp **Add Agent**, chọn model đã được báo cáo và mô tả thế mạnh của nó.

![Thế mạnh của đội agent, các runtime khả dụng và mức độ suy luận](https://static-docs.nocobase.com/studio-en-agents-20261111-normal-2x.webp)

- **Phạm vi runtime**: Cột **Where it runs** liệt kê các runtime đang cung cấp model đó. Một agent chỉ có mặt trên runtime cá nhân sẽ chỉ phục vụ riêng chủ sở hữu runtime đó và không bao giờ được phân công cho thành viên khác.
- **Trạng thái và tắt agent**: Nếu một model báo cảnh báo thiết lập hoặc phiên bản, hãy đăng nhập hoặc nâng cấp công cụ trên máy chủ runtime rồi kiểm tra lại — xem [Runtime](runtimes.md). Tắt công tắc **Enabled** để ngừng giao việc mới cho một agent, và đánh dấu **Show disabled** khi cần bật lại sau này. Nếu một model biến mất khỏi danh sách, hãy kiểm tra lại trạng thái xác thực công cụ và kết nối của runtime.

## Mô tả năng lực

Khi chỉnh sửa một agent, hãy viết mô tả ngắn gọn, rõ ràng trong mục **Good at**. Lead Agent dựa trực tiếp vào mô tả này để điều phối từng bước công việc:

| Mảng công việc | Ví dụ mô tả |
| --- | --- |
| Thiết kế và review | Đề xuất kiến trúc, điều tra lỗi phức tạp và review code độc lập |
| Phát triển tính năng | Triển khai tính năng tiêu chuẩn, thay đổi xuyên nhiều phân hệ và tái cấu trúc code |
| Thay đổi nhỏ | Sửa lỗi khoanh vùng, bổ sung kiểm thử và phân tích lỗi CI |

Mô tả càng cụ thể thì việc điều phối càng chính xác và ổn định — tránh dùng những model chậm hoặc tốn kém cho các chỉnh sửa lặt vặt.

## Mức độ suy luận

Chọn mức **Reasoning effort** cho từng model trong trình chỉnh sửa agent. Lead Agent tuân thủ tuyệt đối mức bạn cấu hình và không bao giờ tự ý ghi đè:

- Đặt mức suy luận cao hơn cho các agent phụ trách thiết kế kiến trúc, gỡ lỗi hóc búa hoặc review code độc lập để phát hiện các trường hợp biên tinh vi.
- Đặt mức suy luận trung bình cho các agent xử lý triển khai thường ngày, viết thêm test hoặc sửa lỗi nhỏ nhằm cân bằng giữa tốc độ và chi phí.

## Cấu hình Lead Agent

Tất cả dự án trong cùng một không gian làm việc dùng chung một Lead Agent để chia nhỏ bước làm việc, phân công Execution Agent và tổng hợp báo cáo bàn giao. Nhấp **Settings** trên thẻ **Lead Agent** ở đầu trang **Agent Management › Agents**:

![Chọn model ưu tiên và model dự phòng cho Lead Agent](https://static-docs.nocobase.com/studio-en-coordinator-20261111-normal-2x.webp)

- **Model ưu tiên và dự phòng**: Chọn một model mạnh về lập kế hoạch và suy luận làm **First choice**, đồng thời cấu hình **Fallback** nếu đội bạn có sẵn model khác.
- **Tự động chuyển sang dự phòng**: Nếu model chính chờ trong hàng đợi quá thời gian chờ đã cấu hình (mặc định 120 giây), một model dự phòng đang rảnh sẽ tự động tiếp quản. Nếu không có runtime trực tuyến nào hỗ trợ model chính, Studio sẽ gọi ngay model dự phòng để nhiệm vụ không bị đứng yên.

## Nguyên tắc phân công

Cấu hình **Assignment principles** trong bảng **Settings** của Lead Agent để quy định Execution Agent nào được ưu tiên cho từng nhóm công việc. Các giai đoạn và tiêu chuẩn cấp dự án do [Quy trình](../project/workflows.md) và [Skills](../project/skills.md) quản trị; xem [Cách đội agent vận hành](../intro/agent-team.md) để nắm trọn vẹn cơ chế phối hợp.

Ví dụ, để dùng Codex làm điều phối còn Claude Code đảm nhận lập trình: đặt Codex làm **First choice** của Lead Agent, mô tả thế mạnh của agent Claude Code là triển khai tính năng và kiểm thử, rồi nêu rõ trong **Assignment principles** rằng các bước phát triển và kiểm thử cần ưu tiên giao cho Claude Code trước. Nếu chỉ đổi model chính của Lead Agent mà không đặt nguyên tắc phân công, Codex vẫn có thể được giao các bước viết code.

## Giới hạn lượt chạy theo bình luận

Trong bảng **Settings** của Lead Agent, cấu hình **Task run limit** để giới hạn số lượt chạy agent tối đa có thể tự động kích hoạt từ bình luận trên một nhiệm vụ trong mọi khung 24 giờ (mặc định: 20).

Khi một nhiệm vụ chạm ngưỡng này, Studio tạm dừng các lượt chạy tự động tiếp theo và thông báo cho người phụ trách nhiệm vụ nhằm ngăn vòng lặp mất kiểm soát đốt sạch hạn mức. Xem [Theo dõi tiến độ](../use/follow-progress.md) để biết cách kiểm tra và cho nhiệm vụ chạy tiếp.
