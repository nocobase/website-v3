---
title: Hiệu quả bàn giao
metaDescription: "Theo dõi số nhiệm vụ hoàn thành, thời gian chạy của agent, thời gian chờ con người, tỷ lệ làm lại và thời gian chờ hàng đợi theo dự án, runtime hoặc thành viên để xác định điểm nghẽn bàn giao."
---

Bảng điều khiển **Delivery efficiency** đo thời gian bàn giao xuyên suốt từ lúc nhiệm vụ bắt đầu đến khi nghiệm thu, đồng thời tách bạch thời gian thực thi thực tế của agent khỏi thời gian chờ con người — giúp bạn nhanh chóng nhận ra tình trạng tắc hàng đợi, tỷ lệ làm lại cao hay tồn đọng khâu review.

![So sánh số nhiệm vụ hoàn thành theo ngày cùng thời gian chạy của agent, thời gian chờ con người và tổng chu kỳ hoàn thành](https://static-docs.nocobase.com/studio-en-dashboard-20261220-f68d2cc9d2.webp)

## Lọc phạm vi theo dõi

Mở **Insights › Delivery efficiency** ở thanh bên rồi kết hợp khoảng thời gian với các bộ lọc:

- **Khoảng thời gian**: Chọn **Today**, **Last 7 days**, **Last 30 days** hoặc **Last 90 days**. Các thẻ tổng quan phía trên tự động so sánh với kỳ liền trước có cùng độ dài.
- **Chiều lọc**: Lọc theo **Project**, **Runtime** hoặc **Person** để đi sâu vào từng mảng sản phẩm, máy chủ thực thi hoặc thành viên cụ thể.

## Các chỉ số hiệu quả cốt lõi

### Các thẻ tổng quan phía trên

| Chỉ số | Định nghĩa và cách tính |
| --- | --- |
| Số nhiệm vụ hoàn thành (kèm tỷ lệ do agent thực hiện) | Số nhiệm vụ hoàn thành trong kỳ và hiện vẫn giữ trạng thái **Done** (mỗi nhiệm vụ tính một lần theo mốc hoàn thành gần nhất); tỷ lệ của agent là phần trăm nhiệm vụ do agent hoàn thành |
| Thời gian chạy trung vị của agent | Giá trị trung vị của thời gian thực thi chủ động của agent trên mỗi nhiệm vụ hoàn thành; không tính thời gian chờ hàng đợi và các lượt chạy bị hủy, đồng thời các lượt chạy song song trùng khung giờ chỉ tính một lần. Thẻ này cũng hiển thị **Median waiting for people** (tổng thời gian ở trạng thái **Blocked** và **In Review**) và **Median cycle time** (thời gian từ lần đầu chuyển sang **In Progress** đến khi hoàn thành; không tính các nhiệm vụ hoàn thành mà chưa từng khởi chạy) |
| Số lượt chạy trung bình mỗi nhiệm vụ | Tổng số lượt chạy trung bình trong suốt vòng đời của các nhiệm vụ do agent hoàn thành trong kỳ (không tính lượt bị hủy), trong đó tách riêng chỉ số **Lead Agent runs** |
| Tỷ lệ chạy thành công (kèm tỷ lệ làm lại) | Trong số các lượt chạy được đưa vào hàng đợi trong kỳ, lấy số lượt thành công chia cho tổng số lượt thành công cộng thất bại. **Rework rate** là tỷ lệ nhiệm vụ do agent hoàn thành trong kỳ từng bị trả từ **In Review** về **In Progress** hoặc mở lại sau khi hoàn thành (chuyển từ **In Review** sang **Blocked** không tính là làm lại) |

### Biểu đồ xu hướng và bảng phân tách

- **Nhiệm vụ và thời gian**: Biểu đồ cột thể hiện số nhiệm vụ hoàn thành mỗi ngày; các đường xu hướng theo dõi thời gian chạy trung vị của agent, thời gian chờ con người và tổng chu kỳ hoàn thành.
- **Số lượt chạy mỗi nhiệm vụ**: Biểu đồ cột thể hiện số nhiệm vụ do agent hoàn thành theo ngày; đường xu hướng theo dõi số lượt chạy trung vị mỗi nhiệm vụ theo ngày (khác với thẻ tổng quan phía trên hiển thị giá trị trung bình).
- **Thời gian chờ hàng đợi**: Đo khoảng thời gian một lượt chạy phải chờ từ lúc vào hàng đợi đến khi bắt đầu thực thi. P50 nghĩa là một nửa số lượt chạy bắt đầu trong khoảng thời gian đó; P90 nghĩa là 90% lượt chạy bắt đầu trong khoảng thời gian đó.
- **Bảng phân tách**: Chuyển đổi giữa **By project**, **By runtime** và **By period** ngay bên dưới biểu đồ. Cột **Runs** trong bảng đếm toàn bộ lượt chạy được đưa vào hàng đợi trong kỳ, bao gồm cả lượt của Lead Agent và lượt trên các nhiệm vụ chưa hoàn thành.

## Chẩn đoán điểm nghẽn bàn giao

Dựa vào các dấu hiệu sau để xác định nguyên nhân làm chậm tiến độ bàn giao:

- **Tổng chu kỳ tăng nhưng thời gian chạy của agent giữ nguyên**: Kiểm tra xem **Median waiting for people** có tăng không. Nếu có, hãy rà soát hoạt động của nhiệm vụ để tìm các câu hỏi đang bị chặn chưa có lời giải đáp hoặc các bản bàn giao đang nằm chờ ở trạng thái **In Review**.
- **Thời gian chờ hàng đợi tăng cao**: Chuyển bảng phân tách sang **By runtime** để tìm máy chủ đang quá tải, sau đó kiểm tra lý do chờ trong [hàng đợi agent](../use/my-tasks.md#agent-queue). Xem lại xem runner có đang hết khe chạy đồng thời hay đang tạm dừng nhận việc mới do [bảo vệ quá tải](../configure/runtimes.md) hay không.
- **Thời gian chạy của agent và tỷ lệ làm lại cùng tăng**: Đối chiếu phản hồi trả lại với nhật ký phiên chạy trong [Theo dõi tiến độ](../use/follow-progress.md) để tìm các lỗi lặp đi lặp lại, từ đó siết chặt tiêu chí nghiệm thu yêu cầu hoặc bổ sung quy chuẩn của đội vào [Skills](../project/skills.md) của dự án.
